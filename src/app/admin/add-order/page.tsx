"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Link from "next/link";
import toast from "react-hot-toast";
import { Product } from "@/types";
import { SIZES, money } from "@/lib/shop";

const LINE = { productId: "", color: "", size: "", quantity: 1 };
const FIELD = "h-10 border border-neutral-300 bg-white px-2";

export default function AddOrder() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [lines, setLines] = useState([LINE]);
  const [form, setForm] = useState({ customerName: "", customerPhone: "", address: "", total: "", note: "", paid: false });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios.get("/api/products").then((res) => setProducts(res.data.data)).catch(() => toast.error("Failed to load products"));
  }, []);

  const byId = (id: string) => products.find((p) => p._id === id);
  const change = (i: number, next: Partial<typeof LINE>) => setLines((old) => old.map((l, n) => (n === i ? { ...l, ...next } : l)));
  const listed = lines.reduce((sum, l) => sum + (byId(l.productId)?.price ?? 0) * l.quantity, 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.post("/api/orders/manual", { ...form, items: lines });
      toast.success("Order added");
      router.push("/admin/orders");
    } catch (err) {
      toast.error((axios.isAxiosError(err) && err.response?.data?.error) || "Failed to add order");
      setBusy(false);
    }
  };

  const text = (key: "customerName" | "customerPhone" | "address" | "note", label: string, required = false) => (
    <label className="block text-sm font-semibold">
      {label}
      <input required={required} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${FIELD} mt-1 block w-full font-normal`} />
    </label>
  );

  return (
    <form onSubmit={save} className="max-w-2xl space-y-4 text-neutral-900">
      <Link href="/admin/orders" className="text-sm font-medium underline underline-offset-4">← Back to Orders</Link>
      <h1 className="mt-3 text-2xl font-bold">Add order</h1>
      <p className="text-sm text-neutral-500">For a sale agreed on WhatsApp. Stock is reduced when you save.</p>
      {text("customerName", "Customer name", true)}
      {text("customerPhone", "Phone", true)}
      {text("address", "Address")}
      {lines.map((line, i) => {
        const product = byId(line.productId);
        return (
          <div key={i} className="flex flex-wrap gap-2">
            <select required aria-label="Product" value={line.productId} onChange={(e) => change(i, { productId: e.target.value, color: "", size: "" })} className={`${FIELD} min-w-[12rem] flex-1`}>
              <option value="">Choose a product</option>
              {products.map((p) => (
                <option key={p._id} value={p._id} disabled={p.stock === 0}>{p.name} ({p.stock} left)</option>
              ))}
            </select>
            {!!product?.colors?.length && (
              <select required aria-label="Colour" value={line.color} onChange={(e) => change(i, { color: e.target.value })} className={FIELD}>
                <option value="">Colour</option>
                {product.colors.map((c) => <option key={c.name}>{c.name}</option>)}
              </select>
            )}
            {product?.category === "clothing" && (
              <select required aria-label="Size" value={line.size} onChange={(e) => change(i, { size: e.target.value })} className={FIELD}>
                <option value="">Size</option>
                {SIZES.map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
            <input type="number" min={1} aria-label="Quantity" value={line.quantity} onChange={(e) => change(i, { quantity: Math.max(1, Math.floor(Number(e.target.value)) || 1) })} className={`${FIELD} w-20`} />
            {lines.length > 1 && (
              <button type="button" onClick={() => setLines(lines.filter((_, n) => n !== i))} className="text-sm underline">Remove</button>
            )}
          </div>
        );
      })}
      <button type="button" onClick={() => setLines([...lines, LINE])} className="text-sm underline">+ Another item</button>
      <label className="block text-sm font-semibold">
        Total agreed (NPR). Leave empty for {money(listed)}.
        <input type="number" min={0} value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} className={`${FIELD} mt-1 block w-40 font-normal`} />
      </label>
      {text("note", "Private note")}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} />
        Paid
      </label>
      <button disabled={busy} className="bg-neutral-900 px-6 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save order"}</button>
    </form>
  );
}
