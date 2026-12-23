"use client";

import Skeleton from "@/components/Skeleton";
import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { uploadImage } from "@/components/PhotoEditor";
import { Custom, CustomCard } from "@/lib/custom";

export default function CustomPrinting() {
  const [custom, setCustom] = useState<Custom | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // no defaults on failure: saving them would overwrite what is stored
    axios.get("/api/settings").then((res) => setCustom(res.data.data)).catch(() => toast.error("Failed to load"));
  }, []);

  if (!custom) return <Skeleton rows={2} />;

  const change = (key: keyof Custom, next: Partial<CustomCard>) =>
    setCustom((old) => old && { ...old, [key]: { ...old[key], ...next } });

  const photo = async (key: keyof Custom, file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      change(key, { image: await uploadImage(file) });
    } catch {
      toast.error("Photo upload failed");
    }
    setBusy(false);
  };

  const save = async () => {
    setBusy(true);
    try {
      await axios.put("/api/settings", custom);
      toast.success("Saved");
    } catch (err) {
      toast.error((axios.isAxiosError(err) && err.response?.data?.error) || "Failed to save");
    }
    setBusy(false);
  };

  return (
    <div className="max-w-2xl text-neutral-900">
      <h1 className="text-2xl font-bold">Custom printing</h1>
      {(["tee", "mug"] as const).map((key) => (
        <fieldset key={key} className="mt-4 space-y-3 border border-neutral-200 bg-white p-4">
          <legend className="px-1 font-semibold">{key === "tee" ? "Custom T-shirt" : "Custom mug"}</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={custom[key].enabled} onChange={(e) => change(key, { enabled: e.target.checked })} />
            Show in the shop
          </label>
          <label className="block text-sm">
            Price (NPR). Use 0 for “Price on request”.
            <input type="number" min={0} value={custom[key].price} onChange={(e) => change(key, { price: Math.max(0, Number(e.target.value) || 0) })} className="mt-1 block h-10 w-40 border border-neutral-300 px-2" />
          </label>
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={custom[key].image} alt="" className="h-20 w-20 border border-neutral-200 object-cover" />
            <label className="cursor-pointer border border-dashed border-neutral-400 px-3 py-2 text-sm">
              Change card photo
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => photo(key, e.target.files?.[0])} />
            </label>
          </div>
        </fieldset>
      ))}
      <button onClick={save} disabled={busy} className="mt-4 bg-neutral-900 px-6 py-3 font-semibold text-white disabled:opacity-50">
        {busy ? "Please wait…" : "Save"}
      </button>
    </div>
  );
}
