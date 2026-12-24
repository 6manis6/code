import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { T } from "@/contexts/LanguageContext";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow px-4 py-20 text-center">
        <h1 className="text-3xl font-bold"><T>Page not found</T></h1>
        <p className="mt-4">
          <T>It may have been removed.</T> <Link href="/collections" className="underline"><T>See all products</T></Link>
        </p>
      </main>
      <Footer />
    </div>
  );
}
