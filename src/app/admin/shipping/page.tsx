"use client";

import { useEffect, useState } from "react";

interface Wilaya { wilaya_id: number; name: string; wilaya_name_latin: string; }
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
      fetch("/api/admin/shipping/communes"),
      fetch("/api/admin/shipping/companies"),
      fetch("/api/admin/shipping/methods"),
    ]);
    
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

  // ... (بقية دالة الرفع openAdd, openEdit, handleSubmit, handleDelete كما هي) ...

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

      {/* Wilayas Tab */}
      {tab === "wilayas" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
            <button onClick={() => openAdd("wilaya")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>+ إضافة ولاية</button>
          </div>
          <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead><tr style={{ background: "#4a1c2e", color: "#fffaf3" }}><th style={{ padding: "12px", textAlign: "right" }}>الاسم</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
              <tbody>
                {wilayas.map((w) => (
                  <tr key={w.wilaya_id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{w.name}</td>
                    <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                      <button onClick={() => openEdit("wilaya", w)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>تعديل</button>
                      <button onClick={() => handleDelete("wilaya", w.wilaya_id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Communes Tab */}
      {tab === "communes" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
            <button onClick={() => openAdd("commune")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>+ إضافة بلدية</button>
          </div>
          <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", maxHeight: "600px", overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead><tr style={{ background: "#4a1c2e", color: "#fffaf3" }}><th style={{ padding: "12px", textAlign: "right" }}>البلدية</th><th style={{ padding: "12px", textAlign: "right" }}>الولاية</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
              <tbody>
                {communes.slice(0, 100).map((c) => (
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
            {communes.length > 100 && <div style={{ textAlign: "center", padding: "10px", color: "#6c4654" }}>يتم عرض أول 100 بلدية فقط للسرعة.</div>}
          </div>
        </div>
      )}

      {/* ... (بقية الأقسام كما هي) ... */}
    </div>
  );
}
