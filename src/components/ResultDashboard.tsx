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
          stripe: "border-t-4 border-t-rose-600",
          badge: "bg-rose-200/80 text-rose-900 border-rose-300",
          icon: <ShieldAlert className="h-5 w-5 text-rose-700" />,
        }
      : result.verdict === "SUSPICIOUS"
      ? {
          stripe: "border-t-4 border-t-amber-600",
          badge: "bg-amber-200/80 text-amber-950 border-amber-300",
          icon: <AlertOctagon className="h-5 w-5 text-amber-700" />,
        }
      : {
          stripe: "border-t-4 border-t-emerald-600",
          badge: "bg-emerald-200/80 text-emerald-900 border-emerald-300",
          icon: <ShieldCheck className="h-5 w-5 text-emerald-700" />,
        };

  return (
    <section className="mt-8 space-y-6">
      {/* Main Verdict & Risk Gauge Card */}
      <div
        className={`rounded-2xl border border-[#b6c0ce] bg-[#dce1e8] p-6 shadow-sm ${verdictStyle.stripe}`}
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {verdictStyle.icon}
              <span
                className={`rounded-md border px-2.5 py-0.5 text-xs font-bold tracking-wide ${verdictStyle.badge}`}
              >
                {result.verdict}
              </span>
              <span className="rounded-md bg-[#cbd2dc] px-2.5 py-0.5 text-xs font-medium text-[#1c2536]">
                {result.scamType}
              </span>
              <span className="text-xs text-[#4a5668]">
                {result.engineUsed === "hybrid-ai"
                  ? "Hybrid AI + Forensic Rules"
                  : "Forensic Rules"}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#252f3f] sm:text-[15px]">
              {result.summary}
            </p>
            {result.engineNote && (
              <p className="text-xs text-[#4a5668]">{result.engineNote}</p>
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
        <div className="rounded-2xl border border-[#b6c0ce] bg-[#dce1e8] p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#cbd2dc] text-[#242e3e]">
                <Link2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#161e2b]">
                  Link & Domain Forensics ({result.urlFindings.length})
                </h3>
                <p className="text-[11px] text-[#4a5668]">
                  Checks protocol, shorteners, domain extension, and brand
                  typosquatting
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {result.urlFindings.map((finding, i) => (
              <div
                key={`${finding.url}-${i}`}
                className="rounded-xl border border-[#b4becb] bg-[#cfd5de] p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Globe className="h-4 w-4 shrink-0 text-[#4a5668]" />
                    <span className="truncate font-mono text-xs font-medium text-[#161e2b]">
                      {finding.url}
                    </span>
                  </div>
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      finding.riskLevel === "dangerous"
                        ? "bg-rose-200/80 text-rose-900"
                        : finding.riskLevel === "suspicious"
                        ? "bg-amber-200/80 text-amber-950"
                        : "bg-emerald-200/80 text-emerald-900"
                    }`}
                  >
                    {finding.riskLevel}
                  </span>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {finding.checks.map((check) => (
                    <div
                      key={check.label}
                      className="rounded-lg border border-[#b8c2cf] bg-[#e2e6ec] p-3"
                    >
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#161e2b]">
                        {check.passed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-700" />
                        )}
                        <span>{check.label}</span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#3d495b]">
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
        <div className="rounded-2xl border border-[#b6c0ce] bg-[#dce1e8] p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-200/75 text-emerald-900">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#161e2b]">
                Recommended Next Steps
              </h3>
              <p className="text-[11px] text-[#4a5668]">
                Practical steps to verify and stay protected
              </p>
            </div>
          </div>

          <ol className="space-y-2.5">
            {result.actionSteps.map((step, idx) => (
              <li
                key={idx}
                className="flex gap-3 rounded-xl border border-[#b6c0ce] bg-[#d0d6df] p-3.5"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1e2736] text-xs font-semibold text-[#e6eaf0]">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#161e2b]">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#384456]">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-4 border-t border-[#bcc5d2] pt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#4a5668]">
              Official Reporting Portals
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#b4becb] bg-[#cfd5de] px-3 py-1.5 text-xs font-medium text-[#1c2536] transition hover:border-[#94a0b2] hover:bg-[#c5ccd7]"
              >
                India Cybercrime (1930)
                <ExternalLink className="h-3 w-3 text-[#4a5668]" />
              </a>
              <a
                href="https://sancharsaathi.gov.in/sfc/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#b4becb] bg-[#cfd5de] px-3 py-1.5 text-xs font-medium text-[#1c2536] transition hover:border-[#94a0b2] hover:bg-[#c5ccd7]"
              >
                Chakshu Spam Report
                <ExternalLink className="h-3 w-3 text-[#4a5668]" />
              </a>
              <a
                href="https://reportfraud.ftc.gov/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#b4becb] bg-[#cfd5de] px-3 py-1.5 text-xs font-medium text-[#1c2536] transition hover:border-[#94a0b2] hover:bg-[#c5ccd7]"
              >
                FTC ReportFraud
                <ExternalLink className="h-3 w-3 text-[#4a5668]" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {result.safeReplySuggestion && (
            <div className="rounded-2xl border border-[#b6c0ce] bg-[#dce1e8] p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-200/75 text-amber-900">
                    <MessageSquareWarning className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#161e2b]">
                    Safe Verification Reply
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(result.safeReplySuggestion || "", "reply")
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#b4becb] bg-[#cfd5de] px-2.5 py-1 text-xs font-medium text-[#1c2536] hover:bg-[#c5ccd7]"
                >
                  {copiedReply ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#4a5668]" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="rounded-xl border border-[#b6c0ce] bg-[#cfd5de] p-3.5 text-xs leading-relaxed text-[#252f3f]">
                &ldquo;{result.safeReplySuggestion}&rdquo;
              </p>
            </div>
          )}

          <div className="flex-1 rounded-2xl border border-[#b6c0ce] bg-[#dce1e8] p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-200/75 text-blue-900">
                  <Share2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#161e2b]">
                    Shareable Warning Note
                  </h3>
                  <p className="text-[11px] text-[#4a5668]">
                    Forward to family or group chats
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(result.familyWarningText, "family")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#274ea6] px-3 py-1.5 text-xs font-medium text-[#eef1f6] transition hover:bg-[#1f408c]"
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
            <div className="rounded-xl border border-[#b6c0ce] bg-[#cfd5de] p-3.5 text-xs leading-relaxed text-[#252f3f] whitespace-pre-wrap">
              {result.familyWarningText}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
