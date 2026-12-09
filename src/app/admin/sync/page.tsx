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
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [products, setProducts] = useState<CachedProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  // جلب التصنيفات من جدول categories
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, name, label")
        .order("id");
      setCategories(data || []);
      if (data && data.length > 0) {
        setSelectedCat(data[0].id);
        loadCachedProducts(data[0].label);
      }
    })();
  }, []);

  // تحميل المنتجات من الكاش حسب التصنيف
  const loadCachedProducts = async (categoryLabel: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from("ultimate_products_cache")
      .select("*")
      .eq("category", categoryLabel)
      .order("name");
    if (error) {
      console.error("Error loading cache:", error);
      setProducts([]);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  };

  const handleCategorySelect = (cat: Category) => {
    setSelectedCat(cat.id);
    loadCachedProducts(cat.label);
  };

  // تحديث الكاش (جلب من UltimateDZ)
  const refreshCache = async () => {
    setRefreshing(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/sync/refresh-cache");
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setMessage(`✅ تم تحديث المنتجات (${data.count} منتج).`);
      // إعادة تحميل المنتجات من الكاش
      const cat = categories.find(c => c.id === selectedCat);
      if (cat) await loadCachedProducts(cat.label);
    } catch (e: any) {
      setMessage("❌ فشل التحديث: " + e.message);
    } finally {
      setRefreshing(false);
    }
  };

  // استيراد منتج إلى جدول products
  const importProduct = async (prod: CachedProduct) => {
    setImporting(prod.sku);
    try {
      const res = await fetch("/api/admin/sync/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: selectedCat,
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>
            🔄 استيراد المنتجات
          </h1>
          <p style={{ color: "#6c4654", fontSize: "0.85rem" }}>
            اختر تصنيفاً، ثم استورد المنتجات التي تريدها.
          </p>
        </div>
        <button
          onClick={refreshCache}
          disabled={refreshing}
          style={{
            background: refreshing ? "#ccc" : "#ae7159",
            color: "#fff",
            border: "none",
            padding: "10px 20px",
            borderRadius: "8px",
            fontWeight: 700,
            cursor: refreshing ? "not-allowed" : "pointer",
          }}
        >
          {refreshing ? "⏳ جارٍ التحديث..." : "🔄 تحديث المنتجات"}
        </button>
      </div>

      {message && (
        <div style={{ background: message.startsWith("✅") ? "#e8f5e9" : "#fde8e8", color: message.startsWith("✅") ? "#2e7d32" : "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "16px", fontWeight: 700 }}>
          {message}
        </div>
      )}

      {/* اختيار التصنيف */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px" }}>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => handleCategorySelect(c)}
            style={{
              padding: "10px 18px",
              borderRadius: "999px",
              border: selectedCat === c.id ? "2px solid #ae7159" : "1px solid #e8cba6",
              background: selectedCat === c.id ? "#f4d3b8" : "#fffaf3",
              color: "#2f101e",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "0.9rem",
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* عرض المنتجات من الكاش */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#6c4654" }}>
          ⏳ جارٍ تحميل المنتجات من الكاش...
        </div>
      ) : products.length === 0 ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          لا توجد منتجات في الكاش لهذا التصنيف. اضغط "🔄 تحديث المنتجات" لجلبها من UltimateDZ.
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
