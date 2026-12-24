import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import Setting from "@/models/Setting";
import { CUSTOM_DEFAULTS } from "@/lib/custom";
import { rateLimit } from "@/lib/rateLimit";
import { SIGNUP_COOKIE, emailKey, phoneKey, signedUpEmail } from "@/lib/signup";
import { newOrderEmail, requestEmail } from "@/lib/emails";
import { notify, notifyShop } from "@/lib/notify";
import { SIZES } from "@/lib/shop";

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

const sendEmails = (order: any) =>
  Promise.all([
    notify(order.customerEmail, requestEmail(order.customerName)),
    notifyShop(newOrderEmail(order, "print request"), order.customerEmail),
  ]);

// A "design your own" request, saved so admin sees it beside the WhatsApp chat.
export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimit(request.headers, "custom-order", 5, 60);
    if (limited) return limited;
    const body = await request.json().catch(() => null);
    const tee = body?.type === "tee";
    const added = body?.type === "card";
    const name = String(body?.name ?? "").trim().slice(0, 60);
    const phone = String(body?.phone ?? "").trim().slice(0, 20);
    const quantity = Number(body?.quantity);
    const typed = String(body?.email ?? "").trim();
    if (typed && (!emailKey(typed) || typed.length > 100)) return fail("Enter a valid email address");
    const email = typed || (signedUpEmail(request.cookies.get(SIGNUP_COOKIE)?.value) ?? "");

    // any other job: described in words, priced on WhatsApp
    if (body?.type === "other") {
      const item = String(body.item ?? "").trim().slice(0, 80);
      const details = String(body.text ?? "").trim().slice(0, 400);
      if (!name || !phoneKey(phone) || !item || !details || !Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
        return fail("Fill in every box");
      }
      await dbConnect();
      const order = await Order.create({
        source: "whatsapp",
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        items: [{ productName: `Custom print: ${item}`, quantity, price: 0 }],
        totalAmount: 0,
        note: details,
      });
      await sendEmails(order);
      return NextResponse.json({ success: true }, { status: 201 });
    }
    const width = Math.round(Number(body?.widthCm));
    const color = String(body?.color ?? "");
    const degrees = Math.round(Number(body?.turn)) || 0;
    const turned = degrees && Math.abs(degrees) <= 180 ? `, turned ${degrees}°` : "";
    const place = /^(centre|(upper|lower)( (left|right))?|left|right)$/.test(body?.place) ? body.place : "centre";
    if (!name || !phoneKey(phone) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return fail("Add your name and phone number");
    if (tee && (!SIZES.includes(body.size) || !/^[A-Za-z]{1,20}$/.test(color) || !["Front", "Back"].includes(body.side))) return fail("Choose a size");

    await dbConnect();
    const saved = await Setting.findOne({ key: "custom" }).lean<any>();
    const card = added
      ? saved?.items?.find((i: any) => i.id === body.cardId)
      : (saved?.[tee ? "tee" : "mug"] ?? CUSTOM_DEFAULTS[tee ? "tee" : "mug"]);
    if (!card?.enabled) return fail("Not available right now", 409);
    if (!(width >= 1 && width <= (added ? card.maxCm : 40))) return fail("Invalid print size");

    const details = tee ? `${color}, size ${body.size}, ${body.side.toLowerCase()} print, about ${width} cm wide, placed ${place}${turned}` : `print about ${width} cm wide, placed ${place}${turned}`;
    const order = await Order.create({
      source: "whatsapp",
      customerName: name,
      customerPhone: phone,
      customerEmail: email,
      items: [{ productName: `${added ? `Custom ${card.name}` : tee ? "Custom DTF T-shirt" : "Custom mug"} (${details})`, quantity, price: card.price }],
      totalAmount: card.price * quantity, // the price comes from settings, never from the visitor
      note: String(body.text ?? "").trim() ? `Text to print: ${String(body.text).trim().slice(0, 48)}` : "",
    });
    await sendEmails(order);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return fail("Could not save your request", 500);
  }
}
