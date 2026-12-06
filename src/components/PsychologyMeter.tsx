"use client";

import React from "react";
import { BrainCircuit } from "lucide-react";
import { PsychologyScores } from "@/lib/types";

interface PsychologyMeterProps {
  psychology: PsychologyScores;
}

const TACTICS: Array<{
  key: keyof PsychologyScores;
  label: string;
  description: string;
  barClass: string;
}> = [
  {
    key: "urgency",
    label: "Artificial Urgency",
    description: "Rushes you with countdowns so you don't pause to think.",
    barClass: "bg-gradient-to-r from-amber-500 to-orange-500",
  },
  {
    key: "fear",
    label: "Fear & Threat",
    description: "Threatens account freeze, legal action, or money loss.",
    barClass: "bg-gradient-to-r from-rose-500 to-red-500",
  },
  {
    key: "authority",
    label: "Authority Impersonation",
    description: "Pretends to be a bank, HR team, courier, or government.",
    barClass: "bg-gradient-to-r from-sky-500 to-indigo-500",
  },
  {
    key: "greed",
    label: "Greed / Fake Reward",
    description: "Baits with easy jobs, daily payouts, prizes, or free gifts.",
    barClass: "bg-gradient-to-r from-emerald-400 to-teal-500",
  },
];

export default function PsychologyMeter({ psychology }: PsychologyMeterProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-4 flex items-center gap-2">
        <BrainCircuit className="h-5 w-5 text-emerald-400" />
        <div>
          <h3 className="text-base font-semibold text-white">
            Psychological Manipulation Breakdown
          </h3>
          <p className="text-xs text-slate-400">
            How this message tries to influence your decision-making
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {TACTICS.map((tactic) => {
          const score = psychology[tactic.key];
          return (
            <div key={tactic.key}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">
                  {tactic.label}
                </span>
                <span className="font-mono font-semibold text-slate-300">
                  {score}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${tactic.barClass}`}
                  style={{ width: `${Math.max(4, score)}%` }}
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
