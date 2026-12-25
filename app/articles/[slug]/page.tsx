import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck, Clock3 } from "lucide-react";
import { ARTICLES } from "@/lib/content";
import { poseSrc } from "@/lib/domain";
import site from "../../site.module.css";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) notFound();
  const others = ARTICLES.filter((a) => a.slug !== slug).slice(0, 3);
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.wrap} style={{ maxWidth: 980 }}>
          <nav className={site.breadcrumb} aria-label="مسار التنقل">
            <Link href="/">الرئيسية</Link> / <Link href="/articles">المقالات</Link> / <span>{article.category}</span>
          </nav>
          <span className={site.chip}><Clock3 size={15} aria-hidden /> {article.category} · {article.minutes} دقائق قراءة</span>
          <h1 className={site.h1} style={{ marginTop: 18, fontSize: "clamp(34px,4.8vw,58px)" }}>{article.title}</h1>
          <p className={site.lede}>{article.excerpt}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(article.pose)} alt="" className={site.heroImg}
            style={{ marginTop: 30, aspectRatio: "16/8" }} />
        </div>
      </section>
      <section className={site.wrap}>
        <article className={site.articleBody}>
          {article.body.map((paragraph) => <p key={paragraph.slice(0, 32)}>{paragraph}</p>)}
          <div className={`${site.notice} ${site.noticeInfo}`} style={{ marginTop: 28 }}>
            المقال ده توعية عامة ومش تشخيص. لو عندك وجع أو نزيف أو حساسية مستمرة، الكشف هو اللي بيحدد السبب والعلاج.
          </div>
          <div className={site.actions}>
            <Link href="/book" className={site.btnPrimary}><CalendarCheck size={19} aria-hidden /> احجز كشفك</Link>
            <Link href="/articles" className={site.btnGhost}>كل المقالات</Link>
          </div>
        </article>
        <div style={{ marginTop: 58 }}>
          <div className={site.sectionHead}>
            <span className={site.eyebrow}>اقرأ كمان</span>
            <h2 className={site.h2}>مقالات <em>هتفيدك</em></h2>
          </div>
          <div className={site.grid3}>
            {others.map((a) => (
              <article key={a.slug} className={site.card}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={poseSrc(a.pose, true)} alt="" className={site.cardImg} loading="lazy" />
                <span className={site.chip}>{a.category} · {a.minutes} دقائق</span>
                <h3 style={{ marginTop: 13 }}>{a.title}</h3>
                <p>{a.excerpt}</p>
                <Link href={`/articles/${a.slug}`} className={site.cardLink}>اقرأ المقال <ArrowLeft size={17} aria-hidden /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
