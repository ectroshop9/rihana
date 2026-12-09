"use client";

type CachedProduct = {
  id: number;
  sku: string;
  name: string;
  price: string;
  category_id: number;
  image_url?: string | null;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  categoryLabel: string;
  products: CachedProduct[];
  onImport: (prod: CachedProduct) => Promise<void>;
  importingId: number | null;
};

export default function SyncProductModal({
  isOpen,
  onClose,
  categoryLabel,
  products,
  onImport,
  importingId,
}: Props) {
  if (!isOpen) return null;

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
          maxWidth: "800px",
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
            منتجات {categoryLabel}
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

        <div style={{ padding: "20px", overflowY: "auto" }}>
          {products.length === 0 ? (
            <p style={{ textAlign: "center", color: "#6c4654" }}>
              لا توجد منتجات. اضغط "🔄 تحديث" لجلبها.
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: "16px",
              }}
            >
              {products.map((prod) => (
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
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#ae7159",
                      fontWeight: 700,
                      fontSize: "0.8rem",
                      overflow: "hidden",
                    }}
                  >
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "8px" }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      "لا توجد صورة"
                    )}
                  </div>
                  <div style={{ fontWeight: 800, color: "#2f101e", fontSize: "0.9rem" }}>
                    {prod.name}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>SKU: {prod.sku}</div>
                  <div style={{ fontSize: "0.9rem", color: "#ae7159", fontWeight: 700 }}>
                    {prod.price} DZD
                  </div>
                  <button
                    onClick={() => onImport(prod)}
                    disabled={importingId === prod.id}
                    style={{
                      background: importingId === prod.id ? "#ccc" : "#4a1c2e",
                      color: "#fffaf3",
                      border: "none",
                      padding: "8px",
                      borderRadius: "6px",
                      fontWeight: 700,
                      cursor: importingId === prod.id ? "not-allowed" : "pointer",
                      marginTop: "4px",
                    }}
                  >
                    {importingId === prod.id ? "جارٍ الاستيراد..." : "استيراد"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
