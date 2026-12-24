"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useLang } from "@/contexts/LanguageContext";

type Slide = { imageUrl: string; badgeText: string; title: string; titleHighlight: string; subtitle: string; buttonText: string; buttonLink: string };

const HEIGHT = "relative h-[500px] overflow-hidden bg-gradient-to-r from-gray-800 to-gray-900 text-white lg:h-[560px]";

// One banner's picture and words; admin's preview draws the same thing.
function SlideView({ slide }: { slide: Slide }) {
  const { t } = useLang();
  const link = /^(\/|https?:\/\/)/.test(slide.buttonLink) ? slide.buttonLink : "";
  return (
    <>
      {slide.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={slide.imageUrl} src={slide.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 bg-black/45" />
      <div className="relative flex h-full flex-col items-start justify-center gap-4 px-4 sm:px-20">
        {slide.badgeText && <span className="bg-primary px-3 py-1 text-sm font-bold text-neutral-900">{t(slide.badgeText)}</span>}
        <h2 className="max-w-xl text-4xl font-bold leading-tight lg:text-5xl">
          {t(slide.title)} <span className="whitespace-nowrap text-primary">{t(slide.titleHighlight)}</span>
        </h2>
        {slide.subtitle && <p className="max-w-md text-lg lg:text-xl">{t(slide.subtitle)}</p>}
        {slide.buttonText && link && (
          <Link href={link} className="bg-primary px-7 py-4 font-bold text-neutral-900 hover:bg-white">
            {t(slide.buttonText)} <span aria-hidden>→</span>
          </Link>
        )}
      </div>
    </>
  );
}

export function BannerPreview({ slide }: { slide: Slide }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">Preview {!slide.imageUrl && <span className="font-normal text-neutral-500">(add a picture, or it will not show in the shop)</span>}{slide.buttonText && !/^(\/|https?:\/\/)/.test(slide.buttonLink) && <span className="font-normal text-red-700"> The button needs a link, such as /design.</span>}</p>
      {/* drawn at about half size; not clickable, so a button cannot leave the editor */}
      <div aria-hidden className="pointer-events-none overflow-hidden">
        <div className={HEIGHT} style={{ zoom: 0.55 }}>
          <SlideView slide={slide} />
        </div>
      </div>
    </div>
  );
}

// Banners added in admin take the place of `children`, the shop's own hero. Delete them and it is back.
export default function HeroBanner({ children }: { children: React.ReactNode }) {
  const { t } = useLang();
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

  const index = slides.length ? current % slides.length : 0;
  const slide = slides[index];
  if (!slide) return <>{children}</>;

  const arrow = "absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-2xl hover:bg-black/70 sm:flex";

  return (
    <section aria-label={t("Offers")} className={HEIGHT}>
      <SlideView slide={slide} />
      {slides.length > 1 && (
        <>
          <button type="button" onClick={() => setCurrent((index + slides.length - 1) % slides.length)} aria-label={t("Previous banner")} className={`${arrow} left-4`}>‹</button>
          <button type="button" onClick={() => setCurrent((index + 1) % slides.length)} aria-label={t("Next banner")} className={`${arrow} right-4`}>›</button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {slides.map((_, i) => (
              <button key={i} type="button" onClick={() => setCurrent(i)} aria-label={`${t("Banner")} ${i + 1}`} aria-pressed={i === index} className="h-3 w-3 rounded-full bg-white/50 aria-pressed:w-8 aria-pressed:bg-primary" />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
