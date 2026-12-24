"use client";

import Skeleton from "@/components/Skeleton";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { money } from "@/lib/shop";
import { useLang } from "@/contexts/LanguageContext";

const STATUS: Record<string, string> = { pending: "Received", processing: "Being made", shipped: "On the way", completed: "Delivered", cancelled: "Cancelled" };

// CartContext saves the bag to the account only while this is set.
const rememberOffers = (on: boolean) => {
  if (!on) localStorage.removeItem("kc_offers");
  else if (localStorage.getItem("kc_offers") === null) localStorage.setItem("kc_offers", "[]");
};

export default function Account() {
  const { t } = useLang();
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [orders, setOrders] = useState<any[]>([]);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  // signin: password. create: the four fields. forgot: email only. code: confirm the email. password: a new one, after forgot.
  const [mode, setMode] = useState<"signin" | "create" | "forgot" | "code" | "password">("signin");
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [offers, setOffers] = useState<boolean | null>(null); // null: no account to save it on
  const [wantsOffers, setWantsOffers] = useState(false);
  const { email } = form;

  const load = useCallback(async () => {
    try {
      const res = await axios.get("/api/my-orders");
      setOrders(res.data.data);
      setForm((old) => ({ ...old, email: res.data.email, password: "" }));
      setOffers(res.data.offers);
      rememberOffers(res.data.offers);
      setState("in");
    } catch (err) {
      if (!(axios.isAxiosError(err) && err.response?.status === 401)) setError("Could not load your orders. Please refresh.");
      setState("out");
    }
  }, []);

  useEffect(() => {
    // the discount popup links to /account?create
    if (new URLSearchParams(window.location.search).has("create")) setMode("create");
    load();
  }, [load]);

  const go = (next: typeof mode) => {
    setMode(next);
    setError("");
    setCode("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "signin") {
        await axios.post("/api/account/login", { email, password: form.password });
        await load();
      } else if (mode === "code") {
        await axios.post("/api/signup", { email, code });
        if (creating) await axios.post("/api/account", { ...form, offers: wantsOffers });
        else {
          setForm({ ...form, password: "" });
          return go("password"); // signed in already; the new password is optional
        }
        await load();
      } else if (mode === "password") {
        await axios.post("/api/account", { newPassword: form.password });
        await load();
      } else {
        await axios.post("/api/signup", { email });
        setCreating(mode === "create");
        setMode("code");
      }
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const changeOffers = async (on: boolean) => {
    setOffers(on);
    setError("");
    try {
      await axios.post("/api/account", { offers: on });
      rememberOffers(on);
    } catch {
      setOffers(!on);
      setError("Something went wrong");
    }
  };

  const logOut = async () => {
    await axios.delete("/api/signup");
    rememberOffers(false);
    setState("out");
    setOrders([]);
    setForm({ firstName: "", lastName: "", email: "", password: "" });
    go("signin");
  };

  const field = (name: keyof typeof form, label: string, type: string, autoComplete: string) => (
    <label key={name} className="block">
      {t(label)}
      <input
        required
        type={type}
        autoComplete={autoComplete}
        maxLength={name === "email" || name === "password" ? 200 : 40}
        minLength={name === "password" && mode !== "signin" ? 8 : undefined}
        value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })}
        className="mt-1 h-12 w-full border border-neutral-900 px-4"
      />
    </label>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-grow px-4 pt-10">
        {state === "loading" ? (
          <Skeleton />
        ) : state === "out" ? (
          <form onSubmit={submit} className="mx-auto max-w-sm space-y-5">
            <h1 className="text-center text-3xl font-bold">
              {t(mode === "create" ? "Create Account" : mode === "forgot" ? "Sign in with a code" : mode === "code" ? "Check your email" : mode === "password" ? "Choose a new password" : "Sign In")}
            </h1>
            {mode === "create" && (
              <>
                {field("firstName", "First Name", "text", "given-name")}
                {field("lastName", "Last Name", "text", "family-name")}
              </>
            )}
            {mode !== "code" && mode !== "password" && field("email", "Email", "email", "email")}
            {(mode === "signin" || mode === "create" || mode === "password") &&
              field("password", "Password", "password", mode === "signin" ? "current-password" : "new-password")}
            {mode === "create" && (
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={wantsOffers} onChange={(e) => setWantsOffers(e.target.checked)} className="mt-0.5 h-5 w-5 accent-neutral-900" />
                {t("Send me offers and new designs by email. I can stop any time.")}
              </label>
            )}
            {mode === "code" && (
              <label className="block">
                {t("Enter the 6-digit code we sent to {email}", { email })}
                <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 h-12 w-full border border-neutral-900 px-4" />
              </label>
            )}
            <p role="alert" className="text-sm text-red-700 empty:hidden">{t(error)}</p>
            <button disabled={busy} className="h-12 w-full bg-neutral-900 text-sm uppercase tracking-widest text-white disabled:opacity-50">
              {t(busy ? "Please wait…" : mode === "create" ? "Create" : mode === "forgot" ? "Send code" : mode === "code" ? "Confirm" : mode === "password" ? "Save password" : "Sign in")}
            </button>
            <div className="flex flex-wrap justify-between gap-3 text-sm underline">
              {mode === "signin" ? (
                <>
                  <button type="button" onClick={() => go("create")}>{t("Create account")}</button>
                  <button type="button" onClick={() => go("forgot")}>{t("Forgot password?")}</button>
                </>
              ) : mode === "password" ? (
                <button type="button" onClick={load}>{t("Skip for now")}</button>
              ) : (
                <button type="button" onClick={() => go("signin")}>{t("Back to sign in")}</button>
              )}
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="text-3xl font-bold">{t("My orders")}</h1>
              <button onClick={logOut} className="text-sm underline">{t("Sign out")}</button>
            </div>
            <p className="break-all text-sm text-neutral-500">{email}</p>
            {offers !== null && (
              <label className="mt-4 flex items-start gap-3 text-sm">
                <input type="checkbox" checked={offers} onChange={(e) => changeOffers(e.target.checked)} className="mt-0.5 h-5 w-5 accent-neutral-900" />
                {t("Send me offers and new designs by email. I can stop any time.")}
              </label>
            )}
            <p role="alert" className="text-sm text-red-700 empty:hidden">{t(error)}</p>
            {orders.length === 0 && (
              <p className="py-16 text-center">
                {t("No orders yet. Your first order with this email is checked for 10% off at checkout.")}{" "}
                <Link href="/collections" className="underline">{t("Start shopping")}</Link>
              </p>
            )}
            <ul className="mt-6 space-y-3">
              {orders.map((order) => (
                <li key={order._id} className="border border-neutral-200 p-4">
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                    <b>{t(STATUS[order.status] ?? order.status)}{order.paid && ` · ${t("Paid")}`}</b>
                  </div>
                  <ul className="my-3 space-y-2">
                    {order.items.map((item: any) => (
                      <li key={item._id} className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {item.productImage && <img loading="lazy" decoding="async" src={item.productImage} alt="" className="h-14 w-14 bg-neutral-100 object-cover" />}
                        <span className="min-w-0 flex-1 text-sm">{item.productName} × {item.quantity}</span>
                        <Link href={item.productId ? `/products/${item.productId}` : "/design"} className="whitespace-nowrap text-sm underline">{t(item.productId ? "Buy again" : "Design again")}</Link>
                      </li>
                    ))}
                  </ul>
                  <p className="text-right font-bold">{order.totalAmount ? money(order.totalAmount) : t("Price on request")}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
