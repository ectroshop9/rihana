"use client";

import { useState, useMemo, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import ProductCard from "@/components/ui/ProductCard";
import { supabase } from "@/lib/supabase";

interface Category {
  id: number;
  label: string;
}

export default function ProductSection() {
  const { products, productsLoading, wishlist } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | "all">("all");
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, label")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (data) setCategories(data);
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const catId = Number(customEvent.detail);
      if (!isNaN(catId)) {
        setSelectedCategory(catId);
        setWishlistOnly(false);
      }
    };
    window.addEventListener("category-select", handler);
    return () => window.removeEventListener("category-select", handler);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all") {
        const productCategoryId = categories.find((c) => c.label === p.categoryLabel)?.id;
        if (productCategoryId !== selectedCategory) return false;
      }
      if (wishlistOnly && !wishlist.includes(p.id)) return false;
      if (q) {
        const hay = `${p.name} ${p.arName} ${p.categoryLabel} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCategory, wishlistOnly, search, wishlist, categories]);

  if (productsLoading) {
    return (
      <section className="catalog-section" id="catalog">
        <div className="container">
          <div style={{ textAlign: "center", padding: "40px" }}>
            <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "#522037" }}>جاري تحميل المنتجات...</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="catalog-section" id="catalog">
      <div className="container">
        <div className="section-header">
          <div className="section-title-wrap">
            <h2 className="section-title">أكثر المنتجات مبيعاً</h2>
          </div>

          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${selectedCategory === "all" && !wishlistOnly ? "active" : ""}`}
              onClick={() => { setSelectedCategory("all"); setWishlistOnly(false); }}
            >
              الكل
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`filter-pill ${selectedCategory === c.id && !wishlistOnly ? "active" : ""}`}
                onClick={() => { setSelectedCategory(c.id); setWishlistOnly(false); }}
              >
                {c.label}
              </button>
            ))}
            <button
              type="button"
              className={`filter-pill ${wishlistOnly ? "active" : ""}`}
              onClick={() => setWishlistOnly((v) => !v)}
            >
              المفضلة ♥
            </button>
          </div>
        </div>

        <div className="products-grid">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontWeight: 800, fontSize: "1.1rem", marginBottom: "8px" }}>لم يتم العثور على منتجات مطابقة</p>
              <p style={{ fontSize: "0.9rem", marginBottom: "14px" }}>جربي تغيير كلمة البحث أو عرض جميع الأقسام.</p>
              <button type="button" className="rose-pill-btn" style={{ padding: "8px 20px" }} onClick={() => { setSelectedCategory("all"); setWishlistOnly(false); setSearch(""); }}>
                عرض كل المنتجات
              </button>
            </div>
          ) : (
            filtered.map((product) => <ProductCard key={product.id} product={product} />)
          )}
        </div>
      </div>
    </section>
  );
}
