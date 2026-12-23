import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { POSTS } from "@/lib/blog";

type Props = { params: { slug: string } };

const find = (slug: string) => POSTS.find((post) => post.slug === slug);

export const generateStaticParams = () => POSTS.map(({ slug }) => ({ slug }));

export function generateMetadata({ params }: Props): Metadata {
  const post = find(params.slug);
  return post
    ? { title: `${post.title} | Kurama Collections`, description: post.description }
    : {};
}

export default function BlogPost({ params }: Props) {
  const post = find(params.slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow w-full max-w-3xl mx-auto px-4 py-12">
        <article>
          <h1 className="text-4xl font-bold mb-8">{post.title}</h1>
          {post.sections.map(([heading, text]) => (
            <section key={heading} className="mb-6">
              <h2 className="text-2xl font-bold mb-2">{heading}</h2>
              <p className="text-neutral-700 whitespace-pre-line">{text}</p>
            </section>
          ))}
        </article>
        <p className="mt-10">
          <Link href="/design" className="font-bold underline">Design your own</Link>
          {" "}· We deliver all over Nepal.
        </p>
      </main>
      <Footer />
    </div>
  );
}
