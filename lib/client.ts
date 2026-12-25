"use client";

import { useEffect, useState } from "react";
import type { Doctor, Service, Settings } from "./domain";
export { poseSrc } from "./domain";

export interface Slot { time: string; free: number; freeDoctors: string[]; taken: boolean; past: boolean }
export interface DayAvailability {
  date: string; weekday: number; label: string; dayNum: number; monthLabel: string;
  slots: Slot[]; freeCount: number;
}
export interface PublicData {
  settings: Settings;
  services: Service[];
  doctors: Doctor[];
  availability: DayAvailability[];
}
export interface SessionUser { role: "admin" | "patient"; id: string; email: string; name: string }

let publicCache: PublicData | null = null;

export async function fetchPublic(force = false): Promise<PublicData> {
  if (publicCache && !force) return publicCache;
  const res = await fetch("/api/public", { cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || "تعذر تحميل بيانات العيادة");
  publicCache = data as PublicData;
  return publicCache;
}

export function usePublic() {
  const [data, setData] = useState<PublicData | null>(publicCache);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    fetchPublic()
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) setError((e as Error).message); });
    return () => { alive = false; };
  }, []);
  return { data, error };
}

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const refresh = async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
    } catch { setUser(null); }
    setReady(true);
  };
  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => { if (alive) setUser(data.user || null); })
      .catch(() => { if (alive) setUser(null); })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);
  return { user, ready, refresh, setUser };
}

export async function apiPost(path: string, payload: Record<string, unknown>) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || "حصلت مشكلة، حاول تاني");
  return data;
}

export function money(value: number, currency = "ج.م") {
  return `${value.toLocaleString("ar-EG")} ${currency}`;
}

export const STATUS_LABELS: Record<string, string> = {
  pending: "بانتظار التأكيد",
  confirmed: "مؤكد",
  completed: "تمت الزيارة",
  cancelled: "ملغي",
  no_show: "لم يحضر",
};

