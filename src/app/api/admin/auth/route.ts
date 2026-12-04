import { NextResponse } from "next/server";
import {
  COOKIE_NAME,
  createStaffToken,
  isStaffAuthenticated,
  verifyStaffPassword,
} from "@/lib/admin-auth";

export async function GET() {
  return NextResponse.json({ authenticated: await isStaffAuthenticated() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const password = typeof body.password === "string" ? body.password : "";

  if (!verifyStaffPassword(password)) {
    return NextResponse.json(
      { error: "Invalid staff credentials" },
      { status: 401 }
    );
  }

  const res = NextResponse.json({ authenticated: true });
  res.cookies.set(COOKIE_NAME, createStaffToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
