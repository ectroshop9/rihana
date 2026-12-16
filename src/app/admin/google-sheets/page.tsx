"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";

type OrderFieldKey =
  | "order_id" | "customer_name" | "customer_phone" | "wilaya" | "commune"
  | "address" | "product_name" | "quantity" | "total_price" | "order_status"
  | "supplier_status" | "supplier_order_id" | "supplier_note"
  | "notes" | "created_at" | "custom_empty";

interface SheetColumnConfig { id: string; key: OrderFieldKey; label: string; }
interface FieldDefinition { key: OrderFieldKey; title: string; sampleValue: string; }
interface ActivityLogItem { id: string; time: string; text: string; type: "success" | "error" | "info"; }

const ORDER_FIELDS: FieldDefinition[] = [
  { key: "order_id", title: "رقم الطلب", sampleValue: "#ORD-1042" },
  { key: "customer_name", title: "اسم الزبون", sampleValue: "ياسين بن عمر" },
  { key: "customer_phone", title: "رقم الهاتف", sampleValue: "0554 82 19 30" },
  { key: "wilaya", title: "الولاية", sampleValue: "الجزائر" },
  { key: "commune", title: "البلدية", sampleValue: "حسين داي" },
  { key: "address", title: "العنوان الكامل", sampleValue: "حي 20 أوت، عمارة 4" },
  { key: "product_name", title: "المنتج", sampleValue: "ساعة ذكية Series 9" },
  { key: "quantity", title: "الكمية", sampleValue: "2" },
  { key: "total_price", title: "السعر الإجمالي", sampleValue: "7,400 دج" },
  { key: "order_status", title: "حالة الطلب", sampleValue: "مؤكد" },
  { key: "supplier_status", title: "حالة المورد", sampleValue: "PENDING" },
  { key: "supplier_order_id", title: "رقم طلب المورد", sampleValue: "SUP-8841" },
  { key: "supplier_note", title: "ملاحظة المورد", sampleValue: "" },
  { key: "notes", title: "ملاحظات الزبون", sampleValue: "الاتصال بعد 14:00" },
  { key: "created_at", title: "تاريخ الطلب", sampleValue: "2026-12-14 00:21" },
  { key: "custom_empty", title: "عمود مخصص / فارغ", sampleValue: "—" },
];

const DEFAULT_COLUMNS: SheetColumnConfig[] = [
  { id: "col-1", key: "order_id", label: "رقم الطلب" },
  { id: "col-2", key: "customer_name", label: "الاسم الكامل" },
  { id: "col-3", key: "customer_phone", label: "الهاتف" },
  { id: "col-4", key: "wilaya", label: "الولاية" },
  { id: "col-5", key: "commune", label: "البلدية" },
  { id: "col-6", key: "product_name", label: "المنتج" },
  { id: "col-7", key: "quantity", label: "الكمية" },
  { id: "col-8", key: "total_price", label: "المبلغ الإجمالي" },
  { id: "col-9", key: "order_status", label: "الحالة" },
  { id: "col-10", key: "supplier_status", label: "حالة المورد" },
  { id: "col-11", key: "supplier_order_id", label: "رقم طلب المورد" },
  { id: "col-12", key: "supplier_note", label: "ملاحظة المورد" },
];

const PRESET_FULL_CONFIRMATION: Omit<SheetColumnConfig, "id">[] = [
  { key: "order_id", label: "رقم الطلب" },
  { key: "customer_name", label: "الاسم الكامل" },
  { key: "customer_phone", label: "رقم الهاتف" },
  { key: "wilaya", label: "الولاية" },
  { key: "commune", label: "البلدية" },
  { key: "address", label: "العنوان" },
  { key: "product_name", label: "المنتج" },
  { key: "quantity", label: "الكمية" },
  { key: "total_price", label: "المبلغ الإجمالي" },
  { key: "order_status", label: "حالة الطلب" },
  { key: "supplier_status", label: "حالة المورد" },
  { key: "supplier_order_id", label: "رقم طلب المورد" },
  { key: "supplier_note", label: "ملاحظة المورد" },
  { key: "notes", label: "ملاحظات" },
  { key: "created_at", label: "التاريخ" },
];

const PRESET_DELIVERY_COMPACT: Omit<SheetColumnConfig, "id">[] = [
  { key: "order_id", label: "order id" },
  { key: "customer_name", label: "الاسم الكامل" },
  { key: "customer_phone", label: "رقم الهاتف" },
  { key: "wilaya", label: "الولاية" },
  { key: "commune", label: "البلدية" },
  { key: "address", label: "العنوان" },
  { key: "total_price", label: "total" },
];

const FIELD_MAP = ORDER_FIELDS.reduce<Record<OrderFieldKey, FieldDefinition>>(
  (acc, item) => { acc[item.key] = item; return acc; }, {} as Record<OrderFieldKey, FieldDefinition>
);

function createColumnId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `col-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function inferFieldKeyFromLabel(label: string): OrderFieldKey {
  const normalized = label.trim().toLowerCase().replace(/\s+/g, " ");
  if (!normalized) return "custom_empty";

  if (["رقم الطلب", "order id", "order_id", "orderid", "id", "order_number"].includes(normalized)) return "order_id";
  if (["الاسم بالكامل", "الاسم الكامل", "الاسم", "اسم الزبون", "full_name", "fullname", "name", "customer_name", "nom"].includes(normalized)) return "customer_name";
  if (["رقم الهاتف", "الهاتف", "هاتف", "phone", "tel", "mobile", "customer_phone"].includes(normalized)) return "customer_phone";
  if (["الولاية", "ولاية", "الولاية البلدية", "wilaya", "wilaya_commune", "state"].includes(normalized)) return "wilaya";
  if (["البلدية", "بلدية", "commune", "baladiya", "city"].includes(normalized)) return "commune";
  if (["العنوان", "العنوان الكامل", "عنوان", "address", "street", "adresse"].includes(normalized)) return "address";
  if (["المنتج", "المنتجات", "sku", "product_sku", "product", "product_name", "code"].includes(normalized)) return "product_name";
  if (["الكمية", "كمية", "quantity", "quarntity", "qty", "count"].includes(normalized)) return "quantity";
  if (["المبلغ الإجمالي", "السعر الإجمالي", "السعر", "total", "total_price", "totalprice", "price", "amount"].includes(normalized)) return "total_price";
  if (["الحالة", "حالة الطلب", "status", "order_status"].includes(normalized)) return "order_status";
  if (["حالة المورد", "supplier_status", "supplier status"].includes(normalized)) return "supplier_status";
  if (["رقم طلب المورد", "supplier_order_id", "supplier order id"].includes(normalized)) return "supplier_order_id";
  if (["ملاحظة المورد", "ملاحظات المورد", "supplier_note", "supplier note"].includes(normalized)) return "supplier_note";
  if (["ملاحظات", "ملاحظة", "ملاحظات الزبون", "notes", "note", "remark"].includes(normalized)) return "notes";
  if (["التاريخ", "تاريخ الطلب", "date", "created_at", "timestamp"].includes(normalized)) return "created_at";

  return "custom_empty";
}

function normalizeColumns(raw: unknown): SheetColumnConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_COLUMNS;
  return raw.map((item, idx) => {
    if (typeof item === "string") {
      const cleanLabel = item.trim();
      return {
        id: `legacy-${idx}-${createColumnId()}`,
        key: inferFieldKeyFromLabel(cleanLabel),
        label: cleanLabel || `عمود ${idx + 1}`,
      };
    }
    if (item && typeof item === "object") {
      const obj = item as { id?: string; key?: string; label?: string };
      const cleanLabel = typeof obj.label === "string" ? obj.label : "";
      const validKey: OrderFieldKey =
        obj.key && obj.key in FIELD_MAP
          ? (obj.key as OrderFieldKey)
          : inferFieldKeyFromLabel(cleanLabel);
      return {
        id: typeof obj.id === "string" && obj.id ? obj.id : createColumnId(),
        key: validKey,
        label: cleanLabel || FIELD_MAP[validKey].title,
      };
    }
    return null;
  }).filter((c): c is SheetColumnConfig => c !== null);
}

export default function AdminGoogleSheetsPage() {
  const [columns, setColumns] = useState<SheetColumnConfig[]>([]);
  const [savedSnapshot, setSavedSnapshot] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [testingRow, setTestingRow] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<"sample" | "keys">("sample");
  const [activityLog, setActivityLog] = useState<ActivityLogItem[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<"connected" | "disconnected" | "checking">("checking");
  const [banner, setBanner] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const pushLog = useCallback((type: "success" | "error" | "info", text: string) => {
    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    setActivityLog((prev) => [{ id: createColumnId(), time, text, type }, ...prev].slice(0, 5));
  }, []);

  const loadColumns = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/google-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "get_columns" }),
      });
      const data = await res.json();
      if (data.columns) {
        const parsed = normalizeColumns(data.columns);
        setColumns(parsed);
        setSavedSnapshot(JSON.stringify(parsed));
        setConnectionStatus("connected");
        pushLog("info", `تم تحميل ${parsed.length} أعمدة من Google Sheets.`);
      } else {
        setColumns(DEFAULT_COLUMNS);
        setSavedSnapshot(JSON.stringify(DEFAULT_COLUMNS));
        setConnectionStatus("disconnected");
      }
    } catch {
      setColumns(DEFAULT_COLUMNS);
      setSavedSnapshot(JSON.stringify(DEFAULT_COLUMNS));
      setConnectionStatus("disconnected");
    } finally {
      setLoading(false);
    }
  }, [pushLog]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadColumns();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadColumns]);

  const isDirty = useMemo(() => JSON.stringify(columns) !== savedSnapshot, [columns, savedSnapshot]);

  const validationError = useMemo(() => {
    if (columns.length === 0) return "يجب أن يحتوي الجدول على عمود واحد على الأقل.";
    const emptyCol = columns.find((c) => !c.label.trim());
    if (emptyCol) return "يوجد عمود بدون اسم. يرجى إدخال اسم واضح لكل عمود قبل الحفظ.";
    const normalizedLabels = columns.map((c) => c.label.trim().toLowerCase());
    if (new Set(normalizedLabels).size !== normalizedLabels.length) return "توجد أسماء أعمدة مكررة. يُفضل جعل اسم كل عمود فريداً.";
    return null;
  }, [columns]);

  const warnings = useMemo(() => {
    const list: string[] = [];
    const activeKeys = columns.map((c) => c.key).filter((k) => k !== "custom_empty");
    if (new Set(activeKeys).size !== activeKeys.length) {
      list.push("تنبيه: يوجد أكثر من عمود مرتبط بنفس حقل الطلب.");
    }
    const missingEssentials: string[] = [];
    if (!activeKeys.includes("customer_phone")) missingEssentials.push("رقم الهاتف");
    if (!activeKeys.includes("order_id")) missingEssentials.push("رقم الطلب (لمنع التكرار)");
    if (!activeKeys.includes("total_price")) missingEssentials.push("السعر الإجمالي");
    if (!activeKeys.includes("order_status")) missingEssentials.push("حالة الطلب (مطلوبة لالتقاط الطلبات المؤكدة)");
    if (!activeKeys.includes("supplier_status")) missingEssentials.push("حالة المورد (مطلوبة لمنع تكرار الإرسال للمورد)");
    if (missingEssentials.length > 0) {
      list.push(`حقول غير موجودة في الجدول: ${missingEssentials.join("، ")}.`);
    }
    return list;
  }, [columns]);

  const usedKeysSet = useMemo(() => {
    const set = new Set<OrderFieldKey>();
    columns.forEach((c) => {
      if (c.key !== "custom_empty") set.add(c.key);
    });
    return set;
  }, [columns]);

  const handleLabelChange = (id: string, value: string) => {
    setBanner(null);
    setColumns((prev) => prev.map((col) => (col.id === id ? { ...col, label: value } : col)));
  };

  const handleKeyChange = (id: string, nextKey: OrderFieldKey) => {
    setBanner(null);
    setColumns((prev) => prev.map((col) => {
      if (col.id !== id) return col;
      const previousDefaultTitle = FIELD_MAP[col.key]?.title;
      const shouldAutoUpdateLabel = !col.label.trim() || col.label.trim() === previousDefaultTitle;
      return { ...col, key: nextKey, label: shouldAutoUpdateLabel ? FIELD_MAP[nextKey].title : col.label };
    }));
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= columns.length) return;
    setBanner(null);
    setColumns((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleAddColumn = () => {
    setBanner(null);
    setColumns((prev) => [...prev, { id: createColumnId(), key: "notes", label: "ملاحظات" }]);
  };

  const handleDeleteColumn = (id: string) => {
    setBanner(null);
    setConfirmDeleteId(null);
    setColumns((prev) => prev.filter((col) => col.id !== id));
  };

  const applyPreset = (preset: Omit<SheetColumnConfig, "id">[], presetTitle: string) => {
    setConfirmDeleteId(null);
    setColumns(preset.map((item) => ({ ...item, id: createColumnId() })));
    setBanner({ type: "info", text: `تم تطبيق «${presetTitle}». اضغط على «حفظ التغييرات» لاعتماده.` });
  };

  const handleCopyHeaders = async () => {
    const text = columns.map((c) => c.label.trim()).filter(Boolean).join("\t");
    try {
      await navigator.clipboard.writeText(text);
      setBanner({ type: "info", text: "تم نسخ عناوين الأعمدة إلى الحافظة." });
    } catch {
      setBanner({ type: "error", text: "تعذر النسخ إلى الحافظة." });
    }
  };

  const handleSave = async () => {
    if (validationError) { setBanner({ type: "error", text: validationError }); return; }
    setSaving(true);
    setBanner(null);
    setConfirmDeleteId(null);
    const cleanedColumns = columns.map((col) => ({ ...col, label: col.label.trim() }));
    try {
      const res = await fetch("/api/admin/google-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_columns", columns: cleanedColumns }),
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        setColumns(cleanedColumns);
        setSavedSnapshot(JSON.stringify(cleanedColumns));
        setConnectionStatus("connected");
        setBanner({ type: "success", text: "تم حفظ إعدادات الأعمدة بنجاح." });
        pushLog("success", `تم حفظ ${cleanedColumns.length} أعمدة في Google Sheets.`);
      } else {
        const msg = data.message || "تعذر حفظ التغييرات.";
        setBanner({ type: "error", text: msg });
        pushLog("error", `فشل الحفظ: ${msg}`);
      }
    } catch {
      setBanner({ type: "error", text: "حدث خطأ في الشبكة." });
      pushLog("error", "خطأ في الشبكة أثناء حفظ الأعمدة.");
    } finally {
      setSaving(false);
    }
  };

  const handleTestRow = async () => {
    if (validationError) { setBanner({ type: "error", text: validationError }); return; }
    if (isDirty) {
      setBanner({ type: "info", text: "احفظ التغييرات أولاً قبل إرسال السطر التجريبي حتى يطابق ترتيب الأعمدة في الشيت." });
      return;
    }
    setTestingRow(true);
    setBanner(null);
    const samplePayload: Record<string, string> = {};
    columns.forEach((col) => { samplePayload[col.label.trim()] = FIELD_MAP[col.key]?.sampleValue ?? "—"; });
    try {
      const res = await fetch("/api/admin/google-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_row", sampleRow: samplePayload }),
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        setConnectionStatus("connected");
        setBanner({ type: "success", text: "تم إرسال سطر تجريبي بنجاح إلى Google Sheets." });
        pushLog("success", "تم إرسال سطر تجريبي إلى الجدول.");
      } else {
        const msg = data.message || "فشل إرسال السطر التجريبي.";
        setBanner({ type: "error", text: msg });
        pushLog("error", `فشل السطر التجريبي: ${msg}`);
      }
    } catch {
      setBanner({ type: "error", text: "تعذر الاتصال بالخادم." });
      pushLog("error", "تعذر الاتصال بالخادم لإرسال سطر تجريبي.");
    } finally {
      setTestingRow(false);
    }
  };

  const isBusy = saving || testingRow;

  if (loading) return <div style={{ padding: "40px", textAlign: "center", color: "#2f101e" }}>جاري تحميل إعدادات Google Sheets...</div>;

  return (
    <div dir="rtl" style={{ color: "#2f101e", display: "flex", flexDirection: "column", gap: "24px" }}>

      {/* رأس الصفحة */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "20px", border: "1px solid #e8cba6", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <h1 style={{ fontSize: "1.3rem", fontWeight: 800 }}>إدارة Google Sheets وتأكيد الطلبات</h1>
            <span style={{ padding: "6px 12px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 800, background: connectionStatus === "connected" ? "#d4f5d4" : connectionStatus === "disconnected" ? "#ffd4d4" : "#fff3c4", color: connectionStatus === "connected" ? "#236b23" : connectionStatus === "disconnected" ? "#992222" : "#856404" }}>
              {connectionStatus === "connected" ? "🟢 متصل" : connectionStatus === "disconnected" ? "🔴 غير متصل" : "🟡 جاري الفحص"}
            </span>
          </div>
          <p style={{ fontSize: "0.85rem", color: "#6c4654", marginTop: "4px" }}>حدد أعمدة الجدول، اربط كل عمود بحقل الطلب الصحيح، واختبر الإرسال قبل الاعتماد.</p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleCopyHeaders}
            disabled={isBusy || columns.length === 0}
            style={{ background: "#fff", border: "1px solid #d9c2a6", color: "#4a1c2e", padding: "10px 14px", borderRadius: "10px", fontSize: "0.8rem", fontWeight: 700, cursor: isBusy ? "not-allowed" : "pointer" }}
          >
            نسخ العناوين
          </button>
          <button
            type="button"
            onClick={handleTestRow}
            disabled={isBusy || isDirty}
            title={isDirty ? "احفظ التغييرات أولاً" : "إرسال سطر تجريبي"}
            style={{ background: "#f7ece0", border: "1px solid #4a1c2e", color: "#4a1c2e", padding: "10px 16px", borderRadius: "10px", fontSize: "0.85rem", fontWeight: 800, cursor: isBusy || isDirty ? "not-allowed" : "pointer", opacity: isBusy || isDirty ? 0.5 : 1 }}
          >
            {testingRow ? "جاري الإرسال التجريبي..." : "إرسال سطر تجريبي (Test Row)"}
          </button>
        </div>
      </div>

      {/* التنبيهات */}
      {banner && (
        <div style={{ padding: "12px 16px", borderRadius: "10px", fontSize: "0.9rem", fontWeight: 700, background: banner.type === "success" ? "#e6f9e6" : banner.type === "error" ? "#ffe6e6" : "#fff8dc", color: banner.type === "success" ? "#1f631f" : banner.type === "error" ? "#961e1e" : "#7a5b00", border: `1px solid ${banner.type === "success" ? "#9ad89a" : banner.type === "error" ? "#f0a3a3" : "#e6cf8a"}` }}>
          {banner.text}
        </div>
      )}

      {isDirty && !banner && (
        <div style={{ padding: "12px 16px", borderRadius: "10px", fontSize: "0.85rem", fontWeight: 700, background: "#fff8dc", color: "#7a5b00", border: "1px solid #e6cf8a" }}>
          لديك تعديلات غير محفوظة. اضغط على «حفظ التغييرات» لتطبيقها.
        </div>
      )}

      {/* تنبيهات فحص جاهزية الجدول */}
      {warnings.length > 0 && (
        <div style={{ padding: "12px 16px", borderRadius: "10px", fontSize: "0.8rem", fontWeight: 700, background: "#fffbf0", color: "#8a5a00", border: "1px solid #eed296", display: "flex", flexDirection: "column", gap: "4px" }}>
          {warnings.map((w, idx) => (
            <div key={idx}>⚠️ {w}</div>
          ))}
        </div>
      )}

      {/* معاينة الجدول */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "20px", border: "1px solid #e8cba6" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 800 }}>📊 معاينة مباشرة للجدول ({columns.length} أعمدة)</h2>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              onClick={() => setPreviewMode("sample")}
              style={{ padding: "5px 10px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer", border: "1px solid #d9c2a6", background: previewMode === "sample" ? "#4a1c2e" : "#fff", color: previewMode === "sample" ? "#fff" : "#4a1c2e" }}
            >
              بيانات تجريبية
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("keys")}
              style={{ padding: "5px 10px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer", border: "1px solid #d9c2a6", background: previewMode === "keys" ? "#4a1c2e" : "#fff", color: previewMode === "keys" ? "#fff" : "#4a1c2e" }}
            >
              المفاتيح البرمجية
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto", border: "1px solid #e2cbb0", borderRadius: "10px", background: "#fff" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem", textAlign: "right" }}>
            <thead>
              <tr style={{ background: "#4a1c2e", color: "#fff" }}>
                {columns.map((col, idx) => (
                  <th key={col.id} style={{ padding: "10px", border: "1px solid #5d263b", whiteSpace: "nowrap" }}>
                    <div>{col.label.trim() || `عمود ${idx + 1}`}</div>
                    <div style={{ fontSize: "0.65rem", fontWeight: 400, color: "#f3d8c4" }}>{FIELD_MAP[col.key]?.title}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr style={{ background: "#fff" }}>
                {columns.map((col) => (
                  <td key={col.id} style={{ padding: "10px", border: "1px solid #efe2d2", whiteSpace: "nowrap", fontFamily: previewMode === "keys" ? "monospace" : "inherit", color: previewMode === "keys" ? "#6c4654" : "#2f101e" }}>
                    {previewMode === "sample" ? (FIELD_MAP[col.key]?.sampleValue ?? "—") : col.key}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* إدارة الأعمدة */}
      <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "20px", border: "1px solid #e8cba6" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 800 }}>✏️ تعديل الأعمدة وربط الحقول</h2>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => applyPreset(PRESET_FULL_CONFIRMATION, "قالب تأكيد الطلبات الكامل")}
              disabled={isBusy}
              style={{ background: "#fff", border: "1px solid #e2cbb0", color: "#4a1c2e", padding: "6px 10px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
            >
              قالب التأكيد الكامل
            </button>
            <button
              type="button"
              onClick={() => applyPreset(PRESET_DELIVERY_COMPACT, "قالب التوصيل السريع")}
              disabled={isBusy}
              style={{ background: "#fff", border: "1px solid #e2cbb0", color: "#4a1c2e", padding: "6px 10px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
            >
              قالب التوصيل
            </button>
            <button
              type="button"
              onClick={() => applyPreset(DEFAULT_COLUMNS, "الوضع الافتراضي")}
              disabled={isBusy}
              style={{ background: "#fff", border: "1px solid #e2cbb0", color: "#6c4654", padding: "6px 10px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
            >
              استعادة الافتراضي
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {columns.map((col, index) => {
            const isEmptyLabel = !col.label.trim();
            const isConfirmingDelete = confirmDeleteId === col.id;

            return (
              <div
                key={col.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  background: isEmptyLabel ? "#fff5f5" : "#fff",
                  border: `1px solid ${isEmptyLabel ? "#e58e8e" : "#ead7c0"}`,
                  borderRadius: "10px",
                  padding: "10px",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ width: "28px", height: "28px", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd", borderRadius: "6px", fontWeight: 800, fontSize: "0.8rem" }}>{index + 1}</span>

                <div style={{ flex: 2, minWidth: "150px" }}>
                  <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "#6c4654", marginBottom: "4px" }}>اسم العمود</label>
                  <input
                    type="text"
                    value={col.label}
                    disabled={isBusy}
                    onChange={(e) => handleLabelChange(col.id, e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: `1px solid ${isEmptyLabel ? "#d9534f" : "#d9c2a6"}`, fontSize: "0.85rem", fontWeight: 700 }}
                  />
                </div>

                <div style={{ flex: 2, minWidth: "150px" }}>
                  <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "#6c4654", marginBottom: "4px" }}>حقل الطلب المرتبط</label>
                  <select
                    value={col.key}
                    disabled={isBusy}
                    onChange={(e) => handleKeyChange(col.id, e.target.value as OrderFieldKey)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #d9c2a6", fontSize: "0.85rem", fontWeight: 700 }}
                  >
                    {ORDER_FIELDS.map((f) => {
                      const alreadyUsed = f.key !== "custom_empty" && f.key !== col.key && usedKeysSet.has(f.key);
                      return (
                        <option key={f.key} value={f.key}>
                          {f.title} ({f.key}){alreadyUsed ? " - مُستخدم" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div style={{ display: "flex", gap: "6px", alignItems: "flex-end", paddingBottom: "2px" }}>
                  <button type="button" onClick={() => handleMove(index, "up")} disabled={isBusy || index === 0} style={{ padding: "8px 10px", background: "#f5eadd", border: "1px solid #dec8ae", borderRadius: "6px", cursor: isBusy || index === 0 ? "not-allowed" : "pointer", opacity: isBusy || index === 0 ? 0.4 : 1 }}>↑</button>
                  <button type="button" onClick={() => handleMove(index, "down")} disabled={isBusy || index === columns.length - 1} style={{ padding: "8px 10px", background: "#f5eadd", border: "1px solid #dec8ae", borderRadius: "6px", cursor: isBusy || index === columns.length - 1 ? "not-allowed" : "pointer", opacity: isBusy || index === columns.length - 1 ? 0.4 : 1 }}>↓</button>

                  {!isConfirmingDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(col.id)}
                      disabled={isBusy}
                      style={{ padding: "8px 12px", background: "#b33939", color: "#fff", border: "none", borderRadius: "6px", cursor: isBusy ? "not-allowed" : "pointer", fontWeight: 700, fontSize: "0.8rem", opacity: isBusy ? 0.5 : 1 }}
                    >
                      حذف
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDeleteColumn(col.id)}
                        disabled={isBusy}
                        style={{ padding: "8px 10px", background: "#7f1d1d", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 800, fontSize: "0.75rem" }}
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isBusy}
                        style={{ padding: "8px 10px", background: "#eee", color: "#2f101e", border: "1px solid #ccc", borderRadius: "6px", cursor: "pointer", fontWeight: 700, fontSize: "0.75rem" }}
                      >
                        إلغاء
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* رسالة خطأ التحقق المباشرة */}
        {validationError && (
          <div style={{ marginTop: "14px", padding: "10px 14px", borderRadius: "8px", background: "#ffe6e6", color: "#961e1e", border: "1px solid #f0a3a3", fontSize: "0.85rem", fontWeight: 700 }}>
            ⛔ {validationError}
          </div>
        )}

        <div style={{ display: "flex", gap: "12px", marginTop: "20px", flexWrap: "wrap" }}>
          <button type="button" onClick={handleAddColumn} disabled={isBusy} style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", border: "none", fontWeight: 800, cursor: isBusy ? "not-allowed" : "pointer", opacity: isBusy ? 0.5 : 1 }}>
            + إضافة عمود
          </button>
          <button type="button" onClick={handleSave} disabled={isBusy || Boolean(validationError)} style={{ flex: 1, minWidth: "200px", background: isDirty ? "#237a23" : "#2a7a2a", color: "#fff", padding: "12px", borderRadius: "8px", border: "none", fontWeight: 800, cursor: isBusy || validationError ? "not-allowed" : "pointer", fontSize: "1rem", opacity: isBusy || validationError ? 0.5 : 1 }}>
            {saving ? "جاري الحفظ..." : isDirty ? "حفظ التغييرات *" : "حفظ التغييرات"}
          </button>
        </div>
      </div>

      {/* سجل آخر العمليات في الجلسة */}
      {activityLog.length > 0 && (
        <div style={{ background: "#fffaf3", borderRadius: "16px", padding: "16px 20px", border: "1px solid #e8cba6" }}>
          <h3 style={{ fontSize: "0.9rem", fontWeight: 800, marginBottom: "10px" }}>🕒 سجل العمليات الأخيرة</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.8rem" }}>
            {activityLog.map((item) => (
              <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", background: "#fff", borderRadius: "6px", border: "1px solid #efe2d2", color: item.type === "error" ? "#961e1e" : item.type === "success" ? "#1f631f" : "#2f101e" }}>
                <span>{item.text}</span>
                <span style={{ fontSize: "0.72rem", color: "#6c4654", fontFamily: "monospace" }}>{item.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}