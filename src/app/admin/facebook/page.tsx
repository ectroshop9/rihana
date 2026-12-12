"use client";

import { useEffect, useState } from "react";

interface LogItem {
  id: string;
  product_id: string;
  product_name_snapshot: string;
  trigger_type: "auto" | "manual" | "retry";
  status: "success" | "failed";
  fb_post_id: string | null;
  fb_post_url: string | null;
  error_message: string | null;
  created_at: string;
}

interface ProductOption {
  id: string;
  ar_name: string;
  name: string;
  price: number;
}

export default function AdminFacebookPage() {
  const [pageId, setPageId] = useState("");
  const [pageName, setPageName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [hasToken, setHasToken] = useState(false);
  const [autoPublish, setAutoPublish] = useState(false);
  const [storeUrl, setStoreUrl] = useState("");
  const [captionHeader, setCaptionHeader] = useState("✨ جديد متجر ريحانة ✨");
  const [connectionStatus, setConnectionStatus] = useState("unknown");

  const [logs, setLogs] = useState<LogItem[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const loadData = async () => {
    const res = await fetch("/api/admin/facebook");
    const data = await res.json();
    if (data.settings) {
      setPageId(data.settings.fb_page_id || "");
      setPageName(data.settings.fb_page_name || "");
      setHasToken(Boolean(data.settings.has_token));
      setAutoPublish(Boolean(data.settings.fb_auto_publish));
      setStoreUrl(data.settings.fb_store_url || window.location.origin);
      setCaptionHeader(data.settings.fb_caption_header || "✨ جديد متجر ريحانة ✨");
      setConnectionStatus(data.settings.fb_connection_status || "unknown");
    }
    setLogs(data.logs || []);
    setProducts(data.products || []);
    if (data.products?.length && !selectedProductId) {
      setSelectedProductId(data.products[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const res = await fetch("/api/admin/facebook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fb_page_id: pageId,
        fb_access_token: accessToken,
        fb_auto_publish: autoPublish,
        fb_store_url: storeUrl,
        fb_caption_header: captionHeader,
      }),
    });

    if (res.ok) {
      setAccessToken("");
      setMessage({ text: "تم حفظ إعدادات فيسبوك بنجاح.", ok: true });
      await loadData();
    } else {
      setMessage({ text: "حدث خطأ أثناء حفظ الإعدادات.", ok: false });
    }
    setSaving(false);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setMessage(null);

    const res = await fetch("/api/admin/facebook/test", { method: "POST" });
    const data = await res.json();

    if (res.ok) {
      setMessage({ text: `تم الاتصال بنجاح مع الصفحة: ${data.pageName}`, ok: true });
      await loadData();
    } else {
      setMessage({ text: data.error || "فشل اختبار الاتصال.", ok: false });
      await loadData();
    }
    setTesting(false);
  };

  const handlePublish = async (productId: string, triggerType: "manual" | "retry") => {
    if (!productId) return;
    setPublishingId(productId);
    setMessage(null);

    const res = await fetch("/api/admin/facebook/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, triggerType }),
    });
    const data = await res.json();

    if (res.ok) {
      setMessage({ text: "تم نشر المنتج على صفحة فيسبوك بنجاح!", ok: true });
    } else {
      setMessage({ text: data.error || "فشل نشر المنتج على فيسبوك.", ok: false });
    }

    await loadData();
    setPublishingId(null);
  };

  if (loading) {
    return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;
  }

  return (
    <div style={{ color: "#2f101e", display: "flex", flexDirection: "column", gap: "24px" }}>
      <div>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: "6px" }}>إدارة النشر على فيسبوك</h1>
        <p style={{ fontSize: "0.9rem", color: "#6c4654" }}>
          اربط صفحة متجرك على فيسبوك لنشر المنتجات تلقائياً عند إضافتها أو يدوياً في أي وقت.
        </p>
      </div>

      {message && (
        <div
          style={{
            background: message.ok ? "#e0ffe0" : "#ffe0e0",
            color: message.ok ? "#2a7a2a" : "#a33",
            padding: "12px 16px",
            borderRadius: "10px",
            fontWeight: 700,
            fontSize: "0.9rem",
          }}
        >
          {message.text}
        </div>
      )}

      {/* بطاقة الإعدادات والربط */}
      <form
        onSubmit={handleSave}
        style={{
          background: "#fffaf3",
          borderRadius: "16px",
          padding: "24px",
          border: "1px solid #e8cba6",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>إعدادات الاتصال بالصفحة</h2>
            <span style={{ fontSize: "0.8rem", color: connectionStatus === "connected" ? "#2a7a2a" : "#6c4654" }}>
              {connectionStatus === "connected"
                ? `🟢 متصل (${pageName || pageId})`
                : connectionStatus === "error"
                ? "🔴 خطأ في التوكن أو الصلاحيات"
                : "⚪ لم يتم اختبار الاتصال بعد"}
            </span>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={autoPublish}
              onChange={(e) => setAutoPublish(e.target.checked)}
              style={{ width: "18px", height: "18px" }}
            />
            تفعيل النشر التلقائي عند إضافة منتج
          </label>
        </div>

        <div className="form-group">
          <label>معرف الصفحة (Page ID)</label>
          <input
            type="text"
            value={pageId}
            onChange={(e) => setPageId(e.target.value)}
            placeholder="مثال: 123456789012345"
          />
        </div>

        <div className="form-group">
          <label>
            رمز الوصول الدائم (Page Access Token){" "}
            {hasToken && <span style={{ color: "#2a7a2a", fontSize: "0.8rem" }}>(محفوظ حالياً — اتركه فارغاً للإبقاء عليه)</span>}
          </label>
          <input
            type="password"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            placeholder={hasToken ? "••••••••••••••••••••••••" : "الصق Page Access Token هنا"}
          />
        </div>

        <div className="form-group">
          <label>رابط المتجر الأساسي (يُستخدم لبناء رابط المنتج في المنشور)</label>
          <input
            type="text"
            value={storeUrl}
            onChange={(e) => setStoreUrl(e.target.value)}
            placeholder="https://rihana.dz"
          />
        </div>

        <div className="form-group">
          <label>الجملة الافتتاحية للمنشور</label>
          <input
            type="text"
            value={captionHeader}
            onChange={(e) => setCaptionHeader(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              background: "linear-gradient(135deg, #4a1c2e, #2f101e)",
              color: "#fff",
              padding: "12px 24px",
              borderRadius: "10px",
              fontWeight: 800,
              border: "none",
              cursor: "pointer",
            }}
          >
            {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
          </button>

          <button
            type="button"
            disabled={testing}
            onClick={handleTestConnection}
            style={{
              background: "#f4d3b8",
              color: "#2f101e",
              padding: "12px 20px",
              borderRadius: "10px",
              fontWeight: 800,
              border: "1px solid #d9a07b",
              cursor: "pointer",
            }}
          >
            {testing ? "جاري الفحص..." : "🔌 اختبار الاتصال"}
          </button>
        </div>
      </form>

      {/* بطاقة النشر اليدوي السريع */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "12px" }}>نشر منتج يدوياً</h2>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            style={{
              flex: 1,
              minWidth: "220px",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #d9a07b",
              background: "#fff",
            }}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.ar_name || p.name} — {p.price} دج
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!selectedProductId || publishingId === selectedProductId}
            onClick={() => handlePublish(selectedProductId, "manual")}
            style={{
              background: "#4a1c2e",
              color: "#fffaf3",
              padding: "10px 20px",
              borderRadius: "8px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
            }}
          >
            {publishingId === selectedProductId ? "جاري النشر..." : "📤 نشر الآن على فيسبوك"}
          </button>
        </div>
      </div>

      {/* جدول سجل النشر */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", border: "1px solid #e8cba6", overflowX: "auto" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "16px" }}>سجل عمليات النشر (آخر 30 عملية)</h2>

        {logs.length === 0 ? (
          <p style={{ color: "#6c4654", fontSize: "0.9rem" }}>لا توجد عمليات نشر مسجلة بعد.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e8cba6", textAlign: "right" }}>
                <th style={{ padding: "10px" }}>المنتج</th>
                <th style={{ padding: "10px" }}>النوع</th>
                <th style={{ padding: "10px" }}>الحالة</th>
                <th style={{ padding: "10px" }}>التفاصيل</th>
                <th style={{ padding: "10px" }}>التاريخ</th>
                <th style={{ padding: "10px" }}>إجراء</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} style={{ borderBottom: "1px solid #f0dec6" }}>
                  <td style={{ padding: "10px", fontWeight: 700 }}>{log.product_name_snapshot}</td>
                  <td style={{ padding: "10px" }}>
                    {log.trigger_type === "auto" ? "تلقائي" : log.trigger_type === "manual" ? "يدوي" : "إعادة محاولة"}
                  </td>
                  <td style={{ padding: "10px" }}>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "999px",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        background: log.status === "success" ? "#e0ffe0" : "#ffe0e0",
                        color: log.status === "success" ? "#2a7a2a" : "#a33",
                      }}
                    >
                      {log.status === "success" ? "ناجح" : "فشل"}
                    </span>
                  </td>
                  <td style={{ padding: "10px", maxWidth: "260px" }}>
                    {log.status === "success" && log.fb_post_url ? (
                      <a href={log.fb_post_url} target="_blank" rel="noreferrer" style={{ color: "#4a1c2e", fontWeight: 700 }}>
                        عرض المنشور ↗
                      </a>
                    ) : (
                      <span style={{ color: "#a33", fontSize: "0.82rem" }}>{log.error_message || "-"}</span>
                    )}
                  </td>
                  <td style={{ padding: "10px", fontSize: "0.8rem", color: "#6c4654" }}>
                    {new Date(log.created_at).toLocaleString("ar-DZ")}
                  </td>
                  <td style={{ padding: "10px" }}>
                    {log.status === "failed" && (
                      <button
                        type="button"
                        disabled={publishingId === log.product_id}
                        onClick={() => handlePublish(log.product_id, "retry")}
                        style={{
                          background: "#f4d3b8",
                          color: "#2f101e",
                          border: "1px solid #d9a07b",
                          borderRadius: "6px",
                          padding: "5px 10px",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        🔄 إعادة
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}