"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { FiTrash2, FiMinus, FiPlus } from "react-icons/fi";
import axios from "axios";
import toast from "react-hot-toast";
import { PAYMENTS, maxUnits, money, options, photosFor, whatsappLink } from "@/lib/shop";
import { DISTRICTS } from "@/lib/nepal";
import SuggestInput from "@/components/SuggestInput";
import { useLang } from "@/contexts/LanguageContext";

export const dynamic = "force-dynamic";

function CartContent() {
  const { cart, removeFromCart, updateQuantity, getTotalPrice, clearCart, refreshCart } =
    useCart();
  const { t } = useLang();
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [wardNumber, setWardNumber] = useState("");
  const [chowk, setChowk] = useState("");
  const [payment, setPayment] = useState<keyof typeof PAYMENTS>("Bank transfer");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [orderPlacedMessage, setOrderPlacedMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [signedUp, setSignedUp] = useState(false);
  const router = useRouter();

  useEffect(() => {
    axios.get("/api/signup").then((res) => setSignedUp(Boolean(res.data.email))).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "1") {
      setShowCheckout(true);
    }
  }, []);

  useEffect(refreshCart, [refreshCart]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cart.length === 0) {
      toast.error(t("Your cart is empty"));
      return;
    }

    const overstockItem = cart.find(
      (item) => item.quantity > Math.max(item.product.stock ?? 0, 0),
    );
    if (overstockItem) {
      toast.error(
        t("{name} has only {n} left in stock.", { name: overstockItem.product.name, n: overstockItem.product.stock }),
      );
      return;
    }

    setLoading(true);

    try {
      const orderData = {
        customerName,
        customerPhone,
        customerEmail,
        district,
        city,
        wardNumber,
        chowk,
        payment,
        items: cart.map((item) => ({
          size: item.size,
          color: item.color,
          productId: item.product._id,
          productName: item.product.name,
          productImage: item.product.image,
          quantity: item.quantity,
          price: item.product.price,
        })),
        totalAmount: getTotalPrice(),
        status: "pending",
      };

      const res = await axios.post("/api/orders", orderData);
      const { totalAmount, discount } = res.data.data;
      const discountNote = discount
        ? t("10% signup discount taken off: {discount}. Total before delivery: {total}.", { discount: money(discount), total: money(totalAmount) })
        : signedUp
          ? t("The 10% signup discount did not apply to this order. Total before delivery: {total}.", { total: money(totalAmount) })
          : "";

      // phone, email and full address stay out of the link; the shop has them in the saved order
      setWhatsappUrl(
        whatsappLink([
          `Hi Kurama, I placed order ${res.data.data._id}:`,
          ...cart.map(
            (item) =>
              `- ${item.product.name}${options(item.color, item.size)} x ${item.quantity}`,
          ),
          ...(discount ? [`10% signup discount: -${money(discount)}`] : []),
          `Total before delivery: ${money(totalAmount)}`,
          `Payment: ${payment}`,
          `Name: ${customerName}`,
          `District: ${district}`,
        ]),
      );

      toast.success(t("Order placed successfully!"));
      setOrderPlacedMessage(
        [
          t("Order placed."),
          discountNote,
          t("One last step: send it to us on WhatsApp. We confirm the delivery charge, then you pay by bank transfer."),
          PAYMENTS[payment],
        ].filter(Boolean).join(" "),
      );
      clearCart();
      setShowCheckout(false);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setDistrict("");
      setCity("");
      setWardNumber("");
      setChowk("");
    } catch (error) {
      const message =
        axios.isAxiosError(error) && error.response?.data?.error
          ? error.response.data.error
          : "Failed to place order";
      toast.error(t(message));
      refreshCart();
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Towns of the chosen district, or every town while no district matches.
  const towns =
    Object.entries(DISTRICTS).find(
      ([name]) => name.toLowerCase() === district.trim().toLowerCase(),
    )?.[1] ?? Object.values(DISTRICTS).flat();

  const fields = [
    { label: "Full name", value: customerName, set: setCustomerName, type: "text", auto: "name", wide: true },
    { label: "Phone number", value: customerPhone, set: setCustomerPhone, type: "tel", auto: "tel" },
    { label: "Email", value: customerEmail, set: setCustomerEmail, type: "email", auto: "email" },
    { label: "District", value: district, set: setDistrict, type: "text", auto: "address-level1", options: Object.keys(DISTRICTS).sort() },
    { label: "City", value: city, set: setCity, type: "text", auto: "address-level2", options: towns },
    { label: "Ward number", value: wardNumber, set: setWardNumber, type: "text", auto: "off" },
    { label: "Chowk", value: chowk, set: setChowk, type: "text", auto: "street-address" },
  ];
  const step = "rounded border border-neutral-200 p-4 sm:p-5";

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-grow w-full max-w-6xl mx-auto px-3 py-6 sm:px-6">
        <h1 className="mb-4 text-2xl font-bold">{t(showCheckout ? "Checkout" : "Your bag")}</h1>

        {orderPlacedMessage && (
          <div className="mb-6 rounded border border-green-300 bg-green-50 p-4 text-green-800">
            {orderPlacedMessage}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 block w-fit rounded-full bg-neutral-900 px-8 py-3 font-bold text-white"
            >
              {t("Send on WhatsApp")}
            </a>
          </div>
        )}

        {cart.length === 0 ? (
          !orderPlacedMessage && (
            <div className="py-12 text-center">
              <p className="mb-4 text-xl text-neutral-600">{t("Your bag is empty")}</p>
              <button
                onClick={() => router.push("/collections")}
                className="rounded-full bg-primary px-8 py-3 font-semibold text-neutral-900 hover:bg-primary-dark"
              >
                {t("Continue shopping")}
              </button>
            </div>
          )
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-4">
              {showCheckout && (
                <form id="checkout" onSubmit={handleCheckout} className="space-y-4">
                  <fieldset className={step}>
                    <legend className="px-1 font-bold">{t("1. Delivery address")}</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {fields.map((f) =>
                        f.options ? (
                          <SuggestInput key={f.label} label={t(f.label)} value={f.value} options={f.options} onChange={f.set} />
                        ) : (
                        <label key={f.label} className={`text-sm font-semibold ${f.wide ? "sm:col-span-2" : ""}`}>
                          {t(f.label)}
                          <input
                            type={f.type}
                            value={f.value}
                            autoComplete={f.auto}
                            onChange={(e) => f.set(e.target.value)}
                            className="mt-1 block h-10 w-full rounded border border-neutral-400 px-3 font-normal"
                            required
                          />
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className={step}>
                    <legend className="px-1 font-bold">{t("2. Payment")}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(Object.keys(PAYMENTS) as (keyof typeof PAYMENTS)[]).map((name) => (
                        <label key={name} className="flex items-center gap-3 rounded border border-neutral-300 p-3 has-[:checked]:border-primary has-[:checked]:bg-orange-50">
                          <input
                            type="radio"
                            name="payment"
                            checked={payment === name}
                            onChange={() => setPayment(name)}
                            className="accent-neutral-900"
                          />
                          {t(name)}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </form>
              )}

              <div className={step}>
                {showCheckout && <h2 className="mb-2 font-bold">{t("3. Your items")}</h2>}
                {cart.map((item) => (
                  <div key={`${item.product._id}-${item.size ?? ""}-${item.color ?? ""}`} className="flex gap-3 border-b border-neutral-200 py-3 last:border-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photosFor(item.product, item.color)[0]} alt="" className="h-24 w-24 flex-none rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold leading-snug">
                        {item.product.name}
                        {options(item.color, item.size)}
                      </h3>
                      <p className="font-bold">{money(item.product.price * item.quantity)}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                        <div className="flex items-center rounded-full border-2 border-primary">
                          <button
                            aria-label={t("One less")}
                            onClick={() => updateQuantity(item.product._id, item.quantity - 1, item.size, item.color)}
                            className="px-3 py-1"
                          >
                            <FiMinus />
                          </button>
                          <span className="px-2 font-semibold">{item.quantity}</span>
                          <button
                            aria-label={t("One more")}
                            onClick={() => {
                              if (!updateQuantity(item.product._id, item.quantity + 1, item.size, item.color)) {
                                toast.error(t("You can order up to {n} of this.", { n: maxUnits(item.product.stock) }));
                              }
                            }}
                            className="px-3 py-1"
                          >
                            <FiPlus />
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.product._id, item.size, item.color)}
                          className="inline-flex items-center gap-1 text-neutral-600 hover:text-red-700"
                        >
                          <FiTrash2 /> {t("Delete")}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="rounded border border-neutral-200 p-4 lg:sticky lg:top-24">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-3">
                  <dt>{t("Items")}</dt>
                  <dd>{money(getTotalPrice())}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{t("Delivery")}</dt>
                  <dd className="text-right">{t("Confirmed on WhatsApp")}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-neutral-200 pt-2 text-lg font-bold">
                  <dt>{t("Total before delivery")}</dt>
                  <dd className="whitespace-nowrap">{money(getTotalPrice())}</dd>
                </div>
              </dl>
              {signedUp && (
                <p className="mt-2 text-sm text-neutral-600">
                  {t("Your 10% signup discount is checked when you place the order. It is for a first order only.")}
                </p>
              )}
              {showCheckout ? (
                <>
                  <button
                    key="place"
                    type="submit"
                    form="checkout"
                    disabled={loading}
                    className="mt-4 w-full rounded-full bg-primary py-3 font-semibold text-neutral-900 hover:bg-primary-dark disabled:opacity-50"
                  >
                    {t(loading ? "Placing order..." : "Place order")}
                  </button>
                  <button onClick={() => setShowCheckout(false)} className="mt-2 w-full text-sm underline">
                    {t("Back to bag")}
                  </button>
                </>
              ) : (
                <button
                  key="proceed"
                  type="button"
                  onClick={() => setShowCheckout(true)}
                  className="mt-4 w-full rounded-full bg-primary py-3 font-semibold text-neutral-900 hover:bg-primary-dark"
                >
                  {t("Proceed to checkout")}
                </button>
              )}
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default CartContent;
