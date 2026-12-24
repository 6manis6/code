import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Customer from "@/models/Customer";
import Order from "@/models/Order";
import { SIGNUP_COOKIE, emailFilter, signedUpEmail } from "@/lib/signup";

// Only the signed-in email's orders, and never the private admin note.
export async function GET(request: NextRequest) {
  const email = signedUpEmail(request.cookies.get(SIGNUP_COOKIE)?.value);
  if (!email) return NextResponse.json({ success: false, error: "Not signed in" }, { status: 401 });
  try {
    await dbConnect();
    const orders = await Order.find({ customerEmail: emailFilter(email) })
      .select("createdAt items totalAmount discount status paid payment")
      .sort({ createdAt: -1 })
      .limit(100);
    const account = await Customer.findOne({ email }).select("offers").lean<any>();
    // offers is null for someone signed in with a code but no account
    return NextResponse.json({ success: true, email, offers: account && Boolean(account.offers), data: orders });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch your orders" }, { status: 500 });
  }
}
