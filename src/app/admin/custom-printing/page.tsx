"use client";

import Skeleton from "@/components/Skeleton";
import { money } from "@/lib/shop";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { FiImage, FiPlus, FiX } from "react-icons/fi";
import { uploadImage } from "@/components/PhotoEditor";
import { Custom, CustomCard, PrintItem } from "@/lib/custom";

const input = "mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal focus:border-neutral-900";

export default function CustomPrinting() {
  const [custom, setCustom] = useState<Custom | null>(null);
  const [saved, setSaved] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(""); // shown inside the pop-up, where a toast would be hidden
  const [open, setOpen] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // no defaults on failure: saving them would overwrite what is stored
    axios
      .get("/api/settings")
      .then((res) => {
        setCustom(res.data.data);
        setSaved(JSON.stringify(res.data.data));
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open) dialog.current?.close();
  }, [open]);

  if (failed) return <p role="alert">Could not load these settings. Check the database and refresh.</p>;
  if (!custom) return <Skeleton rows={2} />;

  const item = custom.items.find((i) => i.id === open);
  const card: CustomCard | undefined = open === "tee" || open === "mug" ? custom[open] : item;
  const set = (next: Partial<PrintItem>) =>
    setCustom((old) => {
      if (!old) return old;
      if (open === "tee" || open === "mug") return { ...old, [open]: { ...old[open], ...next } };
      return { ...old, items: old.items.map((i) => (i.id === open ? { ...i, ...next } : i)) };
    });

  const save = async (next: Custom) => {
    if (next.items.some((i) => !i.name.trim())) return setError("Give the product a name.");
    setBusy("Saving…");
    setError("");
    try {
      await axios.put("/api/settings", next);
      setCustom(next);
      setSaved(JSON.stringify(next));
      setOpen("");
      toast.success("Saved");
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Could not save.");
    } finally {
      setBusy("");
    }
  };

  const addCard = () => {
    const id = Date.now().toString(36);
    setCustom({ ...custom, items: [...custom.items, { id, name: "", image: "", price: 0, maxCm: 30, info: "", enabled: true }] });
    setError("");
    setOpen(id);
  };

  // closing without saving puts everything back
  const cancel = () => {
    setCustom(JSON.parse(saved));
    setError("");
    setOpen("");
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy("Uploading…");
    setError("");
    try {
      set({ image: await uploadImage(file) });
    } catch {
      setError("Photo upload failed. Check IMGBB_API_KEY.");
    } finally {
      setBusy("");
    }
  };

  const cards = [
    { ...custom.tee, key: "tee", name: "T-shirt" },
    { ...custom.mug, key: "mug", name: "Mug" },
    ...custom.items.map((i) => ({ ...i, key: i.id })),
  ];

  return (
    <div className="text-neutral-900">
      <h1 className="admin-title">Custom printing</h1>
      <p className="mt-1 text-sm text-neutral-500">Products customers can put their design on. Tap one to edit it.</p>

      <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.key}>
            <button type="button" onClick={() => setOpen(c.key)} className="group block h-full w-full border border-neutral-200 text-left hover:border-neutral-900">
              <span className="relative block aspect-square bg-neutral-100">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt="" className={`h-full w-full object-cover ${c.enabled ? "" : "opacity-40"}`} />
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-2 text-sm text-neutral-400">
                    <FiImage className="h-8 w-8" /> No photo yet
                  </span>
                )}
                {!c.enabled && <span className="absolute left-2 top-2 bg-neutral-900 px-2 py-1 text-xs font-semibold text-white">Hidden</span>}
              </span>
              <span className="block p-3">
                <span className="block truncate font-semibold">{c.name || "New product"}</span>
                <span className="block text-sm text-neutral-500">{c.price ? money(c.price) : "Price on request"}</span>
              </span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={addCard} className="flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 font-semibold hover:border-neutral-900">
            <FiPlus className="h-8 w-8" /> Add product
          </button>
        </li>
      </ul>

      <dialog
        ref={dialog}
        aria-labelledby="card-title"
        onCancel={(e) => {
          e.preventDefault();
          cancel();
        }}
        className="w-[min(94vw,480px)] bg-white p-0 text-neutral-900 backdrop:bg-black/50"
      >
        {card && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(custom);
            }}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
              <h2 id="card-title" className="truncate text-lg font-bold">
                {open === "tee" ? "T-shirt" : open === "mug" ? "Mug" : item?.name || "New product"}
              </h2>
              <button type="button" onClick={cancel} aria-label="Close" className="p-2">
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-sm font-semibold">
              <label className="relative flex h-44 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 bg-neutral-50 focus-within:border-neutral-900">
                {card.image ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={card.image} alt="" className="h-full w-full object-contain" />
                    <span className="absolute bottom-2 right-2 bg-neutral-900 px-2 py-1 text-xs text-white">Change photo</span>
                  </>
                ) : (
                  <>
                    <FiImage className="h-8 w-8 text-neutral-400" />
                    Add a plain photo of the product
                  </>
                )}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
              </label>

              {item && (
                <label className="block">
                  Name
                  <input autoFocus={!item.name} maxLength={60} value={item.name} placeholder="Hoodie, cap, frame…" onChange={(e) => set({ name: e.target.value })} className={input} />
                </label>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  Price (NPR)
                  <input type="number" min={0} value={card.price || ""} placeholder="On request" onChange={(e) => set({ price: Math.max(0, Number(e.target.value) || 0) })} className={input} />
                </label>
                {item && (
                  <label className="block">
                    Widest print (cm)
                    <input type="number" min={1} max={200} value={item.maxCm} onChange={(e) => set({ maxCm: Math.min(200, Math.max(1, Number(e.target.value) || 1)) })} className={input} />
                  </label>
                )}
              </div>
              <label className="block">
                Details for customers
                <textarea rows={3} maxLength={1000} value={card.info ?? ""} placeholder="Fabric, sizes, care" onChange={(e) => set({ info: e.target.value })} className={`${input} h-auto py-2`} />
              </label>
              <label className="flex min-h-[44px] items-center gap-2">
                <input type="checkbox" className="h-5 w-5 accent-neutral-900" checked={card.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
                Show in the shop
              </label>
              <p role="alert" className="text-red-700 empty:hidden">{error}</p>
            </div>

            <div className="flex items-center gap-3 border-t border-neutral-200 px-5 py-3">
              {item && (
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => confirm(`Delete ${item.name || "this product"}?`) && save({ ...custom, items: custom.items.filter((i) => i.id !== item.id) })}
                  className="text-sm text-red-700 underline"
                >
                  Delete
                </button>
              )}
              <button type="submit" disabled={!!busy} className="ml-auto min-h-[48px] bg-neutral-900 px-8 font-bold text-white disabled:opacity-50">
                {busy || "Save"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
