import { Suspense } from "react";
import Booking from "@/components/Booking";
import site from "../site.module.css";

export default function BookPage() {
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.wrap} style={{ paddingBottom: 8 }}>
          <span className={site.eyebrow}>الحجز أونلاين</span>
          <h1 className={site.h1}>اختار يومك، <em>واحنا نحجز لك كرسي</em></h1>
          <p className={site.lede}>
            مواعيد حقيقية من جدول العيادة. اختار خدمتك ودكتورك وميعادك، واكتب شكواك عشان توصل للدكتور قبل زيارتك.
          </p>
        </div>
      </section>
      <section className={site.wrap} style={{ paddingTop: 26 }}>
        <Suspense fallback={<div className={site.spinner} aria-label="جاري تحميل الحجز" />}>
          <Booking />
        </Suspense>
      </section>
    </div>
  );
}
