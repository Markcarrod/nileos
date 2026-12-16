import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { escapeCsvCell } from "@/lib/security";
import {
  generateReferenceCode,
  normalizeReferenceCode,
  parseReferenceCodesCsv,
} from "@/lib/referenceCodes";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const status = (searchParams.get("status") || "all").trim();
  const format = (searchParams.get("format") || "").trim();

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(code ILIKE $${idx} OR COALESCE(creator_name, '') ILIKE $${idx} OR COALESCE(creator_email, '') ILIKE $${idx})`
    );
  }

  if (status === "available") {
    conditions.push(`is_active = TRUE AND times_used < max_uses`);
  } else if (status === "used") {
    conditions.push(`times_used >= max_uses`);
  } else if (status === "inactive") {
    conditions.push(`is_active = FALSE`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const res = await query<{
    id: number;
    code: string;
    creator_name: string | null;
    creator_email: string | null;
    max_uses: number;
    times_used: number;
    is_active: boolean;
    created_by_email: string | null;
    last_used_at: string | null;
    created_at: string;
  }>(
    `SELECT id, code, creator_name, creator_email, max_uses, times_used,
            is_active, created_by_email, last_used_at, created_at
     FROM reference_codes
     ${whereClause}
     ORDER BY created_at DESC, id DESC`,
    params
  );

  if (format === "csv") {
    const headers = [
      "Code",
      "Creator / Note",
      "Creator Email",
      "Times Used",
      "Max Uses",
      "Active",
      "Last Used At",
      "Created At",
    ];
    const rows = res.rows.map((r) =>
      [
        r.code,
        r.creator_name || "",
        r.creator_email || "",
        r.times_used,
        r.max_uses,
        r.is_active ? "TRUE" : "FALSE",
        r.last_used_at ? new Date(r.last_used_at).toISOString() : "",
        new Date(r.created_at).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="nile-quill-reference-codes-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ codes: res.rows });
}

const createActionSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("single"),
    code: z.string().trim().min(3, "Code must be at least 3 characters").max(64),
    creatorName: z.string().trim().max(120).optional().nullable(),
    creatorEmail: z.string().trim().max(180).optional().nullable(),
    maxUses: z.coerce.number().int().min(1).max(10000).default(1),
  }),
  z.object({
    mode: z.literal("generate"),
    count: z.coerce.number().int().min(1).max(500).default(10),
    prefix: z.string().trim().max(20).default("NQ-SEED"),
    creatorName: z.string().trim().max(120).optional().nullable(),
    maxUses: z.coerce.number().int().min(1).max(10000).default(1),
  }),
  z.object({
    mode: z.literal("csv"),
    csvText: z.string().min(3, "CSV content is empty").max(500_000),
  }),
]);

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

  const parsed = createActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input." },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  try {
    if (payload.mode === "single") {
      const normalized = normalizeReferenceCode(payload.code);
      if (normalized.length < 3) {
        return NextResponse.json(
          { error: "Reference code must contain at least 3 valid characters." },
          { status: 400 }
        );
      }

      const res = await query(
        `INSERT INTO reference_codes (code, creator_name, creator_email, max_uses, is_active, created_by_email)
         VALUES ($1, $2, $3, $4, TRUE, $5)
         ON CONFLICT (code) DO UPDATE
         SET creator_name = COALESCE(EXCLUDED.creator_name, reference_codes.creator_name),
             creator_email = COALESCE(EXCLUDED.creator_email, reference_codes.creator_email),
             max_uses = EXCLUDED.max_uses,
             is_active = TRUE
         RETURNING *`,
        [
          normalized,
          payload.creatorName || null,
          payload.creatorEmail || null,
          payload.maxUses,
          session.email,
        ]
      );

      await query(
        `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
         VALUES ($1, $2, 'add_reference_code', 'reference_code', $3, $4::jsonb)`,
        [
          session.adminId,
          session.email,
          normalized,
          JSON.stringify({ maxUses: payload.maxUses, creatorName: payload.creatorName }),
        ]
      );

      return NextResponse.json({ ok: true, createdCount: 1, code: res.rows[0] }, { status: 201 });
    }

    if (payload.mode === "generate") {
      const createdCodes = await withTransaction(async (client) => {
        const generated: string[] = [];
        let safety = 0;
        while (generated.length < payload.count && safety < payload.count * 5) {
          safety++;
          const candidate = generateReferenceCode(payload.prefix || "NQ-SEED");
          const ins = await client.query<{ code: string }>(
            `INSERT INTO reference_codes (code, creator_name, max_uses, is_active, created_by_email)
             VALUES ($1, $2, $3, TRUE, $4)
             ON CONFLICT (code) DO NOTHING
             RETURNING code`,
            [candidate, payload.creatorName || null, payload.maxUses, session.email]
          );
          if (ins.rows[0]) {
            generated.push(ins.rows[0].code);
          }
        }

        await client.query(
          `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
           VALUES ($1, $2, 'generate_reference_codes', 'reference_codes', 'batch', $3::jsonb)`,
          [
            session.adminId,
            session.email,
            JSON.stringify({
              count: generated.length,
              prefix: payload.prefix,
              maxUses: payload.maxUses,
            }),
          ]
        );

        return generated;
      });

      return NextResponse.json(
        { ok: true, createdCount: createdCodes.length, generatedCodes: createdCodes },
        { status: 201 }
      );
    }

    // CSV import mode
    const rows = parseReferenceCodesCsv(payload.csvText);
    if (rows.length === 0) {
      return NextResponse.json(
        {
          error:
            "No valid reference codes found in CSV. Format: code,creator_name,creator_email,max_uses (or one code per line).",
        },
        { status: 400 }
      );
    }

    const importedCount = await withTransaction(async (client) => {
      let count = 0;
      for (const row of rows) {
        await client.query(
          `INSERT INTO reference_codes (code, creator_name, creator_email, max_uses, is_active, created_by_email)
           VALUES ($1, $2, $3, $4, TRUE, $5)
           ON CONFLICT (code) DO UPDATE
           SET creator_name = COALESCE(EXCLUDED.creator_name, reference_codes.creator_name),
               creator_email = COALESCE(EXCLUDED.creator_email, reference_codes.creator_email),
               max_uses = EXCLUDED.max_uses,
               is_active = TRUE`,
          [row.code, row.creatorName, row.creatorEmail, row.maxUses, session.email]
        );
        count++;
      }

      await client.query(
        `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
         VALUES ($1, $2, 'import_reference_codes_csv', 'reference_codes', 'csv', $3::jsonb)`,
        [session.adminId, session.email, JSON.stringify({ importedCount: count })]
      );

      return count;
    });

    return NextResponse.json({ ok: true, createdCount: importedCount }, { status: 201 });
  } catch (err) {
    console.error("Reference code admin error:", err);
    return NextResponse.json(
      { error: "Failed to save reference codes." },
      { status: 500 }
    );
  }
}
