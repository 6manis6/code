import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/ProductDetail";
import { getProduct, getProducts, getReviews } from "@/lib/catalog";
import { productJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };

// No loading.tsx here: it would send "200 OK" before a missing product can answer 404.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id);
  if (!product) notFound();
  const description = product.description.replace(/\s+/g, " ").trim().slice(0, 155);
  return { title: product.name, description, openGraph: { siteName: "Kurama Collections", images: [product.image] } };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).id);
  if (!product) notFound();
  // extras: the product still shows if these fail
  const [all, reviews] = await Promise.all([getProducts().catch(() => []), getReviews(product._id).catch(() => [])]);
  const related = all.filter((p) => p.category === product.category && p._id !== product._id).slice(0, 4);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd(product, reviews) }} />
      <ProductDetail key={product._id} product={product} related={related} reviews={reviews} />
    </>
  );
}
