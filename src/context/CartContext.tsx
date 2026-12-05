"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import { Product, CartItem, Order } from "@/types";
import { supabase } from "@/lib/supabase";

interface CartContextType {
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  products: Product[];
  productsLoading: boolean;
  addToCart: (id: string, qty?: number) => void;
  updateQty: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  toggleWishlist: (id: string) => void;
  addOrder: (order: Order) => void;
  clearCart: () => void;
  cartSubtotal: number;
  cartCount: number;
  getProduct: (id: string) => Product | undefined;
  refreshProducts: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const getCategoryName = (id: number | null): string => {
  const map: Record<number, string> = {
    1: "skincare",
    2: "haircare",
    3: "bodyoils",
    4: "makeup",
    5: "perfumes",
  };
  return map[id || 1] || "skincare";
};

const getCategoryLabel = (id: number | null): string => {
  const map: Record<number, string> = {
    1: "Skin Care",
    2: "العناية بالشعر",
    3: "Body Oils",
    4: "مكياج",
    5: "Perfumes",
  };
  return map[id || 1] || "Skin Care";
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshProducts = async () => {
    setProductsLoading(true);
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching products:", error);
      setProductsLoading(false);
      return;
    }

    if (data) {
      const mappedProducts: Product[] = data.map((p) => ({
        id: p.id,
        name: p.name,
        arName: p.ar_name,
        category: getCategoryName(p.category_id),
        categoryLabel: getCategoryLabel(p.category_id),
        price: p.price,
        badge: p.badge || "",
        bestSeller: p.best_seller || false,
        size: p.size || "",
        image: p.image_url || "",
        description: p.description || "",
      }));
      setProducts(mappedProducts);
    }
    setProductsLoading(false);
  };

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
    refreshProducts();
  }, []);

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

  const getProduct = (id: string) => products.find((p) => p.id === id);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const p = getProduct(item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }, [cart, products]);

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }, [cart]);

  return (
    <CartContext.Provider value={{
      cart, wishlist, orders, products, productsLoading,
      addToCart, updateQty, removeFromCart, toggleWishlist, addOrder, clearCart,
      cartSubtotal, cartCount, getProduct, refreshProducts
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
