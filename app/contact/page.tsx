"use client";
import { useState } from "react";
import { Clock3, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { apiPost, poseSrc, usePublic } from "@/lib/client";
import site from "../site.module.css";

export default function ContactPage() {
  const { data } = usePublic();
  const [form, setForm] = useState({ name: "", phone: "", email: "", subject: "استفسار عام", message: "" });
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState("");
  const [fail, setFail] = useState("");
  const settings = data?.settings;
  const wa = settings?.whatsapp || "201039266807";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setOk(""); setFail("");
    try {
      const result = await apiPost("/api/contact", form);
      setOk(result.message || "وصلتنا رسالتك، هنرد عليك قريب");
      setForm({ name: "", phone: "", email: "", subject: "استفسار عام", message: "" });
    } catch (err) {
      setFail((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <div className={site.page}>
      <section className={site.heroBand}>
        <div className={site.heroInner}>
          <div>
            <span className={site.eyebrow}>تواصل معانا</span>
            <h1 className={site.h1}>كلمنا، <em>واحنا نرد عليك</em></h1>
            <p className={site.lede}>
              سؤال عن خدمة أو سعر أو ميعاد؟ ابعت رسالة من هنا وهتوصل لإدارة العيادة على طول،
              أو كلمنا تليفون وواتساب في أوقات العمل.
            </p>
            <div className={site.actions}>
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className={site.btnPrimary}>
                <MessageCircle size={19} aria-hidden /> واتساب العيادة
              </a>
              <a href={`tel:+2${settings?.phone || "01039266807"}`} className={site.btnGhost}>
                <Phone size={18} aria-hidden /> <bdi>{settings?.phone || "01039266807"}</bdi>
              </a>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poseSrc(1)} alt="بيتسي بيستقبل رسايلك بابتسامة" className={site.heroImg} />
        </div>
      </section>

      <section className={site.wrap}>
        <div className={site.split}>
          <form className={`${site.card} ${site.form}`} onSubmit={submit} aria-label="نموذج التواصل">
            <h2 className={site.h2} style={{ fontSize: 30 }}>ابعت رسالة</h2>
            <div className={site.formGrid}>
              <div className={site.field}>
                <label htmlFor="ct-name">الاسم *</label>
                <input id="ct-name" className={site.input} value={form.name} autoComplete="name"
                  onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="اسمك" />
              </div>
              <div className={site.field}>
                <label htmlFor="ct-phone">رقم الموبايل *</label>
                <input id="ct-phone" className={site.input} value={form.phone} autoComplete="tel" inputMode="tel" dir="ltr"
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" />
              </div>
            </div>
            <div className={site.formGrid}>
              <div className={site.field}>
                <label htmlFor="ct-email">البريد الإلكتروني</label>
                <input id="ct-email" type="email" className={site.input} value={form.email} autoComplete="email" dir="ltr"
                  onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
              </div>
              <div className={site.field}>
                <label htmlFor="ct-subject">موضوع الرسالة</label>
                <select id="ct-subject" className={site.select} value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                  {["استفسار عام", "حجز أو تأجيل موعد", "أسعار وخطة العائلة", "وجع أو حالة طارئة", "ملحوظة على زيارة سابقة", "شراكة أو شغل"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className={site.field}>
              <label htmlFor="ct-message">رسالتك *</label>
              <textarea id="ct-message" className={site.textarea} value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="اكتب سؤالك أو حالتك باختصار…" maxLength={1200} />
              <small>لو عندك وجع شديد أو تورم أو نزيف ما بيقفش، كلمنا تليفون على طول بدل الرسالة.</small>
            </div>
            {fail && <div className={`${site.notice} ${site.noticeError}`} role="alert">{fail}</div>}
            {ok && <div className={`${site.notice} ${site.noticeOk}`} role="status">{ok}</div>}
            <button type="submit" className={site.btnPrimary} disabled={busy}>
              <Send size={18} aria-hidden /> {busy ? "بنبعت…" : "ابعت الرسالة"}
            </button>
          </form>

          <aside style={{ display: "grid", gap: 20 }}>
            <div className={site.card}>
              <h3 style={{ marginBottom: 18 }}>بيانات العيادة</h3>
              <div className={site.infoList}>
                <div className={site.infoItem}>
                  <span className={site.iconDisc}><MapPin size={21} aria-hidden /></span>
                  <span><b>العنوان</b><span>{settings?.address}</span></span>
                </div>
                <div className={site.infoItem}>
                  <span className={site.iconDisc}><Phone size={21} aria-hidden /></span>
                  <span><b>التليفون وواتساب</b><span><bdi>{settings?.phone}</bdi></span></span>
                </div>
                <div className={site.infoItem}>
                  <span className={site.iconDisc}><Mail size={21} aria-hidden /></span>
                  <span><b>البريد الإلكتروني</b><span>{settings?.email}</span></span>
                </div>
                <div className={site.infoItem}>
                  <span className={site.iconDisc}><Clock3 size={21} aria-hidden /></span>
                  <span><b>مواعيد العمل</b><span>{settings?.hours}</span></span>
                </div>
              </div>
            </div>
            <div className={site.card} style={{ padding: 0, overflow: "hidden" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poseSrc(5, true)} alt="بيتسي نايم بهدوء، والعيادة هترد عليك الصبح" className={site.cardImg}
                style={{ margin: 0, borderRadius: 0, aspectRatio: "16/8" }} loading="lazy" />
              <div style={{ padding: 22 }}>
                <h3>بره مواعيد العمل؟</h3>
                <p>سيب رسالتك هنا أو واتساب، وهنرد أول ما نفتح. الحجز أونلاين شغال طول الوقت ومواعيده حقيقية.</p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
