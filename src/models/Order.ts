import mongoose, { Schema, model, models } from "mongoose";

const OrderItemSchema = new Schema({
  productId: {
    type: Schema.Types.ObjectId,
    ref: "Product", // empty for a "design your own" item
  },
  productName: {
    type: String,
    required: true,
  },
  productImage: String,
  quantity: {
    type: Number,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
});

// A sale typed in from WhatsApp has only a name and phone for certain.
function fromSite(this: { source?: string }) {
  return this.source !== "whatsapp";
}

const OrderSchema = new Schema(
  {
    source: { type: String, enum: ["web", "whatsapp"], default: "web" },
    customerName: {
      type: String,
      required: true,
    },
    customerPhone: {
      type: String,
      required: true,
    },
    customerEmail: {
      type: String,
      required: fromSite,
    },
    district: {
      type: String,
      required: fromSite,
    },
    city: {
      type: String,
      required: fromSite,
    },
    wardNumber: {
      type: String,
      required: fromSite,
    },
    chowk: {
      type: String,
      required: fromSite,
    },
    items: [OrderItemSchema],
    payment: {
      type: String,
      enum: ["eSewa", "Bank transfer"],
    },
    discount: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "shipped", "completed", "cancelled"],
      default: "pending",
    },
    deliveredAt: Date,
    paid: { type: Boolean, default: false },
    note: { type: String, default: "", maxlength: 500 },
    // true once a cancel has put the items back on the shelf
    stockReturned: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  },
);

export default models.Order || model("Order", OrderSchema);
