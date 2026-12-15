"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

interface Customer {
  id: string;
  username: string;
  full_name: string | null;
  phone: string | null;
  points_balance: number;
  created_at: string;
}

interface Reward {
  id: number;
  title: string;
  points_cost: number;
  reward_type: string;
  reward_value: number;
  is_active?: boolean;
}

function formatRewardLabel(r: Reward): string {
  const detail =
    r.reward_type === "discount"
      ? `خصم ${r.reward_value} دج`
      : r.reward_type === "bonus_points"
        ? `+${r.reward_value} نقطة`
        : "منتج مجاني";
  return `${r.title} (${detail})`;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [rewardCustomer, setRewardCustomer] = useState<Customer | null>(null);
  const [selectedRewardId, setSelectedRewardId] = useState<number | null>(null);
  const [granting, setGranting] = useState(false);
  const [rewardError, setRewardError] = useState<string | null>(null);

  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPoints, setEditPoints] = useState("0");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const showToast = useCallback((text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 2800);
  }, []);

  const closeRewardModal = useCallback(() => {
    if (granting) return;
    setRewardCustomer(null);
    setRewardError(null);
  }, [granting]);

  const closeEditModal = useCallback(() => {
    if (savingEdit) return;
    setEditingCustomer(null);
    setEditError(null);
  }, [savingEdit]);

  const closeDeleteModal = useCallback(() => {
    if (deletingBusy) return;
    setDeletingCustomer(null);
  }, [deletingBusy]);

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  const fetchAllData = useCallback(
    async (isManualRefresh = false) => {
      try {
        if (isManualRefresh) setRefreshing(true);
        const [custRes, rewRes] = await Promise.all([
          fetch("/api/admin/customers", { cache: "no-store" }),
          fetch("/api/admin/rewards", { cache: "no-store" }),
        ]);

        if (!custRes.ok || !rewRes.ok) {
          throw new Error("فشل تحميل البيانات");
        }

        const custData = await custRes.json();
        const rewData = await rewRes.json();

        const nextCustomers = Array.isArray(custData?.customers)
          ? (custData.customers as Customer[])
          : [];
        const activeRewards = Array.isArray(rewData?.rewards)
          ? (rewData.rewards as Reward[]).filter((r) => r.is_active !== false)
          : [];

        setCustomers(nextCustomers);
        setRewards(activeRewards);
      } catch {
        showToast("تعذر تحميل قائمة العملاء أو المكافآت.", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAllData(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAllData]);

  useEffect(() => {
    const hasModal = Boolean(rewardCustomer || editingCustomer || deletingCustomer);
    if (!hasModal) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (deletingCustomer) closeDeleteModal();
      else if (editingCustomer) closeEditModal();
      else if (rewardCustomer) closeRewardModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    rewardCustomer,
    editingCustomer,
    deletingCustomer,
    closeDeleteModal,
    closeEditModal,
    closeRewardModal,
  ]);

  const totalPoints = useMemo(
    () => customers.reduce((sum, c) => sum + Number(c.points_balance || 0), 0),
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.username || "").toLowerCase().includes(q) ||
        (c.full_name || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const openGrantModal = (customer: Customer) => {
    setRewardCustomer(customer);
    setSelectedRewardId(rewards[0]?.id ?? null);
    setRewardError(null);
  };

  const openEditModal = (customer: Customer) => {
    setEditingCustomer(customer);
    setEditFullName(customer.full_name || "");
    setEditPhone(customer.phone || "");
    setEditPoints(String(customer.points_balance ?? 0));
    setEditError(null);
  };

  const handleCopyPhone = async (customer: Customer) => {
    if (!customer.phone) return;
    try {
      await navigator.clipboard.writeText(customer.phone);
      setCopiedId(customer.id);
      showToast(`تم نسخ الرقم ${customer.phone}`);
      setTimeout(() => setCopiedId((prev) => (prev === customer.id ? null : prev)), 1500);
    } catch {
      showToast("تعذر نسخ رقم الهاتف.", "error");
    }
  };

  const handleGrantReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardCustomer || !selectedRewardId || granting) return;

    setGranting(true);
    setRewardError(null);

    try {
      const res = await fetch(
        `/api/admin/customers/${encodeURIComponent(rewardCustomer.id)}/grant-reward`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reward_id: selectedRewardId }),
        }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setRewardError(data?.error || "تعذر منح المكافأة، حاول مرة أخرى.");
        return;
      }

      const targetName = rewardCustomer.username;
      setRewardCustomer(null);
      showToast(`تم منح المكافأة لـ ${targetName} بنجاح.`);
      await fetchAllData(false);
    } catch {
      setRewardError("حدث خطأ في الاتصال بالخادم.");
    } finally {
      setGranting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || savingEdit) return;

    const parsedPoints = Number(editPoints);
    if (!Number.isFinite(parsedPoints) || parsedPoints < 0) {
      setEditError("يرجى إدخال رصيد نقاط صحيح (0 أو أكبر).");
      return;
    }

    setSavingEdit(true);
    setEditError(null);

    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(editingCustomer.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: editFullName,
          phone: editPhone,
          points_balance: Math.round(parsedPoints),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setEditError(data?.error || "تعذر حفظ تعديلات العميل.");
        return;
      }

      const updated = data?.customer as Customer | undefined;
      if (updated) {
        setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        await fetchAllData(false);
      }

      setEditingCustomer(null);
      showToast(`تم تحديث بيانات ${editingCustomer.username} بنجاح.`);
    } catch {
      setEditError("حدث خطأ في الاتصال بالخادم.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCustomer || deletingBusy) return;

    const target = deletingCustomer;
    setDeletingBusy(true);

    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast(data?.error || "تعذر حذف العميل.", "error");
        return;
      }

      setCustomers((prev) => prev.filter((c) => c.id !== target.id));
      setDeletingCustomer(null);
      showToast(`تم حذف العميل ${target.username} نهائياً.`);
    } catch {
      showToast("حدث خطأ أثناء حذف العميل.", "error");
    } finally {
      setDeletingBusy(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "40px", color: "#2f101e", fontWeight: 700 }}>
        جاري التحميل...
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: "28px", color: "#2f101e" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "14px",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0, color: "#2f101e" }}>
            العملاء ({filteredCustomers.length} من {customers.length})
          </h1>
          <p style={{ fontSize: "0.8rem", color: "#6c4654", margin: "4px 0 0" }}>
            إجمالي أرصدة النقاط: <strong>{totalPoints.toLocaleString("fr-DZ")} نقطة</strong>
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void fetchAllData(true)}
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

      <div style={{ position: "relative", marginBottom: "14px" }}>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث باسم المستخدم، الاسم الكامل، أو رقم الهاتف..."
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "11px 14px",
            paddingLeft: searchQuery ? "38px" : "14px",
            borderRadius: "12px",
            border: "1px solid #d8b48a",
            background: "#fffaf3",
            color: "#2f101e",
            fontSize: "0.88rem",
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

      {filteredCustomers.length === 0 ? (
        <div
          style={{
            background: "#fffaf3",
            padding: "36px 20px",
            borderRadius: "16px",
            textAlign: "center",
            color: "#6c4654",
            fontSize: "0.9rem",
          }}
        >
          لا يوجد عملاء مطابقون للبحث الحالي.
        </div>
      ) : isMobile ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredCustomers.map((customer) => (
            <div
              key={customer.id}
              style={{
                background: "#fffaf3",
                border: "1px solid #e8cba6",
                borderRadius: "14px",
                padding: "14px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "8px",
                  marginBottom: "8px",
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>{customer.username}</div>
                  <div style={{ fontSize: "0.82rem", color: "#6c4654" }}>
                    {customer.full_name || "بدون اسم كامل"}
                  </div>
                </div>
                <span
                  style={{
                    background: "#e7f7e7",
                    color: "#246e24",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    fontSize: "0.78rem",
                    fontWeight: 800,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {Number(customer.points_balance || 0).toLocaleString("fr-DZ")} نقطة
                </span>
              </div>

              {customer.phone && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    background: "#f9eedf",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    marginBottom: "10px",
                    gap: "8px",
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: "0.86rem", direction: "ltr" }}>
                    {customer.phone}
                  </span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <a
                      href={`tel:${customer.phone}`}
                      style={{
                        padding: "4px 10px",
                        borderRadius: "7px",
                        background: "#d4f5d4",
                        color: "#1f661f",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textDecoration: "none",
                      }}
                    >
                      اتصال
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyPhone(customer)}
                      style={{
                        padding: "4px 10px",
                        borderRadius: "7px",
                        border: "1px solid #d8b48a",
                        background: "#fffaf3",
                        color: "#2f101e",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {copiedId === customer.id ? "تم النسخ" : "نسخ"}
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => openGrantModal(customer)}
                  style={{
                    flex: 1,
                    background: "#4a1c2e",
                    color: "#fffaf3",
                    padding: "9px 12px",
                    borderRadius: "10px",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  منح مكافأة
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(customer)}
                  style={{
                    background: "#f9eedf",
                    color: "#2f101e",
                    border: "1px solid #d8b48a",
                    padding: "9px 12px",
                    borderRadius: "10px",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  تعديل
                </button>

                <button
                  type="button"
                  onClick={() => setDeletingCustomer(customer)}
                  style={{
                    background: "#ffe5e5",
                    color: "#991b1b",
                    border: "1px solid #f5b5b5",
                    padding: "9px 12px",
                    borderRadius: "10px",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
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
                  <th style={{ padding: "12px", textAlign: "right" }}>اسم المستخدم</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الاسم الكامل</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الهاتف</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>رصيد النقاط</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{customer.username}</td>
                    <td style={{ padding: "12px" }}>{customer.full_name || "—"}</td>
                    <td style={{ padding: "12px" }}>
                      {customer.phone ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ direction: "ltr" }}>{customer.phone}</span>
                          <button
                            type="button"
                            onClick={() => void handleCopyPhone(customer)}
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
                            {copiedId === customer.id ? "تم" : "نسخ"}
                          </button>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        fontWeight: 700,
                        color: "#2a7a2a",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {Number(customer.points_balance || 0).toLocaleString("fr-DZ")} نقطة
                    </td>
                    <td style={{ padding: "12px" }}>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => openGrantModal(customer)}
                          style={{
                            background: "#4a1c2e",
                            color: "#fffaf3",
                            padding: "6px 11px",
                            borderRadius: "8px",
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          منح مكافأة
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(customer)}
                          style={{
                            background: "#f9eedf",
                            color: "#2f101e",
                            border: "1px solid #d8b48a",
                            padding: "6px 10px",
                            borderRadius: "8px",
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          تعديل
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingCustomer(customer)}
                          style={{
                            background: "#ffe5e5",
                            color: "#991b1b",
                            border: "1px solid #f5b5b5",
                            padding: "6px 10px",
                            borderRadius: "8px",
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rewardCustomer && (
        <div
          onClick={closeRewardModal}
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
              padding: "22px",
              maxWidth: "450px",
              width: "100%",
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
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0 }}>
                منح مكافأة لـ {rewardCustomer.username}
              </h2>
              <button
                type="button"
                onClick={closeRewardModal}
                aria-label="إغلاق"
                style={{
                  fontSize: "1.15rem",
                  background: "#f3e5d0",
                  borderRadius: "8px",
                  width: "30px",
                  height: "30px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: "0.82rem", color: "#6c4654", margin: "0 0 14px" }}>
              الرصيد الحالي:{" "}
              <strong>{Number(rewardCustomer.points_balance || 0).toLocaleString("fr-DZ")} نقطة</strong>
            </p>

            {rewardError && (
              <div
                style={{
                  background: "#ffe5e5",
                  color: "#991b1b",
                  border: "1px solid #f5b5b5",
                  padding: "9px 12px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  marginBottom: "12px",
                }}
              >
                {rewardError}
              </div>
            )}

            <form onSubmit={handleGrantReward}>
              <div className="form-group">
                <label style={{ display: "block", fontSize: "0.84rem", fontWeight: 700, marginBottom: "6px" }}>
                  اختر المكافأة
                </label>
                <select
                  value={selectedRewardId ?? ""}
                  onChange={(e) => setSelectedRewardId(e.target.value ? Number(e.target.value) : null)}
                  required
                  disabled={granting || rewards.length === 0}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "9px",
                    border: "1px solid #d8b48a",
                    background: "#fff",
                    color: "#2f101e",
                    fontSize: "0.86rem",
                  }}
                >
                  {rewards.length === 0 ? (
                    <option value="">لا توجد مكافآت متاحة حالياً</option>
                  ) : (
                    <>
                      <option value="">-- اختر مكافأة --</option>
                      {rewards.map((r) => (
                        <option key={r.id} value={r.id}>
                          {formatRewardLabel(r)}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <button
                type="submit"
                disabled={granting || !selectedRewardId || rewards.length === 0}
                className="rose-pill-btn"
                style={{
                  width: "100%",
                  padding: "11px",
                  marginTop: "12px",
                  opacity: granting || !selectedRewardId || rewards.length === 0 ? 0.65 : 1,
                  cursor: granting ? "wait" : "pointer",
                }}
              >
                {granting ? "جاري المنح..." : "منح المكافأة"}
              </button>
            </form>
          </div>
        </div>
      )}

      {editingCustomer && (
        <div
          onClick={closeEditModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            zIndex: 110,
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
              padding: "22px",
              maxWidth: "450px",
              width: "100%",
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
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0 }}>
                تعديل بيانات {editingCustomer.username}
              </h2>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="إغلاق"
                style={{
                  fontSize: "1.15rem",
                  background: "#f3e5d0",
                  borderRadius: "8px",
                  width: "30px",
                  height: "30px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {editError && (
              <div
                style={{
                  background: "#ffe5e5",
                  color: "#991b1b",
                  border: "1px solid #f5b5b5",
                  padding: "9px 12px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  marginBottom: "12px",
                }}
              >
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "5px" }}>
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  value={editFullName}
                  disabled={savingEdit}
                  onChange={(e) => setEditFullName(e.target.value)}
                  placeholder="الاسم الكامل للعميل"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: "9px",
                    border: "1px solid #d8b48a",
                    background: "#fff",
                    color: "#2f101e",
                    fontSize: "0.86rem",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "5px" }}>
                  رقم الهاتف
                </label>
                <input
                  type="text"
                  value={editPhone}
                  disabled={savingEdit}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="0550..."
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: "9px",
                    border: "1px solid #d8b48a",
                    background: "#fff",
                    color: "#2f101e",
                    fontSize: "0.86rem",
                    direction: "ltr",
                    textAlign: "right",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "5px" }}>
                  رصيد النقاط
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={editPoints}
                  disabled={savingEdit}
                  onChange={(e) => setEditPoints(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: "9px",
                    border: "1px solid #d8b48a",
                    background: "#fff",
                    color: "#2f101e",
                    fontSize: "0.86rem",
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "6px" }}>
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={closeEditModal}
                  style={{
                    background: "#f3e5d0",
                    color: "#2f101e",
                    padding: "9px 14px",
                    borderRadius: "9px",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  تراجع
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  style={{
                    background: "#4a1c2e",
                    color: "#fffaf3",
                    padding: "9px 16px",
                    borderRadius: "9px",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    cursor: savingEdit ? "wait" : "pointer",
                    opacity: savingEdit ? 0.65 : 1,
                  }}
                >
                  {savingEdit ? "جاري الحفظ..." : "حفظ التعديلات"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingCustomer && (
        <div
          onClick={closeDeleteModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.58)",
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
            <h3 style={{ fontSize: "1.02rem", fontWeight: 800, margin: "0 0 8px" }}>
              تأكيد حذف العميل
            </h3>
            <p style={{ fontSize: "0.86rem", lineHeight: 1.6, color: "#573643", margin: "0 0 18px" }}>
              هل أنت متأكد من حذف العميل <strong>{deletingCustomer.username}</strong> وسجلات
              مكافآته ونقاطه نهائياً؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={closeDeleteModal}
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
                disabled={deletingBusy}
                onClick={() => void handleConfirmDelete()}
                style={{
                  background: "#b91c1c",
                  color: "#fff",
                  padding: "8px 14px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: deletingBusy ? "wait" : "pointer",
                  opacity: deletingBusy ? 0.65 : 1,
                }}
              >
                {deletingBusy ? "جاري الحذف..." : "حذف نهائي"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: "18px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 130,
            background: toast.type === "error" ? "#991b1b" : "#1f5e24",
            color: "#fff",
            padding: "9px 16px",
            borderRadius: "999px",
            fontSize: "0.82rem",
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
