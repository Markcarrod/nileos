import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

const campaignSchema = z.object({
  title: z.string().trim().min(3).max(160),
  banner_text: z.string().trim().min(3).max(240),
  open_at: z.string().datetime(),
  close_at: z.string().datetime(),
  is_paused: z.boolean(),
});

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = campaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid campaign settings." },
      { status: 400 }
    );
  }

  const openDate = new Date(parsed.data.open_at);
  const closeDate = new Date(parsed.data.close_at);
  if (closeDate <= openDate) {
    return NextResponse.json(
      { error: "Closing date must be after the opening date." },
      { status: 400 }
    );
  }

  const res = await query(
    `
    UPDATE campaign_settings
    SET title = $1, banner_text = $2, open_at = $3, close_at = $4, is_paused = $5, updated_at = NOW()
    WHERE id = 1
    RETURNING *
    `,
    [
      parsed.data.title,
      parsed.data.banner_text,
      openDate.toISOString(),
      closeDate.toISOString(),
      parsed.data.is_paused,
    ]
  );

  await query(
    `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
     VALUES ($1, $2, 'update_campaign', 'campaign_settings', '1', $3::jsonb)`,
    [session.adminId, session.email, JSON.stringify(parsed.data)]
  );

  return NextResponse.json({ campaign: res.rows[0] });
}
