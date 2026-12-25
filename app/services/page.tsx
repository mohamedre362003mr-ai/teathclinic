"use client";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Clock3, ShieldCheck, Sparkles } from "lucide-react";
import { money, poseSrc, usePublic } from "@/lib/client";
import site from "../site.module.css";

export default function ServicesPage() {
  const { data, error } = usePublic();
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}>خدمات العيادة</span>
            <h1 className={site.h1}>علاج واضح، <em>وسعر معروف قبل ما تبدأ</em></h1>
            <p className={site.lede}>
              ست خدمات أساسية بتغطي الوقاية والعلاج والتجميل ورعاية الليل.
              كل خدمة ليها صفحة فيها الخطوات والمدة والسعر، وتحجز منها على طول.
            </p>
            <div className={site.actions}>
              <Link href="/book" className={site.btnPrimary}><CalendarCheck size={19} aria-hidden /> احجز زيارة</Link>
              <Link href="/prices" className={site.btnGhost}>قارن الأسعار وخطة العائلة</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(2)} alt="بيتسي بيفرّش أسنانه وبيعلمنا النظافة الصح" className={site.heroImg} />
        </div>
      </section>
      <section className={site.wrap}>
        {error && <div className={`${site.notice} ${site.noticeError}`}>{error}</div>}
        {!data && !error && <div className={site.spinner} aria-label="جاري تحميل الخدمات" />}
        <div className={site.grid3}>
          {(data?.services || []).map((s) => (
            <article key={s.id} className={site.card}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poseSrc(s.pose, true)} alt="" className={site.cardImg} loading="lazy" />
              <h3>{s.name}</h3>
              <p>{s.description}</p>
              <div className={site.priceLine}>
                <span className={site.now}>
                  {s.familyPrice === null ? "مشمول" : money(s.familyPrice, data?.settings.currency)}
                </span>
                {s.familyPrice !== null && s.familyPrice < s.singlePrice && (
                  <span className={site.was}>{money(s.singlePrice, data?.settings.currency)}</span>
                )}
                <span className={site.chip}><Clock3 size={15} aria-hidden /> {s.duration}</span>
              </div>
              <p style={{ fontSize: 14, marginTop: 6 }}>
                {s.familyPrice === null
                  ? "مشمول في خطة العائلة، وبره الخطة بـ" + money(s.singlePrice, data?.settings.currency)
                  : "سعر خطة العائلة، وسعر الزيارة الواحدة " + money(s.singlePrice, data?.settings.currency)}
              </p>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                <Link href={`/services/${s.id}`} className={site.cardLink}>التفاصيل والخطوات <ArrowLeft size={17} aria-hidden /></Link>
                <Link href={`/book?services=${s.id}`} className={site.cardLink}>احجزها <CalendarCheck size={16} aria-hidden /></Link>
              </div>
            </article>
          ))}
        </div>
        <div className={site.grid3} style={{ marginTop: 26 }}>
          {[
            { icon: ShieldCheck, title: "تعقيم قدامك", text: "كل الأدوات معقمة ومغلفة وبتتفتح قدامك، وأسطح الغرفة بتتعقم بين كل مريض والتاني." },
            { icon: Sparkles, title: "من غير بيع إجباري", text: "بنقولك اللي محتاجه فعلًا وترتيب أولوياته، وانت تقرر توقيت كل خطوة على راحتك وميزانيتك." },
            { icon: CalendarCheck, title: "مواعيد حقيقية", text: "المواعيد على الموقع هي نفس مواعيد العيادة لحظيًا، والحجز بيقفل الميعاد فورًا." },
          ].map((f) => (
            <article key={f.title} className={site.card}>
              <span className={site.iconDisc}><f.icon size={24} aria-hidden /></span>
              <h3>{f.title}</h3><p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
