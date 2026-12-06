"use client";

import React, { useEffect, useState } from "react";
import {
  Camera,
  Eye,
  Globe,
  HelpCircle,
  Loader2,
  Mail,
  MessageSquare,
  Shield,
  ShieldCheck,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react";
import ResultDashboard from "@/components/ResultDashboard";
import { SAMPLE_PRESETS, SamplePreset } from "@/lib/sampleScams";
import { AnalysisResult, ScanMode } from "@/lib/types";

const TABS: Array<{ id: ScanMode; label: string; icon: React.ReactNode }> = [
  {
    id: "message",
    label: "Message / SMS",
    icon: <MessageSquare className="h-4 w-4" />,
  },
  {
    id: "email",
    label: "Email Check",
    icon: <Mail className="h-4 w-4" />,
  },
  {
    id: "url",
    label: "Website / URL",
    icon: <Globe className="h-4 w-4" />,
  },
  {
    id: "screenshot",
    label: "Screenshot (AI)",
    icon: <Camera className="h-4 w-4" />,
  },
];

export default function HomePage() {
  const [mode, setMode] = useState<ScanMode>("message");
  const [content, setContent] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [url, setUrl] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data) => setAiConfigured(Boolean(data.aiConfigured)))
      .catch(() => setAiConfigured(false));
  }, []);

  const compressImageToJpeg = (
    file: File
  ): Promise<{ dataUrl: string; base64: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file."));
        img.onload = () => {
          const maxDim = 1400;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            const fallbackUrl = reader.result as string;
            resolve({
              dataUrl: fallbackUrl,
              base64: fallbackUrl.split(",")[1] || "",
              mimeType: file.type || "image/png",
            });
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedUrl = canvas.toDataURL("image/jpeg", 0.85);
          resolve({
            dataUrl: compressedUrl,
            base64: compressedUrl.split(",")[1] || "",
            mimeType: "image/jpeg",
          });
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("Please upload an image smaller than 10 MB.");
      return;
    }

    setError(null);
    try {
      const processed = await compressImageToJpeg(file);
      setImagePreview(processed.dataUrl);
      setImageBase64(processed.base64);
      setImageMimeType(processed.mimeType);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to process screenshot."
      );
    }
  };

  const applyPreset = async (preset: SamplePreset) => {
    setMode(preset.mode);
    setContent(preset.content || "");
    setSenderEmail(preset.senderEmail || "");
    setSubject(preset.subject || "");
    setUrl(preset.url || "");
    setError(null);
    await runAnalysis({
      mode: preset.mode,
      content: preset.content,
      senderEmail: preset.senderEmail,
      subject: preset.subject,
      url: preset.url,
    });
  };

  const runAnalysis = async (overridePayload?: {
    mode: ScanMode;
    content?: string;
    senderEmail?: string;
    subject?: string;
    url?: string;
  }) => {
    setLoading(true);
    setError(null);

    try {
      const payload = overridePayload ?? {
        mode,
        content,
        senderEmail,
        subject,
        url,
        imageBase64: mode === "screenshot" ? imageBase64 ?? undefined : undefined,
        imageMimeType:
          mode === "screenshot" ? imageMimeType ?? undefined : undefined,
      };

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const rawBody = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        throw new Error(
          res.ok
            ? "Invalid response from server."
            : `Server error (${res.status}). If scanning a large screenshot, try a smaller image.`
        );
      }

      if (!res.ok) {
        throw new Error(
          typeof data.error === "string" ? data.error : "Analysis failed."
        );
      }

      setResult(data as unknown as AnalysisResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysis();
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Navbar */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/40 bg-gradient-to-br from-sky-500/20 to-emerald-500/20 shadow-lg shadow-emerald-500/10">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              AI <span className="text-sky-400">Scam</span>{" "}
              <span className="text-emerald-400">Shield</span>
            </h1>
            <p className="text-xs text-slate-400">
              Detect • Explain • Prevent • Empower
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {aiConfigured !== null && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                aiConfigured
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-sky-500/30 bg-sky-500/10 text-sky-300"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiConfigured
                ? "Hybrid AI + Forensics Active"
                : "Forensic Rules Active"}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
          >
            <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
            How It Works
          </button>
        </div>
      </header>

      {/* Collapsible Beginner Architecture Guide */}
      {showGuide && (
        <div className="mb-8 rounded-2xl border border-sky-500/30 bg-slate-900/90 p-5 text-sm text-slate-300">
          <h2 className="mb-2 text-base font-semibold text-white">
            How AI Scam Shield Protects You (2-Layer Architecture)
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <p className="mb-1 text-xs font-bold uppercase text-sky-400">
                1. Deterministic Forensics
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                Runs instant cybersecurity checks on links (lookalike domains like{" "}
                <code className="text-rose-300">paypa1</code>, shorteners, raw IPs,
                risky TLDs) and known scam triggers.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <p className="mb-1 text-xs font-bold uppercase text-emerald-400">
                2. Gemini AI Reasoning
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                When <code className="text-emerald-300">GEMINI_API_KEY</code> is
                configured on the server, AI reads context, extracts text from
                screenshots, and explains psychological traps.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <p className="mb-1 text-xs font-bold uppercase text-amber-400">
                3. Actionable Prevention
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                Highlights exact red-flag phrases, shows what to do next, and
                builds a 1-click WhatsApp warning card for family members.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
          <Shield className="h-3.5 w-3.5" />
          Think Before You Click — Instant Digital Scam Forensics
        </div>
        <h2 className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Spot Phishing, Fake Offers & Fraudulent Links{" "}
          <span className="bg-gradient-to-r from-sky-400 to-emerald-400 bg-clip-text text-transparent">
            Before They Harm You
          </span>
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400 sm:text-base">
          Paste any suspicious SMS, WhatsApp forward, email, website URL, or
          upload a screenshot. We detect threats, highlight psychological traps,
          and guide your safest next step.
        </p>
      </section>

      {/* Main Scanner Card */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-5 shadow-2xl backdrop-blur sm:p-7">
        {/* Mode Tabs */}
        <div className="mb-5 flex flex-wrap gap-2 border-b border-slate-800 pb-4">
          {TABS.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-semibold shadow-lg shadow-sky-500/20"
                    : "border border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "message" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Paste suspicious SMS, WhatsApp message, job offer, or DM
              </label>
              <textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Example: URGENT! Your bank KYC expires in 2 hours. Click http://sbi-kyc-update.xyz to avoid account block..."
                className="w-full rounded-2xl border border-slate-800 bg-slate-950/90 p-4 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
          )}

          {mode === "email" && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Sender Email Address (optional)
                  </label>
                  <input
                    type="text"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="e.g. alert@paypa1-support.com"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Email Subject (optional)
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Final Warning: Account Suspended"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email Body
                </label>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste the full email text here..."
                  className="w-full rounded-2xl border border-slate-800 bg-slate-950/90 p-4 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === "url" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Paste suspicious Website Link / URL (never click it yourself!)
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="e.g. http://secure-login.amaz0n-prize-claim.xyz/gift"
                className="w-full rounded-2xl border border-slate-800 bg-slate-950/90 px-4 py-3.5 font-mono text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
          )}

          {mode === "screenshot" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Upload a screenshot of a suspicious chat, fake offer, or payment
                request (PNG/JPG, auto-compressed)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/70 p-6 text-center transition hover:border-sky-500/60">
                <Upload className="mb-2 h-7 w-7 text-sky-400" />
                <span className="text-sm font-medium text-slate-200">
                  Click to choose screenshot
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  AI Vision reads text, brand logos, and links inside the image
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              {imagePreview && (
                <div className="mt-3 flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="Uploaded scam screenshot preview"
                    className="h-20 w-20 rounded-lg object-cover border border-slate-700"
                  />
                  <div className="text-xs text-slate-300">
                    <p className="font-semibold text-emerald-400">
                      Screenshot ready to scan
                    </p>
                    <p className="mt-0.5 text-slate-400">
                      Click &ldquo;Analyze Threat&rdquo; below to extract text and
                      inspect for scams.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Action Row + Sample Presets */}
          <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Forensic Scan...
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />
                  Analyze Threat
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs text-slate-400">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                Try Demo:
              </span>
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>

      {/* Results Dashboard */}
      {result && <ResultDashboard result={result} />}

      {/* Educational Footer */}
      <section className="mt-12 rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6">
        <h3 className="mb-4 text-center text-sm font-semibold uppercase tracking-wider text-slate-400">
          4 Golden Rules to Think Before You Click
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Pause on Urgency",
              desc: "Scammers say '2 hours left' or 'account blocked today' so you panic instead of checking.",
            },
            {
              title: "Inspect the Domain",
              desc: "Look closely at spelling: paypa1.com or sbi-kyc.xyz are NOT official websites.",
            },
            {
              title: "Never Pay to Earn",
              desc: "Legitimate employers never ask for a 'registration fee' or 'refundable deposit' via UPI.",
            },
            {
              title: "Verify via Official App",
              desc: "Close the message and open your real banking or shopping app directly to check alerts.",
            },
          ].map((tip) => (
            <div
              key={tip.title}
              className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4"
            >
              <h4 className="mb-1 text-sm font-semibold text-emerald-300">
                {tip.title}
              </h4>
              <p className="text-xs leading-relaxed text-slate-400">
                {tip.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
