import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "campuscare_staff_session";

function getSecret(): string {
  return process.env.ADMIN_PASSWORD || "campusadmin2026";
}

export function createStaffToken(): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update("campuscare-ai-staff-v1")
    .digest("hex");
}

export function verifyStaffPassword(password: string): boolean {
  const expected = getSecret();
  if (password.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(password), Buffer.from(expected));
}

export async function isStaffAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = createStaffToken();
  if (token.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

export { COOKIE_NAME };
