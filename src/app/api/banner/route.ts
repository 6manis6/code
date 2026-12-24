import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Banner from "@/models/Banner";

// without this the build freezes the route: stale banners, and every save answered 405
export const dynamic = "force-dynamic";

// GET — return the banner config.
// Handles migration from the old single-field format automatically.
export async function GET() {
  try {
    await dbConnect();

    // Use lean() to get a plain JS object so we can inspect all stored fields
    // regardless of the current Mongoose schema.
    const raw = await Banner.findOne().lean<Record<string, unknown>>();

    const hasSlides = Array.isArray(raw?.slides) && (raw.slides as unknown[]).length > 0;
    // nothing of admin's own: the homepage shows its built-in banners
    if (!raw || (!hasSlides && !raw.imageUrl)) {
      return NextResponse.json({ success: true, data: { slides: [], intervalMs: raw?.intervalMs ?? 5000 } });
    }

    // If the stored document is in the OLD single-banner format
    // (has top-level imageUrl but no slides array), migrate it.
    if (!hasSlides) {
      const text = (key: string) => (raw[key] as string) || "";
      const migratedSlide = {
        imageUrl: text("imageUrl"),
        badgeText: text("badgeText"),
        title: text("title"),
        titleHighlight: text("titleHighlight"),
        subtitle: text("subtitle"),
        buttonText: text("buttonText"),
        buttonLink: text("buttonLink") || "#",
      };

      const migrated = await Banner.findOneAndUpdate(
        {},
        // the old picture moves into the slide, so deleting the slide does not bring it back
        { $set: { slides: [migratedSlide], intervalMs: 5000 }, $unset: { imageUrl: 1 } },
        { returnDocument: "after", strict: false },
      );
      return NextResponse.json({ success: true, data: migrated });
    }

    return NextResponse.json({ success: true, data: raw });
  } catch (error) {
    console.error("[Banner GET]", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch banner" },
      { status: 500 },
    );
  }
}

// PUT — save the full banner config (slides + intervalMs).
// Uses replaceOne so the entire slides array is always overwritten cleanly.
export async function PUT(request: NextRequest) {
  try {
    await dbConnect();

    const body = await request.json();
    const { slides, intervalMs } = body as {
      slides: unknown[];
      intervalMs: number;
    };

    // Use the raw MongoDB collection to avoid any Mongoose strict-mode
    // field-filtering that could silently drop the slides array.
    const result = await Banner.collection.findOneAndUpdate(
      {},
      { $set: { slides, intervalMs, updatedAt: new Date() } },
      { upsert: true, returnDocument: "after" },
    );

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[Banner PUT]", error);
    return NextResponse.json(
      { success: false, error: "Failed to update banner" },
      { status: 500 },
    );
  }
}
