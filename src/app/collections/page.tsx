"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import {
  LuCoffee,
  LuGamepad2,
  LuImagePlus,
  LuLayoutGrid,
  LuPenLine,
  LuSearch,
  LuShirt,
  LuToyBrick,
  LuWatch,
} from "react-icons/lu";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard, {
  CARD_BUTTON,
  CardShell,
  ProductSkeletons,
} from "@/components/ProductCard";
import { Product } from "@/types";
import { CATEGORIES, money } from "@/lib/shop";
import { useCustom } from "@/lib/useCustom";

const PAGE = 25;

const ICONS: Record<string, React.ElementType> = {
  "": LuLayoutGrid,
  clothing: LuShirt,
  mugs: LuCoffee,
  figures: LuToyBrick,
  accessories: LuWatch,
  game: LuGamepad2,
};

// "Make your own" cards, listed first in their category.
const CUSTOM = [
  { category: "mugs", name: "Create your own design mug", href: "/design?type=mug", key: "mug" as const, printAt: "left-[59%] top-[54%] text-neutral-900" },
  { category: "clothing", name: "Create your own design T-shirt", href: "/design", key: "tee" as const, printAt: "left-1/2 top-[48%] text-white" },
];

function CollectionsContent() {
  const router = useRouter();
  const settings = useCustom();
  const category = useSearchParams().get("category") || "";
  const [products, setProducts] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("");
  const [count, setCount] = useState(PAGE);

  useEffect(() => {
    axios
      .get("/api/products")
      .then((res) => setProducts(res.data.data))
      .catch(() => {
        setFailed(true);
        setProducts([]);
      });
  }, []);

  useEffect(() => {
    setSearch("");
    setCount(PAGE);
  }, [category]);

  const words = search.trim().toLowerCase();
  const matches = (products || []).filter(
    (p) =>
      (!category || p.category === category) &&
      `${p.name} ${p.description}`.toLowerCase().includes(words),
  );
  if (sort) {
    matches.sort((a, b) => (a.price - b.price) * (sort === "low" ? 1 : -1));
  }
  const custom = CUSTOM.filter(
    (c) => settings[c.key].enabled && (!category || c.category === category) && c.name.toLowerCase().includes(words),
  );
  const total = matches.length + custom.length;
  const title = CATEGORIES.find((c) => c.id === category)?.label || "Shop all";

  const shown = custom.length + Math.min(count, matches.length);
  const open = (id: string) =>
    router.push(id ? `/collections?category=${id}` : "/collections");

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow px-3 pt-4 lg:px-8">
        <div className="flex gap-6">
          <aside className="hidden w-48 flex-none lg:block">
            <h2 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Category</h2>
            {[{ id: "", label: "All" }, ...CATEGORIES].map((c) => {
              const Icon = ICONS[c.id];
              return (
                <button
                  key={c.id}
                  aria-pressed={category === c.id}
                  onClick={() => open(c.id)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-neutral-100 aria-pressed:bg-neutral-900 aria-pressed:text-white"
                >
                  <Icon aria-hidden className="h-4 w-4 flex-none" />
                  {c.label}
                </button>
              );
            })}
          </aside>

          <div className="min-w-0 flex-1">
            <label className="flex h-11 items-center gap-3 rounded-lg border border-neutral-300 px-3 focus-within:border-neutral-900">
              <LuSearch aria-hidden className="flex-none text-neutral-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCount(PAGE);
                }}
                placeholder="Search character, anime or product"
                aria-label="Search products"
                className="h-full min-w-0 flex-1 outline-none"
              />
            </label>

            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 lg:hidden">
              {[{ id: "", label: "All" }, ...CATEGORIES].map((c) => (
                <button
                  key={c.id}
                  aria-pressed={category === c.id}
                  onClick={() => open(c.id)}
                  className="flex-none rounded-full border border-neutral-300 px-4 py-2 text-sm aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="my-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold">{title}</h1>
              <p role="status" className="text-sm text-neutral-500">
                {!products
                  ? "Loading…"
                  : failed
                    ? "Could not load products. Please refresh."
                    : total === 0
                      ? "Nothing here yet. Try another category or name."
                      : `1-${shown} of ${total} ${total === 1 ? "result" : "results"}`}
              </p>
              </div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort"
                className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm"
              >
                <option value="">Sort by: Newest</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 lg:gap-4">
              {custom.map((c) => (
                <CardShell
                  key={c.name}
                  href={c.href}
                  title={c.name}
                  price={settings[c.key].price ? money(settings[c.key].price) : "Price on request"}
                  picture={
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img loading="lazy" decoding="async" src={settings[c.key].image} alt="" className="h-full w-full object-cover" />
                      <span aria-hidden className={`absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-dashed border-current ${c.printAt}`}>
                        <LuImagePlus className="h-6 w-6" />
                      </span>
                      <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-sm">
                        Customisable
                      </span>
                    </>
                  }
                  action={
                    <Link href={c.href} className={`${CARD_BUTTON} !bg-primary !text-neutral-900 hover:!bg-primary-dark`}>
                      <LuPenLine aria-hidden /> Create yours
                    </Link>
                  }
                />
              ))}
              {products ? (
                matches.slice(0, count).map((p) => <ProductCard key={p._id} product={p} />)
              ) : (
                <ProductSkeletons count={8} />
              )}
            </div>

            {matches.length > count && (
              <div className="pt-10 text-center">
                <button onClick={() => setCount(count + PAGE)} className="w-full rounded-full border border-neutral-300 px-16 py-3 text-sm font-semibold shadow-sm hover:bg-neutral-50 sm:w-auto">
                  Show more results
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function Collections() {
  return (
    <Suspense fallback={<p className="p-8 text-center">Loading…</p>}>
      <CollectionsContent />
    </Suspense>
  );
}
