import {
  ActionStep,
  AnalysisResult,
  AnalyzeRequestPayload,
  PsychologyScores,
  RedFlag,
  UrlCheckItem,
  UrlFinding,
} from "./types";

interface BrandRule {
  brand: string;
  officialDomains: string[];
  lookalikes: string[];
}

const MONITORED_BRANDS: BrandRule[] = [
  {
    brand: "PayPal",
    officialDomains: ["paypal.com", "paypal.me"],
    lookalikes: ["paypa1", "paypai", "payp4l", "paypol"],
  },
  {
    brand: "Amazon",
    officialDomains: ["amazon.com", "amazon.in", "amzn.to", "amzn.in"],
    lookalikes: ["amaz0n", "arnazon", "amazom", "amzon"],
  },
  {
    brand: "SBI",
    officialDomains: ["sbi.co.in", "onlinesbi.sbi", "sbi.co"],
    lookalikes: ["sb1", "sbi-kyc", "sbi-yono", "onlinesbi-"],
  },
  {
    brand: "HDFC Bank",
    officialDomains: ["hdfcbank.com", "hdfc.com"],
    lookalikes: ["hdfc-kyc", "hdfcbank-"],
  },
  {
    brand: "ICICI Bank",
    officialDomains: ["icicibank.com"],
    lookalikes: ["icici-verify", "icicibank-"],
  },
  {
    brand: "Google",
    officialDomains: ["google.com", "google.co.in", "goo.gl"],
    lookalikes: ["g00gle", "goog1e", "goggle"],
  },
  {
    brand: "Microsoft",
    officialDomains: ["microsoft.com", "live.com", "outlook.com"],
    lookalikes: ["micros0ft", "rnicrosoft", "mircosoft"],
  },
  {
    brand: "FedEx / DHL / India Post",
    officialDomains: ["fedex.com", "dhl.com", "indiapost.gov.in"],
    lookalikes: ["fedx", "fedex-", "dhl-", "indiapost-"],
  },
  {
    brand: "Paytm / PhonePe / Flipkart",
    officialDomains: ["paytm.com", "phonepe.com", "flipkart.com"],
    lookalikes: ["paytm-", "phonepe-", "f1ipkart", "flipk4rt"],
  },
];

const SHORTENER_DOMAINS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "rb.gy",
  "cutt.ly",
  "is.gd",
  "shorturl.at",
  "ow.ly",
  "tiny.cc",
]);

const RISKY_TLDS = [
  ".xyz",
  ".top",
  ".tk",
  ".ml",
  ".ga",
  ".cf",
  ".gq",
  ".click",
  ".work",
  ".zip",
  ".loan",
  ".buzz",
  ".cfd",
  ".sbs",
  ".icu",
];

const FREE_WEBMAIL_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "proton.me",
  "protonmail.com",
  "rediffmail.com",
]);

interface PhraseRule {
  pattern: RegExp;
  reason: string;
  severity: "high" | "medium" | "low";
  category: RedFlag["category"];
  psychTarget: keyof PsychologyScores;
  weight: number;
}

const PHRASE_RULES: PhraseRule[] = [
  {
    pattern:
      /\b(within\s+\d+\s+(hours?|hrs?|minutes?|mins?)|act\s+now|immediately|expires?\s+today|last\s+warning|final\s+notice|urgent\s+alert|urgent\s+action)\b/gi,
    reason:
      "Creates artificial time pressure so you panic and click before double-checking.",
    severity: "high",
    category: "Urgency",
    psychTarget: "urgency",
    weight: 18,
  },
  {
    pattern:
      /\b(account\s+will\s+be\s+suspended|temporarily\s+frozen|blocked\s+today|permanent\s+suspension|legal\s+action|arrest\s+warrant|parcel\s+seized|avoid\s+penalty|unauthorized\s+login)\b/gi,
    reason:
      "Uses fear of financial loss, account lock, or legal trouble to force compliance.",
    severity: "high",
    category: "Fear / Threat",
    psychTarget: "fear",
    weight: 20,
  },
  {
    pattern:
      /\b(verify-?otp|share\s+otp|enter\s+otp|card\s+cvv|cvv|upi\s+pin|bank\s+details|refundable\s+registration\s+fee|registration\s+fee|processing\s+fee|update\s+pan|kyc\s+update|incomplete\s+pan\/kyc|click\s+here\s+immediately)\b/gi,
    reason:
      "Asks for sensitive credentials (OTP, CVV, PIN) or upfront fees—real institutions never ask for these via links.",
    severity: "high",
    category: "Credential / Payment Trap",
    psychTarget: "fear",
    weight: 24,
  },
  {
    pattern:
      /\b(congratulations|you\s+have\s+won|you\s+are\s+selected|earn\s+(?:rs\.?|₹|\$)\s*[\d,]+|daily\s+payout|work\s+from\s+home|part-time\s+job|guaranteed\s+return|free\s+gift|claim\s+now|prize\s+claim)\b/gi,
    reason:
      "Promises unrealistic easy money, prizes, or unsolicited jobs—a classic bait tactic.",
    severity: "high",
    category: "Fake Reward / Greed",
    psychTarget: "greed",
    weight: 20,
  },
  {
    pattern:
      /\b(sbi\s+yono|rbi|income\s+tax|customs|cyber\s+cell|hr\s+department|customer\s+support|verification\s+team|amazon\s+hr|paypal|fedex|dhl)\b/gi,
    reason:
      "Impersonates a trusted bank, brand, or authority figure to gain instant credibility.",
    severity: "medium",
    category: "Authority Impersonation",
    psychTarget: "authority",
    weight: 12,
  },
];

export function extractUrls(text: string): string[] {
  const normalized = text.replace(/hxxps?:\/\//gi, (m) =>
    m.toLowerCase().startsWith("hxxps") ? "https://" : "http://"
  );
  const urlRegex =
    /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+(?::\d+)?(?:\/[^\s<>"')]*[^\s<>"'.,;!?)]?)?/gi;
  const matches = normalized.match(urlRegex) ?? [];

  const unique = new Set<string>();
  for (const raw of matches) {
    // Skip obvious email addresses like user@domain.com unless preceded by scheme
    if (raw.includes("@") && !raw.startsWith("http")) continue;
    // Skip decimal numbers like 450.00
    if (/^\d+\.\d+$/.test(raw)) continue;
    unique.add(raw);
  }
  return Array.from(unique);
}

function isOfficialDomain(hostname: string, officialDomains: string[]): boolean {
  const lower = hostname.toLowerCase();
  return officialDomains.some(
    (domain) => lower === domain || lower.endsWith(`.${domain}`)
  );
}

export function inspectUrl(rawUrl: string): UrlFinding {
  const hasScheme = /^https?:\/\//i.test(rawUrl);
  const candidate = hasScheme ? rawUrl : `http://${rawUrl}`;
  const checks: UrlCheckItem[] = [];

  let hostname = rawUrl;
  let fullUrl = candidate;

  try {
    const parsed = new URL(candidate);
    hostname = parsed.hostname.toLowerCase();
    fullUrl = parsed.toString();

    // 1. HTTPS encryption check
    const isHttps = rawUrl.toLowerCase().startsWith("https://");
    checks.push({
      label: "HTTPS Encryption",
      passed: isHttps,
      detail: isHttps
        ? "Uses HTTPS encryption (note: scammers can still buy HTTPS certificates)."
        : "Uses plain HTTP or omits HTTPS—traffic is unencrypted and common on throwaway scam pages.",
    });

    // 2. IP address check
    const isIpHost = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
    checks.push({
      label: "Domain vs Raw IP",
      passed: !isIpHost,
      detail: isIpHost
        ? "Uses a raw IP address instead of a real company domain name."
        : "Uses a named domain rather than a raw numeric IP address.",
    });

    // 3. URL Shortener check
    const isShortener = SHORTENER_DOMAINS.has(hostname);
    checks.push({
      label: "Hidden Destination (Shortener)",
      passed: !isShortener,
      detail: isShortener
        ? `Uses URL shortener (${hostname}), which hides the true destination website.`
        : "Not a common link shortener.",
    });

    // 4. Risky TLD check
    const riskyTld = RISKY_TLDS.find((tld) => hostname.endsWith(tld));
    checks.push({
      label: "Domain Extension Reputation",
      passed: !riskyTld,
      detail: riskyTld
        ? `Uses high-abuse extension "${riskyTld}", frequently exploited for cheap disposable phishing sites.`
        : "Uses a standard top-level domain extension.",
    });

    // 5. @ trick or excessive subdomains/hyphens
    const hasAtTrick = rawUrl.includes("@");
    const subdomainParts = hostname.split(".");
    const hyphenCount = (hostname.match(/-/g) || []).length;
    const obfuscated = hasAtTrick || subdomainParts.length >= 4 || hyphenCount >= 3;
    checks.push({
      label: "URL Structure & Subdomain Trickery",
      passed: !obfuscated,
      detail: obfuscated
        ? "Contains excessive hyphens, deep subdomains, or '@' redirect syntax used to disguise the real domain."
        : "Clean domain structure without excessive subdomains or hyphens.",
    });

    // 6. Brand impersonation / typosquatting check
    let impersonatedBrand: string | null = null;
    for (const rule of MONITORED_BRANDS) {
      if (isOfficialDomain(hostname, rule.officialDomains)) {
        impersonatedBrand = null;
        break;
      }
      const brandToken = rule.brand.toLowerCase().split(" ")[0];
      const matchesKeyword =
        hostname.includes(brandToken) ||
        rule.lookalikes.some((fake) => hostname.includes(fake));
      if (matchesKeyword) {
        impersonatedBrand = rule.brand;
        break;
      }
    }

    checks.push({
      label: "Brand Lookalike / Typosquatting",
      passed: !impersonatedBrand,
      detail: impersonatedBrand
        ? `Domain "${hostname}" mimics "${impersonatedBrand}" without belonging to its official domain.`
        : "No obvious major brand lookalike detected in hostname.",
    });
  } catch {
    checks.push({
      label: "Valid URL Format",
      passed: false,
      detail: "Malformed or obfuscated URL structure.",
    });
  }

  const failedCount = checks.filter((c) => !c.passed).length;
  const hasBrandImpersonation = checks.some(
    (c) => c.label === "Brand Lookalike / Typosquatting" && !c.passed
  );
  const riskLevel: UrlFinding["riskLevel"] =
    hasBrandImpersonation || failedCount >= 3
      ? "dangerous"
      : failedCount >= 1
      ? "suspicious"
      : "safe";

  return {
    url: hasScheme ? rawUrl : fullUrl,
    hostname,
    riskLevel,
    checks,
  };
}

function buildActionSteps(
  verdict: AnalysisResult["verdict"],
  hasUrl: boolean,
  hasCredentialTrap: boolean
): ActionStep[] {
  if (verdict === "SAFE") {
    return [
      {
        title: "Still Verify Independently for Money Requests",
        detail:
          "No obvious scam signals were found, but always double-check sensitive financial requests directly inside official apps.",
        priority: "verify",
      },
      {
        title: "Keep OTPs and PINs Private",
        detail:
          "Never share an OTP, CVV, or UPI PIN with anyone—even if a message appears legitimate.",
        priority: "immediate",
      },
    ];
  }

  const steps: ActionStep[] = [
    {
      title: "Do NOT Click Any Links or Download Attachments",
      detail: hasUrl
        ? "Close the message without tapping the link. Phishing pages steal logins or install malicious apps."
        : "Do not reply, call back the number provided, or scan any QR codes attached.",
      priority: "immediate",
    },
    {
      title: "Verify Using an Official App or Website",
      detail: hasCredentialTrap
        ? "Open your bank/service app directly from your phone (or type the official URL yourself) to check if any KYC or account alert actually exists."
        : "Contact the organization or person only through an independently verified phone number or official website.",
      priority: "verify",
    },
    {
      title: "Report & Block the Sender",
      detail:
        "In India, report cyber scams immediately at cybercrime.gov.in or call 1930, and report spam SMS/calls on Sanchar Saathi (Chakshu). Outside India, report to your national cybercrime portal (e.g. reportfraud.ftc.gov).",
      priority: "report",
    },
  ];

  return steps;
}

export function runForensicAnalysis(
  payload: AnalyzeRequestPayload
): AnalysisResult {
  const parts: string[] = [];
  if (payload.subject?.trim()) parts.push(`Subject: ${payload.subject.trim()}`);
  if (payload.senderEmail?.trim())
    parts.push(`From: ${payload.senderEmail.trim()}`);
  if (payload.content?.trim()) parts.push(payload.content.trim());
  if (payload.url?.trim()) parts.push(payload.url.trim());

  const analyzedText = parts.join("\n").trim();
  const redFlags: RedFlag[] = [];
  const seenPhrases = new Set<string>();

  const psychology: PsychologyScores = {
    urgency: 0,
    fear: 0,
    greed: 0,
    authority: 0,
  };

  let rawScore = 0;

  // 1. Scan text patterns
  for (const rule of PHRASE_RULES) {
    const matches = analyzedText.match(rule.pattern);
    if (!matches) continue;

    for (const match of matches) {
      const normalizedKey = match.toLowerCase();
      if (seenPhrases.has(normalizedKey)) continue;
      seenPhrases.add(normalizedKey);

      redFlags.push({
        phrase: match,
        reason: rule.reason,
        severity: rule.severity,
        category: rule.category,
      });

      rawScore += rule.weight;
      psychology[rule.psychTarget] = Math.min(
        100,
        psychology[rule.psychTarget] + rule.weight * 2.2
      );
    }
  }

  // 2. Inspect sender email if provided
  if (payload.senderEmail?.trim()) {
    const email = payload.senderEmail.trim().toLowerCase();
    const domain = email.split("@")[1] || "";

    if (domain) {
      for (const rule of MONITORED_BRANDS) {
        const brandToken = rule.brand.toLowerCase().split(" ")[0];
        const textMentionsBrand = analyzedText.toLowerCase().includes(brandToken);
        const domainLooksFake =
          !isOfficialDomain(domain, rule.officialDomains) &&
          (domain.includes(brandToken) ||
            rule.lookalikes.some((fake) => domain.includes(fake)));

        if (domainLooksFake) {
          redFlags.push({
            phrase: payload.senderEmail.trim(),
            reason: `Sender domain "${domain}" imitates ${rule.brand} but is NOT an official ${rule.brand} domain.`,
            severity: "high",
            category: "Suspicious Link / Sender",
          });
          rawScore += 32;
          psychology.authority = Math.min(100, psychology.authority + 45);
          break;
        }

        if (textMentionsBrand && FREE_WEBMAIL_DOMAINS.has(domain)) {
          redFlags.push({
            phrase: payload.senderEmail.trim(),
            reason: `Claims to represent ${rule.brand} while sending from a free personal email (${domain}).`,
            severity: "high",
            category: "Suspicious Link / Sender",
          });
          rawScore += 28;
          psychology.authority = Math.min(100, psychology.authority + 40);
          break;
        }
      }
    }
  }

  // 3. Extract & inspect URLs
  const extractedUrls = extractUrls(analyzedText);
  const urlFindings = extractedUrls.map(inspectUrl);

  for (const finding of urlFindings) {
    if (finding.riskLevel === "dangerous") {
      rawScore += 35;
      const failedReasons = finding.checks
        .filter((c) => !c.passed)
        .map((c) => c.label)
        .join(", ");
      redFlags.push({
        phrase: finding.url,
        reason: `High-risk link detected (${failedReasons}).`,
        severity: "high",
        category: "Suspicious Link / Sender",
      });
    } else if (finding.riskLevel === "suspicious") {
      rawScore += 15;
      const failedReasons = finding.checks
        .filter((c) => !c.passed)
        .map((c) => c.label)
        .join(", ");
      redFlags.push({
        phrase: finding.url,
        reason: `Suspicious link attribute: ${failedReasons}.`,
        severity: "medium",
        category: "Suspicious Link / Sender",
      });
    }
  }

  // Safety cushion: if message advises opening official app directly & has no suspicious URL/credential request
  if (
    /official\s+(?:banking\s+)?app\s+directly|toll-?free\s+number\s+printed\s+on/i.test(
      analyzedText
    ) &&
    urlFindings.every((u) => u.riskLevel === "safe") &&
    redFlags.length === 0
  ) {
    rawScore = Math.max(5, rawScore);
  }

  const riskScore = Math.min(99, Math.max(4, Math.round(rawScore)));

  const verdict: AnalysisResult["verdict"] =
    riskScore >= 60
      ? "HIGH RISK SCAM"
      : riskScore >= 30
      ? "SUSPICIOUS"
      : "SAFE";

  // Determine scam type
  let scamType = "Legitimate / Low-Risk Communication";
  if (verdict !== "SAFE") {
    if (
      /kyc|sbi|hdfc|icici|bank|otp|cvv|upi|account\s+will\s+be\s+suspended/i.test(
        analyzedText
      )
    ) {
      scamType = "Banking / KYC Phishing Scam";
    } else if (/job|work\s+from\s+home|part-time|hr\s+department|daily\s+payout/i.test(analyzedText)) {
      scamType = "Fake Job / Task Fee Scam";
    } else if (/lottery|won|prize|free\s+gift|claim\s+now/i.test(analyzedText)) {
      scamType = "Fake Reward / Lottery Bait";
    } else if (/parcel|fedex|dhl|customs|seized/i.test(analyzedText)) {
      scamType = "Parcel / Authority Impersonation";
    } else if (urlFindings.some((u) => u.riskLevel !== "safe")) {
      scamType = "Fraudulent Website / Malicious Link";
    } else {
      scamType = "Social Engineering Attempt";
    }
  }

  const hasCredentialTrap = redFlags.some(
    (f) => f.category === "Credential / Payment Trap"
  );

  const summary =
    verdict === "HIGH RISK SCAM"
      ? `This content shows strong signs of a ${scamType.toLowerCase()}. It combines ${
          redFlags.length
        } high-risk indicators designed to pressure you into clicking an untrusted link or sharing sensitive details.`
      : verdict === "SUSPICIOUS"
      ? `This content contains ${redFlags.length} warning signal(s) commonly seen in social-engineering attempts. Treat it with caution and verify independently before acting.`
      : "No major phishing, typosquatting, or psychological manipulation red flags were detected. Always still verify unexpected financial requests via official apps.";

  const safeReplySuggestion =
    verdict === "SAFE"
      ? undefined
      : "I cannot verify this request through links or messages. I will check directly inside the official app or call the official customer care number.";

  const familyWarningText =
    verdict === "SAFE"
      ? `✅ AI Scam Shield Check: This looks safe (Risk Score: ${riskScore}/100), though we should always avoid sharing OTPs or PINs.`
      : `🚨 SCAM WARNING (Risk: ${riskScore}/100 — ${scamType}): Do NOT click links, pay any fee, or share OTP/PINs from this message. Scammers use urgency and fake brand names to trick people. Always verify directly in the official app!`;

  return {
    riskScore,
    verdict,
    scamType,
    summary,
    analyzedText,
    redFlags,
    psychology: {
      urgency: Math.round(psychology.urgency),
      fear: Math.round(psychology.fear),
      greed: Math.round(psychology.greed),
      authority: Math.round(psychology.authority),
    },
    urlFindings,
    actionSteps: buildActionSteps(
      verdict,
      urlFindings.length > 0,
      hasCredentialTrap
    ),
    safeReplySuggestion,
    familyWarningText,
    engineUsed: "forensic-rules",
  };
}
