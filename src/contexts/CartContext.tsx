"use client";

import React, { createContext, useCallback, useContext, useState, useEffect } from "react";
import axios from "axios";
import { maxUnits } from "@/lib/shop";
import { Product, CartItem } from "@/types";

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, size?: string, color?: string) => boolean;
  removeFromCart: (productId: string, size?: string, color?: string) => void;
  updateQuantity: (
    productId: string,
    quantity: number,
    size?: string,
    color?: string,
  ) => boolean;
  clearCart: () => void;
  refreshCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  // For people who said yes to offers, the account keeps which products are in the bag. "kc_offers" holds the last list sent.
  useEffect(() => {
    const sent = localStorage.getItem("kc_offers");
    const bag = Array.from(new Set(cart.map((item) => item.product._id)));
    if (sent === null || sent === JSON.stringify(bag)) return;
    const timer = setTimeout(() => {
      axios
        .post("/api/account", { bag })
        .then(() => localStorage.setItem("kc_offers", JSON.stringify(bag)))
        .catch(() => {}); // signed out or offline: only a reminder email is lost
    }, 2000);
    return () => clearTimeout(timer);
  }, [cart]);

  const isLine = (item: CartItem, productId: string, size?: string, color?: string) =>
    item.product._id === productId && item.size === size && item.color === color;

  // Units of a product already in the bag in other sizes or colours.
  const otherUnits = (productId: string, size?: string, color?: string) =>
    cart
      .filter((item) => item.product._id === productId && !isLine(item, productId, size, color))
      .reduce((total, item) => total + item.quantity, 0);

  const addToCart = (product: Product, quantity: number = 1, size?: string, color?: string) => {
    if (quantity <= 0) {
      return false;
    }

    const line = cart.find((item) => isLine(item, product._id, size, color));
    const nextQuantity = (line?.quantity ?? 0) + quantity;
    if (nextQuantity + otherUnits(product._id, size, color) > maxUnits(product.stock)) {
      return false;
    }

    setCart(
      line
        ? cart.map((item) =>
            item === line ? { ...item, product, quantity: nextQuantity } : item,
          )
        : [...cart, { product, quantity, size, color }],
    );
    return true;
  };

  const removeFromCart = (productId: string, size?: string, color?: string) => {
    setCart((prevCart) =>
      prevCart.filter((item) => !isLine(item, productId, size, color)),
    );
  };

  const updateQuantity = (
    productId: string,
    quantity: number,
    size?: string,
    color?: string,
  ) => {
    if (quantity <= 0) {
      removeFromCart(productId, size, color);
      return true;
    }

    const line = cart.find((item) => isLine(item, productId, size, color));
    if (!line) {
      return true;
    }
    if (quantity + otherUnits(productId, size, color) > maxUnits(line.product.stock)) {
      return false;
    }

    setCart(cart.map((item) => (item === line ? { ...item, quantity } : item)));
    return true;
  };

  // The bag holds copies of products, so take today's price and stock. A deleted product shows as none left.
  const refreshCart = useCallback(() => {
    axios
      .get("/api/products")
      .then((res) => {
        const now = new Map<string, Product>(res.data.data.map((p: Product) => [p._id, p]));
        setCart((old) => old.map((item) => ({ ...item, product: now.get(item.product._id) ?? { ...item.product, stock: 0 } })));
      })
      .catch(() => {}); // the server checks price and stock again when ordering
  }, []);

  const clearCart = () => {
    setCart([]);
  };

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const getTotalPrice = () => {
    return cart.reduce(
      (total, item) => total + item.product.price * item.quantity,
      0,
    );
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        refreshCart,
        getTotalItems,
        getTotalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
