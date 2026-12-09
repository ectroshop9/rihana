"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Category = {
  id: number;
  name: string;
  label: string;
};

type UltimateProduct = {
  sku: string;
  name: string;
  price: string;
};

export default function SyncPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [ultimateProducts, setUltimateProducts] = useState<UltimateProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, name, label")
        .order("id");
      setCategories(data || []);
      if (data && data.length > 0) setSelectedCat(data[0].id);
    })();
  }, []);

  const fetchUltimateProducts = async (categoryName: string) => {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/sync/fetch?category=${encodeURIComponent(categoryName)}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setUltimateProducts(data.products || []);
    } catch (e: any) {
      setMessage("❌ فشل جلب المنتجات: " + e.message);
      setUltimateProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCategorySelect = (cat: Category) => {
    setSelectedCat(cat.id);
    fetchUltimateProducts(cat.label);
  };

  const importProduct = async (prod: UltimateProduct) => {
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
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px" }}>
        🔄 استيراد المنتجات من UltimateDZ
      </h1>
      <p style={{ color: "#6c4654", fontSize: "0.85rem", marginBottom: "20px" }}>
        اختر تصنيفاً، ثم استورد المنتجات التي تريدها إلى متجرك.
      </p>

      {message && (
        <div style={{ background: message.startsWith("✅") ? "#e8f5e9" : "#fde8e8", color: message.startsWith("✅") ? "#2e7d32" : "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "16px", fontWeight: 700 }}>
          {message}
        </div>
      )}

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

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#6c4654" }}>
          ⏳ جارٍ جلب المنتجات من UltimateDZ...
        </div>
      ) : ultimateProducts.length === 0 ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          لا توجد منتجات في هذا التصنيف. اختر تصنيفاً آخر أو أضف منتجات يدوياً.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "12px" }}>
          {ultimateProducts.map((prod) => (
            <div
              key={prod.sku}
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
