"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import SyncProductModal from "@/components/admin/SyncProductModal";
import SyncCart from "@/components/admin/SyncCart";

type Category = { id: number; name: string; label: string };
type CachedProduct = { id: number; sku: string; name: string; price: string; category_id: number; image_url?: string | null; };
type StatusMessage = { type: "success" | "error"; text: string } | null;

export default function SyncPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const [products, setProducts] = useState<CachedProduct[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [refreshingCatName, setRefreshingCatName] = useState<string | null>(null);
  const [justUpdatedCatName, setJustUpdatedCatName] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusMessage>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // حالة السلة
  const [cart, setCart] = useState<CachedProduct[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [importingCartIds, setImportingCartIds] = useState<Set<number>>(new Set());

  const fetchProducts = useCallback(async (catId: number) => {
    setLoadingProducts(true);
    try {
      const { data, error } = await supabase
        .from("ultimate_products_cache")
        .select("id, sku, name, price, category_id, image_url")
        .eq("category_id", catId)
        .order("name");
      if (error) throw new Error(error.message);
      setProducts(data ?? []);
    } catch (err: any) {
      setProducts([]);
      setStatus({ type: "error", text: `❌ خطأ في تحميل المنتجات: ${err.message}` });
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoadingCats(true);
      try {
        const { data, error } = await supabase.from("categories").select("id, name, label").order("id");
        if (error) throw new Error(error.message);
        setCategories(data ?? []);
      } catch (err: any) {
        setStatus({ type: "error", text: `❌ خطأ في تحميل التصنيفات: ${err.message}` });
      } finally {
        setLoadingCats(false);
      }
    })();
  }, []);

  const handleCategoryClick = async (cat: Category) => {
    setSelectedCat(cat);
    await fetchProducts(cat.id);
    setIsModalOpen(true);
  };

  const refreshCategory = async (cat: Category) => {
    setRefreshingCatName(cat.name);
    setJustUpdatedCatName(null);
    setStatus(null);
    try {
      let page = 1;
      let hasMore = true;
      let totalCount = 0;

      while (hasMore) {
        const res = await fetch(`/api/admin/sync/refresh-cache?category=${encodeURIComponent(cat.name)}&page=${page}`);
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || "فشل التحديث");
        
        totalCount += data.count || 0;
        
        if (!data.count || data.count === 0) {
          hasMore = false;
        } else {
          page++;
        }
        
        if (page > 10) hasMore = false;
      }

      setStatus({ type: "success", text: `✅ تم تحديث ${cat.label} (${totalCount} منتج من ${page - 1} صفحة).` });
      setJustUpdatedCatName(cat.name);
      setTimeout(() => setJustUpdatedCatName(null), 3000);

      if (selectedCat?.id === cat.id) await fetchProducts(cat.id);
    } catch (err: any) {
      setStatus({ type: "error", text: `❌ فشل التحديث: ${err.message}` });
    } finally {
      setRefreshingCatName(null);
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
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "فشل الاستيراد");
      setStatus({ type: "success", text: `✅ تم استيراد: ${prod.name}` });
    } catch (err: any) {
      setStatus({ type: "error", text: `❌ فشل الاستيراد: ${err.message}` });
    } finally {
      setImportingId(null);
    }
  };

  const addToCart = (prod: CachedProduct) => {
    if (cart.find(p => p.id === prod.id)) {
      setStatus({ type: "error", text: `⚠️ ${prod.name} موجود بالفعل في السلة.` });
      return;
    }
    setCart([...cart, prod]);
    setStatus({ type: "success", text: `✅ تمت إضافة ${prod.name} إلى السلة.` });
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(p => p.id !== id));
  };

  const checkoutCart = async (targetCategoryId: number) => {
    const newImportingIds = new Set(importingCartIds);
    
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
          }),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error);
      } catch (err: any) {
        console.error(`فشل استيراد ${prod.name}:`, err);
      } finally {
        newImportingIds.delete(prod.id);
        setImportingCartIds(new Set(newImportingIds));
      }
    }

    setStatus({ type: "success", text: `✅ تم استيراد ${cart.length} منتجاً من السلة.` });
    setCart([]);
    setIsCartOpen(false);
  };

  return (
    <div dir="rtl" style={{ padding: "24px", maxWidth: "1200px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>
          🔄 استيراد المنتجات
        </h1>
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
            position: "relative",
          }}
        >
          🛒 السلة ({cart.length})
        </button>
      </div>

      {status && (
        <div style={{ background: status.type === "success" ? "#e8f5e9" : "#fde8e8", color: status.type === "success" ? "#2e7d32" : "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "16px", fontWeight: 700 }}>
          {status.text}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" }}>
        {loadingCats ? (
          <div style={{ padding: "16px", color: "#6c4654" }}>⏳ جارٍ تحميل التصنيفات...</div>
        ) : categories.length === 0 ? (
          <div style={{ background: "#fffaf3", padding: "16px", borderRadius: "10px", color: "#6c4654" }}>لا توجد تصنيفات.</div>
        ) : (
          categories.map((cat) => {
            const isRefreshing = refreshingCatName === cat.name;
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
                  onClick={() => handleCategoryClick(cat)}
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
                  {cat.label} <span style={{ fontSize: "0.8rem", color: isJustUpdated ? "#4caf50" : "#ae7159" }}>(عرض المنتجات)</span>
                </button>
                <button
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

      <SyncProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categoryLabel={selectedCat?.label ?? ""}
        products={products}
        categories={categories}
        onImport={importProduct}
        onAddToCart={addToCart}
        importingId={importingId}
        cartIds={new Set(cart.map(p => p.id))}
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
EOFcat << 'EOF' > src/app/admin/sync/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import SyncProductModal from "@/components/admin/SyncProductModal";
import SyncCart from "@/components/admin/SyncCart";

type Category = { id: number; name: string; label: string };
type CachedProduct = { id: number; sku: string; name: string; price: string; category_id: number; image_url?: string | null; };
type StatusMessage = { type: "success" | "error"; text: string } | null;

export default function SyncPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const [products, setProducts] = useState<CachedProduct[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [refreshingCatName, setRefreshingCatName] = useState<string | null>(null);
  const [justUpdatedCatName, setJustUpdatedCatName] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusMessage>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // حالة السلة
  const [cart, setCart] = useState<CachedProduct[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [importingCartIds, setImportingCartIds] = useState<Set<number>>(new Set());

  const fetchProducts = useCallback(async (catId: number) => {
    setLoadingProducts(true);
    try {
      const { data, error } = await supabase
        .from("ultimate_products_cache")
        .select("id, sku, name, price, category_id, image_url")
        .eq("category_id", catId)
        .order("name");
      if (error) throw new Error(error.message);
      setProducts(data ?? []);
    } catch (err: any) {
      setProducts([]);
      setStatus({ type: "error", text: `❌ خطأ في تحميل المنتجات: ${err.message}` });
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoadingCats(true);
      try {
        const { data, error } = await supabase.from("categories").select("id, name, label").order("id");
        if (error) throw new Error(error.message);
        setCategories(data ?? []);
      } catch (err: any) {
        setStatus({ type: "error", text: `❌ خطأ في تحميل التصنيفات: ${err.message}` });
      } finally {
        setLoadingCats(false);
      }
    })();
  }, []);

  const handleCategoryClick = async (cat: Category) => {
    setSelectedCat(cat);
    await fetchProducts(cat.id);
    setIsModalOpen(true);
  };

  const refreshCategory = async (cat: Category) => {
    setRefreshingCatName(cat.name);
    setJustUpdatedCatName(null);
    setStatus(null);
    try {
      let page = 1;
      let hasMore = true;
      let totalCount = 0;

      while (hasMore) {
        const res = await fetch(`/api/admin/sync/refresh-cache?category=${encodeURIComponent(cat.name)}&page=${page}`);
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || "فشل التحديث");
        
        totalCount += data.count || 0;
        
        if (!data.count || data.count === 0) {
          hasMore = false;
        } else {
          page++;
        }
        
        if (page > 10) hasMore = false;
      }

      setStatus({ type: "success", text: `✅ تم تحديث ${cat.label} (${totalCount} منتج من ${page - 1} صفحة).` });
      setJustUpdatedCatName(cat.name);
      setTimeout(() => setJustUpdatedCatName(null), 3000);

      if (selectedCat?.id === cat.id) await fetchProducts(cat.id);
    } catch (err: any) {
      setStatus({ type: "error", text: `❌ فشل التحديث: ${err.message}` });
    } finally {
      setRefreshingCatName(null);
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
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "فشل الاستيراد");
      setStatus({ type: "success", text: `✅ تم استيراد: ${prod.name}` });
    } catch (err: any) {
      setStatus({ type: "error", text: `❌ فشل الاستيراد: ${err.message}` });
    } finally {
      setImportingId(null);
    }
  };

  const addToCart = (prod: CachedProduct) => {
    if (cart.find(p => p.id === prod.id)) {
      setStatus({ type: "error", text: `⚠️ ${prod.name} موجود بالفعل في السلة.` });
      return;
    }
    setCart([...cart, prod]);
    setStatus({ type: "success", text: `✅ تمت إضافة ${prod.name} إلى السلة.` });
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(p => p.id !== id));
  };

  const checkoutCart = async (targetCategoryId: number) => {
    const newImportingIds = new Set(importingCartIds);
    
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
          }),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error);
      } catch (err: any) {
        console.error(`فشل استيراد ${prod.name}:`, err);
      } finally {
        newImportingIds.delete(prod.id);
        setImportingCartIds(new Set(newImportingIds));
      }
    }

    setStatus({ type: "success", text: `✅ تم استيراد ${cart.length} منتجاً من السلة.` });
    setCart([]);
    setIsCartOpen(false);
  };

  return (
    <div dir="rtl" style={{ padding: "24px", maxWidth: "1200px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>
          🔄 استيراد المنتجات
        </h1>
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
            position: "relative",
          }}
        >
          🛒 السلة ({cart.length})
        </button>
      </div>

      {status && (
        <div style={{ background: status.type === "success" ? "#e8f5e9" : "#fde8e8", color: status.type === "success" ? "#2e7d32" : "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "16px", fontWeight: 700 }}>
          {status.text}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" }}>
        {loadingCats ? (
          <div style={{ padding: "16px", color: "#6c4654" }}>⏳ جارٍ تحميل التصنيفات...</div>
        ) : categories.length === 0 ? (
          <div style={{ background: "#fffaf3", padding: "16px", borderRadius: "10px", color: "#6c4654" }}>لا توجد تصنيفات.</div>
        ) : (
          categories.map((cat) => {
            const isRefreshing = refreshingCatName === cat.name;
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
                  onClick={() => handleCategoryClick(cat)}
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
                  {cat.label} <span style={{ fontSize: "0.8rem", color: isJustUpdated ? "#4caf50" : "#ae7159" }}>(عرض المنتجات)</span>
                </button>
                <button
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

      <SyncProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categoryLabel={selectedCat?.label ?? ""}
        products={products}
        categories={categories}
        onImport={importProduct}
        onAddToCart={addToCart}
        importingId={importingId}
        cartIds={new Set(cart.map(p => p.id))}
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
