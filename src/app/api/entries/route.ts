import { NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction, query } from "@/lib/db";
import { ensureDatabaseReady, hasDatabaseConfigured } from "@/lib/bootstrap";
import {
  DEFAULT_MYSTERY_WIG,
  getCampaignSettings,
  getCampaignStatus,
} from "@/lib/data";
import {
  checkRateLimit,
  generateTrackingCode,
  getClientIp,
  normalizeEmail,
  normalizePhone,
  verifyCaptchaInput,
} from "@/lib/security";
import { normalizeReferenceCode } from "@/lib/referenceCodes";
import { sendEntryConfirmationEmail } from "@/lib/email";

const entrySchema = z.object({
  referenceCode: z
    .string()
    .trim()
    .min(2, "A valid Reference Code is required to submit this form.")
    .max(64),
  wigIds: z
    .array(z.coerce.number().int().positive())
    .max(2, "You can pick up to 2 luxury wigs (your 3rd $50 Mystery Wig is included automatically).")
    .optional(),

  // Section 1: Creator Information
  fullName: z.string().trim().min(2, "Full Legal Name is required").max(140),
  creatorName: z.string().trim().min(2, "Creator / Brand Name is required").max(140),
  email: z.string().trim().email("Valid Email Address is required").max(180),
  phone: z
    .string()
    .trim()
    .min(7, "Valid WhatsApp / Phone Number is required")
    .max(35),
  primarySocial: z
    .string()
    .trim()
    .min(2, "Primary Social Media Handle & Link is required")
    .max(250),
  secondarySocial: z.string().trim().max(250).optional().or(z.literal("")),

  // Section 2: Delivery & Free Dispatch Pickup Details
  addressLine: z
    .string()
    .trim()
    .min(5, "Full Street Address (for Delivery & Rider Pickup) is required")
    .max(400),
  cityState: z.string().trim().min(2, "City & State is required").max(160),
  nearestLandmark: z
    .string()
    .trim()
    .min(2, "Nearest Landmark / Bus Stop is required")
    .max(200),
  dispatchPhone: z
    .string()
    .trim()
    .min(7, "Active Phone Number for the Dispatch Rider is required")
    .max(35),
  deliveryWindow: z.string().trim().max(180).optional().or(z.literal("")),

  // Section 3: Wig Selection & Reward Preference
  wigPreferences: z.string().trim().max(800).optional().or(z.literal("")),
  compensationOption: z.enum(["option_a", "option_b"], {
    message: "Please choose your Compensation Option (Option A or Option B).",
  }),
  paymentDetails: z.string().trim().max(600).optional().or(z.literal("")),

  // Section 4: Content Timeline & Usage
  canDeliver5Days: z.enum(["yes_5_days", "need_more_time"], {
    message: "Please select whether you can film and submit within 5 days.",
  }),
  earliestSubmissionDate: z.string().trim().max(120).optional().or(z.literal("")),
  contentUsageRights: z.enum(["organic_and_paid", "organic_only"], {
    message: "Please select your Content Usage Rights preference.",
  }),

  // Section 5: Return Logistics & Product Care Agreement (Must select all 5)
  agreed3WigDeliverable: z.literal(true, {
    message: "Please accept all 5 Return Logistics & Product Care agreements.",
  }),
  agreedZeroCostPickup: z.literal(true, {
    message: "Please accept all 5 Return Logistics & Product Care agreements.",
  }),
  agreedWigCare: z.literal(true, {
    message: "Please accept all 5 Return Logistics & Product Care agreements.",
  }),
  agreedPickupReadiness: z.literal(true, {
    message: "Please accept all 5 Return Logistics & Product Care agreements.",
  }),
  agreedPayoutRelease: z.literal(true, {
    message: "Please accept all 5 Return Logistics & Product Care agreements.",
  }),

  turnstileToken: z.string().optional().nullable(),
  challengeToken: z.string().optional().nullable(),
  challengeAnswer: z.string().optional().nullable(),
});

const COMPENSATION_LABELS: Record<"option_a" | "option_b", string> = {
  option_a:
    "Option A: Keep the $50 wig + return the two $300–$400 wigs via free dispatch pickup.",
  option_b:
    "Option B: Return all 3 wigs via free dispatch pickup + receive $60 payment.",
};

const TIMELINE_LABELS: Record<"yes_5_days" | "need_more_time", string> = {
  yes_5_days: "Yes, I can deliver within 5 days.",
  need_more_time: "I need slightly more time",
};

const USAGE_RIGHTS_LABELS: Record<"organic_and_paid" | "organic_only", string> = {
  organic_and_paid:
    "I grant the brand rights to repost and use the video across organic social media and paid ads.",
  organic_only: "I grant organic reposting rights only.",
};

export async function POST(request: Request) {
  if (!hasDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database storage is not connected yet." },
      { status: 503 }
    );
  }

  await ensureDatabaseReady();

  const ip = getClientIp(request.headers);
  const rate = await checkRateLimit("entry_submit", ip, 5, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many submission attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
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

  const parsed = entrySchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message || "Please complete all required fields." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const normalizedRef = normalizeReferenceCode(data.referenceCode);

  const captcha = await verifyCaptchaInput({
    turnstileToken: data.turnstileToken,
    challengeToken: data.challengeToken,
    challengeAnswer: data.challengeAnswer,
    remoteIp: ip,
  });
  if (!captcha.ok) {
    return NextResponse.json({ error: captcha.error }, { status: 400 });
  }

  const campaign = await getCampaignSettings();
  const campaignStatus = getCampaignStatus(campaign);
  if (!campaignStatus.isOpen) {
    const msg =
      campaignStatus.reason === "not_started"
        ? "This creator seeding campaign has not opened yet."
        : campaignStatus.reason === "paused"
          ? "Campaign submissions are temporarily paused."
          : "This creator seeding campaign has closed.";
    return NextResponse.json({ error: msg }, { status: 403 });
  }

  const emailNormalized = normalizeEmail(data.email);
  const phoneNormalized = normalizePhone(data.phone);
  if (phoneNormalized.length < 7) {
    return NextResponse.json(
      { error: "Please enter a valid WhatsApp / phone number." },
      { status: 400 }
    );
  }

  const uniqueWigIds = Array.from(new Set(data.wigIds || [])).slice(0, 2);
  const cityParts = data.cityState.split(",").map((s) => s.trim());
  const cityVal = cityParts[0] || data.cityState;
  const stateVal = cityParts.slice(1).join(", ") || data.cityState;

  const compensationText = COMPENSATION_LABELS[data.compensationOption];
  const timelineText = TIMELINE_LABELS[data.canDeliver5Days];
  const usageRightsText = USAGE_RIGHTS_LABELS[data.contentUsageRights];

  let orderedWigs: Array<{ id: number; name: string }> = [];
  let primaryWigId = 1;

  if (uniqueWigIds.length > 0) {
    const wigsRes = await query<{ id: number; name: string; is_active: boolean }>(
      "SELECT id, name, is_active FROM wigs WHERE id = ANY($1::int[])",
      [uniqueWigIds]
    );
    const activeWigs = wigsRes.rows.filter((w) => w.is_active);
    if (activeWigs.length !== uniqueWigIds.length) {
      return NextResponse.json(
        { error: "One or more selected wigs are currently unavailable." },
        { status: 400 }
      );
    }
    const wigMap = new Map(activeWigs.map((w) => [w.id, w]));
    orderedWigs = uniqueWigIds.map((id) => wigMap.get(id)!);
    primaryWigId = orderedWigs[0].id;
  } else {
    const fallbackWigRes = await query<{ id: number; name: string }>(
      "SELECT id, name FROM wigs WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC LIMIT 1"
    );
    if (!fallbackWigRes.rows[0]) {
      return NextResponse.json(
        { error: "No active campaign inventory found. Please contact support." },
        { status: 500 }
      );
    }
    primaryWigId = fallbackWigRes.rows[0].id;
  }

  const wigNames =
    orderedWigs.length > 0
      ? [...orderedWigs.map((w) => w.name), DEFAULT_MYSTERY_WIG.name]
      : ["2 Luxury Seeding Wigs", DEFAULT_MYSTERY_WIG.name];

  try {
    const result = await withTransaction(async (client) => {
      const refRes = await client.query<{
        id: number;
        max_uses: number;
        times_used: number;
        is_active: boolean;
      }>(
        `SELECT id, max_uses, times_used, is_active
         FROM reference_codes
         WHERE code = $1
         FOR UPDATE`,
        [normalizedRef]
      );
      const refRow = refRes.rows[0];
      if (!refRow || !refRow.is_active) {
        throw new Error("INVALID_REF_CODE");
      }
      if (refRow.times_used >= refRow.max_uses) {
        throw new Error("USED_REF_CODE");
      }

      const dupCheck = await client.query<{
        email_normalized: string;
        phone_normalized: string;
      }>(
        `SELECT email_normalized, phone_normalized
         FROM entries
         WHERE email_normalized = $1 OR phone_normalized = $2
         LIMIT 1`,
        [emailNormalized, phoneNormalized]
      );

      if (dupCheck.rows[0]) {
        if (dupCheck.rows[0].email_normalized === emailNormalized) {
          throw new Error("DUPLICATE_EMAIL");
        }
        throw new Error("DUPLICATE_PHONE");
      }

      let trackingCode = generateTrackingCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const exists = await client.query(
          "SELECT 1 FROM entries WHERE tracking_code = $1 LIMIT 1",
          [trackingCode]
        );
        if (exists.rowCount === 0) break;
        trackingCode = generateTrackingCode();
      }

      const insertRes = await client.query<{ id: number; tracking_code: string }>(
        `
        INSERT INTO entries (
          tracking_code, reference_code, wig_id,
          full_name, creator_name, email, email_normalized,
          phone, phone_normalized, primary_social, secondary_social,
          address_line, city, state, country,
          nearest_landmark, dispatch_phone, delivery_window,
          wig_preferences, compensation_option, payment_details,
          can_deliver_5_days, earliest_submission_date, content_usage_rights,
          agreed_3_wig_deliverable, agreed_zero_cost_pickup, agreed_wig_care,
          agreed_pickup_readiness, agreed_payout_release,
          social_handle, video_turnaround_days, content_plan,
          consent_accepted, status
        )
        VALUES (
          $1, $2, $3,
          $4, $5, $6, $7,
          $8, $9, $10, $11,
          $12, $13, $14, 'Nigeria',
          $15, $16, $17,
          $18, $19, $20,
          $21, $22, $23,
          TRUE, TRUE, TRUE,
          TRUE, TRUE,
          $10, $21, $18,
          TRUE, 'received'
        )
        RETURNING id, tracking_code
        `,
        [
          trackingCode,
          normalizedRef,
          primaryWigId,
          data.fullName,
          data.creatorName,
          data.email.trim(),
          emailNormalized,
          data.phone.trim(),
          phoneNormalized,
          data.primarySocial,
          data.secondarySocial || null,
          data.addressLine,
          cityVal,
          stateVal,
          data.nearestLandmark,
          data.dispatchPhone,
          data.deliveryWindow || null,
          data.wigPreferences || null,
          compensationText,
          data.paymentDetails || null,
          timelineText,
          data.earliestSubmissionDate || null,
          usageRightsText,
        ]
      );

      const entryId = insertRes.rows[0].id;

      for (const w of orderedWigs) {
        await client.query(
          `INSERT INTO entry_wigs (entry_id, wig_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [entryId, w.id]
        );
      }

      await client.query(
        `UPDATE reference_codes
         SET times_used = times_used + 1, last_used_at = NOW()
         WHERE id = $1`,
        [refRow.id]
      );

      await client.query(
        `INSERT INTO entry_status_history (entry_id, status, note)
         VALUES ($1, 'received', 'Creator Collaboration & Wig Seeding form received.')`,
        [entryId]
      );

      return insertRes.rows[0];
    });

    const emailResult = await sendEntryConfirmationEmail({
      to: data.email.trim(),
      fullName: data.fullName,
      trackingCode: result.tracking_code,
      wigName: wigNames[0],
      wigNames,
    });

    return NextResponse.json(
      {
        trackingCode: result.tracking_code,
        wigName: wigNames.join(", "),
        wigNames,
        emailSent: emailResult.sent,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "INVALID_REF_CODE") {
        return NextResponse.json(
          { error: "Invalid or inactive reference code." },
          { status: 403 }
        );
      }
      if (err.message === "USED_REF_CODE") {
        return NextResponse.json(
          { error: "This reference code has already been redeemed." },
          { status: 409 }
        );
      }
      if (err.message === "DUPLICATE_EMAIL") {
        return NextResponse.json(
          {
            error:
              "An application with this email address already exists. Only one submission per creator is permitted.",
          },
          { status: 409 }
        );
      }
      if (err.message === "DUPLICATE_PHONE") {
        return NextResponse.json(
          {
            error:
              "An application with this phone number already exists. Only one submission per creator is permitted.",
          },
          { status: 409 }
        );
      }
    }
    const pgCode = (err as { code?: string })?.code;
    if (pgCode === "23505") {
      return NextResponse.json(
        {
          error:
            "Duplicate submission detected. Only one application per email and phone number is allowed.",
        },
        { status: 409 }
      );
    }
    console.error("Creator seeding submission error:", err);
    return NextResponse.json(
      { error: "Unable to submit your form right now. Please try again shortly." },
      { status: 500 }
    );
  }
}
