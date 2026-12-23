"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import HeroBanner from "@/components/HeroBanner";
import ProductCard, { ProductSkeletons } from "@/components/ProductCard";
import { Product } from "@/types";

const DOORS = [
  { href: "/collections?category=clothing", title: "T-shirts", sub: "Ready-made or your own design", image: "/shop/hero.jpg" },
  { href: "/collections?category=mugs", title: "Mugs", sub: "Ready-made or your own design", image: "/shop/mugs.jpg" },
  { href: "/collections?category=figures", title: "Collectibles", sub: "Figures and more", image: "/shop/collectibles.jpg" },
];

const CTA =
  "inline-flex min-h-[64px] w-full items-center justify-between gap-10 border px-7 text-[17px] font-bold sm:w-auto sm:min-w-[240px]";

export default function Home() {
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    axios
      .get("/api/products")
      .then((res) => setProducts(res.data.data.slice(0, 8)))
      .catch(() => setProducts([]));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow">
        <HeroBanner>
          <section className="relative flex flex-col bg-[#f2eeeb] lg:flex-row-reverse lg:h-[calc(100svh-93px)] lg:min-h-[560px]">
            <a
              href="#categories"
              aria-label="Scroll down"
              className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-semibold uppercase tracking-widest lg:flex"
            >
              <span className="flex h-10 w-6 justify-center rounded-full border-2 border-neutral-900 pt-1.5">
                <span className="h-2 w-1 rounded-full bg-neutral-900 motion-safe:animate-bounce" />
              </span>
              Scroll
            </a>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/shop/hero.jpg"
              alt="Person wearing a printed T-shirt"
              className="aspect-square w-full object-cover lg:aspect-auto lg:w-[55%]"
            />
            <div className="flex flex-1 flex-col items-start justify-center gap-6 bg-white px-4 py-10 lg:bg-transparent lg:px-14">
              <h1 className="text-5xl font-bold leading-none tracking-tight xl:text-7xl">
                Order your
                <br />
                own design.
              </h1>
              <p className="text-lg">Or pick one that is ready to go.</p>
              <div className="flex w-full flex-wrap gap-3">
                <Link href="/design" className={`${CTA} border-neutral-900 bg-neutral-900 text-white hover:bg-primary hover:border-primary hover:text-neutral-900`}>
                  Design your own <span aria-hidden>→</span>
                </Link>
                <Link href="/collections?category=clothing" className={`${CTA} border-neutral-900 hover:bg-neutral-900 hover:text-white`}>
                  Shop ready-made <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
          </section>
        </HeroBanner>

        <p className="px-4 py-11 text-center text-sm uppercase tracking-wide">
          <b>Delivery all over Nepal</b> • bank transfer •{" "}
          <b>Order on WhatsApp</b>
        </p>

        <section id="categories" className="scroll-mt-28 px-4 lg:px-14">
          <h2 className="mb-7 text-2xl font-bold">Shop by category</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {DOORS.map((door) => (
              <Link key={door.href} href={door.href} className="group relative block aspect-square overflow-hidden bg-neutral-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={door.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 px-4 pb-4 pt-16 text-white">
                  <span>
                    <b className="block text-lg">{door.title}</b>
                    <span className="text-sm">{door.sub}</span>
                  </span>
                  <span aria-hidden className="text-2xl">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {(!products || products.length > 0) && (
          <section className="px-4 pt-24 lg:px-14">
            <div className="mb-7 flex items-end justify-between">
              <h2 className="text-2xl font-bold">New arrivals</h2>
              <Link href="/collections" className="text-sm font-semibold underline underline-offset-4">
                View all
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4 lg:gap-x-5">
              {products ? (
                products.map((p) => <ProductCard key={p._id} product={p} />)
              ) : (
                <ProductSkeletons count={4} />
              )}
            </div>
          </section>
        )}

        <section className="mt-24 flex flex-col items-start gap-6 bg-neutral-900 px-4 py-20 text-white lg:px-14">
          <h2 className="text-4xl font-bold lg:text-5xl">Printing for a whole crew?</h2>
          <p>Colleges, clubs and events.</p>
          <Link href="/contact" className={`${CTA} border-primary bg-primary text-neutral-900 hover:bg-white hover:border-white`}>
            Get a bulk quote <span aria-hidden>→</span>
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
