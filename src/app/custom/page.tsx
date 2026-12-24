import type { Metadata } from "next";
import CustomRequest from "@/components/CustomRequest";

export const metadata: Metadata = {
  title: "Custom Printing in Nepal - Ask for Anything",
  description: "Tell us what you want printed and how many. We reply with a price on WhatsApp. Delivery all over Nepal.",
  alternates: { canonical: "/custom" },
};

export default function CustomPage() {
  return <CustomRequest />;
}
