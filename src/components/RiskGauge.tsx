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
      ? "#f43f5e"
      : verdict === "SUSPICIOUS"
      ? "#f59e0b"
      : "#10b981";

  const textColor =
    verdict === "HIGH RISK SCAM"
      ? "text-rose-400"
      : verdict === "SUSPICIOUS"
      ? "text-amber-400"
      : "text-emerald-400";

  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-[#0d1218] px-4 py-3">
      <div className="relative h-20 w-20 shrink-0">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 96 96">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="#1e293b"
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
          <span className="mt-0.5 text-[10px] font-medium text-slate-500">
            / 100
          </span>
        </div>
      </div>

      <div className="text-xs">
        <p className="font-semibold text-slate-200">Risk index</p>
        <p className="mt-0.5 leading-snug text-slate-400">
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
