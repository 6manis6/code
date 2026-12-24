import Header from "@/components/Header";
import { ProductSkeletons } from "@/components/ProductCard";

export default function Loading() {
  return (
    <div className="min-h-screen">
      <Header />
      <main aria-label="Loading" className="grid grid-cols-2 gap-3 px-3 pt-4 md:grid-cols-3 lg:gap-4 lg:px-8 xl:grid-cols-4">
        <ProductSkeletons count={8} />
      </main>
    </div>
  );
}
