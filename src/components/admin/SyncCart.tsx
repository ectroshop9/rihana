"use client";

import { useEffect, useState } from "react";

type Category = { id: number; name: string; label: string };
type CartItem = {
  id: number;
  sku: string;
  name: string;
  price: string;
  image_url?: string | null;
  stock_status?: string;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemove: (id: number) => void;
  onCheckout: (targetCategoryId: number) => Promise<void>;
  importingIds: Set<number>;
  categories: Category[];
};

function CartThumb({ src, alt }: { src?: string | null; alt: string }) {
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
          fontSize: "0.65rem",
          fontWeight: 700,
          background: "#f2e8dc",
          textAlign: "center",
        }}
      >
        بلا صورة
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

export default function SyncCart({
  isOpen,
  onClose,
  items,
  onRemove,
  onCheckout,
  importingIds,
  categories,
}: Props) {
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [targetCategoryId, setTargetCategoryId] = useState<number | "">("");
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCartNotice(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCheckout = async () => {
    if (!targetCategoryId) {
      setCartNotice("يرجى اختيار التصنيف المستهدف أولاً قبل استيراد السلة.");
      return;
    }
    setCartNotice(null);
    setIsCheckingOut(true);
    try {
      await onCheckout(Number(targetCategoryId));
    } finally {
      setIsCheckingOut(false);
    }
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
        zIndex: 60,
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#fffaf3",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "500px",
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
            🛒 سلة المنتجات ({items.length})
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

        {cartNotice && (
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
            ⚠️ {cartNotice}
          </div>
        )}

        <div style={{ padding: "20px", overflowY: "auto", flex: 1 }}>
          {items.length === 0 ? (
            <p style={{ textAlign: "center", color: "#6c4654" }}>السلة فارغة.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    background: "#fff",
                    border: "1px solid #e8cba6",
                    borderRadius: "10px",
                    padding: "10px",
                  }}
                >
                  <div
                    style={{
                      width: "50px",
                      height: "50px",
                      background: "#f2e8dc",
                      borderRadius: "6px",
                      overflow: "hidden",
                      flexShrink: 0,
                    }}
                  >
                    <CartThumb src={item.image_url} alt={item.name} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: "#2f101e", fontSize: "0.9rem" }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#ae7159", fontWeight: 700 }}>
                      {item.price} DZD
                    </div>
                    <div
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        color: item.stock_status === "out_of_stock" ? "#b91c1c" : "#2e7d32",
                      }}
                    >
                      {item.stock_status === "out_of_stock" ? "❌ غير متوفر" : "✅ متوفر"}
                    </div>
                  </div>
                  <button
                    onClick={() => onRemove(item.id)}
                    disabled={importingIds.has(item.id)}
                    style={{
                      background: "#fde8e8",
                      color: "#b91c1c",
                      border: "none",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontWeight: 700,
                      cursor: importingIds.has(item.id) ? "not-allowed" : "pointer",
                      fontSize: "0.8rem",
                    }}
                  >
                    {importingIds.has(item.id) ? "..." : "حذف"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ padding: "16px 20px", borderTop: "1px solid #e8cba6" }}>
          <select
            value={targetCategoryId}
            onChange={(e) => {
              setTargetCategoryId(e.target.value ? Number(e.target.value) : "");
              setCartNotice(null);
            }}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid #e8cba6",
              fontSize: "0.9rem",
              fontFamily: "inherit",
              marginBottom: "10px",
              background: "#fff",
            }}
          >
            <option value="">-- اختر التصنيف --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            onClick={handleCheckout}
            disabled={items.length === 0 || isCheckingOut}
            style={{
              width: "100%",
              background: items.length === 0 ? "#ccc" : "#4a1c2e",
              color: "#fff",
              border: "none",
              padding: "12px",
              borderRadius: "8px",
              fontWeight: 800,
              cursor: items.length === 0 || isCheckingOut ? "not-allowed" : "pointer",
            }}
          >
            {isCheckingOut ? "⏳ جارٍ الاستيراد..." : `استيراد الكل (${items.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
