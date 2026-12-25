import { promises as fs } from "fs";
import path from "path";
import { ClinicState, seedState } from "./domain";

// التخزين: Supabase (جدول brightbite_state) لو المتغيرات موجودة،
// غير كده ملف محلي data/db.json، وعلى Vercel من غير Supabase بيقع في /tmp المؤقت.
const TABLE = "brightbite_state";
const ROW_ID = "main";

function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

export function storageInfo() {
  if (supabaseConfig()) return { storage: "supabase", persistent: true };
  if (process.env.VERCEL) return { storage: "tmp", persistent: false };
  return { storage: "local-file", persistent: true };
}

function localFile() {
  return process.env.VERCEL
    ? "/tmp/brightbite-db.json"
    : path.join(process.cwd(), "data", "db.json");
}

// قفل بسيط داخل العملية عشان الكتابات المتزامنة ما تدوسش على بعض
let queue: Promise<unknown> = Promise.resolve();
export function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function loadFromSupabase(cfg: { url: string; key: string }): Promise<ClinicState | null> {
  const res = await fetch(`${cfg.url}/rest/v1/${TABLE}?id=eq.${ROW_ID}&select=data`, {
    headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase load failed: ${res.status}`);
  const rows = (await res.json()) as { data: ClinicState }[];
  return rows[0]?.data ?? null;
}

async function saveToSupabase(cfg: { url: string; key: string }, state: ClinicState) {
  const res = await fetch(`${cfg.url}/rest/v1/${TABLE}`, {
    method: "POST",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({ id: ROW_ID, data: state, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Supabase save failed: ${res.status} ${await res.text()}`);
}

export async function loadState(): Promise<ClinicState> {
  const cfg = supabaseConfig();
  if (cfg) {
    const existing = await loadFromSupabase(cfg);
    if (existing) return existing;
    const seeded = seedState();
    await saveToSupabase(cfg, seeded);
    return seeded;
  }
  const file = localFile();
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
  const cfg = supabaseConfig();
  if (cfg) {
    await saveToSupabase(cfg, state);
    return;
  }
  const file = localFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(tmp, file);
}

// قراءة-تعديل-حفظ ذرية داخل العملية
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
