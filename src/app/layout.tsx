import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { CartProvider } from "@/contexts/CartContext";
import SignupPopup from "@/components/SignupPopup";

export const metadata: Metadata = {
  title: "Kurama Collections - Custom T-shirts, Mugs and Anime Merch",
  description:
    "DTF T-shirt and mug printing, anime collectibles. Delivery all over Nepal.",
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
        <CartProvider>
          {children}
          <SignupPopup />
          <Toaster position="top-center" />
        </CartProvider>
      </body>
    </html>
  );
}
