import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(180),
  subject: z.string().trim().min(2, "Subject is required").max(160),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = await checkRateLimit("contact_form", ip, 5, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many messages sent. Please wait ${rate.retryAfterSeconds} seconds.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please complete all fields." },
      { status: 400 }
    );
  }

  await query(
    `INSERT INTO contact_messages (name, email, subject, message) VALUES ($1, $2, $3, $4)`,
    [parsed.data.name, parsed.data.email, parsed.data.subject, parsed.data.message]
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}
