import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

const wigUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(1000),
  length: z.string().trim().min(2).max(60),
  texture: z.string().trim().min(2).max(80),
  color: z.string().trim().min(2).max(80),
  price_worth: z.string().trim().min(1, "Price / Worth is required").max(60).default("$350"),
  lace_type: z.string().trim().min(2).max(100),
  image_url: z.string().trim().min(1).max(2_500_000),
  quantity_available: z.coerce.number().int().min(0).max(1000),
  is_active: z.boolean(),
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
  const wigId = Number(id);
  if (!Number.isInteger(wigId) || wigId <= 0) {
    return NextResponse.json({ error: "Invalid wig ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = wigUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid wig details." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const res = await query(
    `
    UPDATE wigs
    SET
      name = $1,
      description = $2,
      length = $3,
      texture = $4,
      color = $5,
      price_worth = $6,
      lace_type = $7,
      image_url = $8,
      quantity_available = $9,
      is_active = $10,
      updated_at = NOW()
    WHERE id = $11
    RETURNING *
    `,
    [
      d.name,
      d.description,
      d.length,
      d.texture,
      d.color,
      d.price_worth,
      d.lace_type,
      d.image_url,
      d.quantity_available,
      d.is_active,
      wigId,
    ]
  );

  if (res.rowCount === 0) {
    return NextResponse.json({ error: "Wig not found." }, { status: 404 });
  }

  const auditPayload = {
    ...d,
    image_url: d.image_url.startsWith("data:")
      ? `[inline-image:${d.image_url.length} chars]`
      : d.image_url,
  };

  await query(
    `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
     VALUES ($1, $2, 'update_wig', 'wig', $3, $4::jsonb)`,
    [session.adminId, session.email, String(wigId), JSON.stringify(auditPayload)]
  );

  revalidatePath("/");
  revalidatePath("/collection");
  revalidatePath("/enter");

  return NextResponse.json({ wig: res.rows[0] });
}
