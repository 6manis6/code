import { Schema, model, models } from "mongoose";

const ReviewSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    email: { type: String, required: true }, // the verified login; never sent to the shop
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, default: "", maxlength: 500 },
    approved: { type: Boolean, default: false },
  },
  { timestamps: true },
);
ReviewSchema.index({ productId: 1, email: 1 }, { unique: true });

export default models.Review || model("Review", ReviewSchema);
