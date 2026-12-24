"use client";

import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { ProductColor } from "@/types";
import { shrinkPhoto } from "@/lib/shrink";

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  const photo = await shrinkPhoto(file);
  // Vercel refuses request bodies over 4.5 MB
  if (photo.size > 4_000_000) {
    toast.error("This file is over 4 MB. Use a smaller one.");
    throw new Error("File too big");
  }
  form.append("image", photo);
  const res = await axios.post("/api/upload", form);
  return res.data.data.url;
}

type Photos = { images: string[]; colors: ProductColor[] };

function PhotoRow({ label, urls, onChange }: { label: string; urls: string[]; onChange: (urls: string[]) => void }) {
  const [busy, setBusy] = useState(false);

  const add = async (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    setBusy(true);
    const added: string[] = [];
    try {
      for (const file of files) added.push(await uploadImage(file));
    } catch {
      toast.error("A photo failed to upload");
    }
    setBusy(false);
    if (added.length) onChange([...urls, ...added]);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {urls.map((url) => (
        <button key={url} type="button" onClick={() => onChange(urls.filter((u) => u !== url))} aria-label="Remove photo" title="Remove photo" className="relative h-16 w-16 border border-neutral-300">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="h-full w-full object-cover" />
          <span aria-hidden className="absolute right-0 top-0 bg-neutral-900 px-1 text-xs text-white">×</span>
        </button>
      ))}
      <label className="cursor-pointer border border-dashed border-neutral-400 px-3 py-2 text-sm focus-within:border-neutral-900">
        {busy ? "Uploading…" : `+ ${label}`}
        <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => add(e.target)} />
      </label>
    </div>
  );
}

// Save the form only after uploads finish: a photo still uploading is not in the list yet.
export default function PhotoEditor({ value, onChange }: { value: Photos; onChange: (next: (old: Photos) => Photos) => void }) {
  const [name, setName] = useState("");

  const addColor = () => {
    const color = name.trim();
    if (!color) return;
    if (value.colors.some((c) => c.name.toLowerCase() === color.toLowerCase())) {
      toast.error("That colour is already there");
      return;
    }
    onChange((old) => ({ ...old, colors: [...old.colors, { name: color, images: [] }] }));
    setName("");
  };

  return (
    <div className="space-y-3 border border-neutral-200 p-3">
      <p className="text-sm font-semibold">More photos</p>
      <PhotoRow label="Add photos" urls={value.images} onChange={(images) => onChange((old) => ({ ...old, images }))} />
      <p className="pt-2 text-sm font-semibold">Colours (optional)</p>
      {value.colors.map((color) => (
        <div key={color.name} className="space-y-2 border-t border-neutral-100 pt-2">
          <div className="flex justify-between text-sm">
            <b>{color.name}</b>
            <button type="button" className="underline" onClick={() => onChange((old) => ({ ...old, colors: old.colors.filter((c) => c.name !== color.name) }))}>
              Remove colour
            </button>
          </div>
          <PhotoRow
            label={`Add ${color.name} photos`}
            urls={color.images}
            onChange={(images) => onChange((old) => ({ ...old, colors: old.colors.map((c) => (c.name === color.name ? { ...c, images } : c)) }))}
          />
        </div>
      ))}
      <div className="flex gap-2">
        <input
          value={name}
          maxLength={30}
          aria-label="New colour name"
          placeholder="Colour name, e.g. Black"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addColor();
            }
          }}
          className="h-10 min-w-0 flex-1 border border-neutral-300 px-2 text-sm"
        />
        <button type="button" onClick={addColor} className="bg-neutral-900 px-3 text-sm font-semibold text-white">
          Add colour
        </button>
      </div>
    </div>
  );
}
