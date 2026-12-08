"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCurrentUser, AuthUser } from "@/lib/auth";

interface Order {
  id: string;
  order_number: string;
  total: number;
  status: string;
  created_at: string;
}

interface Reward {
  id: string;
  status: string;
}

export default function AccountProfilePage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rewardsCount, setRewardsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const currentUser = await getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        
        // جلب الطلبات
        const ordersRes = await fetch("/api/account/orders");
        if (ordersRes.ok) {
          const data = await ordersRes.json();
          setOrders(data.orders || []);
        }

        // جلب المكافآت المتاحة
        const rewardsRes = await fetch("/api/account/rewards");
        if (rewardsRes.ok) {
          const data = await rewardsRes.json();
          const availableRewards = (data.rewards || []).filter((r: Reward) => r.status === "available");
          setRewardsCount(availableRewards.length);
        }
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;
  if (!user) return null;

  const lastOrder = orders.length > 0 ? orders[0] : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      
      {/* 1. بطاقة الترحيب */}
      <div style={{ background: "linear-gradient(135deg, #4a1c2e, #2f101e)", borderRadius: "20px", padding: "32px", color: "#fff", boxShadow: "0 10px 30px rgba(74, 28, 46, 0.3)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "-20px", left: "-20px", width: "150px", height: "150px", background: "rgba(255,255,255,0.05)", borderRadius: "50%" }}></div>
        <div style={{ position: "absolute", bottom: "-40px", right: "-10px", width: "200px", height: "200px", background: "rgba(255,255,255,0.05)", borderRadius: "50%" }}></div>
        
        <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
          <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "#f4d3b8", color: "#4a1c2e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", fontWeight: 900, border: "4px solid rgba(255,255,255,0.2)" }}>
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 900, marginBottom: "4px" }}>مرحباً، {user.username} 👋</h1>
            <p style={{ fontSize: "0.95rem", color: "#d9a07b" }}>سعيدون بعودتك إلى ريحانة</p>
          </div>
        </div>
      </div>

      {/* 2. بطاقات الإحصائيات */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "16px" }}>
        <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #f0e6d2", textAlign: "center" }}>
          <div style={{ fontSize: "1.5rem", marginBottom: "8px" }}>💰</div>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "4px" }}>رصيد النقاط</p>
          <p style={{ fontSize: "1.5rem", fontWeight: 900, color: "#2a7a2a" }}>{user.points_balance || 0}</p>
        </div>
        <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #f0e6d2", textAlign: "center" }}>
          <div style={{ fontSize: "1.5rem", marginBottom: "8px" }}>📦</div>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "4px" }}>إجمالي الطلبات</p>
          <p style={{ fontSize: "1.5rem", fontWeight: 900, color: "#4a1c2e" }}>{orders.length}</p>
        </div>
        <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #f0e6d2", textAlign: "center" }}>
          <div style={{ fontSize: "1.5rem", marginBottom: "8px" }}>🎁</div>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "4px" }}>مكافآت متاحة</p>
          <p style={{ fontSize: "1.5rem", fontWeight: 900, color: "#d49873" }}>{rewardsCount}</p>
        </div>
      </div>

      {/* 3. آخر طلب */}
      <div style={{ background: "#fff", borderRadius: "20px", padding: "24px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #f0e6d2" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2f101e", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
          <span>🕒</span> آخر طلب لك
        </h2>
        
        {lastOrder ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", background: "#f9eedf", padding: "16px", borderRadius: "12px" }}>
            <div>
              <p style={{ fontWeight: 800, color: "#2f101e", fontSize: "1rem" }}>طلب #{lastOrder.order_number}</p>
              <p style={{ fontSize: "0.85rem", color: "#6c4654" }}>{new Date(lastOrder.created_at).toLocaleDateString("ar-DZ")}</p>
            </div>
            <div style={{ textAlign: "left" }}>
              <p style={{ fontWeight: 900, color: "#4a1c2e", fontSize: "1.1rem", marginBottom: "4px" }}>{lastOrder.total.toLocaleString("fr-DZ")} دج</p>
              <span style={{ 
                padding: "4px 12px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 800,
                background: lastOrder.status === "delivered" ? "#d4f5d4" : lastOrder.status === "cancelled" ? "#ffd4d4" : "#fff3c4",
                color: lastOrder.status === "delivered" ? "#2a7a2a" : lastOrder.status === "cancelled" ? "#a33" : "#8a6d00"
              }}>
                {lastOrder.status === "pending" ? "قيد الانتظار" : lastOrder.status === "confirmed" ? "مؤكد" : lastOrder.status === "shipped" ? "تم الشحن" : lastOrder.status === "delivered" ? "تم التسليم" : "ملغى"}
              </span>
            </div>
          </div>
        ) : (
          <p style={{ fontSize: "0.9rem", color: "#6c4654", textAlign: "center", padding: "20px" }}>لا توجد طلبات سابقة.</p>
        )}
      </div>

      {/* 4. أزرار سريعة */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        <Link href="/account/catalog" style={{ textDecoration: "none", background: "#4a1c2e", color: "#fff", padding: "16px", borderRadius: "16px", textAlign: "center", fontWeight: 800, fontSize: "0.9rem", boxShadow: "0 4px 12px rgba(74,28,46,0.2)" }}>
          📖 تصفح الكتالوج
        </Link>
        <Link href="/account/rewards" style={{ textDecoration: "none", background: "#fff", color: "#4a1c2e", border: "2px solid #4a1c2e", padding: "16px", borderRadius: "16px", textAlign: "center", fontWeight: 800, fontSize: "0.9rem" }}>
          🎁 مكافآتي
        </Link>
      </div>

    </div>
  );
}
