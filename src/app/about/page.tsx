import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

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
        <h1 className="text-4xl font-bold">Your design, printed in Nepal.</h1>
        <p className="mt-4 text-lg">
          Kurama Collections is in Arjundhara-6, Jhapa. We do DTF T-shirt printing and custom mugs, and sell anime collectibles.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {POINTS.map(([title, text]) => (
            <div key={title} className="border border-neutral-200 p-5">
              <h2 className="font-bold">{title}</h2>
              <p className="mt-2 text-sm text-neutral-600">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/design" className="bg-neutral-900 px-7 py-4 font-bold text-white">Design your own</Link>
          <Link href="/contact" className="border border-neutral-900 px-7 py-4 font-bold">Contact us</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
