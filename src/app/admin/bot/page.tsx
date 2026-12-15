"use client";

import { useEffect, useState, useCallback } from "react";

interface Knowledge {
  id: number;
  title: string;
  content: string;
  keywords: string[];
  category: string;
  is_active: boolean;
}

const emptyForm = {
  title: "",
  content: "",
  keywords: "",
  category: "info",
  is_active: true,
};

const CATEGORY_LABELS: Record<string, string> = {
  policy: "سياسة",
  faq: "سؤال شائع",
  info: "معلومة",
};

export default function AdminBotPage() {
  const [knowledge, setKnowledge] = useState<Knowledge[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadKnowledge = useCallback(async () => {
    const res = await fetch("/api/admin/bot");
    const data = await res.json();
    setKnowledge(data.knowledge || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadKnowledge();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadKnowledge]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (item: Knowledge) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      content: item.content,
      keywords: item.keywords.join(", "),
      category: item.category,
      is_active: item.is_active,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingId ? "PATCH" : "POST";
    const url = editingId ? `/api/admin/bot/${editingId}` : "/api/admin/bot";

    const payload = {
      title: form.title,
      content: form.content,
      keywords: form.keywords.split(",").map((k) => k.trim()).filter(Boolean),
      category: form.category,
      is_active: form.is_active,
    };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setShowModal(false);
      void loadKnowledge();
    } else {
      const data = await res.json();
      console.log(data.error || "حدث خطأ");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذه المعلومة؟")) return;
    await fetch(`/api/admin/bot/${id}`, { method: "DELETE" });
    void loadKnowledge();
  };

  const toggleActive = async (item: Knowledge) => {
    await fetch(`/api/admin/bot/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !item.is_active }),
    });
    void loadKnowledge();
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      {/* رأس الصفحة */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>إدارة معرفة البوت</h1>
          <p style={{ fontSize: "0.85rem", color: "#6c4654" }}>هنا يمكنك إضافة الأسئلة الشائعة والسياسات التي سيجيب عنها البوت.</p>
        </div>
        <button onClick={openAddModal} style={{ background: "linear-gradient(135deg, #4a1c2e, #2f101e)", color: "#fff", padding: "10px 20px", borderRadius: "10px", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 10px rgba(0,0,0,0.15)" }}>
          + إضافة معلومة جديدة
        </button>
      </div>

      {/* جدول المعلومات */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem", color: "#2f101e" }}>
            <thead>
              <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                <th style={{ padding: "14px", textAlign: "right" }}>العنوان</th>
                <th style={{ padding: "14px", textAlign: "right" }}>الفئة</th>
                <th style={{ padding: "14px", textAlign: "right" }}>الكلمات المفتاحية</th>
                <th style={{ padding: "14px", textAlign: "right" }}>الحالة</th>
                <th style={{ padding: "14px", textAlign: "right" }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {knowledge.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                  <td style={{ padding: "14px", fontWeight: 700 }}>{item.title}</td>
                  <td style={{ padding: "14px" }}>
                    <span style={{ background: "#f9eedf", color: "#b67b56", padding: "4px 10px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 700 }}>
                      {CATEGORY_LABELS[item.category] || item.category}
                    </span>
                  </td>
                  <td style={{ padding: "14px", fontSize: "0.8rem", color: "#6c4654", maxWidth: "200px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {item.keywords.join(", ")}
                  </td>
                  <td style={{ padding: "14px" }}>
                    <button
                      onClick={() => toggleActive(item)}
                      style={{
                        padding: "6px 14px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700,
                        background: item.is_active ? "#d4f5d4" : "#ffd4d4",
                        color: item.is_active ? "#2a7a2a" : "#a33",
                        cursor: "pointer", border: "none",
                      }}
                    >
                      {item.is_active ? "نشط" : "مخفي"}
                    </button>
                  </td>
                  <td style={{ padding: "14px", display: "flex", gap: "8px" }}>
                    <button onClick={() => openEditModal(item)} style={{ background: "#d49873", color: "#fff", padding: "6px 14px", borderRadius: "8px", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer", border: "none" }}>تعديل</button>
                    <button onClick={() => handleDelete(item.id)} style={{ background: "#a33", color: "#fff", padding: "6px 14px", borderRadius: "8px", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer", border: "none" }}>حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* نافذة الإضافة والتعديل */}
      {showModal && (
        <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fffaf3", borderRadius: "20px", padding: "28px", maxWidth: "550px", width: "100%", maxHeight: "90vh", overflow: "auto", color: "#2f101e", boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #e8cba6", paddingBottom: "12px" }}>
              <h2 style={{ fontSize: "1.2rem", fontWeight: 800 }}>{editingId ? "تعديل معلومة" : "إضافة معلومة جديدة"}</h2>
              <button onClick={() => setShowModal(false)} style={{ fontSize: "1.5rem", background: "transparent", cursor: "pointer", color: "#6c4654" }}>✕</button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="form-group">
                <label style={{ fontWeight: 700, fontSize: "0.9rem" }}>العنوان *</label>
                <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="مثال: سياسة الاسترجاع" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginTop: "4px" }} />
              </div>

              <div className="form-group">
                <label style={{ fontWeight: 700, fontSize: "0.9rem" }}>المحتوى (إجابة البوت) *</label>
                <textarea rows={4} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="اكتب الإجابة التي سيعرضها البوت..." style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginTop: "4px", resize: "vertical" }} />
              </div>

              <div className="form-group">
                <label style={{ fontWeight: 700, fontSize: "0.9rem" }}>الكلمات المفتاحية (مفصولة بفواصل)</label>
                <input type="text" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} placeholder="مثال: استرجاع, استبدال, إرجاع" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginTop: "4px" }} />
                <p style={{ fontSize: "0.75rem", color: "#6c4654", marginTop: "4px" }}>عندما يكتب العميل أي من هذه الكلمات، سيرد البوت بهذه المعلومة.</p>
              </div>

              <div style={{ display: "flex", gap: "16px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label style={{ fontWeight: 700, fontSize: "0.9rem" }}>الفئة</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", marginTop: "4px" }}>
                    <option value="info">معلومة</option>
                    <option value="policy">سياسة</option>
                    <option value="faq">سؤال شائع</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: 1, display: "flex", alignItems: "flex-end", paddingBottom: "12px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700, fontSize: "0.9rem" }}>
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} style={{ width: "18px", height: "18px" }} />
                    نشط (يستخدمه البوت)
                  </label>
                </div>
              </div>

              <button type="submit" style={{ width: "100%", padding: "14px", fontSize: "1rem", fontWeight: 800, color: "#fff", background: "linear-gradient(135deg, #4a1c2e, #2f101e)", borderRadius: "10px", border: "none", cursor: "pointer", marginTop: "10px" }}>
                {editingId ? "حفظ التعديلات" : "إضافة المعلومة"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}