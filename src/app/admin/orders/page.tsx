"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  wilaya_name: string;
  company_name: string;
  delivery_type: string;
  address: string;
  total: number;
  status: string;
  created_at: string;
}

interface OrderItem {
  product_name: string;
  price_at_time: number;
  qty: number;
}

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "قيد الانتظار",
  confirmed: "مؤكد",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  cancelled: "ملغى",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "#fff3c4",
  confirmed: "#d4e8ff",
  shipped: "#e0d4ff",
  delivered: "#d4f5d4",
  cancelled: "#ffd4d4",
};

const STATUS_TEXT_COLORS: Record<string, string> = {
  pending: "#8a6d00",
  confirmed: "#1a5a9a",
  shipped: "#5a1a9a",
  delivered: "#2a7a2a",
  cancelled: "#a33",
};

function formatOrderDate(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("ar-DZ", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<string>("confirmed");
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  const isAnyBulkRunning = bulkUpdating || bulkDeleting;

  const showToast = useCallback((text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) throw new Error("فشل تحميل قائمة الطلبات");
      const data = await res.json();
      setOrders((data.orders || []) as Order[]);
    } catch {
      showToast("تعذر جلب الطلبات، حاول التحديث مرة أخرى.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  useEffect(() => {
    const hasModal = Boolean(selectedOrder || confirmDialog);
    if (!hasModal) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmDialog && !confirmBusy) {
        setConfirmDialog(null);
      } else if (selectedOrder) {
        setSelectedOrder(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedOrder, confirmDialog, confirmBusy]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    for (const key of Object.keys(STATUS_LABELS)) {
      counts[key] = 0;
    }
    for (const order of orders) {
      counts[order.status] = (counts[order.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      const deliveryLabel = order.delivery_type === "home" ? "للمنزل home" : "للمكتب desk";
      return (
        String(order.order_number).toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.wilaya_name.toLowerCase().includes(q) ||
        (order.company_name || "").toLowerCase().includes(q) ||
        deliveryLabel.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const allFilteredSelected =
    filteredOrders.length > 0 && filteredOrders.every((o) => selectedIds.includes(o.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredOrders.map((o) => o.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredOrders.map((o) => o.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const commitSingleStatus = useCallback(
    async (id: string, orderNumber: string, nextStatus: string) => {
      setUpdatingId(id);
      try {
        const res = await fetch(`/api/admin/orders/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) throw new Error("فشل تحديث الحالة");

        setOrders((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
        );
        setSelectedOrder((prev) =>
          prev && prev.id === id ? { ...prev, status: nextStatus } : prev
        );
        showToast(
          `تم تحديث الطلب #${orderNumber} إلى "${STATUS_LABELS[nextStatus] ?? nextStatus}"`
        );
      } catch {
        showToast("حدث خطأ أثناء تحديث حالة الطلب.", "error");
      } finally {
        setUpdatingId(null);
      }
    },
    [showToast]
  );

  const handleStatusChange = (order: Order, nextStatus: string) => {
    if (order.status === nextStatus) return;

    if (nextStatus === "cancelled") {
      setConfirmDialog({
        title: "تأكيد إلغاء الطلب",
        message: `هل تريد تغيير حالة الطلب #${order.order_number} (${order.customer_name}) إلى "ملغى"؟`,
        confirmLabel: "نعم، إلغاء الطلب",
        danger: true,
        onConfirm: async () => {
          await commitSingleStatus(order.id, order.order_number, nextStatus);
        },
      });
      return;
    }

    void commitSingleStatus(order.id, order.order_number, nextStatus);
  };

  const commitBulkStatus = async () => {
    if (selectedIds.length === 0 || isAnyBulkRunning) return;

    setBulkUpdating(true);
    const idsToUpdate = [...selectedIds];
    const succeededIds: string[] = [];

    try {
      await Promise.all(
        idsToUpdate.map(async (id) => {
          const res = await fetch(`/api/admin/orders/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: bulkStatus }),
          });
          if (res.ok) succeededIds.push(id);
        })
      );

      if (succeededIds.length > 0) {
        const okSet = new Set(succeededIds);
        setOrders((prev) =>
          prev.map((item) => (okSet.has(item.id) ? { ...item, status: bulkStatus } : item))
        );
        setSelectedOrder((prev) =>
          prev && okSet.has(prev.id) ? { ...prev, status: bulkStatus } : prev
        );
        setSelectedIds((prev) => prev.filter((id) => !okSet.has(id)));
        showToast(
          `تم تحديث ${succeededIds.length} طلب إلى "${STATUS_LABELS[bulkStatus] ?? bulkStatus}"`
        );
      }

      if (succeededIds.length < idsToUpdate.length) {
        showToast("تعذر تحديث بعض الطلبات المحددة.", "error");
      }
    } catch {
      showToast("حدث خطأ أثناء التحديث الجماعي.", "error");
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleBulkStatusClick = () => {
    if (selectedIds.length === 0 || isAnyBulkRunning) return;
    if (bulkStatus === "cancelled") {
      setConfirmDialog({
        title: "تأكيد الإلغاء الجماعي",
        message: `هل أنت متأكد من تحويل ${selectedIds.length} طلبات محددة إلى "ملغى"؟`,
        confirmLabel: "تأكيد الإلغاء",
        danger: true,
        onConfirm: commitBulkStatus,
      });
      return;
    }
    void commitBulkStatus();
  };

  const commitSingleDelete = async (order: Order) => {
    setDeletingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("فشل حذف الطلب");

      setOrders((prev) => prev.filter((item) => item.id !== order.id));
      setSelectedIds((prev) => prev.filter((id) => id !== order.id));
      setSelectedOrder((prev) => (prev?.id === order.id ? null : prev));
      showToast(`تم حذف الطلب #${order.order_number}`);
    } catch {
      showToast("تعذر حذف الطلب من الخادم.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const requestSingleDelete = (order: Order) => {
    setConfirmDialog({
      title: "حذف الطلب نهائياً",
      message: `سيتم حذف الطلب #${order.order_number} (${order.customer_name}) وعناصره نهائياً. لا يمكن التراجع عن هذه العملية.`,
      confirmLabel: "حذف نهائي",
      danger: true,
      onConfirm: async () => {
        await commitSingleDelete(order);
      },
    });
  };

  const commitBulkDelete = async () => {
    if (selectedIds.length === 0 || isAnyBulkRunning) return;

    setBulkDeleting(true);
    const idsToDelete = [...selectedIds];
    const deletedIds: string[] = [];

    try {
      await Promise.all(
        idsToDelete.map(async (id) => {
          const res = await fetch(`/api/admin/orders/${id}`, {
            method: "DELETE",
          });
          if (res.ok) deletedIds.push(id);
        })
      );

      if (deletedIds.length > 0) {
        const deletedSet = new Set(deletedIds);
        setOrders((prev) => prev.filter((item) => !deletedSet.has(item.id)));
        setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
        setSelectedOrder((prev) => (prev && deletedSet.has(prev.id) ? null : prev));
        showToast(`تم حذف ${deletedIds.length} ${deletedIds.length === 1 ? "طلب" : "طلبات"} بنجاح`);
      }

      if (deletedIds.length < idsToDelete.length) {
        showToast("تعذر حذف بعض الطلبات المحددة.", "error");
      }
    } catch {
      showToast("حدث خطأ أثناء الحذف الجماعي.", "error");
    } finally {
      setBulkDeleting(false);
    }
  };

  const requestBulkDelete = () => {
    if (selectedIds.length === 0 || isAnyBulkRunning) return;
    const count = selectedIds.length;
    setConfirmDialog({
      title: "حذف الطلبات المحددة",
      message: `هل أنت متأكد من حذف ${count} ${
        count === 1 ? "طلب محدد" : "طلبات محددة"
      } نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`,
      confirmLabel: `حذف (${count})`,
      danger: true,
      onConfirm: commitBulkDelete,
    });
  };

  const runConfirmAction = async () => {
    if (!confirmDialog || confirmBusy) return;
    setConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const viewDetails = async (order: Order) => {
    setSelectedOrder(order);
    setOrderItems([]);
    setLoadingItems(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/items`);
      const data = await res.json();
      setOrderItems(data.items || []);
    } catch {
      setOrderItems([]);
    } finally {
      setLoadingItems(false);
    }
  };

  const copyPhone = async (order: Order) => {
    try {
      await navigator.clipboard.writeText(order.phone);
      setCopiedId(order.id);
      showToast(`تم نسخ الرقم ${order.phone}`);
      setTimeout(() => setCopiedId((prev) => (prev === order.id ? null : prev)), 1500);
    } catch {
      showToast("تعذر الوصول إلى الحافظة.", "error");
    }
  };

  const exportCsv = () => {
    const headers = [
      "رقم الطلب",
      "العميل",
      "الهاتف",
      "الولاية",
      "شركة التوصيل",
      "نوع التوصيل",
      "العنوان",
      "الإجمالي (دج)",
      "الحالة",
      "تاريخ الإنشاء",
    ];

    const rows = filteredOrders.map((o) => [
      o.order_number,
      o.customer_name,
      o.phone,
      o.wilaya_name,
      o.company_name || "",
      o.delivery_type === "home" ? "للمنزل" : "للمكتب",
      o.address || "",
      o.total,
      STATUS_LABELS[o.status] ?? o.status,
      formatOrderDate(o.created_at),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute("download", `orders-${stamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`تم تصدير ${filteredOrders.length} طلب إلى ملف CSV`);
  };

  const printOrderReceipt = (order: Order, items: OrderItem[]) => {
    const printWin = window.open("", "_blank", "width=600,height=750");
    if (!printWin) return;

    const itemsRows =
      items.length === 0
        ? `<tr><td colspan="3" style="padding:8px;text-align:center;color:#666;">لا توجد منتجات</td></tr>`
        : items
            .map(
              (item) => `
              <tr>
                <td style="padding:8px;border-bottom:1px solid #eee;">${item.product_name}</td>
                <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${item.qty}</td>
                <td style="padding:8px;border-bottom:1px solid #eee;text-align:left;">${(
                  item.price_at_time * item.qty
                ).toLocaleString("fr-DZ")} دج</td>
              </tr>`
            )
            .join("");

    printWin.document.write(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <title>إيصال الطلب #${order.order_number}</title>
        <style>
          body { font-family: Tahoma, Arial, sans-serif; padding: 24px; color: #222; }
          h1 { font-size: 20px; margin-bottom: 12px; border-bottom: 2px solid #4a1c2e; padding-bottom: 8px; }
          .meta p { margin: 6px 0; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px; }
          th { background: #f4ece1; text-align: right; padding: 8px; border-bottom: 1px solid #ccc; }
          .total { margin-top: 16px; font-size: 16px; font-weight: bold; text-align: left; }
        </style>
      </head>
      <body>
        <h1>بطاقة تجهيز الطلب #${order.order_number}</h1>
        <div class="meta">
          <p><strong>التاريخ:</strong> ${formatOrderDate(order.created_at)}</p>
          <p><strong>العميل:</strong> ${order.customer_name}</p>
          <p><strong>الهاتف:</strong> ${order.phone}</p>
          <p><strong>الولاية:</strong> ${order.wilaya_name}</p>
          <p><strong>التوصيل:</strong> ${order.company_name} — ${
            order.delivery_type === "home" ? "للمنزل" : "للمكتب"
          }</p>
          <p><strong>العنوان:</strong> ${order.address || "—"}</p>
          <p><strong>الحالة:</strong> ${STATUS_LABELS[order.status] ?? order.status}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>المنتج</th>
              <th style="text-align:center;">الكمية</th>
              <th style="text-align:left;">المجموع</th>
            </tr>
          </thead>
          <tbody>${itemsRows}</tbody>
        </table>
        <div class="total">الإجمالي الكلي: ${order.total.toLocaleString("fr-DZ")} دج</div>
        <script>window.onload = function () { window.print(); };</script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  if (loading) {
    return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;
  }

  return (
    <div style={{ paddingBottom: selectedIds.length > 0 ? "76px" : "24px" }}>
      {/* رأس الصفحة */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#2f101e", margin: 0 }}>
            الطلبات ({filteredOrders.length} من {orders.length})
          </h1>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredOrders.length === 0}
            style={{
              background: "#4a1c2e",
              color: "#fffaf3",
              padding: "8px 14px",
              borderRadius: "10px",
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: filteredOrders.length === 0 ? "not-allowed" : "pointer",
              opacity: filteredOrders.length === 0 ? 0.55 : 1,
            }}
          >
            تصدير CSV
          </button>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadOrders();
            }}
            style={{
              background: "#fffaf3",
              border: "1px solid #d8b48a",
              color: "#2f101e",
              padding: "8px 14px",
              borderRadius: "10px",
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            تحديث
          </button>
        </div>
      </div>

      {/* البحث وأزرار الفلترة المتوافقة مع اللمس */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "14px" }}>
        <div style={{ position: "relative" }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث برقم الطلب، الاسم، الهاتف، الولاية، أو شركة التوصيل..."
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "11px 14px",
              paddingLeft: searchQuery ? "38px" : "14px",
              borderRadius: "12px",
              border: "1px solid #d8b48a",
              background: "#fffaf3",
              color: "#2f101e",
              fontSize: "0.9rem",
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="مسح البحث"
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "#e8cba6",
                color: "#2f101e",
                borderRadius: "50%",
                width: "22px",
                height: "22px",
                fontSize: "0.75rem",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          )}
        </div>

        <div
          style={{
            display: "flex",
            gap: "6px",
            overflowX: "auto",
            paddingBottom: "4px",
            WebkitOverflowScrolling: "touch",
          }}
        >
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            style={{
              flexShrink: 0,
              padding: "8px 12px",
              borderRadius: "10px",
              border: "1px solid #4a1c2e",
              background: statusFilter === "all" ? "#4a1c2e" : "#fffaf3",
              color: statusFilter === "all" ? "#fffaf3" : "#2f101e",
              fontSize: "0.8rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            الكل ({statusCounts.all ?? 0})
          </button>

          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              style={{
                flexShrink: 0,
                padding: "8px 12px",
                borderRadius: "10px",
                border: "1px solid #d8b48a",
                background: statusFilter === key ? STATUS_COLORS[key] : "#fffaf3",
                color: statusFilter === key ? STATUS_TEXT_COLORS[key] : "#2f101e",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {label} ({statusCounts[key] ?? 0})
            </button>
          ))}
        </div>

        {/* شريط تحديد الكل السريع على الهاتف */}
        {isMobile && filteredOrders.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "#f9eedf",
              padding: "8px 12px",
              borderRadius: "10px",
              fontSize: "0.82rem",
              color: "#2f101e",
            }}
          >
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAllFiltered}
                style={{ width: "17px", height: "17px", cursor: "pointer" }}
              />
              تحديد الكل ({filteredOrders.length})
            </label>
            {selectedIds.length > 0 && (
              <span style={{ fontWeight: 700, color: "#4a1c2e" }}>
                محدد: {selectedIds.length}
              </span>
            )}
          </div>
        )}
      </div>

      {/* المحتوى الرئيسي: بطاقات على الهاتف / جدول نظيف على الحاسوب */}
      {filteredOrders.length === 0 ? (
        <div
          style={{
            background: "#fffaf3",
            padding: "40px 20px",
            borderRadius: "16px",
            textAlign: "center",
            color: "#6c4654",
          }}
        >
          لا توجد طلبات مطابقة للبحث أو الفلتر الحالي
        </div>
      ) : isMobile ? (
        /* عرض البطاقات للهاتف */
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredOrders.map((order) => {
            const isSelected = selectedIds.includes(order.id);
            const isBusy =
              updatingId === order.id || deletingId === order.id || isAnyBulkRunning;

            return (
              <div
                key={order.id}
                style={{
                  background: isSelected ? "#fdf3e3" : "#fffaf3",
                  border: isSelected ? "1.5px solid #4a1c2e" : "1px solid #e8cba6",
                  borderRadius: "14px",
                  padding: "14px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                  color: "#2f101e",
                }}
              >
                {/* رأس البطاقة: التحديد + رقم الطلب + الحالة */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                    marginBottom: "10px",
                  }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectOne(order.id)}
                      aria-label={`تحديد الطلب #${order.order_number}`}
                      style={{ width: "18px", height: "18px", cursor: "pointer" }}
                    />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                        #{order.order_number}
                      </div>
                      <div style={{ fontSize: "0.73rem", color: "#6c4654" }}>
                        {formatOrderDate(order.created_at)}
                      </div>
                    </div>
                  </label>

                  <select
                    value={order.status}
                    disabled={isBusy}
                    onChange={(e) => handleStatusChange(order, e.target.value)}
                    style={{
                      padding: "7px 10px",
                      borderRadius: "9px",
                      border: "1px solid #d5c2aa",
                      background: STATUS_COLORS[order.status],
                      color: STATUS_TEXT_COLORS[order.status],
                      fontWeight: 700,
                      fontSize: "0.8rem",
                      cursor: isBusy ? "wait" : "pointer",
                      opacity: isBusy ? 0.65 : 1,
                    }}
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* بيانات العميل والتوصيل */}
                <div style={{ fontSize: "0.86rem", lineHeight: 1.65, marginBottom: "10px" }}>
                  <div style={{ fontWeight: 700 }}>{order.customer_name}</div>
                  <div style={{ color: "#6c4654", fontSize: "0.82rem" }}>
                    {order.wilaya_name} • {order.company_name || "—"} (
                    {order.delivery_type === "home" ? "للمنزل" : "للمكتب"})
                  </div>
                </div>

                {/* الهاتف + نسخ + اتصال مباشر */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    background: "#f9eedf",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    marginBottom: "12px",
                    gap: "8px",
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: "0.88rem", direction: "ltr" }}>
                    {order.phone}
                  </span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <a
                      href={`tel:${order.phone}`}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "7px",
                        background: "#d4f5d4",
                        color: "#1f661f",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        textDecoration: "none",
                      }}
                    >
                      اتصال
                    </a>
                    <button
                      type="button"
                      onClick={() => void copyPhone(order)}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "7px",
                        border: "1px solid #d8b48a",
                        background: "#fffaf3",
                        color: "#2f101e",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {copiedId === order.id ? "تم النسخ" : "نسخ"}
                    </button>
                  </div>
                </div>

                {/* ذيل البطاقة: الإجمالي + زر التفاصيل */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderTop: "1px solid #eed9bc",
                    paddingTop: "10px",
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                    {order.total.toLocaleString("fr-DZ")} دج
                  </div>

                  <button
                    type="button"
                    onClick={() => void viewDetails(order)}
                    style={{
                      background: "#4a1c2e",
                      color: "#fffaf3",
                      padding: "8px 16px",
                      borderRadius: "8px",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    التفاصيل
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* عرض الجدول النظيف لسطح المكتب */
        <div
          style={{
            background: "#fffaf3",
            borderRadius: "16px",
            overflow: "hidden",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.85rem",
                color: "#2f101e",
              }}
            >
              <thead>
                <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                  <th style={{ padding: "12px", textAlign: "center", width: "38px" }}>
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      aria-label="تحديد كل الطلبات الظاهرة"
                      style={{ cursor: "pointer" }}
                    />
                  </th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الطلب</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>العميل</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الهاتف</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الولاية / التوصيل</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الإجمالي</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الحالة</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const isSelected = selectedIds.includes(order.id);
                  const isBusy =
                    updatingId === order.id || deletingId === order.id || isAnyBulkRunning;

                  return (
                    <tr
                      key={order.id}
                      style={{
                        borderBottom: "1px solid #e8cba6",
                        background: isSelected ? "#fdf3e3" : "transparent",
                      }}
                    >
                      <td style={{ padding: "12px", textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(order.id)}
                          aria-label={`تحديد الطلب #${order.order_number}`}
                          style={{ cursor: "pointer" }}
                        />
                      </td>
                      <td style={{ padding: "12px" }}>
                        <div style={{ fontWeight: 700 }}>#{order.order_number}</div>
                        <div style={{ fontSize: "0.73rem", color: "#6c4654" }}>
                          {formatOrderDate(order.created_at)}
                        </div>
                      </td>
                      <td style={{ padding: "12px", fontWeight: 600 }}>{order.customer_name}</td>
                      <td style={{ padding: "12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ direction: "ltr" }}>{order.phone}</span>
                          <button
                            type="button"
                            onClick={() => void copyPhone(order)}
                            style={{
                              padding: "2px 7px",
                              borderRadius: "5px",
                              border: "1px solid #d8b48a",
                              background: "#f9eedf",
                              color: "#2f101e",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            {copiedId === order.id ? "تم" : "نسخ"}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: "12px" }}>
                        <div>{order.wilaya_name}</div>
                        <div style={{ fontSize: "0.74rem", color: "#6c4654" }}>
                          {order.company_name || "—"} •{" "}
                          {order.delivery_type === "home" ? "للمنزل" : "للمكتب"}
                        </div>
                      </td>
                      <td style={{ padding: "12px", fontWeight: 700 }}>
                        {order.total.toLocaleString("fr-DZ")} دج
                      </td>
                      <td style={{ padding: "12px" }}>
                        <select
                          value={order.status}
                          disabled={isBusy}
                          onChange={(e) => handleStatusChange(order, e.target.value)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "8px",
                            border: "1px solid #ddd",
                            background: STATUS_COLORS[order.status],
                            color: STATUS_TEXT_COLORS[order.status],
                            fontWeight: 700,
                            fontSize: "0.8rem",
                            cursor: isBusy ? "wait" : "pointer",
                            opacity: isBusy ? 0.65 : 1,
                          }}
                        >
                          {Object.entries(STATUS_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: "12px" }}>
                        <button
                          type="button"
                          onClick={() => void viewDetails(order)}
                          style={{
                            background: "#4a1c2e",
                            color: "#fff",
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          عرض
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* شريط الإجراءات الجماعية العائم أسفل الشاشة (سهل الوصول بالإبهام على الهاتف) */}
      {selectedIds.length > 0 && (
        <div
          style={{
            position: "fixed",
            bottom: "14px",
            left: "14px",
            right: "14px",
            zIndex: 90,
            maxWidth: "820px",
            margin: "0 auto",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            background: "#2f101e",
            color: "#fffaf3",
            borderRadius: "14px",
            padding: "11px 14px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.28)",
            fontSize: "0.83rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span>
              محدد: <strong>{selectedIds.length}</strong>
            </span>
            <button
              type="button"
              disabled={isAnyBulkRunning}
              onClick={() => setSelectedIds([])}
              style={{
                background: "rgba(255,255,255,0.14)",
                color: "#fffaf3",
                padding: "4px 9px",
                borderRadius: "6px",
                fontSize: "0.75rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              إلغاء
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            <select
              value={bulkStatus}
              disabled={isAnyBulkRunning}
              onChange={(e) => setBulkStatus(e.target.value)}
              style={{
                padding: "7px 10px",
                borderRadius: "8px",
                border: "none",
                background: "#fffaf3",
                color: "#2f101e",
                fontWeight: 700,
                fontSize: "0.8rem",
              }}
            >
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={isAnyBulkRunning}
              onClick={handleBulkStatusClick}
              style={{
                background: "#d8b48a",
                color: "#2f101e",
                padding: "7px 12px",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 800,
                cursor: isAnyBulkRunning ? "wait" : "pointer",
                opacity: isAnyBulkRunning ? 0.65 : 1,
              }}
            >
              {bulkUpdating ? "جاري التحديث..." : "تطبيق"}
            </button>

            <button
              type="button"
              disabled={isAnyBulkRunning}
              onClick={requestBulkDelete}
              style={{
                background: "#dc2626",
                color: "#fff",
                padding: "7px 12px",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: isAnyBulkRunning ? "wait" : "pointer",
                opacity: isAnyBulkRunning ? 0.65 : 1,
              }}
            >
              {bulkDeleting ? "جاري الحذف..." : `حذف (${selectedIds.length})`}
            </button>
          </div>
        </div>
      )}

      {/* نافذة تفاصيل الطلب والطباعة والحذف الآمن */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            zIndex: 100,
            display: "flex",
            alignItems: isMobile ? "flex-end" : "center",
            justifyContent: "center",
            padding: isMobile ? "0" : "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fffaf3",
              borderRadius: isMobile ? "20px 20px 0 0" : "16px",
              padding: "20px",
              maxWidth: "520px",
              width: "100%",
              maxHeight: "90vh",
              overflow: "auto",
              color: "#2f101e",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                marginBottom: "14px",
              }}
            >
              <h2 style={{ fontSize: "1.08rem", fontWeight: 800, margin: 0 }}>
                تفاصيل الطلب #{selectedOrder.order_number}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="إغلاق"
                style={{
                  fontSize: "1.2rem",
                  background: "#f3e5d0",
                  borderRadius: "8px",
                  width: "32px",
                  height: "32px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: "0.88rem", lineHeight: 1.8, marginBottom: "16px" }}>
              <p>
                <strong>التاريخ:</strong> {formatOrderDate(selectedOrder.created_at)}
              </p>
              <p>
                <strong>العميل:</strong> {selectedOrder.customer_name}
              </p>
              <p>
                <strong>الهاتف:</strong>{" "}
                <a href={`tel:${selectedOrder.phone}`} style={{ color: "#4a1c2e", fontWeight: 700 }}>
                  {selectedOrder.phone}
                </a>
              </p>
              <p>
                <strong>الولاية:</strong> {selectedOrder.wilaya_name}
              </p>
              <p>
                <strong>طريقة التوصيل:</strong> {selectedOrder.company_name} -{" "}
                {selectedOrder.delivery_type === "home" ? "للمنزل" : "للمكتب"}
              </p>
              <p>
                <strong>العنوان:</strong> {selectedOrder.address || "—"}
              </p>
              <p>
                <strong>الإجمالي:</strong> {selectedOrder.total.toLocaleString("fr-DZ")} دج
              </p>
            </div>

            <h3 style={{ fontSize: "0.96rem", fontWeight: 800, marginBottom: "8px" }}>المنتجات:</h3>
            <div style={{ background: "#f9eedf", borderRadius: "12px", padding: "12px", marginBottom: "16px" }}>
              {loadingItems ? (
                <p style={{ fontSize: "0.85rem", color: "#6c4654" }}>جاري تحميل المنتجات...</p>
              ) : orderItems.length === 0 ? (
                <p style={{ fontSize: "0.85rem", color: "#6c4654" }}>لا توجد منتجات</p>
              ) : (
                orderItems.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.85rem",
                      marginBottom: "6px",
                    }}
                  >
                    <span>
                      {item.product_name} × {item.qty}
                    </span>
                    <strong>{(item.price_at_time * item.qty).toLocaleString("fr-DZ")} دج</strong>
                  </div>
                ))
              )}
            </div>

            {/* أزرار إجراءات الطلب داخل النافذة */}
            <div style={{ display: "flex", gap: "8px", justifyContent: "space-between" }}>
              <button
                type="button"
                onClick={() => printOrderReceipt(selectedOrder, orderItems)}
                style={{
                  flex: 1,
                  background: "#4a1c2e",
                  color: "#fffaf3",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                طباعة الإيصال
              </button>

              <button
                type="button"
                disabled={deletingId === selectedOrder.id}
                onClick={() => requestSingleDelete(selectedOrder)}
                style={{
                  background: "#ffe2e2",
                  color: "#991b1b",
                  border: "1px solid #f5b5b5",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  cursor: deletingId === selectedOrder.id ? "wait" : "pointer",
                  opacity: deletingId === selectedOrder.id ? 0.65 : 1,
                }}
              >
                {deletingId === selectedOrder.id ? "جاري الحذف..." : "حذف الطلب"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* نافذة التأكيد المخصصة */}
      {confirmDialog && (
        <div
          onClick={() => {
            if (!confirmBusy) setConfirmDialog(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fffaf3",
              borderRadius: "16px",
              padding: "22px",
              maxWidth: "400px",
              width: "100%",
              color: "#2f101e",
              boxShadow: "0 12px 30px rgba(0,0,0,0.22)",
            }}
          >
            <h3 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: "8px" }}>
              {confirmDialog.title}
            </h3>
            <p style={{ fontSize: "0.88rem", lineHeight: 1.6, color: "#573643", marginBottom: "18px" }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
                style={{
                  background: "#f3e5d0",
                  color: "#2f101e",
                  padding: "8px 14px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void runConfirmAction()}
                style={{
                  background: confirmDialog.danger ? "#b91c1c" : "#4a1c2e",
                  color: "#fff",
                  padding: "8px 14px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: confirmBusy ? "wait" : "pointer",
                  opacity: confirmBusy ? 0.7 : 1,
                }}
              >
                {confirmBusy ? "جاري التنفيذ..." : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* إشعار عائم أسفل الشاشة */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: selectedIds.length > 0 ? "78px" : "20px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 130,
            background: toast.type === "error" ? "#991b1b" : "#1f5e24",
            color: "#fff",
            padding: "10px 18px",
            borderRadius: "999px",
            fontSize: "0.83rem",
            fontWeight: 700,
            boxShadow: "0 6px 20px rgba(0,0,0,0.22)",
            maxWidth: "90vw",
            textAlign: "center",
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
