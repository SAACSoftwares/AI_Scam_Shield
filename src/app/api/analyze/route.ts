import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import {
  extractUrls,
  inspectUrl,
  runForensicAnalysis,
} from "@/lib/forensicEngine";
import {
  ActionStep,
  AnalysisResult,
  AnalyzeRequestPayload,
  RedFlag,
} from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PREFERRED_GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
];

let cachedWorkingModel: string | null = null;

interface AiJsonResponse {
  riskScore?: number;
  verdict?: "SAFE" | "SUSPICIOUS" | "HIGH RISK SCAM";
  scamType?: string;
  summary?: string;
  extractedText?: string;
  redFlags?: RedFlag[];
  psychology?: {
    urgency?: number;
    fear?: number;
    greed?: number;
    authority?: number;
  };
  actionSteps?: ActionStep[];
  safeReplySuggestion?: string;
  familyWarningText?: string;
}

function clampScore(value: unknown, fallback: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function normalizeVerdict(
  verdict: unknown,
  riskScore: number
): AnalysisResult["verdict"] {
  if (
    verdict === "SAFE" ||
    verdict === "SUSPICIOUS" ||
    verdict === "HIGH RISK SCAM"
  ) {
    return verdict;
  }
  return riskScore >= 60
    ? "HIGH RISK SCAM"
    : riskScore >= 30
    ? "SUSPICIOUS"
    : "SAFE";
}

function safeParseAiJson(rawText: string): AiJsonResponse {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned) as AiJsonResponse;
}

async function discoverAvailableModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    const candidates = (data.models ?? [])
      .filter(
        (m) =>
          m.name &&
          m.supportedGenerationMethods?.includes("generateContent") &&
          m.name.includes("gemini") &&
          !m.name.includes("embedding") &&
          !m.name.includes("tts") &&
          !m.name.includes("image") &&
          !m.name.includes("thinking") &&
          !m.name.includes("deep") &&
          !m.name.includes("live") &&
          !m.name.includes("audio") &&
          !m.name.includes("robotics") &&
          !m.name.includes("computer")
      )
      .map((m) => (m.name as string).replace(/^models\//, ""));

    // Prioritize hydrogen / flash models for speed and free-tier compatibility
    return candidates.sort((a, b) => {
      const score = (name: string) =>
        name.includes("hydrogen")
          ? 0
          : name.includes("flash")
          ? 1
          : name.includes("pro")
          ? 2
          : 3;
      return score(a) - score(b);
    });
  } catch {
    return [];
  }
}

function buildAnalystPrompt(
  payload: AnalyzeRequestPayload,
  baseline: AnalysisResult
): string {
  return `You are AI Scam Shield, a senior digital forensics and anti-scam educator helping everyday users stay safe.

Analyze the user's submitted content and return a strict JSON object explaining whether it is safe, suspicious, or a scam, why it appears risky in simple human language, and what exact actions the user should take.

Scan Mode: ${payload.mode}
${payload.senderEmail ? `Sender Email: ${payload.senderEmail}` : ""}
${payload.subject ? `Email Subject: ${payload.subject}` : ""}
${payload.url ? `Submitted URL: ${payload.url}` : ""}
${
  baseline.analyzedText
    ? `Submitted Text:\n"""\n${baseline.analyzedText}\n"""`
    : "No text provided; carefully read and analyze ALL text, numbers, links, and logos inside the attached screenshot image."
}

Deterministic Technical Pre-Scan Findings (already verified by code):
- Baseline Risk Score: ${baseline.riskScore}/100
- URL Findings: ${JSON.stringify(baseline.urlFindings)}
- Rule-Based Red Flags: ${JSON.stringify(baseline.redFlags)}

Return ONLY valid JSON matching this exact structure:
{
  "riskScore": number (0 to 100),
  "verdict": "SAFE" | "SUSPICIOUS" | "HIGH RISK SCAM",
  "scamType": "short clear label like Banking / KYC Phishing, Fake Job Scam, Legitimate Alert, etc.",
  "summary": "2-3 crystal-clear sentences for a beginner explaining why this is risky or safe.",
  "extractedText": "if an image/screenshot was provided, transcribe all visible text accurately; otherwise empty string",
  "redFlags": [
    {
      "phrase": "exact short substring copied verbatim from the text/extractedText so the UI can highlight it",
      "reason": "plain-English explanation of why this phrase is dangerous",
      "severity": "high" | "medium" | "low",
      "category": "Urgency" | "Authority Impersonation" | "Credential / Payment Trap" | "Fake Reward / Greed" | "Fear / Threat" | "Suspicious Link / Sender"
    }
  ],
  "psychology": {
    "urgency": number (0-100),
    "fear": number (0-100),
    "greed": number (0-100),
    "authority": number (0-100)
  },
  "actionSteps": [
    {
      "title": "short action title",
      "detail": "specific, practical step the user should take right now",
      "priority": "immediate" | "verify" | "report"
    }
  ],
  "safeReplySuggestion": "optional safe non-committal reply or verification script if applicable; omit if SAFE",
  "familyWarningText": "a short WhatsApp-ready warning message (2-3 lines) a user can forward to protect family members"
}

Rules:
- Never fabricate URL checks that contradict the Deterministic Technical Pre-Scan Findings.
- Every "phrase" in redFlags MUST appear verbatim inside the analyzed text (or extractedText) whenever possible so highlighting works.
- Keep explanations empathetic, beginner-friendly, and jargon-free.`;
}

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as AnalyzeRequestPayload;

    const hasText = Boolean(
      payload.content?.trim() ||
        payload.url?.trim() ||
        payload.subject?.trim() ||
        payload.senderEmail?.trim()
    );
    const hasImage = Boolean(payload.imageBase64 && payload.imageMimeType);

    if (!hasText && !hasImage) {
      return NextResponse.json(
        { error: "Please paste a message, email, URL, or upload a screenshot." },
        { status: 400 }
      );
    }

    // Layer 1: Always run deterministic forensic analysis first
    const baseline = runForensicAnalysis(payload);

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const hasValidKey = Boolean(
      apiKey && apiKey !== "your_gemini_api_key_here"
    );

    if (!hasValidKey) {
      if (hasImage && !hasText) {
        return NextResponse.json(
          {
            error:
              "Screenshot scanning requires GEMINI_API_KEY in .env.local (or Vercel Environment Variables). Paste the message text or URL in the other tabs to scan right now!",
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ...baseline,
        engineNote:
          "Analyzed using the built-in Forensic Rules Engine. Add a free GEMINI_API_KEY to unlock deep AI context & screenshot vision.",
      } satisfies AnalysisResult);
    }

    // Layer 2: Gemini AI analysis (preferred models + live ListModels fallback)
    const genAI = new GoogleGenerativeAI(apiKey as string);
    const prompt = buildAnalystPrompt(payload, baseline);

    const parts: Array<
      string | { inlineData: { data: string; mimeType: string } }
    > = [prompt];

    if (hasImage && payload.imageBase64 && payload.imageMimeType) {
      parts.push({
        inlineData: {
          data: payload.imageBase64,
          mimeType: payload.imageMimeType,
        },
      });
    }

    let aiParsed: AiJsonResponse | null = null;
    const attemptErrors: string[] = [];

    const tryModels = async (modelNames: string[]) => {
      for (const modelName of modelNames) {
        try {
          const model = genAI.getGenerativeModel({
            model: modelName,
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.2,
            },
          });
          const response = await model.generateContent(parts);
          const text = response.response.text();
          aiParsed = safeParseAiJson(text);
          cachedWorkingModel = modelName;
          return true;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Unknown AI error";
          attemptErrors.push(`${modelName}: ${msg}`);
          if (cachedWorkingModel === modelName) {
            cachedWorkingModel = null;
          }
        }
      }
      return false;
    };

    const candidateQueue: string[] = [];
    if (cachedWorkingModel) {
      candidateQueue.push(cachedWorkingModel);
    }
    const discovered = cachedWorkingModel
      ? []
      : await discoverAvailableModels(apiKey as string);
    for (const modelName of [...discovered, ...PREFERRED_GEMINI_MODELS]) {
      if (!candidateQueue.includes(modelName)) {
        candidateQueue.push(modelName);
      }
    }

    await tryModels(candidateQueue.slice(0, 3));

    if (!aiParsed) {
      // Never falsely report SAFE for an unread screenshot!
      if (hasImage && !hasText) {
        return NextResponse.json(
          {
            error: `AI Vision could not read this screenshot (${
              attemptErrors[0] ?? "model unavailable"
            }). Please verify your GEMINI_API_KEY or paste the text directly.`,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ...baseline,
        engineNote: `AI model temporarily unavailable (${
          attemptErrors[0] ?? "fallback"
        }). Returned deterministic Forensic Rules analysis instead.`,
      } satisfies AnalysisResult);
    }

    const parsed: AiJsonResponse = aiParsed;
    const combinedText = parsed.extractedText?.trim() || baseline.analyzedText;

    // If screenshot yielded new text, run URL inspector on any links found inside the screenshot
    let urlFindings = baseline.urlFindings;
    if (parsed.extractedText?.trim()) {
      const screenshotUrls = extractUrls(parsed.extractedText);
      if (screenshotUrls.length > 0) {
        urlFindings = screenshotUrls.map(inspectUrl);
      }
    }

    const aiRisk = clampScore(parsed.riskScore, baseline.riskScore);
    const mergedRiskScore = Math.max(
      aiRisk,
      urlFindings.some((u) => u.riskLevel === "dangerous") ? 75 : 0
    );

    const mergedRedFlags =
      Array.isArray(parsed.redFlags) && parsed.redFlags.length > 0
        ? parsed.redFlags
        : baseline.redFlags;

    const result: AnalysisResult = {
      riskScore: mergedRiskScore,
      verdict: normalizeVerdict(parsed.verdict, mergedRiskScore),
      scamType: parsed.scamType || baseline.scamType,
      summary: parsed.summary || baseline.summary,
      extractedText: parsed.extractedText?.trim() || undefined,
      analyzedText: combinedText,
      redFlags: mergedRedFlags,
      psychology: {
        urgency: clampScore(
          parsed.psychology?.urgency,
          baseline.psychology.urgency
        ),
        fear: clampScore(parsed.psychology?.fear, baseline.psychology.fear),
        greed: clampScore(parsed.psychology?.greed, baseline.psychology.greed),
        authority: clampScore(
          parsed.psychology?.authority,
          baseline.psychology.authority
        ),
      },
      urlFindings,
      actionSteps:
        Array.isArray(parsed.actionSteps) && parsed.actionSteps.length > 0
          ? parsed.actionSteps
          : baseline.actionSteps,
      safeReplySuggestion:
        parsed.safeReplySuggestion || baseline.safeReplySuggestion,
      familyWarningText:
        parsed.familyWarningText || baseline.familyWarningText,
      engineUsed: "hybrid-ai",
      engineNote: "Analyzed by Hybrid Engine (Forensic Rules + Google Gemini AI).",
    };

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to analyze content.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
