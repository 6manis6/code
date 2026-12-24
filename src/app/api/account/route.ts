import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/mongodb";
import Customer from "@/models/Customer";
import Order from "@/models/Order";
import { SIGNUP_COOKIE, emailFilter, emailKey, signedUpEmail } from "@/lib/signup";
import { welcomeEmail } from "@/lib/emails";
import { notify } from "@/lib/notify";
import { setOffers } from "@/lib/resend";
import { MIN_PASSWORD, hashPassword } from "@/lib/password";

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

// Sets the name and password, only for the email that has just been confirmed with a code.
// For an account that exists: { newPassword } changes it, { offers } says yes or no to marketing, { bag } saves product ids.
export async function POST(request: NextRequest) {
  const email = signedUpEmail(request.cookies.get(SIGNUP_COOKIE)?.value);
  if (!email) return fail("Confirm your email first", 401);
  try {
    const body = await request.json().catch(() => null);
    if (body?.newPassword !== undefined) {
      const newPassword = String(body.newPassword);
      if (newPassword.length < MIN_PASSWORD || newPassword.length > 200) {
        return fail(`Use a password of at least ${MIN_PASSWORD} characters`, 400);
      }
      await dbConnect();
      const { matchedCount } = await Customer.updateOne({ email }, { passwordHash: hashPassword(newPassword) });
      return matchedCount ? NextResponse.json({ success: true }) : fail("There is no account with this email yet", 404);
    }
    if (typeof body?.offers === "boolean" && !body.password) {
      await dbConnect();
      return (await setOffers(email, body.offers)) ? NextResponse.json({ success: true }) : fail("There is no account with this email yet", 404);
    }
    if (Array.isArray(body?.bag)) {
      const bag = body.bag.filter((id: unknown) => isValidObjectId(id)).slice(0, 20).map(String);
      await dbConnect();
      // kept only for the "you left this in your bag" email, so only for people who said yes
      await Customer.updateOne({ email, offers: true }, { bag, bagAt: new Date() });
      return NextResponse.json({ success: true });
    }
    const firstName = String(body?.firstName ?? "").trim().slice(0, 40);
    const lastName = String(body?.lastName ?? "").trim().slice(0, 40);
    const password = String(body?.password ?? "");
    if (!firstName || !lastName || password.length < MIN_PASSWORD || password.length > 200) {
      return fail(`Add your name and a password of at least ${MIN_PASSWORD} characters`, 400);
    }
    await dbConnect();
    const { upsertedCount } = await Customer.updateOne({ email }, { firstName, lastName, passwordHash: hashPassword(password) }, { upsert: true });
    if (body.offers === true) await setOffers(email, true);
    if (upsertedCount) {
      const ordered = await Order.exists({ customerEmail: emailFilter(email) });
      // as they typed it, when it is the confirmed address
      await notify(emailKey(body.email) === email ? String(body.email).trim() : email, welcomeEmail(firstName, !ordered));
    }
    return NextResponse.json({ success: true });
  } catch {
    return fail("Could not create your account", 500);
  }
}
