import Link from "next/link";
import { ArrowLeft, BookOpenText, Clock3 } from "lucide-react";
import { ARTICLES } from "@/lib/content";
import { poseSrc } from "@/lib/domain";
import site from "../site.module.css";

export default function ArticlesPage() {
  const [featured, ...rest] = ARTICLES;
  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}><BookOpenText size={16} aria-hidden /> مدونة برايت بايت</span>
            <h1 className={site.h1}>معلومة بسيطة، <em>تفرق في ابتسامتك</em></h1>
            <p className={site.lede}>
              مقالات قصيرة بلغة بسيطة من أطباء العيادة: أطفال، لثة، تبييض، جزّ ليلي، ووقاية.
              من غير تهويل ومن غير بيع، ومن غير ما تغني عن كشف الطبيب.
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(2)} alt="بيتسي بيفرّش أسنانه وبيتعلم معانا" className={site.heroImg} />
        </div>
      </section>
      <section className={site.wrap}>
        <article className={site.card} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, alignItems: "center", marginBottom: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(featured.pose)} alt="" className={site.cardImg} style={{ margin: 0, aspectRatio: "16/10" }} />
          <div>
            <span className={site.chip}>{featured.category} · {featured.minutes} دقائق قراءة</span>
            <h2 className={site.h2} style={{ marginTop: 15, fontSize: "clamp(26px,3.4vw,40px)" }}>{featured.title}</h2>
            <p className={site.lede} style={{ fontSize: 17.5 }}>{featured.excerpt}</p>
            <Link href={`/articles/${featured.slug}`} className={site.cardLink}>اقرأ المقال <ArrowLeft size={17} aria-hidden /></Link>
          </div>
        </article>
        <div className={site.grid3}>
          {rest.map((a) => (
            <article key={a.slug} className={site.card}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poseSrc(a.pose, true)} alt="" className={site.cardImg} loading="lazy" />
              <span className={site.chip}><Clock3 size={15} aria-hidden /> {a.category} · {a.minutes} دقائق</span>
              <h3 style={{ marginTop: 14 }}>{a.title}</h3>
              <p>{a.excerpt}</p>
              <Link href={`/articles/${a.slug}`} className={site.cardLink}>اقرأ المقال <ArrowLeft size={17} aria-hidden /></Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
