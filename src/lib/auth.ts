import { cookies } from "next/headers";
import { query } from "./db";
import {
  SESSION_COOKIE_NAME,
  verifyAdminSession,
  type AdminSessionPayload,
} from "./security";

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifyAdminSession(token);
  if (!payload) return null;

  try {
    const res = await query<{ id: number; email: string; name: string; role: string; is_active: boolean }>(
      "SELECT id, email, name, role, is_active FROM admin_users WHERE id = $1 LIMIT 1",
      [payload.adminId]
    );
    const admin = res.rows[0];
    if (!admin || !admin.is_active) return null;
    return {
      ...payload,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };
  } catch {
    return null;
  }
}
