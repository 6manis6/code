import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { setOffers } from "@/lib/resend";
import { unsubscribedEmail } from "@/lib/signup";

// Works without signing in: the link in the email proves who it is for. Mail apps call this for their own Unsubscribe button.
export async function POST(request: NextRequest) {
  const email = unsubscribedEmail(request.nextUrl.searchParams.get("t"));
  if (!email) return NextResponse.json({ success: false, error: "This link is not complete. Open it from the email again." }, { status: 400 });
  try {
    await dbConnect();
    await setOffers(email, false);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Something went wrong" }, { status: 500 });
  }
}
