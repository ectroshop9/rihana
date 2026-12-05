"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  totalSales: number;
  totalProducts: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({ totalOrders: 0, pendingOrders: 0, totalSales: 0, totalProducts: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((res) => {
        if (res.status === 401) {
          router.push("/admin/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setStats(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  if (loading) return <div style={{ textAlign: "center", padding: "40px" }}>جاري التحميل...</div>;

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <div style={{ background: "#fffaf3", padding: "24px", borderRadius: "16px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", borderRight: "4px solid #4a1c2e" }}>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "8px" }}>إجمالي الطلبات</p>
          <p style={{ fontSize: "2.2rem", fontWeight: 800, color: "#4a1c2e" }}>{stats.totalOrders}</p>
        </div>
        <div style={{ background: "#fffaf3", padding: "24px", borderRadius: "16px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", borderRight: "4px solid #d49873" }}>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "8px" }}>قيد الانتظار</p>
          <p style={{ fontSize: "2.2rem", fontWeight: 800, color: "#d49873" }}>{stats.pendingOrders}</p>
        </div>
        <div style={{ background: "#fffaf3", padding: "24px", borderRadius: "16px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", borderRight: "4px solid #2a7a2a" }}>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "8px" }}>إجمالي المبيعات</p>
          <p style={{ fontSize: "2.2rem", fontWeight: 800, color: "#2a7a2a" }}>{stats.totalSales.toLocaleString("fr-DZ")} دج</p>
        </div>
        <div style={{ background: "#fffaf3", padding: "24px", borderRadius: "16px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", borderRight: "4px solid #b67b56" }}>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "8px" }}>عدد المنتجات</p>
          <p style={{ fontSize: "2.2rem", fontWeight: 800, color: "#b67b56" }}>{stats.totalProducts}</p>
        </div>
      </div>
    </div>
  );
}
