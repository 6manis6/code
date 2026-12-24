"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiHome,
  FiPackage,
  FiShoppingCart,
  FiImage,
  FiLogOut,
  FiMail,
  FiStar,
  FiPrinter,
  FiMenu,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useState } from "react";

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: FiHome },
  { href: "/admin/products", label: "Products", icon: FiPackage },
  { href: "/admin/orders", label: "Orders", icon: FiShoppingCart },
  { href: "/admin/customers", label: "Customers", icon: FiUsers },
  { href: "/admin/messages", label: "Messages", icon: FiMail },
  { href: "/admin/custom-printing", label: "Custom printing", icon: FiPrinter },
  { href: "/admin/reviews", label: "Reviews", icon: FiStar },
  { href: "/admin/banner", label: "Banner", icon: FiImage },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Login page — render bare (no sidebar)
  if (pathname === "/admin") {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    localStorage.removeItem("adminAuth");
    setMobileNavOpen(false);
    router.push("/admin");
  };

  const handleNavClick = () => {
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-white md:flex">
      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur border-b">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kc-small.png" alt="KC" className="h-8 w-8 object-contain" />
            <div>
              <p className="text-neutral-900 text-xs font-bold leading-tight">
                KURAMA
              </p>
              <p className="text-[10px] text-gray-500 tracking-wider">
                ADMIN PANEL
              </p>
            </div>
          </Link>
          <button
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className="p-2 border"
            aria-label="Toggle navigation"
          >
            {mobileNavOpen ? (
              <FiX className="w-5 h-5" />
            ) : (
              <FiMenu className="w-5 h-5" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile drawer backdrop */}
      {mobileNavOpen && (
        <button
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          aria-label="Close menu"
        />
      )}

      {/* Sidebar / drawer */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-72 md:w-64 bg-white flex flex-col flex-shrink-0 transform transition-transform duration-200 md:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="p-6 border-b hidden md:block">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kc-small.png" alt="KC" className="h-10 w-10 object-contain" />
            <div>
              <p className="text-neutral-900 text-sm font-bold leading-tight">
                KURAMA
              </p>
              <p className="text-xs text-gray-500 tracking-wider">
                ADMIN PANEL
              </p>
            </div>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href === "/admin/orders" && pathname === "/admin/add-order");
            return (
              <Link
                key={href}
                href={href}
                onClick={handleNavClick}
                className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-neutral-900 text-white"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 transition-colors"
          >
            <FiLogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-5xl">{children}</div>
        </main>
    </div>
  );
}
