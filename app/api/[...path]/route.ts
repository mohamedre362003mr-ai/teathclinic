import { NextResponse } from "next/server";
import {
  Booking, BookingStatus, ClinicState, OutboxItem, Plan, WEEKDAY_NAMES,
  bookingCode, fillTemplate, nextDays, slotTimesFor, uid,
} from "@/lib/domain";
import { StorageConfigError, loadState, mutate, read, storageInfo } from "@/lib/db";
import {
  SESSION_COOKIE, clearCookieHeader, decryptValue, encryptValue, hashPassword,
  isEmail, isSameOriginRequest, maskValue, normalizePhone, readCookie, safeEqualText,
  safeText, sessionCookieHeader, signSession, verifyPassword, verifySession,
} from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
function err(message: string, status = 400) {
  return json({ ok: false, error: message }, status);
}

function serverError(e: unknown) {
  if (e instanceof StorageConfigError) return err(e.message, 503);
  console.error(e);
  return err(
    process.env.NODE_ENV === "production"
      ? "حصلت مشكلة مؤقتة في الخادم، حاول تاني بعد شوية"
      : `حصلت مشكلة في الخادم: ${(e as Error).message}`,
    500,
  );
}

function requestIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown")
    .split(",")[0].trim().slice(0, 64) || "unknown";
}

function session(req: Request) {
  return verifySession(readCookie(req, SESSION_COOKIE));
}

function audit(state: ClinicState, actor: string, action: string, detail: string) {
  state.audit.unshift({ id: uid("au"), at: new Date().toISOString(), actor, action, detail });
  state.audit = state.audit.slice(0, 300);
}

function dayLabel(date: string) {
  const d = new Date(`${date}T12:00:00`);
  return `${WEEKDAY_NAMES[d.getDay()]} ${d.getDate()} ${d.toLocaleDateString("ar-EG", { month: "long" })}`;
}

function bookingVars(b: Booking): Record<string, string> {
  return {
    name: b.patientName, code: b.code, services: b.serviceNames.join(" + "),
    day: dayLabel(b.date), date: b.date, time: b.time, doctor: b.doctorName,
    complaint: b.complaint, phone: b.patientPhone, email: b.patientEmail,
    total: String(b.totalToday),
  };
}

function enqueue(state: ClinicState, ruleId: string, booking: Booking, when: Date) {
  const rule = state.rules.find((r) => r.id === ruleId);
  if (!rule || !rule.enabled) return;
  const to = rule.channel === "doctor_alert"
    ? state.settings.phone
    : rule.channel === "email" ? booking.patientEmail : booking.patientPhone;
  state.outbox.unshift({
    id: uid("out"), bookingId: booking.id, channel: rule.channel, to,
    title: rule.name, body: fillTemplate(rule.template, bookingVars(booking)),
    status: when.getTime() > Date.now() + 60_000 ? "scheduled" : "queued",
    scheduledFor: when.toISOString(), createdAt: new Date().toISOString(),
  });
}

function bookingDateTime(b: Booking): Date {
  return new Date(`${b.date}T${b.time}:00`);
}

function onBookingCreated(state: ClinicState, b: Booking) {
  const at = bookingDateTime(b);
  enqueue(state, "booking-confirm", b, new Date());
  enqueue(state, "doctor-alert", b, new Date());
  enqueue(state, "reminder", b, new Date(at.getTime() - 24 * 3600 * 1000));
  enqueue(state, "ai-call", b, new Date(at.getTime() - 4 * 3600 * 1000));
}

function onBookingStatus(state: ClinicState, b: Booking, status: BookingStatus) {
  const at = bookingDateTime(b);
  if (status === "cancelled") {
    state.outbox.forEach((o) => {
      if (o.bookingId === b.id && (o.status === "queued" || o.status === "scheduled")) o.status = "cancelled";
    });
    enqueue(state, "cancel-followup", b, new Date());
  }
  if (status === "completed") enqueue(state, "review", b, new Date(Date.now() + 2 * 3600 * 1000));
  if (status === "no_show") enqueue(state, "noshow", b, new Date(Math.max(Date.now(), at.getTime() + 3600 * 1000)));
  if (status === "confirmed") enqueue(state, "booking-confirm", b, new Date());
}

// إرسال فعلي فقط لو التكامل مفعّل وفيه Webhook إرسال مضبوط من الأدمن.
// غير كده الحالة "محاكاة" بصراحة، مش "اتبعت".
async function dispatchOutbox(state: ClinicState, item: OutboxItem) {
  const integrationId = item.channel === "ai_call" ? "ai_calls"
    : item.channel === "doctor_alert" ? "whatsapp" : item.channel;
  const integration = state.integrations.find((i) => i.id === integrationId);
  const webhook = integration?.fields.find((f) => f.key === "webhookUrl")?.value || "";
  if (!integration?.enabled || !webhook) {
    item.status = "simulated";
    item.note = "المزود غير موصول بعد — الرسالة جاهزة في الطابور ولم تُرسل فعليًا";
    item.processedAt = new Date().toISOString();
    return;
  }
  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channel: item.channel, to: item.to, title: item.title, body: item.body,
        bookingId: item.bookingId, clinic: state.settings.clinicName,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    item.status = res.ok ? "sent" : "failed";
    item.note = res.ok ? "أُرسلت عبر Webhook المزود" : `المزود رد بـ ${res.status}`;
  } catch (e) {
    item.status = "failed";
    item.note = `تعذر الوصول للمزود: ${(e as Error).message}`;
  }
  item.processedAt = new Date().toISOString();
}

async function processDue(state: ClinicState): Promise<number> {
  const due = state.outbox.filter(
    (o) => (o.status === "queued" || o.status === "scheduled") && new Date(o.scheduledFor).getTime() <= Date.now(),
  );
  for (const item of due.slice(0, 50)) await dispatchOutbox(state, item);
  return due.length;
}

function availability(state: ClinicState, doctorId = "") {
  const activeDoctors = state.doctors.filter((d) => d.active && (!doctorId || d.id === doctorId));
  return nextDays(14).map((day) => {
    const slots = slotTimesFor(day.weekday).map((time) => {
      const clinicBlocked = state.blockedSlots.some((b) => b.date === day.date && b.time === time && !b.doctorId);
      const takenDoctors = new Set(
        state.bookings
          .filter((b) => b.date === day.date && b.time === time && ["pending", "confirmed"].includes(b.status))
          .map((b) => b.doctorId),
      );
      const blockedDoctors = new Set(
        state.blockedSlots.filter((b) => b.date === day.date && b.time === time && b.doctorId).map((b) => b.doctorId),
      );
      const freeDoctors = clinicBlocked
        ? []
        : activeDoctors.filter((d) => !takenDoctors.has(d.id) && !blockedDoctors.has(d.id)).map((d) => d.id);
      const past = new Date(`${day.date}T${time}:00`).getTime() <= Date.now() + 30 * 60 * 1000;
      return { time, free: freeDoctors.length, freeDoctors, taken: clinicBlocked || freeDoctors.length === 0 || past, past };
    });
    return { ...day, slots, freeCount: slots.filter((s) => !s.taken).length };
  });
}

function publicData(state: ClinicState) {
  return {
    settings: state.settings,
    services: state.services.filter((s) => s.active).sort((a, b) => a.sort - b.sort),
    doctors: state.doctors.filter((d) => d.active).sort((a, b) => a.sort - b.sort),
    availability: availability(state),
  };
}

function adminData(state: ClinicState) {
  return {
    settings: state.settings,
    services: [...state.services].sort((a, b) => a.sort - b.sort),
    doctors: [...state.doctors].sort((a, b) => a.sort - b.sort),
    patients: state.patients.map(({ passwordHash, ...p }) => ({ ...p, hasAccount: Boolean(passwordHash) })),
    bookings: [...state.bookings].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
    blockedSlots: state.blockedSlots,
    outbox: state.outbox.slice(0, 200),
    rules: state.rules,
    integrations: state.integrations.map((i) => ({
      ...i,
      fields: i.fields.map((f) => ({ ...f, value: f.secret ? maskValue(f.value) : f.value, configured: Boolean(f.value) })),
    })),
    audit: state.audit.slice(0, 100),
    availability: availability(state),
    storage: storageInfo(),
  };
}

function checkLoginLimit(state: ClinicState, key: string): string | null {
  const rec = state.loginAttempts[key];
  if (rec && rec.lockedUntil > Date.now()) {
    return "محاولات كتير غلط، استنى شوية وحاول تاني";
  }
  return null;
}
function recordLoginFail(state: ClinicState, key: string) {
  const rec = state.loginAttempts[key] || { count: 0, lockedUntil: 0 };
  rec.count += 1;
  if (rec.count >= 5) { rec.lockedUntil = Date.now() + 15 * 60 * 1000; rec.count = 0; }
  state.loginAttempts[key] = rec;
}

function consumeRateLimit(state: ClinicState, key: string, limit: number, windowMs: number): boolean {
  state.rateLimits ??= {};
  const now = Date.now();
  const rec = state.rateLimits[key];
  if (!rec || rec.resetAt <= now) {
    state.rateLimits[key] = { count: 1, resetAt: now + windowMs };
    return true;
  }
  if (rec.count >= limit) return false;
  rec.count += 1;
  return true;
}

async function body(req: Request): Promise<Record<string, unknown>> {
  try { return (await req.json()) as Record<string, unknown>; } catch { return {}; }
}

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const route = path.join("/");
  try {
    if (route === "health") {
      const storage = storageInfo();
      if (!storage.configured) {
        return err("Supabase غير مضبوط على الاستضافة: شغّل supabase-brightbite.sql وحط SUPABASE_URL وSUPABASE_SERVICE_ROLE_KEY ثم أعد النشر", 503);
      }
      const state = await loadState();
      return json({ ok: true, clinic: state.settings.clinicNameEn, ...storage, time: new Date().toISOString() });
    }
    if (route === "public") return json({ ok: true, ...await read(publicData) });
    if (route === "me") {
      const s = session(req);
      if (!s) return json({ ok: true, user: null });
      return json({ ok: true, user: { role: s.role, id: s.id, email: s.email, name: s.name } });
    }
    if (route === "my-bookings") {
      const s = session(req);
      if (!s || s.role !== "patient") return err("سجل دخولك الأول", 401);
      const bookings = await read((state) =>
        state.bookings.filter((b) => b.patientId === s.id)
          .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)));
      return json({ ok: true, bookings });
    }
    if (route === "cron/automation") {
      // Vercel Cron بينده GET مع Authorization: Bearer CRON_SECRET
      const cronSecret = process.env.CRON_SECRET || "";
      if (!cronSecret) return err("CRON_SECRET غير مضبوط، نقطة الجدولة مقفولة بأمان", 503);
      const auth = req.headers.get("authorization") || "";
      const given = auth.startsWith("Bearer ") ? auth.slice(7) : req.headers.get("x-cron-secret") || "";
      if (!safeEqualText(given, cronSecret)) return err("غير مصرح", 401);
      const processed = await mutate(async (state) => {
        const n = await processDue(state);
        if (n) audit(state, "النظام", "تشغيل مجدول للأوتوميشن", `اتعالج ${n} عنصر`);
        return n;
      });
      return json({ ok: true, processed });
    }
    if (route === "admin/state") {
      const s = session(req);
      if (!s || s.role !== "admin") return err("غير مصرح", 401);
      return json({ ok: true, ...await read(adminData) });
    }
    return err("مسار غير موجود", 404);
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const route = path.join("/");
  const machineRoute = route === "cron/automation" || route.startsWith("webhooks/");
  if (!machineRoute && !isSameOriginRequest(req)) {
    return err("طلب مرفوض لحماية الجلسة (CSRF): أعد تحميل الصفحة وحاول من الموقع نفسه", 403);
  }
  const data = await body(req);
  try {
    // ---------- حسابات المرضى ----------
    if (route === "auth/register") {
      const name = safeText(data.name, 80);
      const email = safeText(data.email, 120).toLowerCase();
      const phone = normalizePhone(safeText(data.phone, 20));
      const password = String(data.password || "");
      if (name.length < 2) return err("اكتب اسمك بالكامل");
      if (!isEmail(email)) return err("اكتب بريد إلكتروني صحيح");
      if (phone.replace(/\D/g, "").length < 10) return err("اكتب رقم موبايل صحيح");
      if (password.length < 8) return err("كلمة المرور 8 حروف أو أرقام على الأقل");
      const result = await mutate((state) => {
        if (!consumeRateLimit(state, `register:${requestIp(req)}`, 5, 60 * 60 * 1000)) {
          return { error: "محاولات إنشاء حساب كتير من نفس الاتصال، استنى شوية", status: 429 };
        }
        if (state.patients.some((p) => p.email === email && p.passwordHash)) return { error: "الإيميل ده مسجل قبل كده، سجل دخول", status: 409 };
        const existing = state.patients.find((p) => p.email === email);
        const patient = existing || {
          id: uid("pt"), name, email, phone, passwordHash: "", notes: "",
          blocked: false, createdAt: new Date().toISOString(),
        };
        patient.name = name; patient.phone = phone;
        patient.passwordHash = hashPassword(password);
        if (!existing) state.patients.unshift(patient);
        audit(state, name, "إنشاء حساب مريض", email);
        return { patient };
      });
      if ("error" in result) return err(result.error as string, (result.status as number) || 409);
      const p = result.patient!;
      const token = signSession({ role: "patient", id: p.id, email: p.email, name: p.name });
      return json({ ok: true, user: { role: "patient", id: p.id, email: p.email, name: p.name } }, 200,
        { "Set-Cookie": sessionCookieHeader(token) });
    }

    if (route === "auth/login") {
      const email = safeText(data.email, 120).toLowerCase();
      const password = String(data.password || "");
      const result = await mutate((state) => {
        const limit = checkLoginLimit(state, `patient:${requestIp(req)}:${email}`);
        if (limit) return { error: limit, status: 429 };
        const patient = state.patients.find((p) => p.email === email && p.passwordHash);
        if (!patient || !verifyPassword(password, patient.passwordHash)) {
          recordLoginFail(state, `patient:${requestIp(req)}:${email}`);
          return { error: "الإيميل أو كلمة المرور غلط", status: 401 };
        }
        if (patient.blocked) return { error: "الحساب موقوف، كلّم العيادة", status: 403 };
        delete state.loginAttempts[`patient:${requestIp(req)}:${email}`];
        patient.lastLoginAt = new Date().toISOString();
        return { patient };
      });
      if ("error" in result) return err(result.error as string, result.status as number);
      const p = result.patient!;
      const token = signSession({ role: "patient", id: p.id, email: p.email, name: p.name });
      return json({ ok: true, user: { role: "patient", id: p.id, email: p.email, name: p.name } }, 200,
        { "Set-Cookie": sessionCookieHeader(token) });
    }

    if (route === "auth/logout") {
      return json({ ok: true }, 200, { "Set-Cookie": clearCookieHeader() });
    }

    // ---------- الحجز ----------
    if (route === "bookings") {
      const s = session(req);
      if (!s || s.role !== "patient") return err("لازم تعمل حساب أو تسجل دخول قبل الحجز", 401);
      const date = safeText(data.date, 10);
      const time = safeText(data.time, 5);
      const doctorId = safeText(data.doctorId, 60);
      const complaint = safeText(data.complaint, 600);
      const plan: Plan = data.plan === "single" ? "single" : "family";
      const members = Math.min(6, Math.max(1, Number(data.familyMembers) || 1));
      const serviceIds = Array.isArray(data.serviceIds) ? data.serviceIds.map(String).slice(0, 6) : [];
      if (!complaint) return err("اكتب بتشتكي من إيه — الشكوى لازم توصل للدكتور قبل زيارتك");
      if (!serviceIds.length) return err("اختار خدمة واحدة على الأقل");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return err("اختار يوم وميعاد صحيحين");
      if (new Date(`${date}T${time}:00`).getTime() <= Date.now() + 30 * 60 * 1000) return err("الميعاد ده عدى، اختار ميعاد تاني");

      const result = await mutate(async (state) => {
        const patient = state.patients.find((p) => p.id === s.id);
        if (!patient || patient.blocked) return { error: "الحساب غير متاح، كلّم العيادة", status: 403 };
        if (!consumeRateLimit(state, `booking:${patient.id}`, 20, 60 * 60 * 1000)) {
          return { error: "حجوزات كتير في وقت قصير، استنى شوية أو كلّم العيادة", status: 429 };
        }
        const services = state.services.filter((sv) => sv.active && serviceIds.includes(sv.id));
        if (services.length !== serviceIds.length) return { error: "في خدمة غير متاحة حاليًا", status: 400 };
        const day = availability(state, doctorId).find((d) => d.date === date);
        const slot = day?.slots.find((sl) => sl.time === time);
        if (!slot || slot.taken || !slot.freeDoctors.length) return { error: "الميعاد ده اتحجز خلاص، اختار ميعاد تاني", status: 409 };
        const doctor = state.doctors.find((d) => d.id === (doctorId || slot.freeDoctors[0]));
        if (!doctor) return { error: "الدكتور غير متاح في الميعاد ده", status: 409 };
        const total = services.reduce((sum, sv) => sum + (plan === "family" ? (sv.familyPrice ?? 0) : sv.singlePrice), 0);
        const booking: Booking = {
          id: uid("bk"), code: bookingCode(), patientId: patient.id,
          patientName: patient.name, patientEmail: patient.email, patientPhone: patient.phone,
          doctorId: doctor.id, doctorName: doctor.name, date, time,
          serviceIds: services.map((sv) => sv.id), serviceNames: services.map((sv) => sv.name),
          complaint, calmVisit: Boolean(data.calmVisit), plan, familyMembers: members,
          totalToday: total, monthly: plan === "family" ? members * state.settings.familyMonthly : 0,
          status: "pending", source: "site",
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          history: [{ at: new Date().toISOString(), action: "حجز من الموقع", by: patient.name }],
        };
        state.bookings.unshift(booking);
        onBookingCreated(state, booking);
        audit(state, patient.name, "حجز جديد", `${booking.code} · ${dayLabel(date)} ${time} · ${booking.serviceNames.join(" + ")}`);
        await processDue(state);
        return { booking };
      });
      if ("error" in result) return err(result.error as string, result.status as number);
      return json({ ok: true, booking: result.booking });
    }

    if (route === "bookings/cancel") {
      const s = session(req);
      if (!s || s.role !== "patient") return err("سجل دخولك الأول", 401);
      const id = safeText(data.id, 80);
      const result = await mutate((state) => {
        const booking = state.bookings.find((b) => b.id === id && b.patientId === s.id);
        if (!booking) return { error: "الحجز مش موجود" };
        if (!["pending", "confirmed"].includes(booking.status)) return { error: "الحجز ده مش قابل للإلغاء من هنا" };
        booking.status = "cancelled";
        booking.updatedAt = new Date().toISOString();
        booking.history.push({ at: booking.updatedAt, action: "إلغاء من المريض", by: s.name });
        onBookingStatus(state, booking, "cancelled");
        audit(state, s.name, "إلغاء حجز", booking.code);
        return { booking };
      });
      if ("error" in result) return err(result.error as string, 400);
      return json({ ok: true, booking: result.booking });
    }

    // ---------- تواصل ----------
    if (route === "contact") {
      const name = safeText(data.name, 80);
      const phone = normalizePhone(safeText(data.phone, 20));
      const email = safeText(data.email, 120).toLowerCase();
      const subject = safeText(data.subject, 120) || "استفسار من الموقع";
      const message = safeText(data.message, 1200);
      if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || message.length < 5) {
        return err("اكتب الاسم ورقم موبايل صحيح ورسالتك");
      }
      if (email && !isEmail(email)) return err("اكتب بريد إلكتروني صحيح أو سيبه فاضي");
      const contactResult = await mutate(async (state) => {
        if (!consumeRateLimit(state, `contact:${requestIp(req)}`, 5, 15 * 60 * 1000)) {
          return { error: "رسائل كتير في وقت قصير، استنى شوية أو كلمنا واتساب", status: 429 };
        }
        state.outbox.unshift({
          id: uid("out"), channel: "doctor_alert", to: state.settings.phone,
          title: `رسالة تواصل: ${subject}`,
          body: `${name} (${phone}${email ? ` · ${email}` : ""}): ${message}`,
          status: "queued", scheduledFor: new Date().toISOString(), createdAt: new Date().toISOString(),
        });
        audit(state, name, "رسالة تواصل من الموقع", subject);
        await processDue(state);
        return { ok: true };
      });
      if ("error" in contactResult) return err(contactResult.error as string, contactResult.status as number);
      return json({ ok: true, message: "وصلتنا رسالتك، هنرد عليك في أقرب وقت عمل" });
    }

    // ---------- الأدمن ----------
    if (route === "admin/login") {
      const email = safeText(data.email, 120).toLowerCase();
      const password = String(data.password || "");
      const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
      const adminPassword = process.env.ADMIN_PASSWORD || "";
      if (!adminEmail || !adminPassword) {
        return err("حساب الأدمن لسه ما اتضبطش: حط ADMIN_EMAIL وADMIN_PASSWORD في متغيرات بيئة الاستضافة واعمل إعادة نشر", 503);
      }
      if (process.env.NODE_ENV === "production" && adminPassword.length < 12) {
        return err("ADMIN_PASSWORD ضعيفة: خليها 12 حرفًا أو أكثر في متغيرات بيئة الاستضافة ثم أعد النشر", 503);
      }
      const result = await mutate((state) => {
        const limit = checkLoginLimit(state, `admin:${requestIp(req)}:${email}`);
        if (limit) return { error: limit, status: 429 };
        const okEmail = safeEqualText(email, adminEmail);
        const okPass = safeEqualText(password, adminPassword);
        if (!okEmail || !okPass) {
          recordLoginFail(state, `admin:${requestIp(req)}:${email}`);
          return { error: "بيانات الدخول غلط", status: 401 };
        }
        delete state.loginAttempts[`admin:${requestIp(req)}:${email}`];
        audit(state, "الأدمن", "تسجيل دخول", email);
        return { ok: true };
      });
      if ("error" in result) return err(result.error as string, result.status as number);
      const token = signSession({ role: "admin", id: "admin", email: adminEmail, name: "إدارة العيادة" }, 7);
      return json({ ok: true, user: { role: "admin", email: adminEmail, name: "إدارة العيادة" } }, 200,
        { "Set-Cookie": sessionCookieHeader(token, 7) });
    }

    if (route === "admin/action") {
      const s = session(req);
      if (!s || s.role !== "admin") return err("غير مصرح", 401);
      const action = safeText(data.action, 60);
      const result = await mutate(async (state) => {
        const nowIso = new Date().toISOString();
        switch (action) {
          case "booking-status": {
            const booking = state.bookings.find((b) => b.id === data.id);
            const status = data.status as BookingStatus;
            if (!booking || !["pending", "confirmed", "completed", "cancelled", "no_show"].includes(status)) return { error: "حجز أو حالة غير صحيحة" };
            booking.status = status;
            booking.updatedAt = nowIso;
            booking.history.push({ at: nowIso, action: `تغيير الحالة إلى ${status}`, by: "الأدمن" });
            onBookingStatus(state, booking, status);
            audit(state, "الأدمن", "تغيير حالة حجز", `${booking.code} ← ${status}`);
            await processDue(state);
            return { ok: true };
          }
          case "booking-create": {
            const date = safeText(data.date, 10); const time = safeText(data.time, 5);
            const doctor = state.doctors.find((d) => d.id === data.doctorId);
            const name = safeText(data.patientName, 80);
            const phone = normalizePhone(safeText(data.patientPhone, 20));
            const email = safeText(data.patientEmail, 120).toLowerCase();
            const complaint = safeText(data.complaint, 600);
            const serviceIds = Array.isArray(data.serviceIds) ? data.serviceIds.map(String) : [];
            const services = state.services.filter((sv) => serviceIds.includes(sv.id));
            if (!doctor || !name || phone.length < 10 || !complaint || !services.length) return { error: "كمّل اسم المريض وتليفونه والشكوى وخدمة واحدة على الأقل والدكتور" };
            const clash = state.bookings.some((b) => b.date === date && b.time === time && b.doctorId === doctor.id && ["pending", "confirmed"].includes(b.status));
            if (clash) return { error: "الدكتور عنده حجز في نفس الميعاد" };
            let patient = state.patients.find((p) => (email && p.email === email) || p.phone === phone);
            if (!patient) {
              patient = { id: uid("pt"), name, email: email || `${phone}@no-email.local`, phone, passwordHash: "", notes: "", blocked: false, createdAt: nowIso };
              state.patients.unshift(patient);
            }
            const plan: Plan = data.plan === "single" ? "single" : "family";
            const members = Math.min(6, Math.max(1, Number(data.familyMembers) || 1));
            const booking: Booking = {
              id: uid("bk"), code: bookingCode(), patientId: patient.id,
              patientName: name, patientEmail: patient.email, patientPhone: phone,
              doctorId: doctor.id, doctorName: doctor.name, date, time,
              serviceIds: services.map((sv) => sv.id), serviceNames: services.map((sv) => sv.name),
              complaint, calmVisit: Boolean(data.calmVisit), plan, familyMembers: members,
              totalToday: services.reduce((sum, sv) => sum + (plan === "family" ? (sv.familyPrice ?? 0) : sv.singlePrice), 0),
              monthly: plan === "family" ? members * state.settings.familyMonthly : 0,
              status: "confirmed", source: "admin", createdAt: nowIso, updatedAt: nowIso,
              history: [{ at: nowIso, action: "حجز يدوي من الأدمن", by: "الأدمن" }],
            };
            state.bookings.unshift(booking);
            onBookingCreated(state, booking);
            audit(state, "الأدمن", "حجز يدوي", `${booking.code} · ${name}`);
            await processDue(state);
            return { ok: true, booking };
          }
          case "service-save": {
            const svc = data.service as Record<string, unknown>;
            const id = safeText(svc?.id, 60) || uid("svc");
            const existing = state.services.find((sv) => sv.id === id);
            const record = {
              id,
              name: safeText(svc?.name, 80),
              description: safeText(svc?.description, 220),
              duration: safeText(svc?.duration, 40),
              singlePrice: Math.max(0, Number(svc?.singlePrice) || 0),
              familyPrice: svc?.familyPrice === null || svc?.familyPrice === "" ? null : Math.max(0, Number(svc?.familyPrice) || 0),
              pose: Math.min(5, Math.max(1, Number(svc?.pose) || 1)),
              active: svc?.active !== false,
              sort: Number(svc?.sort) || state.services.length + 1,
            };
            if (!record.name) return { error: "اسم الخدمة مطلوب" };
            if (existing) Object.assign(existing, record); else state.services.push(record);
            audit(state, "الأدمن", existing ? "تعديل خدمة" : "إضافة خدمة", record.name);
            return { ok: true };
          }
          case "service-delete": {
            state.services = state.services.filter((sv) => sv.id !== data.id);
            audit(state, "الأدمن", "حذف خدمة", String(data.id));
            return { ok: true };
          }
          case "doctor-save": {
            const doc = data.doctor as Record<string, unknown>;
            const id = safeText(doc?.id, 60) || uid("dr");
            const existing = state.doctors.find((d) => d.id === id);
            const record = {
              id, name: safeText(doc?.name, 80), title: safeText(doc?.title, 100),
              specialty: safeText(doc?.specialty, 80), bio: safeText(doc?.bio, 300),
              room: safeText(doc?.room, 40), active: doc?.active !== false,
              sort: Number(doc?.sort) || state.doctors.length + 1,
            };
            if (!record.name) return { error: "اسم الدكتور مطلوب" };
            if (existing) Object.assign(existing, record); else state.doctors.push(record);
            audit(state, "الأدمن", existing ? "تعديل دكتور" : "إضافة دكتور", record.name);
            return { ok: true };
          }
          case "doctor-delete": {
            state.doctors = state.doctors.filter((d) => d.id !== data.id);
            audit(state, "الأدمن", "حذف دكتور", String(data.id));
            return { ok: true };
          }
          case "patient-save": {
            const patient = state.patients.find((p) => p.id === data.id);
            if (!patient) return { error: "المريض مش موجود" };
            patient.notes = safeText(data.notes, 500);
            patient.blocked = Boolean(data.blocked);
            if (data.newPassword) {
              const pw = String(data.newPassword);
              if (pw.length < 8) return { error: "كلمة المرور الجديدة 8 على الأقل" };
              patient.passwordHash = hashPassword(pw);
            }
            audit(state, "الأدمن", "تعديل مريض", patient.name);
            return { ok: true };
          }
          case "slot-block": {
            const date = safeText(data.date, 10); const time = safeText(data.time, 5);
            if (!date || !time) return { error: "اختار اليوم والميعاد" };
            state.blockedSlots.push({
              id: uid("blk"), date, time,
              doctorId: safeText(data.doctorId, 60),
              reason: safeText(data.reason, 160) || "مغلق من الإدارة",
            });
            audit(state, "الأدمن", "إغلاق ميعاد", `${date} ${time}`);
            return { ok: true };
          }
          case "slot-unblock": {
            state.blockedSlots = state.blockedSlots.filter((b) => b.id !== data.id);
            audit(state, "الأدمن", "فتح ميعاد", String(data.id));
            return { ok: true };
          }
          case "settings-save": {
            const st = data.settings as Record<string, unknown>;
            state.settings = {
              ...state.settings,
              clinicName: safeText(st?.clinicName, 60) || state.settings.clinicName,
              clinicNameEn: safeText(st?.clinicNameEn, 60) || state.settings.clinicNameEn,
              tagline: safeText(st?.tagline, 100),
              phone: normalizePhone(safeText(st?.phone, 20)),
              whatsapp: normalizePhone(safeText(st?.whatsapp, 20)).replace(/^\+/, ""),
              email: safeText(st?.email, 120),
              address: safeText(st?.address, 200),
              hours: safeText(st?.hours, 220),
              familyMonthly: Math.max(0, Number(st?.familyMonthly) || 0),
              currency: safeText(st?.currency, 12) || "ج.م",
              announcement: safeText(st?.announcement, 200),
            };
            audit(state, "الأدمن", "تعديل إعدادات العيادة", state.settings.clinicName);
            return { ok: true };
          }
          case "rule-save": {
            const rule = state.rules.find((r) => r.id === data.id);
            if (!rule) return { error: "القاعدة مش موجودة" };
            rule.enabled = Boolean(data.enabled);
            if (typeof data.template === "string" && data.template.trim()) rule.template = safeText(data.template, 900);
            audit(state, "الأدمن", "تعديل قاعدة أوتوميشن", `${rule.name} ← ${rule.enabled ? "مفعلة" : "موقوفة"}`);
            return { ok: true };
          }
          case "integration-save": {
            const integration = state.integrations.find((i) => i.id === data.id);
            if (!integration) return { error: "التكامل مش موجود" };
            integration.enabled = Boolean(data.enabled);
            const fields = (data.fields || {}) as Record<string, unknown>;
            for (const field of integration.fields) {
              if (!(field.key in fields)) continue;
              const value = safeText(fields[field.key], 600);
              if (!value) continue; // فاضي = سيب القديم زي ما هو
              if (value.startsWith("••••")) continue; // القيمة المقنعة ما تتخزنش
              field.value = field.secret ? encryptValue(value) : value;
            }
            audit(state, "الأدمن", "تعديل تكامل", `${integration.name} ← ${integration.enabled ? "مفعّل" : "موقوف"}`);
            return { ok: true };
          }
          case "integration-test": {
            const integration = state.integrations.find((i) => i.id === data.id);
            if (!integration) return { error: "التكامل مش موجود" };
            const webhook = integration.fields.find((f) => f.key === "webhookUrl")?.value || "";
            const hasKey = integration.fields.some((f) => f.secret && f.value);
            let resultText: string;
            if (webhook) {
              try {
                const res = await fetch(webhook, {
                  method: "POST", headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ type: "brightbite_test_ping", integration: integration.id }),
                  signal: AbortSignal.timeout(8000),
                });
                resultText = res.ok ? `الـWebhook رد بنجاح (${res.status}) — اختبار اتصال فقط، ما اتبعتش رسالة لمريض`
                  : `الـWebhook رد بـ ${res.status}، راجع الرابط عند المزود`;
              } catch (e) {
                resultText = `تعذر الوصول للـWebhook: ${(e as Error).message}`;
              }
            } else if (hasKey) {
              resultText = "المفتاح محفوظ ومشفر. الإرسال الفعلي محتاج Webhook إرسال من مزودك أو ربط API مباشر.";
            } else {
              resultText = "لسه ما فيش مفاتيح محفوظة للتكامل ده.";
            }
            integration.lastTestAt = nowIso;
            integration.lastTestResult = resultText;
            audit(state, "الأدمن", "اختبار تكامل", `${integration.name}: ${resultText}`);
            return { ok: true, message: resultText };
          }
          case "automation-run": {
            const processed = await processDue(state);
            audit(state, "الأدمن", "تشغيل الأوتوميشن يدويًا", `اتعالج ${processed} عنصر مستحق`);
            return { ok: true, message: processed ? `اتعالج ${processed} عنصر مستحق دلوقتي` : "ما فيش عناصر مستحقة دلوقتي — المجدول هيشتغل في ميعاده لوحده" };
          }
          case "outbox-retry": {
            const item = state.outbox.find((o) => o.id === data.id);
            if (!item) return { error: "العنصر مش موجود" };
            item.status = "queued";
            item.scheduledFor = nowIso;
            await dispatchOutbox(state, item);
            return { ok: true, message: item.note || item.status };
          }
          default:
            return { error: "إجراء غير معروف" };
        }
      });
      if ("error" in result) return err(result.error as string, 400);
      return json({ ok: true, message: (result as { message?: string }).message, ...await read(adminData) });
    }

    // ---------- الأوتوميشن المجدول ----------
    if (route === "cron/automation") {
      const cronSecret = process.env.CRON_SECRET || "";
      const given = req.headers.get("x-cron-secret") || safeText(data.secret, 200);
      if (!cronSecret) return err("CRON_SECRET غير مضبوط، نقطة الجدولة مقفولة بأمان", 503);
      if (!safeEqualText(given, cronSecret)) return err("غير مصرح", 401);
      const processed = await mutate(async (state) => {
        const n = await processDue(state);
        if (n) audit(state, "النظام", "تشغيل مجدول للأوتوميشن", `اتعالج ${n} عنصر`);
        return n;
      });
      return json({ ok: true, processed });
    }

    // ---------- Webhooks واردة ----------
    if (route === "webhooks/whatsapp" || route === "webhooks/payments") {
      const integrationId = route.endsWith("whatsapp") ? "whatsapp" : "payments";
      const state = await loadState();
      const integration = state.integrations.find((i) => i.id === integrationId);
      const secretField = integration?.fields.find((f) => f.key === "verifyToken" || f.key === "webhookSecret");
      const expected = secretField ? decryptValue(secretField.value) : "";
      if (!expected) return err("الـWebhook مقفول لحد ما تحفظ سر التحقق من صفحة التكاملات", 503);
      const given = req.headers.get("x-webhook-secret") || "";
      const ok = safeEqualText(given, expected);
      if (!ok) return err("توقيع غير صحيح", 401);
      await mutate((st) => audit(st, "النظام", `Webhook وارد (${integrationId})`, "تم الاستلام والتحقق"));
      return json({ ok: true, received: true });
    }

    return err("مسار غير موجود", 404);
  } catch (e) {
    return serverError(e);
  }
}
