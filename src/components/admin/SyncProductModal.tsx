"use client";

import { useState, useMemo, useEffect } from "react";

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
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  categoryLabel: string;
  selectedCategoryId?: number | null;
  products: CachedProduct[];
  categories: Category[];
  onImport: (prod: CachedProduct, targetCategoryId: number) => Promise<void>;
  onAddToCart: (prod: CachedProduct) => void;
  importingId: number | null;
  cartIds: Set<number>;
};

function ProductThumb({ src, alt }: { src?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#8b6472",
          fontSize: "0.78rem",
          fontWeight: 700,
          background: "#f2e8dc",
        }}
      >
        لا توجد صورة
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}

export default function SyncProductModal({
  isOpen,
  onClose,
  categoryLabel,
  selectedCategoryId = null,
  products,
  categories,
  onImport,
  onAddToCart,
  importingId,
  cartIds,
}: Props) {
  const [search, setSearch] = useState("");
  const [targetCategoryId, setTargetCategoryId] = useState<number | "">("");
  const [modalNotice, setModalNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setModalNotice(null);
      if (
        typeof selectedCategoryId === "number" &&
        selectedCategoryId > 0 &&
        categories.some((c) => c.id === selectedCategoryId)
      ) {
        setTargetCategoryId(selectedCategoryId);
      } else {
        setTargetCategoryId("");
      }
    }
  }, [isOpen, categoryLabel, selectedCategoryId, categories]);

  const categoryById = useMemo(() => {
    const map = new Map<number, Category>();
    for (const c of categories) {
      map.set(c.id, c);
    }
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    if (!search.trim()) return products;
    const s = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(s) ||
        p.sku.toLowerCase().includes(s) ||
        (p.category && p.category.toLowerCase().includes(s))
    );
  }, [products, search]);

  if (!isOpen) return null;

  const handleAddFilteredToCart = () => {
    const toAdd = filteredProducts.filter((p) => !cartIds.has(p.id));
    if (toAdd.length === 0) {
      setModalNotice("جميع المنتجات الظاهرة موجودة بالفعل في السلة.");
      return;
    }
    for (const prod of toAdd) {
      onAddToCart(prod);
    }
    setModalNotice(`تمت إضافة ${toAdd.length} منتجاً إلى السلة.`);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#fffaf3",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "820px",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "16px 20px",
            borderBottom: "1px solid #e8cba6",
          }}
        >
          <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e" }}>
            منتجات {categoryLabel} ({filteredProducts.length})
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              fontSize: "1.5rem",
              cursor: "pointer",
              color: "#6c4654",
            }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            padding: "12px 20px",
            borderBottom: "1px solid #e8cba6",
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <input
            type="text"
            placeholder="🔍 ابحث بالاسم أو SKU أو التصنيف..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              minWidth: "160px",
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #e8cba6",
              fontSize: "0.9rem",
              fontFamily: "inherit",
            }}
          />
          <select
            value={targetCategoryId}
            onChange={(e) => {
              setTargetCategoryId(e.target.value ? Number(e.target.value) : "");
              setModalNotice(null);
            }}
            style={{
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #e8cba6",
              fontSize: "0.9rem",
              fontFamily: "inherit",
              background: "#fff",
              minWidth: "180px",
            }}
          >
            <option value="">-- التصنيف المستهدف --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} ({c.name})
              </option>
            ))}
          </select>

          {filteredProducts.length > 0 && (
            <button
              type="button"
              onClick={handleAddFilteredToCart}
              style={{
                background: "#f2e8dc",
                color: "#2f101e",
                border: "1px solid #e8cba6",
                padding: "10px 14px",
                borderRadius: "8px",
                fontWeight: 700,
                cursor: "pointer",
                fontSize: "0.85rem",
              }}
            >
              🛒 أضف النتائج للسلة
            </button>
          )}
        </div>

        {modalNotice && (
          <div
            style={{
              margin: "12px 20px 0",
              padding: "10px 14px",
              borderRadius: "8px",
              background: "#fef3c7",
              color: "#92400e",
              border: "1px solid #fcd34d",
              fontWeight: 700,
              fontSize: "0.85rem",
            }}
          >
            ⚠️ {modalNotice}
          </div>
        )}

        <div style={{ padding: "20px", overflowY: "auto" }}>
          {filteredProducts.length === 0 ? (
            <p style={{ textAlign: "center", color: "#6c4654" }}>لا توجد منتجات مطابقة.</p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: "16px",
              }}
            >
              {filteredProducts.map((prod) => {
                const inCart = cartIds.has(prod.id);
                const isImporting = importingId === prod.id;
                const isOutOfStock = prod.stock_status === "out_of_stock";
                const matchedCat = categoryById.get(prod.category_id);
                const catDisplay =
                  prod.category || (matchedCat ? matchedCat.label : null) || "غير مصنّف";

                return (
                  <div
                    key={prod.id}
                    style={{
                      background: "#fff",
                      border: "1px solid #e8cba6",
                      borderRadius: "12px",
                      padding: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: "120px",
                        background: "#f2e8dc",
                        borderRadius: "8px",
                        overflow: "hidden",
                      }}
                    >
                      <ProductThumb src={prod.image_url} alt={prod.name} />
                    </div>
                    <div style={{ fontWeight: 800, color: "#2f101e", fontSize: "0.9rem" }}>
                      {prod.name}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#4a1c2e", fontWeight: 700 }}>
                      التصنيف: {catDisplay}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>SKU: {prod.sku}</div>
                    <div style={{ fontSize: "0.9rem", color: "#ae7159", fontWeight: 700 }}>
                      {prod.price} DZD
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: isOutOfStock ? "#b91c1c" : "#2e7d32",
                      }}
                    >
                      {isOutOfStock ? "❌ غير متوفر" : "✅ متوفر"}
                    </div>
                    <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                      <button
                        onClick={() => onAddToCart(prod)}
                        style={{
                          flex: 1,
                          background: inCart ? "#4caf50" : "#ae7159",
                          color: "#fff",
                          border: "none",
                          padding: "8px",
                          borderRadius: "6px",
                          fontWeight: 700,
                          cursor: "pointer",
                          fontSize: "0.8rem",
                        }}
                      >
                        {inCart ? "✅ في السلة" : "🛒 أضف"}
                      </button>
                      <button
                        onClick={() => {
                          if (!targetCategoryId) {
                            setModalNotice("يرجى اختيار التصنيف المستهدف أولاً من القائمة أعلاه.");
                            return;
                          }
                          setModalNotice(null);
                          void onImport(prod, Number(targetCategoryId));
                        }}
                        disabled={isImporting}
                        style={{
                          flex: 1,
                          background: isImporting ? "#ccc" : "#4a1c2e",
                          color: "#fffaf3",
                          border: "none",
                          padding: "8px",
                          borderRadius: "6px",
                          fontWeight: 700,
                          cursor: isImporting ? "not-allowed" : "pointer",
                          fontSize: "0.8rem",
                        }}
                      >
                        {isImporting ? "..." : "استيراد"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
