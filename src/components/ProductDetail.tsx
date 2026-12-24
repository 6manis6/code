"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import Reviews, { Review } from "@/components/Reviews";
import { Product } from "@/types";
import { useCart } from "@/contexts/CartContext";
import { useCustom } from "@/lib/useCustom";
import { CATEGORIES, SIZES, maxUnits, money, options, photosFor, whatsappLink } from "@/lib/shop";
import { useLang } from "@/contexts/LanguageContext";

export default function ProductDetail({ product, related, reviews }: { product: Product; related: Product[]; reviews: Review[] }) {
  const router = useRouter();
  const custom = useCustom();
  const { t } = useLang();
  const { addToCart } = useCart();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [photo, setPhoto] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  const needsSize = product.category === "clothing";

  // Returns false and shows why if the choice is incomplete.
  const valid = () => {
    const message = product.colors?.length && !color ? "Choose a colour." : needsSize && !size ? "Choose a size." : "";
    setError(message);
    return !message;
  };

  const add = () => {
    if (!valid()) return false;
    if (!addToCart(product, quantity, needsSize ? size : undefined, color || undefined)) {
      setError(t("You can order up to {n} of this.", { n: maxUnits(product.stock) }));
      return false;
    }
    return true;
  };

  const orderOnWhatsApp = () => {
    if (!valid()) return;
    window.open(
      whatsappLink([
        "Hi Kurama, I want to order:",
        `- ${product.name}${options(color, needsSize ? size : "")} x ${quantity}: ${money(product.price * quantity)}`,
        `${window.location.origin}/products/${product._id}`,
      ]),
      "_blank",
      "noopener",
    );
  };

  const photos = photosFor(product, color);

  const category = CATEGORIES.find((c) => c.id === product.category);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow px-4 pt-7 lg:px-14">
        <div className="mx-auto grid max-w-5xl items-start gap-10 md:grid-cols-2">
          <div className="min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[photo] ?? photos[0]} alt={`${product.name} ${color}`.trim()} className="aspect-square w-full bg-neutral-100 object-cover" />
            {photos.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {photos.map((src, i) => (
                  <button key={src + i} type="button" onClick={() => setPhoto(i)} aria-label={t("Photo {n}", { n: i + 1 })} aria-pressed={photo === i} className="h-16 w-16 shrink-0 border-2 border-transparent aria-pressed:border-neutral-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy" decoding="async" src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <Link href={`/collections?category=${product.category}`} className="text-sm uppercase text-neutral-500">
              {category && t(category.label)}
            </Link>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <p className="text-lg">
              {money(product.price)}
              {product.originalPrice > product.price && (
                <s className="ml-3 text-neutral-500">{money(product.originalPrice)}</s>
              )}
            </p>
            {((needsSize && custom.tee.enabled) || (product.category === "mugs" && custom.mug.enabled)) && (
              <Link href={needsSize ? "/design" : "/design?type=mug"} className="flex min-h-[52px] items-center justify-center border-2 border-neutral-900 px-4 font-bold hover:bg-neutral-900 hover:text-white">
                {t(needsSize ? "Create your own design T-shirt" : "Create your own design mug")}
              </Link>
            )}

            {product.stock === 0 ? (
              <p className="font-bold">{t("Sold out")}</p>
            ) : (
              <>
                {!!product.colors?.length && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">{t("Colour")}{color && `: ${t(color)}`}</legend>
                    <div className="flex flex-wrap gap-2">
                      {product.colors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          aria-pressed={color === c.name}
                          onClick={() => {
                            setColor(c.name);
                            setPhoto(0);
                            setError("");
                          }}
                          className="h-11 border border-neutral-300 px-4 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
                        >
                          {t(c.name)}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}
                {needsSize && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">{t("Size")}</legend>
                    <div className="flex flex-wrap gap-2">
                      {SIZES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={size === s}
                          onClick={() => {
                            setSize(s);
                            setError("");
                          }}
                          className="h-11 min-w-[48px] border border-neutral-300 px-3 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}
                <label className="text-sm font-semibold">
                  {t("Quantity")}
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="ml-3 h-11 border border-neutral-300 bg-white px-3 font-normal"
                  >
                    {Array.from({ length: maxUnits(product.stock) }, (_, i) => (
                      <option key={i + 1}>{i + 1}</option>
                    ))}
                  </select>
                </label>
                <p role="alert" className="text-sm text-red-700 empty:hidden">{t(error)}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    onClick={() => add() && toast.success(t("{name} added to bag", { name: product.name }))}
                    className="min-h-[56px] border border-neutral-900 font-bold hover:bg-neutral-900 hover:text-white"
                  >
                    {t("Add to bag")}
                  </button>
                  <button onClick={() => add() && router.push("/cart?checkout=1")} className="min-h-[56px] border border-neutral-900 bg-neutral-900 font-bold text-white hover:border-primary hover:bg-primary hover:text-neutral-900">
                    {t("Buy now")}
                  </button>
                </div>
                <button onClick={orderOnWhatsApp} className="min-h-[52px] border border-neutral-300 font-semibold hover:border-neutral-900">
                  {t("Order on WhatsApp")}
                </button>
              </>
            )}

            <details open className="border-y border-neutral-900 py-4">
              <summary className="cursor-pointer text-lg font-bold">{t("Details")}</summary>
              <p className="whitespace-pre-line pt-3">{product.description}</p>
            </details>
            <details className="border-b border-neutral-900 pb-4">
              <summary className="cursor-pointer text-lg font-bold">{t("Delivery and payment")}</summary>
              <p className="pt-3">
                {t("We deliver all over Nepal and confirm the delivery charge with you. Pay by bank transfer.")}
              </p>
            </details>
          </div>
        </div>

        <Reviews productId={product._id} reviews={reviews} />

        {related.length > 0 && (
          <section className="pt-24">
            <h2 className="mb-7 text-2xl font-bold">{t("You may also like")}</h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4 lg:gap-x-5">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
