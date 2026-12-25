"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarCheck, Check, Clock3, HeartHandshake, LockKeyhole, MoonStar,
  PartyPopper, Stethoscope, Sun, Sunset, UserRound,
} from "lucide-react";
import { apiPost, money, poseSrc, usePublic, useSession } from "@/lib/client";
import site from "@/app/site.module.css";
import styles from "./booking.module.css";

interface Confirmation {
  code: string; date: string; time: string; doctorName: string;
  serviceNames: string[]; totalToday: number; monthly: number; plan: string;
}

export default function Booking() {
  const { data, error } = usePublic();
  const { user, ready, refresh } = useSession();
  const searchParams = useSearchParams();
  const [picked, setPicked] = useState<string[]>(() => {
    const services = searchParams.get("services");
    return services ? services.split(",").filter(Boolean) : ["checkup", "hygienist", "fluoride"];
  });
  const [plan, setPlan] = useState<"single" | "family">(
    () => (searchParams.get("plan") === "single" ? "single" : "family"));
  const [members, setMembers] = useState(() => {
    const m = Number(searchParams.get("members"));
    return m >= 1 && m <= 6 ? m : 3;
  });
  const [doctorId, setDoctorId] = useState(() => searchParams.get("doctor") || "");
  const [date, setDate] = useState("");
  const [timeChoice, setTimeChoice] = useState("");
  const [complaint, setComplaint] = useState("");
  const [calm, setCalm] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [auth, setAuth] = useState({ name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [fail, setFail] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const days = data?.availability || [];
  const selectedDay = days.find((d) => d.date === date) || days.find((d) => d.freeCount > 0) || days[0];
  const time = selectedDay?.slots.some(
    (s) => s.time === timeChoice && !s.taken && (!doctorId || s.freeDoctors.includes(doctorId)))
    ? timeChoice
    : selectedDay?.slots.find((s) => !s.taken && (!doctorId || s.freeDoctors.includes(doctorId)))?.time || "";
  const setTime = setTimeChoice;

  const services = data?.services || [];
  const chosen = services.filter((s) => picked.includes(s.id));
  const total = chosen.reduce((sum, s) => sum + (plan === "family" ? (s.familyPrice ?? 0) : s.singlePrice), 0);
  const currency = data?.settings.currency || "ج.م";
  const doctorName = doctorId ? data?.doctors.find((d) => d.id === doctorId)?.name : "أول دكتور متاح";

  const slotLabel = (t: string) => {
    const hour = Number(t.slice(0, 2));
    if (hour >= 18) return "سهرة";
    if (hour >= 15) return "بعد المدرسة";
    return "";
  };

  async function ensureAuth(): Promise<boolean> {
    if (user) return true;
    if (authMode === "register") {
      await apiPost("/api/auth/register", auth);
    } else {
      await apiPost("/api/auth/login", { email: auth.email, password: auth.password });
    }
    await refresh();
    return true;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFail(""); setMessage("");
    if (!picked.length) return setFail("اختار خدمة واحدة على الأقل من فوق.");
    if (!selectedDay || !time) return setFail("اختار يوم وميعاد فاضيين.");
    if (!complaint.trim()) return setFail("اكتب بتشتكي من إيه — الشكوى إجبارية وبتوصل للدكتور قبل زيارتك.");
    setBusy(true);
    try {
      await ensureAuth();
      const result = await apiPost("/api/bookings", {
        date: selectedDay.date, time, doctorId, serviceIds: picked,
        complaint, calmVisit: calm, plan, familyMembers: members,
      });
      setConfirmation(result.booking as Confirmation);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setFail((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const summary = useMemo(() => {
    if (!selectedDay || !time) return "";
    return `${selectedDay.label} ${selectedDay.dayNum} ${selectedDay.monthLabel} · ${time} · ${doctorName}`;
  }, [selectedDay, time, doctorName]);

  if (error) return <div className={`${site.notice} ${site.noticeError}`}>{error}</div>;
  if (!data) return <div className={site.spinner} aria-label="جاري تحميل مواعيد الحجز" />;

  if (confirmation) {
    return (
      <div className={styles.confirmCard}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={poseSrc(4, true)} alt="بيتسي بيحتفل بحجزك" className={styles.confirmImg} />
        <div className={styles.confirmBody}>
          <span className={styles.confirmIcon}><PartyPopper size={26} aria-hidden /></span>
          <h2>اتحجز مكانك يا {user?.name.split(" ")[0] || "بطل"} 🎉</h2>
          <p className={styles.confirmLine}>
            نشوفك <b>{confirmation.date}</b> الساعة <b>{confirmation.time}</b> مع <b>{confirmation.doctorName}</b>
          </p>
          <ul className={styles.confirmList}>
            <li><Check size={18} aria-hidden /> الخدمات: {confirmation.serviceNames.join(" + ")}</li>
            <li><Check size={18} aria-hidden /> كود الحجز: <b dir="ltr">{confirmation.code}</b></li>
            <li><Check size={18} aria-hidden /> تدفع في العيادة: <b>{money(confirmation.totalToday, currency)}</b>
              {confirmation.plan === "family" && <> · خطة العائلة {money(confirmation.monthly, currency)} شهريًا</>}
            </li>
            <li><Check size={18} aria-hidden /> شكواك وصلت للدكتور، وهيوصلك تأكيد وتذكير قبل الزيارة على موبايلك وإيميلك.</li>
          </ul>
          <div className={site.actions}>
            <Link href="/account" className={site.btnPrimary}>شوف حجوزاتي</Link>
            <button className={site.btnGhost} onClick={() => setConfirmation(null)}>احجز زيارة تانية</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={styles.layout} noValidate>
      <div className={styles.mainCol}>
        <section className={styles.block} aria-labelledby="bk-services">
          <h2 id="bk-services"><span>1</span> اختار خدماتك</h2>
          <div className={styles.serviceChips}>
            {services.map((s) => {
              const active = picked.includes(s.id);
              return (
                <button
                  type="button" key={s.id} aria-pressed={active}
                  className={`${styles.serviceChip} ${active ? styles.chipActive : ""}`}
                  onClick={() => setPicked((p) => active ? p.filter((x) => x !== s.id) : [...p, s.id])}
                >
                  {active && <Check size={16} aria-hidden />}
                  {s.name}
                  <small>{plan === "family" && s.familyPrice === null ? "مشمول" : money(plan === "family" ? (s.familyPrice ?? 0) : s.singlePrice, currency)}</small>
                </button>
              );
            })}
          </div>
          <div className={styles.planRow} role="radiogroup" aria-label="طريقة الدفع">
            <button type="button" role="radio" aria-checked={plan === "family"}
              className={plan === "family" ? styles.planActive : ""} onClick={() => setPlan("family")}>
              خطة العائلة · {money(data.settings.familyMonthly, currency)}/شهر للفرد
            </button>
            <button type="button" role="radio" aria-checked={plan === "single"}
              className={plan === "single" ? styles.planActive : ""} onClick={() => setPlan("single")}>
              زيارة واحدة
            </button>
            {plan === "family" && (
              <label className={styles.membersSelect}>
                الأفراد
                <select value={members} onChange={(e) => setMembers(Number(e.target.value))} aria-label="عدد أفراد العائلة">
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            )}
          </div>
        </section>

        <section className={styles.block} aria-labelledby="bk-doctor">
          <h2 id="bk-doctor"><span>2</span> اختار الدكتور <small>(اختياري)</small></h2>
          <div className={styles.doctorRow} role="radiogroup" aria-label="الدكتور">
            <button type="button" role="radio" aria-checked={!doctorId}
              className={`${styles.doctorChip} ${!doctorId ? styles.chipActive : ""}`}
              onClick={() => setDoctorId("")}>
              <Stethoscope size={19} aria-hidden /> أول دكتور متاح
            </button>
            {data.doctors.map((d) => (
              <button type="button" key={d.id} role="radio" aria-checked={doctorId === d.id}
                className={`${styles.doctorChip} ${doctorId === d.id ? styles.chipActive : ""}`}
                onClick={() => setDoctorId(d.id)}>
                <span className={styles.docAvatar}>{d.name.replace("د. ", "").charAt(0)}</span>
                <span><b>{d.name}</b><small>{d.specialty}</small></span>
              </button>
            ))}
          </div>
        </section>

        <section className={styles.block} aria-labelledby="bk-day">
          <h2 id="bk-day"><span>3</span> اختار اليوم والميعاد</h2>
          <div className={styles.dayRow} role="radiogroup" aria-label="اليوم">
            {days.map((d) => (
              <button
                type="button" key={d.date} role="radio" aria-checked={selectedDay?.date === d.date}
                disabled={d.freeCount === 0}
                className={`${styles.dayBtn} ${selectedDay?.date === d.date ? styles.dayActive : ""}`}
                onClick={() => setDate(d.date)}
              >
                <small>{d.label}</small>
                <b>{d.dayNum.toLocaleString("ar-EG")}</b>
                <small>{d.monthLabel}</small>
                <span>{d.freeCount ? `${d.freeCount.toLocaleString("ar-EG")} فاضي` : "مكتمل"}</span>
              </button>
            ))}
          </div>
          <div className={styles.timeGrid} role="radiogroup" aria-label="الميعاد">
            {selectedDay?.slots.map((slot) => {
              const doctorBlocked = Boolean(doctorId) && !slot.freeDoctors.includes(doctorId);
              const disabled = slot.taken || doctorBlocked;
              const hour = Number(slot.time.slice(0, 2));
              return (
                <button
                  type="button" key={slot.time} role="radio" aria-checked={time === slot.time}
                  disabled={disabled}
                  className={`${styles.timeBtn} ${time === slot.time ? styles.timeActive : ""}`}
                  onClick={() => setTime(slot.time)}
                  aria-label={`${slot.time}${disabled ? " محجوز" : " فاضي"}${slotLabel(slot.time) ? ` ${slotLabel(slot.time)}` : ""}`}
                >
                  {hour >= 18 ? <MoonStar size={15} aria-hidden /> : hour >= 15 ? <Sunset size={15} aria-hidden /> : <Sun size={15} aria-hidden />}
                  <b dir="ltr">{slot.time}</b>
                  <small>{disabled ? "محجوز" : slotLabel(slot.time) || "فاضي"}</small>
                </button>
              );
            })}
          </div>
          <p className={styles.hint}><Clock3 size={16} aria-hidden /> المواعيد بتتحدث لحظيًا من حجوزات العيادة، والميعاد المحجوز بيقفل على طول.</p>
        </section>

        <section className={styles.block} aria-labelledby="bk-complaint">
          <h2 id="bk-complaint"><span>4</span> بتشتكي من إيه؟ <em>*</em></h2>
          <p className={styles.blockHint}>لازم تكتب حالتك بكلامك — الشكوى بتوصل للدكتور قبل زيارتك عشان يجهز لحالتك.</p>
          <textarea
            className={site.textarea} value={complaint} required
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="مثال: وجع في ضرس خلفي يمين من 3 أيام، بيزيد مع البارد والحلويات…"
            aria-label="الشكوى أو سبب الزيارة"
            maxLength={600}
          />
          <button
            type="button" role="switch" aria-checked={calm}
            className={`${styles.calmSwitch} ${calm ? styles.calmOn : ""}`}
            onClick={() => setCalm((v) => !v)}
          >
            <span className={styles.switchTrack}><span /></span>
            <span>
              <b><HeartHandshake size={18} aria-hidden /> زيارة هادية إضافية</b>
              <small>وقت أطول، فواصل أكتر، وتنبيه قبل كل خطوة — من غير تكلفة زيادة</small>
            </span>
          </button>
        </section>

        {!user && ready && (
          <section className={styles.block} aria-labelledby="bk-account">
            <h2 id="bk-account"><span>5</span> حسابك <small><LockKeyhole size={15} aria-hidden /> الحجز محتاج حساب</small></h2>
            <div className={styles.authTabs} role="tablist" aria-label="الحساب">
              <button type="button" role="tab" aria-selected={authMode === "register"}
                className={authMode === "register" ? styles.tabActive : ""} onClick={() => setAuthMode("register")}>
                حساب جديد
              </button>
              <button type="button" role="tab" aria-selected={authMode === "login"}
                className={authMode === "login" ? styles.tabActive : ""} onClick={() => setAuthMode("login")}>
                عندي حساب
              </button>
            </div>
            <div className={site.formGrid}>
              {authMode === "register" && (
                <>
                  <div className={site.field}>
                    <label htmlFor="bk-name">الاسم بالكامل *</label>
                    <input id="bk-name" className={site.input} value={auth.name} autoComplete="name"
                      onChange={(e) => setAuth({ ...auth, name: e.target.value })} placeholder="مثال: أحمد سامي" />
                  </div>
                  <div className={site.field}>
                    <label htmlFor="bk-phone">رقم الموبايل *</label>
                    <input id="bk-phone" className={site.input} value={auth.phone} autoComplete="tel" inputMode="tel" dir="ltr"
                      onChange={(e) => setAuth({ ...auth, phone: e.target.value })} placeholder="01xxxxxxxxx" />
                  </div>
                </>
              )}
              <div className={site.field}>
                <label htmlFor="bk-email">البريد الإلكتروني *</label>
                <input id="bk-email" type="email" className={site.input} value={auth.email} autoComplete="email" dir="ltr"
                  onChange={(e) => setAuth({ ...auth, email: e.target.value })} placeholder="you@example.com" />
              </div>
              <div className={site.field}>
                <label htmlFor="bk-password">كلمة المرور *</label>
                <input id="bk-password" type="password" className={site.input} value={auth.password}
                  autoComplete={authMode === "register" ? "new-password" : "current-password"}
                  onChange={(e) => setAuth({ ...auth, password: e.target.value })} placeholder="8 حروف أو أرقام على الأقل" />
              </div>
            </div>
            <p className={styles.hint}><UserRound size={16} aria-hidden /> حسابك بيحفظ حجوزاتك وشكواك وتاريخ زياراتك، وتقدر تلغي أو تتابع من صفحة حسابي.</p>
          </section>
        )}
      </div>

      <aside className={styles.summary}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={poseSrc(chosen[chosen.length - 1]?.pose || 1, true)} alt="بيتسي مستنيك في العيادة" className={styles.summaryImg} />
        <h3>ملخص زيارتك</h3>
        <ul>
          <li><span>الخدمات</span><b>{chosen.length ? chosen.map((s) => s.name).join(" + ") : "لسه ما اخترتش"}</b></li>
          <li><span>الميعاد</span><b>{summary || "اختار يوم وميعاد"}</b></li>
          <li><span>الخطة</span><b>{plan === "family" ? `خطة عائلة · ${members} أفراد` : "زيارة واحدة"}</b></li>
          {calm && <li><span>زيارة هادية</span><b>مفعّلة 🌿</b></li>}
          <li className={styles.summaryTotal}><span>تدفع في العيادة</span><b>{money(total, currency)}</b></li>
          {plan === "family" && (
            <li><span>اشتراك الخطة</span><b>{money(members * data.settings.familyMonthly, currency)} شهريًا</b></li>
          )}
        </ul>
        {fail && <div className={`${site.notice} ${site.noticeError}`} role="alert">{fail}</div>}
        {message && <div className={`${site.notice} ${site.noticeOk}`}>{message}</div>}
        <button type="submit" className={site.btnPrimary} style={{ width: "100%" }} disabled={busy}>
          <CalendarCheck size={19} aria-hidden />
          {busy ? "بنحجز مكانك…" : selectedDay && time ? `احجز ${selectedDay.label} ${time}` : "احجز الزيارة"}
        </button>
        <p className={styles.summaryNote}>
          بعد الحجز هيوصلك تأكيد، وتذكير قبل الزيارة، ومكالمة تأكيد مهذبة من مساعد العيادة.
          الإلغاء أو التأجيل من حسابك في أي وقت قبل الموعد.
        </p>
      </aside>
    </form>
  );
}
