import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Setting from "@/models/Setting";
import { CUSTOM_DEFAULTS, CustomCard } from "@/lib/custom";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbConnect();
    const saved = await Setting.findOne({ key: "custom" }).lean<any>();
    return NextResponse.json({
      success: true,
      data: { mug: saved?.mug ?? CUSTOM_DEFAULTS.mug, tee: saved?.tee ?? CUSTOM_DEFAULTS.tee },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch settings" }, { status: 500 });
  }
}

const valid = (c: any): c is CustomCard =>
  typeof c?.enabled === "boolean" && Number.isFinite(c.price) && c.price >= 0 && typeof c.image === "string" && /^(\/|https:\/\/)/.test(c.image);

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    if (!valid(body?.mug) || !valid(body?.tee)) {
      return NextResponse.json({ success: false, error: "Check the price and photo" }, { status: 400 });
    }
    await dbConnect();
    await Setting.updateOne({ key: "custom" }, { mug: body.mug, tee: body.tee }, { upsert: true });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to save settings" }, { status: 500 });
  }
}
