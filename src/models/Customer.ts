import { Schema, model, models } from "mongoose";

const CustomerSchema = new Schema(
  {
    email: { type: String, required: true, unique: true }, // the verified email key
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

export default models.Customer || model("Customer", CustomerSchema);
