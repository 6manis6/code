import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Customer from "@/models/Customer";
import { SIGNUP_COOKIE, signedUpEmail } from "@/lib/signup";
import { MIN_PASSWORD, hashPassword } from "@/lib/password";

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

// Sets the name and password, only for the email that has just been confirmed with a code.
export async function POST(request: NextRequest) {
  const email = signedUpEmail(request.cookies.get(SIGNUP_COOKIE)?.value);
  if (!email) return fail("Confirm your email first", 401);
  try {
    const body = await request.json().catch(() => null);
    const firstName = String(body?.firstName ?? "").trim().slice(0, 40);
    const lastName = String(body?.lastName ?? "").trim().slice(0, 40);
    const password = String(body?.password ?? "");
    if (!firstName || !lastName || password.length < MIN_PASSWORD || password.length > 200) {
      return fail(`Add your name and a password of at least ${MIN_PASSWORD} characters`, 400);
    }
    await dbConnect();
    await Customer.updateOne({ email }, { firstName, lastName, passwordHash: hashPassword(password) }, { upsert: true });
    return NextResponse.json({ success: true });
  } catch {
    return fail("Could not create your account", 500);
  }
}
