import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { sendStatusUpdateEmail } from "@/lib/email";
import type { EntryStatus } from "@/lib/types";

const updateEntrySchema = z.object({
  status: z.enum([
    "received",
    "under_review",
    "approved",
    "not_approved",
    "shipped",
    "delivered",
  ]),
  adminNote: z.string().trim().max(500).optional().nullable(),
  logisticsCompany: z.string().trim().max(120).optional().nullable(),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
  trackingUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      "Tracking URL must start with http:// or https://"
    ),
});

const STOCK_COUNTING_STATUSES = new Set(["approved", "shipped", "delivered"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const entryId = Number(id);
  if (!Number.isInteger(entryId) || entryId <= 0) {
    return NextResponse.json({ error: "Invalid entry ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = updateEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  const nextStatus: EntryStatus = parsed.data.status;
  const adminNote = parsed.data.adminNote ?? null;
  const logisticsCompany = parsed.data.logisticsCompany || null;
  const trackingNumber = parsed.data.trackingNumber || null;
  const trackingUrl = parsed.data.trackingUrl || null;

  try {
    const updated = await withTransaction(async (client) => {
      const entryRes = await client.query<{
        id: number;
        tracking_code: string;
        wig_id: number;
        full_name: string;
        email: string;
        status: EntryStatus;
      }>(
        `SELECT id, tracking_code, wig_id, full_name, email, status
         FROM entries WHERE id = $1 FOR UPDATE`,
        [entryId]
      );
      const entry = entryRes.rows[0];
      if (!entry) {
        throw new Error("NOT_FOUND");
      }

      const entryWigsRes = await client.query<{
        id: number;
        name: string;
        quantity_available: number;
      }>(
        `SELECT w.id, w.name, w.quantity_available
         FROM entry_wigs ew
         JOIN wigs w ON w.id = ew.wig_id
         WHERE ew.entry_id = $1
         FOR UPDATE OF w`,
        [entryId]
      );
      const entryWigs =
        entryWigsRes.rows.length > 0
          ? entryWigsRes.rows
          : (
              await client.query<{ id: number; name: string; quantity_available: number }>(
                `SELECT id, name, quantity_available FROM wigs WHERE id = $1 FOR UPDATE`,
                [entry.wig_id]
              )
            ).rows;
      if (entryWigs.length === 0) {
        throw new Error("NOT_FOUND");
      }

      // If transitioning from non-stock-counting status into stock-counting status, verify stock for every selected wig
      const wasCounting = STOCK_COUNTING_STATUSES.has(entry.status);
      const willCount = STOCK_COUNTING_STATUSES.has(nextStatus);
      if (!wasCounting && willCount) {
        for (const wig of entryWigs) {
          const usedRes = await client.query<{ used: number }>(
            `SELECT COUNT(*)::int AS used
             FROM entry_wigs ew
             JOIN entries e ON e.id = ew.entry_id
             WHERE ew.wig_id = $1 AND e.status IN ('approved', 'shipped', 'delivered')`,
            [wig.id]
          );
          const used = usedRes.rows[0]?.used || 0;
          if (used + 1 > wig.quantity_available) {
            throw new Error(
              `STOCK_EXCEEDED:Cannot approve "${wig.name}" — all ${wig.quantity_available} unit(s) are already allocated.`
            );
          }
        }
      }

      const shippedAtClause =
        nextStatus === "shipped" ? "COALESCE(shipped_at, NOW())" : "shipped_at";
      const deliveredAtClause =
        nextStatus === "delivered" ? "COALESCE(delivered_at, NOW())" : "delivered_at";

      await client.query(
        `UPDATE entries
         SET
           status = $1,
           admin_note = $2,
           logistics_company = $3,
           tracking_number = $4,
           tracking_url = $5,
           shipped_at = ${shippedAtClause},
           delivered_at = ${deliveredAtClause},
           updated_at = NOW()
         WHERE id = $6`,
        [nextStatus, adminNote, logisticsCompany, trackingNumber, trackingUrl, entryId]
      );

      const statusChanged = entry.status !== nextStatus;
      if (statusChanged || adminNote) {
        await client.query(
          `INSERT INTO entry_status_history (entry_id, status, note, changed_by_admin_id)
           VALUES ($1, $2, $3, $4)`,
          [entryId, nextStatus, adminNote, session.adminId]
        );
      }

      await client.query(
        `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
         VALUES ($1, $2, 'update_entry', 'entry', $3, $4::jsonb)`,
        [
          session.adminId,
          session.email,
          entry.tracking_code,
          JSON.stringify({
            fromStatus: entry.status,
            toStatus: nextStatus,
            adminNote,
            logisticsCompany,
            trackingNumber,
          }),
        ]
      );

      return {
        trackingCode: entry.tracking_code,
        fullName: entry.full_name,
        email: entry.email,
        wigName: entryWigs.map((w) => w.name).join(", "),
        statusChanged,
      };
    });

    let emailSent = false;
    if (updated.statusChanged) {
      const res = await sendStatusUpdateEmail({
        to: updated.email,
        fullName: updated.fullName,
        trackingCode: updated.trackingCode,
        wigName: updated.wigName,
        status: nextStatus,
        note: adminNote,
        logisticsCompany,
        trackingNumber,
        trackingUrl,
      });
      emailSent = res.sent;
    }

    return NextResponse.json({ ok: true, emailSent });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "NOT_FOUND") {
        return NextResponse.json({ error: "Entry not found." }, { status: 404 });
      }
      if (err.message.startsWith("STOCK_EXCEEDED:")) {
        return NextResponse.json(
          { error: err.message.replace("STOCK_EXCEEDED:", "") },
          { status: 409 }
        );
      }
    }
    console.error("Entry update error:", err);
    return NextResponse.json({ error: "Failed to update entry." }, { status: 500 });
  }
}
