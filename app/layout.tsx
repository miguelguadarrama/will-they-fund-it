import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/copy";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin", "latin-ext"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: `${APP_NAME} A free first check for climate, food and water ideas`,
  description: APP_DESCRIPTION,
};

export const viewport: Viewport = { themeColor: "#fafaf6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
