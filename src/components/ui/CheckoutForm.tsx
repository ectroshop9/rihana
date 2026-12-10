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

interface Commune {
  commune_id: number;
  commune_name_arabic: string;
}

export default function CheckoutForm() {
  const { cart, cartSubtotal, clearCart, getProduct } = useCart();
  const { openModal, showToast, closeAllOverlays } = useUI();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [selectedWilaya, setSelectedWilaya] = useState<number | null>(null);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [selectedCommune, setSelectedCommune] = useState<number | null>(null);
  const [addressDetails, setAddressDetails] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      if (u?.username) setName(u.username);
    });
  }, []);

  // جلب الولايات
  useEffect(() => {
    const fetchWilayas = async () => {
      const { data } = await supabase.from("wilayas").select("id, name").eq("is_active", true).order("id");
      if (data) setWilayas(data);
    };
    fetchWilayas();
  }, []);

  // جلب البلديات عند اختيار الولاية
  useEffect(() => {
    if (!selectedWilaya) {
      setCommunes([]);
      setSelectedCommune(null);
      return;
    }
    const fetchCommunes = async () => {
      const { data } = await supabase
        .from("communes")
        .select("commune_id, commune_name_arabic")
        .eq("wilaya_id", selectedWilaya)
        .order("commune_name_arabic");
      if (data) setCommunes(data);
    };
    fetchCommunes();
  }, [selectedWilaya]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !selectedWilaya || !selectedCommune) {
      showToast("يرجى ملء جميع الحقول المطلوبة (الاسم، الهاتف، الولاية، البلدية)");
      return;
    }

    setLoading(true);

    const wilayaObj = wilayas.find((w) => w.id === selectedWilaya);
    const communeObj = communes.find((c) => c.commune_id === selectedCommune);
    const fullAddress = `${communeObj?.commune_name_arabic} - ${addressDetails}`;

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
        shipping_method_id: 1,
        wilaya_name: wilayaObj?.name || "",
        company_name: "Yalidine",
        delivery_type: "home",
        address: fullAddress,
        subtotal: cartSubtotal,
        shipping_fee: 0,
        discount: 0,
        total: cartSubtotal,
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
          المبلغ المطلوب عند الاستلام: {cartSubtotal.toLocaleString("fr-DZ")} دج
        </div>
        <button type="button" className="rose-pill-btn" style={{ padding: "10px 26px" }} onClick={closeAllOverlays}>مواصلة التسوق</button>
      </div>
    );

    showToast(`تم تسجيل طلبك #${orderNumber} بنجاح`);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="custName">الاسم الكامل *</label>
        <input type="text" id="custName" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="custPhone">رقم الهاتف *</label>
        <input type="tel" id="custPhone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>

      {/* هنا تظهر خانة الولاية */}
      <div className="form-group">
        <label htmlFor="custWilaya">الولاية *</label>
        <select id="custWilaya" value={selectedWilaya || ""} onChange={(e) => setSelectedWilaya(Number(e.target.value))} required>
          <option value="">-- اختاري الولاية --</option>
          {wilayas.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
      </div>

      {/* وهنا تظهر خانة البلديات بعد اختيار الولاية */}
      {selectedWilaya && (
        <div className="form-group">
          <label htmlFor="custCommune">البلدية *</label>
          <select id="custCommune" value={selectedCommune || ""} onChange={(e) => setSelectedCommune(Number(e.target.value))} required>
            <option value="">-- اختاري البلدية --</option>
            {communes.map((c) => (
              <option key={c.commune_id} value={c.commune_id}>{c.commune_name_arabic}</option>
            ))}
          </select>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="custAddress">تفاصيل العنوان (الحي، الشارع) *</label>
        <input type="text" id="custAddress" required value={addressDetails} onChange={(e) => setAddressDetails(e.target.value)} placeholder="مثال: حي 5 جويلية، عمارة 3" />
      </div>

      <div style={{ background: "#f9eedf", padding: "12px 14px", borderRadius: "12px", margin: "14px 0" }}>
        <div className="summary-row"><span>المجموع الفرعي:</span><strong>{cartSubtotal.toLocaleString("fr-DZ")} دج</strong></div>
        <div className="summary-row"><span>تكلفة التوصيل:</span><strong>مجاني</strong></div>
        <div className="summary-row summary-total"><span>الإجمالي عند الاستلام:</span><strong>{cartSubtotal.toLocaleString("fr-DZ")} دج</strong></div>
      </div>

      <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={loading}>
        {loading ? "جاري إرسال الطلب..." : "تأكيد الطلب الآن"}
      </button>
    </form>
  );
}
