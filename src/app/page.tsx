"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Loader2,
  Mail,
  MessageSquare,
  Search,
  ShieldCheck,
  Upload,
} from "lucide-react";
import ResultDashboard from "@/components/ResultDashboard";
import { extractUrls } from "@/lib/forensicEngine";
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
    label: "Email",
    icon: <Mail className="h-4 w-4" />,
  },
  {
    id: "url",
    label: "Link / URL",
    icon: <Globe className="h-4 w-4" />,
  },
  {
    id: "screenshot",
    label: "Screenshot",
    icon: <Camera className="h-4 w-4" />,
  },
];

interface HistoryItem {
  id: string;
  label: string;
  result: AnalysisResult;
  scannedAt: string;
}

const HISTORY_STORAGE_KEY = "scam_shield_recent_checks_v1";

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
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data) => setAiConfigured(Boolean(data.aiConfigured)))
      .catch(() => setAiConfigured(false));

    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        setHistory(JSON.parse(saved) as HistoryItem[]);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const detectedLinkCount = useMemo(() => {
    const textToInspect = mode === "url" ? url : content;
    if (!textToInspect.trim()) return 0;
    return extractUrls(textToInspect).length;
  }, [mode, content, url]);

  const saveToHistory = (scanResult: AnalysisResult) => {
    const labelSource =
      scanResult.scamType || scanResult.analyzedText.slice(0, 42);
    const entry: HistoryItem = {
      id: `${Date.now()}`,
      label: labelSource,
      result: scanResult,
      scannedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setHistory((prev) => {
      const updated = [entry, ...prev].slice(0, 4);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  };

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

      const parsed = data as unknown as AnalysisResult;
      setResult(parsed);
      saveToHistory(parsed);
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
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-100">
              AI Scam <span className="text-emerald-400">Shield</span>
            </h1>
            <p className="text-xs text-slate-400">
              Phishing, link, and social-engineering analyzer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {aiConfigured !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#121820] px-3 py-1 text-xs font-medium text-slate-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  aiConfigured ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {aiConfigured ? "Gemini AI + Rules" : "Rules Engine"}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#121820] px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
            How it works
          </button>
        </div>
      </header>

      {/* Collapsible Architecture Info */}
      {showGuide && (
        <div className="mb-7 grid gap-4 rounded-xl border border-slate-800 bg-[#121820] p-5 text-xs text-slate-300 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-[#0d1218] p-3.5">
            <p className="mb-1 font-semibold text-emerald-400">
              1. Deterministic URL & Rule Checks
            </p>
            <p className="leading-relaxed text-slate-400">
              Scans links for brand typosquatting, raw IPs, shorteners, and
              suspicious extensions before AI runs.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0d1218] p-3.5">
            <p className="mb-1 font-semibold text-emerald-400">
              2. Gemini Contextual Vision
            </p>
            <p className="leading-relaxed text-slate-400">
              Reads tone, extracts text from uploaded screenshots, and spots
              manipulation tactics in plain language.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0d1218] p-3.5">
            <p className="mb-1 font-semibold text-emerald-400">
              3. Evidence & Actionable Guidance
            </p>
            <p className="leading-relaxed text-slate-400">
              Highlights risky phrases inline and gives step-by-step advice plus
              a shareable warning note.
            </p>
          </div>
        </div>
      )}

      {/* Hero Heading */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
            Think before you click.
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Verify suspicious messages, emails, links, or screenshots with
            clear evidence.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Phrase evidence
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Link forensics
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Screenshot OCR
          </span>
        </div>
      </div>

      {/* Main Scanner Card */}
      <section className="rounded-xl border border-slate-800 bg-[#121820] p-5 sm:p-6">
        {/* Tabs with Icons */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#0d1218] p-1">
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
                  className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-[#1a2330] text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span
                    className={active ? "text-emerald-400" : "text-slate-500"}
                  >
                    {tab.icon}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </div>

          {detectedLinkCount > 0 && mode !== "screenshot" && (
            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
              {detectedLinkCount} {detectedLinkCount === 1 ? "link" : "links"}{" "}
              detected for inspection
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "message" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Paste suspicious SMS, WhatsApp forward, or DM
              </label>
              <textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Example: URGENT ALERT: Your bank KYC expires within 2 hours. Verify here: http://sbi-kyc-update.xyz"
                className="w-full rounded-lg border border-slate-800 bg-[#0d1218] p-3.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          {mode === "email" && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Sender email (optional)
                  </label>
                  <input
                    type="text"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="security@paypa1-support.com"
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1218] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Subject (optional)
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Final notice: Account suspended"
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1218] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email body
                </label>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste the full email text here..."
                  className="w-full rounded-lg border border-slate-800 bg-[#0d1218] p-3.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === "url" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Website URL (paste without opening it)
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="http://secure-login.amaz0n-prize-claim.xyz/gift"
                className="w-full rounded-lg border border-slate-800 bg-[#0d1218] px-4 py-3 font-mono text-sm text-slate-100 placeholder-slate-500 transition focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          {mode === "screenshot" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Upload a screenshot (PNG or JPG, auto-compressed)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-[#0d1218] p-7 text-center transition hover:border-emerald-500/60">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-emerald-400">
                  <Upload className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold text-slate-200">
                  Click to upload screenshot
                </span>
                <span className="mt-1 text-[11px] text-slate-400">
                  Extracts text, links, and logos from WhatsApp, SMS, or payment
                  screenshots
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              {imagePreview && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-slate-800 bg-[#0d1218] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="Uploaded screenshot preview"
                    className="h-14 w-14 rounded border border-slate-700 object-cover"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-emerald-400">
                      Screenshot ready to inspect
                    </p>
                    <p className="text-slate-400">
                      Click &ldquo;Analyze content&rdquo; to run OCR &amp; scam
                      detection.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Action Row + Sample Presets */}
          <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Analyze content
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-slate-500">
                Try example:
              </span>
              {SAMPLE_PRESETS.map((preset) => {
                const isSafe = preset.id === "safe-msg";
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#0d1218] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSafe ? "bg-emerald-400" : "bg-rose-400"
                      }`}
                    />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </section>

      {/* Recent Checks Strip */}
      {history.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Recent:
          </span>
          {history.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setResult(item.result)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-800 bg-[#121820] px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  item.result.verdict === "HIGH RISK SCAM"
                    ? "bg-rose-400"
                    : item.result.verdict === "SUSPICIOUS"
                    ? "bg-amber-400"
                    : "bg-emerald-400"
                }`}
              />
              <span className="max-w-[160px] truncate font-medium">
                {item.label}
              </span>
              <span className="font-mono text-slate-500">
                {item.result.riskScore}
              </span>
            </button>
          ))}
        </div>
      )}

      {result && <ResultDashboard result={result} />}

      <footer className="mt-12 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
        Always verify unexpected financial or account alerts directly inside
        official apps. Never share OTPs, PINs, or CVVs.
      </footer>
    </main>
  );
}
