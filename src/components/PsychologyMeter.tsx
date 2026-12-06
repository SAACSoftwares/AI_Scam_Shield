"use client";

import React from "react";
import { Activity } from "lucide-react";
import { PsychologyScores } from "@/lib/types";

interface PsychologyMeterProps {
  psychology: PsychologyScores;
}

const TACTICS: Array<{
  key: keyof PsychologyScores;
  label: string;
  description: string;
}> = [
  {
    key: "urgency",
    label: "Artificial Urgency",
    description: "Pushes fast action before you verify.",
  },
  {
    key: "fear",
    label: "Fear & Pressure",
    description: "Threatens suspension, penalty, or legal action.",
  },
  {
    key: "authority",
    label: "Authority Impersonation",
    description: "Mimics a bank, HR team, courier, or agency.",
  },
  {
    key: "greed",
    label: "Too-Good-To-Be-True",
    description: "Baits with easy payouts, jobs, or prizes.",
  },
];

export default function PsychologyMeter({ psychology }: PsychologyMeterProps) {
  return (
    <div className="h-full rounded-xl border border-slate-800 bg-[#121820] p-5">
      <div className="mb-4 flex items-center gap-2">
        <Activity className="h-4 w-4 text-emerald-400" />
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Social Engineering Signals
          </h3>
          <p className="text-[11px] text-slate-400">
            Manipulation tactics detected
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {TACTICS.map((tactic) => {
          const score = psychology[tactic.key];
          const barColor =
            score >= 60
              ? "bg-rose-500"
              : score >= 30
              ? "bg-amber-500"
              : "bg-emerald-500";

          return (
            <div key={tactic.key}>
              <div className="mb-1.5 flex items-baseline justify-between text-xs">
                <span className="font-medium text-slate-200">
                  {tactic.label}
                </span>
                <span className="font-mono font-semibold text-slate-300">
                  {score}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${Math.max(score > 0 ? 5 : 0, score)}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {tactic.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
