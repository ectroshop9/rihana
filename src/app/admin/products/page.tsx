"use client";

import { useEffect, useState } from "react";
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

const emptyForm = {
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
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fetchData = async () => {
    const [prodRes, catRes] = await Promise.all([
      fetch("/api/admin/products"),
      fetch("/api/admin/categories"),
    ]);
    const prodData = await prodRes.json();
    const catData = await catRes.json();
    setProducts(prodData.products || []);
    setCategories(catData.categories || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setPreviewUrl(null);
    setShowModal(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      ar_name: product.ar_name,
      category_id: product.category_id || 1,
      price: product.price,
      badge: product.badge || "",
      best_seller: product.best_seller,
      size: product.size || "",
      image_url: product.image_url || "",
      description: product.description || "",
      stock: product.stock,
      is_active: product.is_active,
    });
    setPreviewUrl(product.image_url);
    setShowModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    const result = await uploadProductImage(formData);

    if (result.error) {
      console.log(result.error);
      setUploading(false);
      return;
    }

    setForm((prev) => ({ ...prev, image_url: result.url! }));
    setPreviewUrl(result.url!);
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingId ? "PATCH" : "POST";
    const url = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      setShowModal(false);
      fetchData();
    } else {
      const data = await res.json();
      console.log(data.error || "حدث خطأ");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
    await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    fetchData();
  };

  const toggleActive = async (product: Product) => {
    await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !product.is_active }),
    });
    fetchData();
  };

  const getCategoryLabel = (id: number | null) => {
    if (!id) return "-";
    return categories.find((c) => c.id === id)?.label || "-";
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e" }}>المنتجات ({products.length})</h1>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button onClick={openAddModal} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", fontSize: "0.9rem" }}>
            + إضافة منتج
          </button>
          <a
            href="/admin/sync"
            style={{
              background: "#ae7159",
              color: "#fff",
              padding: "10px 20px",
              borderRadius: "8px",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "0.9rem",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            📥 استيراد منتج
          </a>
        </div>
      </div>

      <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
            <thead>
              <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                <th style={{ padding: "12px", textAlign: "right" }}>الاسم</th>
                <th style={{ padding: "12px", textAlign: "right" }}>القسم</th>
                <th style={{ padding: "12px", textAlign: "right" }}>السعر</th>
                <th style={{ padding: "12px", textAlign: "right" }}>المخزون</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الحالة</th>
                <th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                  <td style={{ padding: "12px", fontWeight: 700 }}>{product.ar_name}</td>
                  <td style={{ padding: "12px" }}>{getCategoryLabel(product.category_id)}</td>
                  <td style={{ padding: "12px", fontWeight: 700 }}>{product.price.toLocaleString("fr-DZ")} دج</td>
                  <td style={{ padding: "12px" }}>{product.stock}</td>
                  <td style={{ padding: "12px" }}>
                    <button
                      onClick={() => toggleActive(product)}
                      style={{
                        padding: "4px 12px",
                        borderRadius: "999px",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        background: product.is_active ? "#d4f5d4" : "#ffd4d4",
                        color: product.is_active ? "#2a7a2a" : "#a33",
                        cursor: "pointer",
                        border: "none",
                      }}
                    >
                      {product.is_active ? "معروض" : "مخفي"}
                    </button>
                  </td>
                  <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                    <button onClick={() => openEditModal(product)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>تعديل</button>
                    <button onClick={() => handleDelete(product.id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", maxWidth: "600px", width: "100%", maxHeight: "90vh", overflow: "auto", color: "#2f101e" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>{editingId ? "تعديل منتج" : "إضافة منتج جديد"}</h2>
              <button onClick={() => setShowModal(false)} style={{ fontSize: "1.3rem", background: "transparent", cursor: "pointer" }}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>الاسم بالعربية *</label>
                <input type="text" required value={form.ar_name} onChange={(e) => setForm({ ...form, ar_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>الاسم بالإنجليزية *</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>القسم</label>
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>السعر (دج) *</label>
                <input type="number" required value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>الحجم</label>
                <input type="text" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} />
              </div>
              <div className="form-group">
                <label>الشارة (مثل: الأكثر مبيعاً)</label>
                <input type="text" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} />
              </div>

              {/* رفع الصورة */}
              <div className="form-group">
                <label>صورة المنتج</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  style={{ display: "block", width: "100%", padding: "8px", border: "1px solid #ddd", borderRadius: "8px" }}
                />
                {uploading && <p style={{ fontSize: "0.8rem", color: "#d49873", marginTop: "4px" }}>جاري رفع الصورة...</p>}
                {previewUrl && (
                  <div style={{ marginTop: "12px" }}>
                    <img src={previewUrl} alt="Preview" style={{ width: "100px", height: "100px", objectFit: "cover", borderRadius: "8px", border: "1px solid #ddd" }} />
                  </div>
                )}
                {!previewUrl && form.image_url && (
                  <div style={{ marginTop: "12px" }}>
                    <img src={form.image_url} alt="Preview" style={{ width: "100px", height: "100px", objectFit: "cover", borderRadius: "8px", border: "1px solid #ddd" }} />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>الوصف</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>المخزون</label>
                <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <input type="checkbox" checked={form.best_seller} onChange={(e) => setForm({ ...form, best_seller: e.target.checked })} />
                  الأكثر مبيعاً
                </label>
              </div>
              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  معروض في المتجر
                </label>
              </div>

              <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem", marginTop: "8px" }}>
                {editingId ? "حفظ التعديلات" : "إضافة المنتج"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
