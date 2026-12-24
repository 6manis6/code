"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { NE } from "@/lib/ne";

const KEY = "kc_lang";

const LanguageContext = createContext({ ne: false, toggle: () => {} });

// shortcut: saved in the browser, so Nepali has no address of its own for Google; add /ne pages if that matters
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [ne, setNe] = useState(false);

  useEffect(() => setNe(localStorage.getItem(KEY) === "ne"), []);
  useEffect(() => {
    document.documentElement.lang = ne ? "ne" : "en";
  }, [ne]);

  const toggle = () => {
    localStorage.setItem(KEY, ne ? "en" : "ne");
    setNe(!ne);
  };

  return <LanguageContext.Provider value={{ ne, toggle }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const { ne, toggle } = useContext(LanguageContext);
  // t("Only {n} left", { n: 3 })
  const t = (text: string, values: Record<string, string | number> = {}) =>
    ((ne && NE[text]) || text).replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all));
  return { ne, toggle, t };
}

// For pages rendered on the server.
export function T({ children }: { children: string }) {
  return <>{useLang().t(children)}</>;
}
