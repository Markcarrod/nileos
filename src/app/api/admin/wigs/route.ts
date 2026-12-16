import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

const createWigSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  description: z.string().trim().min(10, "Description is required").max(1000),
  length: z.string().trim().min(2, "Length is required").max(60),
  texture: z.string().trim().min(2, "Texture is required").max(80),
  color: z.string().trim().min(2, "Color is required").max(80),
  price_worth: z.string().trim().min(1, "Price / Worth is required").max(60).default("$500"),
  lace_type: z.string().trim().min(2, "Lace type is required").max(100),
  image_url: z.string().trim().min(1, "Photo is required").max(2_500_000),
  quantity_available: z.coerce.number().int().min(0).max(1000).default(5),
});

export async function POST(request: Request) {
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

  const parsed = createWigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid wig details." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const baseSlug = d.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = `${baseSlug || "nile-wig"}-${Date.now().toString(36)}`;

  const maxSortRes = await query<{ next_sort: number }>(
    "SELECT COALESCE(MAX(sort_order), 0)::int + 1 AS next_sort FROM wigs"
  );
  const sortOrder = maxSortRes.rows[0]?.next_sort || 4;

  const res = await query(
    `INSERT INTO wigs (
       slug, name, description, length, texture, color, price_worth, lace_type,
       image_url, quantity_available, is_active, sort_order
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, $11)
     RETURNING *`,
    [
      slug,
      d.name,
      d.description,
      d.length,
      d.texture,
      d.color,
      d.price_worth,
      d.lace_type,
      d.image_url,
      d.quantity_available,
      sortOrder,
    ]
  );

  await query(
    `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
     VALUES ($1, $2, 'create_wig', 'wig', $3, $4::jsonb)`,
    [
      session.adminId,
      session.email,
      String(res.rows[0].id),
      JSON.stringify({ name: d.name, length: d.length, texture: d.texture }),
    ]
  );

  revalidatePath("/");
  revalidatePath("/collection");
  revalidatePath("/enter");

  return NextResponse.json({ wig: res.rows[0] }, { status: 201 });
}
