"use client";

import Link from "next/link";
import { LuPenLine, LuShoppingBag } from "react-icons/lu";
import { useCart } from "@/contexts/CartContext";
import { CATEGORIES } from "@/lib/shop";

export default function Header() {
  const { getTotalItems } = useCart();

  return (
    <>
      <p className="bg-neutral-900 text-white text-center text-[11px] tracking-widest py-1.5 px-2">
        DELIVERY ALL OVER NEPAL · PAY BY BANK TRANSFER
      </p>
      <header className="sticky top-0 z-50 bg-white border-b border-neutral-200">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 md:gap-x-8 lg:px-14 py-3">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold uppercase">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kc-small.png" alt="" className="h-10 w-10 rounded-full object-cover" />
            kurama.
          </Link>
          <nav
            aria-label="Shop"
            className="order-3 flex basis-full gap-6 overflow-x-auto whitespace-nowrap text-[13px] uppercase tracking-wide md:order-none md:basis-auto"
          >
            {CATEGORIES.slice(0, 3).map(({ id, label }) => (
              <Link key={id} href={`/collections?category=${id}`} className="py-1 hover:underline underline-offset-8">
                {label}
              </Link>
            ))}
            <Link href="/collections" className="py-1 hover:underline underline-offset-8">
              Shop all
            </Link>
          </nav>
          <Link
            href="/design"
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-3 py-2.5 text-[13px] font-semibold whitespace-nowrap text-white hover:bg-primary hover:text-neutral-900 sm:px-4"
          >
            <LuPenLine aria-hidden /> Design your own
          </Link>
          <Link href="/account" className="text-[13px] uppercase tracking-wide whitespace-nowrap">
            Account
          </Link>
          <Link href="/cart" aria-label={`Bag, ${getTotalItems()} items`} className="relative p-2 hover:text-primary">
            <LuShoppingBag className="h-[22px] w-[22px]" />
            {getTotalItems() > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-neutral-900">
                {getTotalItems()}
              </span>
            )}
          </Link>
        </div>
      </header>
    </>
  );
}
