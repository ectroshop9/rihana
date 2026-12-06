"use client";

import { useEffect, useState } from "react";

interface CustomerReward {
  id: string;
  status: string;
  created_at: string;
  rewards: {
    title: string;
    description: string | null;
    reward_type: string;
    reward_value: number;
  } | null;
}

export default function AccountRewardsPage() {
  const [rewards, setRewards] = useState<CustomerReward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/account/rewards")
      .then((res) => res.json())
      .then((data) => {
        setRewards(data.rewards || []);
        setLoading(false);
      });
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#2f101e", marginBottom: "24px" }}>مكافآتي</h1>
      
      {rewards.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px", color: "#6c4654" }}>
          <p style={{ fontSize: "0.95rem" }}>لا توجد مكافآت متاحة حالياً. استمري في التسوق للحصول على المزيد من النقاط!</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "12px" }}>
          {rewards.map((r) => (
            <div key={r.id} style={{ background: "#f9eedf", borderRadius: "12px", padding: "16px", border: "1px solid #e8cba6" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#2f101e", marginBottom: "4px" }}>{r.rewards?.title}</h3>
              <p style={{ fontSize: "0.82rem", color: "#6c4654", marginBottom: "8px" }}>{r.rewards?.description}</p>
              <span style={{ background: "#4a1c2e", color: "#fff", padding: "4px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700 }}>
                {r.rewards?.reward_type === "discount" ? `خصم ${r.rewards.reward_value} دج` : r.rewards?.reward_type === "free_product" ? "منتج مجاني" : `+${r.rewards?.reward_value} نقطة`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
