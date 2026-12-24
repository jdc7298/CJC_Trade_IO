import type { Metadata, Viewport } from "next";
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
  description: "Simulated tester environment. Paper balances are labeled. This is not live trading and not real money.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <div className="border-b border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-2 text-center text-sm leading-5 text-[var(--gold)]">
          Tester environment. This is not live trading and not real money. Paper balances and sample
          prices are labeled. Live brokerage, deposits, and live orders are disabled.
        </div>
        {children}
      </body>
    </html>
  );
}
