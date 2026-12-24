"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/contexts/LanguageContext";

const SEEN = "kc_signup_popup";

export default function SignupPopup() {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const firstPage = useRef(pathname);
  const { t } = useLang();
  const hidden = pathname.startsWith("/admin") || ["/cart", "/account", "/design"].includes(pathname);

  useEffect(() => {
    // it lives in the layout, so it has to close itself when the visitor moves to a page without it
    if (hidden) return dialog.current?.close();
    const show = () => {
      if (!localStorage.getItem(SEEN) && !dialog.current?.open) dialog.current?.showModal();
    };
    // let visitors look around first: wait for a second page, or half of this one
    if (pathname !== firstPage.current) return show();
    const onScroll = () => {
      const page = document.documentElement;
      if (window.scrollY < (page.scrollHeight - window.innerHeight) / 2) return;
      window.removeEventListener("scroll", onScroll);
      show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hidden, pathname]);

  const close = () => dialog.current?.close();
  const button = "flex h-12 w-full items-center justify-center text-sm font-semibold uppercase";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="signup-title"
      onClose={() => localStorage.setItem(SEEN, "1")}
      className="w-[min(92vw,820px)] bg-white p-0 backdrop:bg-black/60"
    >
      <div className="grid md:grid-cols-[2fr_1fr]">
        <div className="px-6 py-12 text-center sm:px-10">
          <h2 id="signup-title" className="text-3xl">{t("Get 10% off your first order.")}</h2>
          <p className="mt-3 text-neutral-700">
            {t("Create an account and order with the same email for 10% off DTF prints, custom mugs and more from Kurama.")}
          </p>
          <Link href="/account?create" onClick={close} className={`${button} mt-5 bg-black text-white`}>
            {t("Create account")}
          </Link>
          <button type="button" onClick={close} className={`${button} mt-3 border border-neutral-500 text-neutral-700`}>
            {t("No thanks")}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" src="/shop/hero.jpg" alt="" className="hidden h-full w-full object-cover md:block" />
      </div>
      <button type="button" onClick={close} aria-label={t("Close")} className="absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 text-2xl leading-none">
        ×
      </button>
    </dialog>
  );
}
