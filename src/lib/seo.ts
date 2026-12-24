import type { Product } from "@/types";

// Static pages read this during the build, so set SITE_URL before building.
export const SITE_URL =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3000";

// Price, stock and stars for Google, as text that is safe inside a <script> tag.
export function productJsonLd(product: Product, reviews: { rating: number }[]) {
  const url = new URL(`/products/${product._id}`, SITE_URL).href;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: [product.image, ...(product.images ?? [])].map((src) => new URL(src, SITE_URL).href),
    offers: {
      "@type": "Offer",
      url,
      price: product.price,
      priceCurrency: "NPR",
      availability: `https://schema.org/${product.stock > 0 ? "InStock" : "OutOfStock"}`,
    },
    // shortcut: counts only the reviews shown (newest 50), use a database average past that
    ...(reviews.length > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)),
        reviewCount: reviews.length,
      },
    }),
  }).replace(/</g, "\\u003c");
}

// The shop itself for Google. Keep the name, address and phone the same as on the Google Business Profile.
export const shopJsonLd = (phone: string) =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": new URL("/#shop", SITE_URL).href,
    name: "Kurama Collections",
    url: SITE_URL,
    logo: new URL("/kc.png", SITE_URL).href,
    image: new URL("/shop/hero.jpg", SITE_URL).href,
    telephone: `+${phone}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Arjundhara-6",
      addressLocality: "Arjundhara",
      addressRegion: "Jhapa",
      addressCountry: "NP",
    },
    areaServed: { "@type": "Country", name: "Nepal" },
  });
