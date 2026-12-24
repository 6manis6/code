"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import Skeleton from "@/components/Skeleton";
import { customerWhatsApp, money } from "@/lib/shop";

export default function AdminCustomers() {
  const router = useRouter();
  const [people, setPeople] = useState<any[] | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("adminAuth")) return router.push("/admin");
    axios
      .get("/api/customers")
      .then((res) => setPeople(res.data.data))
      .catch(() => {
        toast.error("Failed to fetch customers");
        setPeople([]);
      });
  }, [router]);

  if (!people) return <Skeleton />;
  const shown = people.filter((p) => `${p.name} ${p.email} ${p.phone}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="text-neutral-900">
      <h1 className="admin-title">Customers</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {people.length} in total, {people.filter((p) => p.offers).length} said yes to offers. Spent counts paid or completed orders.
      </p>
      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search customers" placeholder="Search name, email or phone" className="mt-4 h-11 w-full max-w-sm border border-neutral-300 px-3" />
      {shown.length === 0 ? (
        <p className="py-16 text-center text-neutral-500">No customers here.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b border-neutral-900">
              <tr>{["Name", "Contact", "Orders", "Spent", "Account", "Offers"].map((h) => <th key={h} className="py-2 pr-6">{h}</th>)}</tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className="border-b border-neutral-200">
                  <td className="py-3 pr-6 font-semibold">{p.name}</td>
                  <td className="py-3 pr-6">
                    {p.email && <span className="block">{p.email}</span>}
                    {p.phone && <a href={customerWhatsApp(p.phone, `Hi ${p.name}, this is Kurama Collections.`)} target="_blank" rel="noreferrer" className="underline">{p.phone}</a>}
                  </td>
                  <td className="py-3 pr-6">{p.orders}</td>
                  <td className="py-3 pr-6">{money(p.spent)}</td>
                  <td className="py-3 pr-6">{p.account ? "Yes" : "No"}</td>
                  <td className="py-3 pr-6">{p.offers ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
