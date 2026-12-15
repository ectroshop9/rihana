"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import SyncProductModal from "@/components/admin/SyncProductModal";
import SyncCart from "@/components/admin/SyncCart";

type Category = { id: number; name: string; label: string };
type CachedProduct = {
  id: number;
  sku: string;
  name: string;
  price: string;
  category?: string | null;
  category_id: number;
  image_url?: string | null;
  stock_status?: string;
  fetched_at?: string | null;
};
type StatusMessage = { type: "success" | "error"; text: string } | null;

const ALL_CACHE_CATEGORY: Category = {
  id: 0,
  name: "all",
  label: "جميع منتجات الكاش",
};

const CATEGORY_FILTER_ALIASES: Record<string, string[]> = {
  "complément alimentaire": ["complement alimentaire", "مكملات غذائية"],
  "pack complément alimentaire": [
    "pack complement alimentaire",
    "حزم مكملات غذائية",
    "باقات مكملات غذائية",
  ],
  "cosmétique bio et naturel": [
    "cosmetique bio et naturel",
    "مستحضرات تجميل طبيعية",
  ],
  "pack cosmétique": ["pack cosmetique", "حزم تجميل", "باقات تجميل"],
  "outils de travail": ["outils de travail", "أدوات عمل"],
  "make up": ["makeup", "مكياج"],
  parfums: ["parfum", "عطور"],
  home: ["maison", "المنزل", "العناية المنزلية"],
};

function normalizeCategoryKey(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, " ");
}

function getCategoryTerms(cat: Category): string[] {
  const base = [cat.name, cat.label].filter(Boolean).map(normalizeCategoryKey);
  const terms = new Set<string>(base);
  for (const [canonical, aliases] of Object.entries(CATEGORY_FILTER_ALIASES)) {
    const group = [canonical, ...aliases].map(normalizeCategoryKey);
    if (base.some((b) => group.includes(b))) {
      for (const g of group) terms.add(g);
    }
  }
  return Array.from(terms);
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "حدث خطأ غير متوقع";
}

export default function SyncPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const [products, setProducts] = useState<CachedProduct[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [refreshingCatName, setRefreshingCatName] = useState<string | null>(null);
  const [clearingCatName, setClearingCatName] = useState<string | null>(null);
  const [justUpdatedCatName, setJustUpdatedCatName] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusMessage>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [totalCacheCount, setTotalCacheCount] = useState<number>(0);

  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);

  const [cart, setCart] = useState<CachedProduct[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [importingCartIds, setImportingCartIds] = useState<Set<number>>(new Set());

  const fetchProducts = useCallback(async (cat: Category) => {
    try {
      let rows: CachedProduct[] = [];
      let usedFallbackAll = false;

      if (cat.id === 0) {
        const { data, error } = await supabase
          .from("ultimate_products_cache")
          .select("id, sku, name, price, category, category_id, image_url, stock_status, fetched_at")
          .order("name");
        if (error) throw new Error(error.message);
        rows = (data as CachedProduct[] | null) ?? [];
      } else {
        const { data, error } = await supabase
          .from("ultimate_products_cache")
          .select("id, sku, name, price, category, category_id, image_url, stock_status, fetched_at")
          .order("name");
        if (error) throw new Error(error.message);
        const allRows = (data as CachedProduct[] | null) ?? [];
        const terms = new Set(getCategoryTerms(cat));

        rows = allRows.filter((row) => {
          if (row.category_id === cat.id) return true;
          if (row.category && terms.has(normalizeCategoryKey(row.category))) return true;
          return false;
        });

        // إذا لم توجد منتجات مرتبطة مباشرة بهذا التصنيف، نعرض جميع منتجات الكاش لتفادي إخفاء المنتجات المسحوبة
        if (rows.length === 0) {
          rows = allRows;
          if (rows.length > 0) {
            usedFallbackAll = true;
          }
        }
      }

      setProducts(rows);

      const latest = rows
        .map((r) => r.fetched_at)
        .filter((d): d is string => Boolean(d))
        .sort()
        .pop();
      if (latest) setLastSyncAt(latest);

      return { rows, usedFallbackAll };
    } catch (err: unknown) {
      setProducts([]);
      setStatus({ type: "error", text: `❌ خطأ في تحميل المنتجات: ${getErrorMessage(err)}` });
      return { rows: [], usedFallbackAll: false };
    }
  }, []);

  const loadCategoriesAndSync = useCallback(async () => {
    setLoadingCats(true);
    try {
      const [{ data: cats, error: catErr }, { data: latestRow }, { count }] = await Promise.all([
        supabase.from("categories").select("id, name, label").order("id"),
        supabase
          .from("ultimate_products_cache")
          .select("fetched_at")
          .not("fetched_at", "is", null)
          .order("fetched_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from("ultimate_products_cache").select("id", { count: "exact", head: true }),
      ]);

      if (catErr) throw new Error(catErr.message);
      setCategories((cats as Category[] | null) ?? []);
      if (latestRow?.fetched_at) setLastSyncAt(latestRow.fetched_at);
      if (typeof count === "number") setTotalCacheCount(count);
    } catch (err: unknown) {
      setStatus({ type: "error", text: `❌ خطأ في تحميل التصنيفات: ${getErrorMessage(err)}` });
    } finally {
      setLoadingCats(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategoriesAndSync();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCategoriesAndSync]);

  const handleCategoryClick = async (cat: Category) => {
    setSelectedCat(cat);
    const { rows, usedFallbackAll } = await fetchProducts(cat);
    if (usedFallbackAll) {
      setStatus({
        type: "success",
        text: `ℹ️ لا توجد منتجات مخصصة للتصنيف "${cat.label}" بعد؛ تم عرض جميع منتجات الكاش (${rows.length} منتج) لتتمكن من اختيار واستيراد أي منتج.`,
      });
    }
    setIsModalOpen(true);
  };

  // إعادة قراءة أحدث بيانات الكاش المحدّثة عبر GitHub Actions
  const refreshCategory = async (cat: Category) => {
    setRefreshingCatName(cat.name);
    setJustUpdatedCatName(null);
    setStatus(null);
    try {
      const { rows, usedFallbackAll } = await fetchProducts(cat);
      setJustUpdatedCatName(cat.name);
      setTimeout(() => setJustUpdatedCatName(null), 3000);

      setSelectedCat(cat);
      setIsModalOpen(true);
      setStatus({
        type: "success",
        text: usedFallbackAll
          ? `✅ تم جلب أحدث بيانات الكاش (${rows.length} منتج عام متاح للاختيار والاستيراد). يتم تحديث المصدر تلقائياً عبر GitHub Actions.`
          : `✅ تم جلب أحدث بيانات الكاش للتصنيف "${cat.label}" (${rows.length} منتج). يتم تحديث المصدر تلقائياً عبر GitHub Actions.`,
      });
    } catch (err: unknown) {
      setStatus({ type: "error", text: `❌ فشل جلب الكاش: ${getErrorMessage(err)}` });
    } finally {
      setRefreshingCatName(null);
    }
  };

  const clearCategoryCache = async (cat: Category) => {
    if (!confirm(`هل أنت متأكد من حذف جميع منتجات "${cat.label}" من الكاش؟`)) return;

    setClearingCatName(cat.name);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/sync/clear-cache", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: cat.id }),
      });
      const text = await res.text();
      if (!text) throw new Error("الخادم أرجع استجابة فارغة");
      const data = JSON.parse(text);
      if (!res.ok || data.error) throw new Error(data.error || "فشل التفريغ");

      setStatus({ type: "success", text: `🗑️ تم تفريغ كاش ${cat.label}.` });

      await loadCategoriesAndSync();
      if (selectedCat?.id === cat.id) {
        await fetchProducts(cat);
      }
    } catch (err: unknown) {
      setStatus({ type: "error", text: `❌ فشل التفريغ: ${getErrorMessage(err)}` });
    } finally {
      setClearingCatName(null);
    }
  };

  const importProduct = async (prod: CachedProduct, targetCategoryId: number) => {
    setImportingId(prod.id);
    try {
      const res = await fetch("/api/admin/sync/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: targetCategoryId,
          name: prod.name,
          price: prod.price,
          sku: prod.sku,
          image_url: prod.image_url,
          stock_status: prod.stock_status,
        }),
      });
      const text = await res.text();
      if (!text) throw new Error("الخادم أرجع استجابة فارغة");
      const data = JSON.parse(text);
      if (!res.ok || data.error) throw new Error(data.error || "فشل الاستيراد");
      setStatus({ type: "success", text: `✅ تم استيراد: ${prod.name}` });
    } catch (err: unknown) {
      setStatus({ type: "error", text: `❌ فشل الاستيراد: ${getErrorMessage(err)}` });
    } finally {
      setImportingId(null);
    }
  };

  const addToCart = (prod: CachedProduct) => {
    if (cart.find((p) => p.id === prod.id)) {
      setStatus({ type: "error", text: `⚠️ ${prod.name} موجود بالفعل في السلة.` });
      return;
    }
    setCart([...cart, prod]);
    setStatus({ type: "success", text: `✅ تمت إضافة ${prod.name} إلى السلة.` });
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter((p) => p.id !== id));
  };

  const checkoutCart = async (targetCategoryId: number) => {
    const newImportingIds = new Set(importingCartIds);
    let successCount = 0;

    for (const prod of cart) {
      newImportingIds.add(prod.id);
      setImportingCartIds(new Set(newImportingIds));

      try {
        const res = await fetch("/api/admin/sync/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoryId: targetCategoryId,
            name: prod.name,
            price: prod.price,
            sku: prod.sku,
            image_url: prod.image_url,
            stock_status: prod.stock_status,
          }),
        });
        const text = await res.text();
        if (!text) throw new Error("الخادم أرجع استجابة فارغة");
        const data = JSON.parse(text);
        if (!res.ok || data.error) throw new Error(data.error);
        successCount += 1;
      } catch (err: unknown) {
        console.error(`فشل استيراد ${prod.name}:`, err);
      } finally {
        newImportingIds.delete(prod.id);
        setImportingCartIds(new Set(newImportingIds));
      }
    }

    setStatus({
      type: successCount > 0 ? "success" : "error",
      text:
        successCount === cart.length
          ? `✅ تم استيراد ${successCount} منتجاً من السلة.`
          : `⚠️ تم استيراد ${successCount} من أصل ${cart.length} منتجاً من السلة.`,
    });
    setCart([]);
    setIsCartOpen(false);
  };

  const formattedLastSync = lastSyncAt
    ? new Date(lastSyncAt).toLocaleString("ar-DZ", { dateStyle: "short", timeStyle: "short" })
    : "غير متوفر";

  return (
    <div dir="rtl" style={{ padding: "24px", maxWidth: "1200px", margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>
            🔄 استيراد المنتجات
          </h1>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginTop: "4px" }}>
            المزامنة التلقائية تعمل عبر GitHub Actions — آخر تحديث للكاش: <strong>{formattedLastSync}</strong> · إجمالي الكاش: <strong>{totalCacheCount}</strong> منتج
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <button
            onClick={() => void handleCategoryClick(ALL_CACHE_CATEGORY)}
            style={{
              background: "#fffaf3",
              color: "#2f101e",
              border: "1px solid #e8cba6",
              padding: "9px 14px",
              borderRadius: "8px",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "0.85rem",
            }}
          >
            📦 كل الكاش ({totalCacheCount})
          </button>

          <div
            style={{
              padding: "6px 14px",
              borderRadius: "999px",
              fontSize: "0.8rem",
              fontWeight: 700,
              background: "#eef6ff",
              color: "#1d4ed8",
              border: "1px solid #bfdbfe",
            }}
          >
            ⚙️ مصدر التحديث: GitHub Actions
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            style={{
              background: "#4a1c2e",
              color: "#fff",
              border: "none",
              padding: "10px 20px",
              borderRadius: "8px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            🛒 السلة ({cart.length})
          </button>
        </div>
      </div>

      {status && (
        <div
          style={{
            background: status.type === "success" ? "#e8f5e9" : "#fde8e8",
            color: status.type === "success" ? "#2e7d32" : "#b91c1c",
            padding: "12px",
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
          <div style={{ padding: "16px", color: "#6c4654" }}>⏳ جارٍ تحميل التصنيفات...</div>
        ) : categories.length === 0 ? (
          <div style={{ background: "#fffaf3", padding: "16px", borderRadius: "10px", color: "#6c4654" }}>
            لا توجد تصنيفات.
          </div>
        ) : (
          categories.map((cat) => {
            const isRefreshing = refreshingCatName === cat.name;
            const isClearing = clearingCatName === cat.name;
            const isJustUpdated = justUpdatedCatName === cat.name;

            return (
              <div
                key={cat.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  background: isJustUpdated ? "#e8f5e9" : "#fffaf3",
                  border: isJustUpdated ? "1px solid #4caf50" : "1px solid #e8cba6",
                  borderRadius: "10px",
                  padding: "10px 14px",
                  transition: "all 0.3s ease",
                }}
              >
                <button
                  onClick={() => void handleCategoryClick(cat)}
                  style={{
                    flex: 1,
                    textAlign: "right",
                    background: "transparent",
                    border: "none",
                    padding: "8px 12px",
                    fontWeight: 700,
                    color: isJustUpdated ? "#2e7d32" : "#2f101e",
                    cursor: "pointer",
                    fontSize: "0.95rem",
                  }}
                >
                  {cat.label}{" "}
                  <span style={{ fontSize: "0.8rem", color: isJustUpdated ? "#4caf50" : "#ae7159" }}>
                    (عرض المنتجات)
                  </span>
                </button>

                <button
                  onClick={() => void clearCategoryCache(cat)}
                  disabled={isClearing}
                  style={{
                    background: isClearing ? "#ccc" : "#fde8e8",
                    color: isClearing ? "#6c4654" : "#b91c1c",
                    border: "1px solid #fca5a5",
                    padding: "8px 14px",
                    borderRadius: "6px",
                    fontWeight: 700,
                    cursor: isClearing ? "not-allowed" : "pointer",
                    fontSize: "0.85rem",
                  }}
                  title="حذف جميع منتجات هذا التصنيف من الكاش"
                >
                  {isClearing ? "⏳..." : "🗑️ تفريغ"}
                </button>

                <button
                  onClick={() => void refreshCategory(cat)}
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
                  title="إعادة قراءة أحدث بيانات الكاش"
                >
                  {isRefreshing ? "⏳..." : "🔄 تحديث"}
                </button>
              </div>
            );
          })
        )}
      </div>

      <SyncProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categoryLabel={selectedCat?.label ?? ""}
        selectedCategoryId={selectedCat?.id && selectedCat.id !== 0 ? selectedCat.id : null}
        products={products}
        categories={categories}
        onImport={importProduct}
        onAddToCart={addToCart}
        importingId={importingId}
        cartIds={new Set(cart.map((p) => p.id))}
      />

      <SyncCart
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onRemove={removeFromCart}
        onCheckout={checkoutCart}
        importingIds={importingCartIds}
        categories={categories}
      />
    </div>
  );
}
