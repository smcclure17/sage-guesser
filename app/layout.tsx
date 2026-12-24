import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { DOG_NAME } from "@/lib/dog";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${DOG_NAME}, in Order`,
  description: `Five photos of ${DOG_NAME}. Put them in order, oldest to newest.`,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#1d3a35" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
