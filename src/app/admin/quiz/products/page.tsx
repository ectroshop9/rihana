"use client";

import { useEffect, useState } from "react";
import {
  getCategories,
  getProductsForCategory,
  linkProduct,
  unlinkProduct,
  QuizCategory,
} from "@/lib/quiz";

type ProductRow = {
  product: {
    id: string;
    name: string;
    ar_name: string;
    price: number;
    image_url: string | null;
    is_active: boolean;
  };
  link: {
    id: number;
    reason: string | null;
    priority: number;
    is_active: boolean;
  } | null;
};

export default function ProductsPage() {
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const cats = await getCategories();
        setCategories(cats);
        if (cats.length > 0) setSelectedCat(cats[0].id);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedCat) return;
    (async () => {
      try {
        const data = await getProductsForCategory(selectedCat);
        setRows(data);
      } catch (e) {
        console.error(e);
      }
    })();
  }, [selectedCat]);

  const toggleLink = async (productId: string, currentlyLinked: boolean) => {
    if (!selectedCat) return;
    setSaving(productId);
    try {
      if (currentlyLinked) {
        await unlinkProduct(selectedCat, productId);
      } else {
        await linkProduct(selectedCat, productId, "", 1);
      }
      const data = await getProductsForCategory(selectedCat);
      setRows(data);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(null);
    }
  };

  const updateReason = async (productId: string, reason: string, priority: number) => {
    if (!selectedCat) return;
    setSaving(productId);
    try {
      await linkProduct(selectedCat, productId, reason, priority);
      const data = await getProductsForCategory(selectedCat);
      setRows(data);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <div style={{ padding: "24px" }}>جارٍ التحميل...</div>;

  return (
    <div style={{ padding: "24px" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px" }}>
        ربط المنتجات بالفئات
      </h1>
      <p style={{ color: "#6c4654", fontSize: "0.85rem", marginBottom: "20px" }}>
        اختر فئة، ثم اختر المنتجات التي تريد اقتراحها لها.
      </p>

      {/* اختيار الفئة */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px" }}>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCat(c.id)}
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

      {/* قائمة المنتجات */}
      {rows.length === 0 ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          لا توجد منتجات نشطة في المتجر. أضف منتجات أولاً.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {rows.map(({ product, link }) => (
            <div
              key={product.id}
              style={{
                background: "#fffaf3",
                border: link ? "2px solid #ae7159" : "1px solid #e8cba6",
                borderRadius: "12px",
                padding: "14px 18px",
                display: "flex",
                gap: "14px",
                alignItems: "center",
              }}
            >
              <img
                src={product.image_url || "/placeholder.png"}
                alt={product.name}
                style={{ width: "56px", height: "56px", borderRadius: "8px", objectFit: "cover", background: "#f2e8dc" }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, color: "#2f101e" }}>{product.ar_name || product.name}</div>
                <div style={{ fontSize: "0.8rem", color: "#ae7159", fontWeight: 700 }}>
                  {product.price.toLocaleString("ar-DZ")} دج
                </div>
                {link && (
                  <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                    <input
                      type="text"
                      defaultValue={link.reason || ""}
                      placeholder="سبب الاقتراح"
                      onBlur={(e) => updateReason(product.id, e.target.value, link.priority)}
                      style={{ flex: 1, padding: "6px", borderRadius: "6px", border: "1px solid #e8cba6", fontSize: "0.8rem" }}
                    />
                    <input
                      type="number"
                      defaultValue={link.priority}
                      onBlur={(e) => updateReason(product.id, link.reason || "", Number(e.target.value))}
                      style={{ width: "70px", padding: "6px", borderRadius: "6px", border: "1px solid #e8cba6", fontSize: "0.8rem" }}
                      title="الأولوية"
                    />
                  </div>
                )}
              </div>
              <button
                onClick={() => toggleLink(product.id, !!link)}
                disabled={saving === product.id}
                style={{
                  background: link ? "#fde8e8" : "#4a1c2e",
                  color: link ? "#b91c1c" : "#fffaf3",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontWeight: 700,
                  cursor: "pointer",
                  opacity: saving === product.id ? 0.6 : 1,
                }}
              >
                {saving === product.id ? "..." : link ? "إلغاء الربط" : "ربط"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
