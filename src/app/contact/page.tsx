"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { whatsappLink } from "@/lib/shop";
import { FiMail, FiMapPin, FiCheckCircle } from "react-icons/fi";
import axios from "axios";
import toast from "react-hot-toast";
import { useLang } from "@/contexts/LanguageContext";

export default function Contact() {
  const { t } = useLang();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post("/api/contact", form);
      setSent(true);
      setForm({ name: "", email: "", message: "" });
      toast.success(t("Message sent successfully!"));
    } catch (error) {
      toast.error(
        t((axios.isAxiosError(error) && error.response?.data?.error) || "Failed to send message. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl font-bold mb-8">{t("Contact Us")}</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">{t("Get in Touch")}</h2>
            <p className="">
              {t("Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.")}
            </p>

            <a href={whatsappLink(["Hi Kurama,"])} target="_blank" rel="noreferrer" className="inline-block bg-neutral-900 px-6 py-3 font-bold text-white">
              {t("Chat on WhatsApp")}
            </a>

            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <FiMail className="text-neutral-900 text-2xl" />
                <div>
                  <p className="font-semibold">{t("Email")}</p>
                  <p className="text-gray-600">
                    manishdhakal486@gmail.com
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <FiMapPin className="text-neutral-900 text-2xl" />
                <div>
                  <p className="font-semibold">{t("Address")}</p>
                  <p className="text-gray-600">
                    {t("Arjundhara-6, Jhapa, Nepal")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 border border-neutral-200">
            {sent ? (
              <div className="flex flex-col items-center justify-center h-full py-10 text-center space-y-4">
                <FiCheckCircle className="text-green-500 text-5xl" />
                <p className="text-xl font-semibold">
                  {t("Message Sent!")}
                </p>
                <p className="text-gray-500">
                  {t("Thank you for reaching out. We'll get back to you soon.")}
                </p>
                <button
                  onClick={() => setSent(false)}
                  className="underline text-sm"
                >
                  {t("Send another message")}
                </button>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    {t("Name")}
                  </label>
                  <input
                    type="text"
                    name="name"
                    maxLength={100}
                    value={form.name}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border focus:outline-none focus:ring-2 focus:ring-neutral-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    {t("Email")}
                  </label>
                  <input
                    type="email"
                    name="email"
                    maxLength={100}
                    value={form.email}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border focus:outline-none focus:ring-2 focus:ring-neutral-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    {t("Message")}
                  </label>
                  <textarea
                    name="message"
                    maxLength={2000}
                    rows={5}
                    value={form.message}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border focus:outline-none focus:ring-2 focus:ring-neutral-900"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-neutral-900 hover:bg-neutral-700 text-white font-semibold py-3 px-4 transition-colors disabled:opacity-60"
                >
                  {t(loading ? "Sending..." : "Send Message")}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
