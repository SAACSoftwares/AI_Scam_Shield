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
    <div className="h-full rounded-2xl border border-[#b6c0ce] bg-[#dce1e8] p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#cbd2dc] text-[#242e3e]">
          <Activity className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#161e2b]">
            Social Engineering Signals
          </h3>
          <p className="text-[11px] text-[#4a5668]">
            Persuasion tactics detected
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {TACTICS.map((tactic) => {
          const score = psychology[tactic.key];
          const barColor =
            score >= 60
              ? "bg-rose-600"
              : score >= 30
              ? "bg-amber-600"
              : "bg-[#2c52a8]";

          return (
            <div key={tactic.key}>
              <div className="mb-1.5 flex items-baseline justify-between text-xs">
                <span className="font-medium text-[#1c2536]">
                  {tactic.label}
                </span>
                <span className="font-mono font-semibold text-[#2d3849]">
                  {score}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#c2c9d4]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${Math.max(score > 0 ? 5 : 0, score)}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-[#455164]">
                {tactic.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
