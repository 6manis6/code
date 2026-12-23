import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/mongodb";
import Review from "@/models/Review";
import "@/models/Product";

export const dynamic = "force-dynamic";

// Behind the admin login (middleware).
const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

export async function GET() {
  try {
    await dbConnect();
    const reviews = await Review.find({}).populate("productId", "name").sort({ approved: 1, createdAt: -1 }).limit(200);
    return NextResponse.json({ success: true, data: reviews });
  } catch {
    return fail("Could not load reviews", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!isValidObjectId(body?.id) || typeof body.approved !== "boolean") return fail("Invalid request", 400);
  await dbConnect();
  await Review.updateOne({ _id: body.id }, { approved: body.approved });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!isValidObjectId(id)) return fail("Invalid request", 400);
  await dbConnect();
  await Review.deleteOne({ _id: id });
  return NextResponse.json({ success: true });
}
