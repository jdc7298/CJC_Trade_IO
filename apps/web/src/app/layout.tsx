import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CJC Trade IO",
  description: "Local Phase 1 foundation. Simulated data is labeled. Live trading is disabled.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <div className="border-b border-[var(--line)] bg-[#1a1408] px-4 py-2 text-center text-sm text-[var(--warn)]">
          Simulated environment. Balances and prices are labeled and are not brokerage or live market
          figures. Live brokerage and live trading are disabled.
        </div>
        {children}
      </body>
    </html>
  );
}
