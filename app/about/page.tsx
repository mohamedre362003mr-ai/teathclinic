"use client";
import Link from "next/link";
import { Baby, CalendarCheck, HeartHandshake, ShieldCheck, Sparkles, WalletCards } from "lucide-react";
import { poseSrc, usePublic } from "@/lib/client";
import site from "../site.module.css";

export default function AboutPage() {
  const { data } = usePublic();
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}>عن برايت بايت</span>
            <h1 className={site.h1}>عيادة أسنان اتبنت على فكرة بسيطة: <em>الخوف مش جزء من العلاج</em></h1>
            <p className={site.lede}>
              بدأنا برايت بايت لأن ناس كتير بتأجل علاج أسنانها سنين خوفًا من الوجع والمفاجآت في الفاتورة.
              فعملنا عكس التجربة المعتادة: أسعار معلنة، شرح قبل كل خطوة، وقت كافي، وبيتسي بيستقبل الصغيرين والكبار.
            </p>
            <div className={site.actions}>
              <Link href="/book" className={site.btnPrimary}><CalendarCheck size={19} aria-hidden /> احجز زيارتك الأولى</Link>
              <Link href="/doctors" className={site.btnGhost}>اتعرف على الفريق</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1)} alt="بيتسي بيبتسم وماسك فرشاة أسنان نعناعية" className={site.heroImg} />
        </div>
      </section>

      <section className={site.wrap}>
        <div className={site.stats}>
          <div className={site.stat}><b>+١٢ ألف</b><span>مريض وابتسامة</span></div>
          <div className={site.stat}><b>٤</b><span>أطباء متخصصين</span></div>
          <div className={site.stat}><b>٤٫٩/٥</b><span>متوسط تقييم المرضى</span></div>
          <div className={site.stat}><b>٦ أيام</b><span>عمل في الأسبوع</span></div>
        </div>

        <div className={site.split} style={{ marginTop: 52 }}>
          <div>
            <span className={site.eyebrow}>قصتنا</span>
            <h2 className={site.h2}>من أول سِنة لبنية، <em>لحد ابتسامة الجد</em></h2>
            <p className={site.lede}>
              برايت بايت عيادة عائلية بمعنى الكلمة: بنشوف الطفل في أول زيارة تعارف، وبعدين أخوه، وبعدين الأم والأب والجد.
              ملف العيلة كله عندنا، وخطة العائلة اتعملت عشان المتابعة المنتظمة تبقى أرخص من العلاج المتأخر.
            </p>
            <p className={site.lede}>
              شغلنا اليومي بسيط وواضح: وقاية قبل علاج، شرح قبل إجراء، وسعر قبل كرسي.
              ولو حالتك محتاجة تخصص مش عندنا، بنحولك لزميل نثق فيه وبنتابع معاك النتيجة.
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(3)} alt="بيتسي رافع درع الحماية النعناعي" className={site.heroImg} loading="lazy" />
        </div>

        <div className={site.grid3} style={{ marginTop: 52 }}>
          {[
            { icon: WalletCards, title: "شفافية في السعر", text: "أسعارنا على الموقع، وحساب زيارتك بيتحسب قدامك قبل الحجز. أي علاج إضافي بيتلخص مكتوب قبل ما توافق عليه." },
            { icon: Baby, title: "أطفال من غير خوف", text: "كرتون على السقف، أدوات بتتشرح بلغة لعب، وزيارة أولى قصيرة ولطيفة. الخوف بيقل لما الطفل يفهم اللي هيحصل." },
            { icon: ShieldCheck, title: "تعقيم لا يقبل المساومة", text: "أدوات معقمة ومغلفة بتتفتح قدامك، وتعقيم أسطح بين كل مريض، وتتبع كامل لكل أداة وكل حالة." },
            { icon: HeartHandshake, title: "وقت وهدوء", text: "مواعيدنا مش مضغوطة. اختيار الزيارة الهادية الإضافية بيديك وقت أطول وفواصل وتنبيه قبل كل خطوة." },
            { icon: Sparkles, title: "تجميل طبيعي", text: "تبييض وتجميل بنتيجة تشبهك، مش بياض مصطنع. بنقيس ونخطط ونقولك المتوقع بصراحة قبل ما تبدأ." },
            { icon: CalendarCheck, title: "نظام بيفتكرك", text: "حجز أونلاين بمواعيد حقيقية، تأكيد وتذكير ومكالمة تأكيد، ومتابعة بعد الزيارة. عشان ما تنساش ابتسامتك." },
          ].map((f) => (
            <article key={f.title} className={site.card}>
              <span className={site.iconDisc}><f.icon size={24} aria-hidden /></span>
              <h3>{f.title}</h3><p>{f.text}</p>
            </article>
          ))}
        </div>

        <div className={site.ctaBand} style={{ marginTop: 52 }}>
          <div>
            <h2 className={site.h2}>تعالى شوفنا بنفسك</h2>
            <p>
              {data?.settings.address}. {data?.settings.hours}.
              المدخل أرضي من غير سلالم، وفي مكان انتظار مريح للعيلة.
            </p>
            <div className={site.actions}>
              <Link href="/book" className={site.btnMint}><CalendarCheck size={19} aria-hidden /> احجز زيارة</Link>
              <Link href="/contact" className={site.btnGhost}>كلمنا أو ابعت رسالة</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(5, true)} alt="بيتسي نايم بهدوء تحت بطانية نعناعية" loading="lazy" />
        </div>
      </section>
    </div>
  );
}
