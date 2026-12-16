import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { ensureDatabaseReady, hasDatabaseConfigured } from "@/lib/bootstrap";
import { getCampaignSettings, getCampaignStatus } from "@/lib/data";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { normalizeReferenceCode } from "@/lib/referenceCodes";

const verifySchema = z.object({
  code: z.string().trim().min(2, "Please enter your reference code.").max(64),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = await checkRateLimit("ref_code_verify", ip, 20, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        valid: false,
        error: `Too many attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { valid: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        valid: false,
        error: parsed.error.issues[0]?.message || "Please enter a reference code.",
      },
      { status: 400 }
    );
  }

  if (!hasDatabaseConfigured()) {
    return NextResponse.json(
      {
        valid: false,
        error:
          "Database storage is not connected yet. Connect Neon Postgres (DATABASE_URL) in Vercel Storage.",
      },
      { status: 503 }
    );
  }

  await ensureDatabaseReady();

  const campaign = await getCampaignSettings();
  const campaignStatus = getCampaignStatus(campaign);
  if (!campaignStatus.isOpen) {
    const msg =
      campaignStatus.reason === "not_started"
        ? "This creator campaign has not opened yet."
        : campaignStatus.reason === "paused"
          ? "Creator campaign submissions are temporarily paused."
          : "This creator campaign has closed.";
    return NextResponse.json({ valid: false, error: msg }, { status: 403 });
  }

  const normalized = normalizeReferenceCode(parsed.data.code);

  const res = await query<{
    code: string;
    creator_name: string | null;
    creator_email: string | null;
    max_uses: number;
    times_used: number;
    is_active: boolean;
  }>(
    `SELECT code, creator_name, creator_email, max_uses, times_used, is_active
     FROM reference_codes
     WHERE code = $1
     LIMIT 1`,
    [normalized]
  );

  const refCode = res.rows[0];
  if (!refCode || !refCode.is_active) {
    return NextResponse.json(
      {
        valid: false,
        error: "Invalid or inactive reference code. Please check your invite message.",
      },
      { status: 404 }
    );
  }

  if (refCode.times_used >= refCode.max_uses) {
    const entryStatusRes = await query<{ status: string }>(
      `SELECT status
       FROM entries
       WHERE reference_code = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [normalized]
    );
    const applicationStatus = entryStatusRes.rows[0]?.status || "under_review";

    return NextResponse.json({
      valid: false,
      alreadySubmitted: true,
      code: refCode.code,
      applicationStatus,
    });
  }

  return NextResponse.json({
    valid: true,
    code: refCode.code,
    creatorName: refCode.creator_name,
    creatorEmail: refCode.creator_email,
  });
}
