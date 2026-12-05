"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, logoutUser, AuthUser } from "@/lib/auth";

interface Order {
  id: string;
  order_number: string;
  total: number;
  status: string;
  created_at: string;
}

interface CustomerReward {
  id: string;
  reward_id: number;
  status: string;
  created_at: string;
  rewards: {
    title: string;
    description: string | null;
    reward_type: string;
    reward_value: number;
  } | null;
}

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rewards, setRewards] = useState<CustomerReward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        router.push("/login");
        return;
      }
      setUser(currentUser);

      const [ordersRes, rewardsRes] = await Promise.all([
        fetch("/api/account/orders"),
        fetch("/api/account/rewards"),
      ]);

      if (ordersRes.ok) {
        const data = await ordersRes.json();
        setOrders(data.orders || []);
      }
      if (rewardsRes.ok) {
        const data = await rewardsRes.json();
        setRewards(data.rewards || []);
      }
      setLoading(false);
    };
    init();
  }, [router]);

  const handleLogout = async () => {
    await logoutUser();
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd" }}>
        <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "#4a1c2e" }}>جاري التحميل...</p>
      </div>
    );
  }

  if (!user) return null;

  const availableRewards = rewards.filter((r) => r.status === "available");

  return (
    <div style={{ minHeight: "100vh", background: "#f5eadd", padding: "40px 20px" }} dir="rtl">
      <div className="container" style={{ maxWidth: "800px", margin: "0 auto" }}>
        <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#2f101e", marginBottom: "4px" }}>
                مرحباً، {user.username}!
              </h1>
              <p style={{ fontSize: "0.9rem", color: "#6c4654" }}>
                رصيد النقاط: <strong>{user.points_balance || 0}</strong> نقطة
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "999px", fontWeight: 700, fontSize: "0.9rem" }}
            >
              تسجيل الخروج
            </button>
          </div>
        </div>

        {/* المكافآت */}
        <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", marginBottom: "24px" }}>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px" }}>
            مكافآتي ({availableRewards.length})
          </h2>

          {availableRewards.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px", color: "#6c4654" }}>
              <p style={{ fontSize: "0.9rem" }}>لا توجد مكافآت متاحة حالياً. استمري في التسوق للحصول على المزيد من النقاط!</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "12px" }}>
              {availableRewards.map((r) => (
                <div key={r.id} style={{ background: "#f9eedf", borderRadius: "12px", padding: "16px", border: "1px solid #e8cba6" }}>
                  <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#2f101e", marginBottom: "4px" }}>{r.rewards?.title}</h3>
                  <p style={{ fontSize: "0.82rem", color: "#6c4654", marginBottom: "8px" }}>{r.rewards?.description}</p>
                  <span style={{ background: "#4a1c2e", color: "#fff", padding: "4px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700 }}>
                    {r.rewards?.reward_type === "discount" ? `خصم ${r.rewards.reward_value} دج` :
                     r.rewards?.reward_type === "free_product" ? "منتج مجاني" :
                     `+${r.rewards?.reward_value} نقطة`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.1)" }}>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px" }}>
            طلباتي السابقة
          </h2>

          {orders.length === 0 ? (
            <div style={{ textAlign: "center", padding: "30px", color: "#6c4654" }}>
              <p style={{ fontWeight: 700, marginBottom: "8px" }}>لا توجد طلبات سابقة</p>
              <p style={{ fontSize: "0.88rem", marginBottom: "16px" }}>ابدئي التسوق الآن واستفيدي من عروضنا.</p>
              <a href="/" style={{ background: "#4a1c2e", color: "#fff", padding: "10px 24px", borderRadius: "999px", fontWeight: 700, fontSize: "0.9rem", display: "inline-block" }}>
                تسوقي الآن
              </a>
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
                      padding: "4px 12px",
                      borderRadius: "999px",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      background: order.status === "delivered" ? "#d4f5d4" : order.status === "cancelled" ? "#ffd4d4" : "#fff3c4",
                      color: order.status === "delivered" ? "#2a7a2a" : order.status === "cancelled" ? "#a33" : "#8a6d00",
                    }}>
                      {order.status === "pending" ? "قيد الانتظار" :
                       order.status === "confirmed" ? "مؤكد" :
                       order.status === "shipped" ? "تم الشحن" :
                       order.status === "delivered" ? "تم التسليم" : "ملغى"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ textAlign: "center", marginTop: "24px" }}>
          <a href="/" style={{ fontSize: "0.9rem", color: "#4a1c2e", fontWeight: 700 }}>← العودة إلى المتجر</a>
        </div>
      </div>
    </div>
  );
}
