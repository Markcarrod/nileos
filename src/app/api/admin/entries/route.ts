import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { escapeCsvCell } from "@/lib/security";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const status = (searchParams.get("status") || "").trim();
  const wigId = (searchParams.get("wigId") || "").trim();
  const format = (searchParams.get("format") || "").trim();

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(e.tracking_code ILIKE $${idx}
        OR COALESCE(e.reference_code, '') ILIKE $${idx}
        OR e.full_name ILIKE $${idx}
        OR COALESCE(e.creator_name, '') ILIKE $${idx}
        OR e.email ILIKE $${idx}
        OR e.phone ILIKE $${idx}
        OR COALESCE(e.tracking_number, '') ILIKE $${idx})`
    );
  }

  if (status && status !== "all") {
    params.push(status);
    conditions.push(`e.status = $${params.length}`);
  }

  if (wigId && wigId !== "all") {
    const parsedWigId = Number(wigId);
    if (!Number.isNaN(parsedWigId)) {
      params.push(parsedWigId);
      conditions.push(
        `(e.wig_id = $${params.length} OR EXISTS (SELECT 1 FROM entry_wigs ew WHERE ew.entry_id = e.id AND ew.wig_id = $${params.length}))`
      );
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const res = await query<{
    id: number;
    tracking_code: string;
    reference_code: string | null;
    wig_id: number;
    wig_name: string;
    wig_image_url: string;
    full_name: string;
    creator_name: string | null;
    email: string;
    phone: string;
    primary_social: string | null;
    secondary_social: string | null;
    address_line: string;
    city: string;
    state: string;
    country: string;
    nearest_landmark: string | null;
    dispatch_phone: string | null;
    delivery_window: string | null;
    wig_preferences: string | null;
    compensation_option: string | null;
    payment_details: string | null;
    can_deliver_5_days: string | null;
    earliest_submission_date: string | null;
    content_usage_rights: string | null;
    social_handle: string | null;
    social_platform: string | null;
    follower_range: string | null;
    video_turnaround_days: string | null;
    content_plan: string | null;
    status: string;
    admin_note: string | null;
    logistics_company: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
    created_at: string;
    updated_at: string;
  }>(
    `
    SELECT
      e.id, e.tracking_code, e.reference_code, e.wig_id,
      COALESCE(
        (SELECT STRING_AGG(w2.name, ', ' ORDER BY ew2.id)
         FROM entry_wigs ew2
         JOIN wigs w2 ON w2.id = ew2.wig_id
         WHERE ew2.entry_id = e.id),
        w.name
      ) AS wig_name,
      w.image_url AS wig_image_url,
      e.full_name, e.creator_name, e.email, e.phone,
      e.primary_social, e.secondary_social,
      e.address_line, e.city, e.state, e.country,
      e.nearest_landmark, e.dispatch_phone, e.delivery_window,
      e.wig_preferences, e.compensation_option, e.payment_details,
      e.can_deliver_5_days, e.earliest_submission_date, e.content_usage_rights,
      e.social_handle, e.social_platform, e.follower_range,
      e.video_turnaround_days, e.content_plan,
      e.status, e.admin_note, e.logistics_company,
      e.tracking_number, e.tracking_url, e.shipped_at, e.delivered_at,
      e.created_at, e.updated_at
    FROM entries e
    JOIN wigs w ON w.id = e.wig_id
    ${whereClause}
    ORDER BY e.created_at DESC
    `,
    params
  );

  if (format === "csv") {
    const headers = [
      "Tracking ID",
      "Reference Code",
      "Full Legal Name",
      "Creator / Brand Name",
      "Email",
      "WhatsApp / Phone",
      "Primary Social",
      "Secondary Social",
      "Street Address",
      "City & State",
      "Nearest Landmark",
      "Dispatch Rider Phone",
      "Preferred Delivery Window",
      "Selected Catalog Wigs",
      "Wig Style/Length Preferences",
      "Compensation Option",
      "Payment Details (Option B)",
      "5-Day Turnaround",
      "Earliest Submission Date",
      "Content Usage Rights",
      "Status",
      "Admin Note",
      "Logistics Company",
      "Tracking Number",
      "Tracking URL",
      "Submitted At",
    ];
    const rows = res.rows.map((r) =>
      [
        r.tracking_code,
        r.reference_code || "",
        r.full_name,
        r.creator_name || "",
        r.email,
        r.phone,
        r.primary_social || r.social_handle || "",
        r.secondary_social || "",
        r.address_line,
        `${r.city}${r.state && r.state !== r.city ? `, ${r.state}` : ""}`,
        r.nearest_landmark || "",
        r.dispatch_phone || "",
        r.delivery_window || "",
        r.wig_name,
        r.wig_preferences || "",
        r.compensation_option || "",
        r.payment_details || "",
        r.can_deliver_5_days || "",
        r.earliest_submission_date || "",
        r.content_usage_rights || "",
        r.status,
        r.admin_note || "",
        r.logistics_company || "",
        r.tracking_number || "",
        r.tracking_url || "",
        new Date(r.created_at).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

    await query(
      `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
       VALUES ($1, $2, 'export_csv', 'entries', 'filtered', $3::jsonb)`,
      [
        session.adminId,
        session.email,
        JSON.stringify({ count: res.rows.length, status, wigId, search }),
      ]
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="nile-quill-creator-seeding-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ entries: res.rows });
}
