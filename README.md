# AI Scam Shield — Detect, Explain & Prevent Digital Scams

Built for **PromptWars x Sphoorthy Engineering College (powered by Hack2Skill)**.

**AI Scam Shield** helps everyday users spot phishing emails, scam SMS/WhatsApp messages, fraudulent lookalike URLs, and suspicious screenshots—explaining *why* something is risky in plain English and providing actionable safety steps.

## Key Features

- **Multi-Channel Threat Scanner**: Supports **Messages/SMS**, **Emails** (sender + subject + body), **Website URLs**, and **Screenshots** (via Gemini Vision AI).
- **Hybrid 2-Layer Detection Engine**:
  1. **Deterministic Forensic Rules (`src/lib/forensicEngine.ts`)**: Instant checks for brand typosquatting (e.g., `paypa1`, `amaz0n`), risky TLDs (`.xyz`, `.top`), URL shorteners, raw IP links, free webmail spoofing, and social-engineering patterns.
  2. **Google Gemini AI Reasoning (`src/app/api/analyze/route.ts`)**: Context-aware structured JSON analysis, screenshot OCR/vision inspection, and beginner-friendly explanations. Automatically falls back to the Forensic Rules engine if no API key is present or rate-limited.
- **Forensic X-Ray**: Highlights exact suspicious phrases inside the message and explains each red flag on click.
- **Psychology Manipulation Breakdown**: Scores Artificial Urgency, Fear & Threat, Authority Impersonation, and Greed / Fake Rewards.
- **Actionable Prevention & Family Warning Card**: Provides step-by-step safety guidance, official reporting portals (India Cybercrime `1930` / `cybercrime.gov.in`, Chakshu, FTC), a safe verification reply, and a 1-click WhatsApp-ready warning card.

## Tech Stack

- **Framework**: Next.js 14 (App Router, TypeScript)
- **Styling**: Tailwind CSS + Lucide Icons
- **AI**: Google Gemini API (`@google/generative-ai`)
- **Deployment**: Vercel

## Running Locally

```bash
npm install
cp .env.example .env.local
# Add your free Gemini API key from https://aistudio.google.com/apikey inside .env.local
npm run dev
```

Open `http://localhost:3000` in your browser.
