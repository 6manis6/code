"use client";

import { useEffect, useState } from "react";
import axios from "axios";

type Slide = { imageUrl: string; badgeText: string; title: string; titleHighlight: string; subtitle: string; buttonText: string; buttonLink: string };

// Admin banners take the top of the homepage. With none that has a picture, `children` shows instead.
export default function HeroBanner({ children }: { children: React.ReactNode }) {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [interval, setIntervalMs] = useState(5000);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    axios
      .get("/api/banner")
      .then((res) => {
        setSlides((res.data.data.slides ?? []).filter((s: Slide) => s.imageUrl));
        setIntervalMs(res.data.data.intervalMs || 5000);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setCurrent((current + 1) % slides.length), interval);
    return () => clearTimeout(timer);
  }, [current, slides, interval]);

  const slide = slides[current];
  if (!slide) return <>{children}</>;

  const title = `${slide.title} ${slide.titleHighlight}`.trim();
  const link = /^(\/|https?:\/\/)/.test(slide.buttonLink) ? slide.buttonLink : "";

  return (
    <section aria-label="Offers" className="relative h-[460px] bg-neutral-900 text-white lg:h-[560px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={slide.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-black/45" />
      <div className="relative flex h-full flex-col items-start justify-end gap-3 px-4 pb-14 lg:px-14">
        {slide.badgeText && <span className="bg-white px-3 py-1 text-xs font-bold text-neutral-900">{slide.badgeText}</span>}
        {title && <h1 className="max-w-3xl text-4xl font-bold lg:text-6xl">{title}</h1>}
        {slide.subtitle && <p className="text-lg">{slide.subtitle}</p>}
        {slide.buttonText && link && (
          <a href={link} className="mt-2 bg-white px-7 py-4 font-bold text-neutral-900 hover:bg-primary">{slide.buttonText}</a>
        )}
      </div>
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
          {slides.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)} aria-label={`Offer ${i + 1}`} aria-pressed={i === current} className="h-3 w-3 rounded-full bg-white/50 aria-pressed:bg-white" />
          ))}
        </div>
      )}
    </section>
  );
}
