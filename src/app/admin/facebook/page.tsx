"use client";

import { useEffect, useMemo, useState } from "react";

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
  image_url?: string | null;
  is_active?: boolean | null;
}

type PublishFilter = "all" | "unpublished" | "published";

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

  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [showProductsGrid, setShowProductsGrid] = useState(true);
  const [productSearch, setProductSearch] = useState("");
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("all");
  const [logSearch, setLogSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);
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
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const publishedMap = useMemo(() => {
    const map = new Map<string, LogItem>();
    for (const log of logs) {
      if (log.status === "success" && !map.has(log.product_id)) {
        map.set(log.product_id, log);
      }
    }
    return map;
  }, [logs]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const isPublished = publishedMap.has(p.id);
      if (publishFilter === "published" && !isPublished) return false;
      if (publishFilter === "unpublished" && isPublished) return false;

      if (!q) return true;
      return (
        (p.ar_name && p.ar_name.toLowerCase().includes(q)) ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        String(p.price).includes(q)
      );
    });
  }, [products, productSearch, publishFilter, publishedMap]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (l.product_name_snapshot && l.product_name_snapshot.toLowerCase().includes(q)) ||
        (l.status === "success" && "ناجح".includes(q)) ||
        (l.status === "failed" && "فشل".includes(q))
    );
  }, [logs, logSearch]);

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

  const handlePublish = async (
    product: ProductOption | { id: string; label?: string },
    triggerType: "manual" | "retry"
  ) => {
    const productId = product.id;
    if (!productId) return;

    if (triggerType === "manual") {
      const existing = publishedMap.get(productId);
      if (existing) {
        const name =
          "ar_name" in product ? product.ar_name || product.name : product.label || "هذا المنتج";
        const ok = confirm(
          `⚠️ المنتج "${name}" تم نشره مسبقاً بنجاح على فيسبوك.\nهل تريد نشره مرة أخرى (تكرار المنشور)؟`
        );
        if (!ok) return;
      }
    }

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

  const handleDeletePost = async (log: LogItem) => {
    const confirmMsg =
      log.status === "success" && log.fb_post_id
        ? `هل أنت متأكد من حذف منشور "${log.product_name_snapshot}" من صفحة فيسبوك نهائياً؟`
        : `هل تريد حذف سجل "${log.product_name_snapshot}"؟`;

    if (!confirm(confirmMsg)) return;

    setDeletingLogId(log.id);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/facebook/publish", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logId: log.id }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage({
          text:
            log.status === "success"
              ? "🗑️ تم حذف المنشور من صفحة فيسبوك ومن السجل بنجاح."
              : "🗑️ تم حذف السجل بنجاح.",
          ok: true,
        });
        await loadData();
      } else {
        setMessage({ text: data.error || "فشل حذف المنشور.", ok: false });
      }
    } catch {
      setMessage({ text: "حدث خطأ أثناء حذف المنشور.", ok: false });
    } finally {
      setDeletingLogId(null);
    }
  };

  if (loading) {
    return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;
  }

  return (
    <div dir="rtl" style={{ color: "#2f101e", display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* الشريط العلوي المختصر وحالة الربط */}
      <div
        style={{
          background: "#fffaf3",
          borderRadius: "16px",
          padding: "18px 22px",
          border: "1px solid #e8cba6",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.3rem", fontWeight: 800, marginBottom: "4px" }}>إدارة النشر على فيسبوك</h1>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", fontSize: "0.85rem" }}>
            <span style={{ color: connectionStatus === "connected" ? "#2a7a2a" : "#6c4654", fontWeight: 700 }}>
              {connectionStatus === "connected"
                ? `🟢 متصل: ${pageName || pageId}`
                : connectionStatus === "error"
                ? "🔴 خطأ في التوكن أو الصلاحيات"
                : "⚪ لم يتم اختبار الاتصال بعد"}
            </span>
            <span>•</span>
            <span style={{ color: "#6c4654", fontWeight: 700 }}>
              النشر التلقائي: {autoPublish ? "مفعّل" : "متوقف"}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setShowSettingsPanel((prev) => !prev)}
            style={{
              background: showSettingsPanel ? "#f4d3b8" : "#fff",
              color: "#2f101e",
              padding: "10px 16px",
              borderRadius: "10px",
              fontWeight: 800,
              border: "1px solid #d9a07b",
              cursor: "pointer",
              fontSize: "0.88rem",
            }}
          >
            {showSettingsPanel ? "✖️ إخفاء إعدادات الربط" : "🔗 ربط وإعدادات الصفحة"}
          </button>

          <button
            type="button"
            disabled={testing}
            onClick={handleTestConnection}
            style={{
              background: "#f4d3b8",
              color: "#2f101e",
              padding: "10px 16px",
              borderRadius: "10px",
              fontWeight: 800,
              border: "1px solid #d9a07b",
              cursor: "pointer",
              fontSize: "0.88rem",
            }}
          >
            {testing ? "جاري الفحص..." : "🔌 اختبار الاتصال"}
          </button>
        </div>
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

      {/* لوحة إعدادات الربط القابلة للطي حتى لا تأخذ مساحة ثابتة */}
      {showSettingsPanel && (
        <form
          onSubmit={handleSave}
          style={{
            background: "#fffaf3",
            borderRadius: "16px",
            padding: "22px",
            border: "1px solid #e8cba6",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>ربط صفحة فيسبوك وإعدادات النشر</h2>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={autoPublish}
                onChange={(e) => setAutoPublish(e.target.checked)}
                style={{ width: "18px", height: "18px" }}
              />
              نشر تلقائي عند إضافة منتج
            </label>
          </div>

          <div className="form-group">
            <label>معرف الصفحة (Page ID)</label>
            <input
              type="text"
              value={pageId}
              onChange={(e) => setPageId(e.target.value)}
              placeholder="مثال: 1484643738067157"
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
            <label>رابط المتجر الأساسي</label>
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

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                background: "linear-gradient(135deg, #4a1c2e, #2f101e)",
                color: "#fff",
                padding: "11px 22px",
                borderRadius: "10px",
                fontWeight: 800,
                border: "none",
                cursor: "pointer",
              }}
            >
              {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
            </button>
          </div>
        </form>
      )}

      {/* قسم المنتجات (حتى 500 منتج) */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "22px", border: "1px solid #e8cba6" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: showProductsGrid ? "16px" : "0",
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>المنتجات المتاحة للنشر (حد أقصى 500)</h2>
            <p style={{ fontSize: "0.82rem", color: "#6c4654", marginTop: "2px" }}>
              إجمالي المحمّل: {products.length} منتج — منشور مسبقاً: {publishedMap.size}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowProductsGrid((prev) => !prev)}
            style={{
              background: showProductsGrid ? "#f4d3b8" : "linear-gradient(135deg, #4a1c2e, #2f101e)",
              color: showProductsGrid ? "#2f101e" : "#fffaf3",
              padding: "10px 20px",
              borderRadius: "10px",
              fontWeight: 800,
              border: showProductsGrid ? "1px solid #d9a07b" : "none",
              cursor: "pointer",
              fontSize: "0.9rem",
            }}
          >
            {showProductsGrid ? `✖️ إخفاء المنتجات (${products.length})` : `🛍️ عرض المنتجات (${products.length})`}
          </button>
        </div>

        {showProductsGrid && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {/* شريط البحث والفلترة */}
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="🔍 ابحث باسم المنتج أو السعر..."
                style={{
                  flex: 1,
                  minWidth: "220px",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid #d9a07b",
                  background: "#fff",
                  fontSize: "0.9rem",
                  color: "#2f101e",
                }}
              />

              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {(
                  [
                    { key: "all", label: "الكل" },
                    { key: "unpublished", label: "غير منشور" },
                    { key: "published", label: "منشور مسبقاً" },
                  ] as const
                ).map((tab) => {
                  const active = publishFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setPublishFilter(tab.key)}
                      style={{
                        background: active ? "#4a1c2e" : "#fff",
                        color: active ? "#fffaf3" : "#2f101e",
                        border: "1px solid #d9a07b",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        fontWeight: 700,
                        fontSize: "0.82rem",
                        cursor: "pointer",
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {productSearch && (
                <button
                  type="button"
                  onClick={() => setProductSearch("")}
                  style={{
                    background: "#f4d3b8",
                    color: "#2f101e",
                    border: "1px solid #d9a07b",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    cursor: "pointer",
                  }}
                >
                  مسح
                </button>
              )}

              <span style={{ fontSize: "0.82rem", color: "#6c4654", fontWeight: 700 }}>
                المعروض: {filteredProducts.length}
              </span>
            </div>

            {filteredProducts.length === 0 ? (
              <div style={{ textAlign: "center", padding: "24px", color: "#6c4654" }}>
                لا توجد منتجات مطابقة للبحث أو الفلتر الحالي.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(205px, 1fr))",
                  gap: "14px",
                  maxHeight: "680px",
                  overflowY: "auto",
                  padding: "4px",
                }}
              >
                {filteredProducts.map((p) => {
                  const isPublishing = publishingId === p.id;
                  const displayName = p.ar_name || p.name;
                  const alreadyPublished = publishedMap.get(p.id);

                  return (
                    <div
                      key={p.id}
                      style={{
                        background: "#fff",
                        borderRadius: "12px",
                        border: alreadyPublished ? "1px solid #86efac" : "1px solid #e8cba6",
                        overflow: "hidden",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        boxShadow: "0 2px 6px rgba(47, 16, 30, 0.05)",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            position: "relative",
                            width: "100%",
                            height: "155px",
                            background: "#f9f1e7",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            overflow: "hidden",
                          }}
                        >
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={displayName}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          ) : (
                            <span style={{ color: "#ae7159", fontSize: "0.82rem" }}>بدون صورة</span>
                          )}

                          {alreadyPublished && (
                            <span
                              style={{
                                position: "absolute",
                                top: "8px",
                                right: "8px",
                                background: "#dcfce7",
                                color: "#166534",
                                border: "1px solid #86efac",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                fontSize: "0.72rem",
                                fontWeight: 800,
                              }}
                            >
                              ✓ منشور
                            </span>
                          )}
                        </div>

                        <div style={{ padding: "11px 12px" }}>
                          <div
                            style={{
                              fontWeight: 800,
                              fontSize: "0.88rem",
                              color: "#2f101e",
                              marginBottom: "5px",
                              lineHeight: 1.35,
                            }}
                          >
                            {displayName}
                          </div>
                          <div style={{ fontWeight: 800, fontSize: "0.9rem", color: "#4a1c2e" }}>
                            {p.price} دج
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: "0 12px 12px" }}>
                        <button
                          type="button"
                          disabled={isPublishing}
                          onClick={() => handlePublish(p, "manual")}
                          style={{
                            width: "100%",
                            background: isPublishing ? "#9e8590" : alreadyPublished ? "#6c4654" : "#4a1c2e",
                            color: "#fffaf3",
                            padding: "9px 12px",
                            borderRadius: "8px",
                            fontWeight: 700,
                            border: "none",
                            cursor: isPublishing ? "not-allowed" : "pointer",
                            fontSize: "0.84rem",
                          }}
                        >
                          {isPublishing
                            ? "⏳ جاري النشر..."
                            : alreadyPublished
                            ? "🔁 إعادة نشر"
                            : "📤 نشر"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* جدول سجل النشر */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "22px", border: "1px solid #e8cba6", overflowX: "auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "14px",
          }}
        >
          <h2 style={{ fontSize: "1.08rem", fontWeight: 800 }}>سجل عمليات النشر (آخر 50 عملية)</h2>

          {logs.length > 0 && (
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="🔍 بحث في السجل..."
              style={{
                minWidth: "220px",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #d9a07b",
                background: "#fff",
                fontSize: "0.85rem",
              }}
            />
          )}
        </div>

        {filteredLogs.length === 0 ? (
          <p style={{ color: "#6c4654", fontSize: "0.9rem" }}>لا توجد عمليات نشر مطابقة.</p>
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
              {filteredLogs.map((log) => {
                const isDeleting = deletingLogId === log.id;

                return (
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
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {log.status === "failed" && (
                          <button
                            type="button"
                            disabled={publishingId === log.product_id}
                            onClick={() => handlePublish({ id: log.product_id, label: log.product_name_snapshot }, "retry")}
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

                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeletePost(log)}
                          style={{
                            background: isDeleting ? "#ccc" : "#fde8e8",
                            color: isDeleting ? "#6c4654" : "#b91c1c",
                            border: "1px solid #fca5a5",
                            borderRadius: "6px",
                            padding: "5px 10px",
                            fontSize: "0.8rem",
                            fontWeight: 700,
                            cursor: isDeleting ? "not-allowed" : "pointer",
                          }}
                          title={log.status === "success" ? "حذف المنشور من فيسبوك والسجل" : "حذف السجل"}
                        >
                          {isDeleting ? "⏳..." : "🗑️ حذف"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
