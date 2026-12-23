"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import { FiUpload, FiArrowLeft } from "react-icons/fi";
import Link from "next/link";
import PhotoEditor, { uploadImage } from "@/components/PhotoEditor";
import { ProductColor } from "@/types";

export default function AddProduct() {
  const PRICE_MAX = 200000;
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
    category: "figures",
    stock: "",
    featured: false,
  });

  const originalPriceValue = Number(formData.originalPrice) || 0;
  const currentPriceValue = Number(formData.currentPrice) || 0;
  const discountPercent =
    originalPriceValue > 0
      ? Math.max(
          0,
          Math.round(
            ((originalPriceValue -
              Math.min(currentPriceValue, originalPriceValue)) /
              originalPriceValue) *
              100,
          ),
        )
      : 0;

  const preventWheelChange = (e: React.WheelEvent<HTMLInputElement>) => {
    e.preventDefault();
    e.currentTarget.blur();
  };

  const preventArrowStep = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const target = e.target as HTMLInputElement;
    const value = target.type === "checkbox" ? target.checked : target.value;
    setFormData((prev) => ({ ...prev, [target.name]: value }));
  };

  useEffect(() => {
    const isAuth = localStorage.getItem("adminAuth");
    if (!isAuth) {
      router.push("/admin");
    }
  }, [router]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (currentPriceValue >= originalPriceValue) {
      toast.error("Current price must be lower than original price");
      return;
    }

    if (!imageFile) {
      toast.error("Please select an image");
      return;
    }

    setLoading(true);

    try {
      const imageUrl = await uploadImage(imageFile);

      // Create product
      const productData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.currentPrice),
        originalPrice: parseFloat(formData.originalPrice),
        category: formData.category,
        stock: parseInt(formData.stock),
        featured: formData.featured,
        image: imageUrl,
        ...photos,
      };

      await axios.post("/api/products", productData);
      toast.success("Product added successfully!");
      router.push("/admin/products");
    } catch (error) {
      toast.error("Failed to add product");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link
          href="/admin/products"
          className="flex items-center gap-2 text-primary hover:text-primary-dark font-medium"
        >
          <FiArrowLeft /> Back to Products
        </Link>
      </div>

      <div className="bg-white dark:bg-dark-card p-4 sm:p-8 rounded-xl shadow">
        <h1 className="text-2xl sm:text-3xl font-display tracking-widest font-bold mb-6 dark:text-white">
          ADD PRODUCT
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 dark:text-gray-300">
              Product Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 dark:text-gray-300">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              rows={4}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 dark:text-gray-300">
                Original Price (NPR)
              </label>
              <input
                type="number"
                name="originalPrice"
                step="0.01"
                min="0"
                value={formData.originalPrice}
                onChange={handleInputChange}
                onWheel={preventWheelChange}
                onKeyDown={preventArrowStep}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 dark:text-gray-300">
                Stock
              </label>
              <input
                type="number"
                value={formData.stock}
                onChange={(e) =>
                  setFormData({ ...formData, stock: e.target.value })
                }
                min="0"
                onWheel={preventWheelChange}
                onKeyDown={preventArrowStep}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 dark:text-gray-300">
              Current Price (NPR)
            </label>
            <input
              type="number"
              name="currentPrice"
              step="0.01"
              min="0"
              value={formData.currentPrice}
              onChange={handleInputChange}
              onWheel={preventWheelChange}
              onKeyDown={preventArrowStep}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
            <div className="mt-3 rounded-lg border border-gray-200 dark:border-gray-700 p-3 bg-gray-50 dark:bg-gray-800/50">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Price Preview
              </p>
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold text-primary">
                  NPR {currentPriceValue.toLocaleString("en-IN")}
                </span>
                {originalPriceValue > currentPriceValue && (
                  <span className="text-sm line-through text-gray-500 dark:text-gray-400">
                    NPR {originalPriceValue.toLocaleString("en-IN")}
                  </span>
                )}
                <span className="text-sm font-semibold text-primary">
                  {discountPercent}% OFF
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 dark:text-gray-300">
              Category
            </label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="figures">Figures</option>
              <option value="clothing">Clothing</option>
              <option value="mugs">Mugs</option>
              <option value="accessories">Accessories</option>
              <option value="game">Games</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) =>
                  setFormData({ ...formData, featured: e.target.checked })
                }
                className="w-4 h-4"
              />
              <span className="text-sm font-medium dark:text-gray-300">
                Featured Product
              </span>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 dark:text-gray-300">
              Product Image
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
              {imagePreview ? (
                <div>
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-h-64 mx-auto mb-4 rounded"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview("");
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    Remove Image
                  </button>
                </div>
              ) : (
                <div>
                  <FiUpload className="mx-auto text-4xl text-gray-400 mb-2" />
                  <p className="text-gray-600 dark:text-gray-400 mb-2">
                    Click to upload image
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="cursor-pointer bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg inline-block transition-colors"
                  >
                    Choose File
                  </label>
                </div>
              )}
            </div>
          </div>

          <PhotoEditor value={photos} onChange={setPhotos} />

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 disabled:opacity-50"
          >
            {loading ? "Adding Product..." : "Add Product"}
          </button>
        </form>
      </div>
    </div>
  );
}
