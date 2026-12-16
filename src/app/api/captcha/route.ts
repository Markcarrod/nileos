import { NextResponse } from "next/server";
import { createCaptchaChallenge } from "@/lib/security";

export async function GET() {
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;

  if (turnstileSiteKey && turnstileSecret) {
    return NextResponse.json(
      { mode: "turnstile", siteKey: turnstileSiteKey },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const challenge = createCaptchaChallenge();
  return NextResponse.json(
    {
      mode: "challenge",
      question: challenge.question,
      token: challenge.token,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
