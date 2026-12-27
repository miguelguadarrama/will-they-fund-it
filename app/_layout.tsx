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

export const viewport: Viewport = { colorScheme: "light dark" };

// Apply a saved override before first paint. With no override CSS follows the OS.
const themeScript = `
  try {
    const theme = localStorage.getItem("theme");
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  } catch {}
`;

// Cloudflare Web Analytics. Set only in production, so other environments aren't counted.
// next.config.ts allows the script in the Content Security Policy when this is set.
const analyticsToken = process.env.CLOUDFLARE_ANALYTICS_TOKEN;

export default async function RootLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ lang?: string }>;
}) {
  const lang = await language(params);
  const { common } = await messages(lang);
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${geist.variable} antialiased`}
      suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Language value={{ lang, t: common }}>{children}</Language>
        {analyticsToken && (
          <script type="module" defer src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: analyticsToken })} />
        )}
      </body>
    </html>
  );
}
