import { Schema, model, models } from "mongoose";

const Card = { _id: false, enabled: Boolean, price: Number, image: String, info: String };

const Item = { _id: false, id: String, name: String, enabled: Boolean, price: Number, image: String, info: String, maxCm: Number };

// One document holds the "design your own" settings.
const SettingSchema = new Schema({ key: { type: String, unique: true }, mug: Card, tee: Card, items: [Item] });

export default models.Setting || model("Setting", SettingSchema);
