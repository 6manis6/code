"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import axios from "axios";

const SEEN = "kc_signup_popup";

export default function SignupPopup() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code" | "done">("email");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pathname = usePathname();
  const hidden = pathname.startsWith("/admin") || pathname === "/cart" || pathname === "/account";

  useEffect(() => {
    if (hidden || localStorage.getItem(SEEN) || dialog.current?.open) return;
    dialog.current?.showModal();
  }, [hidden]);

  const close = () => dialog.current?.close();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await axios.post("/api/signup", step === "code" ? { email, code } : { email });
      setStep(step === "email" ? "code" : "done");
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const input = "h-12 w-full border border-neutral-500 px-4";
  const button = "h-12 w-full text-sm font-semibold uppercase";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="signup-title"
      onClose={() => localStorage.setItem(SEEN, "1")}
      className="w-[min(92vw,820px)] bg-white p-0 backdrop:bg-black/60"
    >
      <div className="grid md:grid-cols-[2fr_1fr]">
        <div className="px-6 py-12 text-center sm:px-10">
          <h2 id="signup-title" className="text-3xl">Get 10% off your first order.</h2>
          <p className="mt-3 text-neutral-700">
            {step === "email" && "Sign up with your email for 10% off DTF prints, custom mugs and more from Kurama."}
            {step === "code" && `Enter the 6-digit code we sent to ${email}.`}
            {step === "done" && "You're signed up. Order with the same email and your 10% is checked at checkout."}
          </p>
          {step !== "done" && (
            <form onSubmit={submit} className="mt-5 space-y-3">
              {step === "email" ? (
                <input key="email" type="email" required autoComplete="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
              ) : (
                <input key="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label="Code" placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} className={input} />
              )}
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <button disabled={busy} className={`${button} bg-black text-white disabled:opacity-50`}>
                {busy ? "Please wait..." : step === "email" ? "Sign up" : "Confirm"}
              </button>
            </form>
          )}
          <button type="button" onClick={close} className={`${button} mt-3 border border-neutral-500 text-neutral-700`}>
            {step === "done" ? "Start shopping" : "No thanks"}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" src="/shop/hero.jpg" alt="" className="hidden h-full w-full object-cover md:block" />
      </div>
      <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 text-2xl leading-none">
        ×
      </button>
    </dialog>
  );
}
