import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Customer from "@/models/Customer";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Review from "@/models/Review";
import { offerEmail } from "@/lib/emails";
import { mailReady, sendMail } from "@/lib/notify";
import { nextOffer } from "@/lib/offers";
import { pullUnsubscribed, pushContact } from "@/lib/resend";
import { bonusEnabled, emailKey, unsubscribeToken } from "@/lib/signup";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Leaves room for codes and order emails in Resend's free 100 a day. Raise it on a paid plan.
const MOST_A_DAY = 40;

// Vercel calls this once a day (vercel.json), around 7 pm in Nepal.
export async function GET(request: NextRequest) {
  const { CRON_SECRET } = process.env;
  if (!CRON_SECRET || request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ success: false, error: "Not allowed" }, { status: 401 });
  }
  if (!mailReady() || !bonusEnabled()) return NextResponse.json({ success: false, error: "Email is not set up" }, { status: 503 });
  const started = Date.now();
  try {
    await dbConnect();
    for (const waiting of await Customer.find({ offersSynced: false }).limit(50)) await pushContact(waiting);
    await pullUnsubscribed();

    // shortcut: reads every order and product each day, fine for thousands; store the email key on orders past that
    const [people, orders, products, reviews] = await Promise.all([
      Customer.find({ offers: true }).lean<any[]>(),
      Order.find({ customerEmail: { $nin: ["", null] } }).select("customerEmail status createdAt deliveredAt items").lean<any[]>(),
      Product.find({ stock: { $gt: 0 } }).sort({ featured: -1, createdAt: -1 }).lean<any[]>(),
      Review.find().select("email productId").lean<any[]>(),
    ]);
    const ordersOf = new Map<string, any[]>();
    for (const order of orders) {
      const key = emailKey(order.customerEmail);
      if (key) ordersOf.set(key, [...(ordersOf.get(key) ?? []), order]);
    }

    let sent = 0;
    for (const person of people) {
      if (sent >= MOST_A_DAY || Date.now() - started > 40_000) break; // the rest get theirs tomorrow
      const offer = nextOffer(person, ordersOf.get(person.email) ?? [], reviews.filter((r) => r.email === person.email).map((r) => String(r.productId)));
      if (!offer) continue;

      const bought = products.filter((p) => offer.order?.items.some((i) => String(i.productId) === String(p._id)));
      const show = {
        bag: products.filter((p) => person.bag.includes(String(p._id))),
        review: bought,
        match: products.filter((p) => !bought.includes(p) && !bought.some((b) => b.category === p.category)),
        discount: products,
        custom: [],
        miss: products,
      }[offer.kind].slice(0, 4);
      if (offer.kind === "bag" && !show.length) continue; // all sold out

      // claimed before sending, and only while they still say yes, so nobody gets one twice or after unsubscribing
      const claim = await Customer.updateOne(
        { _id: person._id, offers: true, "offersSent.key": { $ne: offer.key } },
        { $push: { offersSent: { key: offer.key, at: new Date() } } },
      );
      if (!claim.modifiedCount) continue;
      try {
        await sendMail(person.email, offerEmail(offer.kind, person.firstName, show, unsubscribeToken(person.email), offer.order));
        sent++;
      } catch (error: any) {
        if (error?.rejected?.length) {
          console.error("Offer refused by the customer's mail service:", person._id); // only this address, so carry on
          continue;
        }
        await Customer.updateOne({ _id: person._id }, { $pull: { offersSent: { key: offer.key } } });
        throw error; // the mail service is down or full, so stop for today
      }
    }
    return NextResponse.json({ success: true, sent });
  } catch (error) {
    console.error("Offers job failed:", error);
    return NextResponse.json({ success: false, error: "Offers job failed" }, { status: 500 });
  }
}
