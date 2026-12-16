import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { sendStatusUpdateEmail } from "@/lib/email";
import type { EntryStatus } from "@/lib/types";

const bulkSchema = z.object({
  entryIds: z.array(z.coerce.number().int().positive()).min(1).max(200),
  action: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional().nullable(),
});

const STOCK_COUNTING_STATUSES = new Set(["approved", "shipped", "delivered"]);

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

  const parsed = bulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid bulk action payload." },
      { status: 400 }
    );
  }

  const targetStatus: EntryStatus =
    parsed.data.action === "approve" ? "approved" : "not_approved";
  const note = parsed.data.note ? parsed.data.note : null;

  try {
    const updatedEntries = await withTransaction(async (client) => {
      // Lock target entries
      const entriesRes = await client.query<{
        id: number;
        tracking_code: string;
        wig_id: number;
        full_name: string;
        email: string;
        status: EntryStatus;
        logistics_company: string | null;
        tracking_number: string | null;
        tracking_url: string | null;
      }>(
        `SELECT id, tracking_code, wig_id, full_name, email, status,
                logistics_company, tracking_number, tracking_url
         FROM entries
         WHERE id = ANY($1::int[])
         FOR UPDATE`,
        [parsed.data.entryIds]
      );

      if (entriesRes.rows.length === 0) {
        throw new Error("NO_ENTRIES");
      }

      const ewRes = await client.query<{ entry_id: number; wig_id: number }>(
        `SELECT entry_id, wig_id FROM entry_wigs WHERE entry_id = ANY($1::int[])`,
        [parsed.data.entryIds]
      );
      const entryWigsMap = new Map<number, number[]>();
      for (const row of ewRes.rows) {
        const arr = entryWigsMap.get(row.entry_id) || [];
        arr.push(row.wig_id);
        entryWigsMap.set(row.entry_id, arr);
      }
      for (const entry of entriesRes.rows) {
        if (!entryWigsMap.has(entry.id)) {
          entryWigsMap.set(entry.id, [entry.wig_id]);
        }
      }

      const wigIds = Array.from(
        new Set(Array.from(entryWigsMap.values()).flat())
      );
      const wigsRes = await client.query<{
        id: number;
        name: string;
        quantity_available: number;
      }>(
        `SELECT id, name, quantity_available
         FROM wigs
         WHERE id = ANY($1::int[])
         FOR UPDATE`,
        [wigIds]
      );
      const wigMap = new Map(wigsRes.rows.map((w) => [w.id, w]));

      if (targetStatus === "approved") {
        const countsRes = await client.query<{ wig_id: number; used: number }>(
          `SELECT ew.wig_id, COUNT(*)::int AS used
           FROM entry_wigs ew
           JOIN entries e ON e.id = ew.entry_id
           WHERE ew.wig_id = ANY($1::int[])
             AND e.status IN ('approved', 'shipped', 'delivered')
           GROUP BY ew.wig_id`,
          [wigIds]
        );
        const usedMap = new Map(countsRes.rows.map((r) => [r.wig_id, r.used]));

        const additionalNeeded = new Map<number, number>();
        for (const entry of entriesRes.rows) {
          if (!STOCK_COUNTING_STATUSES.has(entry.status)) {
            for (const wId of entryWigsMap.get(entry.id) || []) {
              additionalNeeded.set(wId, (additionalNeeded.get(wId) || 0) + 1);
            }
          }
        }

        for (const [wigId, needed] of additionalNeeded.entries()) {
          const wig = wigMap.get(wigId);
          const used = usedMap.get(wigId) || 0;
          if (!wig || used + needed > wig.quantity_available) {
            const remaining = Math.max(0, (wig?.quantity_available || 0) - used);
            throw new Error(
              `STOCK_EXCEEDED:${wig?.name || "Wig"} only has ${remaining} unit(s) remaining (requested ${needed}).`
            );
          }
        }
      }

      const changed: Array<{
        id: number;
        tracking_code: string;
        full_name: string;
        email: string;
        wig_name: string;
        logistics_company: string | null;
        tracking_number: string | null;
        tracking_url: string | null;
      }> = [];

      for (const entry of entriesRes.rows) {
        await client.query(
          `UPDATE entries
           SET status = $1, admin_note = COALESCE($2, admin_note), updated_at = NOW()
           WHERE id = $3`,
          [targetStatus, note, entry.id]
        );
        await client.query(
          `INSERT INTO entry_status_history (entry_id, status, note, changed_by_admin_id)
           VALUES ($1, $2, $3, $4)`,
          [entry.id, targetStatus, note, session.adminId]
        );
        changed.push({
          id: entry.id,
          tracking_code: entry.tracking_code,
          full_name: entry.full_name,
          email: entry.email,
          wig_name: wigMap.get(entry.wig_id)?.name || "Creator Seeding Package",
          logistics_company: entry.logistics_company,
          tracking_number: entry.tracking_number,
          tracking_url: entry.tracking_url,
        });
      }

      await client.query(
        `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
         VALUES ($1, $2, $3, 'entries', 'bulk', $4::jsonb)`,
        [
          session.adminId,
          session.email,
          `bulk_${parsed.data.action}`,
          JSON.stringify({
            entryIds: changed.map((c) => c.id),
            status: targetStatus,
            note,
          }),
        ]
      );

      return changed;
    });

    await Promise.allSettled(
      updatedEntries.map((entry) =>
        sendStatusUpdateEmail({
          to: entry.email,
          fullName: entry.full_name,
          trackingCode: entry.tracking_code,
          wigName: entry.wig_name,
          status: targetStatus,
          note,
          logisticsCompany: entry.logistics_company,
          trackingNumber: entry.tracking_number,
          trackingUrl: entry.tracking_url,
        })
      )
    );

    return NextResponse.json({
      ok: true,
      updatedCount: updatedEntries.length,
    });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "NO_ENTRIES") {
        return NextResponse.json({ error: "No matching entries found." }, { status: 404 });
      }
      if (err.message.startsWith("STOCK_EXCEEDED:")) {
        return NextResponse.json(
          { error: err.message.replace("STOCK_EXCEEDED:", "") },
          { status: 409 }
        );
      }
    }
    console.error("Bulk update error:", err);
    return NextResponse.json({ error: "Bulk update failed." }, { status: 500 });
  }
}
