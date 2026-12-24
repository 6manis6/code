"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import { FiUpload, FiArrowLeft } from "react-icons/fi";
import Link from "next/link";
import PhotoEditor, { uploadImage } from "@/components/PhotoEditor";
import { ProductColor } from "@/types";
import { CATEGORIES } from "@/lib/shop";

export default function AddProduct() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [photos, setPhotos] = useState<{ images: string[]; colors: ProductColor[] }>({ images: [], colors: [] });
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    originalPrice: "",
    currentPrice: "",
    category: "clothing",
    stock: "",
    featured: false,
  });

  const price = Number(formData.currentPrice) || 0;
  // no old price means no discount
  const oldPrice = Number(formData.originalPrice) || price;

  useEffect(() => {
    if (!localStorage.getItem("adminAuth")) router.push("/admin");
  }, [router]);

  const set = (key: keyof typeof formData, value: string | boolean) => setFormData((old) => ({ ...old, [key]: value }));

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const fail = (message: string, section: string) => {
    toast.error(message);
    document.getElementById(section)?.setAttribute("open", "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (oldPrice < price) return fail("The old price must be higher than the price", "price");
    if (!imageFile) return fail("Add a main photo", "photos");
    setLoading(true);
    let image = "";
    try {
      image = await uploadImage(imageFile);
      await axios.post("/api/products", {
        name: formData.name,
        description: formData.description,
        price,
        originalPrice: oldPrice,
        category: formData.category,
        stock: parseInt(formData.stock),
        featured: formData.featured,
        image,
        ...photos,
      });
      toast.success("Product added");
      router.push("/admin/products");
    } catch (error) {
      const reason = axios.isAxiosError(error) && error.response?.data?.error;
      toast.error(reason || (image ? "Could not save the product" : "Photo upload failed. Check IMGBB_API_KEY."));
    } finally {
      setLoading(false);
    }
  };

  const input = "mt-1 block h-12 w-full border border-neutral-300 px-3 text-base font-normal focus:border-neutral-900";
  // A function, not a component: a component defined here would remount and lose typing focus.
  const section = (id: string, title: string, status: string, children: React.ReactNode, open = false) => (
    <details id={id} open={open || undefined} className="group border border-neutral-200">
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span className="flex min-w-0 items-center gap-3 text-sm font-normal text-neutral-500">
          <span className="truncate">{status}</span>
          <span aria-hidden className="text-xl group-open:rotate-45">+</span>
        </span>
      </summary>
      <div className="space-y-4 border-t border-neutral-100 p-4">{children}</div>
    </details>
  );

  return (
    <div className="max-w-2xl text-neutral-900">
      <Link href="/admin/products" className="flex items-center gap-2 font-medium hover:text-neutral-600">
        <FiArrowLeft /> Back to Products
      </Link>
      <h1 className="mb-4 mt-4 text-2xl font-bold">Add product</h1>

      {/* a required box inside a closed section cannot be focused, so open its section first */}
      <form
        onSubmit={handleSubmit}
        onInvalidCapture={(e) => (e.target as HTMLElement).closest("details")?.setAttribute("open", "")}
        className="space-y-3"
      >
        {section("photos", "1. Photos", imageFile ? "Main photo added" : "Needed", <>
          <label className="flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 p-4 text-center focus-within:border-neutral-900 hover:border-neutral-900">
            {imagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imagePreview} alt="Main photo" className="max-h-64" />
            ) : (
              <FiUpload className="text-3xl text-neutral-400" />
            )}
            <span className="text-sm font-semibold">{imageFile ? "Tap to change the main photo" : "Tap to add the main photo"}</span>
            <input type="file" accept="image/*" onChange={handleImageChange} className="sr-only" />
          </label>
          <PhotoEditor value={photos} onChange={setPhotos} />
        </>, true)}

        {section("details", "2. Name and details", formData.name || "Needed", <>
          <fieldset>
            <legend className="text-sm font-semibold">Type</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {CATEGORIES.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={formData.category === id} onClick={() => set("category", id)} className="min-h-[44px] border border-neutral-300 px-4 text-sm aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white">
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-semibold">
            Name
            <input required value={formData.name} onChange={(e) => set("name", e.target.value)} className={input} />
          </label>
          <label className="block text-sm font-semibold">
            Description
            <textarea required rows={5} value={formData.description} onChange={(e) => set("description", e.target.value)} placeholder="Fabric, sizes, print, care" className={`${input} h-auto py-2`} />
          </label>
        </>)}

        {section("price", "3. Price and stock", price ? `NPR ${price}${formData.stock ? `, ${formData.stock} in stock` : ""}` : "Needed", <>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold">
              Price (NPR)
              <input required type="number" inputMode="decimal" min={1} step="0.01" value={formData.currentPrice} onChange={(e) => set("currentPrice", e.target.value)} onWheel={(e) => e.currentTarget.blur()} className={input} />
            </label>
            <label className="block text-sm font-semibold">
              How many in stock
              <input required type="number" inputMode="numeric" min={0} value={formData.stock} onChange={(e) => set("stock", e.target.value)} onWheel={(e) => e.currentTarget.blur()} className={input} />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Old price, only if it is on sale
            <input type="number" inputMode="decimal" min={0} step="0.01" value={formData.originalPrice} onChange={(e) => set("originalPrice", e.target.value)} onWheel={(e) => e.currentTarget.blur()} className={input} />
          </label>
          {oldPrice > price && price > 0 && (
            <p className="text-sm">Shows as <b>NPR {price}</b> <s className="text-neutral-500">NPR {oldPrice}</s> ({Math.round((1 - price / oldPrice) * 100)}% off)</p>
          )}
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={formData.featured} onChange={(e) => set("featured", e.target.checked)} className="h-5 w-5 accent-neutral-900" />
            Featured product
          </label>
        </>)}

        <button type="submit" disabled={loading} className="sticky bottom-3 min-h-[56px] w-full bg-neutral-900 font-bold text-white hover:bg-neutral-700 disabled:opacity-50">
          {loading ? "Adding…" : "Add product"}
        </button>
      </form>
    </div>
  );
}
