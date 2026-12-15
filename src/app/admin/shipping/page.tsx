"use client";

import { useEffect, useState, useCallback } from "react";

interface Wilaya {
  wilaya_id: number;
  wilaya_name_arabic: string;
  wilaya_name_latin: string;
}

interface Commune {
  commune_id: number;
  commune_name_arabic: string;
  wilaya_id: number;
  wilayas?: { wilaya_name_arabic: string };
}

interface Company {
  id: number;
  name: string;
  is_active: boolean;
}

interface ShippingMethod {
  id: number;
  wilaya_id: number;
  company: string;
  delivery_type: "home" | "office";
  fee: number;
  estimated_days: string;
  is_active: boolean;
  wilayas?: { wilaya_name_arabic: string };
}

type ModalType = "wilaya" | "commune" | "company" | "method";

interface ShippingFormState {
  id?: number;
  wilaya_id?: number;
  commune_id?: number;
  wilaya_name_arabic?: string;
  wilaya_name_latin?: string;
  commune_name_arabic?: string;
  name?: string;
  company?: string;
  delivery_type?: "home" | "office";
  fee?: number;
  estimated_days?: string;
  is_active?: boolean;
}

type EditableShippingItem = Wilaya | Commune | Company | ShippingMethod;

export default function AdminShippingPage() {
  const [tab, setTab] = useState<"wilayas" | "communes" | "methods" | "companies">("wilayas");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<ModalType>("wilaya");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ShippingFormState>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const opts: RequestInit = { cache: "no-store" };
      const [wRes, cRes, compRes, mRes] = await Promise.all([
        fetch("/api/admin/shipping/wilayas", opts),
        fetch("/api/admin/shipping/communes", opts),
        fetch("/api/admin/shipping/companies", opts),
        fetch("/api/admin/shipping/methods", opts),
      ]);

      const wData = wRes.ok ? await wRes.json() : { wilayas: [] };
      const cData = cRes.ok ? await cRes.json() : { communes: [] };
      const compData = compRes.ok ? await compRes.json() : { companies: [] };
      const mData = mRes.ok ? await mRes.json() : { methods: [] };

      setWilayas(wData.wilayas || []);
      setCommunes(cData.communes || []);
      setCompanies(compData.companies || []);
      setMethods(mData.methods || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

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
        console.log(`تم استيراد ${data.count ?? ""} عنصر بنجاح!`);
        await loadAll();
      } else {
        console.log(data.error || "حدث خطأ");
      }
    } catch {
      console.log("خطأ في الاتصال");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const openAdd = (type: ModalType) => {
    setModalType(type);
    setEditingId(null);
    if (type === "wilaya") setForm({ wilaya_name_arabic: "" });
    if (type === "commune") setForm({ commune_name_arabic: "", wilaya_id: wilayas[0]?.wilaya_id || 1 });
    if (type === "company") setForm({ name: "", is_active: true });
    if (type === "method") setForm({ wilaya_id: wilayas[0]?.wilaya_id || 1, company: companies[0]?.name || "", delivery_type: "home", fee: 0, estimated_days: "" });
    setShowModal(true);
  };

  const openEdit = (type: ModalType, item: EditableShippingItem) => {
    setModalType(type);
    let itemId: number;
    if ("id" in item) {
      itemId = item.id;
    } else if ("commune_id" in item) {
      itemId = item.commune_id;
    } else {
      itemId = item.wilaya_id;
    }
    setEditingId(itemId);
    setForm({ ...item });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const base =
      modalType === "wilaya"
        ? "/api/admin/shipping/wilayas"
        : modalType === "commune"
        ? "/api/admin/shipping/communes"
        : modalType === "company"
        ? "/api/admin/shipping/companies"
        : "/api/admin/shipping/methods";
    const url = editingId ? `${base}/${editingId}` : base;
    const method = editingId ? "PATCH" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) {
      setShowModal(false);
      void loadAll();
    } else {
      console.log("حدث خطأ");
    }
  };

  const handleDelete = async (type: ModalType, id: number) => {
    if (!confirm("تأكيد الحذف؟")) return;
    const base =
      type === "wilaya"
        ? "/api/admin/shipping/wilayas"
        : type === "commune"
        ? "/api/admin/shipping/communes"
        : type === "company"
        ? "/api/admin/shipping/companies"
        : "/api/admin/shipping/methods";
    await fetch(`${base}/${id}`, { method: "DELETE" });
    void loadAll();
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div style={{ color: "#2f101e" }}>
      {/* Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        <button onClick={() => setTab("wilayas")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "wilayas" ? "#4a1c2e" : "#fffaf3", color: tab === "wilayas" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>الولايات ({wilayas.length})</button>
        <button onClick={() => setTab("communes")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "communes" ? "#4a1c2e" : "#fffaf3", color: tab === "communes" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>البلديات ({communes.length})</button>
        <button onClick={() => setTab("methods")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "methods" ? "#4a1c2e" : "#fffaf3", color: tab === "methods" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>طرق التوصيل ({methods.length})</button>
        <button onClick={() => setTab("companies")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "companies" ? "#4a1c2e" : "#fffaf3", color: tab === "companies" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>الشركات ({companies.length})</button>
      </div>

      {/* Wilayas */}
      {tab === "wilayas" && (
        <div>
          <div style={{ display: "flex", gap: "10px", marginBottom: "12px", justifyContent: "flex-end" }}>
            <button onClick={() => openAdd("wilaya")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px" }}>+ إضافة ولاية</button>
            <input type="file" accept=".csv" onChange={(e) => void handleCsvUpload(e, "wilayas")} disabled={uploading} style={{ display: "none" }} id="csv-wilayas" />
            <label htmlFor="csv-wilayas" style={{ background: "#d49873", color: "#fff", padding: "10px 20px", borderRadius: "8px", cursor: "pointer" }}>{uploading ? "جاري..." : "استيراد (CSV)"}</label>
          </div>
          <table style={{ width: "100%", background: "#fffaf3", borderRadius: "10px", borderCollapse: "collapse", color: "#2f101e" }}>
            <thead><tr style={{ background: "#4a1c2e", color: "#fff" }}><th style={{ padding: "12px", textAlign: "right" }}>الاسم</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
            <tbody>
              {wilayas.map((w) => (
                <tr key={w.wilaya_id} style={{ borderBottom: "1px solid #e8cba6" }}>
                  <td style={{ padding: "12px", fontWeight: 700, color: "#2f101e" }}>{w.wilaya_name_arabic}</td>
                  <td style={{ padding: "12px" }}>
                    <button onClick={() => openEdit("wilaya", w)} style={{ margin: "5px", background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", cursor: "pointer" }}>تعديل</button>
                    <button onClick={() => void handleDelete("wilaya", w.wilaya_id)} style={{ margin: "5px", background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", cursor: "pointer" }}>حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Communes */}
      {tab === "communes" && (
        <div>
          <div style={{ display: "flex", gap: "10px", marginBottom: "12px", justifyContent: "flex-end" }}>
            <button onClick={() => openAdd("commune")} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px" }}>+ إضافة بلدية</button>
            <input type="file" accept=".csv" onChange={(e) => void handleCsvUpload(e, "communes")} disabled={uploading} style={{ display: "none" }} id="csv-communes" />
            <label htmlFor="csv-communes" style={{ background: "#d49873", color: "#fff", padding: "10px 20px", borderRadius: "8px", cursor: "pointer" }}>{uploading ? "جاري..." : "استيراد (CSV)"}</label>
          </div>
          <table style={{ width: "100%", background: "#fffaf3", borderRadius: "10px", borderCollapse: "collapse", color: "#2f101e" }}>
            <thead><tr style={{ background: "#4a1c2e", color: "#fff" }}><th style={{ padding: "12px", textAlign: "right" }}>البلدية</th><th style={{ padding: "12px", textAlign: "right" }}>الولاية</th><th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th></tr></thead>
            <tbody>
              {communes.slice(0, 100).map((c) => (
                <tr key={c.commune_id} style={{ borderBottom: "1px solid #e8cba6" }}>
                  <td style={{ padding: "12px", fontWeight: 700, color: "#2f101e" }}>{c.commune_name_arabic}</td>
                  <td style={{ padding: "12px", color: "#6c4654" }}>{c.wilayas?.wilaya_name_arabic || c.wilaya_id}</td>
                  <td style={{ padding: "12px" }}>
                    <button onClick={() => openEdit("commune", c)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", cursor: "pointer" }}>تعديل</button>
                    <button onClick={() => void handleDelete("commune", c.commune_id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", cursor: "pointer" }}>حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* طرق التوصيل والشركات */}
      {tab === "methods" && <div style={{ background: "#fffaf3", padding: "20px", borderRadius: "10px" }}>طرق التوصيل (قيد التحديث)</div>}
      {tab === "companies" && <div style={{ background: "#fffaf3", padding: "20px", borderRadius: "10px" }}>الشركات (قيد التحديث)</div>}

      {/* Modal */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "#fff", padding: "20px", borderRadius: "10px", width: "400px", color: "#2f101e" }}>
            <h3>{editingId ? "تعديل" : "إضافة"} {modalType}</h3>
            <form onSubmit={handleSubmit}>
              {modalType === "wilaya" && (
                <input
                  type="text"
                  placeholder="اسم الولاية"
                  value={form.wilaya_name_arabic || ""}
                  onChange={(e) => setForm({ ...form, wilaya_name_arabic: e.target.value })}
                  style={{ width: "100%", padding: "10px", marginBottom: "10px", color: "#2f101e" }}
                />
              )}
              {modalType === "commune" && (
                <>
                  <input
                    type="text"
                    placeholder="اسم البلدية"
                    value={form.commune_name_arabic || ""}
                    onChange={(e) => setForm({ ...form, commune_name_arabic: e.target.value })}
                    style={{ width: "100%", padding: "10px", marginBottom: "10px", color: "#2f101e" }}
                  />
                  <select
                    value={form.wilaya_id}
                    onChange={(e) => setForm({ ...form, wilaya_id: Number(e.target.value) })}
                    style={{ width: "100%", padding: "10px", marginBottom: "10px", color: "#2f101e" }}
                  >
                    {wilayas.map((w) => (
                      <option key={w.wilaya_id} value={w.wilaya_id}>{w.wilaya_name_arabic}</option>
                    ))}
                  </select>
                </>
              )}
              <button type="submit" style={{ background: "#4a1c2e", color: "#fff", padding: "10px", width: "100%", marginTop: "10px" }}>حفظ</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}