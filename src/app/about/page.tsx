import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { T } from "@/contexts/LanguageContext";

export const metadata = {
  title: "About Us - T-shirt and Mug Printing in Jhapa",
  description: "Kurama Collections prints DTF T-shirts and custom mugs in Arjundhara-6, Jhapa, and delivers all over Nepal.",
};

const POINTS = [
  ["Your design", "Send your own artwork, photo or message for a T-shirt or mug."],
  ["Ready-made", "Pick from our printed T-shirts, mugs and collectibles."],
  ["All over Nepal", "Order on the site or on WhatsApp. We confirm the delivery charge with you."],
];

export default function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-grow px-4 pt-12">
        <h1 className="text-4xl font-bold"><T>Your design, printed in Nepal.</T></h1>
        <p className="mt-4 text-lg">
          <T>Kurama Collections is in Arjundhara-6, Jhapa. We do DTF T-shirt printing and custom mugs, and sell anime collectibles.</T>
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {POINTS.map(([title, text]) => (
            <div key={title} className="border border-neutral-200 p-5">
              <h2 className="font-bold"><T>{title}</T></h2>
              <p className="mt-2 text-sm text-neutral-600"><T>{text}</T></p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/design" className="bg-neutral-900 px-7 py-4 font-bold text-white"><T>Design your own</T></Link>
          <Link href="/contact" className="border border-neutral-900 px-7 py-4 font-bold"><T>Contact us</T></Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
