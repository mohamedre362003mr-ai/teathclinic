"use client";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Stethoscope } from "lucide-react";
import { poseSrc, usePublic } from "@/lib/client";
import site from "../site.module.css";

export default function DoctorsPage() {
  const { data, error } = usePublic();
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}>فريق برايت بايت</span>
            <h1 className={site.h1}>أطباء بيشرحوا، <em>مش بيستعجلوا</em></h1>
            <p className={site.lede}>
              كل دكتور عندنا متخصص في مجاله، وبيشرح لك حالتك وخياراتك وأسعارها قبل أي علاج.
              اختار دكتورك وانت بتحجز، أو سيبنا نختار أول متاح في ميعادك.
            </p>
            <div className={site.actions}>
              <Link href="/book" className={site.btnPrimary}><CalendarCheck size={19} aria-hidden /> احجز مع أول متاح</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1)} alt="بيتسي بيستقبلك في عيادة برايت بايت" className={site.heroImg} />
        </div>
      </section>
      <section className={site.wrap}>
        {error && <div className={`${site.notice} ${site.noticeError}`}>{error}</div>}
        {!data && !error && <div className={site.spinner} aria-label="جاري تحميل الأطباء" />}
        <div className={site.grid2}>
          {(data?.doctors || []).map((d) => (
            <article key={d.id} className={site.card} style={{ display: "grid", gap: 6 }}>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <span className={site.avatar} style={{ width: 72, height: 72, fontSize: 30 }}>
                  {d.name.replace("د. ", "").charAt(0)}
                </span>
                <div>
                  <h3 style={{ margin: 0 }}>{d.name}</h3>
                  <p><b>{d.title}</b></p>
                  <div className={site.metaRow} style={{ marginTop: 8 }}>
                    <span className={site.chip}><Stethoscope size={15} aria-hidden /> {d.specialty}</span>
                    <span className={site.chip}>{d.room}</span>
                  </div>
                </div>
              </div>
              <p>{d.bio}</p>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                <Link href={`/doctors/${d.id}`} className={site.cardLink}>صفحة الدكتور <ArrowLeft size={17} aria-hidden /></Link>
                <Link href={`/book?doctor=${d.id}`} className={site.cardLink}>احجز معاه <CalendarCheck size={16} aria-hidden /></Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
