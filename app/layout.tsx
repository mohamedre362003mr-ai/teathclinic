import type { Metadata } from "next";
import { Baloo_Bhaijaan_2, IBM_Plex_Sans_Arabic } from "next/font/google";
import SiteChrome from "@/components/SiteChrome";
import "./globals.css";

const heading = Baloo_Bhaijaan_2({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-heading",
  display: "swap",
});

const body = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "برايت بايت | عيادة أسنان للعيلة كلها",
  description:
    "عيادة برايت بايت لطب الأسنان: كشف وتنظيف، أسنان أطفال، فلورايد وسد شقوق، تبييض لطيف، وواقي ليلي. أسعار واضحة، حجز أونلاين، وخطة عائلة توفر عليك.",
  openGraph: {
    title: "برايت بايت | أهلًا بابتسامة أفتح",
    description: "عيادة أسنان هادية ومبهجة للعيلة كلها، بأسعار واضحة وحجز أونلاين.",
    images: ["https://media.buildmotions.com/templates/brightbite/v1/brightbite-pose-1.webp"],
    locale: "ar_EG",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${heading.variable} ${body.variable}`}>
      <body>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
