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
      data: { mug: saved?.mug ?? CUSTOM_DEFAULTS.mug, tee: saved?.tee ?? CUSTOM_DEFAULTS.tee, items: saved?.items ?? [] },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch settings" }, { status: 500 });
  }
}

const valid = (c: any): c is CustomCard =>
  typeof c?.enabled === "boolean" && Number.isFinite(c.price) && c.price >= 0 && typeof c.image === "string" && /^(\/|https:\/\/)/.test(c.image) &&
  (c.info === undefined || (typeof c.info === "string" && c.info.length <= 1000));

// an added card may have no photo yet
const validItem = (i: any) =>
  /^[a-z0-9]{1,20}$/.test(i?.id) && typeof i.name === "string" && i.name.trim().length > 0 && i.name.length <= 60 &&
  Number.isFinite(i.maxCm) && i.maxCm >= 1 && i.maxCm <= 200 && valid({ ...i, image: i.image || "/" });

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const items = body?.items ?? [];
    if (!valid(body?.mug) || !valid(body?.tee) || !Array.isArray(items) || items.length > 30 || !items.every(validItem)) {
      return NextResponse.json({ success: false, error: "Check the names, prices and photos" }, { status: 400 });
    }
    await dbConnect();
    await Setting.updateOne({ key: "custom" }, { mug: body.mug, tee: body.tee, items }, { upsert: true });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to save settings" }, { status: 500 });
  }
}
