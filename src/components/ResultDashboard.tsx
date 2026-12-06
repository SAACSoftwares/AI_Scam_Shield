"use client";

import React, { useState } from "react";
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  MessageSquareWarning,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AnalysisResult } from "@/lib/types";
import ForensicXRay from "./ForensicXRay";
import PsychologyMeter from "./PsychologyMeter";

interface ResultDashboardProps {
  result: AnalysisResult;
}

export default function ResultDashboard({ result }: ResultDashboardProps) {
  const [copiedReply, setCopiedReply] = useState(false);
  const [copiedFamily, setCopiedFamily] = useState(false);

  const handleCopy = async (text: string, type: "reply" | "family") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "reply") {
        setCopiedReply(true);
        setTimeout(() => setCopiedReply(false), 2000);
      } else {
        setCopiedFamily(true);
        setTimeout(() => setCopiedFamily(false), 2000);
      }
    } catch {
      // Clipboard API may fail on restricted contexts
    }
  };

  const verdictConfig =
    result.verdict === "HIGH RISK SCAM"
      ? {
          border: "border-rose-500/50",
          bg: "from-rose-500/15 via-slate-900/90 to-slate-900/90",
          badge: "bg-rose-500/20 text-rose-300 border-rose-500/40",
          scoreColor: "text-rose-400",
          barColor: "bg-gradient-to-r from-amber-500 to-rose-500",
          icon: <ShieldAlert className="h-8 w-8 text-rose-400" />,
        }
      : result.verdict === "SUSPICIOUS"
      ? {
          border: "border-amber-500/50",
          bg: "from-amber-500/15 via-slate-900/90 to-slate-900/90",
          badge: "bg-amber-500/20 text-amber-300 border-amber-500/40",
          scoreColor: "text-amber-400",
          barColor: "bg-gradient-to-r from-sky-400 to-amber-500",
          icon: <AlertOctagon className="h-8 w-8 text-amber-400" />,
        }
      : {
          border: "border-emerald-500/50",
          bg: "from-emerald-500/15 via-slate-900/90 to-slate-900/90",
          badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
          scoreColor: "text-emerald-400",
          barColor: "bg-gradient-to-r from-emerald-400 to-teal-400",
          icon: <ShieldCheck className="h-8 w-8 text-emerald-400" />,
        };

  return (
    <section className="mt-8 space-y-6">
      {/* Top Verdict Banner */}
      <div
        className={`rounded-2xl border bg-gradient-to-br p-6 shadow-xl ${verdictConfig.border} ${verdictConfig.bg}`}
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {verdictConfig.icon}
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${verdictConfig.badge}`}
              >
                {result.verdict}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300">
                {result.scamType}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] text-sky-300">
                <Sparkles className="h-3 w-3" />
                {result.engineUsed === "hybrid-ai"
                  ? "Hybrid Gemini AI + Forensics"
                  : "Forensic Rules Engine"}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-200 md:text-base">
              {result.summary}
            </p>
            {result.engineNote && (
              <p className="text-xs text-slate-400">{result.engineNote}</p>
            )}
          </div>

          {/* Risk Score Meter */}
          <div className="w-full shrink-0 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 md:w-56">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Risk Score
              </span>
              <span
                className={`font-mono text-3xl font-extrabold ${verdictConfig.scoreColor}`}
              >
                {result.riskScore}
                <span className="text-sm font-normal text-slate-500">/100</span>
              </span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-700 ${verdictConfig.barColor}`}
                style={{ width: `${Math.max(5, result.riskScore)}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] text-slate-500">
              <span>Safe</span>
              <span>Caution</span>
              <span>Scam</span>
            </div>
          </div>
        </div>
      </div>

      {/* Forensic X-Ray + Psychology Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ForensicXRay
            text={result.analyzedText || "No text content available."}
            redFlags={result.redFlags}
            isExtractedFromImage={Boolean(result.extractedText)}
          />
        </div>
        <div>
          <PsychologyMeter psychology={result.psychology} />
        </div>
      </div>

      {/* URL & Link Forensics (shown when links are present) */}
      {result.urlFindings.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center gap-2">
            <Link2 className="h-5 w-5 text-sky-400" />
            <div>
              <h3 className="text-base font-semibold text-white">
                Link & Website Forensic Check ({result.urlFindings.length})
              </h3>
              <p className="text-xs text-slate-400">
                Inspecting domain reputation, HTTPS, shorteners, and brand lookalikes
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {result.urlFindings.map((finding, i) => (
              <div
                key={`${finding.url}-${i}`}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Globe className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate font-mono text-xs text-slate-200">
                      {finding.url}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      finding.riskLevel === "dangerous"
                        ? "bg-rose-500/20 text-rose-300"
                        : finding.riskLevel === "suspicious"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {finding.riskLevel}
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {finding.checks.map((check) => (
                    <div
                      key={check.label}
                      className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5"
                    >
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-medium">
                        {check.passed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                        )}
                        <span
                          className={
                            check.passed ? "text-emerald-200" : "text-rose-200"
                          }
                        >
                          {check.label}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-400">
                        {check.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actionable Prevention + Warn Family Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Safe Next Steps */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-semibold text-white">
                What Should You Do Right Now?
              </h3>
              <p className="text-xs text-slate-400">
                Clear, practical steps to protect your accounts & money
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {result.actionSteps.map((step, idx) => (
              <div
                key={idx}
                className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300">
                  {idx + 1}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-100">
                    {step.title}
                  </h4>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    {step.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Official Reporting Quick Links */}
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Official Cybercrime Reporting Portals
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
              >
                India Cybercrime (1930)
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://sancharsaathi.gov.in/sfc/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
              >
                Chakshu Spam Report
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://reportfraud.ftc.gov/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Global / FTC Report
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Safe Reply + Warn Family Card */}
        <div className="flex flex-col gap-6">
          {result.safeReplySuggestion && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquareWarning className="h-5 w-5 text-amber-400" />
                  <h3 className="text-base font-semibold text-white">
                    Safe Verification Reply
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(result.safeReplySuggestion || "", "reply")
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-600"
                >
                  {copiedReply ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-300">
                &ldquo;{result.safeReplySuggestion}&rdquo;
              </p>
            </div>
          )}

          {/* Warn Family Card */}
          <div className="flex-1 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-slate-900/80 to-slate-900/80 p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-emerald-400" />
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Empower Others: Family Warning Card
                  </h3>
                  <p className="text-xs text-slate-400">
                    Copy & forward to WhatsApp groups to protect parents & friends
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(result.familyWarningText, "family")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                {copiedFamily ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Alert
                  </>
                )}
              </button>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">
              {result.familyWarningText}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
