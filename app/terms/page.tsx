import Link from "next/link";
import site from "../site.module.css";

export default function TermsPage() {
  return (
    <div className={site.page}>
      <section className={site.heroBand}><div className={site.wrap} style={{maxWidth:900}}>
        <span className={site.eyebrow}>الشروط</span>
        <h1 className={site.h1}>شروط الحجز <em>وخطة العائلة</em></h1>
        <p className={site.lede}>قواعد بسيطة وواضحة عشان تجربتك تبقى مريحة ومواعيد العيادة منظمة للجميع.</p>
      </div></section>
      <section className={site.wrap}><article className={site.articleBody}>
        <h2 className={site.h2} style={{fontSize:30,marginBottom:14}}>الحجز والمواعيد</h2>
        <p>الحجز أونلاين يتطلب حسابًا وكتابة الشكوى أو سبب الزيارة. الموعد يصبح محجوزًا لك فور تأكيده على الموقع، وتصلك رسالة تأكيد وتذكير قبل الزيارة. يرجى الحضور قبل الموعد بعشر دقائق لإنهاء أي بيانات ناقصة.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>الإلغاء والتأجيل</h2>
        <p>تقدر تلغي من حسابك أو تطلب التأجيل عبر واتساب قبل الموعد. الإلغاء المبكر يفتح الموعد لمريض آخر. تكرار عدم الحضور من غير إلغاء قد يجعل العيادة تطلب تأكيدًا إضافيًا قبل حجوزات لاحقة.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>الأسعار والدفع</h2>
        <p>الأسعار المعروضة على الموقع هي أسعار الخدمات المذكورة وقت الحجز، وتدفع في العيادة ما لم يتفق على غير ذلك. أي علاج إضافي يظهر أثناء الكشف يشرح ويُسعّر قبل تنفيذه، ولا ينفذ من غير موافقتك.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>خطة العائلة</h2>
        <p>خطة العائلة اشتراك شهري للفرد يشمل الكشف والتنظيف الدوري وفق ما هو موضح في صفحة الأسعار، ويمنح أسعارًا مخفضة لباقي الخدمات للأفراد المسجلين في الخطة. يمكن طلب إيقاف التجديد من العيادة، وتسري الاستفادة حتى نهاية الفترة المدفوعة.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>المحتوى الطبي</h2>
        <p>المقالات والمعلومات على الموقع للتوعية العامة ولا تغني عن الكشف والتشخيص. في حالات الألم الشديد أو التورم أو النزيف المستمر تواصل مع العيادة مباشرة أو توجه لأقرب طوارئ.</p>
        <p style={{marginTop:24}}>لأي استفسار عن الشروط، <Link href="/contact" style={{color:'var(--deep-mint)',fontWeight:800}}>كلمنا من صفحة التواصل</Link>.</p>
      </article></section>
    </div>
  );
}
