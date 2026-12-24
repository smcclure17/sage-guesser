import type { Metadata, Viewport } from "next";
import { Libre_Franklin, Rokkitt } from "next/font/google";
import { DOG_NAME } from "@/lib/dog";
import "./globals.css";

const franklin = Libre_Franklin({ variable: "--font-franklin", subsets: ["latin"] });
const rokkitt = Rokkitt({ variable: "--font-rokkitt", subsets: ["latin"] });

export const metadata: Metadata = {
  title: `${DOG_NAME}, in Order`,
  description: "Five photos, oldest to newest.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${franklin.variable} ${rokkitt.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
