"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Category = {
  id: number;
  name: string;
  label: string;
};

type CachedProduct = {
  id: number;
  sku: string;
  name: string;
  price: string;
  category: string;
};

export default function SyncPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const [products, setProducts] = useState<CachedProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [importing, setImporting] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  // جلب التصنيفات مرة واحدة
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, name, label")
        .order("id");
      setCategories(data || []);
      if (data && data.length > 0) {
        setSelectedCat(data[0]);
      }
    })();
  }, []);

  // جلب المنتجات تلقائياً عند تغير selectedCat
  useEffect(() => {
    if (!selectedCat) return;
    console.log("🔍 جلب منتجات للتصنيف:", selectedCat.name);
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("ultimate_products_cache")
        .select("*")
        .eq("category", selectedCat.name)
        .order("name");
      if (error) console.error("❌ خطأ في جلب المنتجات:", error);
      console.log("📦 المنتجات التي تم جلبها:", data?.length, "منتج");
      if (!cancelled) {
        setProducts(data || []);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedCat]);

  const handleCategorySelect = (cat: Category) => {
    setSelectedCat(cat);
  };

  const refreshCategory = async (cat: Category) => {
    setRefreshing(cat.name);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/sync/refresh-cache?category=${encodeURIComponent(cat.name)}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setMessage(`✅ تم تحديث ${cat.label} (${data.count} منتج).`);
      // إعادة تحميل المنتجات من الكاش إذا كان هذا التصنيف هو المختار
      if (selectedCat?.id === cat.id) {
        const { data: newData } = await supabase
          .from("ultimate_products_cache")
          .select("*")
          .eq("category", cat.name)
          .order("name");
        setProducts(newData || []);
      }
    } catch (e: any) {
      setMessage(`❌ فشل تحديث ${cat.label}: ${e.message}`);
    } finally {
      setRefreshing(null);
    }
  };

  const importProduct = async (prod: CachedProduct) => {
    if (!selectedCat) return;
    setImporting(prod.sku);
    try {
      const res = await fetch("/api/admin/sync/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: selectedCat.id,
          name: prod.name,
          price: prod.price,
          sku: prod.sku,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setMessage(`✅ تم استيراد: ${prod.name}`);
    } catch (e: any) {
      setMessage(`❌ فشل استيراد ${prod.name}: ${e.message}`);
    } finally {
      setImporting(null);
    }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>
        🔄 استيراد المنتجات من UltimateDZ
      </h1>
      <p style={{ color: "#6c4654", fontSize: "0.85rem", marginBottom: "20px" }}>
        اضغط "تحديث" لجلب منتجات تصنيف معين، ثم استوردها.
      </p>

      {message && (
        <div style={{ background: message.startsWith("✅") ? "#e8f5e9" : "#fde8e8", color: message.startsWith("✅") ? "#2e7d32" : "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "16px", fontWeight: 700 }}>
          {message}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
        {categories.map((c) => (
          <div
            key={c.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "#fffaf3",
              border: "1px solid #e8cba6",
              borderRadius: "10px",
              padding: "10px 14px",
            }}
          >
            <button
              onClick={() => handleCategorySelect(c)}
              style={{
                flex: 1,
                textAlign: "right",
                background: selectedCat?.id === c.id ? "#f4d3b8" : "transparent",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontWeight: 700,
                color: "#2f101e",
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              {c.label}
            </button>
            <button
              onClick={() => refreshCategory(c)}
              disabled={refreshing === c.name}
              style={{
                background: refreshing === c.name ? "#ccc" : "#4a1c2e",
                color: "#fff",
                border: "none",
                padding: "6px 14px",
                borderRadius: "6px",
                fontWeight: 700,
                cursor: refreshing === c.name ? "not-allowed" : "pointer",
                fontSize: "0.8rem",
              }}
            >
              {refreshing === c.name ? "⏳..." : "🔄 تحديث"}
            </button>
          </div>
        ))}
      </div>

      <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2f101e", marginBottom: "12px" }}>
        {selectedCat ? `منتجات ${selectedCat.label}` : "اختر تصنيفاً"}
      </h2>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#6c4654" }}>
          ⏳ جارٍ التحميل...
        </div>
      ) : products.length === 0 ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          لا توجد منتجات في الكاش لهذا التصنيف. اضغط "🔄 تحديث" لجلبها.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "12px" }}>
          {products.map((prod) => (
            <div
              key={prod.id}
              style={{
                background: "#fffaf3",
                border: "1px solid #e8cba6",
                borderRadius: "12px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ fontWeight: 800, color: "#2f101e", fontSize: "0.9rem" }}>{prod.name}</div>
              <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>SKU: {prod.sku}</div>
              <div style={{ fontSize: "0.9rem", color: "#ae7159", fontWeight: 700 }}>{prod.price} DZD</div>
              <button
                onClick={() => importProduct(prod)}
                disabled={importing === prod.sku}
                style={{
                  background: importing === prod.sku ? "#ccc" : "#4a1c2e",
                  color: "#fffaf3",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontWeight: 700,
                  cursor: importing === prod.sku ? "not-allowed" : "pointer",
                  marginTop: "4px",
                }}
              >
                {importing === prod.sku ? "جارٍ الاستيراد..." : "استيراد إلى متجري"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
