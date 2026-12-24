import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { CartProvider } from "@/contexts/CartContext";
import SignupPopup from "@/components/SignupPopup";
import CookieNotice from "@/components/CookieNotice";
import WhatsAppChat from "@/components/WhatsAppChat";
import { SITE_URL } from "@/lib/seo";
import { LanguageProvider } from "@/contexts/LanguageContext";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Custom T-shirt and Mug Printing in Nepal | Kurama Collections",
    template: "%s | Kurama Collections",
  },
  description:
    "Order custom DTF T-shirts and mugs with your own design, or shop ready-made prints and anime collectibles. Delivery all over Nepal.",
  alternates: { canonical: "./" }, // each page's own address
  openGraph: { siteName: "Kurama Collections", images: ["/shop/hero.jpg"] },
  icons: { icon: "/kc-small.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <LanguageProvider>
          <CartProvider>
            {children}
            <SignupPopup />
            <WhatsAppChat />
            <CookieNotice />
            <Toaster position="top-center" />
          </CartProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
