"use client";

import { useEffect, useState, useCallback } from "react";
import { uploadProductImage } from "@/app/actions/upload";

interface Category {
  id: number;
  name: string;
  label: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

const emptyForm = {
  name: "",
  label: "",
  image_url: "",
  sort_order: 0,
  is_active: true,
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    const res = await fetch("/api/admin/categories");
    const data = await res.json();
    setCategories(data.categories || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategories();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCategories]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setPreviewUrl(null);
    setShowModal(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      label: cat.label,
      image_url: cat.image_url || "",
      sort_order: cat.sort_order,
      is_active: cat.is_active,
    });
    setPreviewUrl(cat.image_url);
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
    const url = editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      setShowModal(false);
      void loadCategories();
    } else {
      const data = await res.json();
      console.log(data.error || "حدث خطأ");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا التصنيف؟ سيتم إلغاء ربط المنتجات به.")) return;
    await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    void loadCategories();
  };

  const toggleActive = async (cat: Category) => {
    await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !cat.is_active }),
    });
    void loadCategories();
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e" }}>التصنيفات ({categories.length})</h1>
        <button onClick={openAddModal} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", fontSize: "0.9rem" }}>
          + إضافة تصنيف
        </button>
      </div>

      <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
            <thead>
              <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                <th style={{ padding: "12px", textAlign: "right" }}>الصورة</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الاسم بالعربية</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الاسم بالإنجليزية</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الترتيب</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الحالة</th>
                <th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                  <td style={{ padding: "12px" }}>
                    {cat.image_url ? (
                      <img src={cat.image_url} alt={cat.label} style={{ width: "40px", height: "40px", objectFit: "cover", borderRadius: "8px" }} />
                    ) : (
                      <div style={{ width: "40px", height: "40px", background: "#f9eedf", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}>🧴</div>
                    )}
                  </td>
                  <td style={{ padding: "12px", fontWeight: 700 }}>{cat.label}</td>
                  <td style={{ padding: "12px" }}>{cat.name}</td>
                  <td style={{ padding: "12px" }}>{cat.sort_order}</td>
                  <td style={{ padding: "12px" }}>
                    <button
                      onClick={() => toggleActive(cat)}
                      style={{
                        padding: "4px 12px",
                        borderRadius: "999px",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        background: cat.is_active ? "#d4f5d4" : "#ffd4d4",
                        color: cat.is_active ? "#2a7a2a" : "#a33",
                        cursor: "pointer",
                        border: "none",
                      }}
                    >
                      {cat.is_active ? "معروض" : "مخفي"}
                    </button>
                  </td>
                  <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                    <button onClick={() => openEditModal(cat)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>تعديل</button>
                    <button onClick={() => handleDelete(cat.id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", maxWidth: "500px", width: "100%", color: "#2f101e" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>{editingId ? "تعديل تصنيف" : "إضافة تصنيف جديد"}</h2>
              <button onClick={() => setShowModal(false)} style={{ fontSize: "1.3rem", background: "transparent", cursor: "pointer" }}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>الاسم بالعربية *</label>
                <input type="text" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="مثال: العناية بالأظافر" />
              </div>
              <div className="form-group">
                <label>الاسم بالإنجليزية (للكود) *</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: nailcare" />
              </div>

              {/* رفع الصورة */}
              <div className="form-group">
                <label>صورة التصنيف</label>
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
                    <img src={previewUrl} alt="Preview" style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "8px", border: "1px solid #ddd" }} />
                  </div>
                )}
                {!previewUrl && form.image_url && (
                  <div style={{ marginTop: "12px" }}>
                    <img src={form.image_url} alt="Preview" style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "8px", border: "1px solid #ddd" }} />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>ترتيب الظهور</label>
                <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  معروض في المتجر
                </label>
              </div>

              <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem", marginTop: "8px" }}>
                {editingId ? "حفظ التعديلات" : "إضافة التصنيف"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}