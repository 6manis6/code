"use client";

import Skeleton from "@/components/Skeleton";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import { customerWhatsApp, money } from "@/lib/shop";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import Link from "next/link";

const STATUS_OPTIONS = ["pending", "processing", "shipped", "completed", "cancelled"];
const label = (status: string) => (status === "shipped" ? "on the way" : status);

export default function AdminOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!localStorage.getItem("adminAuth")) {
      router.push("/admin");
      return;
    }
    fetchOrders();
  }, [router]);

  const fetchOrders = async () => {
    try {
      const res = await axios.get("/api/orders");
      setOrders(res.data.data);
    } catch {
      toast.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (
    id: string,
    changes: { status?: string; paid?: boolean; note?: string },
  ) => {
    try {
      await axios.patch(`/api/orders/${id}`, changes);
      toast.success("Order updated");
      fetchOrders();
    } catch (error) {
      toast.error(
        (axios.isAxiosError(error) && error.response?.data?.error) ||
          "Failed to update order",
      );
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm("Delete this order? This cannot be undone.")) return;
    try {
      await axios.delete(`/api/orders/${id}`);
      toast.success("Order deleted");
      setOrders((prev) => prev.filter((o) => o._id !== id));
    } catch {
      toast.error("Failed to delete order");
    }
  };

  if (loading) {
    return <Skeleton />;
  }

  const shown = orders.filter((o) => filter === "all" || o.status === filter);

  return (
    <div className="text-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="admin-title">Orders</h1>
        <Link href="/admin/add-order" className="admin-button">
          <FiPlus aria-hidden /> Add order
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-b border-neutral-200 text-sm">
        {["all", ...STATUS_OPTIONS].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            aria-pressed={filter === s}
            className="-mb-px border-b-2 border-transparent pb-2 capitalize text-neutral-500 aria-pressed:border-neutral-900 aria-pressed:font-semibold aria-pressed:text-neutral-900"
          >
            {label(s)} ({s === "all" ? orders.length : orders.filter((o) => o.status === s).length})
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <p className="py-16 text-center text-neutral-500">No orders here.</p>
      )}

      <div className="mt-4 space-y-3">
        {shown.map((order) => (
          <article key={order._id} className="border border-neutral-200 bg-white p-4 text-sm">
            <div className="flex justify-between gap-4">
              <div className="min-w-0 break-words">
                <p className="text-base font-semibold">{order.customerName}</p>
                <p className="text-neutral-500">
                  {[order.customerPhone, order.customerEmail].filter(Boolean).join(" · ")}
                </p>
                <p className="text-neutral-500">
                  {[order.chowk, order.wardNumber && `Ward ${order.wardNumber}`, order.city, order.district].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className="whitespace-nowrap text-right">
                <p className="text-base font-bold">{order.totalAmount ? money(order.totalAmount) : "Price to agree"}</p>
                <p className="text-neutral-500">
                  {new Date(order.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>

            <ul className="my-3 border-y border-neutral-100 py-2">
              {order.items.map((item: any, idx: number) => (
                <li key={idx} className="flex justify-between gap-4">
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <span>{item.price ? money(item.price * item.quantity) : "—"}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={order.status}
                onChange={(e) => handleUpdate(order._id, { status: e.target.value })}
                aria-label="Order status"
                className="h-9 border border-neutral-300 bg-white px-2 capitalize"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="accent-neutral-900"
                  checked={Boolean(order.paid)}
                  onChange={(e) => handleUpdate(order._id, { paid: e.target.checked })}
                />
                Paid
              </label>
              <input
                key={order.note}
                defaultValue={order.note}
                maxLength={500}
                aria-label="Private note"
                placeholder="Private note"
                onBlur={(e) =>
                  e.target.value !== (order.note ?? "") &&
                  handleUpdate(order._id, { note: e.target.value })
                }
                className="h-9 min-w-[10rem] flex-1 border border-neutral-300 px-2"
              />
              <a
                href={customerWhatsApp(
                  order.customerPhone,
                  `Hi ${order.customerName}, this is Kurama Collections about your order of ${money(order.totalAmount)}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 items-center bg-neutral-900 px-3 font-semibold text-white"
              >
                WhatsApp
              </a>
              <button
                onClick={() => handleDeleteOrder(order._id)}
                aria-label="Delete order"
                className="admin-delete"
              >
                <FiTrash2 className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
