"use client";

import { useState, useMemo, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import ProductCard from "@/components/ui/ProductCard";

const FILTERS = [
  { id: "all", label: "الكل" },
  { id: "skincare", label: "Skin Care" },
  { id: "haircare", label: "الشعر" },
  { id: "bodyoils", label: "Body Oils" },
  { id: "makeup", label: "مكياج" },
  { id: "perfumes", label: "Perfumes" },
];

export default function ProductSection() {
  const { products, productsLoading, wishlist } = useCart();
  const [category, setCategory] = useState("all");
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      setCategory(customEvent.detail);
      setWishlistOnly(false);
    };
    window.addEventListener("category-select", handler);
    return () => window.removeEventListener("category-select", handler);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (wishlistOnly && !wishlist.includes(p.id)) return false;
      if (q) {
        const hay = `${p.name} ${p.arName} ${p.categoryLabel} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, category, wishlistOnly, search, wishlist]);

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
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`filter-pill ${category === f.id && !wishlistOnly ? "active" : ""}`}
                onClick={() => { setCategory(f.id); setWishlistOnly(false); }}
              >
                {f.label}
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
              <button type="button" className="rose-pill-btn" style={{ padding: "8px 20px" }} onClick={() => { setCategory("all"); setWishlistOnly(false); setSearch(""); }}>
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
