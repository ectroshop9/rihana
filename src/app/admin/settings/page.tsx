"use client";

import { useEffect, useState, useCallback } from "react";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    loyalty_percentage: "5",
    loyalty_max_points: "10000",
    loyalty_discount_value: "500",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.settings) {
        setSettings({
          loyalty_percentage: data.settings.loyalty_percentage || "5",
          loyalty_max_points: data.settings.loyalty_max_points || "10000",
          loyalty_discount_value: data.settings.loyalty_discount_value || "500",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSettings();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });

    if (res.ok) {
      console.log("تم حفظ الإعدادات بنجاح");
    } else {
      console.log("حدث خطأ أثناء الحفظ");
    }
    setSaving(false);
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px" }}>إعدادات الولاء</h1>

      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", maxWidth: "600px" }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>نسبة كسب النقاط (%)</label>
            <input
              type="number"
              step="0.1"
              value={settings.loyalty_percentage}
              onChange={(e) => setSettings({ ...settings, loyalty_percentage: e.target.value })}
              required
            />
            <p style={{ fontSize: "0.8rem", color: "#6c4654", marginTop: "4px" }}>مثال: 5 تعني أن العميل يحصل على 5% من قيمة الطلب كنقاط.</p>
          </div>

          <div className="form-group">
            <label>الحد الأقصى للنقاط</label>
            <input
              type="number"
              value={settings.loyalty_max_points}
              onChange={(e) => setSettings({ ...settings, loyalty_max_points: e.target.value })}
              required
            />
            <p style={{ fontSize: "0.8rem", color: "#6c4654", marginTop: "4px" }}>عند وصول العميل لهذا العدد، تتحول النقاط إلى خصم.</p>
          </div>

          <div className="form-group">
            <label>قيمة الخصم (دج)</label>
            <input
              type="number"
              value={settings.loyalty_discount_value}
              onChange={(e) => setSettings({ ...settings, loyalty_discount_value: e.target.value })}
              required
            />
            <p style={{ fontSize: "0.8rem", color: "#6c4654", marginTop: "4px" }}>قيمة الخصم الذي يحصل عليه العميل عند الوصول للحد الأقصى.</p>
          </div>

          <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem", marginTop: "8px" }} disabled={saving}>
            {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
          </button>
        </form>
      </div>
    </div>
  );
}