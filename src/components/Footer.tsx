"use client";

import Link from "next/link";
import { FaYoutube } from "react-icons/fa";
import { CATEGORIES } from "@/lib/shop";

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-neutral-200 px-4 py-14 lg:px-14 text-neutral-500">
      <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <b className="text-neutral-900">Kurama Collections</b>
          <p className="my-3 text-2xl font-bold text-neutral-900">
            Your design, printed in Nepal.
          </p>
          <p>Arjundhara-6, Jhapa, Nepal</p>
        </div>
        <ul className="space-y-3">
          {CATEGORIES.map(({ id, label }) => (
            <li key={id}>
              <Link href={`/collections?category=${id}`} className="hover:text-neutral-900">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="space-y-3">
          <li><Link href="/design" className="hover:text-neutral-900">Design your own</Link></li>
          <li><Link href="/blog" className="hover:text-neutral-900">Blog</Link></li>
          <li><Link href="/about" className="hover:text-neutral-900">About</Link></li>
          <li><Link href="/contact" className="hover:text-neutral-900">Contact</Link></li>
          <li><Link href="/policies" className="hover:text-neutral-900">Delivery, returns, privacy</Link></li>
        </ul>
        <div className="col-span-2 space-y-3 md:col-span-1">
          <p>We accept bank transfer.</p>
          <a
            href="https://www.youtube.com/@YourSenpAiiii"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 hover:text-neutral-900"
          >
            <FaYoutube className="text-red-600" /> Your SenpAi
          </a>
        </div>
      </div>
      <p className="mt-12 text-sm">
        &copy; {new Date().getFullYear()} Kurama Collections
      </p>
    </footer>
  );
}
