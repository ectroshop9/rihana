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
  const [visibleCount, setVisibleCount] = useState(6);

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
        setVisibleCount(6);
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

  const isDefaultView = selectedCategory === "all" && !wishlistOnly && !search.trim();
  const grouped = useMemo(() => {
    if (!isDefaultView) return [];
    const labels = categories.map((c) => c.label);
    const extra = [...new Set(filtered.map((p) => p.categoryLabel).filter((l) => l && !labels.includes(l)))];
    return [...labels, ...extra]
      .map((label) => ({
        label,
        categoryId: categories.find((c) => c.label === label)?.id,
        items: filtered.filter((p) => p.categoryLabel === label),
      }))
      .filter((g) => g.items.length > 0);
  }, [isDefaultView, categories, filtered]);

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
              onClick={() => { setSelectedCategory("all"); setWishlistOnly(false); setVisibleCount(6); }}
            >
              الكل
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`filter-pill ${selectedCategory === c.id && !wishlistOnly ? "active" : ""}`}
                onClick={() => { setSelectedCategory(c.id); setWishlistOnly(false); setVisibleCount(6); }}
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

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontWeight: 800, fontSize: "1.1rem", marginBottom: "8px" }}>لم يتم العثور على منتجات مطابقة</p>
            <p style={{ fontSize: "0.9rem", marginBottom: "14px" }}>جربي تغيير كلمة البحث أو عرض جميع الأقسام.</p>
            <button type="button" className="rose-pill-btn" style={{ padding: "8px 20px" }} onClick={() => { setSelectedCategory("all"); setWishlistOnly(false); setSearch(""); setVisibleCount(6); }}>
              عرض كل المنتجات
            </button>
          </div>
        ) : isDefaultView && grouped.length > 0 ? (
          grouped.map((group) => (
            <div key={group.label} className="category-block">
              <div className="category-block-header">
                <h3 className="category-block-title">{group.label}</h3>
                {group.items.length > 6 && group.categoryId !== undefined && (
                  <button type="button" className="rose-pill-btn category-view-all" onClick={() => { setSelectedCategory(group.categoryId as number); setVisibleCount(6); document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" }); }}>
                    عرض الكل ({group.items.length})
                  </button>
                )}
              </div>
              <div className="products-grid">
                {group.items.slice(0, 6).map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            </div>
          ))
        ) : (
          <>
            <div className="products-grid">
              {filtered.slice(0, visibleCount).map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
            {filtered.length > visibleCount && (
              <div className="show-more-row">
                <button type="button" className="rose-pill-btn" style={{ padding: "10px 26px" }} onClick={() => setVisibleCount((v) => v + 12)}>
                  عرض المزيد
                </button>
                <button type="button" className="rose-pill-btn" style={{ padding: "10px 26px" }} onClick={() => setVisibleCount(filtered.length)}>
                  عرض الكل ({filtered.length})
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
