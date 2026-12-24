import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { T } from "@/contexts/LanguageContext";

export const metadata = {
  title: "Delivery, returns and privacy",
  description: "How delivery in Nepal, bank transfer, returns and your privacy work at Kurama Collections.",
};

// DRAFT business rules: the owner must confirm these before launch (see TODO.md).
const SECTIONS = [
  ["delivery", "Delivery and payment", [
    "We deliver all over Nepal. We confirm the delivery charge and expected date with you on WhatsApp before you pay.",
    "Payment is by bank transfer. Please do not send money until we have confirmed your order.",
  ]],
  ["returns", "Returns and refunds", [
    "If your item arrives damaged, misprinted or different from what you ordered, message us on WhatsApp with a photo as soon as it arrives. We will replace it or refund you.",
    "Items made with your own design are made only for you, so we cannot take them back for a change of mind. Please check your design and size before confirming.",
  ]],
  ["privacy", "Privacy", [
    "When you order we keep your name, phone number, email, address and what you bought, so we can make and deliver it. Messages from the contact form are kept so we can reply.",
    "If you sign in or claim the signup discount we keep your email and a scrambled form of your internet address, to stop repeat discounts. Your bag is saved in your own browser, and a cookie keeps you signed in.",
    "If you ask for offers by email, we also keep which products are in your bag, so we can remind you. Every offer email has a link to stop them.",
    "We use email and hosting services to run the shop. We do not sell your details. Message us to see or delete what we hold about you.",
  ]],
] as const;

export default function Policies() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-grow px-4 pt-12">
        <h1 className="text-4xl font-bold"><T>Delivery, returns and privacy</T></h1>
        {SECTIONS.map(([id, title, paragraphs]) => (
          <section key={id} id={id} className="mt-10 scroll-mt-28">
            <h2 className="text-xl font-bold"><T>{title}</T></h2>
            {paragraphs.map((p) => <p key={p} className="mt-3 text-neutral-700"><T>{p}</T></p>)}
          </section>
        ))}
        <p className="mt-10"><T>Questions?</T> <Link href="/contact" className="underline"><T>Contact us</T></Link></p>
      </main>
      <Footer />
    </div>
  );
}
