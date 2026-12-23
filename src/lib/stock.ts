// Server only: moving an order's items off and back onto the shelf.
import Product from "@/models/Product";

type Item = { productId: unknown; quantity: number };

export async function returnStock(items: Item[]) {
  for (const { productId, quantity } of items) {
    // a product deleted since the order was placed is simply skipped
    await Product.updateOne({ _id: productId }, { $inc: { stock: quantity } });
  }
}

// All or nothing: false when any item no longer has enough.
export async function takeStock(items: Item[]) {
  const taken: Item[] = [];
  for (const item of items) {
    const found = await Product.findOneAndUpdate(
      { _id: item.productId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
    );
    if (!found) {
      await returnStock(taken);
      return false;
    }
    taken.push(item);
  }
  return true;
}
