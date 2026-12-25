"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarCheck, CheckCircle2, Clock3, Stethoscope } from "lucide-react";
import { money, poseSrc, usePublic } from "@/lib/client";
import site from "../../site.module.css";

const DOCTOR_FOCUS: Record<string, string[]> = {
  "dr-sara": ["أول زيارة للأطفال من غير خوف", "فلورايد وسد شقوق وقائي", "متابعة نمو الأسنان والفك", "خطط عناية منزلية على قد عمر الطفل"],
  "dr-omar": ["تبييض لطيف بقوالب متفصلة", "قياس درجة اللون وتوقع واقعي للنتيجة", "تحضير الابتسامة للمناسبات", "حساسية الأسنان بعد التبييض وعلاجها"],
  "dr-nour": ["علاج جذور بهدوء ومن غير وجع", "تركيبات وحشوات تجميلية", "واقي ليلي للي بيجزّوا", "وقت إضافي للي بيقلقوا من الكرسي"],
  "dr-mariam": ["تنظيف عميق وإزالة جير", "علاج التهاب ونزيف اللثة", "تدريب فرشاة وخيط على حالتك", "متابعة دورية لصحة اللثة"],
};

export default function DoctorDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, error } = usePublic();
  const doctor = data?.doctors.find((d) => d.id === params.id);
  const others = (data?.doctors || []).filter((d) => d.id !== params.id);

  if (error) return <div className={site.wrap}><div className={`${site.notice} ${site.noticeError}`}>{error}</div></div>;
  if (!data) return <div className={site.spinner} aria-label="جاري تحميل صفحة الدكتور" />;
  if (!doctor) {
    return (
      <div className={site.wrap}><div className={site.empty}>
        <h1 className={site.h2}>الدكتور ده مش موجود</h1>
        <div className={site.actions} style={{ justifyContent: "center" }}>
          <Link href="/doctors" className={site.btnPrimary}>شوف كل الأطباء</Link>
        </div>
      </div></div>
    );
  }

  const today = data.availability[0];
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <nav className={site.breadcrumb} aria-label="مسار التنقل">
              <Link href="/">الرئيسية</Link> / <Link href="/doctors">الأطباء</Link> / <span>{doctor.name}</span>
            </nav>
            <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
              <span className={site.avatar} style={{ width: 88, height: 88, fontSize: 38 }}>
                {doctor.name.replace("د. ", "").charAt(0)}
              </span>
              <div>
                <h1 className={site.h1} style={{ fontSize: "clamp(34px, 4.6vw, 56px)" }}>{doctor.name}</h1>
                <p style={{ fontWeight: 700, color: "var(--deep-mint)", fontSize: 18 }}>{doctor.title}</p>
              </div>
            </div>
            <p className={site.lede}>{doctor.bio}</p>
            <div className={site.metaRow}>
              <span className={site.chip}><Stethoscope size={16} aria-hidden /> {doctor.specialty}</span>
              <span className={site.chip}>{doctor.room}</span>
              {today && <span className={site.chip}><Clock3 size={16} aria-hidden /> النهاردة {today.freeCount} ميعاد فاضي في العيادة</span>}
            </div>
            <div className={site.actions}>
              <Link href={`/book?doctor=${doctor.id}`} className={site.btnPrimary}>
                <CalendarCheck size={19} aria-hidden /> احجز مع {doctor.name}
              </Link>
              <Link href="/services" className={site.btnGhost}>شوف الخدمات والأسعار</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1)} alt="بيتسي بيستقبلك في العيادة" className={site.heroImg} />
        </div>
      </section>

      <section className={site.wrap}>
        <div className={site.split}>
          <div>
            <span className={site.eyebrow}>تركيز {doctor.name}</span>
            <h2 className={site.h2}>بيساعدك خصوصًا في…</h2>
            <ul className={site.checkList} style={{ marginTop: 22 }}>
              {(DOCTOR_FOCUS[doctor.id] || [doctor.specialty]).map((f) => (
                <li key={f}><CheckCircle2 size={21} aria-hidden /> {f}</li>
              ))}
            </ul>
            <div className={site.card} style={{ marginTop: 28 }}>
              <h3>طريقة شغلنا مع كل مريض</h3>
              <p>
                شكواك اللي بتكتبها في الحجز بتوصل للدكتور قبل زيارتك، فبيبدأ وهو عارف حالتك.
                في الكشف بنشرح الخيارات والأسعار، وانت تقرر. وبعد الزيارة بيوصلك متابعة وتذكير بموعد المراجعة.
              </p>
            </div>
          </div>
          <aside className={`${site.card} ${site.stickyCard}`}>
            <h3>خدمات تقدر تحجزها معاه</h3>
            <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
              {data.services.map((s) => (
                <Link key={s.id} href={`/book?doctor=${doctor.id}&services=${s.id}`}
                  style={{ display: "flex", justifyContent: "space-between", gap: 14, padding: "13px 15px", borderRadius: 15, background: "#f6f7f1", border: "1px solid #e4efec", fontWeight: 700 }}>
                  <span>{s.name}</span>
                  <b style={{ color: "var(--deep-mint)", whiteSpace: "nowrap" }}>
                    {s.familyPrice === null ? "مشمول" : money(s.familyPrice, data.settings.currency)}
                  </b>
                </Link>
              ))}
            </div>
            <Link href={`/book?doctor=${doctor.id}`} className={site.btnPrimary} style={{ width: "100%", marginTop: 18 }}>
              <CalendarCheck size={19} aria-hidden /> شوف مواعيده الفاضية
            </Link>
          </aside>
        </div>

        <div style={{ marginTop: 52 }}>
          <div className={site.sectionHead}>
            <span className={site.eyebrow}>باقي الفريق</span>
            <h2 className={site.h2}>أطباء تانيين في <em>برايت بايت</em></h2>
          </div>
          <div className={site.grid3}>
            {others.map((d) => (
              <article key={d.id} className={site.card}>
                <span className={site.avatar} style={{ width: 58, height: 58, fontSize: 24, marginBottom: 14 }}>
                  {d.name.replace("د. ", "").charAt(0)}
                </span>
                <h3>{d.name}</h3>
                <p><b>{d.title}</b></p>
                <p style={{ marginTop: 7 }}>{d.bio}</p>
                <Link href={`/doctors/${d.id}`} className={site.cardLink}>صفحة الدكتور <ArrowLeft size={17} aria-hidden /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
