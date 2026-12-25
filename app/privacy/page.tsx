import Link from "next/link";
import site from "../site.module.css";

export default function PrivacyPage() {
  return (
    <div className={site.page}>
      <section className={site.heroBand}><div className={site.wrap} style={{maxWidth:900}}>
        <span className={site.eyebrow}>الخصوصية</span>
        <h1 className={site.h1}>بياناتك عندنا <em>أمانة</em></h1>
        <p className={site.lede}>بنوضح هنا بنجمع إيه وليه، وإزاي تقدر تطلب تعديل أو حذف بياناتك.</p>
      </div></section>
      <section className={site.wrap}><article className={site.articleBody}>
        <h2 className={site.h2} style={{fontSize:30,marginBottom:14}}>البيانات اللي بنجمعها</h2>
        <p>عند إنشاء حساب أو حجز زيارة بنجمع الاسم والبريد الإلكتروني ورقم الموبايل والشكوى أو سبب الزيارة والخدمات والمواعيد المختارة. بيانات الدفع بالكارت لا تمر على موقعنا ولا تتخزن عندنا.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>بنستخدمها في إيه؟</h2>
        <p>لإدارة حجوزاتك، وإيصال شكواك للطبيب قبل الزيارة، وإرسال التأكيدات والتذكيرات ومتابعات ما بعد الزيارة، وتحسين خدمة العيادة. لا نبيع بياناتك ولا نشاركها لأغراض تسويقية خارج العيادة.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>مين يقدر يشوفها؟</h2>
        <p>فريق العيادة المختص بحالتك وإدارة العيادة فقط، من خلال حسابات محمية. كلمات المرور متخزنة بصورة مشفرة لا يمكن قراءتها، ومفاتيح مزودي الرسائل والمكالمات متخزنة مشفرة ولا تظهر في الواجهة.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>حقوقك</h2>
        <p>تقدر تطلب الاطلاع على بياناتك أو تصحيحها أو حذف حسابك من خلال <Link href="/contact" style={{color:'var(--deep-mint)',fontWeight:800}}>صفحة التواصل</Link> أو واتساب العيادة، وسنرد خلال أيام عمل قليلة مع مراعاة أي التزامات طبية أو قانونية للاحتفاظ بالسجلات.</p>
        <h2 className={site.h2} style={{fontSize:30,margin:'28px 0 14px'}}>الرسائل والمكالمات</h2>
        <p>بإتمام الحجز أنت توافق على رسائل ومكالمات التأكيد والتذكير الخاصة بموعدك. تقدر تطلب إيقاف رسائل المتابعة التسويقية في أي وقت، وتبقى رسائل المواعيد الأساسية مرتبطة بحجزك القائم.</p>
      </article></section>
    </div>
  );
}
