import { NextResponse } from "next/server";
import { createCaptchaChallenge } from "@/lib/security";

export async function GET() {
  const recaptchaSiteKey =
    process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ||
    "6LeeSkkuAAAAAN_Vcl9iZ52GHIDZc0-Y7tq_VGHf";
  const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;

  if (recaptchaSiteKey && recaptchaSecret) {
    return NextResponse.json(
      { mode: "recaptcha", siteKey: recaptchaSiteKey },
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
