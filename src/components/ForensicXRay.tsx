"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, SearchCheck } from "lucide-react";
import { RedFlag } from "@/lib/types";

interface ForensicXRayProps {
  text: string;
  redFlags: RedFlag[];
  isExtractedFromImage?: boolean;
}

interface TextSegment {
  text: string;
  flag?: RedFlag;
  flagIndex?: number;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default function ForensicXRay({
  text,
  redFlags,
  isExtractedFromImage,
}: ForensicXRayProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(
    redFlags.length > 0 ? 0 : null
  );

  const segments = useMemo<TextSegment[]>(() => {
    if (!text) return [];
    const validFlags = redFlags
      .map((flag, idx) => ({ flag, idx }))
      .filter(({ flag }) => flag.phrase && flag.phrase.trim().length > 1);

    if (validFlags.length === 0) {
      return [{ text }];
    }

    // Sort longest phrase first to match multi-word phrases cleanly
    const sorted = [...validFlags].sort(
      (a, b) => b.flag.phrase.length - a.flag.phrase.length
    );

    const pattern = new RegExp(
      `(${sorted.map((item) => escapeRegExp(item.flag.phrase.trim())).join("|")})`,
      "gi"
    );

    const rawParts = text.split(pattern);
    return rawParts
      .filter((part) => part.length > 0)
      .map((part) => {
        const lowerPart = part.toLowerCase();
        const match = sorted.find(
          (item) => item.flag.phrase.trim().toLowerCase() === lowerPart
        );
        if (match) {
          return { text: part, flag: match.flag, flagIndex: match.idx };
        }
        return { text: part };
      });
  }, [text, redFlags]);

  const severityBadge = (severity: RedFlag["severity"]) => {
    if (severity === "high") {
      return "bg-rose-500/20 text-rose-300 border-rose-500/40";
    }
    if (severity === "medium") {
      return "bg-amber-500/20 text-amber-300 border-amber-500/40";
    }
    return "bg-sky-500/20 text-sky-300 border-sky-500/40";
  };

  const highlightStyle = (
    severity: RedFlag["severity"],
    isSelected: boolean
  ) => {
    const ring = isSelected ? "ring-2 ring-white/80" : "";
    if (severity === "high") {
      return `bg-rose-500/25 text-rose-200 border-b-2 border-rose-400 ${ring}`;
    }
    if (severity === "medium") {
      return `bg-amber-500/25 text-amber-200 border-b-2 border-amber-400 ${ring}`;
    }
    return `bg-sky-500/25 text-sky-200 border-b-2 border-sky-400 ${ring}`;
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SearchCheck className="h-5 w-5 text-sky-400" />
          <h3 className="text-base font-semibold text-white">
            Forensic X-Ray {isExtractedFromImage ? "(Extracted from Screenshot)" : ""}
          </h3>
        </div>
        <span className="text-xs text-slate-400">
          {redFlags.length > 0
            ? "Click any highlighted phrase to inspect why it is risky"
            : "No suspicious phrases highlighted"}
        </span>
      </div>

      {/* Highlighted Message Box */}
      <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 font-mono text-sm leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
        {segments.map((seg, i) =>
          seg.flag && seg.flagIndex !== undefined ? (
            <button
              key={i}
              type="button"
              onClick={() => setSelectedIndex(seg.flagIndex ?? null)}
              className={`mx-0.5 inline rounded px-1 py-0.5 text-left transition ${highlightStyle(
                seg.flag.severity,
                selectedIndex === seg.flagIndex
              )}`}
              title={seg.flag.reason}
            >
              {seg.text}
            </button>
          ) : (
            <span key={i}>{seg.text}</span>
          )
        )}
      </div>

      {/* Red Flag Explanation Cards */}
      {redFlags.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Detected Signals ({redFlags.length})
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {redFlags.map((flag, idx) => {
              const active = selectedIndex === idx;
              return (
                <button
                  key={`${flag.phrase}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-sky-400/70 bg-slate-800/90 shadow-lg shadow-sky-500/10"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${severityBadge(
                        flag.severity
                      )}`}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {flag.category}
                    </span>
                    <span className="text-[11px] uppercase text-slate-400">
                      {flag.severity} risk
                    </span>
                  </div>
                  <p className="mb-1 truncate font-mono text-xs text-slate-100">
                    &ldquo;{flag.phrase}&rdquo;
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {flag.reason}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
