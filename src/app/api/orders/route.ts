import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Bonus from "@/models/Bonus";
import { rateLimit } from "@/lib/rateLimit";
import { newOrderEmail, receivedEmail } from "@/lib/emails";
import { notify, notifyShop } from "@/lib/notify";
import { returnStock, takeStock } from "@/lib/stock";
import { MAX_UNITS, PAYMENTS, SIZES, options, photosFor } from "@/lib/shop";
import { BONUS_RATE, SIGNUP_COOKIE, earlierOrderFilter, emailKey, phoneKey, signedUpEmail } from "@/lib/signup";

type IncomingOrderItem = {
  productId?: string;
  size?: string;
  color?: string;
  quantity?: number;
  price?: number;
};

// Takes the one bonus for this email and phone, or returns null if either may not have it.
async function claimBonus(request: NextRequest, customerEmail: string, customerPhone: string) {
  const email = signedUpEmail(request.cookies.get(SIGNUP_COOKIE)?.value);
  const phone = phoneKey(customerPhone);
  if (!email || email !== emailKey(customerEmail) || !phone) return null;
  if (await Order.exists(earlierOrderFilter(email, phone))) return null;
  try {
    // an older version allowed one bonus per IP; usually there is no such index left to drop
    await Bonus.collection.dropIndex("ip_1").catch(() => {});
    await Bonus.init(); // the unique indexes must exist before the first claim
    return await Bonus.create({ email, phone });
  } catch (error: any) {
    if (error?.code === 11000) return null;
    throw error;
  }
}

export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const orders = await Order.find({}).sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to fetch orders" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const body = await request.json();

    const customerName = body.customerName?.trim();
    const customerPhone = body.customerPhone?.trim();
    const customerEmail = body.customerEmail?.trim();
    const district = body.district?.trim();
    const city = body.city?.trim();
    const wardNumber = body.wardNumber?.trim();
    const chowk = body.chowk?.trim();
    const payment = String(body.payment);
    const incomingItems: IncomingOrderItem[] = Array.isArray(body.items)
      ? body.items
      : [];

    if (
      !customerName ||
      !customerPhone ||
      !customerEmail ||
      !district ||
      !city ||
      !wardNumber ||
      !chowk ||
      !Object.keys(PAYMENTS).includes(payment) ||
      incomingItems.length === 0
    ) {
      return NextResponse.json(
        { success: false, error: "Missing required order fields" },
        { status: 400 },
      );
    }

    // one address only: a comma list here would mail every name on it
    if (!emailKey(customerEmail)) {
      return NextResponse.json(
        { success: false, error: "Enter a valid email address" },
        { status: 400 },
      );
    }
    if (!phoneKey(customerPhone)) {
      return NextResponse.json(
        { success: false, error: "Enter a valid Nepal mobile number" },
        { status: 400 },
      );
    }
    // these are copied into the confirmation email
    if ([customerName, customerPhone, customerEmail, district, city, wardNumber, chowk].some((value) => value.length > 100)) {
      return NextResponse.json(
        { success: false, error: "One of the fields is too long" },
        { status: 400 },
      );
    }

    const productQuantities = new Map<string, number>();

    for (const item of incomingItems) {
      const productId = item.productId?.trim();
      item.productId = productId; // later steps look the product up by this same id
      const quantity = Number(item.quantity);

      if (
        !productId ||
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        (item.size && !SIZES.includes(item.size))
      ) {
        return NextResponse.json(
          { success: false, error: "Invalid order items" },
          { status: 400 },
        );
      }

      productQuantities.set(
        productId,
        (productQuantities.get(productId) || 0) + quantity,
      );
    }

    if (Array.from(productQuantities.values()).some((quantity) => quantity > MAX_UNITS)) {
      return NextResponse.json(
        { success: false, error: "For more than 20 of one item, message us on WhatsApp" },
        { status: 400 },
      );
    }

    const productIds = Array.from(productQuantities.keys());
    const products = await Product.find({ _id: { $in: productIds } }).lean();

    if (products.length !== productIds.length) {
      return NextResponse.json(
        { success: false, error: "Some products are no longer available" },
        { status: 400 },
      );
    }

    const productsById = new Map(
      products.map((product: any) => [String(product._id), product]),
    );

    // a product with colours must come with one of them, and only such a product may
    for (const item of incomingItems) {
      const product = productsById.get(String(item.productId)) as any;
      const names: string[] = (product?.colors ?? []).map((c: any) => c.name);
      if (names.length ? !names.includes(item.color ?? "") : item.color) {
        return NextResponse.json(
          { success: false, error: `Choose a colour for ${product?.name}` },
          { status: 400 },
        );
      }
      if (product.category === "clothing" && !item.size) {
        return NextResponse.json(
          { success: false, error: `Choose a size for ${product.name}` },
          { status: 400 },
        );
      }
      // the price is always ours; this only stops an order at a price the customer did not see
      if (item.price !== undefined && Number(item.price) !== Number(product.price)) {
        return NextResponse.json(
          { success: false, error: "A price has changed. Please check your bag and order again." },
          { status: 409 },
        );
      }
    }

    for (const [productId, quantity] of Array.from(
      productQuantities.entries(),
    )) {
      const product = productsById.get(productId);
      if (!product || Number(product.stock) < quantity) {
        return NextResponse.json(
          {
            success: false,
            error: `${product?.name || "Product"} has only ${Math.max(Number(product?.stock || 0), 0)} left in stock`,
          },
          { status: 400 },
        );
      }
    }

    const limited = await rateLimit(request.headers, "order", 10, 60);
    if (limited) return limited;

    const orderItems = incomingItems.map((item) => {
      const product = productsById.get(String(item.productId)) as any;
      return {
        productId: String(product._id),
        productName: `${product.name}${options(item.color, item.size)}`,
        productImage: photosFor(product, item.color)[0],
        quantity: Number(item.quantity),
        price: Number(product.price),
      };
    });

    const subtotal = orderItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0,
    );

    const stockItems = Array.from(productQuantities, ([productId, quantity]) => ({ productId, quantity }));
    if (!(await takeStock(stockItems))) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Stock changed while placing your order. Please review your cart and try again.",
        },
        { status: 409 },
      );
    }

    const bonus = await claimBonus(request, customerEmail, customerPhone).catch(async (error) => {
      await returnStock(stockItems);
      throw error;
    });
    const discount = bonus ? Math.round(subtotal * BONUS_RATE) : 0;
    const totalAmount = subtotal - discount;

    const order = await Order.create({
      customerName,
      customerPhone,
      customerEmail,
      district,
      city,
      wardNumber,
      chowk,
      items: orderItems,
      payment,
      discount,
      totalAmount,
      status: "pending",
    }).catch(async (error) => {
      await returnStock(stockItems); // no order, so nothing left the shelf
      if (bonus) await bonus.deleteOne(); // no order, so the bonus is still theirs
      throw error;
    });

    await Promise.all([
      notify(customerEmail, receivedEmail(order)),
      notifyShop(newOrderEmail(order, "order"), customerEmail),
    ]);

    return NextResponse.json({ success: true, data: order }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to create order" },
      { status: 500 },
    );
  }
}
