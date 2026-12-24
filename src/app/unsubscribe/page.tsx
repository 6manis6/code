"use client";

import { useState } from "react";
import axios from "axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLang } from "@/contexts/LanguageContext";

// A button, not an instant unsubscribe: some mail apps open every link in an email to check it.
export default function Unsubscribe() {
  const { t } = useLang();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const stop = () =>
    axios
      .post(`/api/unsubscribe${window.location.search}`)
      .then(() => {
        localStorage.removeItem("kc_offers");
        setDone(true);
      })
      .catch((err) => setError(err.response?.data?.error || "Something went wrong"));

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-sm flex-grow px-4 pt-16 text-center">
        <h1 className="text-3xl font-bold">{t(done ? "You will get no more offers" : "Stop offers by email?")}</h1>
        <p className="mt-3 text-neutral-600">{t("We still email you about orders you make.")}</p>
        <p role="alert" className="mt-3 text-sm text-red-700 empty:hidden">{t(error)}</p>
        {!done && (
          <button onClick={stop} className="mt-6 h-12 w-full bg-neutral-900 text-sm uppercase tracking-widest text-white">
            {t("Unsubscribe")}
          </button>
        )}
      </main>
      <Footer />
    </div>
  );
}
