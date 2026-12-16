import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { getCampaignSettings } from "@/lib/data";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureDatabaseReady();

  const [statsRes, wigsRes, refStatsRes, campaign, logsRes] = await Promise.all([
    query<{
      total: number;
      pending: number;
      approved: number;
      rejected: number;
      shipped: number;
      delivered: number;
    }>(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status IN ('received', 'under_review'))::int AS pending,
        COUNT(*) FILTER (WHERE status = 'approved')::int AS approved,
        COUNT(*) FILTER (WHERE status = 'not_approved')::int AS rejected,
        COUNT(*) FILTER (WHERE status = 'shipped')::int AS shipped,
        COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered
      FROM entries
    `),
    query(`
      SELECT
        w.id, w.slug, w.name, w.description, w.length, w.texture, w.color,
        w.price_worth, w.lace_type, w.image_url, w.quantity_available, w.is_active, w.sort_order,
        COUNT(ew.id)::int AS entry_count,
        COUNT(e.id) FILTER (WHERE e.status IN ('approved', 'shipped', 'delivered'))::int AS approved_count
      FROM wigs w
      LEFT JOIN entry_wigs ew ON ew.wig_id = w.id
      LEFT JOIN entries e ON e.id = ew.entry_id
      WHERE w.is_active = TRUE
      GROUP BY w.id
      ORDER BY w.sort_order ASC, w.id ASC
    `),
    query<{ total_codes: number; available_codes: number; redeemed_codes: number }>(`
      SELECT
        COUNT(*)::int AS total_codes,
        COUNT(*) FILTER (WHERE is_active = TRUE AND times_used < max_uses)::int AS available_codes,
        SUM(times_used)::int AS redeemed_codes
      FROM reference_codes
    `).catch(() => ({
      rows: [{ total_codes: 0, available_codes: 0, redeemed_codes: 0 }],
    })),
    getCampaignSettings(),
    query(`
      SELECT id, admin_id, admin_email, action, target_type, target_id, details, created_at
      FROM admin_audit_logs
      ORDER BY created_at DESC
      LIMIT 50
    `),
  ]);

  return NextResponse.json({
    admin: session,
    stats: statsRes.rows[0],
    refStats: {
      totalCodes: refStatsRes.rows[0]?.total_codes || 0,
      availableCodes: refStatsRes.rows[0]?.available_codes || 0,
      redeemedCodes: refStatsRes.rows[0]?.redeemed_codes || 0,
    },
    wigs: wigsRes.rows,
    campaign,
    auditLogs: logsRes.rows,
  });
}
