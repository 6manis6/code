"use client";

import Skeleton from "@/components/Skeleton";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { money } from "@/lib/shop";

const STATUS: Record<string, string> = { pending: "Received", processing: "Being made", completed: "Delivered", cancelled: "Cancelled" };

export default function Account() {
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [orders, setOrders] = useState<any[]>([]);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await axios.get("/api/my-orders");
      setOrders(res.data.data);
      setEmail(res.data.email);
      setState("in");
    } catch (err) {
      if (!(axios.isAxiosError(err) && err.response?.status === 401)) setError("Could not load your orders. Please refresh.");
      setState("out");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await axios.post("/api/signup", sent ? { email, code } : { email });
      if (sent) await load();
      else setSent(true);
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const logOut = async () => {
    await axios.delete("/api/signup");
    setState("out");
    setOrders([]);
    setEmail("");
    setCode("");
    setSent(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-grow px-4 pt-10">
        {state === "loading" ? (
          <Skeleton />
        ) : state === "out" ? (
          <form onSubmit={submit} className="mx-auto max-w-sm space-y-3">
            <h1 className="text-3xl font-bold">My orders</h1>
            <p>{sent ? `Enter the 6-digit code we sent to ${email}.` : "Enter the email you ordered with. We will send you a code."}</p>
            {sent ? (
              <input key="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label="Code" placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} className="h-12 w-full border border-neutral-400 px-4" />
            ) : (
              <input key="email" type="email" required autoComplete="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 w-full border border-neutral-400 px-4" />
            )}
            <p role="alert" className="text-sm text-red-700 empty:hidden">{error}</p>
            <button disabled={busy} className="h-12 w-full bg-neutral-900 font-bold text-white disabled:opacity-50">
              {busy ? "Please wait…" : sent ? "Sign in" : "Send code"}
            </button>
            {sent && (
              <button type="button" onClick={() => setSent(false)} className="text-sm underline">Use another email</button>
            )}
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="text-3xl font-bold">My orders</h1>
              <button onClick={logOut} className="text-sm underline">Sign out</button>
            </div>
            <p className="break-all text-sm text-neutral-500">{email}</p>
            {orders.length === 0 && (
              <p className="py-16 text-center">
                No orders yet. <Link href="/collections" className="underline">Start shopping</Link>
              </p>
            )}
            <ul className="mt-6 space-y-3">
              {orders.map((order) => (
                <li key={order._id} className="border border-neutral-200 p-4">
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                    <b>{STATUS[order.status] ?? order.status}{order.paid && " · Paid"}</b>
                  </div>
                  <ul className="my-3 space-y-2">
                    {order.items.map((item: any) => (
                      <li key={item._id} className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img loading="lazy" decoding="async" src={item.productImage} alt="" className="h-14 w-14 bg-neutral-100 object-cover" />
                        <span className="min-w-0 flex-1 text-sm">{item.productName} × {item.quantity}</span>
                        <Link href={`/products/${item.productId}`} className="whitespace-nowrap text-sm underline">Buy again</Link>
                      </li>
                    ))}
                  </ul>
                  <p className="text-right font-bold">{money(order.totalAmount)}</p>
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
