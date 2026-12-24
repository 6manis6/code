"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { useLang } from "@/contexts/LanguageContext";
import { whatsappLink } from "@/lib/shop";

// A chat button on every shop page: what is typed here opens in WhatsApp, ready to send.
export default function WhatsAppChat() {
  const { t } = useLang();
  const pathname = usePathname();
  const box = useRef<HTMLDetailsElement>(null);
  const [message, setMessage] = useState("");
  if (pathname.startsWith("/admin")) return null;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    window.open(whatsappLink([message.trim() || "Hi Kurama, I have a question."]), "_blank", "noopener");
    setMessage("");
    if (box.current) box.current.open = false;
  };

  return (
    <details ref={box} className="fixed bottom-4 right-4 z-40" onKeyDown={(e) => e.key === "Escape" && box.current && (box.current.open = false)}>
      <summary aria-label={t("Chat on WhatsApp")} className="flex h-14 w-14 cursor-pointer list-none items-center justify-center rounded-full bg-[#25d366] text-3xl text-white shadow-lg [&::-webkit-details-marker]:hidden">
        <FaWhatsapp aria-hidden />
      </summary>
      <form onSubmit={send} className="absolute bottom-16 right-0 w-[min(85vw,320px)] border border-neutral-200 bg-white p-4 shadow-xl">
        <label className="block text-sm font-semibold">
          {t("Chat with us on WhatsApp")}
          <textarea rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("Type your message")} className="mt-2 block w-full border border-neutral-300 p-2 font-normal" />
        </label>
        <button className="mt-3 min-h-[44px] w-full bg-neutral-900 font-bold text-white hover:bg-primary hover:text-neutral-900">
          {t("Send on WhatsApp")}
        </button>
      </form>
    </details>
  );
}
