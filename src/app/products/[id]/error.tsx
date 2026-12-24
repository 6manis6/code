"use client";

export default function ProductError() {
  return (
    <p className="px-4 py-20 text-center">
      We could not load this product. <a href="/collections" className="underline">See all products</a>
    </p>
  );
}
