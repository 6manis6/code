import type { Metadata } from "next";
import Collections from "@/components/Collections";
import { getProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const SEO: Record<string, [title: string, description: string]> = {
  clothing: ["Printed and Custom T-shirts in Nepal", "Shop printed T-shirts or order your own DTF design. Delivery all over Nepal."],
  mugs: ["Printed and Custom Mugs in Nepal", "Shop printed mugs or put your own photo, name or design on one. Delivery all over Nepal."],
  figures: ["Anime Figures and Collectibles in Nepal", "Shop anime figures and collectibles online. Delivery all over Nepal."],
  accessories: ["Anime Accessories in Nepal", "Shop anime accessories online. Delivery all over Nepal."],
  game: ["Games in Nepal", "Shop games online. Delivery all over Nepal."],
};

type Props = { searchParams: Promise<{ category?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category = "" } = await searchParams;
  const known = Object.hasOwn(SEO, category);
  const [title, description] = known
    ? SEO[category]
    : ["Shop T-shirts, Mugs and Anime Merch in Nepal", "Shop printed T-shirts, mugs, anime figures and accessories. Delivery all over Nepal."];
  return { title, description, alternates: { canonical: known ? `/collections?category=${category}` : "/collections" } };
}

export default async function CollectionsPage() {
  return <Collections products={await getProducts().catch(() => null)} />;
}
