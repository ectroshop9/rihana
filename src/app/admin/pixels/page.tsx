"use client";

import { useEffect, useState, useCallback } from "react";

interface PixelSettings {
  metaPixelIds: string;
  metaEnabled: boolean;
  tiktokPixelId: string;
  tiktokEnabled: boolean;
  googleAdsId: string;
  googleAdsConversionLabel: string;
  googleAdsEnabled: boolean;
}

interface LiveCheckResult {
  status: "idle" | "checking" | "connected" | "disconnected";
  detail: string;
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
  const [liveCheck, setLiveCheck] = useState<LiveCheckResult>({
    status: "idle",
    detail: "",
  });

  const checkLiveStorefront = useCallback(async (expectedMetaId: string, expectedEnabled: boolean) => {
    setLiveCheck({ status: "checking", detail: "جاري فحص الصفحة الرئيسية للمتجر..." });
    try {
      const res = await fetch(`/?_pixel_check=${Date.now()}`, { cache: "no-store" });
      const html = await res.text();
      const cleanId = expectedMetaId.split(",")[0]?.trim();

      if (expectedEnabled && cleanId && html.includes(cleanId) && html.includes(`"metaEnabled":true`)) {
        setLiveCheck({
          status: "connected",
          detail: `متصل ويعمل حالياً في واجهة المتجر (المعرف: ${cleanId})`,
        });
      } else if (!expectedEnabled || !cleanId) {
        setLiveCheck({
          status: "disconnected",
          detail: "البيكسل غير مفعّل أو المعرف فارغ.",
        });
      } else {
        setLiveCheck({
          status: "disconnected",
          detail: "تم الحفظ في قاعدة البيانات، لكن الصفحة الرئيسية ما زالت تعرض النسخة المخزنة مؤقتاً (أعد التحميل بعد ثوانٍ).",
        });
      }
    } catch {
      setLiveCheck({
        status: "disconnected",
        detail: "تعذر فحص واجهة المتجر حالياً.",
      });
    }
  }, []);

  const loadPixelSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pixel-settings");
      const data = await res.json();
      if (data.settings) {
        const loaded: PixelSettings = {
          metaPixelIds: data.settings.meta_pixel_id || "",
          metaEnabled: data.settings.meta_pixel_enabled === "true",
          tiktokPixelId: data.settings.tiktok_pixel_id || "",
          tiktokEnabled: data.settings.tiktok_pixel_enabled === "true",
          googleAdsId: data.settings.google_ads_id || "",
          googleAdsConversionLabel: data.settings.google_ads_conversion_label || "",
          googleAdsEnabled: data.settings.google_ads_enabled === "true",
        };
        setSettings(loaded);
        await checkLiveStorefront(loaded.metaPixelIds, loaded.metaEnabled);
      }
    } finally {
      setLoading(false);
    }
  }, [checkLiveStorefront]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPixelSettings();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadPixelSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      meta_pixel_id: settings.metaPixelIds.trim(),
      meta_pixel_enabled: String(settings.metaEnabled),
      tiktok_pixel_id: settings.tiktokPixelId.trim(),
      tiktok_pixel_enabled: String(settings.tiktokEnabled),
      google_ads_id: settings.googleAdsId.trim(),
      google_ads_conversion_label: settings.googleAdsConversionLabel.trim(),
      google_ads_enabled: String(settings.googleAdsEnabled),
    };

    const res = await fetch("/api/admin/pixel-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setMessage("تم حفظ الإعدادات بنجاح! سيتم تحديث الموقع فوراً.");
      await checkLiveStorefront(settings.metaPixelIds, settings.metaEnabled);
    } else {
      setMessage("حدث خطأ أثناء الحفظ.");
    }
    setSaving(false);
  };

  const renderStatusBadge = (active: boolean) => (
    <span
      style={{
        fontSize: "0.78rem",
        fontWeight: 700,
        padding: "4px 10px",
        borderRadius: "999px",
        background: active ? "#dcfce7" : "#fee2e2",
        color: active ? "#166534" : "#991b1b",
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
      }}
    >
      <span
        style={{
          width: "8px",
          height: "8px",
          borderRadius: "50%",
          background: active ? "#16a34a" : "#dc2626",
        }}
      />
      {active ? "نشط" : "متوقف"}
    </span>
  );

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div style={{ color: "#2f101e" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: "8px" }}>إعدادات البيكسل (التتبع الإعلاني)</h1>
      <p style={{ fontSize: "0.9rem", color: "#6c4654", marginBottom: "20px" }}>
        قم بإدخال معرفات التتبع الخاصة بحملاتك الإعلانية. سيتم تفعيل التتبع فقط إذا تم تشغيل المفتاح.
      </p>

      {/* شريط فحص الاتصال الحي لـ Meta Pixel */}
      <div
        style={{
          background:
            liveCheck.status === "connected"
              ? "#ecfdf5"
              : liveCheck.status === "checking"
              ? "#fefce8"
              : "#fef2f2",
          border: `1px solid ${
            liveCheck.status === "connected"
              ? "#86efac"
              : liveCheck.status === "checking"
              ? "#fde047"
              : "#fecaca"
          }`,
          borderRadius: "12px",
          padding: "14px 18px",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.9rem", fontWeight: 700 }}>
          <span
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              background:
                liveCheck.status === "connected"
                  ? "#16a34a"
                  : liveCheck.status === "checking"
                  ? "#eab308"
                  : "#dc2626",
              boxShadow: liveCheck.status === "connected" ? "0 0 0 4px rgba(22,163,74,0.2)" : "none",
            }}
          />
          <span>{liveCheck.detail || "حالة اتصال Meta Pixel بالمتجر"}</span>
        </div>

        <button
          type="button"
          onClick={() => void checkLiveStorefront(settings.metaPixelIds, settings.metaEnabled)}
          disabled={liveCheck.status === "checking"}
          style={{
            background: "#2f101e",
            color: "#f4d3b8",
            border: "none",
            borderRadius: "8px",
            padding: "8px 14px",
            fontSize: "0.82rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {liveCheck.status === "checking" ? "جاري الفحص..." : "فحص الاتصال الآن"}
        </button>
      </div>

      {message && (
        <div
          style={{
            background: message.includes("بنجاح") ? "#e0ffe0" : "#ffe0e0",
            color: message.includes("بنجاح") ? "#2a7a2a" : "#a33",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "20px",
            fontSize: "0.9rem",
          }}
        >
          {message}
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Meta Pixel */}
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Meta Pixel (فيسبوك وإنستغرام)</h2>
              {renderStatusBadge(settings.metaEnabled && Boolean(settings.metaPixelIds.trim()))}
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={settings.metaEnabled}
                onChange={(e) => setSettings({ ...settings, metaEnabled: e.target.checked })}
                style={{ width: "18px", height: "18px" }}
              />
              تفعيل
            </label>
          </div>
          <div className="form-group">
            <label>معرف البيكسل (Pixel ID) - يمكنك وضع أكثر من معرف مفصول بفاصلة</label>
            <input
              type="text"
              value={settings.metaPixelIds}
              onChange={(e) => setSettings({ ...settings, metaPixelIds: e.target.value })}
              placeholder="مثال: 123456789,987654321"
            />
          </div>
        </div>

        {/* TikTok Pixel */}
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>TikTok Pixel</h2>
              {renderStatusBadge(settings.tiktokEnabled && Boolean(settings.tiktokPixelId.trim()))}
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={settings.tiktokEnabled}
                onChange={(e) => setSettings({ ...settings, tiktokEnabled: e.target.checked })}
                style={{ width: "18px", height: "18px" }}
              />
              تفعيل
            </label>
          </div>
          <div className="form-group">
            <label>معرف البيكسل (Pixel ID)</label>
            <input
              type="text"
              value={settings.tiktokPixelId}
              onChange={(e) => setSettings({ ...settings, tiktokPixelId: e.target.value })}
              placeholder="مثال: CXXXXXXXXXXXXXXXXXXX"
            />
          </div>
        </div>

        {/* Google Ads */}
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Google Ads</h2>
              {renderStatusBadge(settings.googleAdsEnabled && Boolean(settings.googleAdsId.trim()))}
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={settings.googleAdsEnabled}
                onChange={(e) => setSettings({ ...settings, googleAdsEnabled: e.target.checked })}
                style={{ width: "18px", height: "18px" }}
              />
              تفعيل
            </label>
          </div>
          <div className="form-group">
            <label>معرف Google Ads (يبدأ بـ AW-)</label>
            <input
              type="text"
              value={settings.googleAdsId}
              onChange={(e) => setSettings({ ...settings, googleAdsId: e.target.value })}
              placeholder="مثال: AW-123456789"
            />
          </div>
          <div className="form-group">
            <label>معرف التحويل (Conversion Label) - اختياري</label>
            <input
              type="text"
              value={settings.googleAdsConversionLabel}
              onChange={(e) => setSettings({ ...settings, googleAdsConversionLabel: e.target.value })}
              placeholder="مثال: AbC-D_efG-h12_34-567"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            background: "linear-gradient(135deg, #4a1c2e, #2f101e)",
            color: "#fff",
            padding: "14px",
            borderRadius: "10px",
            fontWeight: 800,
            fontSize: "1rem",
            border: "none",
            cursor: "pointer",
          }}
        >
          {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
        </button>
      </form>
    </div>
  );
}