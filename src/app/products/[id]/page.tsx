"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import Reviews from "@/components/Reviews";
import { Product } from "@/types";
import { useCart } from "@/contexts/CartContext";
import { useCustom } from "@/lib/useCustom";
import { CATEGORIES, SIZES, money, options, photosFor, whatsappLink } from "@/lib/shop";

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const custom = useCustom();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [failed, setFailed] = useState(false);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [photo, setPhoto] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get(`/api/products/${id}`)
      .then(async (res) => {
        const found: Product = res.data.data;
        setProduct(found);
        const all = await axios.get("/api/products");
        setRelated(
          all.data.data
            .filter((p: Product) => p.category === found.category && p._id !== found._id)
            .slice(0, 4),
        );
      })
      .catch(() => setFailed(true));
  }, [id]);

  const needsSize = product?.category === "clothing";

  // Returns false and shows why if the choice is incomplete.
  const valid = () => {
    const message = product?.colors?.length && !color ? "Choose a colour." : needsSize && !size ? "Choose a size." : "";
    setError(message);
    return !message;
  };

  const add = () => {
    if (!product || !valid()) return false;
    if (!addToCart(product, quantity, needsSize ? size : undefined, color || undefined)) {
      setError(`Only ${product.stock} in stock.`);
      return false;
    }
    return true;
  };

  const orderOnWhatsApp = () => {
    if (!product || !valid()) return;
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

  const photos = product ? photosFor(product, color) : [];

  const category = CATEGORIES.find((c) => c.id === product?.category);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow px-4 pt-7 lg:px-14">
        {failed ? (
          <p className="py-20 text-center">
            We could not load this product. <Link href="/collections" className="underline">See all products</Link>
          </p>
        ) : !product ? (
          <div aria-label="Loading" className="mx-auto grid max-w-5xl animate-pulse gap-10 md:grid-cols-2">
            <div className="aspect-square bg-neutral-100" />
            <div className="h-64 bg-neutral-100" />
          </div>
        ) : (
          <div className="mx-auto grid max-w-5xl items-start gap-10 md:grid-cols-2">
            <div className="min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[photo] ?? photos[0]} alt={`${product.name} ${color}`.trim()} className="aspect-square w-full bg-neutral-100 object-cover" />
              {photos.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {photos.map((src, i) => (
                    <button key={src + i} type="button" onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`} aria-pressed={photo === i} className="h-16 w-16 shrink-0 border-2 border-transparent aria-pressed:border-neutral-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img loading="lazy" decoding="async" src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              <Link href={`/collections?category=${product.category}`} className="text-sm uppercase text-neutral-500">
                {category?.label}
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
                  Create your own design {needsSize ? "T-shirt" : "mug"}
                </Link>
              )}

              {product.stock === 0 ? (
                <p className="font-bold">Sold out</p>
              ) : (
                <>
                  {!!product.colors?.length && (
                    <fieldset>
                      <legend className="mb-2 text-sm font-semibold">Colour{color && `: ${color}`}</legend>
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
                            {c.name}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {needsSize && (
                    <fieldset>
                      <legend className="mb-2 text-sm font-semibold">Size</legend>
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
                    Quantity
                    <select
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="ml-3 h-11 border border-neutral-300 bg-white px-3 font-normal"
                    >
                      {Array.from({ length: Math.min(product.stock, 20) }, (_, i) => (
                        <option key={i + 1}>{i + 1}</option>
                      ))}
                    </select>
                  </label>
                  <p role="alert" className="text-sm text-red-700 empty:hidden">{error}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      onClick={() => add() && toast.success(`${product.name} added to bag`)}
                      className="min-h-[56px] border border-neutral-900 font-bold hover:bg-neutral-900 hover:text-white"
                    >
                      Add to bag
                    </button>
                    <button onClick={() => add() && router.push("/cart?checkout=1")} className="min-h-[56px] border border-neutral-900 bg-neutral-900 font-bold text-white hover:border-primary hover:bg-primary hover:text-neutral-900">
                      Buy now
                    </button>
                  </div>
                  <button onClick={orderOnWhatsApp} className="min-h-[52px] border border-neutral-300 font-semibold hover:border-neutral-900">
                    Order on WhatsApp
                  </button>
                </>
              )}

              <details open className="border-y border-neutral-900 py-4">
                <summary className="cursor-pointer text-lg font-bold">Details</summary>
                <p className="whitespace-pre-line pt-3">{product.description}</p>
              </details>
              <details className="border-b border-neutral-900 pb-4">
                <summary className="cursor-pointer text-lg font-bold">Delivery and payment</summary>
                <p className="pt-3">
                  We deliver all over Nepal and confirm the delivery charge with you. Pay by bank transfer.
                </p>
              </details>
            </div>
          </div>
        )}

        {product && <Reviews key={product._id} productId={product._id} />}

        {related.length > 0 && (
          <section className="pt-24">
            <h2 className="mb-7 text-2xl font-bold">You may also like</h2>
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
