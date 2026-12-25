"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, CalendarX2, LogOut, MoonStar, UserRound } from "lucide-react";
import { STATUS_LABELS, apiPost, money, poseSrc, usePublic, useSession } from "@/lib/client";
import type { Booking } from "@/lib/domain";
import site from "../site.module.css";
import styles from "./account.module.css";

export default function AccountPage() {
  const { user, ready, refresh } = useSession();
  const { data } = usePublic();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [ok, setOk] = useState("");

  const loadBookings = useCallback(async () => {
    try {
      const res = await fetch("/api/my-bookings", { cache: "no-store" });
      const result = await res.json();
      if (result.ok) setBookings(result.bookings);
    } catch { /* الجلسة انتهت */ }
  }, []);

  useEffect(() => {
    if (user?.role !== "patient") return;
    let alive = true;
    fetch("/api/my-bookings", { cache: "no-store" })
      .then((res) => res.json())
      .then((result) => { if (alive && result.ok) setBookings(result.bookings); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setFail("");
    try {
      if (mode === "register") await apiPost("/api/auth/register", form);
      else await apiPost("/api/auth/login", { email: form.email, password: form.password });
      await refresh();
      setOk(mode === "register" ? "أهلًا بيك في برايت بايت 🎉 حسابك جاهز" : "نورتنا تاني 👋");
    } catch (err) { setFail((err as Error).message); }
    finally { setBusy(false); }
  }

  async function logout() {
    await apiPost("/api/auth/logout", {});
    setBookings([]);
    await refresh();
  }

  async function cancel(id: string) {
    if (!window.confirm("متأكد إنك عايز تلغي الحجز ده؟")) return;
    setFail("");
    try {
      await apiPost("/api/bookings/cancel", { id });
      setOk("اتلغى الحجز، وهنبعتلك مواعيد بديلة لو حابب تحجز تاني.");
      await loadBookings();
    } catch (err) { setFail((err as Error).message); }
  }

  if (!ready) return <div className={site.spinner} aria-label="جاري تحميل حسابك" />;

  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}><UserRound size={16} aria-hidden /> حساب المريض</span>
            <h1 className={site.h1}>
              {user ? <>أهلًا، <em>{user.name.split(" ")[0]}</em></> : <>حسابك، <em>حجوزاتك، ابتسامتك</em></>}
            </h1>
            <p className={site.lede}>
              {user
                ? "من هنا تتابع حجوزاتك الجاية والسابقة، وتلغي أو تحجز زيارة جديدة في دقيقة."
                : "اعمل حساب مرة واحدة، وبعدها الحجز والمتابعة والإلغاء يبقوا بضغطة. شكواك وتاريخ زياراتك محفوظين بأمان."}
            </p>
            {user && (
              <div className={site.actions}>
                <Link href="/book" className={site.btnPrimary}><CalendarCheck size={19} aria-hidden /> احجز زيارة جديدة</Link>
                <button onClick={logout} className={site.btnGhost}><LogOut size={18} aria-hidden /> تسجيل الخروج</button>
              </div>
            )}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1)} alt="بيتسي بيستقبلك في حسابك" className={site.heroImg} />
        </div>
      </section>

      <section className={site.wrap}>
        {fail && <div className={`${site.notice} ${site.noticeError}`} role="alert" style={{ marginBottom: 18 }}>{fail}</div>}
        {ok && <div className={`${site.notice} ${site.noticeOk}`} role="status" style={{ marginBottom: 18 }}>{ok}</div>}

        {!user ? (
          <div className={styles.authWrap}>
            <form className={`${site.card} ${site.form}`} onSubmit={submit}>
              <div className={styles.tabs} role="tablist" aria-label="الدخول أو إنشاء حساب">
                <button type="button" role="tab" aria-selected={mode === "login"}
                  className={mode === "login" ? styles.tabActive : ""} onClick={() => setMode("login")}>
                  عندي حساب
                </button>
                <button type="button" role="tab" aria-selected={mode === "register"}
                  className={mode === "register" ? styles.tabActive : ""} onClick={() => setMode("register")}>
                  حساب جديد
                </button>
              </div>
              {mode === "register" && (
                <>
                  <div className={site.field}>
                    <label htmlFor="ac-name">الاسم بالكامل *</label>
                    <input id="ac-name" className={site.input} value={form.name} autoComplete="name"
                      onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: أحمد سامي" />
                  </div>
                  <div className={site.field}>
                    <label htmlFor="ac-phone">رقم الموبايل *</label>
                    <input id="ac-phone" className={site.input} value={form.phone} autoComplete="tel" inputMode="tel" dir="ltr"
                      onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" />
                    <small>هنبعت عليه تأكيد الحجز والتذكير قبل الزيارة.</small>
                  </div>
                </>
              )}
              <div className={site.field}>
                <label htmlFor="ac-email">البريد الإلكتروني *</label>
                <input id="ac-email" type="email" className={site.input} value={form.email} autoComplete="email" dir="ltr"
                  onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
              </div>
              <div className={site.field}>
                <label htmlFor="ac-password">كلمة المرور *</label>
                <input id="ac-password" type="password" className={site.input} value={form.password}
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="8 حروف أو أرقام على الأقل" />
                {mode === "login" && <small>نسيت كلمة المرور؟ كلّم العيادة وهنعيد تعيينها لك بعد التحقق من هويتك.</small>}
              </div>
              <button type="submit" className={site.btnPrimary} disabled={busy}>
                {busy ? "لحظة…" : mode === "register" ? "اعمل حسابي" : "سجل دخولي"}
              </button>
            </form>
            <aside className={site.card}>
              <h3>حسابك بيعملك إيه؟</h3>
              <ul className={site.checkList} style={{ marginTop: 16 }}>
                <li>حجز في دقيقة من غير ما تعيد بياناتك</li>
                <li>شكواك توصل للدكتور قبل زيارتك</li>
                <li>متابعة وإلغاء حجوزاتك بنفسك</li>
                <li>تأكيد وتذكير ومكالمة تأكيد قبل الموعد</li>
                <li>تاريخ زياراتك وخدماتك في مكان واحد</li>
              </ul>
            </aside>
          </div>
        ) : user.role === "admin" ? (
          <div className={site.card} style={{ maxWidth: 640 }}>
            <h3>انت داخل بحساب الإدارة</h3>
            <p style={{ marginTop: 8 }}>لوحة التحكم فيها الحجوزات والمرضى والأطباء والخدمات والأوتوميشن والتكاملات.</p>
            <div className={site.actions}>
              <Link href="/admin" className={site.btnPrimary}>افتح لوحة الإدارة</Link>
              <button onClick={logout} className={site.btnGhost}><LogOut size={18} aria-hidden /> تسجيل الخروج</button>
            </div>
          </div>
        ) : (
          <>
            <div className={site.sectionHead}>
              <span className={site.eyebrow}>حجوزاتي</span>
              <h2 className={site.h2}>زياراتك <em>الجاية والسابقة</em></h2>
            </div>
            {bookings.length === 0 ? (
              <div className={site.card} style={{ textAlign: "center", padding: 44 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={poseSrc(5, true)} alt="بيتسي نايم ومستني أول حجز منك" loading="lazy"
                  style={{ width: "min(420px,100%)", aspectRatio: "16/8", objectFit: "cover", borderRadius: 20, transform: "scaleX(-1)", marginBottom: 20 }} />
                <h3>لسه ما عندكش حجوزات</h3>
                <p style={{ color: "var(--ink-soft)", marginTop: 8 }}>أول خطوة لابتسامة أفتح هي كشف وتنظيف. احجز ميعادك في دقيقة.</p>
                <div className={site.actions} style={{ justifyContent: "center" }}>
                  <Link href="/book" className={site.btnPrimary}><CalendarCheck size={19} aria-hidden /> احجز أول زيارة</Link>
                </div>
              </div>
            ) : (
              <div className={styles.bookingList}>
                {bookings.map((b) => (
                  <article key={b.id} className={styles.bookingCard}>
                    <div className={styles.bookingHead}>
                      <div>
                        <b>{b.date} · <span dir="ltr">{b.time}</span></b>
                        <small>{b.doctorName} · كود <span dir="ltr">{b.code}</span></small>
                      </div>
                      <span className={`${styles.status} ${styles[`status_${b.status}`]}`}>
                        {STATUS_LABELS[b.status] || b.status}
                      </span>
                    </div>
                    <p><b>الخدمات:</b> {b.serviceNames.join(" + ")}</p>
                    <p><b>شكواك:</b> {b.complaint}</p>
                    <div className={styles.bookingMeta}>
                      <span>{b.plan === "family" ? `خطة عائلة · ${b.familyMembers} أفراد` : "زيارة واحدة"}</span>
                      <span>تدفع في العيادة: <b>{money(b.totalToday, data?.settings.currency)}</b></span>
                      {b.calmVisit && <span><MoonStar size={15} aria-hidden /> زيارة هادية إضافية</span>}
                    </div>
                    {["pending", "confirmed"].includes(b.status) && (
                      <button className={styles.cancelBtn} onClick={() => cancel(b.id)}>
                        <CalendarX2 size={17} aria-hidden /> إلغاء الحجز
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
