"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/contexts/LanguageContext";

const SEEN = "kc_cookies";

// Only needed cookies are used, so there is nothing to accept or reject. Adding analytics or ads needs a real choice here.
export default function CookieNotice() {
  const { t } = useLang();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(!localStorage.getItem(SEEN)), []);
  if (!open || pathname.startsWith("/admin")) return null;

  const close = () => {
    localStorage.setItem(SEEN, "1");
    setOpen(false);
  };

  return (
    // right-24 leaves room for the WhatsApp button
    <aside aria-label={t("Cookies")} className="fixed bottom-4 left-4 right-24 z-30 flex max-w-md items-center gap-3 border border-neutral-300 bg-white p-3 text-sm shadow-lg">
      <p className="flex-1">
        {t("We use cookies to keep you signed in.")}{" "}
        <Link href="/policies#privacy" className="underline">{t("Privacy")}</Link>
      </p>
      <button type="button" onClick={close} className="min-h-[44px] bg-neutral-900 px-5 font-semibold text-white">
        {t("OK")}
      </button>
    </aside>
  );
}
