"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "@/contexts/LanguageContext";

// Every promise here matches the policies page. Add fabric weights or numbers only once they are true.
const WHY = [
  ["See it first", "Approve before we print.", "/shop/why-see.webp", "Send your picture and check the preview. Nothing is printed until you say it looks right."],
  ["Any quantity", "One gift or a whole team.", "/shop/why-any.webp", "Order a single gift or shirts for your whole group. Tell us how many and we will agree the price on WhatsApp."],
  ["Human support", "We're here on WhatsApp.", "/shop/why-help.webp", "Ask about sizes, colours, your design or your order. Message us on WhatsApp."],
  ["Made with care", "We'll fix it if it's not right.", "/shop/why-care.webp", "Damaged, misprinted or not what you ordered? Send us a photo as soon as it arrives. We will replace it or refund you."],
];
const STEPS = [
  ["Pick your canvas", "/shop/make-pick.webp", "Choose a T-shirt, a mug or another product, then your size."],
  ["Make it yours", "/shop/make-design.webp", "Upload your picture, then drag, resize and rotate it until it sits right."],
  ["Wear your creation", "/shop/make-wear.webp", "We confirm your order, you pay by bank transfer, then we print and deliver anywhere in Nepal."],
];
const CARE = [
  ["What you wear", "Tell us your size and how you like the fit. Ask us about the fabric before you order; we will tell you exactly what we print on."],
  ["The print", "We use DTF printing, which handles photos and many colours. Wash inside out in cold water and do not iron on the print."],
  ["Customer care", "Message us before, during or after your order. You can follow your orders under Account."],
];
const FAQ = [
  ["Do I need an account to order?", "No. An account shows your past orders and gives the first-order discount."],
  ["Can I use my own photo?", "Yes. Upload it to see the preview, then send the file in the WhatsApp chat."],
  ["Can I return a custom item?", "Items made with your design cannot be returned for a change of mind. Faults are replaced or refunded."],
];

export default function HomeStory({ ratings }: { ratings: number[] }) {
  const { t } = useLang();
  const viewer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState({ image: "", title: "", detail: "" });
  // a picture that opens with more about it when pressed
  const picture = (image: string, title: string, detail: string, className: string) => (
    <button type="button" aria-label={`${t("Read more")}: ${t(title)}`} onClick={() => { setOpen({ image, title, detail }); viewer.current?.showModal(); }} className="block w-full cursor-pointer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" decoding="async" src={image} alt="" className={className} />
    </button>
  );
  const total = ratings.reduce((sum, n) => sum + n, 0);
  const average = total ? ratings.reduce((sum, n, i) => sum + n * (i + 1), 0) / total : 0;
  const heading = "mb-7 text-2xl font-bold lg:text-3xl";

  return (
    <>
      <section className="relative mt-24 overflow-hidden bg-orange-50 px-4 py-16 lg:px-14 lg:py-24">
        {/* the sun from the mountain print */}
        <span aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary lg:h-96 lg:w-96" />
        <div className="relative mx-auto max-w-6xl">
          <h2 className="max-w-xl font-serif text-4xl italic leading-tight lg:text-6xl">{t("Good things come from care.")}</h2>
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-7">
            {WHY.map(([title, body, image, detail], i) => (
              // prints pinned to a wall: each leans its own way and straightens when pointed at
              <li key={title} className={`bg-white p-2 pb-5 shadow-xl transition duration-300 hover:z-10 hover:-translate-y-2 hover:rotate-0 motion-reduce:transition-none sm:p-3 sm:pb-6 ${i % 2 ? "rotate-2 lg:mt-14" : "-rotate-2"}`}>
                {picture(image, title, detail, "aspect-[3/4] w-full object-cover")}
                <p aria-hidden className="mt-3 font-serif text-2xl italic text-primary">0{i + 1}</p>
                <h3 className="font-serif text-xl font-bold">{t(title)}</h3>
                <p className="mt-1 text-sm text-neutral-600">{t(body)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-neutral-900 px-4 py-16 text-white lg:px-14 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center font-serif text-4xl italic lg:text-6xl">{t("Imagine it. Make it. Own it.")}</h2>
          <ol className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-6 lg:gap-10">
            {STEPS.map(([title, image, detail], i) => (
              <li key={title} className={`group text-center ${i === 1 ? "sm:mt-12" : ""}`}>
                <div className="overflow-hidden rounded-b-2xl rounded-t-full border border-white/30 p-2">
                  {picture(image, title, detail, "aspect-square w-full rounded-b-xl rounded-t-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none")}
                </div>
                <p aria-hidden className="mt-4 font-serif text-3xl italic text-primary">0{i + 1}</p>
                <h3 className="font-serif text-2xl">{t(title)}</h3>
              </li>
            ))}
          </ol>
          <Link href="/custom" className="mx-auto mt-12 flex min-h-[56px] w-fit items-center gap-2 rounded-full bg-primary px-10 font-bold text-neutral-900 hover:bg-white">
            {t("Create yours")} <span aria-hidden>↗</span>
          </Link>
        </div>
      </section>

      <section className="grid gap-10 px-4 pt-20 lg:grid-cols-3 lg:px-14">
        {CARE.map(([title, body]) => (
          <div key={title}>
            <h2 className="text-xl font-bold">{t(title)}</h2>
            <p className="mt-3 text-neutral-600">{t(body)}</p>
          </div>
        ))}
      </section>

      {total >= 5 && (
        <section className="px-4 pt-24 lg:px-14">
          <h2 className={heading}>{t("What customers say")}</h2>
          <p className="text-4xl font-bold">{average.toFixed(1)} / 5</p>
          <p className="text-neutral-600">{t("From {n} reviews by people who received their order.", { n: total })}</p>
          <ul className="mt-5 max-w-md space-y-2">
            {[5, 4, 3, 2, 1].map((stars) => (
              <li key={stars} className="flex items-center gap-3 text-sm">
                <span className="w-8">{stars} ★</span>
                <span className="h-3 flex-1 bg-neutral-100">
                  <span className="block h-full bg-neutral-900" style={{ width: `${(ratings[stars - 1] / total) * 100}%` }} />
                </span>
                <span className="w-8 text-right">{ratings[stars - 1]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-10 px-4 pt-24 lg:grid-cols-2 lg:px-14">
        <div>
          <h2 className={heading}>{t("About us")}</h2>
          <p className="max-w-prose text-neutral-600">{t("Kurama Collections is a print and anime shop in Arjundhara-6, Jhapa. We print T-shirts and mugs, and deliver all over Nepal.")}</p>
          <Link href="/about" className="mt-4 inline-block font-semibold underline underline-offset-4">{t("More about us")}</Link>
        </div>
        <div>
          <h2 className={heading}>{t("Common questions")}</h2>
          {FAQ.map(([question, answer]) => (
            <details key={question} className="border-b border-neutral-200 py-3">
              <summary className="cursor-pointer font-semibold">{t(question)}</summary>
              <p className="pt-2 text-neutral-600">{t(answer)}</p>
            </details>
          ))}
        </div>
      </section>

      {/* the × , Escape or pressing outside closes it */}
      <dialog ref={viewer} aria-labelledby="story-title" onClick={(e) => e.target === viewer.current && viewer.current?.close()} className="w-[min(92vw,820px)] overflow-hidden rounded-2xl p-0 backdrop:bg-black/80 open:animate-pop">
        {open.image && (
          <div className="relative grid max-h-[88vh] overflow-y-auto sm:grid-cols-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.image} alt="" className="max-h-[50vh] w-full object-cover sm:max-h-none sm:h-full" />
            <div className="self-center p-6 lg:p-10">
              <h3 id="story-title" className="font-serif text-3xl italic">{t(open.title)}</h3>
              <p className="mt-4 leading-relaxed text-neutral-700">{t(open.detail)}</p>
              <Link href="/custom" className="mt-6 inline-flex min-h-[48px] items-center rounded-full bg-primary px-8 font-bold text-neutral-900 hover:bg-neutral-900 hover:text-white">
                {t("Create yours")}
              </Link>
            </div>
            <button type="button" aria-label={t("Close")} onClick={() => viewer.current?.close()} className="absolute right-2 top-2 h-10 w-10 rounded-full bg-black/60 text-2xl text-white">×</button>
          </div>
        )}
      </dialog>
    </>
  );
}
