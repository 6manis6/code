import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Customer from "@/models/Customer";
import Order from "@/models/Order";
import { emailKey, phoneKey } from "@/lib/signup";

export const dynamic = "force-dynamic";

// Admin only (see middleware). Everyone with an account or an order, joined by email, or by phone when there is no email.
export async function GET() {
  try {
    await dbConnect();
    const [accounts, orders] = await Promise.all([
      Customer.find().select("email firstName lastName offers createdAt").sort({ createdAt: -1 }).lean<any[]>(),
      Order.find().select("customerName customerEmail customerPhone status paid totalAmount createdAt").sort({ createdAt: -1 }).lean<any[]>(),
    ]);
    const rows = new Map<string, any>();
    for (const a of accounts) {
      rows.set(a.email, { id: a.email, name: `${a.firstName} ${a.lastName}`, email: a.email, phone: "", account: true, offers: Boolean(a.offers), orders: 0, spent: 0, last: a.createdAt });
    }
    for (const o of orders) {
      const id = emailKey(o.customerEmail) ?? phoneKey(o.customerPhone) ?? o.customerPhone;
      const row = rows.get(id) ?? { id, name: o.customerName, email: o.customerEmail ?? "", phone: "", account: false, offers: false, orders: 0, spent: 0, last: o.createdAt };
      row.phone ||= o.customerPhone;
      if (o.createdAt > row.last) row.last = o.createdAt;
      if (o.status !== "cancelled") {
        row.orders++;
        if (o.paid || o.status === "completed") row.spent += o.totalAmount; // counted the same way as sales
      }
      rows.set(id, row);
    }
    return NextResponse.json({ success: true, data: Array.from(rows.values()).sort((a, b) => b.last - a.last) });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch customers" }, { status: 500 });
  }
}
