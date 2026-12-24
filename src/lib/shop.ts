// Shop settings and helpers used by both pages and API routes.

// Fill in: country code and number with no "+" (97798XXXXXXXX). Empty = WhatsApp asks who to send to.
export const WHATSAPP = "9779815914361";
// Fill in the public payment details. Empty = the customer gets them on WhatsApp.
export const PAYMENTS = { "Bank transfer": "" } as const;

// Most of one product in one online order, so a fake order cannot empty the shelf. Bigger jobs go through WhatsApp.
export const MAX_UNITS = 20;
export const maxUnits = (stock = 0) => Math.min(stock, MAX_UNITS);

export const SIZES = ["S", "M", "L", "XL", "XXL"];

// To add a category: add it here and to the list in models/Product.ts.
export const CATEGORIES = [
  { id: "clothing", label: "T-shirts" },
  { id: "mugs", label: "Mugs" },
  { id: "figures", label: "Collectibles" },
  { id: "accessories", label: "Accessories" },
  { id: "game", label: "Games" },
];

// " (Black, M)", or nothing when there is no choice to show
export const options = (color?: string, size?: string) => {
  const chosen = [color, size].filter(Boolean).join(", ");
  return chosen ? ` (${chosen})` : "";
};

// The photos to show: the chosen colour's, else the main photo and the extras.
export const photosFor = (
  product: { image: string; images?: string[]; colors?: { name: string; images: string[] }[] },
  color?: string,
) => {
  const own = product.colors?.find((c) => c.name === color)?.images;
  return own?.length ? own : [product.image, ...(product.images ?? [])];
};

export const money = (amount: number) =>
  `NPR ${amount.toLocaleString("en-IN")}`;

// Chat with a customer: Nepal mobiles are typed without the 977 country code.
export const customerWhatsApp = (phone: string, text: string) => {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${/^9\d{9}$/.test(digits) ? `977${digits}` : digits}?text=${encodeURIComponent(text)}`;
};

export const whatsappLink = (lines: string[]) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
