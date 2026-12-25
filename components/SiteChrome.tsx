"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarCheck, Clock, HeartPulse, Mail, MapPin, Menu, MessageCircle,
  Phone, Sparkles, UserRound, X,
} from "lucide-react";
import { poseSrc, usePublic, useSession } from "@/lib/client";
import styles from "./chrome.module.css";

const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/services", label: "الخدمات" },
  { href: "/doctors", label: "الأطباء" },
  { href: "/prices", label: "الأسعار" },
  { href: "/results", label: "النتائج" },
  { href: "/about", label: "عن العيادة" },
  { href: "/articles", label: "مقالات" },
  { href: "/contact", label: "تواصل" },
];

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = usePublic();
  const { user } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMenuOpen(false);
    setWaOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  if (pathname.startsWith("/admin")) return <>{children}</>;

  const settings = data?.settings;
  const wa = settings?.whatsapp || "201039266807";
  const waLink = (text: string) => `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <a className={styles.skip} href="#main">تخطي للمحتوى</a>
      {settings?.announcement ? <div className={styles.announce}>{settings.announcement}</div> : null}
      <header className={`${styles.header} ${scrolled ? styles.scrolled : ""}`}>
        <Link href="/" className={styles.logo} aria-label="برايت بايت، الصفحة الرئيسية">
          <span className={styles.logoMark}><Sparkles size={20} aria-hidden /></span>
          <span className={styles.logoText}>
            <b>{settings?.clinicName || "برايت بايت"}</b>
            <small>{settings?.clinicNameEn || "Brightbite"}</small>
          </span>
        </Link>
        <nav className={styles.nav} aria-label="التنقل الرئيسي">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={isActive(item.href) ? styles.active : ""}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.headerActions}>
          <Link href="/account" className={styles.accountBtn}>
            <UserRound size={18} aria-hidden />
            <span>{user ? user.name.split(" ")[0] : "حسابي"}</span>
          </Link>
          <Link href="/book" className={styles.bookBtn}>
            <CalendarCheck size={18} aria-hidden />
            احجز زيارة
          </Link>
          <button className={styles.burger} onClick={() => setMenuOpen(true)} aria-label="افتح القائمة">
            <Menu size={24} aria-hidden />
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className={styles.drawerWrap} role="dialog" aria-modal="true" aria-label="قائمة التنقل">
          <button className={styles.backdrop} onClick={() => setMenuOpen(false)} aria-label="اقفل القائمة" />
          <div className={styles.drawer}>
            <div className={styles.drawerHead}>
              <span className={styles.logoMark}><Sparkles size={20} aria-hidden /></span>
              <b>{settings?.clinicName || "برايت بايت"}</b>
              <button onClick={() => setMenuOpen(false)} aria-label="اقفل" className={styles.closeBtn}>
                <X size={22} aria-hidden />
              </button>
            </div>
            <nav className={styles.drawerNav}>
              {[...NAV, { href: "/faq", label: "أسئلة شائعة" }, { href: "/account", label: user ? "حسابي وحجوزاتي" : "تسجيل الدخول / حساب جديد" }].map((item) => (
                <Link key={item.href} href={item.href} className={isActive(item.href) ? styles.active : ""}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className={styles.drawerFoot}>
              <Link href="/book" className={styles.bookBtn}><CalendarCheck size={18} aria-hidden /> احجز زيارة</Link>
              <a href={`tel:+2${settings?.phone || "01039266807"}`} className={styles.callBtn}>
                <Phone size={18} aria-hidden /> {settings?.phone || "01039266807"}
              </a>
            </div>
          </div>
        </div>
      )}

      <main id="main">{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={poseSrc(5, true)} alt="بيتسي نايم تحت بطانية نعناعية" className={styles.footerBitsy} loading="lazy" />
            <h2>نام هادي، واصحى بابتسامة.</h2>
            <p>{settings?.tagline || "عيادة أسنان للعيلة كلها"} — أسعار واضحة، حجز أونلاين، ومتابعة بعد كل زيارة.</p>
            <Link href="/book" className={styles.footerCta}><CalendarCheck size={18} aria-hidden /> احجز زيارتك</Link>
          </div>
          <nav className={styles.footerCol} aria-label="صفحات الموقع">
            <h3>الموقع</h3>
            {NAV.map((i) => <Link key={i.href} href={i.href}>{i.label}</Link>)}
            <Link href="/faq">أسئلة شائعة</Link>
            <Link href="/account">حسابي وحجوزاتي</Link>
          </nav>
          <nav className={styles.footerCol} aria-label="الخدمات">
            <h3>الخدمات</h3>
            {(data?.services || []).map((s) => (
              <Link key={s.id} href={`/services/${s.id}`}>{s.name}</Link>
            ))}
            <Link href="/prices">خطة العائلة والأسعار</Link>
          </nav>
          <div className={styles.footerCol}>
            <h3>تواصل معانا</h3>
            <span><MapPin size={16} aria-hidden /> {settings?.address || "12 شارع البرسيم، الدور الأرضي"}</span>
            <a href={`tel:+2${settings?.phone || "01039266807"}`}><Phone size={16} aria-hidden /> <bdi>{settings?.phone || "01039266807"}</bdi></a>
            <a href={`mailto:${settings?.email || "hello@brightbite.clinic"}`}><Mail size={16} aria-hidden /> {settings?.email || "hello@brightbite.clinic"}</a>
            <span><Clock size={16} aria-hidden /> {settings?.hours}</span>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} {settings?.clinicName || "برايت بايت"} — {settings?.clinicNameEn || "Brightbite"}</span>
          <span className={styles.footerLegal}>
            <Link href="/privacy">الخصوصية</Link>
            <Link href="/terms">الشروط</Link>
            <Link href="/admin">دخول الإدارة</Link>
          </span>
          <span className={styles.disclaimer}>
            <HeartPulse size={14} aria-hidden /> المحتوى التوعوي في الموقع لا يغني عن كشف الطبيب، والأسعار والمواعيد المعروضة للعرض وقابلة للتأكيد عند الحجز.
          </span>
        </div>
      </footer>

      <div className={styles.waWrap}>
        {waOpen && (
          <div className={styles.waCard} role="dialog" aria-label="تواصل واتساب">
            <b>أهلًا بيك في برايت بايت 👋</b>
            <p>اختار سؤال جاهز أو اكتب رسالتك، وهنرد في أوقات العمل.</p>
            {[
              "عايز أحجز زيارة، إيه أقرب ميعاد فاضي؟",
              "عايز أعرف سعر التبييض وخطة العائلة",
              "ابني عنده وجع في ضرسه، أعمل إيه؟",
              "عايز أأجل أو ألغي حجزي",
            ].map((q) => (
              <a key={q} href={waLink(q)} target="_blank" rel="noreferrer">{q}</a>
            ))}
          </div>
        )}
        <button className={styles.waBtn} onClick={() => setWaOpen((v) => !v)} aria-label="تواصل على واتساب" aria-expanded={waOpen}>
          {waOpen ? <X size={26} aria-hidden /> : <MessageCircle size={26} aria-hidden />}
        </button>
      </div>
    </>
  );
}
