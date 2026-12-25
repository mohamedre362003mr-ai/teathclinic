"use client";
import Link from "next/link";
import { useState } from "react";
import { CalendarCheck, ChevronDown, MessageCircle } from "lucide-react";
import { FAQS } from "@/lib/content";
import { poseSrc, usePublic } from "@/lib/client";
import site from "../site.module.css";

export default function FaqPage() {
  const [open, setOpen] = useState(0);
  const { data } = usePublic();
  const wa = data?.settings.whatsapp || "201039266807";
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}>أسئلة شائعة</span>
            <h1 className={site.h1}>كل اللي بتسأله، <em>مجاوب بصراحة</em></h1>
            <p className={site.lede}>
              الحجز والحساب وخطة العائلة والتبييض والأطفال والإلغاء والدفع.
              لو سؤالك مش هنا، ابعتلنا واتساب وهنرد في أوقات العمل.
            </p>
            <div className={site.actions}>
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent("عندي سؤال عن العيادة")}`}
                target="_blank" rel="noreferrer" className={site.btnPrimary}>
                <MessageCircle size={19} aria-hidden /> اسألنا واتساب
              </a>
              <Link href="/book" className={site.btnGhost}><CalendarCheck size={18} aria-hidden /> احجز زيارة</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(3)} alt="بيتسي رافع درع الحماية وبيجاوب على أسئلتك" className={site.heroImg} />
        </div>
      </section>
      <section className={site.wrap}>
        <div className={site.faqList}>
          {FAQS.map((faq, i) => (
            <div key={faq.q} className={`${site.faqItem} ${open === i ? site.open : ""}`}>
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                {faq.q}
                <ChevronDown size={22} aria-hidden />
              </button>
              {open === i && <div className={site.faqBody}>{faq.a}</div>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
