import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { POSTS } from "@/lib/blog";
import { T } from "@/contexts/LanguageContext";

export const metadata: Metadata = {
  title: "Blog - DTF and Mug Printing in Nepal",
  description: "Guides on DTF T-shirt printing, custom mugs and preparing your design.",
};

export default function Blog() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow w-full max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8"><T>Blog</T></h1>
        <ul className="space-y-8">
          {POSTS.map((post) => (
            <li key={post.slug}>
              <Link href={`/blog/${post.slug}`} className="text-2xl font-bold hover:underline">
                {post.title}
              </Link>
              <p className="mt-2 text-neutral-600">{post.description}</p>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
