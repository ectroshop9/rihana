"use client";

import { useEffect, useState } from "react";

interface Wilaya { id: number; name: string; is_active: boolean; }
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
  const [tab, setTab] = useState<"wilayas" | "methods" | "companies" | "communes" | "import_wilayas">("wilayas");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<"wilaya" | "company" | "method">("wilaya");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<any>({});

  const fetchAll = async () => {
    const [wRes, cRes, mRes] = await Promise.all([
      fetch("/api/admin/shipping/wilayas"),
      fetch("/api/admin/shipping/companies"),
      fetch("/api/admin/shipping/methods"),
    ]);
    const wData = await wRes.json();
    const cData = await cRes.json();
    const mData = await mRes.json();
    setWilayas(wData.wilayas || []);
    setCompanies(cData.companies || []);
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
      const res = await fetch(`/api/admin/upload-${type}`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        alert(`تم استيراد ${data.count} عنصر بنجاح!`);
      } else {
        alert(data.error || "حدث خطأ أثناء الاستيراد");
      }
    } catch (err) {
      alert("حدث خطأ في الاتصال");
    } finally {
      setUploading(false);
    }
  };

  const openAdd = (type: "wilaya" | "company" | "method") => {
    setModalType(type);
    setEditingId(null);
    if (type === "wilaya") setForm({ name: "", is_active: true });
    if (type === "company") setForm({ name: "", is_active: true });
    if (type === "method") setForm({ wilaya_id: wilayas[0]?.id || 1, company: companies[0]?.name || "", delivery_type: "home", fee: 0, estimated_days: "", is_active: true });
    setShowModal(true);
  };

  const openEdit = (type: "wilaya" | "company" | "method", item: any) => {
    setModalType(type);
    setEditingId(item.id);
    setForm({ ...item });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = modalType === "wilaya" ? "/api/admin/shipping/wilayas" : modalType === "company" ? "/api/admin/shipping/companies" : "/api/admin/shipping/methods";
    const url = editingId ? `${base}/${editingId}` : base;
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      setShowModal(false);
      fetchAll();
    } else {
      const data = await res.json();
      alert(data.error || "حدث خطأ");
    }
  };

  const handleDelete = async (type: "wilaya" | "company" | "method", id: number) => {
    if (!confirm("هل أنت متأكد من الحذف؟")) return;
    const base = type === "wilaya" ? "/api/admin/shipping/wilayas" : type === "company" ? "/api/admin/shipping/companies" : "/api/admin/shipping/methods";
    await fetch(`${base}/${id}`, { method: "DELETE" });
    fetchAll();
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        <button onClick={() => setTab("wilayas")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "wilayas" ? "#4a1c2e" : "#fffaf3", color: tab === "wilayas" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>الولايات</button>
        <button onClick={() => setTab("methods")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "methods" ? "#4a1c2e" : "#fffaf3", color: tab === "methods" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>طرق التوصيل</button>
        <button onClick={() => setTab("companies")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "companies" ? "#4a1c2e" : "#fffaf3", color: tab === "companies" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>الشركات</button>
        <button onClick={() => setTab("import_wilayas")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "import_wilayas" ? "#4a1c2e" : "#fffaf3", color: tab === "import_wilayas" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>استيراد الولايات (CSV)</button>
        <button onClick={() => setTab("communes")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "communes" ? "#4a1c2e" : "#fffaf3", color: tab === "communes" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>استيراد البلديات (CSV)</button>
      </div>

      {/* ... (بقية الكود كما هو، مع إضافة تبويب استيراد الولايات) ... */}
      
      {tab === "import_wilayas" && (
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "12px" }}>استيراد الولايات من ملف CSV</h2>
          <p style={{ fontSize: "0.9rem", color: "#6c4654", marginBottom: "20px" }}>يجب أن يحتوي الملف على الأعمدة: wilaya_id, wilaya_name_latin, wilaya_name_arabic</p>
          <input type="file" accept=".csv" onChange={(e) => handleCsvUpload(e, "wilayas")} disabled={uploading} style={{ display: "none" }} id="csv-wilayas" />
          <label htmlFor="csv-wilayas" style={{ background: "#4a1c2e", color: "#fff", padding: "12px 24px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", display: "inline-block" }}>
            {uploading ? "جاري الاستيراد..." : "اختر ملف الولايات (CSV)"}
          </label>
        </div>
      )}

      {tab === "communes" && (
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "12px" }}>استيراد البلديات من ملف CSV</h2>
          <input type="file" accept=".csv" onChange={(e) => handleCsvUpload(e, "communes")} disabled={uploading} style={{ display: "none" }} id="csv-communes" />
          <label htmlFor="csv-communes" style={{ background: "#4a1c2e", color: "#fff", padding: "12px 24px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", display: "inline-block" }}>
            {uploading ? "جاري الاستيراد..." : "اختر ملف البلديات (CSV)"}
          </label>
        </div>
      )}

      {/* ... (بقية الكود للولايات والشركات والطرق) ... */}
    </div>
  );
}
