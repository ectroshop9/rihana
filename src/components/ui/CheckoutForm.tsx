"use client";

import { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { supabase } from "@/lib/supabase";
import { getCurrentUser, AuthUser } from "@/lib/auth";

interface Wilaya {
  id: number;
  name: string;
}

interface ShippingMethod {
  id: number;
  wilaya_id: number;
  company: string;
  delivery_type: "home" | "office";
  fee: number;
  estimated_days: string;
}

interface CustomerReward {
  id: string;
  reward_id: number;
  rewards: {
    title: string;
    description: string | null;
    reward_type: string;
    reward_value: number;
  } | null;
}

export default function CheckoutForm() {
  const { cart, cartSubtotal, clearCart, getProduct } = useCart();
  const { openModal, showToast, closeAllOverlays } = useUI();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [selectedWilaya, setSelectedWilaya] = useState<number | null>(null);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<number | null>(null);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);

  const [rewards, setRewards] = useState<CustomerReward[]>([]);
  const [selectedReward, setSelectedReward] = useState<CustomerReward | null>(null);

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      if (u?.username) setName(u.username);
    });
  }, []);

  useEffect(() => {
    const fetchWilayas = async () => {
      const { data } = await supabase.from("wilayas").select("id, name").eq("is_active", true).order("id");
      if (data) setWilayas(data);
    };
    fetchWilayas();
  }, []);

  useEffect(() => {
    if (!selectedWilaya) {
      setShippingMethods([]);
      setSelectedShipping(null);
      return;
    }
    const fetchShipping = async () => {
      const { data } = await supabase
        .from("shipping_methods")
        .select("id, wilaya_id, company, delivery_type, fee, estimated_days")
        .eq("wilaya_id", selectedWilaya)
        .eq("is_active", true);
      if (data) {
        setShippingMethods(data);
        if (data.length > 0) setSelectedShipping(data[0].id);
      }
    };
    fetchShipping();
  }, [selectedWilaya]);

  // جلب مكافآت العميل
  useEffect(() => {
    if (!user) return;
    fetch("/api/account/rewards")
      .then((res) => res.json())
      .then((data) => setRewards(data.rewards || []))
      .catch(() => setRewards([]));
  }, [user]);

  const selectedMethod = shippingMethods.find((m) => m.id === selectedShipping);
  const shippingFee = 0;

  const rewardDiscount = selectedReward?.rewards?.reward_type === "discount"
    ? selectedReward.rewards.reward_value
    : 0;

  const total = Math.max(0, cartSubtotal + shippingFee - rewardDiscount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim() || !selectedWilaya || !selectedShipping) {
      showToast("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    setLoading(true);

    const wilayaObj = wilayas.find((w) => w.id === selectedWilaya);

    const items = cart.map((item) => {
      const p = getProduct(item.id);
      return {
        product_id: item.id,
        product_name: p?.name || "",
        price_at_time: p?.price || 0,
        qty: item.qty,
      };
    });

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: user?.id || null,
        customer_name: name.trim(),
        phone: phone.trim(),
        shipping_method_id: selectedShipping,
        wilaya_name: wilayaObj?.name || "",
        company_name: selectedMethod?.company || "",
        delivery_type: selectedMethod?.delivery_type || "home",
        address: address.trim(),
        subtotal: cartSubtotal,
        shipping_fee: shippingFee,
        discount: rewardDiscount,
        total: total,
        items,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error("Order error:", data);
      showToast(data.error || "حدث خطأ أثناء إرسال الطلب");
      setLoading(false);
      return;
    }

    const orderNumber = data.order.order_number;

    // إذا استخدم العميل مكافأة، سجلها كمستخدمة
    if (selectedReward) {
      await fetch(`/api/account/rewards/${selectedReward.id}/use`, { method: "POST" });
    }

    clearCart();
    closeAllOverlays();
    setLoading(false);

    openModal(
      "تم استلام طلبك بنجاح",
      <div style={{ textAlign: "center", padding: "10px 6px" }}>
        <div style={{ width: 58, height: 58, margin: "0 auto 12px", borderRadius: "50%", background: "#3d1628", color: "#f4d3b8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem" }}>✓</div>
        <h4 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#2f101e", marginBottom: "6px" }}>شكراً لكِ، {name}!</h4>
        <p style={{ fontSize: "0.94rem", color: "#522037", marginBottom: "14px" }}>
          تم تسجيل طلبك رقم <strong>#{orderNumber}</strong> بنجاح. سيتصل بك فريقنا لتأكيد التوصيل إلى <strong>{wilayaObj?.name}</strong>.
        </p>
        <div style={{ background: "#f9eedf", padding: "12px", borderRadius: "12px", marginBottom: "16px", fontWeight: 700 }}>
          المبلغ المطلوب عند الاستلام: {total.toLocaleString("fr-DZ")} دج
        </div>
        <button type="button" className="rose-pill-btn" style={{ padding: "10px 26px" }} onClick={closeAllOverlays}>مواصلة التسوق</button>
      </div>
    );

    showToast(`تم تسجيل طلبك #${orderNumber} بنجاح`);
  };

  const homeOption = shippingMethods.find((m) => m.delivery_type === "home");
  const officeOption = shippingMethods.find((m) => m.delivery_type === "office");

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="custName">الاسم الكامل *</label>
        <input type="text" id="custName" required placeholder="مثال: سارة بن علي" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="custPhone">رقم الهاتف *</label>
        <input type="tel" id="custPhone" required placeholder="05XX XX XX XX" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="custWilaya">الولاية *</label>
        <select id="custWilaya" value={selectedWilaya || ""} onChange={(e) => setSelectedWilaya(Number(e.target.value))} required>
          <option value="">-- اختاري الولاية --</option>
          {wilayas.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
      </div>

      {selectedWilaya && shippingMethods.length > 0 && (
        <div className="form-group">
          <label>نوع التوصيل *</label>
          {homeOption && (
            <label style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "1px solid #ddd", borderRadius: "8px", marginBottom: "6px", cursor: "pointer", background: selectedShipping === homeOption.id ? "#f9eedf" : "transparent" }}>
              <input type="radio" name="shipping" value={homeOption.id} checked={selectedShipping === homeOption.id} onChange={() => setSelectedShipping(homeOption.id)} />
              <span>🏠 توصيل للمنزل — {shippingFee === 0 ? "مجاني" : `${shippingFee} دج`}</span>
            </label>
          )}
          {officeOption && (
            <label style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "1px solid #ddd", borderRadius: "8px", marginBottom: "6px", cursor: "pointer", background: selectedShipping === officeOption.id ? "#f9eedf" : "transparent" }}>
              <input type="radio" name="shipping" value={officeOption.id} checked={selectedShipping === officeOption.id} onChange={() => setSelectedShipping(officeOption.id)} />
              <span>🏢 توصيل للمكتب — {shippingFee === 0 ? "مجاني" : `${shippingFee} دج`}</span>
            </label>
          )}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="custAddress">البلدية / العنوان بالتفصيل *</label>
        <input type="text" id="custAddress" required placeholder="الحي، الشارع أو نقطة الاستلام" value={address} onChange={(e) => setAddress(e.target.value)} />
      </div>

      {/* قائمة المكافآت */}
      {rewards.length > 0 && (
        <div className="form-group">
          <label>مكافآتك المتاحة (اختياري)</label>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "1px solid #ddd", borderRadius: "8px", cursor: "pointer", background: !selectedReward ? "#f9eedf" : "transparent" }}>
              <input type="radio" name="reward" checked={!selectedReward} onChange={() => setSelectedReward(null)} />
              <span>بدون مكافأة</span>
            </label>
            {rewards.map((r) => (
              <label key={r.id} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", border: "1px solid #ddd", borderRadius: "8px", cursor: "pointer", background: selectedReward?.id === r.id ? "#f9eedf" : "transparent" }}>
                <input type="radio" name="reward" checked={selectedReward?.id === r.id} onChange={() => setSelectedReward(r)} />
                <span>
                  {r.rewards?.title}
                  {r.rewards?.reward_type === "discount" && ` — خصم ${r.rewards.reward_value} دج`}
                  {r.rewards?.reward_type === "free_product" && ` — منتج مجاني`}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div style={{ background: "#f9eedf", padding: "12px 14px", borderRadius: "12px", margin: "14px 0" }}>
        <div className="summary-row"><span>المجموع الفرعي:</span><strong>{cartSubtotal.toLocaleString("fr-DZ")} دج</strong></div>
        <div className="summary-row"><span>تكلفة التوصيل:</span><strong>{shippingFee === 0 ? "مجاني" : `${shippingFee.toLocaleString("fr-DZ")} دج`}</strong></div>
        {rewardDiscount > 0 && (
          <div className="summary-row" style={{ color: "#2a7a2a" }}><span>خصم المكافأة:</span><strong>-{rewardDiscount.toLocaleString("fr-DZ")} دج</strong></div>
        )}
        <div className="summary-row summary-total"><span>الإجمالي عند الاستلام:</span><strong>{total.toLocaleString("fr-DZ")} دج</strong></div>
      </div>

      <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={loading}>
        {loading ? "جاري إرسال الطلب..." : "تأكيد الطلب الآن"}
      </button>
    </form>
  );
}
