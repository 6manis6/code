// Server only: counts requests per visitor in MongoDB, so the limit holds across serverless instances.
import { NextResponse } from "next/server";
import { Schema, model, models } from "mongoose";
import dbConnect from "@/lib/mongodb";
import { clientIp } from "@/lib/signup";

const HitSchema = new Schema({
  _id: String,
  count: Number,
  expiresAt: { type: Date, expires: 0 },
});
const Hit = models.RateLimit || model("RateLimit", HitSchema);

// A 429 response once this visitor has used up `max` requests in the current window, else null.
export async function rateLimit(headers: Headers, name: string, max: number, minutes: number) {
  const ip = clientIp(headers);
  const size = minutes * 60_000;
  const window = Math.floor(Date.now() / size);
  await dbConnect();
  // shortcut: with no trusted IP header everyone shares one bucket, ten times larger; set IP_HEADER on such a host.
  const hit = await Hit.findOneAndUpdate(
    { _id: `${name}:${ip ?? "unknown"}:${window}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * size) } },
    { upsert: true, returnDocument: "after" },
  );
  if (hit.count <= (ip ? max : max * 10)) return null;
  return NextResponse.json(
    { success: false, error: "Too many tries. Please wait a while and try again." },
    { status: 429, headers: { "Retry-After": String(Math.ceil(((window + 1) * size - Date.now()) / 1000)) } },
  );
}
