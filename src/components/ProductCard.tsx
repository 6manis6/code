"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { LuRuler, LuShoppingBag, LuTruck } from "react-icons/lu";
import { Product } from "@/types";
import { useCart } from "@/contexts/CartContext";
import { maxUnits, money } from "@/lib/shop";
import { useLang } from "@/contexts/LanguageContext";

export const CARD_BUTTON =
  "mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 text-sm font-semibold text-white transition-colors hover:bg-primary hover:text-neutral-900";

// Shared layout for shop products and the "make your own" cards.
export function CardShell({ href, picture, title, price, note, action }: {
  href: string;
  picture: React.ReactNode;
  title: string;
  price: React.ReactNode;
  note?: React.ReactNode;
  action: React.ReactNode;
}) {
  const { t } = useLang();
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-shadow hover:shadow-md">
      <Link href={href} tabIndex={-1} aria-hidden className="relative block aspect-square overflow-hidden bg-neutral-100">
        {picture}
      </Link>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug">
          <Link href={href} className="hover:text-primary-dark">{title}</Link>
        </h3>
        <p className="mt-1 text-lg font-bold">{price}</p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
          <LuTruck aria-hidden className="flex-none" /> {t("All over Nepal")}
        </p>
        {note}
        <div className="mt-auto">{action}</div>
      </div>
    </div>
  );
}

export default function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { t } = useLang();
  const href = `/products/${product._id}`;

  const add = () => {
    if (addToCart(product)) toast.success(t("{name} added to bag", { name: product.name }));
    else toast.error(t("You can order up to {n} of this.", { n: maxUnits(product.stock) }));
  };

  return (
    <CardShell
      href={href}
      title={product.name}
      picture={
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
      }
      price={
        <>
          {money(product.price)}
          {product.originalPrice > product.price && (
            <s className="ml-2 text-sm font-normal text-neutral-500">{money(product.originalPrice)}</s>
          )}
        </>
      }
      note={
        product.stock > 0 && product.stock <= 5 && (
          <p className="text-xs text-red-700">{t("Only {n} left", { n: product.stock })}</p>
        )
      }
      action={
        product.stock === 0 ? (
          <p className="mt-2 py-2 text-center text-sm text-neutral-500">{t("Sold out")}</p>
        ) : product.category === "clothing" || product.colors?.length ? (
          <Link href={href} className={CARD_BUTTON}>
            <LuRuler aria-hidden /> {t(product.category === "clothing" ? "Choose size" : "Choose colour")}
          </Link>
        ) : (
          <button onClick={add} className={CARD_BUTTON}>
            <LuShoppingBag aria-hidden /> {t("Add to bag")}
          </button>
        )
      }
    />
  );
}

export function ProductSkeletons({ count = 8 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden className="animate-pulse rounded border border-neutral-200">
          <div className="aspect-square bg-neutral-100" />
          <div className="m-3 h-4 w-2/3 bg-neutral-100" />
          <div className="m-3 h-8 bg-neutral-100" />
        </div>
      ))}
    </>
  );
}
