"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else {
      const data = await res.json();
      setError(data.error || "كلمة المرور غير صحيحة");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #2f101e, #4a1c2e)", padding: "20px" }}>
      <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", width: "100%", maxWidth: "400px", boxShadow: "0 20px 60px rgba(0,0,0,0.4)" }}>
        <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px", textAlign: "center" }}>
          لوحة التحكم
        </h1>
        <p style={{ fontSize: "0.85rem", color: "#6c4654", marginBottom: "20px", textAlign: "center" }}>
          Rihana Santé &amp; Beauté
        </p>

        {error && <div style={{ background: "#ffe0e0", color: "#a33", padding: "10px", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="password">كلمة المرور</label>
            <input type="password" id="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="أدخل كلمة المرور" />
          </div>
          <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={loading}>
            {loading ? "جاري التحقق..." : "دخول"}
          </button>
        </form>
      </div>
    </div>
  );
}
