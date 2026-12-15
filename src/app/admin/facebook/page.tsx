"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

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
  stock?: number | null;
  size?: string | null;
  badge?: string | null;
  description?: string | null;
}

interface PostStats {
  likes: number;
  comments: number;
  shares: number;
}

type PublishFilter = "all" | "unpublished" | "published";
type AvailabilityFilter = "all" | "in_stock" | "out_of_stock";

function buildPreviewText(
  product: ProductOption,
  header: string,
  storeUrl: string
): string {
  const base = (storeUrl || "").replace(/\/+$/, "");
  const productUrl = base ? `${base}/product/${product.id}` : "";
  const lines = [
    header || "✨ جديد متجر ريحانة ✨",
    "",
    `🛍️ ${product.ar_name || product.name}`,
  ];
  if (product.size) lines.push(`📏 الحجم / السعة: ${product.size}`);
  lines.push(`💰 السعر: ${product.price} دج`);
  if (product.badge) lines.push(`🏷️ ${product.badge}`);
  if (product.description) lines.push("", product.description.trim());
  if (productUrl) lines.push("", "🛒 اطلبيه الآن مباشرة من المتجر:", productUrl);
  return lines.join("\n").trim();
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

  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [showProductsGrid, setShowProductsGrid] = useState(true);
  const [productSearch, setProductSearch] = useState("");
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>("all");
  const [logSearch, setLogSearch] = useState("");

  // التحديد والنشر الجماعي
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [bulkRunning, setBulkRunning] = useState(false);

  // نافذة المعاينة والتعديل والجدولة
  const [previewProduct, setPreviewProduct] = useState<ProductOption | null>(null);
  const [customCaption, setCustomCaption] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDateTime, setScheduleDateTime] = useState("");

  // إحصائيات التفاعل لكل منشور
  const [statsMap, setStatsMap] = useState<Record<string, PostStats>>({});
  const [loadingStatsLogId, setLoadingStatsLogId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const loadData = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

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

      const available = p.is_active !== false && (p.stock === undefined || p.stock === null || p.stock > 0);
      if (availabilityFilter === "in_stock" && !available) return false;
      if (availabilityFilter === "out_of_stock" && available) return false;

      if (!q) return true;
      return (
        (p.ar_name && p.ar_name.toLowerCase().includes(q)) ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        String(p.price).includes(q)
      );
    });
  }, [products, productSearch, publishFilter, availabilityFilter, publishedMap]);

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

  const toggleSelectProduct = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllFiltered = () => {
    const visibleIds = filteredProducts.map((p) => p.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const openPreviewModal = (product: ProductOption) => {
    setPreviewProduct(product);
    setCustomCaption(buildPreviewText(product, captionHeader, storeUrl));
    setScheduleEnabled(false);
    // افتراضياً بعد ساعة واحدة من الآن
    const defaultDate = new Date(Date.now() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const formatted = `${defaultDate.getFullYear()}-${pad(defaultDate.getMonth() + 1)}-${pad(
      defaultDate.getDate()
    )}T${pad(defaultDate.getHours())}:${pad(defaultDate.getMinutes())}`;
    setScheduleDateTime(formatted);
  };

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
    triggerType: "manual" | "retry",
    extra?: { customCaption?: string; scheduledPublishTime?: number; skipDuplicateConfirm?: boolean }
  ) => {
    const productId = product.id;
    if (!productId) return false;

    if (triggerType === "manual" && !extra?.skipDuplicateConfirm) {
      const existing = publishedMap.get(productId);
      if (existing) {
        const name =
          "ar_name" in product ? product.ar_name || product.name : product.label || "هذا المنتج";
        const ok = confirm(
          `⚠️ المنتج "${name}" تم نشره مسبقاً بنجاح على فيسبوك.\nهل تريد نشره مرة أخرى (تكرار المنشور)؟`
        );
        if (!ok) return false;
      }
    }

    setPublishingId(productId);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/facebook/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          triggerType,
          customCaption: extra?.customCaption,
          scheduledPublishTime: extra?.scheduledPublishTime,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage({
          text: extra?.scheduledPublishTime
            ? "⏰ تم جدولة المنشور على صفحة فيسبوك بنجاح!"
            : "تم نشر المنتج على صفحة فيسبوك بنجاح!",
          ok: true,
        });
        await loadData();
        return true;
      } else {
        setMessage({ text: data.error || "فشل نشر المنتج على فيسبوك.", ok: false });
        await loadData();
        return false;
      }
    } finally {
      setPublishingId(null);
    }
  };

  const handleConfirmPreviewPublish = async () => {
    if (!previewProduct) return;

    let scheduledUnix: number | undefined;
    if (scheduleEnabled) {
      const ts = new Date(scheduleDateTime).getTime();
      if (!Number.isFinite(ts)) {
        setMessage({ text: "يرجى اختيار تاريخ ووقت صالح للجدولة.", ok: false });
        return;
      }
      scheduledUnix = Math.floor(ts / 1000);
      const nowSec = Math.floor(Date.now() / 1000);
      if (scheduledUnix < nowSec + 600) {
        setMessage({
          text: "يجب أن يكون وقت الجدولة بعد 10 دقائق على الأقل من الآن.",
          ok: false,
        });
        return;
      }
    }

    const ok = await handlePublish(previewProduct, "manual", {
      customCaption,
      scheduledPublishTime: scheduledUnix,
    });
    if (ok) {
      setPreviewProduct(null);
    }
  };

  const handleBulkPublish = async () => {
    if (selectedIds.length === 0 || bulkRunning) return;

    const chosen = products.filter((p) => selectedIds.includes(p.id));
    if (!confirm(`سيتم نشر ${chosen.length} منتج بالتتابع بفاصل 5 ثوانٍ بين كل منتج. هل تريد المتابعة؟`)) {
      return;
    }

    setBulkRunning(true);
    setMessage(null);

    let successCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < chosen.length; i++) {
      const item = chosen[i];
      setBulkProgress(`جاري النشر (${i + 1} / ${chosen.length}): ${item.ar_name || item.name}`);

      if (publishedMap.has(item.id)) {
        skippedCount++;
      } else {
        const ok = await handlePublish(item, "manual", { skipDuplicateConfirm: true });
        if (ok) successCount++;
      }

      if (i < chosen.length - 1) {
        await new Promise((r) => setTimeout(r, 5000));
      }
    }

    setBulkRunning(false);
    setBulkProgress(null);
    setSelectedIds([]);
    await loadData();
    setMessage({
      text: `اكتمل النشر الجماعي: نجح ${successCount}، وتم تخطي ${skippedCount} (منشور مسبقاً).`,
      ok: true,
    });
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

  const handleFetchStats = async (log: LogItem) => {
    if (!log.fb_post_id) return;
    setLoadingStatsLogId(log.id);
    try {
      const res = await fetch(
        `/api/admin/facebook/publish?postId=${encodeURIComponent(log.fb_post_id)}`
      );
      const data = await res.json();
      if (res.ok && data.stats) {
        setStatsMap((prev) => ({ ...prev, [log.id]: data.stats }));
      } else {
        setMessage({ text: data.error || "تعذر جلب التفاعل.", ok: false });
      }
    } catch {
      setMessage({ text: "حدث خطأ أثناء جلب التفاعل.", ok: false });
    } finally {
      setLoadingStatsLogId(null);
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

      {bulkProgress && (
        <div
          style={{
            background: "#fef3c7",
            color: "#78350f",
            border: "1px solid #fcd34d",
            padding: "12px 16px",
            borderRadius: "10px",
            fontWeight: 800,
            fontSize: "0.9rem",
          }}
        >
          ⏳ {bulkProgress}
        </div>
      )}

      {/* لوحة إعدادات الربط القابلة للطي */}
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
              المحمّل: {products.length} • منشور مسبقاً: {publishedMap.size} • المحدد: {selectedIds.length}
            </p>
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {selectedIds.length > 0 && (
              <button
                type="button"
                disabled={bulkRunning}
                onClick={handleBulkPublish}
                style={{
                  background: "#166534",
                  color: "#fff",
                  padding: "10px 16px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  border: "none",
                  cursor: bulkRunning ? "not-allowed" : "pointer",
                  fontSize: "0.88rem",
                }}
              >
                🚀 نشر المحدد ({selectedIds.length})
              </button>
            )}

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
        </div>

        {showProductsGrid && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {/* شريط البحث والفلترة المتقدمة */}
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="🔍 ابحث باسم المنتج أو السعر..."
                style={{
                  flex: 1,
                  minWidth: "210px",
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

              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value as AvailabilityFilter)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #d9a07b",
                  background: "#fff",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  color: "#2f101e",
                }}
              >
                <option value="all">كل الحالات</option>
                <option value="in_stock">متوفر فقط</option>
                <option value="out_of_stock">غير متوفر</option>
              </select>

              {filteredProducts.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAllFiltered}
                  style={{
                    background: "#fff",
                    color: "#2f101e",
                    border: "1px solid #d9a07b",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    cursor: "pointer",
                  }}
                >
                  ☑️ تحديد المعروض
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
                  gridTemplateColumns: "repeat(auto-fill, minmax(215px, 1fr))",
                  gap: "14px",
                  maxHeight: "700px",
                  overflowY: "auto",
                  padding: "4px",
                }}
              >
                {filteredProducts.map((p) => {
                  const isPublishing = publishingId === p.id;
                  const displayName = p.ar_name || p.name;
                  const alreadyPublished = publishedMap.get(p.id);
                  const isSelected = selectedIds.includes(p.id);

                  return (
                    <div
                      key={p.id}
                      style={{
                        background: "#fff",
                        borderRadius: "12px",
                        border: isSelected
                          ? "2px solid #4a1c2e"
                          : alreadyPublished
                          ? "1px solid #86efac"
                          : "1px solid #e8cba6",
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

                          <label
                            style={{
                              position: "absolute",
                              top: "8px",
                              left: "8px",
                              background: "rgba(255,255,255,0.92)",
                              borderRadius: "6px",
                              padding: "3px 6px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectProduct(p.id)}
                              style={{ width: "16px", height: "16px", cursor: "pointer" }}
                            />
                          </label>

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

                      <div style={{ padding: "0 12px 12px", display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          disabled={isPublishing || bulkRunning}
                          onClick={() => handlePublish(p, "manual")}
                          style={{
                            flex: 1,
                            background: isPublishing ? "#9e8590" : alreadyPublished ? "#6c4654" : "#4a1c2e",
                            color: "#fffaf3",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            fontWeight: 700,
                            border: "none",
                            cursor: isPublishing || bulkRunning ? "not-allowed" : "pointer",
                            fontSize: "0.82rem",
                          }}
                        >
                          {isPublishing ? "⏳..." : alreadyPublished ? "🔁 إعادة" : "📤 نشر"}
                        </button>

                        <button
                          type="button"
                          disabled={isPublishing || bulkRunning}
                          onClick={() => openPreviewModal(p)}
                          style={{
                            background: "#f4d3b8",
                            color: "#2f101e",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            fontWeight: 700,
                            border: "1px solid #d9a07b",
                            cursor: isPublishing || bulkRunning ? "not-allowed" : "pointer",
                            fontSize: "0.8rem",
                          }}
                          title="معاينة النص وتعديله أو جدولته"
                        >
                          ✏️ معاينة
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
                <th style={{ padding: "10px" }}>التفاصيل والتفاعل</th>
                <th style={{ padding: "10px" }}>التاريخ</th>
                <th style={{ padding: "10px" }}>إجراء</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const isDeleting = deletingLogId === log.id;
                const stats = statsMap[log.id];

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
                    <td style={{ padding: "10px", maxWidth: "280px" }}>
                      {log.status === "success" ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          {log.fb_post_url && (
                            <a href={log.fb_post_url} target="_blank" rel="noreferrer" style={{ color: "#4a1c2e", fontWeight: 700 }}>
                              عرض المنشور ↗
                            </a>
                          )}
                          {log.error_message && (
                            <span style={{ color: "#6c4654", fontSize: "0.78rem" }}>{log.error_message}</span>
                          )}
                          {stats && (
                            <span style={{ fontSize: "0.78rem", color: "#2f101e", fontWeight: 700 }}>
                              👍 {stats.likes} • 💬 {stats.comments} • ↗️ {stats.shares}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: "#a33", fontSize: "0.82rem" }}>{log.error_message || "-"}</span>
                      )}
                    </td>
                    <td style={{ padding: "10px", fontSize: "0.8rem", color: "#6c4654" }}>
                      {new Date(log.created_at).toLocaleString("ar-DZ")}
                    </td>
                    <td style={{ padding: "10px" }}>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {log.status === "success" && log.fb_post_id && (
                          <button
                            type="button"
                            disabled={loadingStatsLogId === log.id}
                            onClick={() => handleFetchStats(log)}
                            style={{
                              background: "#eef2ff",
                              color: "#1e3a8a",
                              border: "1px solid #bfdbfe",
                              borderRadius: "6px",
                              padding: "5px 9px",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            {loadingStatsLogId === log.id ? "⏳" : "📊 تفاعل"}
                          </button>
                        )}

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

      {/* نافذة معاينة المنشور وتعديل النص والجدولة */}
      {previewProduct && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(47, 16, 30, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: "#fffaf3",
              borderRadius: "16px",
              border: "1px solid #e8cba6",
              width: "100%",
              maxWidth: "540px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "22px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "1.08rem", fontWeight: 800 }}>
                معاينة وتعديل المنشور: {previewProduct.ar_name || previewProduct.name}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "1.1rem",
                  cursor: "pointer",
                  fontWeight: 800,
                }}
              >
                ✖️
              </button>
            </div>

            {previewProduct.image_url && (
              <div style={{ height: "180px", borderRadius: "10px", overflow: "hidden", background: "#f9f1e7" }}>
                <img
                  src={previewProduct.image_url}
                  alt={previewProduct.ar_name || previewProduct.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", fontWeight: 700, fontSize: "0.86rem", marginBottom: "6px" }}>
                نص المنشور (يمكنك تعديله أو إضافة عرض ترويجي)
              </label>
              <textarea
                rows={7}
                value={customCaption}
                onChange={(e) => setCustomCaption(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #d9a07b",
                  background: "#fff",
                  fontSize: "0.88rem",
                  lineHeight: 1.5,
                  color: "#2f101e",
                }}
              />
            </div>

            <div
              style={{
                background: "#fff",
                border: "1px solid #e8cba6",
                borderRadius: "10px",
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, cursor: "pointer", fontSize: "0.88rem" }}>
                <input
                  type="checkbox"
                  checked={scheduleEnabled}
                  onChange={(e) => setScheduleEnabled(e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
                ⏰ جدولة النشر لوقت لاحق (بعد 10 دقائق إلى 30 يوماً)
              </label>

              {scheduleEnabled && (
                <input
                  type="datetime-local"
                  value={scheduleDateTime}
                  onChange={(e) => setScheduleDateTime(e.target.value)}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #d9a07b",
                    fontSize: "0.88rem",
                  }}
                />
              )}
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                style={{
                  background: "#fff",
                  color: "#2f101e",
                  border: "1px solid #d9a07b",
                  padding: "10px 16px",
                  borderRadius: "10px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                إلغاء
              </button>

              <button
                type="button"
                disabled={publishingId === previewProduct.id}
                onClick={handleConfirmPreviewPublish}
                style={{
                  background: "linear-gradient(135deg, #4a1c2e, #2f101e)",
                  color: "#fff",
                  padding: "10px 20px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {publishingId === previewProduct.id
                  ? "⏳ جاري الإرسال..."
                  : scheduleEnabled
                  ? "⏰ تأكيد الجدولة"
                  : "📤 نشر الآن"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
