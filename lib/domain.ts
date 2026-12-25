export type Plan = "single" | "family";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
export type OutboxStatus = "queued" | "scheduled" | "simulated" | "sent" | "failed" | "cancelled";

export interface Settings {
  clinicName: string;
  clinicNameEn: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
  familyMonthly: number;
  currency: string;
  announcement: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  duration: string;
  singlePrice: number;
  familyPrice: number | null; // null = مشمول في خطة العائلة
  pose: number; // 1..5 صورة بيتسي في الإيصال
  active: boolean;
  sort: number;
}

export interface Doctor {
  id: string;
  name: string;
  title: string;
  specialty: string;
  bio: string;
  room: string;
  active: boolean;
  sort: number;
}

export interface Patient {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  notes: string;
  blocked: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Booking {
  id: string;
  code: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  serviceIds: string[];
  serviceNames: string[];
  complaint: string;
  calmVisit: boolean;
  plan: Plan;
  familyMembers: number;
  totalToday: number;
  monthly: number;
  status: BookingStatus;
  source: "site" | "admin" | "demo";
  createdAt: string;
  updatedAt: string;
  history: { at: string; action: string; by: string }[];
}

export interface BlockedSlot {
  id: string;
  date: string;
  time: string;
  doctorId: string; // "" = العيادة كلها
  reason: string;
}

export interface OutboxItem {
  id: string;
  bookingId?: string;
  channel: "whatsapp" | "sms" | "email" | "ai_call" | "doctor_alert";
  to: string;
  title: string;
  body: string;
  status: OutboxStatus;
  scheduledFor: string;
  createdAt: string;
  processedAt?: string;
  note?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  channel: OutboxItem["channel"];
  timing: string;
  template: string;
}

export interface IntegrationField {
  key: string;
  label: string;
  secret?: boolean;
  hint: string;
  value: string; // القيم السرية مشفرة، ولا ترجع كاملة للواجهة أبدًا
}

export interface Integration {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  fields: IntegrationField[];
  lastTestAt?: string;
  lastTestResult?: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface ClinicState {
  version: number;
  settings: Settings;
  services: Service[];
  doctors: Doctor[];
  patients: Patient[];
  bookings: Booking[];
  blockedSlots: BlockedSlot[];
  outbox: OutboxItem[];
  rules: AutomationRule[];
  integrations: Integration[];
  audit: AuditEntry[];
  loginAttempts: Record<string, { count: number; lockedUntil: number }>;
  rateLimits?: Record<string, { count: number; resetAt: number }>;
}

export const POSES = [1, 2, 3, 4, 5].map((n) => ({
  n,
  src: `https://media.buildmotions.com/templates/brightbite/v1/brightbite-pose-${n}.webp`,
  small: `https://media.buildmotions.com/templates/brightbite/v1/brightbite-pose-${n}-sm.webp`,
}));

export function poseSrc(n: number, small = false) {
  return `https://media.buildmotions.com/templates/brightbite/v1/brightbite-pose-${n}${small ? "-sm" : ""}.webp`;
}

export const WEEKDAY_NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

// مواعيد العمل: السبت إلى الخميس، الجمعة إجازة.
// الثلاثاء والخميس سهرة لحد 19:30، والسبت نص يوم.
export function slotTimesFor(weekday: number): string[] {
  if (weekday === 5) return [];
  if (weekday === 6) return ["09:00", "09:45", "10:30", "11:15", "12:00"];
  const base = ["08:30", "09:15", "10:00", "11:30", "14:00", "15:15", "16:30", "17:45"];
  if (weekday === 2 || weekday === 4) base.push("18:45", "19:30");
  return base;
}

// مواعيد محجوزة افتراضيًا في العرض التجريبي (نفس نمط البرومبت، متكيفة مع أسبوعنا)
export const DEMO_TAKEN: Record<number, string[]> = {
  6: ["09:45", "11:15"], // السبت
  0: ["09:15", "14:00", "16:30"], // الأحد
  1: ["08:30", "15:15", "18:45"], // الاثنين (لا سهرة، 18:45 تُتجاهل)
  2: ["10:00", "11:30", "18:45"], // الثلاثاء
  3: ["09:15", "15:15", "17:45"], // الأربعاء
  4: ["08:30", "10:00", "14:00", "16:30"], // الخميس
};

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function nextDays(count: number, from = new Date()): { date: string; weekday: number; label: string; dayNum: number; monthLabel: string }[] {
  const out = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (out.length < count) {
    const wd = cursor.getDay();
    if (wd !== 5) {
      out.push({
        date: isoDate(cursor),
        weekday: wd,
        label: WEEKDAY_NAMES[wd],
        dayNum: cursor.getDate(),
        monthLabel: cursor.toLocaleDateString("ar-EG", { month: "long" }),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`;
}

export function bookingCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `BB-${s}`;
}

const now = () => new Date().toISOString();

function demoBooking(
  daysAhead: number,
  time: string,
  doctor: Doctor,
  patient: { name: string; email: string; phone: string },
  serviceIds: string[],
  services: Service[],
  complaint: string,
  status: BookingStatus,
  plan: Plan = "family",
  members = 3,
): Booking {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  while (d.getDay() === 5) d.setDate(d.getDate() + 1);
  const picked = services.filter((s) => serviceIds.includes(s.id));
  const total = picked.reduce((sum, s) => sum + (plan === "family" ? (s.familyPrice ?? 0) : s.singlePrice), 0);
  return {
    id: uid("bk"),
    code: bookingCode(),
    patientId: "",
    patientName: patient.name,
    patientEmail: patient.email,
    patientPhone: patient.phone,
    doctorId: doctor.id,
    doctorName: doctor.name,
    date: isoDate(d),
    time,
    serviceIds,
    serviceNames: picked.map((s) => s.name),
    complaint,
    calmVisit: false,
    plan,
    familyMembers: members,
    totalToday: total,
    monthly: plan === "family" ? members * 180 : 0,
    status,
    source: "demo",
    createdAt: now(),
    updatedAt: now(),
    history: [{ at: now(), action: "حجز تجريبي للعرض", by: "النظام" }],
  };
}

export function seedState(): ClinicState {
  const services: Service[] = [
    { id: "checkup", name: "كشف وتنظيف", description: "فحص شامل وتنظيف وتلميع بلطف", duration: "45 دقيقة", singlePrice: 700, familyPrice: null, pose: 1, active: true, sort: 1 },
    { id: "hygienist", name: "جلسة تنظيف عميق", description: "تنظيف عميق وتدريب عملي على الفرشاة والخيط", duration: "40 دقيقة", singlePrice: 600, familyPrice: 450, pose: 2, active: true, sort: 2 },
    { id: "fluoride", name: "فلورايد وقائي", description: "طبقة حماية سريعة تقوّي المينا", duration: "10 دقائق", singlePrice: 250, familyPrice: 150, pose: 3, active: true, sort: 3 },
    { id: "sealants", name: "سدّ شقوق الأسنان", description: "حماية الضروس الخلفية من التسوس، بدون حفر", duration: "15 دقيقة", singlePrice: 400, familyPrice: 300, pose: 3, active: true, sort: 4 },
    { id: "whitening", name: "تبييض لطيف", description: "قوالب منزلية متفصلة على مقاسك وجل تبييض آمن", duration: "زيارتان", singlePrice: 2900, familyPrice: 2300, pose: 4, active: true, sort: 5 },
    { id: "nightguard", name: "واقي ليلي", description: "واقي طري متفصل للي بيجزّوا على أسنانهم وهم نايمين", duration: "زيارتان", singlePrice: 2400, familyPrice: 1900, pose: 5, active: true, sort: 6 },
  ];
  const doctors: Doctor[] = [
    { id: "dr-sara", name: "د. سارة محمود", title: "استشارية طب أسنان الأطفال", specialty: "أطفال ووقاية", bio: "بتحوّل أول زيارة لذكرى حلوة، وبتشرح كل خطوة قبل ما تعملها.", room: "غرفة 1", active: true, sort: 1 },
    { id: "dr-omar", name: "د. عمر الشاذلي", title: "أخصائي تجميل وتبييض", specialty: "تبييض وابتسامة", bio: "بيخطط التبييض على درجة لونك الحالية وبيقولك النتيجة المتوقعة بصراحة.", room: "غرفة 2", active: true, sort: 2 },
    { id: "dr-nour", name: "د. نور الدين سامي", title: "أخصائي علاج جذور وتركيبات", specialty: "جذور وتركيبات", bio: "شغل هادي ودقيق، ووقت إضافي للي بيقلقوا من كرسي الأسنان.", room: "غرفة 3", active: true, sort: 3 },
    { id: "dr-mariam", name: "د. مريم عادل", title: "أخصائية صحة الفم واللثة", specialty: "تنظيف ولثة", bio: "جلسات تنظيف من غير استعجال، وخطة عناية منزلية بسيطة لكل سن.", room: "غرفة 4", active: true, sort: 4 },
  ];
  const patients: Patient[] = [
    { id: uid("pt"), name: "أحمد سامي", email: "ahmed.demo@example.com", phone: "01001234567", passwordHash: "", notes: "بيفضّل المواعيد بعد الشغل", blocked: false, createdAt: now() },
    { id: uid("pt"), name: "منى خالد", email: "mona.demo@example.com", phone: "01112345678", passwordHash: "", notes: "حساسية من البنج الموضعي القوي — تنبيه للطبيب", blocked: false, createdAt: now() },
    { id: uid("pt"), name: "يوسف علي", email: "youssef.demo@example.com", phone: "01223456789", passwordHash: "", notes: "طفل 7 سنين، بيحب الكرتون على السقف", blocked: false, createdAt: now() },
  ];
  const bookings = [
    demoBooking(0, "10:00", doctors[0], patients[2], ["checkup", "fluoride"], services, "ابني بيشتكي من وجع خفيف في ضرس خلفي وهو بياكل حلويات", "confirmed"),
    demoBooking(0, "14:00", doctors[3], patients[0], ["hygienist"], services, "نزيف لثة بسيط مع الفرشاة من أسبوعين", "confirmed", "single", 1),
    demoBooking(1, "16:30", doctors[1], patients[1], ["whitening"], services, "عايزة أبيّض قبل فرحي بشهر، وأسناني حساسة للبارد", "pending"),
    demoBooking(2, "09:15", doctors[2], patients[0], ["checkup", "nightguard"], services, "بصحى بوجع في الفك وصداع، ومراتي بتقول بجزّ على أسناني", "confirmed"),
    demoBooking(3, "11:30", doctors[0], patients[2], ["sealants", "fluoride"], services, "متابعة سد الشقوق للضروس اللبنية", "pending"),
    demoBooking(4, "15:15", doctors[3], patients[1], ["checkup", "hygienist", "fluoride"], services, "كشف دوري وتنظيف، آخر زيارة من سنة", "confirmed"),
  ];
  bookings.forEach((b, i) => { b.patientId = patients[i % patients.length].id; });

  const rules: AutomationRule[] = [
    { id: "booking-confirm", name: "تأكيد الحجز للمريض", description: "رسالة فورية أول ما الحجز يتعمل", enabled: true, channel: "whatsapp", timing: "فور الحجز", template: "أهلًا {name} 👋 حجزك في برايت بايت اتسجل: {services} يوم {day} الساعة {time} مع {doctor}. كود الحجز {code}. شكواك وصلت للدكتور: «{complaint}»" },
    { id: "doctor-alert", name: "تنبيه الطبيب بالحالة", description: "الحالة والشكوى والميعاد يوصلون للطبيب قبل الزيارة", enabled: true, channel: "doctor_alert", timing: "فور الحجز", template: "حالة جديدة {code}: {name} — {services} يوم {day} {time}. الشكوى: {complaint}. تليفون المريض: {phone}" },
    { id: "reminder", name: "تذكير قبل الزيارة", description: "تذكير قبل الموعد بيوم", enabled: true, channel: "whatsapp", timing: "قبل الموعد بـ24 ساعة", template: "تذكير لطيف يا {name}: زيارتك بكرة {day} الساعة {time} في برايت بايت مع {doctor}. لو حابب تأجل رد علينا هنا." },
    { id: "ai-call", name: "مكالمة تأكيد بالذكاء الاصطناعي", description: "مكالمة صوتية مهذبة لتأكيد الحضور قبل الزيارة", enabled: true, channel: "ai_call", timing: "قبل الموعد بـ4 ساعات", template: "مرحبًا {name}، معاك مساعد عيادة برايت بايت. بنأكد زيارتك يوم {day} الساعة {time} لخدمة {services}. لو الميعاد مناسب قول تمام، ولو حابب تأجل قول تأجيل." },
    { id: "cancel-followup", name: "متابعة الإلغاء", description: "عرض مواعيد بديلة بعد الإلغاء", enabled: true, channel: "whatsapp", timing: "فور الإلغاء", template: "تمام يا {name}، لغينا حجز {day} {time}. تحب نختار ميعاد تاني يناسبك؟ رد علينا وهنظبطه." },
    { id: "review", name: "طلب تقييم بعد الزيارة", description: "بعد اكتمال الزيارة بساعتين", enabled: true, channel: "whatsapp", timing: "بعد الزيارة بساعتين", template: "نورتنا يا {name} 🌿 يهمنا رأيك في زيارة النهاردة، ولو في أي ملحوظة قولنا هنا على طول." },
    { id: "noshow", name: "متابعة عدم الحضور", description: "رسالة هادية لو المريض ما جاش", enabled: true, channel: "sms", timing: "بعد الموعد بساعة", template: "أهلًا {name}، افتقدناك النهاردة في برايت بايت. لو حابب ميعاد جديد احجز من الموقع أو رد على الرسالة." },
  ];

  const integrations: Integration[] = [
    {
      id: "whatsapp", name: "واتساب بيزنس", description: "تأكيدات وتذكيرات ومتابعات واتساب. اربط مزودك (Meta Cloud API أو أي وسيط) من هنا.",
      enabled: false,
      fields: [
        { key: "provider", label: "المزود", hint: "مثال: Meta Cloud API / Twilio / Evolution", value: "" },
        { key: "phoneNumberId", label: "Phone Number ID", hint: "من لوحة Meta للمطورين", value: "" },
        { key: "accessToken", label: "Access Token", secret: true, hint: "يتخزن مشفر ولا يظهر تاني", value: "" },
        { key: "webhookUrl", label: "Webhook إرسال (اختياري)", hint: "لو مزودك بيستقبل POST جاهز، حط رابطه هنا وهنبعت عليه الرسائل", value: "" },
        { key: "verifyToken", label: "Verify Token للاستقبال", secret: true, hint: "لاستقبال ردود المرضى على /api/webhooks/whatsapp", value: "" },
      ],
    },
    {
      id: "sms", name: "رسائل SMS", description: "بديل احتياطي للتذكيرات للي مش على واتساب.",
      enabled: false,
      fields: [
        { key: "provider", label: "المزود", hint: "مثال: Twilio / Vonage / مزود محلي", value: "" },
        { key: "senderId", label: "اسم المرسل", hint: "الاسم اللي يظهر للمريض", value: "" },
        { key: "apiKey", label: "API Key", secret: true, hint: "يتخزن مشفر", value: "" },
        { key: "webhookUrl", label: "Webhook إرسال (اختياري)", hint: "رابط POST جاهز من مزودك", value: "" },
      ],
    },
    {
      id: "email", name: "البريد الإلكتروني", description: "تأكيدات وفواتير وملخصات على الإيميل.",
      enabled: false,
      fields: [
        { key: "provider", label: "المزود", hint: "مثال: Resend / SendGrid / SMTP", value: "" },
        { key: "fromEmail", label: "إيميل الإرسال", hint: "لازم يكون موثق عند المزود", value: "" },
        { key: "apiKey", label: "API Key", secret: true, hint: "يتخزن مشفر", value: "" },
        { key: "webhookUrl", label: "Webhook إرسال (اختياري)", hint: "رابط POST جاهز من مزودك", value: "" },
      ],
    },
    {
      id: "ai_calls", name: "مكالمات الذكاء الاصطناعي", description: "مكالمات تأكيد الحجز بصوت طبيعي. اربط مزود مكالمات AI من هنا.",
      enabled: false,
      fields: [
        { key: "provider", label: "المزود", hint: "مثال: ElevenLabs / Vapi / Retell", value: "" },
        { key: "agentId", label: "Agent ID", hint: "معرف الوكيل الصوتي عند المزود", value: "" },
        { key: "voiceId", label: "Voice ID", hint: "الصوت المستخدم في المكالمة", value: "" },
        { key: "fromNumber", label: "رقم الاتصال", hint: "الرقم اللي المكالمة تطلع منه", value: "" },
        { key: "apiKey", label: "API Key", secret: true, hint: "يتخزن مشفر", value: "" },
        { key: "webhookUrl", label: "Webhook بدء مكالمة (اختياري)", hint: "هنبعت عليه بيانات المكالمة والسكريبت", value: "" },
      ],
    },
    {
      id: "ai_text", name: "مساعد نصي ذكي", description: "ردود ذكية على استفسارات المرضى وتلخيص الشكاوى للطبيب.",
      enabled: false,
      fields: [
        { key: "provider", label: "المزود", hint: "مثال: OpenAI / Anthropic / Gemini", value: "" },
        { key: "model", label: "الموديل", hint: "اسم الموديل المستخدم", value: "" },
        { key: "apiKey", label: "API Key", secret: true, hint: "يتخزن مشفر", value: "" },
      ],
    },
    {
      id: "payments", name: "الدفع الإلكتروني", description: "دفع مقدم أو اشتراك خطة العائلة أونلاين.",
      enabled: false,
      fields: [
        { key: "provider", label: "المزود", hint: "مثال: Paymob / Fawry / Stripe", value: "" },
        { key: "publicKey", label: "Public Key", hint: "المفتاح العام", value: "" },
        { key: "secretKey", label: "Secret Key", secret: true, hint: "يتخزن مشفر", value: "" },
        { key: "webhookSecret", label: "Webhook Secret", secret: true, hint: "للتحقق من إشعارات الدفع على /api/webhooks/payments", value: "" },
      ],
    },
    {
      id: "analytics", name: "التحليلات والتتبع", description: "قياس الزيارات والحجوزات من الإعلانات.",
      enabled: false,
      fields: [
        { key: "gaId", label: "Google Analytics ID", hint: "مثال: G-XXXXXXX", value: "" },
        { key: "metaPixelId", label: "Meta Pixel ID", hint: "معرف بكسل فيسبوك", value: "" },
      ],
    },
  ];

  return {
    version: 1,
    settings: {
      clinicName: "برايت بايت",
      clinicNameEn: "Brightbite",
      tagline: "عيادة أسنان للعيلة كلها",
      phone: "01039266807",
      whatsapp: "201039266807",
      email: "hello@brightbite.clinic",
      address: "12 شارع البرسيم، الدور الأرضي، مدخل بدون سلالم",
      hours: "الأحد والاثنين والأربعاء 8:30–18:30 · الثلاثاء والخميس لحد 20:00 · السبت 9:00–13:00 · الجمعة إجازة",
      familyMonthly: 180,
      currency: "ج.م",
      announcement: "",
    },
    services,
    doctors,
    patients,
    bookings,
    // مواعيد العرض التجريبي المحجوزة: الأدمن يقدر يمسحها من صفحة المواعيد
    blockedSlots: nextDays(14).flatMap((d) =>
      (DEMO_TAKEN[d.weekday] || [])
        .filter((t) => slotTimesFor(d.weekday).includes(t))
        .map((t) => ({ id: uid("blk"), date: d.date, time: t, doctorId: "", reason: "محجوز (عرض تجريبي)" })),
    ),
    outbox: [],
    rules,
    integrations,
    audit: [{ id: uid("au"), at: now(), actor: "النظام", action: "إنشاء بيانات العرض", detail: "تم تجهيز الخدمات والأطباء وحجوزات تجريبية" }],
    loginAttempts: {},
    rateLimits: {},
  };
}

export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}
