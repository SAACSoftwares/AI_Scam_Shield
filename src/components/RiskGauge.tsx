"use client";

import React from "react";
import { RiskVerdict } from "@/lib/types";

interface RiskGaugeProps {
  score: number;
  verdict: RiskVerdict;
}

export default function RiskGauge({ score, verdict }: RiskGaugeProps) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    verdict === "HIGH RISK SCAM"
      ? "#c81e42"
      : verdict === "SUSPICIOUS"
      ? "#b86b0e"
      : "#0f7a54";

  const textColor =
    verdict === "HIGH RISK SCAM"
      ? "text-rose-800"
      : verdict === "SUSPICIOUS"
      ? "text-amber-900"
      : "text-emerald-800";

  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#b4becb] bg-[#d0d6df] px-4 py-3">
      <div className="relative h-20 w-20 shrink-0">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 96 96">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="#b6c0cd"
            strokeWidth="8"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-mono text-xl font-bold leading-none ${textColor}`}>
            {clamped}
          </span>
          <span className="mt-0.5 text-[10px] font-medium text-[#4a5668]">
            / 100
          </span>
        </div>
      </div>

      <div className="text-xs">
        <p className="font-semibold text-[#161e2b]">Risk index</p>
        <p className="mt-0.5 leading-snug text-[#3d495b]">
          {clamped >= 60
            ? "Multiple high-confidence scam indicators"
            : clamped >= 30
            ? "Unverified signals — verify independently"
            : "No common threat signals found"}
        </p>
      </div>
    </div>
  );
}
