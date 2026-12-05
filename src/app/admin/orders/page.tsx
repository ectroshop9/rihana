"use client";

import { useEffect, useState } from "react";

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

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

  const fetchOrders = async () => {
    const res = await fetch("/api/admin/orders");
    const data = await res.json();
    setOrders(data.orders || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchOrders();
  };

  const viewDetails = async (order: Order) => {
    setSelectedOrder(order);
    const res = await fetch(`/api/admin/orders/${order.id}/items`);
    const data = await res.json();
    setOrderItems(data.items || []);
  };

  if (loading) return <div style={{ textAlign: "center", padding: "40px", color: "#2f101e" }}>جاري التحميل...</div>;

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e" }}>الطلبات ({orders.length})</h1>
      </div>

      {orders.length === 0 ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          لا توجد طلبات حالياً
        </div>
      ) : (
        <div style={{ background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", color: "#2f101e" }}>
              <thead>
                <tr style={{ background: "#4a1c2e", color: "#fffaf3" }}>
                  <th style={{ padding: "12px", textAlign: "right" }}>رقم الطلب</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>العميل</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الهاتف</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الولاية</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الإجمالي</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>الحالة</th>
                  <th style={{ padding: "12px", textAlign: "right" }}>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} style={{ borderBottom: "1px solid #e8cba6" }}>
                    <td style={{ padding: "12px", fontWeight: 700 }}>#{order.order_number}</td>
                    <td style={{ padding: "12px" }}>{order.customer_name}</td>
                    <td style={{ padding: "12px" }}>{order.phone}</td>
                    <td style={{ padding: "12px" }}>{order.wilaya_name}</td>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{order.total.toLocaleString("fr-DZ")} دج</td>
                    <td style={{ padding: "12px" }}>
                      <select
                        value={order.status}
                        onChange={(e) => updateStatus(order.id, e.target.value)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "8px",
                          border: "1px solid #ddd",
                          background: STATUS_COLORS[order.status],
                          color: STATUS_TEXT_COLORS[order.status],
                          fontWeight: 700,
                          fontSize: "0.8rem",
                          cursor: "pointer",
                        }}
                      >
                        {Object.entries(STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: "12px" }}>
                      <button
                        onClick={() => viewDetails(order)}
                        style={{ background: "#4a1c2e", color: "#fff", padding: "6px 12px", borderRadius: "6px", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}
                      >
                        عرض
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fffaf3", borderRadius: "16px", padding: "24px", maxWidth: "500px", width: "100%", maxHeight: "90vh", overflow: "auto", color: "#2f101e" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>تفاصيل الطلب #{selectedOrder.order_number}</h2>
              <button onClick={() => setSelectedOrder(null)} style={{ fontSize: "1.3rem", background: "transparent", cursor: "pointer" }}>✕</button>
            </div>

            <div style={{ fontSize: "0.88rem", lineHeight: 1.8, marginBottom: "16px" }}>
              <p><strong>العميل:</strong> {selectedOrder.customer_name}</p>
              <p><strong>الهاتف:</strong> {selectedOrder.phone}</p>
              <p><strong>الولاية:</strong> {selectedOrder.wilaya_name}</p>
              <p><strong>طريقة التوصيل:</strong> {selectedOrder.company_name} - {selectedOrder.delivery_type === "home" ? "للمنزل" : "للمكتب"}</p>
              <p><strong>العنوان:</strong> {selectedOrder.address}</p>
              <p><strong>الإجمالي:</strong> {selectedOrder.total.toLocaleString("fr-DZ")} دج</p>
            </div>

            <h3 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: "8px" }}>المنتجات:</h3>
            <div style={{ background: "#f9eedf", borderRadius: "12px", padding: "12px" }}>
              {orderItems.length === 0 ? (
                <p style={{ fontSize: "0.85rem", color: "#6c4654" }}>لا توجد منتجات</p>
              ) : (
                orderItems.map((item, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "6px" }}>
                    <span>{item.product_name} × {item.qty}</span>
                    <strong>{(item.price_at_time * item.qty).toLocaleString("fr-DZ")} دج</strong>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
