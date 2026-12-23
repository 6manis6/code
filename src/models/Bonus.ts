import { Schema, model, models } from "mongoose";

// One row per bonus ever given. The unique indexes are what stop a second one, even from two requests at once.
const BonusSchema = new Schema(
  {
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true, unique: true },
    ip: { type: String, required: true, unique: true }, // keyed hash, never the address itself
  },
  { timestamps: true },
);

export default models.Bonus || model("Bonus", BonusSchema);
