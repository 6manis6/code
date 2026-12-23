import mongoose, { Schema, model, models } from "mongoose";

const OrderItemSchema = new Schema({
  productId: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  productName: {
    type: String,
    required: true,
  },
  productImage: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
});

const OrderSchema = new Schema(
  {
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
      required: true,
    },
    district: {
      type: String,
      required: true,
    },
    city: {
      type: String,
      required: true,
    },
    wardNumber: {
      type: String,
      required: true,
    },
    chowk: {
      type: String,
      required: true,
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
      enum: ["pending", "processing", "completed", "cancelled"],
      default: "pending",
    },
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
