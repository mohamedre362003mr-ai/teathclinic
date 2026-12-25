import type { MetadataRoute } from "next";
import { ARTICLES } from "@/lib/content";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://brightbite.clinic";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "", "/services", "/doctors", "/prices", "/book", "/about", "/results",
    "/articles", "/faq", "/contact", "/privacy", "/terms",
    ...["checkup", "hygienist", "fluoride", "sealants", "whitening", "nightguard"].map((id) => `/services/${id}`),
    ...["dr-sara", "dr-omar", "dr-nour", "dr-mariam"].map((id) => `/doctors/${id}`),
    ...ARTICLES.map((a) => `/articles/${a.slug}`),
  ];
  return paths.map((path) => ({
    url: `${BASE}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/book" ? 0.9 : 0.7,
  }));
}
