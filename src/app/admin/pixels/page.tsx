"use client";

import { useEffect, useState } from "react";

interface PixelSettings {
  metaPixelIds: string;
  metaEnabled: boolean;
  tiktokPixelId: string;
  tiktokEnabled: boolean;
  googleAdsId: string;
  googleAdsConversionLabel: string;
  googleAdsEnabled: boolean;
}

export default function AdminPixelsPage() {
  const [settings, setSettings] = useState<PixelSettings>({
    metaPixelIds: "",
    metaEnabled: false,
    tiktokPixelId: "",
    tiktokEnabled: false,
    googleAdsId: "",
    googleAdsConversionLabel: "",
    googleAdsEnabled: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/pixel-settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) {
          setSettings({
            metaPixelIds: data.settings.meta_pixel_id || "",
            metaEnabled: data.settings.meta_pixel_enabled === "true",
            tiktokPixelId: data.settings.tiktok_pixel_id || "",
            tiktokEnabled: data.settings.tiktok_pixel_enabled === "true",
            googleAdsId: data.settings.google_ads_id || "",
            googleAdsConversionLabel: data.settings.google_ads_conversion_label || "",
            googleAdsEnabled: data.settings.google_ads_enabled === "true",
          });
        }
        setLoading(false);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      meta_pixel_id: settings.metaPixelIds,
      meta_pixel_enabled: String(settings.metaEnabled),
      tiktok_pixel_id: settings.tiktokPixelId,
      tiktok_pixel_enabled: String(settings.tiktokEnabled),
      google_ads_id: settings.googleAdsId,
      google_ads_conversion_label: settings.googleAdsConversionLabel,
      google_ads_enabled: String(settings.googleAdsEnabled),
    };

    const res = await fetch("/api/admin/pixel-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setMessage("تم حفظ الإعدادات بنجاح! سيتم تحديث الموقع فوراً.");
    } else {
      setMessage("حدث خطأ أثناء الحفظ.");
    }
    setSaving(false);
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div style={{ color: "#2f101e" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: "8px" }}>إعدادات البيكسل (التتبع الإعلاني)</h1>
      <p style={{ fontSize: "0.9rem", color: "#6c4654", marginBottom: "24px" }}>قم بإدخال معرفات التتبع الخاصة بحملاتك الإعلانية. سيتم تفعيل التتبع فقط إذا تم تشغيل المفتاح.</p>

      {message && <div style={{ background: message.includes("بنجاح") ? "#e0ffe0" : "#ffe0e0", color: message.includes("بنجاح") ? "#2a7a2a" : "#a33", padding: "12px", borderRadius: "8px", marginBottom: "20px", fontSize: "0.9rem" }}>{message}</div>}

      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        
        {/* Meta Pixel */}
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Meta Pixel (فيسبوك وإنستغرام)</h2>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
              <input type="checkbox" checked={settings.metaEnabled} onChange={(e) => setSettings({ ...settings, metaEnabled: e.target.checked })} style={{ width: "18px", height: "18px" }} />
              تفعيل
            </label>
          </div>
          <div className="form-group">
            <label>معرف البيكسل (Pixel ID) - يمكنك وضع أكثر من معرف مفصول بفاصلة</label>
            <input type="text" value={settings.metaPixelIds} onChange={(e) => setSettings({ ...settings, metaPixelIds: e.target.value })} placeholder="مثال: 123456789,987654321" />
          </div>
        </div>

        {/* TikTok Pixel */}
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>TikTok Pixel</h2>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
              <input type="checkbox" checked={settings.tiktokEnabled} onChange={(e) => setSettings({ ...settings, tiktokEnabled: e.target.checked })} style={{ width: "18px", height: "18px" }} />
              تفعيل
            </label>
          </div>
          <div className="form-group">
            <label>معرف البيكسل (Pixel ID)</label>
            <input type="text" value={settings.tiktokPixelId} onChange={(e) => setSettings({ ...settings, tiktokPixelId: e.target.value })} placeholder="مثال: CXXXXXXXXXXXXXXXXXXX" />
          </div>
        </div>

        {/* Google Ads */}
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Google Ads</h2>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
              <input type="checkbox" checked={settings.googleAdsEnabled} onChange={(e) => setSettings({ ...settings, googleAdsEnabled: e.target.checked })} style={{ width: "18px", height: "18px" }} />
              تفعيل
            </label>
          </div>
          <div className="form-group">
            <label>معرف Google Ads (يبدأ بـ AW-)</label>
            <input type="text" value={settings.googleAdsId} onChange={(e) => setSettings({ ...settings, googleAdsId: e.target.value })} placeholder="مثال: AW-123456789" />
          </div>
          <div className="form-group">
            <label>معرف التحويل (Conversion Label) - اختياري</label>
            <input type="text" value={settings.googleAdsConversionLabel} onChange={(e) => setSettings({ ...settings, googleAdsConversionLabel: e.target.value })} placeholder="مثال: AbC-D_efG-h12_34-567" />
          </div>
        </div>

        <button type="submit" disabled={saving} style={{ background: "linear-gradient(135deg, #4a1c2e, #2f101e)", color: "#fff", padding: "14px", borderRadius: "10px", fontWeight: 800, fontSize: "1rem", border: "none", cursor: "pointer" }}>
          {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
        </button>
      </form>
    </div>
  );
}
