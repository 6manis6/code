import { Schema, model, models } from "mongoose";

const Card = { _id: false, enabled: Boolean, price: Number, image: String };

// One document holds the "design your own" settings.
const SettingSchema = new Schema({ key: { type: String, unique: true }, mug: Card, tee: Card });

export default models.Setting || model("Setting", SettingSchema);
