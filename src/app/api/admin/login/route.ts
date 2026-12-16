import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { ensureDatabaseReady, hasDatabaseConfigured } from "@/lib/bootstrap";
import {
  checkRateLimit,
  getClientIp,
  normalizeEmail,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signAdminSession,
  verifyCaptchaInput,
  verifyPassword,
} from "@/lib/security";

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
  turnstileToken: z.string().optional().nullable(),
  challengeToken: z.string().optional().nullable(),
  challengeAnswer: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  if (!hasDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database storage is not connected yet. Connect Neon Postgres (DATABASE_URL) in Vercel Storage.",
      },
      { status: 503 }
    );
  }

  await ensureDatabaseReady();

  const ip = getClientIp(request.headers);
  const rate = await checkRateLimit("admin_login", ip, 10, 900);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${rate.retryAfterSeconds} seconds.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Email and password are required." },
      { status: 400 }
    );
  }

  const captcha = await verifyCaptchaInput({
    turnstileToken: parsed.data.turnstileToken,
    challengeToken: parsed.data.challengeToken,
    challengeAnswer: parsed.data.challengeAnswer,
    remoteIp: ip,
  });
  if (!captcha.ok) {
    return NextResponse.json({ error: captcha.error }, { status: 400 });
  }

  const emailNormalized = normalizeEmail(parsed.data.email);
  const res = await query<{
    id: number;
    email: string;
    name: string;
    password_hash: string;
    role: string;
    is_active: boolean;
  }>(
    `SELECT id, email, name, password_hash, role, is_active
     FROM admin_users
     WHERE email = $1
     LIMIT 1`,
    [emailNormalized]
  );

  const admin = res.rows[0];
  if (!admin || !admin.is_active || !verifyPassword(parsed.data.password, admin.password_hash)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const token = signAdminSession({
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });

  await query(
    `INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, details)
     VALUES ($1, $2, 'admin_login', 'admin_user', $3, $4::jsonb)`,
    [admin.id, admin.email, String(admin.id), JSON.stringify({ ip })]
  );

  const response = NextResponse.json({
    ok: true,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
  });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return response;
}
