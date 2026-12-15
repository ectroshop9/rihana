"use client";

import { useEffect, useState, useCallback } from "react";

interface Reward {
  id: number;
  title: string;
  description: string | null;
  points_cost: number;
  reward_type: string;
  reward_value: number;
  is_active: boolean;
}

interface CustomerReward {
  id: string;
  customer_id: string;
  reward_id: number;
  status: string;
  created_at: string;
  customers: { username: string } | null;
  rewards: { title: string; reward_type: string; reward_value: number } | null;
}

const emptyForm = {
  title: "",
  description: "",
  points_cost: 0,
  reward_type: "discount",
  reward_value: 0,
  is_active: true,
};

const TYPE_LABELS: Record<string, string> = {
  discount: "خصم",
  free_product: "منتج مجاني",
  bonus_points: "نقاط إضافية",
};

const STATUS_LABELS: Record<string, string> = {
  available: "متاحة",
  used: "مستخدمة",
  expired: "منتهية",
};

export default function AdminRewardsPage() {
  const [tab, setTab] = useState<"rewards" | "customerRewards">("rewards");
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [customerRewards, setCustomerRewards] = useState<CustomerReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadAll = useCallback(async () => {
    const [rRes, crRes] = await Promise.all([
      fetch("/api/admin/rewards"),
      fetch("/api/admin/customer-rewards"),
    ]);
    const rData = await rRes.json();
    const crData = await crRes.json();
    setRewards(rData.rewards || []);
    setCustomerRewards(crData.customerRewards || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

  const openAdd = () => { setEditingId(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (r: Reward) => {
    setEditingId(r.id);
    setForm({ title: r.title, description: r.description || "", points_cost: r.points_cost, reward_type: r.reward_type, reward_value: r.reward_value, is_active: r.is_active });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingId ? "PATCH" : "POST";
    const url = editingId ? `/api/admin/rewards/${editingId}` : "/api/admin/rewards";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) { setShowModal(false); void loadAll(); }
    else { const d = await res.json(); console.log(d.error || "حدث خطأ"); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذه المكافأة؟")) return;
    await fetch(`/api/admin/rewards/${id}`, { method: "DELETE" });
    void loadAll();
  };

  const toggleActive = async (r: Reward) => {
    await fetch(`/api/admin/rewards/${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !r.is_active }) });
    void loadAll();
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        <button onClick={() => setTab("rewards")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "rewards" ? "#4a1c2e" : "#fffaf3", color: tab === "rewards" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>
          المكافآت ({rewards.length})
        </button>
        <button onClick={() => setTab("customerRewards")} style={{ padding: "10px 20px", borderRadius: "8px", fontWeight: 700, background: tab === "customerRewards" ? "#4a1c2e" : "#fffaf3", color: tab === "customerRewards" ? "#fff" : "#4a1c2e", cursor: "pointer", border: "1px solid #4a1c2e" }}>
          مكافآت العملاء ({customerRewards.length})
        </button>
      </div>

      {/* Rewards Tab */}
      {tab === "rewards" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
            <button onClick={openAdd} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>+ إضافة مكافأة</button>
          </div>
          <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead>
                <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                  <th style={{ padding: "12px", textAlign: "right" }}>العنوان</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>النوع</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>النقاط المطلوبة</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>القيمة</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الحالة</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {rewards.map((r) => (
                  <tr key={r.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{r.title}</td>
                    <td style={{ padding: "12px" }}>{TYPE_LABELS[r.reward_type] || r.reward_type}</td>
                    <td style={{ padding: "12px" }}>{r.points_cost} نقطة</td>
                    <td style={{ padding: "12px" }}>{r.reward_value}</td>
                    <td style={{ padding: "12px" }}>
                      <button onClick={() => toggleActive(r)} style={{ padding: "4px 12px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700, background: r.is_active ? "#d4f5d4" : "#ffd4d4", color: r.is_active ? "#2a7a2a" : "#a33", border: "none", cursor: "pointer" }}>
                        {r.is_active ? "نشط" : "مخفي"}
                      </button>
                    </td>
                    <td style={{ padding: "12px", display: "flex", gap: "6px" }}>
                      <button onClick={() => openEdit(r)} style={{ background: "#d49873", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>تعديل</button>
                      <button onClick={() => handleDelete(r.id)} style={{ background: "#a33", color: "#fff", padding: "5px 12px", borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer" }}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Rewards Tab */}
      {tab === "customerRewards" && (
        <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
            <thead>
              <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                <th style={{ padding: "12px", textAlign: "right" }}>العميل</th>
                <th style={{ padding: "12px", textAlign: "right" }}>المكافأة</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الحالة</th>
                <th style={{ padding: "12px", textAlign: "right" }}>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {customerRewards.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: "30px", textAlign: "center", color: "#6c4654" }}>
                    لا توجد مكافآت عملاء بعد. ستظهر هنا تلقائياً عندما يحصل العملاء على مكافآت.
                  </td>
                </tr>
              ) : (
                customerRewards.map((cr) => (
                  <tr key={cr.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{cr.customers?.username || cr.customer_id}</td>
                    <td style={{ padding: "12px" }}>{cr.rewards?.title || "-"}</td>
                    <td style={{ padding: "12px" }}>
                      <span style={{ padding: "4px 12px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700, background: cr.status === "available" ? "#d4f5d4" : cr.status === "used" ? "#fff3c4" : "#ffd4d4", color: cr.status === "available" ? "#2a7a2a" : cr.status === "used" ? "#8a6d00" : "#a33" }}>
                        {STATUS_LABELS[cr.status] || cr.status}
                      </span>
                    </td>
                    <td style={{ padding: "12px", fontSize: "0.8rem", color: "#6c4654" }}>{new Date(cr.created_at).toLocaleDateString("ar-DZ")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", maxWidth: "500px", width: "100%", color: "#2f101e" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>{editingId ? "تعديل مكافأة" : "إضافة مكافأة"}</h2>
              <button onClick={() => setShowModal(false)} style={{ fontSize: "1.3rem", background: "transparent", cursor: "pointer" }}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group"><label>العنوان *</label><input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label>الوصف</label><textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label>النقاط المطلوبة *</label><input type="number" required value={form.points_cost} onChange={(e) => setForm({ ...form, points_cost: Number(e.target.value) })} /></div>
              <div className="form-group"><label>نوع المكافأة *</label><select value={form.reward_type} onChange={(e) => setForm({ ...form, reward_type: e.target.value })}><option value="discount">خصم</option><option value="free_product">منتج مجاني</option><option value="bonus_points">نقاط إضافية</option></select></div>
              <div className="form-group"><label>القيمة *</label><input type="number" required value={form.reward_value} onChange={(e) => setForm({ ...form, reward_value: Number(e.target.value) })} /></div>
              <div className="form-group"><label style={{ display: "flex", gap: "8px" }}><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> نشط</label></div>
              <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", marginTop: "8px" }}>{editingId ? "حفظ التعديلات" : "إضافة"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}