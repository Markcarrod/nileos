import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

const patchSchema = z.object({
  is_active: z.boolean().optional(),
  max_uses: z.coerce.number().int().min(1).max(10000).optional(),
  creator_name: z.string().trim().max(120).optional().nullable(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const codeId = Number(id);
  if (!Number.isInteger(codeId) || codeId <= 0) {
    return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update." },
      { status: 400 }
    );
  }

  const res = await query<{ code: string }>(
    `UPDATE reference_codes
     SET
       is_active = COALESCE($1, is_active),
       max_uses = COALESCE($2, max_uses),
       creator_name = CASE WHEN $3::boolean THEN $4 ELSE creator_name END
     WHERE id = $5
     RETURNING code`,
    [
      parsed.data.is_active ?? null,
      parsed.data.max_uses ?? null,
      parsed.data.creator_name !== undefined,
      parsed.data.creator_name ?? null,
      codeId,
    ]
  );

  if (res.rowCount === 0) {
    return NextResponse.json({ error: "Reference code not found." }, { status: 404 });
  }

  await query(
    `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
     VALUES ($1, $2, 'update_reference_code', 'reference_code', $3, $4::jsonb)`,
    [session.adminId, session.email, res.rows[0].code, JSON.stringify(parsed.data)]
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const codeId = Number(id);
  if (!Number.isInteger(codeId) || codeId <= 0) {
    return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
  }

  const res = await query<{ code: string }>(
    `DELETE FROM reference_codes WHERE id = $1 RETURNING code`,
    [codeId]
  );

  if (res.rowCount === 0) {
    return NextResponse.json({ error: "Reference code not found." }, { status: 404 });
  }

  await query(
    `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
     VALUES ($1, $2, 'delete_reference_code', 'reference_code', $3, '{}'::jsonb)`,
    [session.adminId, session.email, res.rows[0].code]
  );

  return NextResponse.json({ ok: true });
}
