"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLang } from "@/contexts/LanguageContext";
import { money, whatsappLink } from "@/lib/shop";
import { useCustom } from "@/lib/useCustom";

const field = "mt-1 block w-full border border-neutral-300 px-3 font-normal";

// Any printing job that is not a T-shirt or mug preview: described in words, priced on WhatsApp.
export default function CustomRequest() {
  const { t } = useLang();
  const custom = useCustom();
  const cards = [
    { ...custom.tee, key: "tee", name: t("T-shirt"), href: "/design" },
    { ...custom.mug, key: "mug", name: t("Mug"), href: "/design?type=mug" },
    ...custom.items.map((i) => ({ ...i, key: i.id, href: `/design?item=${i.id}` })),
  ].filter((card) => card.enabled);
  const [form, setForm] = useState({ item: "", text: "", quantity: "1", name: "", phone: "", email: "" });
  const [error, setError] = useState("");
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.phone.replace(/\D/g, "").length < 7) return setError(t("Add your name and phone number."));
    setError("");
    // opened before saving, or the browser blocks it as a popup
    window.open(
      whatsappLink(["Hi Kurama, I want a custom print:", `- ${form.item} x ${form.quantity}`, form.text]),
      "_blank",
      "noopener",
    );
    fetch("/api/orders/custom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, type: "other", quantity: Number(form.quantity) }),
      keepalive: true,
    })
      .then((res) => res.ok || Promise.reject())
      .catch(() => setError(t("We could not save your request. Please send the WhatsApp message so we have it.")));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-grow px-4 pt-10">
        <h1 className="text-3xl font-bold">{t("Print anything")}</h1>
        <p className="mt-2 text-neutral-600">{t("Pick a product and put your design on it.")}</p>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {cards.map((card) => (
            <li key={card.key}>
              <Link href={card.href} className="block h-full border border-neutral-200 hover:border-neutral-900">
                {card.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" decoding="async" src={card.image} alt="" className="aspect-square w-full bg-neutral-100 object-cover" />
                ) : (
                  <span aria-hidden className="block aspect-square w-full bg-neutral-100" />
                )}
                <span className="block p-3 text-sm font-semibold">
                  {card.name}
                  <span className="block font-normal text-neutral-500">{card.price ? money(card.price) : t("Price on request")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mt-10 text-xl font-bold">{t("Something else?")}</h2>
        <p className="mt-1 text-neutral-600">{t("Tell us what you want. We reply with a price on WhatsApp.")}</p>
        <form onSubmit={send} className="mt-6 space-y-4 text-sm font-semibold">
          <label className="block">
            {t("What do you want printed?")}
            <input required maxLength={80} value={form.item} onChange={set("item")} placeholder={t("For example: hoodie, cap, sticker")} className={`${field} h-11`} />
          </label>
          <label className="block">
            {t("Details: size, colour, date needed")}
            <textarea required rows={5} maxLength={400} value={form.text} onChange={set("text")} className={`${field} py-2`} />
          </label>
          <div className="grid grid-cols-[1fr_1fr_6rem] gap-3">
            <label>
              {t("Your name")}
              <input required autoComplete="name" maxLength={60} value={form.name} onChange={set("name")} className={`${field} h-11`} />
            </label>
            <label>
              {t("Phone")}
              <input required type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set("phone")} className={`${field} h-11`} />
            </label>
            <label>
              {t("Qty")}
              <input required type="number" min={1} max={10000} value={form.quantity} onChange={set("quantity")} className={`${field} h-11`} />
            </label>
          </div>
          <label className="block">
            {t("Email (optional, for updates)")}
            <input type="email" autoComplete="email" maxLength={100} value={form.email} onChange={set("email")} className={`${field} h-11`} />
          </label>
          <p role="alert" className="font-normal text-red-700 empty:hidden">{error}</p>
          <button className="min-h-[56px] w-full bg-neutral-900 text-base font-bold text-white hover:bg-primary hover:text-neutral-900">
            {t("Send on WhatsApp")}
          </button>
          <p className="font-normal text-neutral-500">{t("Have a photo or logo? Send it in the WhatsApp chat.")}</p>
        </form>
      </main>
      <Footer />
    </div>
  );
}
