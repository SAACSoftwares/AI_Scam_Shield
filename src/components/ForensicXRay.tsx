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
    const ring = isSelected ? "ring-2 ring-[#1c2536]/80 ring-offset-1" : "";
    if (severity === "high") {
      return `bg-rose-200/80 text-rose-950 border-b-2 border-rose-600 ${ring}`;
    }
    if (severity === "medium") {
      return `bg-amber-200/80 text-amber-950 border-b-2 border-amber-600 ${ring}`;
    }
    return `bg-blue-200/75 text-blue-950 border-b-2 border-blue-600 ${ring}`;
  };

  return (
    <div className="rounded-2xl border border-[#b6c0ce] bg-[#dce1e8] p-5 shadow-sm">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#cbd2dc] text-[#242e3e]">
            <FileSearch className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-[#161e2b]">
            {isExtractedFromImage
              ? "Screenshot Text & Flagged Evidence"
              : "Content Evidence Breakdown"}
          </h3>
        </div>
        <span className="rounded-full bg-[#cbd2dc] px-2.5 py-0.5 text-[11px] font-medium text-[#354052]">
          {redFlags.length} {redFlags.length === 1 ? "signal" : "signals"} found
        </span>
      </div>

      {/* Evidence Text Box */}
      <div className="mb-4 rounded-xl border border-[#b4becb] bg-[#cfd5de] p-4 font-mono text-[13px] leading-relaxed text-[#182130] whitespace-pre-wrap break-words">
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

      {/* Findings Grid */}
      {redFlags.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {redFlags.map((flag, idx) => {
            const active = selectedIndex === idx;
            const pillStyle =
              flag.severity === "high"
                ? "bg-rose-200/75 text-rose-900 border-rose-300"
                : flag.severity === "medium"
                ? "bg-amber-200/75 text-amber-950 border-amber-300"
                : "bg-blue-200/75 text-blue-900 border-blue-300";

            return (
              <button
                key={`${flag.phrase}-${idx}`}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-[#3b475c] bg-[#d0d6df] shadow-sm"
                    : "border-[#b8c2cf] bg-[#e2e6ec] hover:border-[#97a3b4]"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${pillStyle}`}
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {flag.category}
                  </span>
                  <span className="text-[11px] font-medium capitalize text-[#4a5668]">
                    {flag.severity}
                  </span>
                </div>
                <p className="mb-1 truncate font-mono text-xs font-medium text-[#161e2b]">
                  &ldquo;{flag.phrase}&rdquo;
                </p>
                <p className="text-xs leading-relaxed text-[#384456]">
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
