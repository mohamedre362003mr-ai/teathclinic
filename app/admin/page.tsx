"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BellRing, CalendarCheck2, CalendarClock, ClipboardList, ExternalLink, HeartPulse,
  LayoutDashboard, LogOut, Menu, MessageSquareText, PlugZap, Search, Settings2,
  Sparkles, Stethoscope, UsersRound, WalletCards, Workflow, X,
} from "lucide-react";
import { STATUS_LABELS, money, poseSrc } from "@/lib/client";
import styles from "./admin.module.css";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyState = any;

const SECTIONS = [
  { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
  { id: "bookings", label: "الحجوزات", icon: CalendarCheck2 },
  { id: "patients", label: "المرضى", icon: UsersRound },
  { id: "doctors", label: "الأطباء", icon: Stethoscope },
  { id: "services", label: "الخدمات والأسعار", icon: WalletCards },
  { id: "schedule", label: "المواعيد والإغلاق", icon: CalendarClock },
  { id: "automation", label: "الأوتوميشن والرسائل", icon: Workflow },
  { id: "integrations", label: "الربط والتكاملات", icon: PlugZap },
  { id: "settings", label: "إعدادات العيادة", icon: Settings2 },
  { id: "audit", label: "سجل النشاط", icon: ClipboardList },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: "واتساب", sms: "SMS", email: "إيميل", ai_call: "مكالمة AI", doctor_alert: "تنبيه طبيب/إدارة",
};
const OUTBOX_LABELS: Record<string, string> = {
  queued: "في الطابور", scheduled: "مجدولة", simulated: "محاكاة — المزود غير موصول",
  sent: "اتبعتت", failed: "فشلت", cancelled: "ملغية",
};

export default function AdminPage() {
  const [state, setState] = useState<AnyState>(null);
  const [authState, setAuthState] = useState<"loading" | "login" | "ready">("loading");
  const [section, setSection] = useState<SectionId>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [ok, setOk] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/state", { cache: "no-store" });
    if (res.status === 401) { setAuthState("login"); return; }
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "تعذر تحميل لوحة الإدارة");
    setState(data);
    setAuthState("ready");
  }, []);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/state", { cache: "no-store" })
      .then(async (res) => {
        if (!alive) return;
        if (res.status === 401) { setAuthState("login"); return; }
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "تعذر تحميل لوحة الإدارة");
        setState(data);
        setAuthState("ready");
      })
      .catch((e) => { if (alive) { setFail(e.message); setAuthState("login"); } });
    return () => { alive = false; };
  }, []);

  async function action(payload: Record<string, unknown>, successMessage?: string) {
    setBusy(true); setFail(""); setOk("");
    try {
      const res = await fetch("/api/admin/action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "الإجراء ما تمش");
      setState(data);
      setOk(data.message || successMessage || "تم الحفظ بنجاح ✅");
      return data;
    } catch (e) {
      setFail((e as Error).message);
      throw e;
    } finally { setBusy(false); }
  }

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setFail("");
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "بيانات الدخول غلط");
      await load();
    } catch (err) { setFail((err as Error).message); }
    finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    setState(null); setAuthState("login");
  }

  const stats = useMemo(() => {
    if (!state) return null;
    const today = new Date().toISOString().slice(0, 10);
    const active = state.bookings.filter((b: AnyState) => ["pending", "confirmed"].includes(b.status));
    return {
      today: state.bookings.filter((b: AnyState) => b.date === today && b.status !== "cancelled").length,
      pending: state.bookings.filter((b: AnyState) => b.status === "pending").length,
      upcoming: active.filter((b: AnyState) => b.date >= today).length,
      patients: state.patients.length,
      queued: state.outbox.filter((o: AnyState) => ["queued", "scheduled"].includes(o.status)).length,
      revenue: state.bookings.filter((b: AnyState) => b.status === "completed")
        .reduce((sum: number, b: AnyState) => sum + b.totalToday, 0),
      expected: active.filter((b: AnyState) => b.date >= today)
        .reduce((sum: number, b: AnyState) => sum + b.totalToday, 0),
    };
  }, [state]);

  if (authState === "loading") return <div className={styles.spinner} aria-label="جاري تحميل لوحة الإدارة" />;

  if (authState === "login") {
    return (
      <div className={styles.loginWrap}>
        <form className={styles.loginCard} onSubmit={login}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1, true)} alt="بيتسي بيستقبلك في لوحة إدارة برايت بايت" />
          <div>
            <h1>لوحة إدارة برايت بايت</h1>
            <p>الحجوزات والمرضى والأطباء والخدمات والأسعار والأوتوميشن والتكاملات — كل بيانات الموقع من هنا.</p>
          </div>
          {fail && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{fail}</div>}
          <div className={styles.field}>
            <label htmlFor="admin-email">بريد الإدارة</label>
            <input id="admin-email" name="email" type="email" className={styles.input} dir="ltr"
              autoComplete="username" placeholder="admin@example.com" required />
          </div>
          <div className={styles.field}>
            <label htmlFor="admin-password">كلمة المرور</label>
            <input id="admin-password" name="password" type="password" className={styles.input}
              autoComplete="current-password" placeholder="كلمة مرور الإدارة" required />
            <small>بيانات الأدمن بتتضبط من متغيرات بيئة الاستضافة ADMIN_EMAIL وADMIN_PASSWORD، ومفيش كلمة مرور افتراضية في الكود.</small>
          </div>
          <button type="submit" className={styles.btn} disabled={busy}>{busy ? "بنتحقق…" : "دخول لوحة الإدارة"}</button>
          <Link href="/" className={styles.btnGhost}><ExternalLink size={17} aria-hidden /> رجوع للموقع</Link>
        </form>
      </div>
    );
  }

  const currency = state.settings.currency;
  const filteredBookings = state.bookings.filter((b: AnyState) => {
    const hay = `${b.patientName} ${b.patientPhone} ${b.patientEmail} ${b.code} ${b.complaint} ${b.doctorName} ${b.serviceNames.join(" ")}`;
    return (statusFilter === "all" || b.status === statusFilter) &&
      (!search || hay.toLowerCase().includes(search.toLowerCase()));
  });
  const filteredPatients = state.patients.filter((p: AnyState) =>
    !search || `${p.name} ${p.email} ${p.phone} ${p.notes}`.toLowerCase().includes(search.toLowerCase()));

  const bookingStatusButtons = (b: AnyState) => (
    <div className={styles.rowActions}>
      {b.status === "pending" && (
        <button className={styles.btnSmall} disabled={busy}
          onClick={() => action({ action: "booking-status", id: b.id, status: "confirmed" }, "اتأكد الحجز واتولدت رسالة التأكيد")}>
          تأكيد
        </button>
      )}
      {["pending", "confirmed"].includes(b.status) && (
        <>
          <button className={styles.btnSmall} disabled={busy}
            onClick={() => action({ action: "booking-status", id: b.id, status: "completed" }, "اتسجلت الزيارة كمكتملة واتجدول طلب التقييم")}>
            تمت الزيارة
          </button>
          <button className={styles.btnSmall} disabled={busy}
            onClick={() => action({ action: "booking-status", id: b.id, status: "no_show" }, "اتسجل عدم حضور واتجدولت المتابعة")}>
            لم يحضر
          </button>
          <button className={`${styles.btnDanger} ${styles.btnSmall}`} disabled={busy}
            onClick={() => { if (window.confirm("إلغاء الحجز ده؟")) void action({ action: "booking-status", id: b.id, status: "cancelled" }, "اتلغى الحجز واتلغت رسائله المجدولة"); }}>
            إلغاء
          </button>
        </>
      )}
    </div>
  );

  const bookingsTable = (rows: AnyState[]) => (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead><tr>
          <th>المريض والشكوى</th><th>الموعد</th><th>الخدمات والدكتور</th><th>الحساب</th><th>الحالة</th><th>إجراءات</th>
        </tr></thead>
        <tbody>
          {rows.map((b: AnyState) => (
            <tr key={b.id}>
              <td className={styles.complaint}>
                <b>{b.patientName}</b>
                <div className={styles.muted}><bdi>{b.patientPhone}</bdi> · {b.patientEmail}</div>
                <div style={{ marginTop: 6 }}>🩺 {b.complaint}</div>
                {b.calmVisit && <span className={styles.badge} style={{ marginTop: 6 }}>🌿 زيارة هادية إضافية</span>}
              </td>
              <td><b>{b.date}</b><div dir="ltr" style={{ textAlign: "end" }}>{b.time}</div>
                <div className={styles.muted} dir="ltr">{b.code}</div></td>
              <td>{b.serviceNames.join(" + ")}<div className={styles.muted}>{b.doctorName}</div></td>
              <td><b>{money(b.totalToday, currency)}</b>
                <div className={styles.muted}>{b.plan === "family" ? `خطة عائلة · ${b.familyMembers} أفراد · ${money(b.monthly, currency)}/شهر` : "زيارة واحدة"}</div></td>
              <td><span className={`${styles.badge} ${styles[`badge_${b.status}`]}`}>{STATUS_LABELS[b.status]}</span>
                <div className={styles.muted} style={{ marginTop: 6 }}>{b.source === "site" ? "من الموقع" : b.source === "admin" ? "يدوي" : "عرض تجريبي"}</div></td>
              <td>{bookingStatusButtons(b)}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={6} className={styles.empty}>ما فيش حجوزات مطابقة</td></tr>}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className={styles.shell}>
      {menuOpen && <button className={styles.drawerBackdrop} onClick={() => setMenuOpen(false)} aria-label="اقفل القائمة" />}
      <aside className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.brand}>
          <span className={styles.brandMark}><Sparkles size={22} aria-hidden /></span>
          <span><b>{state.settings.clinicName}</b><small>لوحة الإدارة · {state.settings.clinicNameEn}</small></span>
          <button className={styles.burger} style={{ marginInlineStart: "auto" }} onClick={() => setMenuOpen(false)} aria-label="اقفل">
            <X size={21} aria-hidden />
          </button>
        </div>
        {SECTIONS.map((s) => (
          <button key={s.id}
            className={`${styles.navBtn} ${section === s.id ? styles.navActive : ""}`}
            onClick={() => { setSection(s.id); setMenuOpen(false); setSearch(""); }}>
            <s.icon size={20} aria-hidden /> {s.label}
            {s.id === "bookings" && stats && stats.pending > 0 && (
              <span className={styles.badge} style={{ marginInlineStart: "auto" }}>{stats.pending}</span>
            )}
            {s.id === "automation" && stats && stats.queued > 0 && (
              <span className={styles.badge} style={{ marginInlineStart: "auto" }}>{stats.queued}</span>
            )}
          </button>
        ))}
        <div className={styles.sideFoot}>
          <Link href="/" className={styles.sideLink}><ExternalLink size={18} aria-hidden /> عرض الموقع</Link>
          <button className={styles.sideLink} onClick={logout}><LogOut size={18} aria-hidden /> تسجيل الخروج</button>
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.topbar}>
          <button className={styles.burger} onClick={() => setMenuOpen(true)} aria-label="افتح قائمة الإدارة">
            <Menu size={23} aria-hidden />
          </button>
          <div>
            <h1>{SECTIONS.find((s) => s.id === section)?.label}</h1>
            <p>
              التخزين: {state.storage.storage === "supabase" ? "Supabase دائم ✅" : state.storage.persistent ? "ملف محلي دائم" : "مؤقت على الاستضافة — اربط Supabase عشان البيانات ما تضيعش"}
            </p>
          </div>
          <button className={styles.btnGhost} style={{ marginInlineStart: "auto" }} disabled={busy}
            onClick={() => load().then(() => setOk("اتحدثت البيانات من الخادم"))}>
            تحديث البيانات
          </button>
        </div>

        {fail && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{fail}</div>}
        {ok && <div className={`${styles.notice} ${styles.noticeOk}`} role="status">{ok}</div>}

        {section === "overview" && stats && (
          <>
            <div className={styles.cards}>
              <div className={styles.statCard}><small><CalendarCheck2 size={17} aria-hidden /> حجوزات النهاردة</small><b>{stats.today}</b><span>{stats.pending} بانتظار التأكيد</span></div>
              <div className={styles.statCard}><small><CalendarClock size={17} aria-hidden /> حجوزات جاية</small><b>{stats.upcoming}</b><span>متوقع {money(stats.expected, currency)} في العيادة</span></div>
              <div className={styles.statCard}><small><UsersRound size={17} aria-hidden /> المرضى</small><b>{stats.patients}</b><span>{state.patients.filter((p: AnyState) => p.hasAccount).length} عندهم حساب على الموقع</span></div>
              <div className={styles.statCard}><small><BellRing size={17} aria-hidden /> رسائل ومكالمات مجدولة</small><b>{stats.queued}</b><span>إيراد زيارات مكتملة {money(stats.revenue, currency)}</span></div>
            </div>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>أقرب الحجوزات</h2><p>الشكوى ظاهرة هنا عشان الدكتور يجهز قبل الزيارة.</p></div>
                <button className={styles.btnGhost} onClick={() => setSection("bookings")}>كل الحجوزات</button>
              </div>
              {bookingsTable(state.bookings
                .filter((b: AnyState) => ["pending", "confirmed"].includes(b.status))
                .sort((a: AnyState, b: AnyState) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
                .slice(0, 6))}
            </section>
            <div className={styles.grid2}>
              <section className={styles.panel}>
                <div className={styles.panelHead}><div><h2>حالة الأوتوميشن</h2><p>القواعد المفعلة بتشتغل لوحدها على الحجز والتأكيد والإلغاء واكتمال الزيارة.</p></div></div>
                {state.rules.map((r: AnyState) => (
                  <div key={r.id} className={styles.switchRow}>
                    <span><b>{r.name}</b><div className={styles.muted}>{CHANNEL_LABELS[r.channel]} · {r.timing}</div></span>
                    <span className={`${styles.badge} ${r.enabled ? styles.badge_confirmed : styles.badge_cancelled}`}>
                      {r.enabled ? "مفعلة" : "موقوفة"}
                    </span>
                  </div>
                ))}
                <button className={styles.btn} style={{ marginTop: 16 }} disabled={busy}
                  onClick={() => action({ action: "automation-run" })}>
                  <Workflow size={18} aria-hidden /> تشغيل المستحق الآن (اختبار)
                </button>
                <p className={styles.muted} style={{ marginTop: 10 }}>
                  التشغيل اليدوي للاختبار الفوري بس. المجدول بيشتغل من نقطة الكرون، والفوري بيحصل مع كل حدث.
                  طول ما المزود مش موصول، الرسائل بتتسجل «محاكاة» بصراحة ومش بتتبعت فعليًا.
                </p>
              </section>
              <section className={styles.panel}>
                <div className={styles.panelHead}><div><h2>آخر نشاط</h2><p>مين عمل إيه وامتى.</p></div>
                  <button className={styles.btnGhost} onClick={() => setSection("audit")}>السجل كله</button></div>
                <div className={styles.auditList}>
                  {state.audit.slice(0, 7).map((a: AnyState) => (
                    <div key={a.id} className={styles.auditItem}>
                      <time>{new Date(a.at).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                      <span><b>{a.action}</b> — {a.detail}<div className={styles.muted}>{a.actor}</div></span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}

        {section === "bookings" && (
          <>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>كل الحجوزات</h2><p>ابحث بالاسم أو التليفون أو الكود أو الشكوى، وغيّر الحالة من هنا فتتولد الرسائل المناسبة تلقائيًا.</p></div>
                <div className={styles.toolbar}>
                  <span style={{ position: "relative" }}>
                    <Search size={18} aria-hidden style={{ position: "absolute", insetInlineStart: 14, top: 15, color: "var(--ink-soft)" }} />
                    <input className={styles.search} style={{ paddingInlineStart: 42 }} value={search}
                      onChange={(e) => setSearch(e.target.value)} placeholder="ابحث في الحجوزات…" aria-label="بحث في الحجوزات" />
                  </span>
                  <select className={styles.select} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="فلتر الحالة">
                    <option value="all">كل الحالات</option>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              {bookingsTable(filteredBookings)}
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>حجز يدوي من العيادة</h2><p>للحجز بالتليفون أو من الاستقبال. الشكوى إجبارية هنا كمان، ولو المريض جديد هيتعمله ملف تلقائيًا.</p></div>
              </div>
              <form className={styles.form} onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const serviceIds = fd.getAll("serviceIds").map(String);
                try {
                  await action({
                    action: "booking-create",
                    patientName: fd.get("patientName"), patientPhone: fd.get("patientPhone"),
                    patientEmail: fd.get("patientEmail"), doctorId: fd.get("doctorId"),
                    date: fd.get("date"), time: fd.get("time"), complaint: fd.get("complaint"),
                    serviceIds, plan: fd.get("plan"), familyMembers: Number(fd.get("familyMembers") || 1),
                    calmVisit: fd.get("calmVisit") === "on",
                  }, "اتعمل الحجز اليدوي واتولدت رسائل التأكيد وتنبيه الطبيب");
                  e.currentTarget.reset();
                } catch { /* الرسالة ظاهرة فوق */ }
              }}>
                <div className={styles.formGrid}>
                  <div className={styles.field}><label>اسم المريض *</label>
                    <input name="patientName" className={styles.input} required placeholder="الاسم بالكامل" /></div>
                  <div className={styles.field}><label>رقم الموبايل *</label>
                    <input name="patientPhone" className={styles.input} required dir="ltr" inputMode="tel" placeholder="01xxxxxxxxx" /></div>
                  <div className={styles.field}><label>البريد الإلكتروني</label>
                    <input name="patientEmail" type="email" className={styles.input} dir="ltr" placeholder="you@example.com" /></div>
                  <div className={styles.field}><label>الدكتور *</label>
                    <select name="doctorId" className={styles.formSelect} required>
                      {state.doctors.filter((d: AnyState) => d.active).map((d: AnyState) => (
                        <option key={d.id} value={d.id}>{d.name} — {d.specialty}</option>
                      ))}
                    </select></div>
                  <div className={styles.field}><label>اليوم *</label>
                    <input name="date" type="date" className={styles.input} required
                      defaultValue={state.availability[0]?.date} /></div>
                  <div className={styles.field}><label>الميعاد *</label>
                    <select name="time" className={styles.formSelect} required>
                      {["08:30","09:00","09:15","09:45","10:00","10:30","11:15","11:30","12:00","14:00","15:15","16:30","17:45","18:45","19:30"]
                        .map((t) => <option key={t} value={t}>{t}</option>)}
                    </select></div>
                  <div className={styles.field}><label>الخطة</label>
                    <select name="plan" className={styles.formSelect} defaultValue="family">
                      <option value="family">خطة العائلة</option>
                      <option value="single">زيارة واحدة</option>
                    </select></div>
                  <div className={styles.field}><label>عدد أفراد العائلة</label>
                    <input name="familyMembers" type="number" min={1} max={6} defaultValue={1} className={styles.input} /></div>
                </div>
                <div className={styles.field}><label>الخدمات *</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
                    {state.services.filter((s: AnyState) => s.active).map((s: AnyState) => (
                      <label key={s.id} className={styles.checkRow}>
                        <input type="checkbox" name="serviceIds" value={s.id} /> {s.name}
                      </label>
                    ))}
                  </div>
                </div>
                <div className={styles.field}><label>الشكوى أو سبب الزيارة *</label>
                  <textarea name="complaint" className={styles.textarea} required
                    placeholder="اكتب حالة المريض زي ما قالها، هتوصل للدكتور قبل الزيارة" /></div>
                <label className={styles.checkRow}>
                  <input type="checkbox" name="calmVisit" /> زيارة هادية إضافية (وقت أطول وفواصل)
                </label>
                <button type="submit" className={styles.btn} disabled={busy} style={{ justifySelf: "start" }}>
                  <CalendarCheck2 size={18} aria-hidden /> إنشاء الحجز وتأكيده
                </button>
              </form>
            </section>
          </>
        )}

        {section === "patients" && (
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <div><h2>ملفات المرضى</h2><p>بيانات التواصل وملاحظات طبية/تشغيلية وحالة الحساب. تقدر تعيد تعيين كلمة مرور مريض نسيها بعد التحقق منه.</p></div>
              <input className={styles.search} value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث بالاسم أو التليفون أو الإيميل…" aria-label="بحث في المرضى" />
            </div>
            <div className={styles.grid2}>
              {filteredPatients.map((p: AnyState) => {
                const visits = state.bookings.filter((b: AnyState) => b.patientId === p.id);
                return (
                  <article key={p.id} className={styles.panel} style={{ boxShadow: "none" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                      <div>
                        <h3 style={{ fontFamily: "var(--font-heading)", fontSize: 21 }}>{p.name}</h3>
                        <div className={styles.muted}><bdi>{p.phone}</bdi> · {p.email}</div>
                        <div className={styles.muted}>
                          {p.hasAccount ? "عنده حساب على الموقع" : "ملف من العيادة من غير حساب"} ·
                          {" "}{visits.length} حجز · آخر حالة: {visits[0] ? STATUS_LABELS[visits[0].status] : "لا يوجد"}
                        </div>
                      </div>
                      {p.blocked && <span className={`${styles.badge} ${styles.badge_cancelled}`}>موقوف</span>}
                    </div>
                    {visits[0] && <p style={{ marginTop: 10 }}><b>آخر شكوى:</b> {visits[0].complaint}</p>}
                    <form className={styles.form} style={{ marginTop: 14 }} onSubmit={async (e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      try {
                        await action({
                          action: "patient-save", id: p.id,
                          notes: fd.get("notes"), blocked: fd.get("blocked") === "on",
                          newPassword: fd.get("newPassword") || undefined,
                        }, `اتحفظ ملف ${p.name}`);
                        e.currentTarget.reset();
                      } catch { /* ظاهرة فوق */ }
                    }}>
                      <div className={styles.field}><label>ملاحظات على المريض</label>
                        <textarea name="notes" className={styles.textarea} defaultValue={p.notes}
                          placeholder="حساسية، تفضيلات مواعيد، خوف من الكرسي…" /></div>
                      <div className={styles.formGrid}>
                        <div className={styles.field}><label>كلمة مرور جديدة (اختياري)</label>
                          <input name="newPassword" type="password" className={styles.input}
                            placeholder="سيبها فاضية لو مش هتغيرها" autoComplete="new-password" /></div>
                        <label className={styles.checkRow} style={{ alignSelf: "end" }}>
                          <input type="checkbox" name="blocked" defaultChecked={p.blocked} /> إيقاف حساب المريض
                        </label>
                      </div>
                      <button type="submit" className={styles.btnGhost} disabled={busy} style={{ justifySelf: "start" }}>
                        حفظ ملف المريض
                      </button>
                    </form>
                  </article>
                );
              })}
              {!filteredPatients.length && <div className={styles.empty}>ما فيش مرضى مطابقين للبحث</div>}
            </div>
          </section>
        )}

        {section === "doctors" && (
          <>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>الأطباء</h2><p>أي تعديل هنا بيظهر فورًا في صفحة الأطباء والحجز على الموقع. الدكتور الموقوف بيختفي من الحجز.</p></div>
              </div>
              <div className={styles.grid2}>
                {state.doctors.map((d: AnyState) => (
                  <form key={d.id} className={styles.panel} style={{ boxShadow: "none" }} onSubmit={async (e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    try {
                      await action({ action: "doctor-save", doctor: {
                        id: d.id, name: fd.get("name"), title: fd.get("title"),
                        specialty: fd.get("specialty"), bio: fd.get("bio"), room: fd.get("room"),
                        sort: Number(fd.get("sort")), active: fd.get("active") === "on",
                      } }, `اتحفظ ${String(fd.get("name"))}`);
                    } catch { /* ظاهرة فوق */ }
                  }}>
                    <div className={styles.form}>
                      <div className={styles.formGrid}>
                        <div className={styles.field}><label>الاسم</label>
                          <input name="name" className={styles.input} defaultValue={d.name} required /></div>
                        <div className={styles.field}><label>اللقب المهني</label>
                          <input name="title" className={styles.input} defaultValue={d.title} /></div>
                        <div className={styles.field}><label>التخصص</label>
                          <input name="specialty" className={styles.input} defaultValue={d.specialty} /></div>
                        <div className={styles.field}><label>الغرفة</label>
                          <input name="room" className={styles.input} defaultValue={d.room} /></div>
                      </div>
                      <div className={styles.field}><label>نبذة تظهر على الموقع</label>
                        <textarea name="bio" className={styles.textarea} defaultValue={d.bio} /></div>
                      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
                        <label className={styles.checkRow}>
                          <input type="checkbox" name="active" defaultChecked={d.active} /> ظاهر ومتاح للحجز
                        </label>
                        <label className={styles.checkRow}>الترتيب
                          <input name="sort" type="number" className={styles.input} style={{ width: 82, minHeight: 44 }}
                            defaultValue={d.sort} />
                        </label>
                      </div>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button type="submit" className={styles.btn} disabled={busy}>حفظ الدكتور</button>
                        <Link href={`/doctors/${d.id}`} className={styles.btnGhost}>معاينة صفحته</Link>
                        <button type="button" className={styles.btnDanger} disabled={busy}
                          onClick={() => { if (window.confirm(`حذف ${d.name} نهائيًا؟ الحجوزات القديمة هتفضل باسمه.`)) void action({ action: "doctor-delete", id: d.id }, "اتحذف الدكتور"); }}>
                          حذف
                        </button>
                      </div>
                    </div>
                  </form>
                ))}
              </div>
            </section>
            <section className={styles.panel}>
              <div className={styles.panelHead}><div><h2>إضافة دكتور جديد</h2><p>هيظهر على الموقع وفي الحجز أول ما تحفظه وهو مفعّل.</p></div></div>
              <form className={styles.form} onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                try {
                  await action({ action: "doctor-save", doctor: {
                    name: fd.get("name"), title: fd.get("title"), specialty: fd.get("specialty"),
                    bio: fd.get("bio"), room: fd.get("room"), active: true,
                  } }, "اتضاف الدكتور وظهر على الموقع");
                  e.currentTarget.reset();
                } catch { /* ظاهرة فوق */ }
              }}>
                <div className={styles.formGrid}>
                  <div className={styles.field}><label>الاسم *</label><input name="name" className={styles.input} required placeholder="د. …" /></div>
                  <div className={styles.field}><label>اللقب المهني</label><input name="title" className={styles.input} placeholder="أخصائي …" /></div>
                  <div className={styles.field}><label>التخصص</label><input name="specialty" className={styles.input} /></div>
                  <div className={styles.field}><label>الغرفة</label><input name="room" className={styles.input} placeholder="غرفة 5" /></div>
                </div>
                <div className={styles.field}><label>نبذة</label><textarea name="bio" className={styles.textarea} /></div>
                <button type="submit" className={styles.btn} disabled={busy} style={{ justifySelf: "start" }}>إضافة الدكتور</button>
              </form>
            </section>
          </>
        )}

        {section === "services" && (
          <>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>الخدمات والأسعار</h2>
                <p>نفس البيانات دي بتظهر في الرئيسية والخدمات والأسعار والحجز. سعر خطة العائلة الفاضي معناه «مشمول في الخطة».</p></div>
                <Link href="/prices" className={styles.btnGhost}>معاينة صفحة الأسعار</Link>
              </div>
              <div className={styles.grid2}>
                {state.services.map((s: AnyState) => (
                  <form key={s.id} className={styles.panel} style={{ boxShadow: "none" }} onSubmit={async (e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    try {
                      await action({ action: "service-save", service: {
                        id: s.id, name: fd.get("name"), description: fd.get("description"),
                        duration: fd.get("duration"), singlePrice: Number(fd.get("singlePrice")),
                        familyPrice: fd.get("familyPrice") === "" ? null : Number(fd.get("familyPrice")),
                        pose: Number(fd.get("pose")), sort: Number(fd.get("sort")),
                        active: fd.get("active") === "on",
                      } }, `اتحفظت خدمة ${String(fd.get("name"))} واتحدثت على الموقع`);
                    } catch { /* ظاهرة فوق */ }
                  }}>
                    <div className={styles.form}>
                      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={poseSrc(s.pose, true)} alt="" style={{ width: 92, aspectRatio: "16/9", objectFit: "cover", borderRadius: 14, transform: "scaleX(-1)" }} />
                        <div><b style={{ fontFamily: "var(--font-heading)", fontSize: 20 }}>{s.name}</b>
                          <div className={styles.muted}>{s.duration} · صورة بيتسي {s.pose}</div></div>
                      </div>
                      <div className={styles.formGrid}>
                        <div className={styles.field}><label>اسم الخدمة</label>
                          <input name="name" className={styles.input} defaultValue={s.name} required /></div>
                        <div className={styles.field}><label>المدة</label>
                          <input name="duration" className={styles.input} defaultValue={s.duration} /></div>
                        <div className={styles.field}><label>سعر الزيارة الواحدة ({currency})</label>
                          <input name="singlePrice" type="number" min={0} className={styles.input} defaultValue={s.singlePrice} required /></div>
                        <div className={styles.field}><label>سعر خطة العائلة ({currency})</label>
                          <input name="familyPrice" type="number" min={0} className={styles.input}
                            defaultValue={s.familyPrice ?? ""} placeholder="فاضي = مشمول" /></div>
                        <div className={styles.field}><label>صورة بيتسي في الإيصال</label>
                          <select name="pose" className={styles.formSelect} defaultValue={s.pose}>
                            {[1,2,3,4,5].map((n) => <option key={n} value={n}>وضعية {n}</option>)}
                          </select></div>
                        <div className={styles.field}><label>الترتيب</label>
                          <input name="sort" type="number" className={styles.input} defaultValue={s.sort} /></div>
                      </div>
                      <div className={styles.field}><label>وصف قصير يظهر على الموقع</label>
                        <textarea name="description" className={styles.textarea} defaultValue={s.description} /></div>
                      <label className={styles.checkRow}>
                        <input type="checkbox" name="active" defaultChecked={s.active} /> ظاهرة ومتاحة للحجز
                      </label>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button type="submit" className={styles.btn} disabled={busy}>حفظ الخدمة</button>
                        <Link href={`/services/${s.id}`} className={styles.btnGhost}>معاينة صفحتها</Link>
                        <button type="button" className={styles.btnDanger} disabled={busy}
                          onClick={() => { if (window.confirm(`حذف خدمة ${s.name} نهائيًا؟`)) void action({ action: "service-delete", id: s.id }, "اتحذفت الخدمة"); }}>
                          حذف
                        </button>
                      </div>
                    </div>
                  </form>
                ))}
              </div>
            </section>
            <section className={styles.panel}>
              <div className={styles.panelHead}><div><h2>إضافة خدمة جديدة</h2><p>هتظهر في الخدمات والأسعار والحجز فورًا. صفحة تفاصيلها هتتولد من وصفها وسعرها.</p></div></div>
              <form className={styles.form} onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                try {
                  await action({ action: "service-save", service: {
                    name: fd.get("name"), description: fd.get("description"), duration: fd.get("duration"),
                    singlePrice: Number(fd.get("singlePrice")),
                    familyPrice: fd.get("familyPrice") === "" ? null : Number(fd.get("familyPrice")),
                    pose: Number(fd.get("pose")), active: true,
                  } }, "اتضافت الخدمة وظهرت على الموقع");
                  e.currentTarget.reset();
                } catch { /* ظاهرة فوق */ }
              }}>
                <div className={styles.formGrid}>
                  <div className={styles.field}><label>اسم الخدمة *</label><input name="name" className={styles.input} required /></div>
                  <div className={styles.field}><label>المدة</label><input name="duration" className={styles.input} placeholder="30 دقيقة" /></div>
                  <div className={styles.field}><label>سعر الزيارة الواحدة *</label><input name="singlePrice" type="number" min={0} className={styles.input} required /></div>
                  <div className={styles.field}><label>سعر خطة العائلة</label><input name="familyPrice" type="number" min={0} className={styles.input} placeholder="فاضي = مشمول" /></div>
                  <div className={styles.field}><label>صورة بيتسي</label>
                    <select name="pose" className={styles.formSelect} defaultValue={1}>
                      {[1,2,3,4,5].map((n) => <option key={n} value={n}>وضعية {n}</option>)}
                    </select></div>
                </div>
                <div className={styles.field}><label>وصف قصير</label><textarea name="description" className={styles.textarea} /></div>
                <button type="submit" className={styles.btn} disabled={busy} style={{ justifySelf: "start" }}>إضافة الخدمة</button>
              </form>
            </section>
          </>
        )}

        {section === "schedule" && (
          <>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>مواعيد الـ14 يوم الجايين</h2>
                <p>دي نفس المواعيد اللي المريض شايفها في الحجز. السعة بعدد الأطباء المفعّلين، والميعاد بيقفل لما كلهم يتحجزوا أو الإدارة تقفله.</p></div>
              </div>
              <div style={{ display: "grid", gap: 18 }}>
                {state.availability.map((day: AnyState) => (
                  <div key={day.date}>
                    <b>{day.label} {day.dayNum} {day.monthLabel}</b>
                    <span className={styles.muted}> · {day.date} · {day.freeCount} ميعاد فيه مكان</span>
                    <div className={styles.slotGrid} style={{ marginTop: 9 }}>
                      {day.slots.map((slot: AnyState) => (
                        <span key={slot.time} className={`${styles.slotChip} ${slot.taken ? styles.slotTaken : ""}`}>
                          <span dir="ltr">{slot.time}</span>
                          {slot.taken ? " محجوز" : ` · ${slot.free} دكتور فاضي`}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <div className={styles.grid2}>
              <section className={styles.panel}>
                <div className={styles.panelHead}><div><h2>إغلاق ميعاد</h2>
                  <p>إجازة دكتور أو صيانة أو اجتماع. اختار «العيادة كلها» لقفل الميعاد على الكل.</p></div></div>
                <form className={styles.form} onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  try {
                    await action({
                      action: "slot-block", date: fd.get("date"), time: fd.get("time"),
                      doctorId: fd.get("doctorId"), reason: fd.get("reason"),
                    }, "اتقفل الميعاد واختفى من الحجز");
                    e.currentTarget.reset();
                  } catch { /* ظاهرة فوق */ }
                }}>
                  <div className={styles.formGrid}>
                    <div className={styles.field}><label>اليوم</label>
                      <input name="date" type="date" className={styles.input} required defaultValue={state.availability[0]?.date} /></div>
                    <div className={styles.field}><label>الميعاد</label>
                      <select name="time" className={styles.formSelect}>
                        {["08:30","09:00","09:15","09:45","10:00","10:30","11:15","11:30","12:00","14:00","15:15","16:30","17:45","18:45","19:30"]
                          .map((t) => <option key={t} value={t}>{t}</option>)}
                      </select></div>
                  </div>
                  <div className={styles.field}><label>يقفل على مين؟</label>
                    <select name="doctorId" className={styles.formSelect} defaultValue="">
                      <option value="">العيادة كلها</option>
                      {state.doctors.map((d: AnyState) => <option key={d.id} value={d.id}>{d.name} بس</option>)}
                    </select></div>
                  <div className={styles.field}><label>السبب</label>
                    <input name="reason" className={styles.input} placeholder="إجازة / صيانة / اجتماع فريق…" /></div>
                  <button type="submit" className={styles.btn} disabled={busy} style={{ justifySelf: "start" }}>إغلاق الميعاد</button>
                </form>
              </section>
              <section className={styles.panel}>
                <div className={styles.panelHead}><div><h2>مواعيد مقفولة حاليًا</h2>
                  <p>منها مواعيد العرض التجريبي المحجوزة افتراضيًا — امسحها لما تجهز للإطلاق الحقيقي.</p></div></div>
                {state.blockedSlots.length === 0 && <div className={styles.empty}>ما فيش مواعيد مقفولة يدويًا</div>}
                <div style={{ display: "grid", gap: 10, maxHeight: 520, overflowY: "auto" }}>
                  {[...state.blockedSlots]
                    .sort((a: AnyState, b: AnyState) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
                    .map((b: AnyState) => (
                      <div key={b.id} style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", border: "1px solid #e4efec", borderRadius: 15, padding: "11px 14px" }}>
                        <span>
                          <b>{b.date} · <span dir="ltr">{b.time}</span></b>
                          <div className={styles.muted}>
                            {b.doctorId ? state.doctors.find((d: AnyState) => d.id === b.doctorId)?.name || b.doctorId : "العيادة كلها"}
                            {b.reason ? ` · ${b.reason}` : ""}
                          </div>
                        </span>
                        <button className={styles.btnSmall} disabled={busy}
                          onClick={() => action({ action: "slot-unblock", id: b.id }, "اتفتح الميعاد ورجع للحجز")}>
                          فتح الميعاد
                        </button>
                      </div>
                    ))}
                </div>
              </section>
            </div>
          </>
        )}

        {section === "automation" && (
          <>
            <div className={`${styles.notice} ${styles.noticeInfo}`}>
              الأوتوميشن شغال لوحده: الحجز بيولّد تأكيد للمريض وتنبيه للطبيب بالشكوى وتذكير قبلها بيوم ومكالمة تأكيد قبلها بـ4 ساعات.
              الإلغاء واكتمال الزيارة وعدم الحضور بيولّدوا متابعاتهم. طول ما مزود الرسائل/المكالمات مش موصول من صفحة التكاملات،
              العناصر بتتسجل «محاكاة» ومش بتتبعت فعليًا — مفيش حاجة بتتقال إنها اتبعتت وهي ما اتبعتتش.
            </div>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>قواعد الأوتوميشن</h2>
                <p>فعّل أو وقّف كل قاعدة وعدّل نصها. المتغيرات المتاحة: {"{name} {code} {services} {day} {time} {doctor} {complaint} {phone} {email} {total}"}</p></div>
                <button className={styles.btn} disabled={busy} onClick={() => action({ action: "automation-run" })}>
                  <Workflow size={18} aria-hidden /> تشغيل المستحق الآن
                </button>
              </div>
              <div className={styles.grid2}>
                {state.rules.map((rule: AnyState) => (
                  <form key={rule.id} className={styles.panel} style={{ boxShadow: "none" }} onSubmit={async (e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    try {
                      await action({
                        action: "rule-save", id: rule.id,
                        enabled: fd.get("enabled") === "on", template: fd.get("template"),
                      }, `اتحفظت قاعدة «${rule.name}»`);
                    } catch { /* ظاهرة فوق */ }
                  }}>
                    <div className={styles.form}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "flex-start" }}>
                        <div>
                          <b style={{ fontFamily: "var(--font-heading)", fontSize: 19 }}>{rule.name}</b>
                          <div className={styles.muted}>{rule.description}</div>
                          <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <span className={styles.badge}>{CHANNEL_LABELS[rule.channel]}</span>
                            <span className={styles.badge}>{rule.timing}</span>
                          </div>
                        </div>
                        <label style={{ display: "grid", justifyItems: "center", gap: 5, fontSize: 13, fontWeight: 800 }}>
                          <input type="checkbox" name="enabled" defaultChecked={rule.enabled}
                            style={{ width: 24, height: 24, accentColor: "var(--deep-mint)" }} />
                          مفعلة
                        </label>
                      </div>
                      <div className={styles.field}>
                        <label>نص الرسالة / سكريبت المكالمة</label>
                        <textarea name="template" className={styles.textarea} defaultValue={rule.template} />
                      </div>
                      <button type="submit" className={styles.btnGhost} disabled={busy} style={{ justifySelf: "start" }}>
                        حفظ القاعدة
                      </button>
                    </div>
                  </form>
                ))}
              </div>
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><h2>طابور الرسائل والمكالمات</h2>
                <p>كل اللي الأوتوميشن ولّده: تأكيدات وتنبيهات أطباء وتذكيرات ومكالمات ومتابعات ورسائل تواصل الموقع.</p></div>
                <span className={styles.badge}>{state.outbox.length} عنصر</span>
              </div>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>النوع والعنوان</th><th>إلى</th><th>النص</th><th>الميعاد</th><th>الحالة</th><th>إجراء</th></tr></thead>
                  <tbody>
                    {state.outbox.slice(0, 80).map((o: AnyState) => (
                      <tr key={o.id}>
                        <td><span className={styles.badge}>{CHANNEL_LABELS[o.channel]}</span>
                          <div style={{ marginTop: 7 }}><b>{o.title}</b></div></td>
                        <td><bdi>{o.to}</bdi></td>
                        <td className={styles.complaint}>{o.body}
                          {o.note && <div className={styles.muted} style={{ marginTop: 6 }}>{o.note}</div>}</td>
                        <td>{new Date(o.scheduledFor).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                        <td><span className={`${styles.badge} ${styles[`badge_${o.status}`]}`}>{OUTBOX_LABELS[o.status]}</span></td>
                        <td>
                          {["failed", "simulated", "queued", "scheduled"].includes(o.status) && (
                            <button className={styles.btnSmall} disabled={busy}
                              onClick={() => action({ action: "outbox-retry", id: o.id })}>
                              إرسال/إعادة الآن
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!state.outbox.length && (
                      <tr><td colSpan={6} className={styles.empty}>
                        الطابور فاضي — أول حجز من الموقع هيولّد تأكيد المريض وتنبيه الطبيب والتذكير ومكالمة التأكيد هنا.
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {section === "integrations" && (
          <>
            <div className={`${styles.notice} ${styles.noticeInfo}`}>
              اربط مزودينك بنفسك من هنا: واتساب وSMS وإيميل ومكالمات ذكاء اصطناعي ودفع وتحليلات.
              المفاتيح السرية بتتخزن مشفرة ومش بترجع تظهر كاملة أبدًا — سيب الخانة فاضية لو مش عايز تغيّر قيمة محفوظة.
              الإرسال الفعلي بيشتغل لما التكامل يكون مفعّل وفيه Webhook إرسال من مزودك؛ غير كده الرسائل بتفضل «محاكاة» في الطابور.
            </div>
            <div className={styles.grid2}>
              {state.integrations.map((integration: AnyState) => (
                <form key={integration.id} className={styles.panel} onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const fields: Record<string, string> = {};
                  integration.fields.forEach((f: AnyState) => { fields[f.key] = String(fd.get(f.key) || ""); });
                  try {
                    await action({
                      action: "integration-save", id: integration.id,
                      enabled: fd.get("enabled") === "on", fields,
                    }, `اتحفظ تكامل ${integration.name}`);
                  } catch { /* ظاهرة فوق */ }
                }}>
                  <div className={styles.form}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "flex-start" }}>
                      <div>
                        <h2 style={{ fontSize: 22, fontWeight: 600 }}>{integration.name}</h2>
                        <p className={styles.muted} style={{ marginTop: 5 }}>{integration.description}</p>
                      </div>
                      <label style={{ display: "grid", justifyItems: "center", gap: 5, fontSize: 13, fontWeight: 800, flexShrink: 0 }}>
                        <input type="checkbox" name="enabled" defaultChecked={integration.enabled}
                          style={{ width: 24, height: 24, accentColor: "var(--deep-mint)" }} />
                        مفعّل
                      </label>
                    </div>
                    {integration.fields.map((f: AnyState) => (
                      <div key={f.key} className={styles.field}>
                        <label>
                          {f.label}
                          {f.secret && f.configured && <span className={styles.badge} style={{ marginInlineStart: 8 }}>محفوظ {f.value}</span>}
                        </label>
                        <input
                          name={f.key}
                          type={f.secret ? "password" : "text"}
                          className={styles.input}
                          dir={/url|key|id|token|email/i.test(f.key) ? "ltr" : undefined}
                          defaultValue={f.secret ? "" : f.value}
                          placeholder={f.secret && f.configured ? "سيبه فاضي للإبقاء على المحفوظ" : f.hint}
                          autoComplete="off"
                        />
                        <small>{f.hint}</small>
                      </div>
                    ))}
                    {integration.lastTestResult && (
                      <div className={`${styles.notice} ${styles.noticeOk}`} style={{ fontSize: 14 }}>
                        آخر اختبار: {integration.lastTestResult}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button type="submit" className={styles.btn} disabled={busy}>حفظ التكامل</button>
                      <button type="button" className={styles.btnGhost} disabled={busy}
                        onClick={() => action({ action: "integration-test", id: integration.id })}>
                        <PlugZap size={17} aria-hidden /> اختبار الاتصال
                      </button>
                    </div>
                    <small className={styles.muted}>
                      اختبار الاتصال بيبعت Ping للـWebhook بس، ومش بيبعت رسالة أو مكالمة لأي مريض.
                    </small>
                  </div>
                </form>
              ))}
            </div>
            <section className={styles.panel}>
              <div className={styles.panelHead}><div>
                <h2>روابط Webhook الواردة</h2>
                <p>حطها عند مزودك لاستقبال ردود واتساب وإشعارات الدفع. مقفولة بأمان لحد ما تحفظ سر التحقق في التكامل نفسه.</p>
              </div></div>
              <div style={{ display: "grid", gap: 10 }}>
                <code dir="ltr" style={{ background: "#f1f6f3", borderRadius: 13, padding: "12px 15px", overflowX: "auto" }}>
                  POST /api/webhooks/whatsapp · header: x-webhook-secret
                </code>
                <code dir="ltr" style={{ background: "#f1f6f3", borderRadius: 13, padding: "12px 15px", overflowX: "auto" }}>
                  POST /api/webhooks/payments · header: x-webhook-secret
                </code>
                <code dir="ltr" style={{ background: "#f1f6f3", borderRadius: 13, padding: "12px 15px", overflowX: "auto" }}>
                  POST /api/cron/automation · header: x-cron-secret
                </code>
              </div>
            </section>
          </>
        )}

        {section === "settings" && (
          <section className={styles.panel} style={{ maxWidth: 980 }}>
            <div className={styles.panelHead}>
              <div><h2>إعدادات العيادة</h2>
              <p>الاسم والتليفون والواتساب والعنوان والمواعيد وسعر خطة العائلة — كلها بتتحدث على الموقع كله فور الحفظ.</p></div>
            </div>
            <form key={JSON.stringify(state.settings)} className={styles.form} onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              try {
                await action({ action: "settings-save", settings: {
                  clinicName: fd.get("clinicName"), clinicNameEn: fd.get("clinicNameEn"),
                  tagline: fd.get("tagline"), phone: fd.get("phone"), whatsapp: fd.get("whatsapp"),
                  email: fd.get("email"), address: fd.get("address"), hours: fd.get("hours"),
                  familyMonthly: Number(fd.get("familyMonthly")), currency: fd.get("currency"),
                  announcement: fd.get("announcement"),
                } }, "اتحفظت إعدادات العيادة واتحدثت على الموقع");
              } catch { /* ظاهرة فوق */ }
            }}>
              <div className={styles.formGrid}>
                <div className={styles.field}><label>اسم العيادة بالعربي</label>
                  <input name="clinicName" className={styles.input} defaultValue={state.settings.clinicName} required /></div>
                <div className={styles.field}><label>الاسم بالإنجليزي</label>
                  <input name="clinicNameEn" className={styles.input} dir="ltr" defaultValue={state.settings.clinicNameEn} /></div>
                <div className={styles.field}><label>الشعار / وصف قصير</label>
                  <input name="tagline" className={styles.input} defaultValue={state.settings.tagline} /></div>
                <div className={styles.field}><label>العملة</label>
                  <input name="currency" className={styles.input} defaultValue={state.settings.currency} /></div>
                <div className={styles.field}><label>تليفون العيادة</label>
                  <input name="phone" className={styles.input} dir="ltr" inputMode="tel" defaultValue={state.settings.phone} /></div>
                <div className={styles.field}><label>واتساب (بكود الدولة من غير +)</label>
                  <input name="whatsapp" className={styles.input} dir="ltr" inputMode="tel" defaultValue={state.settings.whatsapp} /></div>
                <div className={styles.field}><label>البريد الإلكتروني</label>
                  <input name="email" type="email" className={styles.input} dir="ltr" defaultValue={state.settings.email} /></div>
                <div className={styles.field}><label>اشتراك خطة العائلة شهريًا للفرد</label>
                  <input name="familyMonthly" type="number" min={0} className={styles.input} defaultValue={state.settings.familyMonthly} /></div>
              </div>
              <div className={styles.field}><label>العنوان</label>
                <input name="address" className={styles.input} defaultValue={state.settings.address} /></div>
              <div className={styles.field}><label>مواعيد العمل كما تظهر على الموقع</label>
                <input name="hours" className={styles.input} defaultValue={state.settings.hours} />
                <small>مواعيد الحجز الفعلية: السبت 9–12، الأحد–الأربعاء 8:30–17:45، الثلاثاء والخميس سهرة لحد 19:30، الجمعة إجازة.</small></div>
              <div className={styles.field}><label>شريط إعلان أعلى الموقع (اختياري)</label>
                <input name="announcement" className={styles.input} defaultValue={state.settings.announcement}
                  placeholder="مثال: خصم 20٪ على التبييض طول شهر رمضان — سيبه فاضي للإخفاء" /></div>
              <button type="submit" className={styles.btn} disabled={busy} style={{ justifySelf: "start" }}>
                <HeartPulse size={18} aria-hidden /> حفظ الإعدادات
              </button>
            </form>
            <div className={`${styles.notice} ${styles.noticeInfo}`} style={{ marginTop: 22 }}>
              <MessageSquareText size={18} aria-hidden style={{ verticalAlign: -3, marginInlineEnd: 7 }} />
              بيانات العرض التجريبي (حجوزات ومرضى ومواعيد مقفولة) موجودة عشان تشوف النظام شغال.
              قبل الإطلاق الحقيقي امسح المواعيد المقفولة التجريبية من صفحة المواعيد، وابدأ بحجوزاتك الحقيقية.
            </div>
          </section>
        )}

        {section === "audit" && (
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <div><h2>سجل النشاط</h2><p>آخر 100 حدث: حجوزات وإلغاءات وتعديلات أسعار وتكاملات وتشغيل أوتوميشن.</p></div>
            </div>
            <div className={styles.auditList}>
              {state.audit.map((a: AnyState) => (
                <div key={a.id} className={styles.auditItem}>
                  <time>{new Date(a.at).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                  <span><b>{a.action}</b> — {a.detail}<div className={styles.muted}>{a.actor}</div></span>
                </div>
              ))}
              {!state.audit.length && <div className={styles.empty}>السجل فاضي</div>}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
