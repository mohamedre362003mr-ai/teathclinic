"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft, Baby, CalendarCheck, ChevronDown, Clock3, HeartHandshake,
  ShieldCheck, Sparkles, Star, Stethoscope, WalletCards,
} from "lucide-react";
import { CHAPTERS, ARTICLES, TESTIMONIALS } from "@/lib/content";
import { money, poseSrc, usePublic } from "@/lib/client";
import Prices from "@/components/Prices";
import site from "./site.module.css";
import styles from "./page.module.css";

const CHIP_SPOTS = [
  [{ top: "16%", insetInlineEnd: "6%" }, { top: "42%", insetInlineEnd: "2%" }, { top: "68%", insetInlineEnd: "9%" }],
  [{ top: "12%", insetInlineEnd: "12%" }, { top: "38%", insetInlineEnd: "3%" }, { top: "72%", insetInlineEnd: "5%" }],
  [{ top: "20%", insetInlineEnd: "3%" }, { top: "48%", insetInlineEnd: "10%" }, { top: "74%", insetInlineEnd: "14%" }],
  [{ top: "14%", insetInlineEnd: "9%" }, { top: "44%", insetInlineEnd: "2%" }, { top: "70%", insetInlineEnd: "7%" }],
  [{ top: "18%", insetInlineEnd: "5%" }, { top: "46%", insetInlineEnd: "12%" }, { top: "72%", insetInlineEnd: "3%" }],
];

function Story() {
  const regionRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const reduced = useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const el = regionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      setProgress(p);
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const chapter = Math.min(4, Math.floor(progress * 5));
  const current = CHAPTERS[chapter];
  const bubbles = useMemo(
    () => Array.from({ length: 16 }, (_, i) => ({
      left: `${(i * 61) % 96 + 2}%`,
      size: 8 + ((i * 37) % 26),
      delay: `${(i * 1.37) % 9}s`,
      duration: `${9 + ((i * 53) % 8)}s`,
    })),
    [],
  );
  const stars = useMemo(
    () => Array.from({ length: 42 }, (_, i) => ({
      left: `${(i * 47) % 98 + 1}%`,
      top: `${(i * 31) % 72 + 4}%`,
      delay: `${(i * .43) % 3}s`,
      size: 2 + (i % 3),
    })),
    [],
  );

  const goToChapter = (index: number) => {
    const el = regionRef.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    const top = el.offsetTop + (total * (index + 0.5)) / 5;
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <section ref={regionRef} className={styles.storyRegion} aria-label="اتعرف على بيتسي: خمسة فصول من زيارتك، كمّل سكرول عشان تتنقل بينهم">
      <div
        className={`${styles.stage} ${current.dark ? styles.stageDark : ""}`}
        style={{ backgroundColor: current.tint }}
        onPointerMove={(e) => {
          if (reduced) return;
          const r = e.currentTarget.getBoundingClientRect();
          setParallax({
            x: ((e.clientX - r.left) / r.width - .5) * 14,
            y: ((e.clientY - r.top) / r.height - .5) * 10,
          });
        }}
      >
        <div className={styles.bubbles} aria-hidden>
          {bubbles.map((b, i) => (
            <span key={i} style={{
              left: b.left, width: b.size, height: b.size,
              animationDelay: b.delay, animationDuration: b.duration,
            }} />
          ))}
        </div>
        {current.dark && (
          <div className={styles.stars} aria-hidden>
            {stars.map((s, i) => (
              <i key={i} style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay }} />
            ))}
          </div>
        )}

        <div className={styles.stageGrid}>
          <div className={styles.copy} key={current.id}>
            <div className={styles.countRow}>
              <span className={styles.countPill} dir="ltr">0{chapter + 1} / 05</span>
              <span className={styles.kicker}>{current.kicker}</span>
            </div>
            <h1 className={styles.title}>
              {current.title.map((line, li) => (
                <span key={line} className={styles.titleLine} style={li === 1 ? { color: current.accent } : undefined}>
                  {line.split(" ").map((word, wi) => (
                    <span key={wi} className={styles.wordMask}>
                      <span className={styles.word} style={{ animationDelay: `${li * .14 + wi * .07}s` }}>{word}&nbsp;</span>
                    </span>
                  ))}
                </span>
              ))}
            </h1>
            <p className={styles.lede}>{current.copy}</p>
            <div className={styles.storyActions}>
              <Link href="/book" className={site.btnPrimary}><CalendarCheck size={19} aria-hidden /> احجز زيارة</Link>
              <Link href="/prices" className={site.btnGhost}>شوف الأسعار</Link>
            </div>
            {chapter === 0 && (
              <span className={styles.scrollHint}><ChevronDown size={17} aria-hidden /> كمّل سكرول، بيتسي هيفرجك</span>
            )}
          </div>

          <div className={styles.visual} style={{ transform: reduced ? undefined : `translate(${parallax.x * -.4}px, ${parallax.y * -.4}px)` }}>
            {CHAPTERS.map((c, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={c.id}
                src={poseSrc(c.pose)}
                srcSet={`${poseSrc(c.pose, true)} 1280w, ${poseSrc(c.pose)} 2560w`}
                sizes="(max-width: 900px) 100vw, 58vw"
                alt={i === chapter ? c.alt : ""}
                aria-hidden={i !== chapter}
                className={`${styles.pose} ${i === chapter ? styles.poseActive : i < chapter ? styles.posePast : styles.poseNext}`}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
              />
            ))}
            <span key={`ring-${chapter}`} className={styles.ring} aria-hidden />
            <span key={`burst-${chapter}`} className={styles.burst} aria-hidden>
              {Array.from({ length: 8 }).map((_, i) => (
                <i key={i} style={{ "--angle": `${i * 45}deg`, animationDelay: `${i * 45}ms` } as React.CSSProperties} />
              ))}
            </span>
            {current.chips.map((chip, i) => (
              <div
                key={`${current.id}-${chip.label}`}
                className={`${styles.glassChip} ${i === 2 ? styles.chipThird : ""}`}
                style={{ ...CHIP_SPOTS[chapter][i], animationDelay: `${i * .55}s` }}
              >
                <span className={styles.chipIcon}><Sparkles size={16} aria-hidden /></span>
                <span className={styles.chipText}>
                  <small>{chip.label}</small>
                  <b>{chip.value}</b>
                </span>
              </div>
            ))}
          </div>
        </div>

        <nav className={styles.rail} aria-label="فصول القصة">
          {CHAPTERS.map((c, i) => {
            const fill = Math.min(1, Math.max(0, progress * 5 - i));
            return (
              <button
                key={c.id}
                className={`${styles.railBtn} ${i === chapter ? styles.railActive : ""}`}
                onClick={() => goToChapter(i)}
                aria-current={i === chapter ? "true" : undefined}
              >
                <span className={styles.railName}>{c.name}</span>
                <span className={styles.railTrack}><span style={{ transform: `scaleX(${fill})` }} /></span>
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { data } = usePublic();
  const services = data?.services || [];
  const doctors = data?.doctors || [];

  return (
    <div className={site.page}>
      <Story />

      <section className={site.wrap} aria-labelledby="home-services">
        <div className={site.sectionHead}>
          <span className={site.eyebrow}>خدماتنا</span>
          <h2 id="home-services" className={site.h2}>كل اللي ابتسامتك محتاجاه، <em>في مكان واحد</em></h2>
          <p className={site.lede}>من كشف الأطفال الأول لتبييض المناسبات والواقي الليلي. كل خدمة بسعر واضح ومدة معروفة قبل ما تحجز.</p>
        </div>
        <div className={site.grid3}>
          {services.map((s) => (
            <article key={s.id} className={site.card}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poseSrc(s.pose, true)} alt="" className={site.cardImg} loading="lazy" />
              <h3>{s.name}</h3>
              <p>{s.description}</p>
              <div className={site.metaRow}>
                <span className={site.chip}><Clock3 size={15} aria-hidden /> {s.duration}</span>
                <span className={site.chip}>
                  {s.familyPrice === null ? "مشمول في خطة العائلة" : `من ${money(s.familyPrice, data?.settings.currency)}`}
                </span>
              </div>
              <Link href={`/services/${s.id}`} className={site.cardLink}>
                اعرف التفاصيل واحجز <ArrowLeft size={17} aria-hidden />
              </Link>
            </article>
          ))}
        </div>
        <div className={site.actions} style={{ justifyContent: "center" }}>
          <Link href="/services" className={site.btnGhost}>كل الخدمات بالتفصيل <ArrowLeft size={17} aria-hidden /></Link>
        </div>
      </section>

      <section className={site.band} aria-labelledby="home-prices">
        <div className={site.wrap}>
          <div className={site.sectionHead}>
            <span className={site.eyebrow}>أسعار واضحة</span>
            <h2 id="home-prices" className={site.h2}>أسعار واضحة. <em>من غير مفاجآت.</em></h2>
            <p className={site.lede}>علّم على اللي محتاجه واختار طريقة الدفع، وبيتسي هيحسب لك التكلفة والتوفير على طول. على خطة العائلة الكشف مشمول وكل خدمة أرخص.</p>
          </div>
          <Prices compact />
        </div>
      </section>

      <section className={site.wrap} aria-labelledby="home-why">
        <div className={site.sectionHead}>
          <span className={site.eyebrow}>ليه برايت بايت؟</span>
          <h2 id="home-why" className={site.h2}>عيادة بتخلي زيارة الأسنان <em>أسهل حاجة في يومك</em></h2>
        </div>
        <div className={site.grid4}>
          {[
            { icon: WalletCards, title: "سعر معروف قبل الكرسي", text: "كل خدمة بسعرها ومدتها على الموقع، وأي علاج إضافي بيتلخص مكتوب قبل ما يبدأ." },
            { icon: Baby, title: "أطفال بيحبوا ييجوا", text: "كرتون على السقف، شرح بلغة طفل، وزيارة هادية إضافية للي بيقلقوا من غير تكلفة زيادة." },
            { icon: ShieldCheck, title: "تعقيم وتتبع كامل", text: "أدوات معقمة ومغلفة قدامك، وحالة كل مريض وشكواه واصلة للدكتور قبل الزيارة." },
            { icon: HeartHandshake, title: "متابعة بعد ما تمشي", text: "تأكيد وتذكير ومكالمة تأكيد، ومتابعة بعد الزيارة. مش بنختفي أول ما تطلع من الباب." },
          ].map((f) => (
            <article key={f.title} className={site.card}>
              <span className={site.iconDisc}><f.icon size={24} aria-hidden /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
        <div className={site.stats} style={{ marginTop: 22 }}>
          <div className={site.stat}><b>+١٢ ألف</b><span>ابتسامة اعتنينا بيها</span></div>
          <div className={site.stat}><b>٤٫٩ من ٥</b><span>تقييم مرضانا</span></div>
          <div className={site.stat}><b>٦ أيام</b><span>شغالين في الأسبوع</span></div>
          <div className={site.stat}><b>دقيقة</b><span>متوسط وقت الحجز أونلاين</span></div>
        </div>
      </section>

      <section className={site.bandLilac} aria-labelledby="home-doctors">
        <div className={site.wrap}>
          <div className={site.sectionHead}>
            <span className={site.eyebrow}>فريقنا</span>
            <h2 id="home-doctors" className={site.h2}>اتعرف على <em>أطباء برايت بايت</em></h2>
            <p className={site.lede}>كل دكتور متخصص في مجاله، وتقدر تختار دكتورك بنفسك وانت بتحجز أو تسيبنا نختار أول متاح.</p>
          </div>
          <div className={site.grid4}>
            {doctors.map((d) => (
              <article key={d.id} className={site.card}>
                <span className={site.avatar} style={{ width: 64, height: 64, fontSize: 26, marginBottom: 16 }}>
                  {d.name.replace("د. ", "").charAt(0)}
                </span>
                <h3>{d.name}</h3>
                <p><b>{d.title}</b></p>
                <p style={{ marginTop: 8 }}>{d.bio}</p>
                <div className={site.metaRow}>
                  <span className={site.chip}><Stethoscope size={15} aria-hidden /> {d.specialty}</span>
                  <span className={site.chip}>{d.room}</span>
                </div>
                <Link href={`/doctors/${d.id}`} className={site.cardLink}>صفحة الدكتور والحجز معاه <ArrowLeft size={17} aria-hidden /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={site.wrap} aria-labelledby="home-reviews">
        <div className={site.sectionHead}>
          <span className={site.eyebrow}>آراء مرضانا</span>
          <h2 id="home-reviews" className={site.h2}>ناس حقيقية، <em>ابتسامات حقيقية</em></h2>
        </div>
        <div className={site.grid3}>
          {TESTIMONIALS.slice(0, 3).map((t) => (
            <article key={t.name} className={site.card}>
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
        <div className={site.actions} style={{ justifyContent: "center" }}>
          <Link href="/results" className={site.btnGhost}>شوف النتائج وكل الآراء <ArrowLeft size={17} aria-hidden /></Link>
        </div>
      </section>

      <section className={site.band} aria-labelledby="home-articles">
        <div className={site.wrap}>
          <div className={site.sectionHead}>
            <span className={site.eyebrow}>من مدونة العيادة</span>
            <h2 id="home-articles" className={site.h2}>معلومة بسيطة، <em>تفرق في ابتسامتك</em></h2>
          </div>
          <div className={site.grid3}>
            {ARTICLES.slice(0, 3).map((a) => (
              <article key={a.slug} className={site.card}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={poseSrc(a.pose, true)} alt="" className={site.cardImg} loading="lazy" />
                <span className={site.chip}>{a.category} · {a.minutes} دقائق قراءة</span>
                <h3 style={{ marginTop: 14 }}>{a.title}</h3>
                <p>{a.excerpt}</p>
                <Link href={`/articles/${a.slug}`} className={site.cardLink}>اقرأ المقال <ArrowLeft size={17} aria-hidden /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={site.wrap}>
        <div className={site.ctaBand}>
          <div>
            <h2 className={site.h2}>جاهز تبتسم أفتح؟</h2>
            <p>احجز في دقيقة: اختار خدمتك ودكتورك وميعادك، واكتب شكواك، وسيب الباقي علينا — تأكيد وتذكير ومكالمة تأكيد قبل زيارتك.</p>
            <div className={site.actions}>
              <Link href="/book" className={site.btnMint}><CalendarCheck size={19} aria-hidden /> احجز زيارتك دلوقتي</Link>
              <Link href="/faq" className={site.btnGhost}>عندك سؤال؟ شوف الأسئلة الشائعة</Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(4, true)} alt="بيتسي بيلمع بعد تنظيف وتبييض" loading="lazy" />
        </div>
      </section>
    </div>
  );
}
