import { promises as fs } from "fs";
import path from "path";
import { ClinicState, seedState } from "./domain";

// قاعدة البيانات على الاستضافة Supabase فقط.
// لا يوجد أي fallback لملف محلي أو /tmp في Production: لو إعدادات Supabase ناقصة
// النظام يقف برسالة واضحة بدل ما يحفظ بيانات المرضى في مكان مؤقت أو غير دائم.
// الملف المحلي مسموح فقط أثناء التطوير على جهاز المطور (NODE_ENV != production).
const TABLE = "brightbite_state";
const ROW_ID = "main";

export class StorageConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigError";
  }
}

function isProductionHosting() {
  return process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
}

function supabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl && !key) return null;
  if (!rawUrl || !key) {
    throw new StorageConfigError(
      "إعدادات Supabase ناقصة: لازم SUPABASE_URL وSUPABASE_SERVICE_ROLE_KEY الاتنين يتحطوا في متغيرات بيئة الاستضافة",
    );
  }
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new StorageConfigError("SUPABASE_URL غير صحيح: انسخ Project URL من إعدادات مشروع Supabase");
  }
  const localDevHost = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(localDevHost && !isProductionHosting())) {
    throw new StorageConfigError("SUPABASE_URL لازم يكون رابط HTTPS الخاص بمشروع Supabase");
  }
  return { url: rawUrl, key };
}

function requireSupabaseOnHosting() {
  const cfg = supabaseConfig();
  if (!cfg && isProductionHosting()) {
    throw new StorageConfigError(
      "Supabase غير مضبوط على الاستضافة: شغّل supabase-brightbite.sql وحط SUPABASE_URL وSUPABASE_SERVICE_ROLE_KEY ثم أعد النشر. لا يوجد تخزين محلي على الاستضافة",
    );
  }
  return cfg;
}

export function storageInfo() {
  try {
    if (supabaseConfig()) return { storage: "supabase", persistent: true, configured: true };
  } catch {
    return { storage: "unconfigured", persistent: false, configured: false };
  }
  if (isProductionHosting()) return { storage: "unconfigured", persistent: false, configured: false };
  return { storage: "local-dev-file", persistent: true, configured: true };
}

function localDevFile() {
  return path.join(process.cwd(), "data", "db.json");
}

// قفل بسيط داخل العملية عشان الكتابات المتزامنة ما تدوسش على بعض
let queue: Promise<unknown> = Promise.resolve();
export function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

function supabaseHeaders(cfg: { key: string }): Record<string, string> {
  // مفاتيح Supabase الجديدة sb_secret_... ليست JWT وتُرسل في apikey فقط،
  // أما service_role القديم فيُرسل في apikey وAuthorization معًا.
  return cfg.key.startsWith("sb_")
    ? { apikey: cfg.key }
    : { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` };
}

async function loadFromSupabase(cfg: { url: string; key: string }): Promise<ClinicState | null> {
  const res = await fetch(`${cfg.url}/rest/v1/${TABLE}?id=eq.${ROW_ID}&select=data`, {
    headers: supabaseHeaders(cfg),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? "جدول brightbite_state غير موجود في Supabase: شغّل supabase-brightbite.sql في SQL Editor"
        : `تعذر قراءة قاعدة بيانات Supabase (${res.status})`,
    );
  }
  const rows = (await res.json()) as { data: ClinicState }[];
  return rows[0]?.data ?? null;
}

async function saveToSupabase(cfg: { url: string; key: string }, state: ClinicState) {
  const res = await fetch(`${cfg.url}/rest/v1/${TABLE}`, {
    method: "POST",
    headers: {
      ...supabaseHeaders(cfg),
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({ id: ROW_ID, data: state, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? "جدول brightbite_state غير موجود في Supabase: شغّل supabase-brightbite.sql في SQL Editor"
        : `تعذر حفظ قاعدة بيانات Supabase (${res.status})`,
    );
  }
}

export async function loadState(): Promise<ClinicState> {
  const cfg = requireSupabaseOnHosting();
  if (cfg) {
    const existing = await loadFromSupabase(cfg);
    if (existing) return existing;
    const seeded = seedState();
    await saveToSupabase(cfg, seeded);
    return seeded;
  }
  // تطوير محلي فقط، ولا يصل إليه كود الاستضافة أبدًا.
  const file = localDevFile();
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as ClinicState;
  } catch {
    const seeded = seedState();
    await saveState(seeded);
    return seeded;
  }
}

export async function saveState(state: ClinicState): Promise<void> {
  const cfg = requireSupabaseOnHosting();
  if (cfg) {
    await saveToSupabase(cfg, state);
    return;
  }
  const file = localDevFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(tmp, file);
}

// قراءة-تعديل-حفظ داخل قفل العملية
export async function mutate<T>(fn: (state: ClinicState) => T | Promise<T>): Promise<T> {
  return withLock(async () => {
    const state = await loadState();
    const result = await fn(state);
    await saveState(state);
    return result;
  });
}

export async function read<T>(fn: (state: ClinicState) => T): Promise<T> {
  const state = await loadState();
  return fn(state);
}
