import crypto from "node:crypto";
import { query } from "./db";

const SESSION_COOKIE_NAME = "nq_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set to at least 16 characters in production.");
  }
  return "dev-only-nile-quill-session-secret-change-me";
}

// --- Password Hashing (scrypt + timingSafeEqual) ---

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

// --- Signed Admin Session Token ---

export interface AdminSessionPayload {
  adminId: number;
  email: string;
  name: string;
  role: string;
  exp: number;
}

export function signAdminSession(payload: Omit<AdminSessionPayload, "exp">): string {
  const fullPayload: AdminSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminSession(token: string | undefined): AdminSessionPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export { SESSION_COOKIE_NAME, SESSION_TTL_SECONDS };

// --- Normalization & Tracking Code ---

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(phone: string): string {
  // Strip all non-digit characters, preserving leading + semantics by stripping leading 00
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  return digits;
}

const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // Excludes 0, O, 1, I, L

export function generateTrackingCode(): string {
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return `NQ-COLLAB-${suffix}`;
}

// --- Server-Side Challenge & Google reCAPTCHA v2 ---

export interface ChallengePair {
  question: string;
  token: string;
}

export function createCaptchaChallenge(): ChallengePair {
  const a = crypto.randomInt(2, 14);
  const b = crypto.randomInt(2, 14);
  const answer = String(a + b);
  const exp = Math.floor(Date.now() / 1000) + 600; // 10 minutes
  const nonce = crypto.randomBytes(8).toString("hex");
  const payload = Buffer.from(
    JSON.stringify({ answer, exp, nonce }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(`captcha:${payload}`)
    .digest("base64url");
  return {
    question: `What is ${a} + ${b}?`,
    token: `${payload}.${sig}`,
  };
}

export async function verifyCaptchaInput(params: {
  turnstileToken?: string | null;
  recaptchaToken?: string | null;
  challengeToken?: string | null;
  challengeAnswer?: string | null;
  remoteIp?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;
  const token = params.recaptchaToken || params.turnstileToken;

  if (recaptchaSecret) {
    if (!token) {
      return { ok: false, error: "Please complete the reCAPTCHA verification." };
    }
    try {
      const form = new URLSearchParams();
      form.set("secret", recaptchaSecret);
      form.set("response", token);
      if (params.remoteIp) form.set("remoteip", params.remoteIp);

      const res = await fetch(
        "https://www.google.com/recaptcha/api/siteverify",
        {
          method: "POST",
          body: form,
        }
      );
      const data = (await res.json()) as { success?: boolean };
      if (!data.success) {
        return { ok: false, error: "reCAPTCHA verification failed. Please try again." };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Unable to verify reCAPTCHA. Please retry." };
    }
  }

  // Built-in HMAC-signed server challenge verification
  if (!params.challengeToken || !params.challengeAnswer) {
    return { ok: false, error: "Please answer the verification question." };
  }
  const dotIdx = params.challengeToken.indexOf(".");
  if (dotIdx <= 0) {
    return { ok: false, error: "Invalid verification token." };
  }
  const payload = params.challengeToken.slice(0, dotIdx);
  const sig = params.challengeToken.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(`captcha:${payload}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: "Verification token expired or invalid." };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { answer: string; exp: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return { ok: false, error: "Verification question expired. Please refresh it." };
    }
    if (parsed.answer !== params.challengeAnswer.trim()) {
      return { ok: false, error: "Incorrect verification answer. Please try again." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Invalid verification challenge." };
  }
}

// --- Postgres-backed Rate Limiter (with in-memory fallback) ---

const memoryRateMap = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(
  bucket: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const key = `${bucket}:${identifier}`;
  const nowMs = Date.now();
  const resetAtDate = new Date(nowMs + windowSeconds * 1000);

  try {
    const res = await query<{ count: number; reset_at: Date }>(
      `
      INSERT INTO rate_limits (key, count, reset_at)
      VALUES ($1, 1, $2)
      ON CONFLICT (key) DO UPDATE
      SET
        count = CASE
          WHEN rate_limits.reset_at <= NOW() THEN 1
          ELSE rate_limits.count + 1
        END,
        reset_at = CASE
          WHEN rate_limits.reset_at <= NOW() THEN $2
          ELSE rate_limits.reset_at
        END
      RETURNING count, reset_at
      `,
      [key, resetAtDate]
    );
    const row = res.rows[0];
    const remaining = Math.max(0, limit - row.count);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((new Date(row.reset_at).getTime() - nowMs) / 1000)
    );
    return {
      allowed: row.count <= limit,
      remaining,
      retryAfterSeconds,
    };
  } catch {
    // Fallback if DB is not initialized yet
    const existing = memoryRateMap.get(key);
    if (!existing || existing.resetAt <= nowMs) {
      memoryRateMap.set(key, { count: 1, resetAt: nowMs + windowSeconds * 1000 });
      return { allowed: true, remaining: limit - 1, retryAfterSeconds: windowSeconds };
    }
    existing.count += 1;
    const remaining = Math.max(0, limit - existing.count);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - nowMs) / 1000)
    );
    return {
      allowed: existing.count <= limit,
      remaining,
      retryAfterSeconds,
    };
  }
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headers.get("x-real-ip") || "unknown";
}

// --- CSV Formula Injection Prevention ---

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}
