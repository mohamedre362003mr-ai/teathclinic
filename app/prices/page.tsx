"use client";
import Link from "next/link";
import { BadgeCheck, CalendarCheck, PiggyBank, Users } from "lucide-react";
import Prices from "@/components/Prices";
import { money, poseSrc, usePublic } from "@/lib/client";
import site from "../site.module.css";

export default function PricesPage() {
  const { data } = usePublic();
  const monthly = data?.settings.familyMonthly || 180;
  const currency = data?.settings.currency || "ج.م";
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}>الأسعار وخطة العائلة</span>
            <h1 className={site.h1}>أسعار واضحة. <em>من غير مفاجآت.</em></h1>
            <p className={site.lede}>
              اختار خدماتك وشوف الحساب قدامك قبل الحجز. خطة العائلة بـ{money(monthly, currency)} شهريًا للفرد:
              الكشف والتنظيف الدوري مشمولين، وكل خدمة تانية بسعر أقل.
            </p>
            <div className={site.metaRow}>
              <span className={site.chip}><BadgeCheck size={16} aria-hidden /> الكشف مشمول في الخطة</span>
              <span className={site.chip}><Users size={16} aria-hidden /> لحد 6 أفراد</span>
              <span className={site.chip}><PiggyBank size={16} aria-hidden /> إيقاف في أي وقت</span>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(4)} alt="بيتسي بيلمع وحواليه نجوم دهبية" className={site.heroImg} />
        </div>
      </section>
      <section className={site.wrap}>
        <Prices />
        <div className={site.grid3} style={{ marginTop: 34 }}>
          {[
            { title: "إمتى الخطة توفر فعلًا؟", text: "لو بتيجي كشف وتنظيف مرتين في السنة، قيمة المشمول لوحده بتغطي اشتراك شهور. ولو العيلة كلها على الخطة، التوفير بيكبر مع كل زيارة." },
            { title: "وإمتى الدفع بالزيارة أنسب؟", text: "لو زياراتك نادرة وكل كام سنة مرة، ادفع بالزيارة وخلاص. بنقولها بصراحة لأن الخطة معمولة للمتابعة المنتظمة." },
            { title: "في تكاليف مخفية؟", text: "لأ. السعر اللي شايفه هو سعر الخدمة. أي علاج إضافي يظهر في الكشف بيتلخص لك مكتوب بسعره ومراحله قبل ما توافق." },
          ].map((c) => (
            <article key={c.title} className={site.card}><h3>{c.title}</h3><p>{c.text}</p></article>
          ))}
        </div>
        <div className={site.ctaBand} style={{ marginTop: 34 }}>
          <div>
            <h2 className={site.h2}>حسبتها؟ يلا نحجز</h2>
            <p>اختار ميعادك ودكتورك، واكتب شكواك، وهنأكد عليك برسالة ومكالمة قبل الزيارة.</p>
            <div className={site.actions}>
              <Link href="/book" className={site.btnMint}><CalendarCheck size={19} aria-hidden /> احجز زيارتك</Link>
              <Link href="/faq" className={site.btnGhost}>أسئلة عن الخطة والأسعار</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1, true)} alt="بيتسي بيبتسم وماسك فرشاة أسنان" loading="lazy" />
        </div>
      </section>
    </div>
  );
}
