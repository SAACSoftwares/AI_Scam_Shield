export type ScanMode = "message" | "email" | "url" | "screenshot";

export type RiskVerdict = "SAFE" | "SUSPICIOUS" | "HIGH RISK SCAM";

export interface RedFlag {
  phrase: string;
  reason: string;
  severity: "high" | "medium" | "low";
  category:
    | "Urgency"
    | "Authority Impersonation"
    | "Credential / Payment Trap"
    | "Fake Reward / Greed"
    | "Fear / Threat"
    | "Suspicious Link / Sender";
}

export interface PsychologyScores {
  urgency: number;
  fear: number;
  greed: number;
  authority: number;
}

export interface UrlCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface UrlFinding {
  url: string;
  hostname: string;
  riskLevel: "safe" | "suspicious" | "dangerous";
  checks: UrlCheckItem[];
}

export interface ActionStep {
  title: string;
  detail: string;
  priority: "immediate" | "verify" | "report";
}

export interface AnalysisResult {
  riskScore: number;
  verdict: RiskVerdict;
  scamType: string;
  summary: string;
  extractedText?: string;
  analyzedText: string;
  redFlags: RedFlag[];
  psychology: PsychologyScores;
  urlFindings: UrlFinding[];
  actionSteps: ActionStep[];
  safeReplySuggestion?: string;
  familyWarningText: string;
  engineUsed: "hybrid-ai" | "forensic-rules";
  engineNote?: string;
}

export interface AnalyzeRequestPayload {
  mode: ScanMode;
  content?: string;
  senderEmail?: string;
  subject?: string;
  url?: string;
  imageBase64?: string;
  imageMimeType?: string;
}
