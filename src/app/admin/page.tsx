"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  totalSales: number;
  totalProducts: number;
}

const EMPTY_STATS: Stats = {
  totalOrders: 0,
  pendingOrders: 0,
  totalSales: 0,
  totalProducts: 0,
};

function formatTimeOnly(date: Date): string {
  return date.toLocaleTimeString("ar-DZ", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(1024);

  useEffect(() => {
    const updateWidth = () => setViewportWidth(window.innerWidth);
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const isNarrowPhone = viewportWidth < 420;
  const isMobile = viewportWidth < 640;

  const loadDashboardStats = useCallback(
    async (isManualRefresh = false) => {
      try {
        setErrorMsg(null);
        if (isManualRefresh) setRefreshing(true);

        const res = await fetch("/api/admin/stats", { cache: "no-store" });
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        if (!res.ok) {
          throw new Error("فشل تحميل الإحصائيات");
        }

        const data: Partial<Stats> | null = await res.json();
        setStats({
          totalOrders: Number(data?.totalOrders ?? 0),
          pendingOrders: Number(data?.pendingOrders ?? 0),
          totalSales: Number(data?.totalSales ?? 0),
          totalProducts: Number(data?.totalProducts ?? 0),
        });
        setLastUpdated(formatTimeOnly(new Date()));
      } catch {
        setErrorMsg("تعذر تحديث إحصائيات اللوحة، تحقق من الاتصال أو حاول مجدداً.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDashboardStats(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboardStats]);

  const metrics = useMemo(() => {
    const pendingRate =
      stats.totalOrders > 0 ? Math.round((stats.pendingOrders / stats.totalOrders) * 100) : 0;
    const avgOrderValue =
      stats.totalOrders > 0 ? Math.round(stats.totalSales / stats.totalOrders) : 0;
    return { pendingRate, avgOrderValue };
  }, [stats]);

  const cardGridTemplate = useMemo(() => {
    if (isNarrowPhone) return "1fr";
    if (isMobile) return "1fr 1fr";
    return "repeat(auto-fit, minmax(220px, 1fr))";
  }, [isNarrowPhone, isMobile]);

  if (loading) {
    return (
      <div
        style={{
          textAlign: "center",
          padding: "48px 20px",
          color: "#2f101e",
          fontWeight: 700,
        }}
      >
        جاري تحميل لوحة التحكم...
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: "24px", color: "#2f101e" }}>
      {/* رأس لوحة التحكم */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: isMobile ? "1.2rem" : "1.45rem",
              fontWeight: 800,
              margin: 0,
              color: "#2f101e",
            }}
          >
            نظرة عامة على المتجر
          </h1>
          <p style={{ fontSize: "0.82rem", color: "#6c4654", margin: "4px 0 0" }}>
            متابعة سريعة للطلبات والمبيعات والمنتجات
            {lastUpdated ? ` • آخر تحديث: ${lastUpdated}` : ""}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <Link
            href="/admin/orders"
            style={{
              background: "#4a1c2e",
              color: "#fffaf3",
              padding: "8px 14px",
              borderRadius: "10px",
              fontSize: "0.82rem",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            إدارة الطلبات
          </Link>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadDashboardStats(true)}
            style={{
              background: "#fffaf3",
              border: "1px solid #d8b48a",
              color: "#2f101e",
              padding: "8px 14px",
              borderRadius: "10px",
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: refreshing ? "wait" : "pointer",
              opacity: refreshing ? 0.65 : 1,
            }}
          >
            {refreshing ? "جاري التحديث..." : "تحديث"}
          </button>
        </div>
      </div>

      {/* رسالة خطأ في حال تعذر الجلب */}
      {errorMsg && (
        <div
          style={{
            background: "#ffe5e5",
            color: "#991b1b",
            border: "1px solid #f5b5b5",
            padding: "12px 14px",
            borderRadius: "12px",
            marginBottom: "16px",
            fontSize: "0.85rem",
            fontWeight: 700,
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* البطاقات الإحصائية الأربع */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: cardGridTemplate,
          gap: isMobile ? "12px" : "16px",
          marginBottom: "18px",
        }}
      >
        <div
          style={{
            background: "#fffaf3",
            padding: isMobile ? "16px" : "22px",
            borderRadius: "16px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
            borderRight: "4px solid #4a1c2e",
          }}
        >
          <p style={{ fontSize: "0.82rem", color: "#6c4654", margin: "0 0 8px", fontWeight: 600 }}>
            إجمالي الطلبات
          </p>
          <p
            style={{
              fontSize: isMobile ? "1.65rem" : "2.15rem",
              fontWeight: 800,
              color: "#4a1c2e",
              margin: 0,
              lineHeight: 1.15,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {stats.totalOrders.toLocaleString("fr-DZ")}
          </p>
        </div>

        <div
          style={{
            background: "#fffaf3",
            padding: isMobile ? "16px" : "22px",
            borderRadius: "16px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
            borderRight: "4px solid #c98249",
          }}
        >
          <p style={{ fontSize: "0.82rem", color: "#6c4654", margin: "0 0 8px", fontWeight: 600 }}>
            قيد الانتظار
          </p>
          <p
            style={{
              fontSize: isMobile ? "1.65rem" : "2.15rem",
              fontWeight: 800,
              color: "#b86b2d",
              margin: 0,
              lineHeight: 1.15,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {stats.pendingOrders.toLocaleString("fr-DZ")}
          </p>
          <p
            style={{
              fontSize: "0.74rem",
              color: "#8a6d00",
              margin: "6px 0 0",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {metrics.pendingRate}% من إجمالي الطلبات
          </p>
        </div>

        <div
          style={{
            background: "#fffaf3",
            padding: isMobile ? "16px" : "22px",
            borderRadius: "16px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
            borderRight: "4px solid #2a7a2a",
          }}
        >
          <p style={{ fontSize: "0.82rem", color: "#6c4654", margin: "0 0 8px", fontWeight: 600 }}>
            إجمالي المبيعات
          </p>
          <p
            style={{
              fontSize: isNarrowPhone ? "1.5rem" : isMobile ? "1.25rem" : "2rem",
              fontWeight: 800,
              color: "#2a7a2a",
              margin: 0,
              lineHeight: 1.2,
              wordBreak: "break-word",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {stats.totalSales.toLocaleString("fr-DZ")} دج
          </p>
          <p
            style={{
              fontSize: "0.74rem",
              color: "#6c4654",
              margin: "6px 0 0",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            متوسط الطلب: {metrics.avgOrderValue.toLocaleString("fr-DZ")} دج
          </p>
        </div>

        <div
          style={{
            background: "#fffaf3",
            padding: isMobile ? "16px" : "22px",
            borderRadius: "16px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
            borderRight: "4px solid #9c623d",
          }}
        >
          <p style={{ fontSize: "0.82rem", color: "#6c4654", margin: "0 0 8px", fontWeight: 600 }}>
            عدد المنتجات
          </p>
          <p
            style={{
              fontSize: isMobile ? "1.65rem" : "2.15rem",
              fontWeight: 800,
              color: "#9c623d",
              margin: 0,
              lineHeight: 1.15,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {stats.totalProducts.toLocaleString("fr-DZ")}
          </p>
        </div>
      </div>

      {/* بطاقة ملخص تشغيلية سريعة */}
      <div
        style={{
          background: "#f9eedf",
          border: "1px solid #e2c59e",
          borderRadius: "14px",
          padding: isMobile ? "14px" : "16px 20px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          fontSize: "0.85rem",
        }}
      >
        <div>
          <strong>حالة المتابعة:</strong>{" "}
          {stats.pendingOrders > 0
            ? `لديك ${stats.pendingOrders} طلبات بانتظار التأكيد أو المعالجة.`
            : "لا توجد طلبات معلقة بانتظار المعالجة حالياً."}
        </div>

        <Link
          href="/admin/orders?status=pending"
          style={{
            color: "#4a1c2e",
            fontWeight: 800,
            textDecoration: "underline",
            fontSize: "0.83rem",
          }}
        >
          عرض الطلبات المعلقة ←
        </Link>
      </div>
    </div>
  );
}
