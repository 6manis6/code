import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import { returnStock, takeStock } from "@/lib/stock";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await dbConnect();

    const order = await Order.findByIdAndDelete(params.id);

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
  { params }: { params: { id: string } },
) {
  try {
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
    }

    // Each stock move is claimed in one update, so two clicks cannot move it twice.
    if (status === "cancelled") {
      const cancelled = await Order.findOneAndUpdate(
        { _id: params.id, status: { $ne: "cancelled" } },
        { stockReturned: true },
      );
      if (cancelled && !cancelled.stockReturned) await returnStock(cancelled.items);
    } else if (status !== undefined) {
      const reopened = await Order.findOneAndUpdate(
        { _id: params.id, stockReturned: true },
        { stockReturned: false },
      );
      if (reopened && !(await takeStock(reopened.items))) {
        await Order.updateOne({ _id: params.id }, { stockReturned: true });
        return fail("Not enough stock to reopen this order", 409);
      }
    }

    const order = await Order.findByIdAndUpdate(params.id, changes, {
      new: true,
      runValidators: true,
    });

    if (!order) return fail("Order not found", 404);
    return NextResponse.json({ success: true, data: order });
  } catch {
    return fail("Failed to update order", 500);
  }
}
