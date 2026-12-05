import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";

import "./globals.css";

import Header from "@/components/Header";
import Footer from "@/components/Footer";

/* =========================
   FONT
========================= */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

/* =========================
   SEO
========================= */

export const metadata: Metadata = {
  metadataBase: new URL("https://www.jetlyxo.com"),

  title: "JetlyXO – Plan Your Perfect Journey",

  description:
    "Book flights, buses, trains and hotels with JetlyXO. Your AI-powered travel partner.",

  keywords: [
    "JetlyXO",
    "travel booking",
    "flights",
    "buses",
    "trains",
    "hotels",
  ],

  icons: {
    icon: [
      { url: "/favicon.jpeg", type: "image/jpeg" },
    ],
    shortcut: "/favicon.jpeg",
    apple: "/favicon.jpeg",
  },

  openGraph: {
    title: "JetlyXO – Plan Your Perfect Journey",
    description:
      "Book flights, buses, trains and hotels with JetlyXO.",
    url: "https://www.jetlyxo.com",
    siteName: "JetlyXO",
    type: "website",
  },
};


/* =========================
   ROOT LAYOUT
========================= */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body
  className={`${inter.className} min-h-screen bg-slate-950 text-white`}
>
  {/* Razorpay */}
  <Script
    src="https://checkout.razorpay.com/v1/checkout.js"
    strategy="lazyOnload"
  />

  {/* Toast Notifications */}
  <Toaster
    position="top-right"
    richColors
    closeButton
    duration={3000}
  />

  {/* Header */}
  <Header />

  {/* Main Content */}
  <main className="min-h-screen">{children}</main>

  {/* Footer */}
  <Footer />
</body>
    </html>
  );
}
