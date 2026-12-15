"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

type Category = {
  id: number;
  name: string;
  label: string;
};

type ProductItem = {
  id: string;
  name: string;
  ar_name: string;
  price: number;
  image_url: string | null;
  is_active: boolean;
  category_id: number | null;
};

type QuizProductLink = {
  id: number;
  category_id: number;
  product_id: string;
  reason: string | null;
  priority: number;
  is_active: boolean;
};

type ProductRow = {
  product: ProductItem;
  link: QuizProductLink | null;
};

export default function ProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [rowsLoading, setRowsLoading] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, label")
        .eq("is_active", true)
        .order("id");
      if (error) throw error;
      const list = (data as Category[] | null) || [];
      setCategories(list);
      if (list.length > 0) {
        setSelectedCat(list[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRows = useCallback(async (categoryId: number) => {
    setRowsLoading(true);
    try {
      const { data: products, error: pErr } = await supabase
        .from("products")
        .select("id, name, ar_name, price, image_url, is_active, category_id")
        .eq("is_active", true)
        .eq("category_id", categoryId)
        .order("name");
      if (pErr) throw pErr;

      const { data: links, error: lErr } = await supabase
        .from("quiz_category_products")
        .select("*")
        .eq("category_id", categoryId);
      if (lErr) throw lErr;

      const typedLinks = (links as QuizProductLink[] | null) || [];
      const typedProducts = (products as ProductItem[] | null) || [];
      const linkMap = new Map<string, QuizProductLink>(
        typedLinks.map((l) => [l.product_id, l])
      );

      const result: ProductRow[] = typedProducts.map((p) => ({
        product: p,
        link: linkMap.get(p.id) || null,
      }));
      setRows(result);
    } catch (e) {
      console.error(e);
      setRows([]);
    } finally {
      setRowsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategories();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCategories]);

  useEffect(() => {
    if (!selectedCat) return;
    const timer = setTimeout(() => {
      void loadRows(selectedCat);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedCat, loadRows]);

  const toggleLink = async (productId: string, currentlyLinked: boolean) => {
    if (!selectedCat) return;
    setSaving(productId);
    try {
      if (currentlyLinked) {
        const res = await fetch("/api/admin/quiz/unlink", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ categoryId: selectedCat, productId }),
        });
        if (!res.ok) throw new Error("فشل إلغاء الربط");
      } else {
        const res = await fetch("/api/admin/quiz/link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ categoryId: selectedCat, productId, reason: "", priority: 1 }),
        });
        if (!res.ok) throw new Error("فشل الربط");
      }
      await loadRows(selectedCat);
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
      const res = await fetch("/api/admin/quiz/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: selectedCat, productId, reason, priority }),
      });
      if (!res.ok) throw new Error("فشل الحفظ");
      await loadRows(selectedCat);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <div style={{ padding: "24px" }}>جارٍ التحميل...</div>;

  const selectedCategoryLabel = categories.find((c) => c.id === selectedCat)?.label || "";

  return (
    <div style={{ padding: "24px" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px" }}>
        ربط المنتجات بالفئات
      </h1>
      <p style={{ color: "#6c4654", fontSize: "0.85rem", marginBottom: "20px" }}>
        اختر فئة، ثم اختر المنتجات من نفس تصنيف المتجر التي تريد اقتراحها لها.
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
      {rowsLoading ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          جارٍ تحميل المنتجات...
        </div>
      ) : rows.length === 0 ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          <p style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "8px" }}>
            لا توجد منتجات في تصنيف &ldquo;{selectedCategoryLabel}&rdquo;
          </p>
          <p style={{ fontSize: "0.85rem" }}>
            أضف منتجات لهذا التصنيف من صفحة{" "}
            <a href="/admin/products" style={{ color: "#ae7159", fontWeight: 700 }}>المنتجات</a>.
          </p>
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
                      placeholder="سبب الاقتراح (اختياري)"
                      onBlur={(e) => void updateReason(product.id, e.target.value, link.priority)}
                      style={{ flex: 1, padding: "6px", borderRadius: "6px", border: "1px solid #e8cba6", fontSize: "0.8rem" }}
                    />
                    <input
                      type="number"
                      defaultValue={link.priority}
                      onBlur={(e) => void updateReason(product.id, link.reason || "", Number(e.target.value))}
                      style={{ width: "70px", padding: "6px", borderRadius: "6px", border: "1px solid #e8cba6", fontSize: "0.8rem" }}
                      title="الأولوية"
                    />
                  </div>
                )}
              </div>
              <button
                onClick={() => void toggleLink(product.id, !!link)}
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