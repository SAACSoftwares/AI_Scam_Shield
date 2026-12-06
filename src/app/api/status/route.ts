import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const aiConfigured = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"
  );

  return NextResponse.json({ aiConfigured });
}
