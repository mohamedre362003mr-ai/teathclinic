// اختبار API شامل ضد خادم شغال: على الاستضافة لازم Supabase يكون مضبوطًا،
// ومحليًا شغّل npm run dev عشان ملف التطوير المحلي يشتغل (Production بيرفض اللوكال).
// بيحتاج ADMIN_EMAIL وADMIN_PASSWORD وCRON_SECRET مضبوطين في بيئة الخادم بنفس القيم هنا
const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@test.local";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "test-admin-pass-123";
const CRON_SECRET = process.env.CRON_SECRET || "test-cron-secret-123456";

let passed = 0, failed = 0;
function check(name, cond, extra = "") {
  if (cond) { passed++; console.log(`✅ ${name}`); }
  else { failed++; console.log(`❌ ${name} ${extra}`); }
}

async function call(path, { method = "GET", body, cookie, headers = {} } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(method === "POST" ? { Origin: BASE } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  const setCookie = res.headers.get("set-cookie") || "";
  return { status: res.status, data, cookie: setCookie.split(";")[0] };
}

const health = await call("/api/health");
check("health", health.data.ok === true, JSON.stringify(health.data));

const pub = await call("/api/public");
check("public services=6", pub.data.services?.length === 6);
check("public doctors>=4", pub.data.doctors?.length >= 4);
check("availability 14 days", pub.data.availability?.length === 14);
const day = pub.data.availability.find((d) => d.freeCount > 0);
const slot = day?.slots.find((s) => !s.taken);
check("free slot exists", Boolean(day && slot));

// حساب الأسعار: خطة عائلة أول 3 خدمات = 0+450+150=600، زيارة واحدة=1550، +تبييض عائلة=2900
const svc = Object.fromEntries(pub.data.services.map((s) => [s.id, s]));
const fam3 = ["checkup", "hygienist", "fluoride"].reduce((a, id) => a + (svc[id].familyPrice ?? 0), 0);
const single3 = ["checkup", "hygienist", "fluoride"].reduce((a, id) => a + svc[id].singlePrice, 0);
check("family first3 = 600", fam3 === 600, String(fam3));
check("single first3 = 1550", single3 === 1550, String(single3));
check("family +whitening = 2900", fam3 + svc.whitening.familyPrice === 2900);

// حجز من غير حساب مرفوض
const noAuth = await call("/api/bookings", { method: "POST", body: {
  date: day.date, time: slot.time, serviceIds: ["checkup"], complaint: "وجع", plan: "family", familyMembers: 1 } });
check("booking without account rejected", noAuth.status === 401, String(noAuth.status));

const csrf = await call("/api/auth/login", { method: "POST",
  headers: { Origin: "https://evil.example" },
  body: { email: "x@test.local", password: "whatever-123" } });
check("cross-origin POST rejected (CSRF)", csrf.status === 403, String(csrf.status));

const email = `patient-${Date.now()}@test.local`;
const reg = await call("/api/auth/register", { method: "POST", body: {
  name: "مريض اختبار", email, phone: "01009998877", password: "patient-pass-123" } });
check("register patient", reg.data.ok === true && Boolean(reg.cookie), JSON.stringify(reg.data));
const patientCookie = reg.cookie;

// شكوى فاضية مرفوضة
const noComplaint = await call("/api/bookings", { method: "POST", cookie: patientCookie, body: {
  date: day.date, time: slot.time, serviceIds: ["checkup"], complaint: "  ", plan: "family", familyMembers: 1 } });
check("empty complaint rejected", noComplaint.status === 400, String(noComplaint.status));

const booking = await call("/api/bookings", { method: "POST", cookie: patientCookie, body: {
  date: day.date, time: slot.time, serviceIds: ["checkup", "hygienist", "fluoride"],
  complaint: "وجع في ضرس خلفي مع البارد من 3 أيام", calmVisit: true, plan: "family", familyMembers: 3 } });
check("booking created", booking.data.ok === true, JSON.stringify(booking.data));
check("booking total 600", booking.data.booking?.totalToday === 600, String(booking.data.booking?.totalToday));
check("booking monthly 540", booking.data.booking?.monthly === 540, String(booking.data.booking?.monthly));
check("booking code BB-", String(booking.data.booking?.code || "").startsWith("BB-"));

const mine = await call("/api/my-bookings", { cookie: patientCookie });
check("my bookings contains new", mine.data.bookings?.some((b) => b.id === booking.data.booking.id));

// أدمن: دخول غلط ثم صح
const badAdmin = await call("/api/admin/login", { method: "POST", body: { email: ADMIN_EMAIL, password: "wrong-password" } });
check("admin wrong password rejected", badAdmin.status === 401, String(badAdmin.status));
const admin = await call("/api/admin/login", { method: "POST", body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
check("admin login", admin.data.ok === true && Boolean(admin.cookie), JSON.stringify(admin.data));
const adminCookie = admin.cookie;

const adminState = await call("/api/admin/state", { cookie: adminCookie });
check("admin state", adminState.data.ok === true && adminState.data.bookings.length > 0);
const outboxForBooking = adminState.data.outbox.filter((o) => o.bookingId === booking.data.booking.id);
check("automation generated confirm+doctor alert+reminder+ai call", outboxForBooking.length >= 4,
  JSON.stringify(outboxForBooking.map((o) => o.channel)));
check("doctor alert carries complaint",
  outboxForBooking.some((o) => o.channel === "doctor_alert" && o.body.includes("وجع في ضرس")));
check("no integration secret leaked",
  !JSON.stringify(adminState.data.integrations).includes("enc:"));

// تأكيد من الأدمن ثم إلغاء من المريض
const confirm = await call("/api/admin/action", { method: "POST", cookie: adminCookie, body: {
  action: "booking-status", id: booking.data.booking.id, status: "confirmed" } });
check("admin confirms booking", confirm.data.ok === true);
const cancel = await call("/api/bookings/cancel", { method: "POST", cookie: patientCookie,
  body: { id: booking.data.booking.id } });
check("patient cancels booking", cancel.data.booking?.status === "cancelled");

// كرون: من غير سر مرفوض، بالسر يشتغل
const cronBad = await call("/api/cron/automation", { method: "POST", body: {} });
check("cron without secret rejected", [401, 503].includes(cronBad.status), String(cronBad.status));
const cronOk = await call("/api/cron/automation", { headers: { Authorization: `Bearer ${CRON_SECRET}` } });
check("cron with secret runs", cronOk.data.ok === true, JSON.stringify(cronOk.data));

// تواصل
const contact = await call("/api/contact", { method: "POST", body: {
  name: "زائر", phone: "01112223334", subject: "استفسار", message: "عايز أعرف سعر التبييض" } });
check("contact message accepted", contact.data.ok === true, JSON.stringify(contact.data));

// ويبهوك مقفول من غير سر محفوظ
const hook = await call("/api/webhooks/whatsapp", { method: "POST", body: { test: true } });
check("webhook locked without saved secret", [401, 503].includes(hook.status), String(hook.status));

// مريض ما يقدرش يدخل أدمن
const patientAdmin = await call("/api/admin/state", { cookie: patientCookie });
check("patient cannot read admin state", patientAdmin.status === 401, String(patientAdmin.status));

console.log(`\nالنتيجة: ${passed} ناجح، ${failed} فاشل`);
process.exit(failed ? 1 : 0);
