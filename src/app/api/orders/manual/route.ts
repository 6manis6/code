import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { takeStock, returnStock } from "@/lib/stock";
import { SIZES, options, photosFor } from "@/lib/shop";

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

// A sale agreed on WhatsApp, typed in by admin, so stock and sales totals stay right.
export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const body = await request.json();
    const name = String(body.customerName ?? "").trim();
    const phone = String(body.customerPhone ?? "").trim();
    const lines: any[] = Array.isArray(body.items) ? body.items : [];
    if (!name || !phone || !lines.length) return fail("Name, phone and one item are needed");

    const items = [];
    for (const line of lines) {
      const quantity = Number(line.quantity);
      const product = await Product.findById(line.productId).lean<any>();
      if (!product || !Number.isInteger(quantity) || quantity <= 0) return fail("Invalid order items");
      const colors: string[] = (product.colors ?? []).map((c: any) => c.name);
      if (colors.length ? !colors.includes(line.color) : line.color) return fail(`Choose a colour for ${product.name}`);
      if (line.size && !SIZES.includes(line.size)) return fail("Invalid size");
      items.push({
        productId: String(product._id),
        productName: `${product.name}${options(line.color, line.size)}`,
        productImage: photosFor(product, line.color)[0],
        quantity,
        price: Number(product.price),
      });
    }

    const listed = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const total = body.total === undefined || body.total === "" ? listed : Number(body.total);
    if (!Number.isFinite(total) || total < 0) return fail("Invalid total");
    if (!(await takeStock(items))) return fail("Not enough stock", 409);

    try {
      const order = await Order.create({
        source: "whatsapp",
        customerName: name,
        customerPhone: phone,
        customerEmail: String(body.customerEmail ?? "").trim(),
        chowk: String(body.address ?? "").trim(),
        items,
        totalAmount: total,
        paid: body.paid === true,
        note: String(body.note ?? "").slice(0, 500),
        status: "processing",
      });
      return NextResponse.json({ success: true, data: order }, { status: 201 });
    } catch (error) {
      await returnStock(items); // no order, so nothing left the shelf
      throw error;
    }
  } catch {
    return fail("Failed to add order", 500);
  }
}
