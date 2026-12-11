"use client";

import { useEffect, useState } from "react";

interface Customer {
  id: string;
  username: string;
  full_name: string | null;
  phone: string | null;
  points_balance: number;
  created_at: string;
}

interface Reward {
  id: number;
  title: string;
  points_cost: number;
  reward_type: string;
  reward_value: number;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedRewardId, setSelectedRewardId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);

  const fetchData = async () => {
    const [custRes, rewRes] = await Promise.all([
      fetch("/api/admin/customers"),
      fetch("/api/admin/rewards"),
    ]);
    const custData = await custRes.json();
    const rewData = await rewRes.json();
    setCustomers(custData.customers || []);
    setRewards(rewData.rewards || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openGrantModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setSelectedRewardId(rewards[0]?.id || null);
    setShowModal(true);
  };

  const handleGrantReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !selectedRewardId) return;

    const res = await fetch(`/api/admin/customers/${selectedCustomer.id}/grant-reward`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reward_id: selectedRewardId }),
    });

    if (res.ok) {
      setShowModal(false);
      fetchData();
    } else {
      const data = await res.json();
      console.log(data.error || "حدث خطأ");
    }
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e" }}>العملاء ({customers.length})</h1>
      </div>

      <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
            <thead>
              <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                <th style={{ padding: "12px", textAlign: "right" }}>اسم المستخدم</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الاسم الكامل</th>
                <th style={{ padding: "12px", textAlign: "right" }}>الهاتف</th>
                <th style={{ padding: "12px", textAlign: "right" }}>رصيد النقاط</th>
                <th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                  <td style={{ padding: "12px", fontWeight: 700 }}>{customer.username}</td>
                  <td style={{ padding: "12px" }}>{customer.full_name || "-"}</td>
                  <td style={{ padding: "12px" }}>{customer.phone || "-"}</td>
                  <td style={{ padding: "12px", fontWeight: 700, color: "#2a7a2a" }}>{customer.points_balance} نقطة</td>
                  <td style={{ padding: "12px" }}>
                    <button
                      onClick={() => openGrantModal(customer)}
                      style={{ background: "#d49873", color: "#fff", padding: "6px 12px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
                    >
                      منح مكافأة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && selectedCustomer && (
        <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", maxWidth: "450px", width: "100%", color: "#2f101e" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>منح مكافأة لـ {selectedCustomer.username}</h2>
              <button onClick={() => setShowModal(false)} style={{ fontSize: "1.3rem", background: "transparent", cursor: "pointer" }}>✕</button>
            </div>

            <form onSubmit={handleGrantReward}>
              <div className="form-group">
                <label>اختر المكافأة</label>
                <select
                  value={selectedRewardId || ""}
                  onChange={(e) => setSelectedRewardId(Number(e.target.value))}
                  required
                  style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}
                >
                  <option value="">-- اختر مكافأة --</option>
                  {rewards.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.reward_type === "discount" ? `خصم ${r.reward_value} دج` : r.reward_type === "bonus_points" ? `+${r.reward_value} نقطة` : "منتج مجاني"})
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", marginTop: "8px" }}>
                منح المكافأة
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
