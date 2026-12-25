"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CalendarCheck, Quote, Star } from "lucide-react";
import { TESTIMONIALS } from "@/lib/content";
import { poseSrc } from "@/lib/client";
import site from "../site.module.css";
import styles from "./results.module.css";

const CASES = [
  { title: "تبييض قبل الفرح", detail: "قوالب منزلية 10 ليالي، درجة لون أفتح بدرجتين ونتيجة طبيعية.", pose: 4, tag: "تبييض لطيف" },
  { title: "أول زيارة من غير دموع", detail: "طفل 5 سنين: تعارف وفلورايد وسد شقوق في زيارة واحدة هادية.", pose: 3, tag: "أسنان أطفال" },
  { title: "لثة بطلت تنزف", detail: "تنظيف عميق + خطة فرشاة وخيط، النزيف اختفى خلال أسبوعين.", pose: 2, tag: "تنظيف عميق" },
  { title: "نوم من غير صداع", detail: "واقي ليلي متفصل، وجع الفك الصباحي قل من أول أسبوع.", pose: 5, tag: "واقي ليلي" },
];

export default function ResultsPage() {
  const [shade, setShade] = useState(55);
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}>النتائج وآراء المرضى</span>
            <h1 className={site.h1}>ابتسامات اتغيرت، <em>وناس بتحكي بنفسها</em></h1>
            <p className={site.lede}>
              مش بننشر صور مرضى من غير إذنهم، فهنا هتلاقي قصص حالات حقيقية باختصار وآراء مرضانا بكلامهم.
              جرّب سلايدر درجة اللون عشان تشوف فكرة التبييض اللطيف.
            </p>
            <div className={styles.shadeBox}>
              <div className={styles.shadePreview} style={{ filter: `brightness(${0.82 + shade / 220}) saturate(${1.15 - shade / 300})` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={poseSrc(4, true)} alt="معاينة تقريبية لدرجة لون الأسنان بعد التبييض" />
              </div>
              <label htmlFor="shade">درجة الفتحان التقريبية: {shade.toLocaleString("ar-EG")}٪</label>
              <input id="shade" type="range" min={0} max={100} value={shade}
                onChange={(e) => setShade(Number(e.target.value))} className={styles.shadeRange} />
              <small>معاينة توضيحية بس — نتيجتك الحقيقية بنقيسها على درجة لونك في الكشف ونقولك المتوقع بصراحة.</small>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(4)} alt="بيتسي بيلمع بعد التبييض وحواليه نجوم دهبية" className={site.heroImg} />
        </div>
      </section>

      <section className={site.wrap}>
        <div className={site.sectionHead}>
          <span className={site.eyebrow}>قصص حالات</span>
          <h2 className={site.h2}>نتائج بنفتخر بيها <em>كل يوم</em></h2>
        </div>
        <div className={site.grid4}>
          {CASES.map((c) => (
            <article key={c.title} className={site.card}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poseSrc(c.pose, true)} alt="" className={site.cardImg} loading="lazy" />
              <span className={site.chip}>{c.tag}</span>
              <h3 style={{ marginTop: 13 }}>{c.title}</h3>
              <p>{c.detail}</p>
            </article>
          ))}
        </div>

        <div className={site.sectionHead} style={{ marginTop: 58 }}>
          <span className={site.eyebrow}>آراء مرضانا</span>
          <h2 className={site.h2}>٤٫٩ من ٥، <em>بكلامهم هم</em></h2>
        </div>
        <div className={site.grid3}>
          {TESTIMONIALS.map((t) => (
            <article key={t.name} className={site.card}>
              <Quote size={22} aria-hidden style={{ color: "var(--mint)", marginBottom: 10 }} />
              <div className={site.stars} aria-label={`${t.stars} نجوم`}>
                {Array.from({ length: t.stars }).map((_, i) => <Star key={i} size={17} fill="currentColor" aria-hidden />)}
              </div>
              <p className={site.quote}>“{t.text}”</p>
              <div className={site.personRow}>
                <span className={site.avatar}>{t.name.charAt(0)}</span>
                <span><b>{t.name}</b><small>{t.role} · {t.service}</small></span>
              </div>
            </article>
          ))}
        </div>

        <div className={site.ctaBand} style={{ marginTop: 52 }}>
          <div>
            <h2 className={site.h2}>قصتك ممكن تكون اللي جاية</h2>
            <p>ابدأ بكشف وتنظيف، وهنرسم معاك خطة ابتسامتك بسعر واضح وخطوات على راحتك.</p>
            <div className={site.actions}>
              <Link href="/book?services=checkup,hygienist" className={site.btnMint}>
                <CalendarCheck size={19} aria-hidden /> احجز كشف وتنظيف
              </Link>
              <Link href="/services" className={site.btnGhost}>شوف الخدمات <ArrowLeft size={17} aria-hidden /></Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1, true)} alt="بيتسي بيبتسم وماسك فرشاة أسنان" loading="lazy" />
        </div>
      </section>
    </div>
  );
}
