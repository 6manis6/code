import { randomInt } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import dbConnect from "@/lib/mongodb";
import SignupCode from "@/models/SignupCode";
import { SIGNUP_COOKIE, SIGNUP_DAYS, bonusEnabled, clientIp, emailKey, hash, signedUpEmail, signupToken } from "@/lib/signup";

const fail = (error: string, status: number) =>
  NextResponse.json({ success: false, error }, { status });

export async function GET(request: NextRequest) {
  return NextResponse.json({ success: true, email: signedUpEmail(request.cookies.get(SIGNUP_COOKIE)?.value) });
}

// { email } sends a code; { email, code } checks it.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const email = emailKey(body?.email);
    if (!email) return fail("Enter a valid email address", 400);

    const address = clientIp(request.headers);
    const { SMTP_USER, SMTP_PASS } = process.env;
    if (!bonusEnabled() || !address || !SMTP_USER || !SMTP_PASS) {
      return fail("Signup is not available right now", 503);
    }
    const ip = hash(`ip:${address}`);
    await dbConnect();
    await SignupCode.init();

    if (body.code !== undefined) {
      // counting the try and reading the code in one step, so parallel guesses cannot exceed the limit
      const row = await SignupCode.findOneAndUpdate(
        { email, tries: { $lt: 5 }, codeExpires: { $gt: new Date() } },
        { $inc: { tries: 1 } },
      );
      if (!row || row.codeHash !== hash(`code:${email}:${String(body.code).trim()}`)) {
        return fail("That code is wrong or has expired", 400);
      }
      await SignupCode.updateOne({ email }, { $unset: { codeHash: 1, codeExpires: 1 } });
      const response = NextResponse.json({ success: true });
      response.cookies.set(SIGNUP_COOKIE, signupToken(email), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SIGNUP_DAYS * 86400,
      });
      return response;
    }

    // shortcut: parallel requests can slip a few past this per-IP cap; move to a counter if it gets abused.
    const [fromIp] = await SignupCode.aggregate([{ $match: { ip } }, { $group: { _id: null, sends: { $sum: "$sends" } } }]);
    if ((fromIp?.sends ?? 0) >= 10) return fail("Too many codes requested. Try again tomorrow.", 429);

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const now = Date.now();
    try {
      // if the filter rejects an existing row, the upsert hits the unique email index
      await SignupCode.updateOne(
        { email, sends: { $lt: 5 }, sentAt: { $lt: new Date(now - 60_000) } },
        {
          $set: { ip, codeHash: hash(`code:${email}:${code}`), codeExpires: new Date(now + 600_000), tries: 0, sentAt: new Date(now) },
          $inc: { sends: 1 },
          $setOnInsert: { createdAt: new Date(now) },
        },
        { upsert: true },
      );
    } catch (error: any) {
      if (error?.code !== 11000) throw error;
      return fail("Wait a minute before asking for another code", 429);
    }

    await nodemailer
      .createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      })
      .sendMail({
        from: `Kurama Collections <${process.env.CONTACT_FROM_EMAIL || SMTP_USER}>`,
        to: String(body.email).trim(),
        subject: "Your Kurama signup code",
        text: `Your code is ${code}. It works for 10 minutes.`,
      });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Signup failed:", error);
    return fail("Could not sign you up. Please try again.", 500);
  }
}

// Signing out only needs the cookie gone.
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SIGNUP_COOKIE);
  return response;
}
