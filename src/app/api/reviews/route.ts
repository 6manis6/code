import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import Review from "@/models/Review";
import { SIGNUP_COOKIE, emailFilter, signedUpEmail } from "@/lib/signup";

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("product");
  if (!isValidObjectId(productId)) return fail("Unknown product", 400);
  try {
    await dbConnect();
    const reviews = await Review.find({ productId, approved: true }).select("name rating text createdAt").sort({ createdAt: -1 }).limit(50);
    return NextResponse.json({ success: true, data: reviews });
  } catch {
    return fail("Could not load reviews", 500);
  }
}

// Only someone signed in whose order of this product was delivered; it shows after admin approves it.
export async function POST(request: NextRequest) {
  const email = signedUpEmail(request.cookies.get(SIGNUP_COOKIE)?.value);
  if (!email) return fail("Sign in under Account to review", 401);
  try {
    const body = await request.json().catch(() => null);
    const name = String(body?.name ?? "").trim().slice(0, 40);
    const rating = Number(body?.rating);
    if (!isValidObjectId(body?.productId) || !name || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return fail("Add your name and a rating", 400);
    }
    await dbConnect();
    const bought = await Order.exists({ customerEmail: emailFilter(email), status: "completed", "items.productId": body.productId });
    if (!bought) return fail("You can review this once your order of it is delivered", 403);
    await Review.init(); // the one-review-each index must exist first
    await Review.create({ productId: body.productId, email, name, rating, text: String(body.text ?? "").trim().slice(0, 500) });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error: any) {
    if (error?.code === 11000) return fail("You have already reviewed this", 409);
    return fail("Could not save your review", 500);
  }
}
