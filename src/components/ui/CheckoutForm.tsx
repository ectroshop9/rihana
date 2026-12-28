"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import deliveryData from "@/data/delivery-company.json";
import { getCurrentUser, AuthUser } from "@/lib/auth";
import { trackEvent } from "@/lib/track-event";

interface WilayaData { code: number; name_ar: string; home_fee: number; office_fee: number | null; communes: string[]; stopdesk: string[]; carriers: string[]; }
const WILAYAS = (deliveryData as { wilayas: WilayaData[] }).wilayas;

export default function CheckoutForm() {
  const { cart, cartSubtotal, clearCart, getProduct } = useCart();
  const { showToast, closeAllOverlays } = useUI();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const wilayas = WILAYAS;
  const [selectedWilaya, setSelectedWilaya] = useState<number | null>(null);
  const [communes, setCommunes] = useState<string[]>([]);
  const [selectedCommune, setSelectedCommune] = useState<string>("");
  const [carrier, setCarrier] = useState<string>("DHD");
  const [addressDetails, setAddressDetails] = useState("");
  const [deliveryType, setDeliveryType] = useState("home");
  const [shippingData, setShippingData] = useState<{ fee: number; id: number | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const shippingRequestRef = useRef(0);
  const currentWilaya = WILAYAS.find((w) => w.code === selectedWilaya);
  const deliveryFee = currentWilaya ? (deliveryType === "office" ? currentWilaya.office_fee : currentWilaya.home_fee) : null;

  const loadInitialCheckoutData = useCallback(async () => {
    const u = await getCurrentUser();
    setUser(u);
    if (u?.username) setName(u.username);
  }, []);

  const loadWilayaShipping = useCallback(async (wilayaId: number, currentDeliveryType: string) => {
    const w = WILAYAS.find((x) => x.code === wilayaId);
    if (!w) { setCommunes([]); setShippingData(null); return; }
    setCommunes(w.communes);
    setCarrier((prev) => (w.carriers.includes(prev) ? prev : w.carriers[0]));
    const fee = currentDeliveryType === "office" ? w.office_fee : w.home_fee;
    const requestId = ++shippingRequestRef.current;
    // Show the company fee immediately; never let a slower earlier request overwrite it.
    setShippingData(fee === null ? null : { fee, id: null });
    let methodId: number | null = null;
    try {
      const res = await fetch("/api/shipping", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      const m = (data?.methods || []).find((x: { wilaya_id: number; delivery_type: string }) => Number(x.wilaya_id) === wilayaId && x.delivery_type === currentDeliveryType);
      methodId = m?.id ?? null;
    } catch { /* fee from company data still applies */ }
    if (shippingRequestRef.current !== requestId) return;
    setShippingData(fee === null ? null : { fee, id: methodId });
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
    setSelectedCommune("");
    const wilayaData = WILAYAS.find((w) => w.code === wilayaId);
    if (wilayaData && wilayaData.office_fee === null) setDeliveryType("home");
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

    if (deliveryFee === null) {
      showToast("عذراً، سعر التوصيل غير متوفر لهذه الولاية");
      return;
    }

    setLoading(true);

    const wilayaObj = wilayas.find((w) => w.code === selectedWilaya);
    const communeObj = selectedCommune;
    const fullAddress = `${communeObj} - ${addressDetails} - شركة التوصيل: ${carrier}`;
    const total = cartSubtotal + deliveryFee;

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
        shipping_method_id: shippingData?.id ?? null,
        wilaya_name: wilayaObj?.name_ar || "",
        commune: selectedCommune,
        company_name: carrier,
        delivery_type: deliveryType,
        address: fullAddress,
        subtotal: cartSubtotal,
        shipping_fee: deliveryFee,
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

    window.location.href = `/order-success?order=${orderNumber}&name=${encodeURIComponent(name)}&total=${total}&wilaya=${encodeURIComponent(wilayaObj?.name_ar || "")}`;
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
          {wilayas.map((w) => <option key={w.code} value={w.code}>{w.code} - {w.name_ar}</option>)}
        </select>
      </div>

      {selectedWilaya && (
        <div className="form-group">
          <label htmlFor="custCommune">البلدية *</label>
          <select id="custCommune" value={selectedCommune || ""} onChange={(e) => setSelectedCommune(e.target.value)} required>
            <option value="">-- اختاري البلدية --</option>
            {communes.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="custDelivery">نوع التوصيل *</label>
        <select id="custDelivery" value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)} required>
          <option value="home">توصيل للمنزل</option>
          <option value="office" disabled={currentWilaya?.office_fee === null}>توصيل للمكتب{currentWilaya?.office_fee === null ? " (غير متاح)" : ""}</option>
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="custCarrier">شركة التوصيل *</label>
        <select id="custCarrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} required>
          {(wilayas.find((w) => w.code === selectedWilaya)?.carriers || ["DHD", "Anderson", "ZR Express"]).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="custAddress">تفاصيل العنوان (الحي، الشارع) *</label>
        <input type="text" id="custAddress" required value={addressDetails} onChange={(e) => setAddressDetails(e.target.value)} />
      </div>

      <div style={{ background: "#f9eedf", color: "#2f101e", padding: "12px 14px", borderRadius: "12px", margin: "14px 0" }}>
        <div className="summary-row"><span>المجموع الفرعي:</span><strong>{cartSubtotal.toLocaleString("fr-DZ")} دج</strong></div>
        <div className="summary-row"><span>تكلفة التوصيل:</span><strong>{deliveryFee?.toLocaleString("fr-DZ") || 0} دج</strong></div>
        <div className="summary-row summary-total"><span>الإجمالي عند الاستلام:</span><strong>{(cartSubtotal + (deliveryFee || 0)).toLocaleString("fr-DZ")} دج</strong></div>
      </div>

      <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={loading}>
        {loading ? "جاري إرسال الطلب..." : "تأكيد الطلب الآن"}
      </button>
    </form>
  );
}
