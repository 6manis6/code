import { Schema, model, models } from "mongoose";

const SignupCodeSchema = new Schema({
  email: { type: String, required: true, unique: true },
  ip: { type: String, required: true, index: true },
  codeHash: String,
  codeExpires: Date,
  tries: Number,
  sends: Number,
  sentAt: Date,
  createdAt: { type: Date, expires: 86400 }, // send limits reset a day after the first code
});

export default models.SignupCode || model("SignupCode", SignupCodeSchema);
