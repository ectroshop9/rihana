"use client";

import { useEffect, useState } from "react";

interface Wilaya { id: number; name: string; is_active: boolean; }
interface Commune { commune_id: number; commune_name_arabic: string; wilaya_id: number; wilayas?: { name: string } }
interface Company { id: number; name: string; is_active: boolean; }
interface ShippingMethod {
  id: number;
  wilaya_id: number;
  company: string;
  delivery_type: "home" | "office";
  fee: number;
  estimated_days: string;
  is_active: boolean;
  wilayas?: { name: string };
}

export default function AdminShippingPage() {
  const [tab, setTab] = useState<"wilayas" | "communes" | "methods" | "companies">("wilayas");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<"wilaya" | "commune" | "company" | "method">("wilaya");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<any>({});

  const fetchAll = async () => {
    setLoading(true);
    const [wRes, cRes, compRes, mRes] = await Promise.all([
      fetch("/api/admin/shipping/wilayas"),
      fetch("/api/admin/shipping/communes"), // نحتاج إنشاء هذا المسار
      fetch("/api/admin/shipping/companies"),
      fetch("/api/admin/shipping/methods"),
    ]);
    
    // معالجة الأخطاء إذا لم تكن المسارات موجودة
    const wData = wRes.ok ? await wRes.json() : { wilayas: [] };
    const cData = cRes.ok ? await cRes.json() : { communes: [] };
    const compData = compRes.ok ? await compRes.json() : { companies: [] };
    const mData = mRes.ok ? await mRes.json() : { methods: [] };

    setWilayas(wData.wilayas || []);
    setCommunes(cData.communes || []);
    setCompanies(compData.companies || []);
    setMethods(mData.methods || []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "communes" | "wilayas") => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`/api/admin/upload-${type}`, { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) {
        alert(`تم استيراد ${data.count} عنصر بنجاح!`);
        fetchAll();
      } else {
        alert(data.error || "حدث خطأ أثناء الاستيراد");
      }
    } catch (err) {
      alert("حدث خطأ في الاتصال");
    } finally {
      setUploading(false);
    }
  };

  const openAdd = (type: "wilaya" | "commune" | "company" | "method") => {
    setModalType(type);
    setEditingId(null);
    if (type === "wilaya") setForm({ name: "", is_active: true });
    if (type === "commune") setForm({ commune_name_arabic: "", wilaya_id: wilayas[0]?.id || 1 });
    if (type === "company") setForm({ name: "", is_active: true });
    if (type === "method") setForm({ wilaya_id: wilayas[0]?.id || 1, company: companies[0]?.name || "", delivery_type: "home", fee: 0, estimated_days: "", is_active: true });
    setShowModal(true);
  };

  const openEdit = (type: "wilaya" | "commune" | "company" | "method", item: any) => {
    setModalType(type);
    setEditingId(item.id || item.commune_id);
    setForm({ ...item });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = modalType === "wilaya" ? "/api/admin/shipping/wilayas" : modalType === "commune" ? "/api/admin/shipping/communes" : modalType === "company" ? "/api/admin/shipping/companies" : "/api/admin/shipping/methods";
    const url = editingId ? `${base}/${editingId}` : base;
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) { setShowModal(false); fetchAll(); } else { const data = await res.json(); alert(data.error || "حدث خطأ"); }
  };

  const handleDelete = async (type: "wilaya" | "commune" | "company" | "method", id: number) => {
    if (!confirm("هل أنت متأكد من الحذف؟")) return;
    const base = type === "wilaya" ? "/api/admin/shipping/wilayas" : type === "commune" ? "/api/admin/shipping/communes" : type === "company" ? "/api/admin/shipping/companies" : "/api/admin/shipping/methods";
    await fetch(`${base}/${id}`, { method: "DELETE" });
    fetchAll();
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        <button onClick={() => setTab("wilayas")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "wilayas" ? "#4a1c2e" : "#fffaf3", color: tab === "wilayas" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>الولايات ({wilayas.length})</button>
        <button onClick={() => setTab("communes")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "communes" ? "#4a1c2e" : "#fffaf3", color: tab === "communes" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>البلديات ({communes.length})</button>
        <button onClick={() => setTab("methods")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "methods" ? "#4a1c2e" : "#fffaf3", color: tab === "methods" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>طرق التوصيل ({methods.length})</button>
        <button onClick={() => setTab("companies")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "companies" ? "#4a1c2e" : "#fffaf3", color: tab === "companies" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>الشركات ({companies.length})</button>
      </div>

      {/* 1. Wilayas Tab */}
      {tab === "wilayas" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={() => openAdd("wilaya")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>+ إضافة ولاية</button>
              
              {/* زر استيراد الولايات */}
              <input type="file" accept=".csv" onChange={(e) => handleCsvUpload(e, "wilayas")} disabled={uploading} style={{ display: "none" }} id="csv-wilayas" />
              <label htmlFor="csv-wilayas" style={{ background: "#d49873", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center" }}>
                {uploading ? "جاري الاستيراد..." : "استيراد من CSV"}
              </label>
            </div>
          </div>
          <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead><tr style={{ background: "#4a1c2e", color: "#fffaf3" }}><th style={{ padding: "12px", textAlign: "right" }}>الاسم</th><th style={{ padding: "12px", textAlign: "right" }}>الحالة</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
              <tbody>
                {wilayas.map((w) => (
                  <tr key={w.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{w.name}</td>
                    <td style={{ padding: "12px" }}>{w.is_active ? "✅ نشط" : "❌ مخفي"}</td>
                    <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                      <button onClick={() => openEdit("wilaya", w)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>تعديل</button>
                      <button onClick={() => handleDelete("wilaya", w.id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Communes Tab */}
      {tab === "communes" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={() => openAdd("commune")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>+ إضافة بلدية</button>
              
              {/* زر استيراد البلديات */}
              <input type="file" accept=".csv" onChange={(e) => handleCsvUpload(e, "communes")} disabled={uploading} style={{ display: "none" }} id="csv-communes" />
              <label htmlFor="csv-communes" style={{ background: "#d49873", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center" }}>
                {uploading ? "جاري الاستيراد..." : "استيراد من CSV"}
              </label>
            </div>
          </div>
          <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", maxHeight: "500px", overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead><tr style={{ background: "#4a1c2e", color: "#fffaf3" }}><th style={{ padding: "12px", textAlign: "right" }}>البلدية</th><th style={{ padding: "12px", textAlign: "right" }}>الولاية</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
              <tbody>
                {communes.slice(0, 50).map((c) => ( // عرض أول 50 فقط لتجنب البطء
                  <tr key={c.commune_id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{c.commune_name_arabic}</td>
                    <td style={{ padding: "12px" }}>{c.wilayas?.name || c.wilaya_id}</td>
                    <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                      <button onClick={() => openEdit("commune", c)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>تعديل</button>
                      <button onClick={() => handleDelete("commune", c.commune_id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {communes.length > 50 && <div style={{ textAlign: "center", padding: "10px", color: "#6c4654", fontSize: "0.8rem" }}>يتم عرض أول 50 بلدية فقط للسرعة. استخدم البحث للوصول للباقي.</div>}
          </div>
        </div>
      )}

      {/* 3. Methods Tab */}
      {tab === "methods" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
            <button onClick={() => openAdd("method")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>+ إضافة طريقة توصيل</button>
          </div>
          <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead><tr style={{ background: "#4a1c2e", color: "#fffaf3" }}><th style={{ padding: "12px", textAlign: "right" }}>الولاية</th><th style={{ padding: "12px", textAlign: "right" }}>الشركة</th><th style={{ padding: "12px", textAlign: "right" }}>النوع</th><th style={{ padding: "12px", textAlign: "right" }}>السعر</th><th style={{ padding: "12px", textAlign: "right" }}>المدة</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
              <tbody>
                {methods.map((m) => (
                  <tr key={m.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px" }}>{m.wilayas?.name || m.wilaya_id}</td>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{m.company}</td>
                    <td style={{ padding: "12px" }}>{m.delivery_type === "home" ? "🏠 للمنزل" : "🏢 للمكتب"}</td>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{m.fee} دج</td>
                    <td style={{ padding: "12px" }}>{m.estimated_days}</td>
                    <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                      <button onClick={() => openEdit("method", m)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>تعديل</button>
                      <button onClick={() => handleDelete("method", m.id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Companies Tab */}
      {tab === "companies" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
            <button onClick={() => openAdd("company")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>+ إضافة شركة</button>
          </div>
          <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead><tr style={{ background: "#4a1c2e", color: "#fffaf3" }}><th style={{ padding: "12px", textAlign: "right" }}>اسم الشركة</th><th style={{ padding: "12px", textAlign: "right" }}>الحالة</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{c.name}</td>
                    <td style={{ padding: "12px" }}>{c.is_active ? "✅ نشط" : "❌ مخفي"}</td>
                    <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                      <button onClick={() => openEdit("company", c)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>تعديل</button>
                      <button onClick={() => handleDelete("company", c.id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", maxWidth: "500px", width: "100%", color: "#2f101e" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>{editingId ? "تعديل" : "إضافة"} {modalType === "wilaya" ? "ولاية" : modalType === "commune" ? "بلدية" : modalType === "company" ? "شركة" : "طريقة توصيل"}</h2>
              <button onClick={() => setShowModal(false)} style={{ fontSize: "1.3rem", background: "transparent", cursor: "pointer" }}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              {modalType === "wilaya" && (
                <>
                  <div className="form-group"><label>اسم الولاية *</label><input type="text" required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                  <div className="form-group"><label style={{ display: "flex", gap: "8px" }}><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> نشط</label></div>
                </>
              )}

              {modalType === "commune" && (
                <>
                  <div className="form-group"><label>اسم البلدية *</label><input type="text" required value={form.commune_name_arabic || ""} onChange={(e) => setForm({ ...form, commune_name_arabic: e.target.value })} /></div>
                  <div className="form-group">
                    <label>الولاية *</label>
                    <select value={form.wilaya_id} onChange={(e) => setForm({ ...form, wilaya_id: Number(e.target.value) })}>
                      {wilayas.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                </>
              )}

              {modalType === "company" && (
                <>
                  <div className="form-group"><label>اسم الشركة *</label><input type="text" required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                  <div className="form-group"><label style={{ display: "flex", gap: "8px" }}><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> نشط</label></div>
                </>
              )}

              {modalType === "method" && (
                <>
                  <div className="form-group"><label>الولاية *</label><select value={form.wilaya_id} onChange={(e) => setForm({ ...form, wilaya_id: Number(e.target.value) })}>{wilayas.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
                  <div className="form-group"><label>الشركة *</label><select value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}>{companies.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
                  <div className="form-group"><label>نوع التوصيل *</label><select value={form.delivery_type} onChange={(e) => setForm({ ...form, delivery_type: e.target.value })}><option value="home">للمنزل</option><option value="office">للمكتب</option></select></div>
                  <div className="form-group"><label>السعر (دج) *</label><input type="number" required value={form.fee} onChange={(e) => setForm({ ...form, fee: Number(e.target.value) })} /></div>
                  <div className="form-group"><label>المدة المتوقعة</label><input type="text" value={form.estimated_days || ""} onChange={(e) => setForm({ ...form, estimated_days: e.target.value })} /></div>
                  <div className="form-group"><label style={{ display: "flex", gap: "8px" }}><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> نشط</label></div>
                </>
              )}

              <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", marginTop: "8px" }}>{editingId ? "حفظ التعديلات" : "إضافة"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
