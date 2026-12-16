import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { ensureDatabaseReady, hasDatabaseConfigured } from "@/lib/bootstrap";
import { DEFAULT_MYSTERY_WIG } from "@/lib/data";
import {
  checkRateLimit,
  getClientIp,
  normalizeEmail,
  verifyCaptchaInput,
} from "@/lib/security";

const trackSchema = z.object({
  trackingCode: z
    .string()
    .trim()
    .min(3, "Tracking ID or Reference Code is required")
    .max(64),
  email: z.string().trim().email("Valid email address is required").max(180),
  turnstileToken: z.string().optional().nullable(),
  challengeToken: z.string().optional().nullable(),
  challengeAnswer: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  if (!hasDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database storage is not connected yet." },
      { status: 503 }
    );
  }

  await ensureDatabaseReady();

  const ip = getClientIp(request.headers);
  const rate = await checkRateLimit("track_lookup", ip, 15, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many lookup attempts. Please wait ${rate.retryAfterSeconds} seconds.`,
      },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = trackSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Please provide both your Tracking ID and email.",
      },
      { status: 400 }
    );
  }

  const captcha = await verifyCaptchaInput({
    turnstileToken: parsed.data.turnstileToken,
    challengeToken: parsed.data.challengeToken,
    challengeAnswer: parsed.data.challengeAnswer,
    remoteIp: ip,
  });
  if (!captcha.ok) {
    return NextResponse.json({ error: captcha.error }, { status: 400 });
  }

  const code = parsed.data.trackingCode.toUpperCase();
  const emailNormalized = normalizeEmail(parsed.data.email);

  const entryRes = await query<{
    id: number;
    tracking_code: string;
    reference_code: string | null;
    full_name: string;
    creator_name: string | null;
    compensation_option: string | null;
    wig_preferences: string | null;
    can_deliver_5_days: string | null;
    status: string;
    admin_note: string | null;
    logistics_company: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
    created_at: string;
    wig_name: string;
    wig_image_url: string;
    wig_length: string;
    wig_texture: string;
    wig_color: string;
  }>(
    `
    SELECT
      e.id, e.tracking_code, e.reference_code, e.full_name, e.creator_name,
      e.compensation_option, e.wig_preferences, e.can_deliver_5_days,
      e.status, e.admin_note,
      e.logistics_company, e.tracking_number, e.tracking_url,
      e.shipped_at, e.delivered_at, e.created_at,
      w.name AS wig_name, w.image_url AS wig_image_url,
      w.length AS wig_length, w.texture AS wig_texture, w.color AS wig_color
    FROM entries e
    JOIN wigs w ON w.id = e.wig_id
    WHERE (UPPER(e.tracking_code) = $1 OR UPPER(COALESCE(e.reference_code, '')) = $1)
      AND e.email_normalized = $2
    ORDER BY e.created_at DESC
    LIMIT 1
    `,
    [code, emailNormalized]
  );

  const entry = entryRes.rows[0];
  if (!entry) {
    return NextResponse.json(
      {
        error:
          "No submission matched that Tracking ID / Reference Code and email address.",
      },
      { status: 404 }
    );
  }

  const [historyRes, wigsRes] = await Promise.all([
    query<{
      id: number;
      status: string;
      note: string | null;
      created_at: string;
    }>(
      `SELECT id, status, note, created_at
       FROM entry_status_history
       WHERE entry_id = $1
       ORDER BY created_at ASC, id ASC`,
      [entry.id]
    ),
    query<{
      id: number;
      name: string;
      image_url: string;
      length: string;
      texture: string;
      color: string;
    }>(
      `SELECT w.id, w.name, w.image_url, w.length, w.texture, w.color
       FROM entry_wigs ew
       JOIN wigs w ON w.id = ew.wig_id
       WHERE ew.entry_id = $1
       ORDER BY ew.id ASC`,
      [entry.id]
    ),
  ]);

  const mysteryUnboxEntry = {
    name: DEFAULT_MYSTERY_WIG.name,
    imageUrl: DEFAULT_MYSTERY_WIG.image_url,
    length: "Worth $50",
    texture: DEFAULT_MYSTERY_WIG.texture,
    color: "Auto-Included Bonus",
  };

  const baseWigs =
    wigsRes.rows.length > 0
      ? wigsRes.rows.slice(0, 2).map((w) => ({
          name: w.name,
          imageUrl: w.image_url,
          length: w.length,
          texture: w.texture,
          color: w.color,
        }))
      : [
          {
            name: entry.wig_name,
            imageUrl: entry.wig_image_url,
            length: entry.wig_length,
            texture: entry.wig_texture,
            color: entry.wig_color,
          },
        ];

  const selectedWigs = [...baseWigs, mysteryUnboxEntry];

  return NextResponse.json({
    entry: {
      trackingCode: entry.tracking_code,
      referenceCode: entry.reference_code,
      fullName: entry.full_name,
      creatorName: entry.creator_name,
      compensationOption: entry.compensation_option,
      wigPreferences: entry.wig_preferences,
      canDeliver5Days: entry.can_deliver_5_days,
      status: entry.status,
      adminNote: entry.admin_note,
      logisticsCompany: entry.logistics_company,
      trackingNumber: entry.tracking_number,
      trackingUrl: entry.tracking_url,
      shippedAt: entry.shipped_at,
      deliveredAt: entry.delivered_at,
      createdAt: entry.created_at,
      wig: selectedWigs[0],
      wigs: selectedWigs,
      history: historyRes.rows,
    },
  });
}
