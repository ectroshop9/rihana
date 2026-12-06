"use client";

import { useEffect, useState } from "react";
import { getCurrentUser, AuthUser } from "@/lib/auth";

export default function AccountProfilePage() {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    getCurrentUser().then(setUser);
  }, []);

  if (!user) return null;

  return (
    <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#2f101e", marginBottom: "24px" }}>الملف الشخصي</h1>
      
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ background: "#f9eedf", padding: "16px", borderRadius: "12px" }}>
          <p style={{ fontSize: "0.8rem", color: "#6c4654", marginBottom: "4px" }}>اسم المستخدم</p>
          <p style={{ fontSize: "1rem", fontWeight: 700, color: "#2f101e" }}>{user.username}</p>
        </div>

        <div style={{ background: "#f9eedf", padding: "16px", borderRadius: "12px" }}>
          <p style={{ fontSize: "0.8rem", color: "#6c4654", marginBottom: "4px" }}>رقم الهاتف</p>
          <p style={{ fontSize: "1rem", fontWeight: 700, color: "#2f101e" }}>{user.phone || "غير مسجل"}</p>
        </div>

        <div style={{ background: "#f9eedf", padding: "16px", borderRadius: "12px" }}>
          <p style={{ fontSize: "0.8rem", color: "#6c4654", marginBottom: "4px" }}>رصيد النقاط</p>
          <p style={{ fontSize: "1rem", fontWeight: 700, color: "#2a7a2a" }}>{user.points_balance || 0} نقطة</p>
        </div>
      </div>
    </div>
  );
}
