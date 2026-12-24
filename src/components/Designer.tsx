"use client";

import { Suspense, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SIZES, money, whatsappLink } from "@/lib/shop";
import { useCustom } from "@/lib/useCustom";
import { useLang } from "@/contexts/LanguageContext";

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
  const { t } = useLang();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{t(legend)}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={OPTION}>
            {t(v)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// The design stays in the browser for preview only; the customer sends the file in the WhatsApp chat.
function DesignForm() {
  const { t } = useLang();
  const params = useSearchParams();
  const id = params.get("item"); // a card admin added
  const custom = useCustom();
  const card = custom.items.find((i) => i.id === id && i.enabled);
  const tee = !id && params.get("type") !== "mug";
  const kind = id ?? (tee ? "tee" : "mug");
  const { enabled, price, info } = id ? (card ?? { enabled: false, price: 0, info: "" }) : custom[tee ? "tee" : "mug"];
  const [color, setColor] = useState("Black");
  const [side, setSide] = useState("Front");
  const [size, setSize] = useState("");
  const [art, setArt] = useState({ url: "", name: "" });
  const [text, setText] = useState("");
  const [chosen, setScale] = useState<number | null>(null);
  // print width as a share of the preview; a mug face fits a bigger print than a shirt chest
  const maxScale = id ? 70 : tee ? 46 : 54;
  const scale = Math.min(chosen ?? (id ? 40 : tee ? 32 : 44), maxScale);
  const [quantity, setQuantity] = useState(1);
  // where the design sits, as a share of the preview; kept per product so a mug does not inherit the shirt's spot
  const [moved, setMoved] = useState<{ kind: string; x: number; y: number } | null>(null);
  const grab = useRef({ x: 0, y: 0 });
  const [turn, setTurn] = useState(0);
  const pull = useRef({ distance: 1, scale: 1 });
  // distance from the design's middle to the pointer, for the corner handle
  const fromMiddle = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.parentElement!.getBoundingClientRect();
    return Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2) || 1;
  };
  const home = id ? { x: 50, y: 50 } : tee ? { x: 50, y: 48 } : { x: 58, y: 52 };
  const at = moved && moved.kind === kind ? moved : home;
  const moveTo = (x: number, y: number) => setMoved({ kind, x: Math.min(75, Math.max(25, x)), y: Math.min(78, Math.max(22, y)) });
  const dx = at.x - home.x;
  const dy = at.y - home.y;
  const place = [dy < -6 ? "upper" : dy > 6 ? "lower" : "", dx < -5 ? "left" : dx > 5 ? "right" : ""].filter(Boolean).join(" ") || "centre";
  const onDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.parentElement!.getBoundingClientRect();
    moveTo(((e.clientX - box.left) / box.width) * 100 - grab.current.x, ((e.clientY - box.top) / box.height) * 100 - grab.current.y);
  };
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  // shortcut: estimated from the preview's proportions; measure a real print and adjust the factor
  const widthCm = id ? Math.max(1, Math.round((scale / maxScale) * (card?.maxCm ?? 1))) : Math.round(scale * (tee ? 0.65 : 1 / 6));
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
    if (!name.trim() || phone.replace(/\D/g, "").length < 7) return setError("Add your name and phone number.");
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address");
    setError("");
    // opened before saving, or the browser blocks it as a popup
    window.open(
      whatsappLink([
        "Hi Kurama, I want a custom order:",
        tee
          ? `- DTF T-shirt: ${color}, size ${size}, ${side.toLowerCase()} print about ${widthCm} cm wide, placed ${place}${turn ? `, turned ${turn}°` : ""} x ${quantity}${price ? `: ${money(price * quantity)}` : ""}`
          : `- ${card?.name ?? "Mug"}, print about ${widthCm} cm wide, placed ${place}${turn ? `, turned ${turn}°` : ""} x ${quantity}${price ? `: ${money(price * quantity)}` : ""}`,
        ...(text.trim() ? [`Text: ${text.trim()}`] : []),
        ...(art.url ? [`I will send my design (${art.name}) in this chat.`] : []),
      ]),
      "_blank",
      "noopener",
    );
    const request = { type: id ? "card" : tee ? "tee" : "mug", cardId: id, name, phone, email, color, side, size, widthCm, place, turn, quantity, text };
    fetch("/api/orders/custom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request), keepalive: true })
      .then((res) => res.ok || Promise.reject())
      .catch(() => setError("We could not save your request. Please send the WhatsApp message so we have it."));
  };

  const artwork = (
    <div
      tabIndex={0}
      aria-label={t("Your design. Drag it, or use the arrow keys, to move it.")}
      onPointerDown={(e) => {
        const box = e.currentTarget.parentElement!.getBoundingClientRect();
        grab.current = { x: ((e.clientX - box.left) / box.width) * 100 - at.x, y: ((e.clientY - box.top) / box.height) * 100 - at.y };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={onDrag}
      onKeyDown={(e) => {
        const step: Record<string, number[]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };
        if (!step[e.key]) return;
        e.preventDefault();
        moveTo(at.x + step[e.key][0], at.y + step[e.key][1]);
      }}
      className="cursor-move touch-none select-none absolute flex flex-col items-center gap-1 text-center font-bold leading-tight [overflow-wrap:anywhere]"
      style={{
        transform: `translate(-50%, -50%) rotate(${turn}deg)`,
        left: `${at.x}%`,
        top: `${at.y}%`,
        width: `${scale}cqw`,
        fontSize: `${scale / 8}cqw`,
        color: tee && color !== "White" ? "#fff" : "#111",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {art.url && <img src={art.url} alt={t("Your design")} draggable={false} className="w-full object-contain" style={{ maxHeight: `${scale}cqw` }} />}
      {text || (art.url ? "" : t("Your design"))}
      {/* pointer only, like the corner below: the Rotate slider does the same from the keyboard */}
      <span
        aria-hidden
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          e.stopPropagation();
          const box = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect();
          const x = e.clientX - box.left - (at.x / 100) * box.width;
          const y = e.clientY - box.top - (at.y / 100) * box.height;
          setTurn(Math.round((Math.atan2(x, -y) * 180) / Math.PI / 5) * 5); // straight up is 0
        }}
        className="absolute -top-9 left-1/2 flex h-6 w-6 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border-2 border-neutral-900 bg-white text-sm text-neutral-900"
      >
        ↻
      </span>
      <span
        aria-hidden
        onPointerDown={(e) => {
          e.stopPropagation();
          pull.current = { distance: fromMiddle(e), scale };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          e.stopPropagation();
          setScale(Math.round(Math.min(maxScale, Math.max(8, (pull.current.scale * fromMiddle(e)) / pull.current.distance))));
        }}
        className="absolute -bottom-3 -right-3 h-6 w-6 cursor-nwse-resize rounded-full border-2 border-neutral-900 bg-white"
      />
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
        ) : id ? (
          card?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.image} alt={card.name} className="h-full w-full object-contain" />
          )
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/shop/mug-blank.jpg" alt={t("Blank mug")} className="h-full w-full object-cover" />
        )}
        {artwork}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap gap-2 text-sm font-semibold">
          {[
            { key: "tee", href: "/design", label: t("T-shirt") },
            { key: "mug", href: "/design?type=mug", label: t("Mug") },
            ...custom.items.filter((i) => i.enabled).map((i) => ({ key: i.id, href: `/design?item=${i.id}`, label: i.name })),
          ].map((tab) => (
            <Link key={tab.key} href={tab.href} aria-current={tab.key === kind ? "page" : undefined} className="min-h-[44px] border border-neutral-900 px-5 py-2.5 aria-[current]:bg-neutral-900 aria-[current]:text-white">
              {tab.label}
            </Link>
          ))}
        </div>
        <h1 className="text-3xl font-bold">{id ? (card?.name ?? "") : t(tee ? "Custom DTF T-shirt" : "Custom mug")}</h1>
        {!id && (
          <Link href={`/collections?category=${tee ? "clothing" : "mugs"}`} className="underline underline-offset-4">
          {t("Or choose a ready-made design")}
        </Link>
        )}
        <p className="text-lg">{!enabled ? t("Not available right now") : price ? money(price) : t("Price on request")}</p>

        {tee && (
          <>
            <Choice legend="Colour" values={Object.keys(COLORS)} value={color} onChange={setColor} />
            <Choice legend="Print side" values={["Front", "Back"]} value={side} onChange={setSide} />
            <Choice legend="Size" values={SIZES} value={size} onChange={setSize} />
          </>
        )}

        <label className="cursor-pointer border-2 border-dashed border-neutral-400 p-3 text-center font-semibold focus-within:border-primary hover:border-primary">
          {art.name || t("Upload your design")}
          <small className="block font-normal text-neutral-500">{t("PNG, JPG or WebP")}</small>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pickFile(e.target.files?.[0])} className="sr-only" />
        </label>
        <label className="text-sm font-semibold">
          {t("Name or message")}
          <input value={text} maxLength={48} onChange={(e) => setText(e.target.value)} className="mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal" />
        </label>
        <fieldset className="border border-neutral-200 p-3 text-sm font-semibold">
          <div className="grid grid-cols-2 gap-4">
            <label>
              {t("Size: about {n} cm", { n: widthCm })}
              <input type="range" min={8} max={maxScale} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="mt-2 w-full accent-neutral-900" />
            </label>
            <label>
              {t("Rotate: {n}°", { n: turn })}
              <input type="range" min={-180} max={180} step={5} value={turn} onChange={(e) => setTurn(Number(e.target.value))} className="mt-2 w-full accent-neutral-900" />
            </label>
          </div>
          <p className="mt-2 flex justify-between gap-3 font-normal text-neutral-500">
            {t("Or drag the design on the picture.")}
            <button type="button" onClick={() => { setMoved(null); setScale(null); setTurn(0); }} className="font-semibold text-neutral-900 underline underline-offset-4">
              {t("Reset")}
            </button>
          </p>
        </fieldset>
        <div className="grid grid-cols-[1fr_1fr_5rem] gap-3 text-sm font-semibold">
          <label>
            {t("Your name")}
            <input value={name} autoComplete="name" maxLength={60} onChange={(e) => setName(e.target.value)} className="mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal" />
          </label>
          <label>
            {t("Phone")}
            <input type="tel" value={phone} autoComplete="tel" maxLength={20} onChange={(e) => setPhone(e.target.value)} className="mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal" />
          </label>
          <label>
            {t("Qty")}
            <input type="number" min={1} max={99} value={quantity} onChange={(e) => setQuantity(Math.min(99, Math.max(1, Math.floor(Number(e.target.value)) || 1)))} className="mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal" />
          </label>
        </div>

        <label className="text-sm font-semibold">
          {t("Email (optional, for updates)")}
          <input type="email" autoComplete="email" maxLength={100} value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 block h-11 w-full border border-neutral-300 px-3 font-normal" />
        </label>
        <p role="alert" className="text-sm text-red-700 empty:hidden">{t(error)}</p>
        <button onClick={order} disabled={!enabled} className="disabled:opacity-40 min-h-[56px] bg-neutral-900 font-bold text-white hover:bg-primary hover:text-neutral-900">
          {t("Order on WhatsApp")}
        </button>
        <p className="text-sm text-neutral-500">
          {t("Send your design file in the chat. We confirm the design and delivery charge before you pay by bank transfer.")}
        </p>
        {info && (
          <details open className="border-y border-neutral-900 py-4">
            <summary className="cursor-pointer text-lg font-bold">{t("Details")}</summary>
            <p className="whitespace-pre-line pt-3">{info}</p>
          </details>
        )}
      </div>
    </div>
  );
}

export default function Designer() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow px-4 pt-7 lg:px-14">
        <Suspense>
          <DesignForm />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
