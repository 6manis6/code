import type { Metadata } from "next";
import Designer from "@/components/Designer";

type Props = { searchParams: Promise<{ type?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return (await searchParams).type === "mug"
    ? {
        title: "Custom Mug Printing in Nepal - Design Your Own",
        description: "Put your photo, name or design on a mug, preview it and order on WhatsApp. Delivery all over Nepal.",
        alternates: { canonical: "/design?type=mug" },
      }
    : {
        title: "Custom T-shirt Printing in Nepal - Design Your Own",
        description: "Upload your design, preview it on a DTF printed T-shirt and order on WhatsApp. Delivery all over Nepal.",
        alternates: { canonical: "/design" },
      };
}

export default function DesignPage() {
  return <Designer />;
}
