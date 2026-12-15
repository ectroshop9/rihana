"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Order {
  id: string;
  order_number: string;
  total: number;
  status: string;
  created_at: string;
}

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/account/orders")
      .then((res) => res.json())
      .then((data) => {
        setOrders(data.orders || []);
        setLoading(false);
      });
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#2f101e", marginBottom: "24px" }}>طلباتي</h1>

      {orders.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px", color: "#6c4654" }}>
          <p style={{ fontSize: "0.95rem" }}>لا توجد طلبات سابقة.</p>
          <Link href="/" style={{ background: "#4a1c2e", color: "#fff", padding: "10px 24px", borderRadius: "999px", fontWeight: 700, fontSize: "0.9rem", display: "inline-block", marginTop: "12px" }}>
            تسوقي الآن
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {orders.map((order) => (
            <div key={order.id} style={{ background: "#f9eedf", borderRadius: "12px", padding: "16px", border: "1px solid #e8cba6" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", flexWrap: "wrap", gap: "8px" }}>
                <strong style={{ color: "#2f101e" }}>طلب #{order.order_number}</strong>
                <span style={{ color: "#6c4654", fontSize: "0.85rem" }}>{new Date(order.created_at).toLocaleDateString("ar-DZ")}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <span style={{ fontSize: "0.9rem", color: "#3d1628" }}>الإجمالي: <strong>{order.total.toLocaleString("fr-DZ")} دج</strong></span>
                <span style={{
                  padding: "4px 12px", borderRadius: "999px", fontSize: "0.8rem", fontWeight: 700,
                  background: order.status === "delivered" ? "#d4f5d4" : order.status === "cancelled" ? "#ffd4d4" : "#fff3c4",
                  color: order.status === "delivered" ? "#2a7a2a" : order.status === "cancelled" ? "#a33" : "#8a6d00",
                }}>
                  {order.status === "pending" ? "قيد الانتظار" : order.status === "confirmed" ? "مؤكد" : order.status === "shipped" ? "تم الشحن" : order.status === "delivered" ? "تم التسليم" : "ملغى"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}