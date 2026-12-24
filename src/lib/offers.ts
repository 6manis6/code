// Which marketing email, if any, a customer who said yes should get today. No database here, so the rules can be tested.
const DAY = 86_400_000;

export type OfferKind = "bag" | "review" | "match" | "discount" | "custom" | "miss";
type Past = { _id: unknown; status: string; createdAt: Date; deliveredAt?: Date; items: { productId?: unknown }[] };
type Person = { createdAt: Date; bag?: string[]; bagAt?: Date; offersSent?: { key: string; at: Date }[] };

// reviewed: product ids this customer has already reviewed
export function nextOffer(person: Person, orders: Past[], reviewed: string[], now = new Date()): { kind: OfferKind; key: string; order?: Past } | null {
  const days = (date: Date) => (now.getTime() - new Date(date).getTime()) / DAY;
  const sent = person.offersSent ?? [];
  // the job runs at a slightly different minute each day, so a little under 3 full days counts as 3
  if (sent.some((s) => days(s.at) < 2.9) || sent.filter((s) => days(s.at) < 30).length >= 6) return null;
  if (orders.some((o) => ["pending", "processing", "shipped"].includes(o.status))) return null;

  const fresh = (kind: OfferKind, id?: unknown, order?: Past) => {
    const key = id === undefined ? kind : `${kind}:${id}`;
    return sent.some((s) => s.key === key) ? null : { kind, key, order };
  };
  const { bag, bagAt } = person;
  if (bag?.length && bagAt && days(bagAt) >= 1 && days(bagAt) < 4 && !orders.some((o) => new Date(o.createdAt) > new Date(bagAt))) {
    const recent = sent.some((s) => s.key.startsWith("bag:") && days(s.at) < 30);
    const offer = !recent && fresh("bag", new Date(bagAt).getTime());
    if (offer) return offer;
  }

  // each email has a window, so someone who says yes late does not get old ones
  const delivered = orders
    .filter((o) => o.status === "completed" && o.deliveredAt)
    .sort((a, b) => new Date(b.deliveredAt!).getTime() - new Date(a.deliveredAt!).getTime())[0];
  if (delivered) {
    const age = days(delivered.deliveredAt!);
    const unreviewed = delivered.items.some((i) => i.productId && !reviewed.includes(String(i.productId)));
    const offer =
      (age >= 5 && age < 12 && unreviewed && fresh("review", delivered._id, delivered)) ||
      (age >= 30 && age < 40 && fresh("match", delivered._id, delivered));
    if (offer) return offer;
  }
  if (!orders.length) {
    const age = days(person.createdAt);
    if (age >= 2 && age < 7) return fresh("discount");
    if (age >= 7 && age < 14) return fresh("custom");
    return null;
  }
  const last = Math.min(...orders.map((o) => days(o.createdAt)));
  return last >= 90 && orders.some((o) => o.status === "completed") ? fresh("miss") : null;
}
