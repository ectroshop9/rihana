"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

const SETTING_KEYS = [
  { key: "quiz_enabled", label: "تفعيل الأداة", type: "boolean" },
  { key: "quiz_welcome_title", label: "عنوان الترحيب", type: "text" },
  { key: "quiz_welcome_subtitle", label: "العنوان الفرعي", type: "text" },
  { key: "quiz_disclaimer_welcome", label: "إخلاء المسؤولية (الترحيب)", type: "textarea" },
  { key: "quiz_disclaimer_result", label: "إخلاء المسؤولية (النتيجة)", type: "textarea" },
] as const;

type SettingRow = {
  key: string;
  value: string;
};

export default function SettingsPage() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("settings")
        .select("key, value")
        .like("key", "quiz_%");
      if (!error && data) {
        const map: Record<string, string> = {};
        (data as SettingRow[]).forEach((s) => {
          map[s.key] = s.value;
        });
        setValues(map);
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

  const handleChange = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      for (const { key } of SETTING_KEYS) {
        const value = values[key] ?? "";
        await supabase
          .from("settings")
          .upsert({ key, value }, { onConflict: "key" });
      }
      setMessage("✅ تم الحفظ بنجاح");
    } catch (e: unknown) {
      const errMsg = e instanceof Error ? e.message : "حدث خطأ غير متوقع";
      setMessage("❌ خطأ: " + errMsg);
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  if (loading) return <div style={{ padding: "24px" }}>جارٍ التحميل...</div>;

  return (
    <div style={{ padding: "24px", maxWidth: "800px" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px" }}>
        إعدادات الاختبار
      </h1>
      <p style={{ color: "#6c4654", fontSize: "0.85rem", marginBottom: "24px" }}>
        تعديل نصوص الترحيب والإخلاء.
      </p>

      {message && (
        <div style={{ background: message.startsWith("✅") ? "#e8f5e9" : "#fde8e8", color: message.startsWith("✅") ? "#2e7d32" : "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "16px", fontWeight: 700 }}>
          {message}
        </div>
      )}

      <div style={{ background: "#fffaf3", border: "1px solid #e8cba6", borderRadius: "16px", padding: "20px" }}>
        {SETTING_KEYS.map(({ key, label, type }) => (
          <div key={key} style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", fontWeight: 700, color: "#2f101e", marginBottom: "6px", fontSize: "0.9rem" }}>
              {label}
            </label>
            {type === "boolean" ? (
              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={values[key] === "true"}
                  onChange={(e) => handleChange(key, e.target.checked ? "true" : "false")}
                  style={{ width: "18px", height: "18px" }}
                />
                <span style={{ fontSize: "0.85rem", color: "#6c4654" }}>
                  {values[key] === "true" ? "مفعّل" : "معطّل"}
                </span>
              </label>
            ) : type === "textarea" ? (
              <textarea
                value={values[key] || ""}
                onChange={(e) => handleChange(key, e.target.value)}
                rows={3}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #e8cba6", fontSize: "0.9rem", fontFamily: "inherit", resize: "vertical" }}
              />
            ) : (
              <input
                type="text"
                value={values[key] || ""}
                onChange={(e) => handleChange(key, e.target.value)}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #e8cba6", fontSize: "0.9rem" }}
              />
            )}
            <div style={{ fontSize: "0.7rem", color: "#987a86", marginTop: "4px", direction: "ltr", textAlign: "left" }}>
              {key}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          background: "#4a1c2e",
          color: "#fffaf3",
          border: "none",
          padding: "12px 32px",
          borderRadius: "10px",
          fontWeight: 800,
          cursor: saving ? "not-allowed" : "pointer",
          opacity: saving ? 0.6 : 1,
          marginTop: "16px",
          fontSize: "0.95rem",
        }}
      >
        {saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
      </button>
    </div>
  );
}