import { Schema, model, models } from "mongoose";

const CustomerSchema = new Schema(
  {
    email: { type: String, required: true, unique: true }, // the verified email key
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    passwordHash: { type: String, required: true },
    // offers by email: only ever true because they ticked the box
    offers: { type: Boolean, default: false },
    offersAt: Date, // when they last said yes or no
    offersSynced: { type: Boolean, default: true }, // false until Resend has the latest answer
    offersSent: [{ _id: false, key: String, at: Date }],
    // product ids left in the bag, kept only while offers is true
    bag: [String],
    bagAt: Date,
  },
  { timestamps: true },
);

export default models.Customer || model("Customer", CustomerSchema);
