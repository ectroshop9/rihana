"use client";

import { useState, useEffect, useCallback } from "react";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { supabase } from "@/lib/supabase";
import { getCurrentUser, AuthUser } from "@/lib/auth";
import { trackEvent } from "@/lib/track-event";

interface Wilaya { wilaya_id: number; wilaya_name_arabic: string; }
interface Commune { commune_id: number; commune_name_arabic: string; }

export default function CheckoutForm() {
  const { cart, cartSubtotal, clearCart, getProduct } = useCart();
  const { showToast, closeAllOverlays } = useUI();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [selectedWilaya, setSelectedWilaya] = useState<number | null>(null);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [selectedCommune, setSelectedCommune] = useState<number | null>(null);
  const [addressDetails, setAddressDetails] = useState("");
  const [deliveryType, setDeliveryType] = useState("home");
  const [shippingData, setShippingData] = useState<{ fee: number; id: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadInitialCheckoutData = useCallback(async () => {
    const [u, { data: wilayasData }, { data: activeMethods }] = await Promise.all([
      getCurrentUser(),
      supabase.from("wilayas").select("wilaya_id, wilaya_name_arabic").order("wilaya_id"),
      supabase
        .from("shipping_methods")
        .select("wilaya_id")
        .eq("company", "DHD")
        .eq("is_active", true),
    ]);
    setUser(u);
    if (u?.username) setName(u.username);

    const activeWilayaIds = new Set(
      (activeMethods || []).map((row: { wilaya_id: number }) => Number(row.wilaya_id))
    );
    const filteredWilayas = (wilayasData || []).filter((w: Wilaya) =>
      activeWilayaIds.has(Number(w.wilaya_id))
    );

    setWilayas(filteredWilayas);
    setSelectedWilaya((prev) => {
      if (prev && !activeWilayaIds.has(Number(prev))) {
        setSelectedCommune(null);
        setCommunes([]);
        setShippingData(null);
        return null;
      }
      return prev;
    });
  }, []);

  const loadWilayaShipping = useCallback(async (wilayaId: number, currentDeliveryType: string) => {
    const [{ data: communesData }, { data: feeData }] = await Promise.all([
      supabase
        .from("communes")
        .select("commune_id, commune_name_arabic")
        .eq("wilaya_id", wilayaId)
        .order("commune_name_arabic"),
      supabase
        .from("shipping_methods")
        .select("id, fee")
        .eq("wilaya_id", wilayaId)
        .eq("delivery_type", currentDeliveryType)
        .eq("company", "DHD")
        .eq("is_active", true)
        .single(),
    ]);

    setCommunes(communesData || []);
    setShippingData(feeData ? { fee: feeData.fee, id: feeData.id } : null);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInitialCheckoutData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitialCheckoutData]);

  useEffect(() => {
    if (!selectedWilaya) return;
    const timer = setTimeout(() => {
      void loadWilayaShipping(selectedWilaya, deliveryType);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedWilaya, deliveryType, loadWilayaShipping]);

  const handleWilayaChange = (value: string) => {
    const wilayaId = value ? Number(value) : null;
    setSelectedWilaya(wilayaId);
    setSelectedCommune(null);
    if (!wilayaId) {
      setCommunes([]);
      setShippingData(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !selectedWilaya || !selectedCommune) {
      showToast("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    if (!shippingData) {
      showToast("عذراً، سعر التوصيل غير متوفر لهذه الولاية");
      return;
    }

    setLoading(true);

    const wilayaObj = wilayas.find((w) => w.wilaya_id === selectedWilaya);
    const communeObj = communes.find((c) => c.commune_id === selectedCommune);
    const fullAddress = `${communeObj?.commune_name_arabic} - ${addressDetails}`;
    const total = cartSubtotal + shippingData.fee;

    const items = cart.map((item) => {
      const p = getProduct(item.id);
      return { product_id: item.id, product_name: p?.name || "", price_at_time: p?.price || 0, qty: item.qty };
    });

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: user?.id || null,
        customer_name: name.trim(),
        phone: phone.trim(),
        shipping_method_id: shippingData.id,
        wilaya_name: wilayaObj?.wilaya_name_arabic || "",
        company_name: "DHD",
        delivery_type: deliveryType,
        address: fullAddress,
        subtotal: cartSubtotal,
        shipping_fee: shippingData.fee,
        discount: 0,
        total: total,
        items,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "حدث خطأ أثناء إرسال الطلب");
      setLoading(false);
      return;
    }

    const orderNumber = data.order.order_number;
    trackEvent("Purchase", {
      value: total,
      currency: "DZD",
      contentIds: cart.map((item) => item.id),
      numItems: cart.reduce((sum, item) => sum + item.qty, 0),
      eventId: orderNumber,
    });

    clearCart();
    setLoading(false);
    closeAllOverlays();

    window.location.href = `/order-success?order=${orderNumber}&name=${encodeURIComponent(name)}&total=${total}&wilaya=${encodeURIComponent(wilayaObj?.wilaya_name_arabic || "")}`;
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="custName">الاسم الكامل *</label>
        <input type="text" id="custName" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="custPhone">رقم الهاتف *</label>
        <input type="tel" id="custPhone" required value={phone} onChange={(e) => setPhone(e.target.value)} pattern="[0-9]{10}" title="يرجى إدخال رقم هاتف صحيح مكون من 10 أرقام" />
      </div>

      <div className="form-group">
        <label htmlFor="custWilaya">الولاية *</label>
        <select id="custWilaya" value={selectedWilaya || ""} onChange={(e) => handleWilayaChange(e.target.value)} required>
          <option value="">-- اختاري الولاية --</option>
          {wilayas.map((w) => <option key={w.wilaya_id} value={w.wilaya_id}>{w.wilaya_name_arabic}</option>)}
        </select>
      </div>

      {selectedWilaya && (
        <div className="form-group">
          <label htmlFor="custCommune">البلدية *</label>
          <select id="custCommune" value={selectedCommune || ""} onChange={(e) => setSelectedCommune(Number(e.target.value))} required>
            <option value="">-- اختاري البلدية --</option>
            {communes.map((c) => <option key={c.commune_id} value={c.commune_id}>{c.commune_name_arabic}</option>)}
          </select>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="custDelivery">نوع التوصيل *</label>
        <select id="custDelivery" value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)} required>
          <option value="home">توصيل للمنزل</option>
          <option value="office">توصيل للمكتب</option>
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="custAddress">تفاصيل العنوان (الحي، الشارع) *</label>
        <input type="text" id="custAddress" required value={addressDetails} onChange={(e) => setAddressDetails(e.target.value)} />
      </div>

      <div style={{ background: "#f9eedf", color: "#2f101e", padding: "12px 14px", borderRadius: "12px", margin: "14px 0" }}>
        <div className="summary-row"><span>المجموع الفرعي:</span><strong>{cartSubtotal.toLocaleString("fr-DZ")} دج</strong></div>
        <div className="summary-row"><span>تكلفة التوصيل:</span><strong>{shippingData?.fee.toLocaleString("fr-DZ") || 0} دج</strong></div>
        <div className="summary-row summary-total"><span>الإجمالي عند الاستلام:</span><strong>{(cartSubtotal + (shippingData?.fee || 0)).toLocaleString("fr-DZ")} دج</strong></div>
      </div>

      <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={loading}>
        {loading ? "جاري إرسال الطلب..." : "تأكيد الطلب الآن"}
      </button>
    </form>
  );
}
