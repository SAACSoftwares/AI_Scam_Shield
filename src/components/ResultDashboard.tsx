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
  XCircle,
} from "lucide-react";
import { AnalysisResult } from "@/lib/types";
import ForensicXRay from "./ForensicXRay";
import PsychologyMeter from "./PsychologyMeter";
import RiskGauge from "./RiskGauge";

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

  const verdictStyle =
    result.verdict === "HIGH RISK SCAM"
      ? {
          stripe: "border-l-4 border-l-rose-500",
          badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
          icon: <ShieldAlert className="h-5 w-5 text-rose-400" />,
        }
      : result.verdict === "SUSPICIOUS"
      ? {
          stripe: "border-l-4 border-l-amber-500",
          badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
          icon: <AlertOctagon className="h-5 w-5 text-amber-400" />,
        }
      : {
          stripe: "border-l-4 border-l-emerald-500",
          badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
          icon: <ShieldCheck className="h-5 w-5 text-emerald-400" />,
        };

  return (
    <section className="mt-8 space-y-6">
      {/* Verdict & Risk Gauge */}
      <div
        className={`rounded-xl border border-slate-800 bg-[#121820] p-6 ${verdictStyle.stripe}`}
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {verdictStyle.icon}
              <span
                className={`rounded border px-2.5 py-0.5 text-xs font-bold tracking-wide ${verdictStyle.badge}`}
              >
                {result.verdict}
              </span>
              <span className="rounded bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-200">
                {result.scamType}
              </span>
              <span className="text-xs text-slate-500">
                {result.engineUsed === "hybrid-ai"
                  ? "Hybrid AI + Forensic Rules"
                  : "Forensic Rules"}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-200 sm:text-[15px]">
              {result.summary}
            </p>
            {result.engineNote && (
              <p className="text-xs text-slate-500">{result.engineNote}</p>
            )}
          </div>

          <div className="shrink-0 md:w-64">
            <RiskGauge score={result.riskScore} verdict={result.verdict} />
          </div>
        </div>
      </div>

      {/* Evidence + Social Engineering Grid */}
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

      {/* Link Inspection */}
      {result.urlFindings.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-[#121820] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Link2 className="h-4 w-4 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Link & Domain Forensics ({result.urlFindings.length})
              </h3>
              <p className="text-[11px] text-slate-400">
                Checks protocol, shorteners, domain extension, and brand
                typosquatting
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {result.urlFindings.map((finding, i) => (
              <div
                key={`${finding.url}-${i}`}
                className="rounded-lg border border-slate-800 bg-[#0d1218] p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate font-mono text-xs text-slate-200">
                      {finding.url}
                    </span>
                  </div>
                  <span
                    className={`rounded px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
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

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {finding.checks.map((check) => (
                    <div
                      key={check.label}
                      className="rounded-lg border border-slate-800/80 bg-[#121820] p-3"
                    >
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                        {check.passed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                        )}
                        <span>{check.label}</span>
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

      {/* Action Steps + Shareable Warning */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#121820] p-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Recommended Next Steps
              </h3>
              <p className="text-[11px] text-slate-400">
                Practical steps to verify and stay protected
              </p>
            </div>
          </div>

          <ol className="space-y-2.5">
            {result.actionSteps.map((step, idx) => (
              <li
                key={idx}
                className="flex gap-3 rounded-lg border border-slate-800 bg-[#0d1218] p-3.5"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-semibold text-emerald-400">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-100">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-4 border-t border-slate-800 pt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Official Reporting Portals
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1218] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                India Cybercrime (1930)
                <ExternalLink className="h-3 w-3 text-slate-500" />
              </a>
              <a
                href="https://sancharsaathi.gov.in/sfc/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1218] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                Chakshu Spam Report
                <ExternalLink className="h-3 w-3 text-slate-500" />
              </a>
              <a
                href="https://reportfraud.ftc.gov/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1218] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                FTC ReportFraud
                <ExternalLink className="h-3 w-3 text-slate-500" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {result.safeReplySuggestion && (
            <div className="rounded-xl border border-slate-800 bg-[#121820] p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquareWarning className="h-4 w-4 text-amber-400" />
                  <h3 className="text-sm font-semibold text-slate-100">
                    Safe Verification Reply
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(result.safeReplySuggestion || "", "reply")
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0d1218] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-600"
                >
                  {copiedReply ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="rounded-lg border border-slate-800 bg-[#0d1218] p-3.5 text-xs leading-relaxed text-slate-300">
                &ldquo;{result.safeReplySuggestion}&rdquo;
              </p>
            </div>
          )}

          <div className="flex-1 rounded-xl border border-slate-800 bg-[#121820] p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Shareable Warning Note
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Forward to family or group chats
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(result.familyWarningText, "family")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                {copiedFamily ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy alert
                  </>
                )}
              </button>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0d1218] p-3.5 text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
              {result.familyWarningText}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
