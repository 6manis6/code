import type { MetadataRoute } from "next";
import { POSTS } from "@/lib/blog";
import { getProducts } from "@/lib/catalog";
import { SITE_URL } from "@/lib/seo";
import { CATEGORIES } from "@/lib/shop";

export const dynamic = "force-dynamic";

// A database failure answers 500 on purpose: Google retries, instead of seeing every product gone.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();
  return [
    "/",
    "/collections",
    ...CATEGORIES.filter(({ id }) => products.some((p) => p.category === id)).map(({ id }) => `/collections?category=${id}`),
    "/design",
    "/design?type=mug",
    "/custom",
    ...products.map((p) => `/products/${p._id}`),
    "/blog",
    ...POSTS.map(({ slug }) => `/blog/${slug}`),
    "/about",
    "/contact",
    "/policies",
  ].map((path) => ({ url: new URL(path, SITE_URL).href }));
}
