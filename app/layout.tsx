import type { Metadata, Viewport } from "next";
import { Libre_Franklin, Zilla_Slab } from "next/font/google";
import { TITLE } from "@/lib/dog";
import "./globals.css";

const franklin = Libre_Franklin({ variable: "--font-franklin", subsets: ["latin"] });
const zilla = Zilla_Slab({ variable: "--font-zilla", weight: "700", subsets: ["latin"] });

export const metadata: Metadata = {
  title: TITLE,
  description: "Five photos, youngest to oldest.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${franklin.variable} ${zilla.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
