"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarCheck, CheckCircle2, Clock3, HeartHandshake, Sparkles } from "lucide-react";
import { SERVICE_DETAILS } from "@/lib/content";
import { money, poseSrc, usePublic } from "@/lib/client";
import site from "../../site.module.css";

export default function ServiceDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, error } = usePublic();
  const service = data?.services.find((s) => s.id === params.id);
  const detail = SERVICE_DETAILS[params.id];
  const others = (data?.services || []).filter((s) => s.id !== params.id).slice(0, 3);

  if (error) return <div className={site.wrap}><div className={`${site.notice} ${site.noticeError}`}>{error}</div></div>;
  if (!data) return <div className={site.spinner} aria-label="جاري تحميل الخدمة" />;
  if (!service) {
    return (
      <div className={site.wrap}>
        <div className={site.empty}>
          <h1 className={site.h2}>الخدمة دي مش موجودة</h1>
          <p style={{ marginTop: 12 }}>ممكن تكون اتشالت أو الرابط غلط.</p>
          <div className={site.actions} style={{ justifyContent: "center" }}>
            <Link href="/services" className={site.btnPrimary}>شوف كل الخدمات</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <nav className={site.breadcrumb} aria-label="مسار التنقل">
              <Link href="/">الرئيسية</Link> / <Link href="/services">الخدمات</Link> / <span>{service.name}</span>
            </nav>
            <h1 className={site.h1}>{service.name}</h1>
            <p className={site.lede}>{detail?.intro || service.description}</p>
            <div className={site.metaRow}>
              <span className={site.chip}><Clock3 size={16} aria-hidden /> {service.duration}</span>
              <span className={site.chip}>
                <Sparkles size={16} aria-hidden />
                {service.familyPrice === null
                  ? "مشمول في خطة العائلة"
                  : `خطة العائلة ${money(service.familyPrice, data.settings.currency)}`}
              </span>
              <span className={site.chip}>زيارة واحدة {money(service.singlePrice, data.settings.currency)}</span>
            </div>
            <div className={site.actions}>
              <Link href={`/book?services=${service.id}`} className={site.btnPrimary}>
                <CalendarCheck size={19} aria-hidden /> احجز {service.name}
              </Link>
              <Link href="/prices" className={site.btnGhost}>احسبها مع خدمات تانية</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(service.pose)} alt={`بيتسي بيقدم خدمة ${service.name}`} className={site.heroImg} />
        </div>
      </section>

      <section className={site.wrap}>
        <div className={site.split}>
          <div style={{ display: "grid", gap: 26 }}>
            <div>
              <span className={site.eyebrow}>خطوة بخطوة</span>
              <h2 className={site.h2}>الزيارة هتمشي <em>إزاي؟</em></h2>
              <div className={site.steps} style={{ gridTemplateColumns: "repeat(2, 1fr)", marginTop: 24 }}>
                {(detail?.steps || []).map((step) => (
                  <article key={step} className={site.step}><p style={{ fontSize: 16.5, color: "var(--ink)" }}>{step}</p></article>
                ))}
              </div>
            </div>
            <div className={site.card}>
              <h3><HeartHandshake size={21} aria-hidden style={{ verticalAlign: -4, marginInlineEnd: 8 }} />بعد الزيارة</h3>
              <p>{detail?.after}</p>
            </div>
          </div>
          <aside className={`${site.card} ${site.stickyCard}`}>
            <h3>الخدمة دي مناسبة ليك لو…</h3>
            <ul className={site.checkList} style={{ marginTop: 16 }}>
              {(detail?.goodFor || []).map((g) => (
                <li key={g}><CheckCircle2 size={20} aria-hidden /> {g}</li>
              ))}
            </ul>
            <div className={site.priceLine} style={{ marginTop: 22 }}>
              <span className={site.now}>
                {service.familyPrice === null ? "مشمول" : money(service.familyPrice, data.settings.currency)}
              </span>
              {service.familyPrice !== null && service.familyPrice < service.singlePrice && (
                <span className={site.was}>{money(service.singlePrice, data.settings.currency)}</span>
              )}
            </div>
            <p style={{ fontSize: 14.5 }}>
              {service.familyPrice === null
                ? `مشمولة في خطة العائلة (${money(data.settings.familyMonthly, data.settings.currency)} شهريًا للفرد)`
                : "سعر خطة العائلة، والزيارة الواحدة بسعرها المعلن فوق"}
            </p>
            <Link href={`/book?services=${service.id}`} className={site.btnPrimary} style={{ width: "100%", marginTop: 18 }}>
              <CalendarCheck size={19} aria-hidden /> احجز دلوقتي
            </Link>
            <p style={{ fontSize: 14, marginTop: 12, textAlign: "center" }}>
              قلقان من الكرسي؟ فعّل «زيارة هادية إضافية» وانت بتحجز.
            </p>
          </aside>
        </div>

        <div style={{ marginTop: 56 }}>
          <div className={site.sectionHead}>
            <span className={site.eyebrow}>خدمات تانية</span>
            <h2 className={site.h2}>ممكن تحتاج <em>كمان</em></h2>
          </div>
          <div className={site.grid3}>
            {others.map((s) => (
              <article key={s.id} className={site.card}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={poseSrc(s.pose, true)} alt="" className={site.cardImg} loading="lazy" />
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <Link href={`/services/${s.id}`} className={site.cardLink}>التفاصيل <ArrowLeft size={17} aria-hidden /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
