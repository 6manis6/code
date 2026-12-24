type SoldOrder = {
  createdAt: string | Date;
  status: string;
  paid?: boolean;
  totalAmount: number;
  items: { productId: string; productName: string; quantity: number }[];
};

// YYYY-MM-DD in Nepal, wherever the admin's computer is
const nepalDay = (date: string | Date) => new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });

// A sale is money in: paid or completed, and not cancelled. Dated by when it was ordered.
export function salesSummary(orders: SoldOrder[], now = new Date()) {
  const today = nepalDay(now);
  const sold = orders.filter((o) => o.status !== "cancelled" && (o.paid || o.status === "completed"));
  const sum = (list: SoldOrder[]) => list.reduce((total, o) => total + o.totalAmount, 0);
  const units = new Map<string, { name: string; quantity: number }>();
  for (const item of sold.flatMap((o) => o.items)) {
    const row = units.get(item.productId ?? item.productName) ?? { name: item.productName.replace(/ \([^)]*\)$/, ""), quantity: 0 };
    row.quantity += item.quantity;
    units.set(item.productId ?? item.productName, row);
  }
  return {
    today: sum(sold.filter((o) => nepalDay(o.createdAt) === today)),
    month: sum(sold.filter((o) => nepalDay(o.createdAt).slice(0, 7) === today.slice(0, 7))),
    best: Array.from(units.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 5),
  };
}
