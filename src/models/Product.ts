import mongoose, { Schema, model, models } from "mongoose";

const ProductSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    originalPrice: {
      type: Number,
      required: true,
    },
    category: {
      type: String,
      enum: ["clothing", "mugs", "figures", "accessories", "game"],
      required: true,
    },
    image: {
      type: String,
      required: true,
    },
    // extra photos, and photos per colour; `image` stays the main one
    images: [String],
    colors: [{ _id: false, name: { type: String, required: true }, images: [String] }],
    stock: {
      type: Number,
      default: 0,
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

if (mongoose.models.Product) {
  delete mongoose.models.Product;
}

export default model("Product", ProductSchema);
