"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { uploadProductImage } from "@/app/actions/upload";

interface Product {
  id: string;
  name: string;
  ar_name: string;
  category_id: number | null;
  price: number;
  badge: string | null;
  best_seller: boolean;
  size: string | null;
  image_url: string | null;
  description: string | null;
  stock: number;
  is_active: boolean;
}

interface Category {
  id: number;
  name: string;
  label: string;
}

interface ProductFormState {
  name: string;
  ar_name: string;
  category_id: number;
  price: number;
  badge: string;
  best_seller: boolean;
  size: string;
  image_url: string;
  description: string;
  stock: number;
  is_active: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  ar_name: "",
  category_id: 1,
  price: 0,
  badge: "",
  best_seller: false,
  size: "",
  image_url: "",
  description: "",
  stock: 0,
  is_active: true,
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden" | "low_stock">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 2800);
  }, []);

  const closeProductModal = useCallback(() => {
    if (saving || uploading) return;
    setShowModal(false);
    setModalError(null);
  }, [saving, uploading]);

  const closeDeleteModal = useCallback(() => {
    if (deletingBusy) return;
    setDeletingProduct(null);
  }, [deletingBusy]);

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  const fetchCatalogData = useCallback(
    async (isManualRefresh = false) => {
      try {
        if (isManualRefresh) setRefreshing(true);
        const [prodRes, catRes] = await Promise.all([
          fetch("/api/admin/products", { cache: "no-store" }),
          fetch("/api/admin/categories", { cache: "no-store" }),
        ]);

        if (!prodRes.ok || !catRes.ok) {
          throw new Error("فشل تحميل البيانات");
        }

        const prodData = await prodRes.json();
        const catData = await catRes.json();

        setProducts(Array.isArray(prodData?.products) ? (prodData.products as Product[]) : []);
        setCategories(Array.isArray(catData?.categories) ? (catData.categories as Category[]) : []);
      } catch {
        showToast("تعذر تحميل المنتجات أو الأقسام.", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!active) return;
      await fetchCatalogData(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, [fetchCatalogData]);

  useEffect(() => {
    if (!showModal && !deletingProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (deletingProduct) closeDeleteModal();
      else if (showModal) closeProductModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, deletingProduct, closeDeleteModal, closeProductModal]);

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of categories) {
      map.set(c.id, c.label);
    }
    return map;
  }, [categories]);

  const getCategoryLabel = useCallback(
    (id: number | null) => {
      if (!id) return "بدون قسم";
      return categoryMap.get(id) || "بدون قسم";
    },
    [categoryMap]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === "active" && !p.is_active) return false;
      if (statusFilter === "hidden" && p.is_active) return false;
      if (statusFilter === "low_stock" && Number(p.stock ?? 0) > 5) return false;

      if (categoryFilter !== "all" && String(p.category_id ?? "") !== categoryFilter) {
        return false;
      }

      if (!q) return true;
      return (
        (p.ar_name || "").toLowerCase().includes(q) ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.badge || "").toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, statusFilter, categoryFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ?? 1,
    });
    setPreviewUrl(null);
    setModalError(null);
    setShowModal(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      ar_name: product.ar_name || "",
      category_id: product.category_id || categories[0]?.id || 1,
      price: Number(product.price || 0),
      badge: product.badge || "",
      best_seller: Boolean(product.best_seller),
      size: product.size || "",
      image_url: product.image_url || "",
      description: product.description || "",
      stock: Number(product.stock || 0),
      is_active: Boolean(product.is_active),
    });
    setPreviewUrl(product.image_url || null);
    setModalError(null);
    setShowModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setModalError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const result = await uploadProductImage(formData);
      if (result?.error || !result?.url) {
        setModalError(result?.error || "تعذر رفع صورة المنتج.");
        return;
      }

      setForm((prev) => ({ ...prev, image_url: result.url! }));
      setPreviewUrl(result.url!);
      showToast("تم رفع الصورة بنجاح.");
    } catch {
      setModalError("حدث خطأ أثناء رفع الصورة.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;

    if (!form.ar_name.trim() || !form.name.trim() || Number(form.price) <= 0) {
      setModalError("يرجى إدخال الاسم بالعربية والإنجليزية وسعر أكبر من 0.");
      return;
    }

    setSaving(true);
    setModalError(null);

    const method = editingId ? "PATCH" : "POST";
    const url = editingId
      ? `/api/admin/products/${encodeURIComponent(editingId)}`
      : "/api/admin/products";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          ar_name: form.ar_name.trim(),
          price: Number(form.price),
          stock: Math.max(0, Number(form.stock) || 0),
          badge: form.badge.trim() || null,
          size: form.size.trim() || null,
          image_url: form.image_url.trim() || null,
          description: form.description.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setModalError(data?.error || "تعذر حفظ بيانات المنتج.");
        return;
      }

      setShowModal(false);
      setEditingId(null);
      showToast(editingId ? "تم تحديث المنتج بنجاح." : "تمت إضافة المنتج بنجاح.");
      await fetchCatalogData(false);
    } catch {
      setModalError("حدث خطأ في الاتصال بالخادم.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct || deletingBusy) return;
    const target = deletingProduct;
    setDeletingBusy(true);

    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast(data?.error || "تعذر حذف المنتج.", "error");
        return;
      }

      setProducts((prev) => prev.filter((p) => p.id !== target.id));
      setDeletingProduct(null);
      showToast(`تم حذف "${target.ar_name}" بنجاح.`);
    } catch {
      showToast("حدث خطأ أثناء حذف المنتج.", "error");
    } finally {
      setDeletingBusy(false);
    }
  };

  const toggleActive = async (product: Product) => {
    if (togglingId) return;
    setTogglingId(product.id);
    const nextActive = !product.is_active;

    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextActive }),
      });
      if (!res.ok) throw new Error("فشل تحديث الحالة");

      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, is_active: nextActive } : item))
      );
      showToast(nextActive ? "تم إظهار المنتج في المتجر." : "تم إخفاء المنتج من المتجر.");
    } catch {
      showToast("تعذر تغيير حالة المنتج.", "error");
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "40px", color: "#2f101e", fontWeight: 700 }}>
        جاري التحميل...
      </div>
    );
  }

  const activeImageSrc = previewUrl || form.image_url || "";

  return (
    <div style={{ paddingBottom: "28px", color: "#2f101e" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <h1 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0, color: "#2f101e" }}>
          المنتجات ({filteredProducts.length} من {products.length})
        </h1>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={openAddModal}
            style={{
              background: "#4a1c2e",
              color: "#fffaf3",
              padding: "9px 16px",
              borderRadius: "10px",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "0.84rem",
            }}
          >
            + إضافة منتج
          </button>

          <Link
            href="/admin/sync"
            style={{
              background: "#ae7159",
              color: "#fffaf3",
              padding: "9px 15px",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "0.84rem",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            استيراد منتج
          </Link>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void fetchCatalogData(true)}
            style={{
              background: "#fffaf3",
              border: "1px solid #d8b48a",
              color: "#2f101e",
              padding: "9px 13px",
              borderRadius: "10px",
              fontWeight: 700,
              cursor: refreshing ? "wait" : "pointer",
              fontSize: "0.82rem",
              opacity: refreshing ? 0.65 : 1,
            }}
          >
            {refreshing ? "جاري التحديث..." : "تحديث"}
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "2fr 1fr 1fr",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث باسم المنتج (عربي / إنجليزي) أو الشارة..."
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "10px 13px",
            borderRadius: "10px",
            border: "1px solid #d8b48a",
            background: "#fffaf3",
            color: "#2f101e",
            fontSize: "0.85rem",
          }}
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: "10px",
            border: "1px solid #d8b48a",
            background: "#fffaf3",
            color: "#2f101e",
            fontSize: "0.84rem",
            fontWeight: 600,
          }}
        >
          <option value="all">كل الأقسام</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as "all" | "active" | "hidden" | "low_stock"
            )
          }
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: "10px",
            border: "1px solid #d8b48a",
            background: "#fffaf3",
            color: "#2f101e",
            fontSize: "0.84rem",
            fontWeight: 600,
          }}
        >
          <option value="all">كل الحالات</option>
          <option value="active">معروض فقط</option>
          <option value="hidden">مخفي فقط</option>
          <option value="low_stock">مخزون منخفض (5 أو أقل)</option>
        </select>
      </div>

      {filteredProducts.length === 0 ? (
        <div
          style={{
            background: "#fffaf3",
            padding: "36px 20px",
            borderRadius: "16px",
            textAlign: "center",
            color: "#6c4654",
            fontSize: "0.9rem",
            border: "1px solid #e8cba6",
          }}
        >
          لا توجد منتجات مطابقة لمعايير البحث أو التصفية.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile
              ? "1fr"
              : "repeat(auto-fill, minmax(290px, 1fr))",
            gap: "14px",
          }}
        >
          {filteredProducts.map((product) => {
            const stockCount = Number(product.stock ?? 0);
            const isLowStock = stockCount <= 5;
            const isToggling = togglingId === product.id;

            return (
              <article
                key={product.id}
                style={{
                  background: "#fffaf3",
                  border: "1px solid #e8cba6",
                  borderRadius: "16px",
                  padding: "14px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "12px",
                  opacity: product.is_active ? 1 : 0.88,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                      marginBottom: "10px",
                    }}
                  >
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.ar_name}
                        style={{
                          width: "66px",
                          height: "66px",
                          borderRadius: "12px",
                          objectFit: "cover",
                          border: "1px solid #e8cba6",
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "66px",
                          height: "66px",
                          borderRadius: "12px",
                          background: "#f9eedf",
                          border: "1px solid #e8cba6",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "0.74rem",
                          color: "#6c4654",
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        بلا صورة
                      </div>
                    )}

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "6px",
                        }}
                      >
                        <h2
                          style={{
                            margin: 0,
                            fontSize: "0.98rem",
                            fontWeight: 800,
                            color: "#2f101e",
                            lineHeight: 1.35,
                          }}
                        >
                          {product.ar_name}
                        </h2>

                        <span
                          style={{
                            padding: "4px 10px",
                            borderRadius: "999px",
                            fontSize: "0.72rem",
                            fontWeight: 700,
                            background: product.is_active ? "#d4f5d4" : "#ffd4d4",
                            color: product.is_active ? "#246e24" : "#991b1b",
                            flexShrink: 0,
                          }}
                        >
                          {product.is_active ? "معروض" : "مخفي"}
                        </span>
                      </div>

                      <div style={{ fontSize: "0.78rem", color: "#6c4654", marginTop: "3px" }}>
                        {getCategoryLabel(product.category_id)}
                        {product.size ? ` • ${product.size}` : ""}
                      </div>

                      {(product.best_seller || product.badge) && (
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                          {product.best_seller && (
                            <span
                              style={{
                                background: "#f9eedf",
                                border: "1px solid #e2c59e",
                                color: "#4a1c2e",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                fontSize: "0.7rem",
                                fontWeight: 700,
                              }}
                            >
                              الأكثر مبيعاً
                            </span>
                          )}
                          {product.badge && (
                            <span
                              style={{
                                background: "#fff0e3",
                                border: "1px solid #e8cba6",
                                color: "#8a5a36",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                fontSize: "0.7rem",
                                fontWeight: 700,
                              }}
                            >
                              {product.badge}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "#f9eedf",
                      padding: "9px 12px",
                      borderRadius: "10px",
                      fontSize: "0.84rem",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <span style={{ fontWeight: 800, color: "#4a1c2e", fontSize: "0.92rem" }}>
                      {Number(product.price || 0).toLocaleString("fr-DZ")} دج
                    </span>
                    <span
                      style={{
                        fontWeight: 700,
                        color: isLowStock ? "#b91c1c" : "#2f101e",
                      }}
                    >
                      المخزون: {stockCount.toLocaleString("fr-DZ")}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={() => void toggleActive(product)}
                    style={{
                      flex: 1,
                      background: product.is_active ? "#f9eedf" : "#d4f5d4",
                      color: product.is_active ? "#2f101e" : "#1f661f",
                      border: product.is_active ? "1px solid #d8b48a" : "1px solid #9ad99a",
                      padding: "8px 10px",
                      borderRadius: "9px",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      cursor: isToggling ? "wait" : "pointer",
                      opacity: isToggling ? 0.65 : 1,
                    }}
                  >
                    {isToggling
                      ? "جاري التحديث..."
                      : product.is_active
                        ? "إخفاء"
                        : "إظهار"}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    style={{
                      flex: 1,
                      background: "#4a1c2e",
                      color: "#fffaf3",
                      padding: "8px 10px",
                      borderRadius: "9px",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    تعديل
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingProduct(product)}
                    style={{
                      background: "#ffe5e5",
                      color: "#991b1b",
                      border: "1px solid #f5b5b5",
                      padding: "8px 12px",
                      borderRadius: "9px",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    حذف
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showModal && (
        <div
          onClick={closeProductModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            zIndex: 100,
            display: "flex",
            alignItems: isMobile ? "flex-end" : "center",
            justifyContent: "center",
            padding: isMobile ? "0" : "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fffaf3",
              borderRadius: isMobile ? "20px 20px 0 0" : "16px",
              padding: "22px",
              maxWidth: "600px",
              width: "100%",
              maxHeight: "90vh",
              overflow: "auto",
              color: "#2f101e",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <h2 style={{ fontSize: "1.08rem", fontWeight: 800, margin: 0 }}>
                {editingId ? "تعديل منتج" : "إضافة منتج جديد"}
              </h2>
              <button
                type="button"
                onClick={closeProductModal}
                aria-label="إغلاق"
                style={{
                  fontSize: "1.15rem",
                  background: "#f3e5d0",
                  borderRadius: "8px",
                  width: "30px",
                  height: "30px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div
                style={{
                  background: "#ffe5e5",
                  color: "#991b1b",
                  border: "1px solid #f5b5b5",
                  padding: "9px 12px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  marginBottom: "12px",
                }}
              >
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>الاسم بالعربية *</label>
                <input
                  type="text"
                  required
                  value={form.ar_name}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, ar_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>الاسم بالإنجليزية *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>القسم</label>
                <select
                  value={form.category_id}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>السعر (دج) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.price}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                />
              </div>

              <div className="form-group">
                <label>الحجم</label>
                <input
                  type="text"
                  value={form.size}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, size: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>الشارة (مثل: الأكثر مبيعاً)</label>
                <input
                  type="text"
                  value={form.badge}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>صورة المنتج</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleImageUpload(e)}
                  disabled={uploading || saving}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "8px",
                    background: "#fff",
                  }}
                />
                {uploading && (
                  <p style={{ fontSize: "0.8rem", color: "#9c623d", marginTop: "4px", fontWeight: 700 }}>
                    جاري رفع الصورة...
                  </p>
                )}
                {activeImageSrc && (
                  <div style={{ marginTop: "10px" }}>
                    <img
                      src={activeImageSrc}
                      alt="معاينة المنتج"
                      style={{
                        width: "100px",
                        height: "100px",
                        objectFit: "cover",
                        borderRadius: "8px",
                        border: "1px solid #d8b48a",
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>الوصف</label>
                <textarea
                  rows={3}
                  value={form.description}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>المخزون</label>
                <input
                  type="number"
                  min={0}
                  value={form.stock}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                />
              </div>

              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <input
                    type="checkbox"
                    checked={form.best_seller}
                    disabled={saving}
                    onChange={(e) => setForm({ ...form, best_seller: e.target.checked })}
                  />
                  الأكثر مبيعاً
                </label>
              </div>

              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    disabled={saving}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  معروض في المتجر
                </label>
              </div>

              <button
                type="submit"
                disabled={saving || uploading}
                className="rose-pill-btn"
                style={{
                  width: "100%",
                  padding: "12px",
                  fontSize: "0.95rem",
                  marginTop: "8px",
                  opacity: saving || uploading ? 0.65 : 1,
                  cursor: saving || uploading ? "wait" : "pointer",
                }}
              >
                {saving ? "جاري الحفظ..." : editingId ? "حفظ التعديلات" : "إضافة المنتج"}
              </button>
            </form>
          </div>
        </div>
      )}

      {deletingProduct && (
        <div
          onClick={closeDeleteModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.58)",
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fffaf3",
              borderRadius: "16px",
              padding: "22px",
              maxWidth: "400px",
              width: "100%",
              color: "#2f101e",
              boxShadow: "0 12px 30px rgba(0,0,0,0.22)",
            }}
          >
            <h3 style={{ fontSize: "1.02rem", fontWeight: 800, margin: "0 0 8px" }}>
              تأكيد حذف المنتج
            </h3>
            <p style={{ fontSize: "0.86rem", lineHeight: 1.6, color: "#573643", margin: "0 0 18px" }}>
              هل أنت متأكد من حذف المنتج <strong>{deletingProduct.ar_name}</strong> نهائياً؟
            </p>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={closeDeleteModal}
                style={{
                  background: "#f3e5d0",
                  color: "#2f101e",
                  padding: "8px 14px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => void handleConfirmDelete()}
                style={{
                  background: "#b91c1c",
                  color: "#fff",
                  padding: "8px 14px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: deletingBusy ? "wait" : "pointer",
                  opacity: deletingBusy ? 0.65 : 1,
                }}
              >
                {deletingBusy ? "جاري الحذف..." : "حذف نهائي"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: "18px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 130,
            background: toast.type === "error" ? "#991b1b" : "#1f5e24",
            color: "#fff",
            padding: "9px 16px",
            borderRadius: "999px",
            fontSize: "0.82rem",
            fontWeight: 700,
            boxShadow: "0 6px 20px rgba(0,0,0,0.22)",
            maxWidth: "90vw",
            textAlign: "center",
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
