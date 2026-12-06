import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Scam Shield — Detect, Explain & Prevent Digital Scams",
  description:
    "Analyze suspicious messages, phishing emails, fake URLs, and screenshots with phrase-level evidence and actionable prevention steps.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
