import Home from "@/components/Home";
import { getProducts, getRatings } from "@/lib/catalog";
import { shopJsonLd } from "@/lib/seo";
import { WHATSAPP } from "@/lib/shop";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getProducts().catch(() => []); // the rest of the page still works
  const ratings = await getRatings().catch(() => [0, 0, 0, 0, 0]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: shopJsonLd(WHATSAPP) }} />
      <Home products={products.slice(0, 8)} ratings={ratings} />
    </>
  );
}
