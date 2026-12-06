import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Scam Shield — Detect, Explain & Prevent Digital Scams",
  description:
    "Analyze suspicious messages, phishing emails, fake URLs, and screenshots with forensic X-ray highlighting, psychological tactic breakdown, and actionable prevention steps.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-sky-500/30 selection:text-sky-200">
        {children}
      </body>
    </html>
  );
}
