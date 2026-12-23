"use client";

import Skeleton from "@/components/Skeleton";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { salesSummary } from "@/lib/sales";
import { money } from "@/lib/shop";
import toast from "react-hot-toast";
import {
  FiPackage,
  FiShoppingCart,
  FiImage,
  FiPlus,
  FiTrendingUp,
  FiAlertCircle,
} from "react-icons/fi";

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({
    products: 0,
    orders: 0,
    pending: 0,
    outOfStock: 0,
  });
  const [loading, setLoading] = useState(true);
  const [sales, setSales] = useState(() => salesSummary([]));

  useEffect(() => {
    if (!localStorage.getItem("adminAuth")) {
      router.push("/admin");
      return;
    }
    fetchStats();
  }, [router]);

  const fetchStats = async () => {
    try {
      const [productsRes, ordersRes] = await Promise.all([
        axios.get("/api/products"),
        axios.get("/api/orders"),
      ]);
      const products = productsRes.data.data as any[];
      const orders = ordersRes.data.data as any[];
      setSales(salesSummary(ordersRes.data.data));
      setStats({
        products: products.length,
        orders: orders.length,
        pending: orders.filter((o: any) => o.status === "pending").length,
        outOfStock: products.filter((p: any) => p.stock === 0).length,
      });
    } catch {
      toast.error("Failed to load stats");
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      label: "Total Products",
      value: stats.products,
      icon: FiPackage,
      color: "text-neutral-900",
    },
    {
      label: "Total Orders",
      value: stats.orders,
      icon: FiShoppingCart,
      color: "text-neutral-900",
    },
    {
      label: "Pending Orders",
      value: stats.pending,
      icon: FiTrendingUp,
      color: "text-neutral-900",
    },
    {
      label: "Out of Stock",
      value: stats.outOfStock,
      icon: FiAlertCircle,
      color: "text-red-500",
    },
  ];

  const quickLinks = [
    {
      href: "/admin/add-product",
      label: "Add New Product",
      icon: FiPlus,
      desc: "List a new item in the store",
    },
    {
      href: "/admin/products",
      label: "Manage Products",
      icon: FiPackage,
      desc: "Edit or delete existing products",
    },
    {
      href: "/admin/orders",
      label: "View Orders",
      icon: FiShoppingCart,
      desc: "Update order statuses",
    },
    {
      href: "/admin/banner",
      label: "Edit Banner",
      icon: FiImage,
      desc: "Manage homepage slideshow",
    },
  ];

  if (loading) {
    return <Skeleton />;
  }

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">
        Dashboard
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 mb-8 sm:mb-10">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white p-4 sm:p-6 border border-neutral-200 flex items-center gap-3 sm:gap-4"
          >
            <Icon className={`w-10 h-10 ${color} flex-shrink-0`} />
            <div>
              <p className="text-gray-500 text-sm">
                {label}
              </p>
              <p className="text-2xl sm:text-3xl font-bold">
                {value}
              </p>
            </div>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-semibold mb-1">Sales</h2>
      <p className="mb-4 text-sm text-neutral-500">Paid or completed orders, by order date (Nepal time).</p>
      <div className="mb-10 grid gap-4 md:grid-cols-3">
        <div className="border border-neutral-200 bg-white p-4">
          <p className="text-sm text-neutral-500">Today</p>
          <p className="text-2xl font-bold">{money(sales.today)}</p>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <p className="text-sm text-neutral-500">This month</p>
          <p className="text-2xl font-bold">{money(sales.month)}</p>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <p className="text-sm text-neutral-500">Best sellers</p>
          {sales.best.length === 0 && <p>Nothing sold yet</p>}
          <ol className="list-inside list-decimal text-sm">
            {sales.best.map((b) => (
              <li key={b.name}>{b.name} × {b.quantity}</li>
            ))}
          </ol>
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-4">
        Quick Actions
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {quickLinks.map(({ href, label, icon: Icon, desc }) => (
          <Link
            key={href}
            href={href}
            className="bg-white p-6 border border-neutral-200 border border-transparent hover:border-neutral-900 transition-all group"
          >
            <Icon className="w-8 h-8 text-neutral-900 mb-3 group-hover:scale-110 transition-transform" />
            <p className="font-semibold mb-1">{label}</p>
            <p className="text-sm text-gray-500">{desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
