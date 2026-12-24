// Database reads for server pages.
import { cache } from "react";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/mongodb";
import ProductModel from "@/models/Product";
import Review from "@/models/Review";
import type { Product } from "@/types";

// ids and dates become text, so the result can be handed to client components
const plain = (data: unknown) => JSON.parse(JSON.stringify(data));

export async function getProducts(): Promise<Product[]> {
  await dbConnect();
  return plain(await ProductModel.find().sort({ createdAt: -1 }).lean());
}

// cached per request: the page and its metadata both ask for it
export const getProduct = cache(async (id: string): Promise<Product | null> => {
  if (!isValidObjectId(id)) return null;
  await dbConnect();
  return plain(await ProductModel.findById(id).lean());
});

export async function getReviews(productId: string) {
  await dbConnect();
  return plain(
    await Review.find({ productId, approved: true }).select("name rating text createdAt").sort({ createdAt: -1 }).limit(50).lean(),
  );
}

// how many approved reviews gave 1 to 5 stars, in that order
export async function getRatings(): Promise<number[]> {
  await dbConnect();
  const rows = await Review.aggregate([{ $match: { approved: true } }, { $group: { _id: "$rating", count: { $sum: 1 } } }]);
  return [1, 2, 3, 4, 5].map((stars) => rows.find((r) => r._id === stars)?.count ?? 0);
}
