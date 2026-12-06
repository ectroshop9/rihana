"use client";

import { useEffect, useState } from "react";
import { getCurrentUser, AuthUser } from "@/lib/auth";

export default function AccountSettingsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      if (u) {
        setFullName(u.full_name || "");
        setPhone(u.phone || "");
      }
      setLoading(false);
    });
  }, []);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setMessage("");

    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, phone }),
    });

    if (res.ok) {
      setMessage("تم تحديث البيانات بنجاح");
    } else {
      const data = await res.json();
      setMessage(data.error || "حدث خطأ");
    }
    setSavingProfile(false);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setMessage("");

    const res = await fetch("/api/account/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });

    if (res.ok) {
      setMessage("تم تغيير كلمة المرور بنجاح");
      setCurrentPassword("");
      setNewPassword("");
    } else {
      const data = await res.json();
      setMessage(data.error || "حدث خطأ");
    }
    setSavingPassword(false);
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;
  if (!user) return null;

  return (
    <div>
      {message && (
        <div style={{ background: "#e0ffe0", color: "#2a7a2a", padding: "12px", borderRadius: "8px", marginBottom: "16px", fontSize: "0.9rem", textAlign: "center" }}>
          {message}
        </div>
      )}

      {/* تحديث البيانات */}
      <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)", marginBottom: "24px" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px" }}>تحديث البيانات</h2>
        <form onSubmit={handleProfileUpdate}>
          <div className="form-group">
            <label>الاسم الكامل</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثال: سارة بن علي" />
          </div>
          <div className="form-group">
            <label>رقم الهاتف</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05XX XX XX XX" />
          </div>
          <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={savingProfile}>
            {savingProfile ? "جاري الحفظ..." : "حفظ التغييرات"}
          </button>
        </form>
      </div>

      {/* تغيير كلمة المرور */}
      <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px" }}>تغيير كلمة المرور</h2>
        <form onSubmit={handlePasswordUpdate}>
          <div className="form-group">
            <label>كلمة المرور الحالية</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>كلمة المرور الجديدة</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
          </div>
          <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={savingPassword}>
            {savingPassword ? "جاري التغيير..." : "تغيير كلمة المرور"}
          </button>
        </form>
      </div>
    </div>
  );
}
