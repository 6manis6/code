import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_SECONDS,
  checkLogin,
  createSession,
  isAdminConfigured,
} from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { success: false, error: "Set ADMIN_USERNAME and ADMIN_PASSWORD on the server" },
      { status: 500 },
    );
  }

  const limited = await rateLimit(request.headers, "login", 10, 15);
  if (limited) return limited;

  const body = await request.json().catch(() => null);

  if (!(await checkLogin(body?.username, body?.password))) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return NextResponse.json(
      { success: false, error: "Invalid credentials" },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
