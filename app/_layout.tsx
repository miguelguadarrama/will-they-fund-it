import type { Viewport } from "next";
import { Geist } from "next/font/google";
import { Language } from "@/components/language";
import { language, messages } from "@/lib/i18n/server";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin", "latin-ext"],
  adjustFontFallback: false,
});

export const viewport: Viewport = { themeColor: "#fafaf6" };

export default async function RootLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ lang?: string }>;
}) {
  const lang = await language(params);
  const { common } = await messages(lang);
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${geist.variable} antialiased`}>
      <body><Language value={{ lang, t: common }}>{children}</Language></body>
    </html>
  );
}
