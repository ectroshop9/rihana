"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import { Product, CartItem, Order } from "@/types";
import { PRODUCTS } from "@/data/products";

interface CartContextType {
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  addToCart: (id: string, qty?: number) => void;
  updateQty: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  toggleWishlist: (id: string) => void;
  addOrder: (order: Order) => void;
  clearCart: () => void;
  cartSubtotal: number;
  cartCount: number;
  getProduct: (id: string) => Product | undefined;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // تحميل من localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("rihana_store_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.cart)) setCart(parsed.cart);
        if (Array.isArray(parsed.wishlist)) setWishlist(parsed.wishlist);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
      }
    } catch (e) {}
    setIsLoaded(true);
  }, []);

  // حفظ في localStorage
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("rihana_store_v1", JSON.stringify({ cart, wishlist, orders }));
    }
  }, [cart, wishlist, orders, isLoaded]);

  const addToCart = (id: string, qty: number = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === id);
      if (existing) {
        return prev.map((item) => item.id === id ? { ...item, qty: item.qty + qty } : item);
      }
      return [...prev, { id, qty }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      return prev.map((item) => {
        if (item.id === id) {
          const newQty = item.qty + delta;
          return newQty > 0 ? { ...item, qty: newQty } : item;
        }
        return item;
      }).filter((item) => item.qty > 0);
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => 
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const addOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
  };

  const clearCart = () => setCart([]);

  const getProduct = (id: string) => PRODUCTS.find((p) => p.id === id);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const p = getProduct(item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }, [cart]);

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }, [cart]);

  return (
    <CartContext.Provider value={{
      cart, wishlist, orders,
      addToCart, updateQty, removeFromCart, toggleWishlist, addOrder, clearCart,
      cartSubtotal, cartCount, getProduct
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
