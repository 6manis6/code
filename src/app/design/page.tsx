"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SIZES, money, whatsappLink } from "@/lib/shop";
import { useCustom } from "@/lib/useCustom";

const COLORS: Record<string, string> = {
  Black: "#161616",
  White: "#ffffff",
  Red: "#a32020",
  Navy: "#1c2a4a",
};
const SHIRT =
  "M148 48C165 76 235 76 252 48L300 66C322 75 336 92 344 116L372 188 316 210 298 172C296 230 298 300 302 356 240 367 160 367 98 356 102 300 104 230 102 172L84 210 28 188 56 116C64 92 78 75 100 66Z";
const OPTION =
  "h-11 border border-neutral-300 px-4 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white";

function Choice({ legend, values, value, onChange }: {
  legend: string;
  values: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={OPTION}>
            {v}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// The design stays in the browser for preview only; the customer sends the file in the WhatsApp chat.
function Designer() {
  const tee = useSearchParams().get("type") !== "mug";
  const { enabled, price } = useCustom()[tee ? "tee" : "mug"];
  const [color, setColor] = useState("Black");
  const [side, setSide] = useState("Front");
  const [size, setSize] = useState("");
  const [art, setArt] = useState({ url: "", name: "" });
  const [text, setText] = useState("");
  const [scale, setScale] = useState(26);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  const pickFile = (file?: File) => {
    if (art.url) URL.revokeObjectURL(art.url);
    setArt({ url: "", name: "" });
    setError("");
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Use a PNG, JPG or WebP image.");
      return;
    }
    setArt({ url: URL.createObjectURL(file), name: file.name });
  };

  const order = () => {
    if (tee && !size) return setError("Choose a size.");
    if (!art.url && !text.trim()) return setError("Upload a design or type a message.");
    setError("");
    window.open(
      whatsappLink([
        "Hi Kurama, I want a custom order:",
        tee
          ? `- DTF T-shirt: ${color}, size ${size}, ${side.toLowerCase()} print x ${quantity}${price ? `: ${money(price * quantity)}` : ""}`
          : `- Mug x ${quantity}${price ? `: ${money(price * quantity)}` : ""}`,
        ...(text.trim() ? [`Text: ${text.trim()}`] : []),
        ...(art.url ? [`I will send my design (${art.name}) in this chat.`] : []),
      ]),
      "_blank",
      "noopener",
    );
  };

  const artwork = (
    <div
      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center font-bold leading-tight [overflow-wrap:anywhere]"
      style={{
        left: tee ? "50%" : "59.5%",
        top: tee ? "48%" : "54%",
        width: `${scale}cqw`,
        fontSize: `${scale / 8}cqw`,
        color: tee && color !== "White" ? "#fff" : "#111",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {art.url && <img src={art.url} alt="Your design" className="object-contain" style={{ maxHeight: `${scale}cqw` }} />}
      {text || (art.url ? "" : "Your design")}
    </div>
  );

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-10 md:grid-cols-2">
      <div className="relative grid aspect-square place-items-center overflow-hidden bg-neutral-100 [container-type:inline-size] md:sticky md:top-24">
        {tee ? (
          <svg viewBox="0 0 400 400" aria-hidden className="h-[94%] w-[94%] drop-shadow-lg">
            {/* the back has a much shallower neckline */}
            <path d={side === "Back" ? SHIRT.replace("C165 76 235 76", "C165 58 235 58") : SHIRT} fill={COLORS[color]} />
            <path d={side === "Back" ? "M148 48c17 10 87 10 104 0" : "M148 48c17 30 87 30 104 0"} fill="none" stroke="#888" />
          </svg>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/shop/mug-blank.jpg" alt="Blank mug" className="h-full w-full object-cover" />
        )}
        {artwork}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex border border-neutral-900 text-center text-sm font-semibold">
          <Link href="/design" aria-current={tee ? "page" : undefined} className="flex-1 py-2.5 aria-[current]:bg-neutral-900 aria-[current]:text-white">T-shirt</Link>
          <Link href="/design?type=mug" aria-current={tee ? undefined : "page"} className="flex-1 py-2.5 aria-[current]:bg-neutral-900 aria-[current]:text-white">Mug</Link>
        </div>
        <h1 className="text-3xl font-bold">{tee ? "Custom DTF T-shirt" : "Custom mug"}</h1>
        <Link href={`/collections?category=${tee ? "clothing" : "mugs"}`} className="underline underline-offset-4">
          Or choose a ready-made design
        </Link>
        <p className="text-lg">{!enabled ? "Not available right now" : price ? money(price) : "Price on request"}</p>

        {tee && (
          <>
            <Choice legend="Colour" values={Object.keys(COLORS)} value={color} onChange={setColor} />
            <Choice legend="Print side" values={["Front", "Back"]} value={side} onChange={setSide} />
            <Choice legend="Size" values={SIZES} value={size} onChange={setSize} />
          </>
        )}

        <label className="cursor-pointer border-2 border-dashed border-neutral-400 p-3 text-center font-semibold focus-within:border-primary hover:border-primary">
          {art.name || "Upload your design"}
          <small className="block font-normal text-neutral-500">PNG, JPG or WebP</small>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pickFile(e.target.files?.[0])} className="sr-only" />
        </label>
        <label className="text-sm font-semibold">
          Name or message
          <input value={text} maxLength={48} onChange={(e) => setText(e.target.value)} className="mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal" />
        </label>
        <div className="grid grid-cols-2 gap-4 text-sm font-semibold">
          <label>
            Print size
            <input type="range" min={14} max={34} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="mt-3 w-full accent-neutral-900" />
          </label>
          <label>
            Quantity
            <input type="number" min={1} max={99} value={quantity} onChange={(e) => setQuantity(Math.min(99, Math.max(1, Math.floor(Number(e.target.value)) || 1)))} className="mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal" />
          </label>
        </div>

        <p role="alert" className="text-sm text-red-700 empty:hidden">{error}</p>
        <button onClick={order} disabled={!enabled} className="disabled:opacity-40 min-h-[56px] bg-neutral-900 font-bold text-white hover:bg-primary hover:text-neutral-900">
          Order on WhatsApp
        </button>
        <p className="text-sm text-neutral-500">
          Send your design file in the chat. We confirm the design and delivery charge before you pay by bank transfer.
        </p>
      </div>
    </div>
  );
}

export default function DesignPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow px-4 pt-7 lg:px-14">
        <Suspense>
          <Designer />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
