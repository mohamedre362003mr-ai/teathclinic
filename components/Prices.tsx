"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarCheck, Check, Minus, Plus, ReceiptText, Sparkles, Users } from "lucide-react";
import { money, poseSrc, usePublic } from "@/lib/client";
import site from "@/app/site.module.css";
import styles from "./prices.module.css";

export default function Prices({ compact = false }: { compact?: boolean }) {
  const { data, error } = usePublic();
  const [plan, setPlan] = useState<"single" | "family">("family");
  const [members, setMembers] = useState(3);
  const [picked, setPicked] = useState<string[]>(["checkup", "hygienist", "fluoride"]);
  const [hoverPose, setHoverPose] = useState(1);

  const services = useMemo(() => data?.services || [], [data]);
  const currency = data?.settings.currency || "ج.م";
  const monthlyPer = data?.settings.familyMonthly || 180;

  const chosen = useMemo(() => services.filter((s) => picked.includes(s.id)), [services, picked]);
  const priceOf = (s: (typeof services)[number], p: "single" | "family") =>
    p === "family" ? (s.familyPrice ?? 0) : s.singlePrice;
  const total = chosen.reduce((sum, s) => sum + priceOf(s, plan), 0);
  const singleTotal = chosen.reduce((sum, s) => sum + s.singlePrice, 0);
  const familyTotal = chosen.reduce((sum, s) => sum + (s.familyPrice ?? 0), 0);
  const saving = singleTotal - familyTotal;
  const receiptPose = chosen.length ? chosen[chosen.length - 1].pose : 1;

  const toggle = (id: string, pose: number) => {
    setHoverPose(pose);
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (error) return <div className={`${site.notice} ${site.noticeError}`}>{error}</div>;
  if (!data) return <div className={site.spinner} aria-label="جاري تحميل الأسعار" />;

  const bookHref = `/book?services=${picked.join(",")}&plan=${plan}&members=${members}`;

  return (
    <div className={styles.layout}>
      <div>
        <div className={styles.planToggle} role="radiogroup" aria-label="طريقة الدفع">
          <button
            role="radio" aria-checked={plan === "single"}
            className={plan === "single" ? styles.planActive : ""}
            onClick={() => setPlan("single")}
          >
            <b>زيارة واحدة</b>
            <small>ادفع على قد زيارتك بس</small>
          </button>
          <button
            role="radio" aria-checked={plan === "family"}
            className={plan === "family" ? styles.planActive : ""}
            onClick={() => setPlan("family")}
          >
            <b>خطة العائلة <Sparkles size={15} aria-hidden /></b>
            <small>{money(monthlyPer, currency)} شهريًا للفرد · الكشف مشمول</small>
          </button>
        </div>

        <div className={styles.rows} role="group" aria-label="الخدمات">
          {services.map((s) => {
            const active = picked.includes(s.id);
            const price = priceOf(s, plan);
            return (
              <button
                key={s.id}
                className={`${styles.row} ${active ? styles.rowActive : ""}`}
                aria-pressed={active}
                onClick={() => toggle(s.id, s.pose)}
                onMouseEnter={() => setHoverPose(s.pose)}
                onFocus={() => setHoverPose(s.pose)}
              >
                <span className={styles.check}>{active && <Check size={17} aria-hidden />}</span>
                <span className={styles.rowText}>
                  <b>{s.name}</b>
                  <small>{s.description} · {s.duration}</small>
                </span>
                <span className={styles.rowPrice}>
                  {plan === "family" && s.familyPrice === null ? (
                    <b className={styles.included}>مشمول</b>
                  ) : (
                    <>
                      {plan === "family" && s.familyPrice !== null && s.familyPrice < s.singlePrice && (
                        <span className={styles.was}>{money(s.singlePrice, currency)}</span>
                      )}
                      <b>{money(price, currency)}</b>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {plan === "family" && (
          <div className={styles.members}>
            <span className={styles.membersLabel}><Users size={19} aria-hidden /> أفراد العائلة في الخطة</span>
            <div className={styles.stepper}>
              <button onClick={() => setMembers((m) => Math.max(1, m - 1))} aria-label="قلل عدد الأفراد" disabled={members <= 1}>
                <Minus size={18} aria-hidden />
              </button>
              <b aria-live="polite">{members.toLocaleString("ar-EG")}</b>
              <button onClick={() => setMembers((m) => Math.min(6, m + 1))} aria-label="زود عدد الأفراد" disabled={members >= 6}>
                <Plus size={18} aria-hidden />
              </button>
            </div>
          </div>
        )}
        {!compact && (
          <p className={styles.note}>
            الأسعار دي نهائية للخدمة المذكورة، وأي علاج إضافي بيتلخص لك سعره مكتوب قبل ما يبدأ.
            خطة العائلة بتتجدد شهريًا وتقدر توقفها في أي وقت من العيادة.
          </p>
        )}
      </div>

      <aside className={styles.receipt} aria-label="ملخص حسابك">
        <div className={styles.receiptImgWrap}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={hoverPose || receiptPose}
            src={poseSrc(hoverPose || receiptPose, true)}
            alt="بيتسي بيحسب معاك تكلفة زيارتك"
            className={styles.receiptImg}
          />
        </div>
        <h3><ReceiptText size={20} aria-hidden /> حساب زيارتك</h3>
        {chosen.length === 0 ? (
          <p className={styles.emptyReceipt}>لسه ما اخترتش خدمة. علّم على اللي محتاجه وهنحسبه هنا على طول.</p>
        ) : (
          <>
            <ul className={styles.receiptRows}>
              {chosen.map((s) => (
                <li key={s.id}>
                  <span>{s.name}</span>
                  <b>{plan === "family" && s.familyPrice === null ? "مشمول" : money(priceOf(s, plan), currency)}</b>
                </li>
              ))}
            </ul>
            <div className={styles.receiptMath}>
              {chosen.map((s) => (plan === "family" && s.familyPrice === null ? "٠" : priceOf(s, plan).toLocaleString("ar-EG"))).join(" + ")}
              {" = "}
              <b>{money(total, currency)}</b>
            </div>
            <div className={styles.receiptTotal}>
              <span>تدفع في العيادة</span>
              <b>{money(total, currency)}</b>
            </div>
            {plan === "family" ? (
              <>
                <p className={styles.monthly}>
                  {members.toLocaleString("ar-EG")} × {money(monthlyPer, currency)} = {money(members * monthlyPer, currency)} شهريًا لخطة العائلة
                </p>
                {saving > 0 && <p className={styles.saving}>بتوفر {money(saving, currency)} في الزيارة دي مقارنة بالدفع بالزيارة 🎉</p>}
              </>
            ) : (
              familyTotal < singleTotal && (
                <p className={styles.saving}>
                  نفس الخدمات على خطة العائلة: {money(familyTotal, currency)} بس،
                  يعني توفير {money(singleTotal - familyTotal, currency)} في الزيارة دي.
                </p>
              )
            )}
          </>
        )}
        <Link
          href={picked.length ? bookHref : "/book"}
          className={site.btnPrimary}
          style={{ width: "100%", marginTop: 18 }}
          aria-disabled={!picked.length}
        >
          <CalendarCheck size={19} aria-hidden /> احجز بالخدمات دي
        </Link>
      </aside>
    </div>
  );
}
