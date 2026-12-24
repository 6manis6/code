import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Customer from "@/models/Customer";
import { SIGNUP_COOKIE, SIGNUP_DAYS, bonusEnabled, emailKey, signupToken } from "@/lib/signup";
import { hashPassword, passwordMatches } from "@/lib/password";
import { rateLimit } from "@/lib/rateLimit";

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

export async function POST(request: NextRequest) {
  if (!bonusEnabled()) return fail("Sign in is not available right now", 503);
  try {
    const limited = await rateLimit(request.headers, "customer-login", 10, 15);
    if (limited) return limited;
    const body = await request.json().catch(() => null);
    const email = emailKey(body?.email);
    const password = String(body?.password ?? "").slice(0, 201);
    await dbConnect();
    const customer = email ? await Customer.findOne({ email }) : null;
    // hashing even for an unknown email keeps the two answers equally slow
    const ok = passwordMatches(password, customer?.passwordHash ?? hashPassword("no such account"));
    if (!email || !customer || !ok) return fail("Wrong email or password", 401);

    const response = NextResponse.json({ success: true });
    response.cookies.set(SIGNUP_COOKIE, signupToken(email), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SIGNUP_DAYS * 86400,
    });
    return response;
  } catch {
    return fail("Could not sign you in", 500);
  }
}
