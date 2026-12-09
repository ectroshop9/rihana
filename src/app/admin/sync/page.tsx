"use client";

import { useCallback, useEffect, useState } from "react";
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
  category_id: number;
};

type StatusMessage = {
  type: "success" | "error";
  text: string;
} | null;

export default function SyncPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const [products, setProducts] = useState<CachedProduct[]>([]);

  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [refreshingCatName, setRefreshingCatName] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusMessage>(null);

  const fetchProducts = useCallback(async (catId: number) => {
    setLoadingProducts(true);
    try {
      const { data, error } = await supabase
        .from("ultimate_products_cache")
        .select("id, sku, name, price, category_id")
        .eq("category_id", catId)
        .order("name");

      if (error) {
        throw new Error(error.message);
      }

      setProducts(data ?? []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "تعذّر جلب المنتجات المخزّنة";
      setProducts([]);
      setStatus({ type: "error", text: `❌ خطأ في تحميل المنتجات: ${msg}` });
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      setLoadingCats(true);
      try {
        const { data, error } = await supabase
          .from("categories")
          .select("id, name, label")
          .order("id");

        if (error) {
          throw new Error(error.message);
        }

        if (!active) return;

        const list = data ?? [];
        setCategories(list);

        if (list.length > 0) {
          setSelectedCat(list[0]);
          await fetchProducts(list[0].id);
        }
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "تعذّر جلب التصنيفات";
        setStatus({ type: "error", text: `❌ خطأ في تحميل التصنيفات: ${msg}` });
      } finally {
        if (active) setLoadingCats(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [fetchProducts]);

  const handleCategorySelect = async (cat: Category) => {
    setSelectedCat(cat);
    setStatus(null);
    await fetchProducts(cat.id);
  };

  const refreshCategory = async (cat: Category) => {
    setRefreshingCatName(cat.name);
    setStatus(null);

    try {
      const res = await fetch(
        `/api/admin/sync/refresh-cache?category=${encodeURIComponent(cat.name)}`
      );
      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "فشل تحديث الكاش");
      }

      setStatus({
        type: "success",
        text: `✅ تم تحديث ${cat.label} (${data.count ?? 0} منتج).`,
      });

      if (selectedCat?.id === cat.id) {
        await fetchProducts(cat.id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ غير متوقع";
      setStatus({ type: "error", text: `❌ فشل التحديث: ${msg}` });
    } finally {
      setRefreshingCatName(null);
    }
  };

  const importProduct = async (prod: CachedProduct) => {
    if (!selectedCat) {
      setStatus({ type: "error", text: "❌ يرجى اختيار تصنيف أولاً قبل الاستيراد." });
      return;
    }

    setImportingId(prod.id);
    setStatus(null);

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

      if (!res.ok || data.error) {
        throw new Error(data.error || "فشل استيراد المنتج");
      }

      setStatus({
        type: "success",
        text: `✅ تم استيراد: ${prod.name}`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء الاستيراد";
      setStatus({ type: "error", text: `❌ فشل الاستيراد: ${msg}` });
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div dir="rtl" style={{ padding: "24px", maxWidth: "1200px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e", marginBottom: "16px" }}>
        🔄 استيراد المنتجات
      </h1>

      {status && (
        <div
          role="alert"
          style={{
            background: status.type === "success" ? "#e8f5e9" : "#fde8e8",
            color: status.type === "success" ? "#2e7d32" : "#b91c1c",
            border: `1px solid ${status.type === "success" ? "#a5d6a7" : "#fca5a5"}`,
            padding: "12px 14px",
            borderRadius: "10px",
            marginBottom: "16px",
            fontWeight: 700,
          }}
        >
          {status.text}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" }}>
        {loadingCats ? (
          <div style={{ padding: "16px", color: "#6c4654", fontWeight: 600 }}>
            ⏳ جارٍ تحميل التصنيفات...
          </div>
        ) : categories.length === 0 ? (
          <div
            style={{
              background: "#fffaf3",
              border: "1px solid #e8cba6",
              borderRadius: "10px",
              padding: "16px",
              color: "#6c4654",
            }}
          >
            لا توجد تصنيفات متاحة حالياً.
          </div>
        ) : (
          categories.map((cat) => {
            const isSelected = selectedCat?.id === cat.id;
            const isRefreshing = refreshingCatName === cat.name;

            return (
              <div
                key={cat.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  background: "#fffaf3",
                  border: `1px solid ${isSelected ? "#ae7159" : "#e8cba6"}`,
                  borderRadius: "10px",
                  padding: "10px 14px",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleCategorySelect(cat)}
                  aria-pressed={isSelected}
                  style={{
                    flex: 1,
                    textAlign: "right",
                    background: isSelected ? "#f4d3b8" : "transparent",
                    border: "none",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontWeight: 700,
                    color: "#2f101e",
                    cursor: "pointer",
                  }}
                >
                  {cat.label}
                </button>

                <button
                  type="button"
                  onClick={() => refreshCategory(cat)}
                  disabled={isRefreshing}
                  style={{
                    background: isRefreshing ? "#ccc" : "#4a1c2e",
                    color: "#fff",
                    border: "none",
                    padding: "8px 14px",
                    borderRadius: "6px",
                    fontWeight: 700,
                    cursor: isRefreshing ? "not-allowed" : "pointer",
                  }}
                >
                  {isRefreshing ? "⏳..." : "🔄 تحديث"}
                </button>
              </div>
            );
          })
        )}
      </div>

      <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2f101e", marginBottom: "12px" }}>
        {selectedCat ? `منتجات ${selectedCat.label}` : "اختر تصنيفاً"}
      </h2>

      {loadingProducts ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#6c4654", fontWeight: 600 }}>
          ⏳ جارٍ تحميل المنتجات...
        </div>
      ) : products.length === 0 ? (
        <div
          style={{
            background: "#fffaf3",
            border: "1px solid #e8cba6",
            padding: "40px",
            borderRadius: "16px",
            textAlign: "center",
            color: "#6c4654",
          }}
        >
          لا توجد منتجات مخزّنة لهذا التصنيف. اضغط &quot;🔄 تحديث&quot; لجلبها.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "12px",
          }}
        >
          {products.map((prod) => {
            const isImporting = importingId === prod.id;

            return (
              <div
                key={prod.id}
                style={{
                  background: "#fffaf3",
                  border: "1px solid #e8cba6",
                  borderRadius: "12px",
                  padding: "14px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ fontWeight: 800, color: "#2f101e", fontSize: "0.95rem" }}>
                    {prod.name}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>SKU: {prod.sku}</div>
                  <div style={{ fontSize: "0.9rem", color: "#ae7159", fontWeight: 700 }}>
                    {prod.price} DZD
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => importProduct(prod)}
                  disabled={isImporting}
                  style={{
                    background: isImporting ? "#ccc" : "#4a1c2e",
                    color: "#fffaf3",
                    border: "none",
                    padding: "9px 16px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    cursor: isImporting ? "not-allowed" : "pointer",
                  }}
                >
                  {isImporting ? "جارٍ الاستيراد..." : "استيراد إلى متجري"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}