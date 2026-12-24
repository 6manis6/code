"use client";

import { useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useLang } from "@/contexts/LanguageContext";

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export type Review = { _id: string; name: string; rating: number; text: string };

export default function Reviews({ productId, reviews }: { productId: string; reviews: Review[] }) {
  const { t } = useLang();
  const [form, setForm] = useState({ name: "", rating: 5, text: "" });
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post("/api/reviews", { ...form, productId });
      setDone(true);
      setMessage("Thank you. Your review shows once we approve it.");
    } catch (err) {
      setMessage((axios.isAxiosError(err) && err.response?.data?.error) || "Could not save your review");
    }
  };

  return (
    <section className="mx-auto max-w-5xl pt-16">
      <h2 className="text-2xl font-bold">{t("Reviews")}</h2>
      {reviews.length === 0 && <p className="mt-2 text-neutral-500">{t("No reviews yet.")}</p>}
      <ul className="mt-4 space-y-4">
        {reviews.map((r) => (
          <li key={r._id} className="border-b border-neutral-200 pb-3">
            <p><span aria-label={t("{n} out of 5", { n: r.rating })}>{stars(r.rating)}</span> <b className="ml-2">{r.name}</b></p>
            {r.text && <p className="mt-1 text-sm">{r.text}</p>}
          </li>
        ))}
      </ul>
      <details className="mt-4">
        <summary className="cursor-pointer font-semibold underline">{t("Write a review")}</summary>
        {!done && (
          <form onSubmit={submit} className="mt-3 max-w-md space-y-3">
            <p className="text-sm text-neutral-500">{t("For delivered orders.")} <Link href="/account" className="underline">{t("Sign in first.")}</Link></p>
            <input required maxLength={40} aria-label={t("Your name")} placeholder={t("Your name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 w-full border border-neutral-300 px-3" />
            <select aria-label={t("Rating")} value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className="h-11 border border-neutral-300 bg-white px-3">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)}</option>)}
            </select>
            <textarea maxLength={500} rows={3} aria-label={t("Your review")} placeholder={t("Your review (optional)")} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} className="w-full border border-neutral-300 p-3" />
            <button className="bg-neutral-900 px-6 py-3 font-semibold text-white">{t("Send review")}</button>
          </form>
        )}
        <p role="status" className="mt-2 text-sm empty:hidden">{t(message)}</p>
      </details>
    </section>
  );
}
