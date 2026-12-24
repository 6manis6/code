import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import { returnStock, takeStock } from "@/lib/stock";
import { stepEmail } from "@/lib/emails";
import { notify } from "@/lib/notify";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await dbConnect();

    const order = await Order.findByIdAndDelete(id);

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 },
      );
    }

    // completed orders have left the shop, so deleting one as clean-up returns nothing
    if (!order.stockReturned && ["pending", "processing"].includes(order.status)) {
      await returnStock(order.items);
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to delete order" },
      { status: 500 },
    );
  }
}

const fail = (error: string, status: number) =>
  NextResponse.json({ success: false, error }, { status });

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await dbConnect();

    const { status, paid, note } = await request.json();
    const changes: Record<string, unknown> = {};
    if (typeof paid === "boolean") changes.paid = paid;
    if (typeof note === "string") changes.note = note.slice(0, 500);
    if (status !== undefined) {
      if (!Order.schema.path("status").options.enum.includes(status)) {
        return fail("Unknown status", 400);
      }
      changes.status = status;
      if (status === "completed" && !(await Order.exists({ _id: id, status }))) changes.deliveredAt = new Date();
    }

    // Each stock move is claimed in one update, so two clicks cannot move it twice.
    if (status === "cancelled") {
      const cancelled = await Order.findOneAndUpdate(
        { _id: id, status: { $ne: "cancelled" } },
        { stockReturned: true },
      );
      if (cancelled && !cancelled.stockReturned) await returnStock(cancelled.items);
    } else if (status !== undefined) {
      const reopened = await Order.findOneAndUpdate(
        { _id: id, stockReturned: true },
        { stockReturned: false },
      );
      if (reopened && !(await takeStock(reopened.items))) {
        await Order.updateOne({ _id: id }, { stockReturned: true });
        return fail("Not enough stock to reopen this order", 409);
      }
    }

    // the old copy comes back from the same write, so two clicks send one email
    const before = await Order.findByIdAndUpdate(id, changes, { runValidators: true });
    const order = before && (await Order.findById(id));

    if (!order) return fail("Order not found", 404);
    if (order.paid && !before.paid && order.status !== "cancelled") await notify(order.customerEmail, stepEmail(order, "paid"));
    if (order.status !== before.status) await notify(order.customerEmail, stepEmail(order, order.status));
    return NextResponse.json({ success: true, data: order });
  } catch {
    return fail("Failed to update order", 500);
  }
}
