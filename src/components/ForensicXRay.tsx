"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, FileSearch } from "lucide-react";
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

  const highlightStyle = (
    severity: RedFlag["severity"],
    isSelected: boolean
  ) => {
    const ring = isSelected ? "ring-1 ring-slate-200" : "";
    if (severity === "high") {
      return `bg-rose-500/20 text-rose-200 border-b-2 border-rose-500 ${ring}`;
    }
    if (severity === "medium") {
      return `bg-amber-500/20 text-amber-200 border-b-2 border-amber-500 ${ring}`;
    }
    return `bg-emerald-500/20 text-emerald-200 border-b-2 border-emerald-500 ${ring}`;
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#121820] p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileSearch className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-slate-100">
            {isExtractedFromImage
              ? "Screenshot Text & Flagged Evidence"
              : "Forensic X-Ray"}
          </h3>
        </div>
        <span className="text-xs text-slate-400">
          {redFlags.length > 0
            ? `${redFlags.length} ${redFlags.length === 1 ? "signal" : "signals"} — click highlight to inspect`
            : "No suspicious phrases matched"}
        </span>
      </div>

      {/* Evidence Box */}
      <div className="mb-4 rounded-lg border border-slate-800 bg-[#0d1218] p-4 font-mono text-[13px] leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
        {segments.map((seg, i) =>
          seg.flag && seg.flagIndex !== undefined ? (
            <button
              key={i}
              type="button"
              onClick={() => setSelectedIndex(seg.flagIndex ?? null)}
              className={`mx-0.5 inline rounded-sm px-1 py-0.5 text-left transition ${highlightStyle(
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

      {/* Flag Cards */}
      {redFlags.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {redFlags.map((flag, idx) => {
            const active = selectedIndex === idx;
            const pillStyle =
              flag.severity === "high"
                ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                : flag.severity === "medium"
                ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";

            return (
              <button
                key={`${flag.phrase}-${idx}`}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`rounded-lg border p-3.5 text-left transition ${
                  active
                    ? "border-emerald-500/60 bg-[#161f29]"
                    : "border-slate-800 bg-[#0d1218] hover:border-slate-700"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${pillStyle}`}
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {flag.category}
                  </span>
                  <span className="text-[11px] capitalize text-slate-500">
                    {flag.severity}
                  </span>
                </div>
                <p className="mb-1 truncate font-mono text-xs text-slate-200">
                  &ldquo;{flag.phrase}&rdquo;
                </p>
                <p className="text-xs leading-relaxed text-slate-400">
                  {flag.reason}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
