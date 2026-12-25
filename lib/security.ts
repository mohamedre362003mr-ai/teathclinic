import crypto from "crypto";

// جلسات موقعة HMAC في كوكي HttpOnly، كلمات مرور scrypt،
// ومفاتيح تكاملات مشفرة AES-256-GCM بمفتاح مشتق من SESSION_SECRET.

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 24) return s;
  // تطوير محلي فقط: على الاستضافة لازم SESSION_SECRET يتحط
  if (process.env.NODE_ENV !== "production") return "brightbite-dev-secret-change-me-please";
  throw new Error("SESSION_SECRET غير مضبوط في بيئة الاستضافة");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored?.startsWith("scrypt:")) return false;
  const [, salt, hash] = stored.split(":");
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export interface SessionPayload {
  role: "admin" | "patient";
  id: string;
  email: string;
  name: string;
  exp: number;
}

export function signSession(payload: Omit<SessionPayload, "exp">, days = 30): string {
  const body: SessionPayload = { ...payload, exp: Date.now() + days * 24 * 3600 * 1000 };
  const data = Buffer.from(JSON.stringify(body)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySession(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  let expected: string;
  try {
    expected = crypto.createHmac("sha256", secret()).update(data).digest("base64url");
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    if (!["admin", "patient"].includes(payload.role) || !payload.id || !payload.email) return null;
    return payload;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = "bb_session";

export function sessionCookieHeader(token: string, maxAgeDays = 30): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeDays * 24 * 3600}${secure}`;
}

export function clearCookieHeader(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return null;
}

// تشفير مفاتيح التكاملات
function encKey(): Buffer {
  return crypto.createHash("sha256").update(secret()).digest();
}

export function encryptValue(plain: string): string {
  if (!plain) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:${iv.toString("base64url")}:${tag.toString("base64url")}:${enc.toString("base64url")}`;
}

export function decryptValue(stored: string): string {
  if (!stored?.startsWith("enc:")) return stored || "";
  try {
    const [, iv, tag, data] = stored.split(":");
    const decipher = crypto.createDecipheriv("aes-256-gcm", encKey(), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

export function maskValue(stored: string): string {
  const plain = decryptValue(stored);
  if (!plain) return "";
  if (plain.length <= 4) return "••••";
  return `••••${plain.slice(-4)}`;
}

export function safeText(value: unknown, max = 500): string {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export function normalizePhone(value: string): string {
  return value.replace(/[^\d+]/g, "").slice(0, 16);
}

// مقارنة أسرار بزمن ثابت حتى لو الأطوال مختلفة: بنقارن بصمات SHA-256.
export function safeEqualText(a: string, b: string): boolean {
  if (!a || !b) return false;
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// حماية CSRF لطلبات المتصفح: POST لازم ييجي من نفس أصل الموقع.
// في Production غياب Origin وReferer مرفوض، والويبهوكس والكرون ليهم أسرارهم المستقلة.
export function isSameOriginRequest(req: Request): boolean {
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "")
    .split(",")[0].trim().toLowerCase();
  if (!host) return process.env.NODE_ENV !== "production";
  const candidate = req.headers.get("origin") || req.headers.get("referer") || "";
  if (!candidate) return process.env.NODE_ENV !== "production";
  try {
    return new URL(candidate).host.toLowerCase() === host;
  } catch {
    return false;
  }
}
