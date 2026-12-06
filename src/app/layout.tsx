import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scam Shield — Verify Messages, Links, Emails & Screenshots",
  description:
    "Check suspicious messages, phishing emails, lookalike links, and screenshots with clear explanations and practical next steps.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-zinc-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
