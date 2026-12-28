"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { getCurrentUser, AuthUser } from "@/lib/auth";
import { trackEvent } from "@/lib/track-event";
import deliveryData from "@/data/delivery-company.json";

interface WilayaCarriers { code: number; carriers: string[]; }
const WILAYA_CARRIERS = (deliveryData as { wilayas: WilayaCarriers[] }).wilayas;

interface Product {
  id: string;
  name: string;
  ar_name: string;
  price: number;
  image_url: string | null;
  description: string | null;
}

interface Wilaya {
  wilaya_id: number;
  wilaya_name_arabic: string;
}

interface Commune {
  commune_id: number;
  commune_name_arabic: string;
}

interface ShippingInfo {
  fee: number;
  id: number;
}

export default function ProductPage() {
  const params = useParams();
  const { addToCart } = useCart();
  const { showToast } = useUI();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [selectedWilaya, setSelectedWilaya] = useState<number | null>(null);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [selectedCommune, setSelectedCommune] = useState<number | null>(null);
  const [addressDetails, setAddressDetails] = useState("");
  const [deliveryType, setDeliveryType] = useState("home");
  const [carrier, setCarrier] = useState<string>("DHD");
  const [shippingData, setShippingData] = useState<ShippingInfo | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const id = params?.id as string;

  const loadInitialData = useCallback(async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);
    if (currentUser?.username) {
      setName(currentUser.username);
    }

    const { data: wilayasData } = await supabase
      .from("wilayas")
      .select("wilaya_id, wilaya_name_arabic")
      .order("wilaya_id");
    if (wilayasData) {
      setWilayas(wilayasData);
    }
  }, []);

  const loadProduct = useCallback(async (productId: string) => {
    const { data } = await supabase.from("products").select("*").eq("id", productId).single();
    if (data) {
      setProduct(data);
      trackEvent("ViewContent", {
        contentIds: [data.id],
        contentName: data.ar_name,
        value: data.price,
        currency: "DZD",
      });
    }
    setLoading(false);
  }, []);

  const loadWilayaDetails = useCallback(async (wilayaId: number, currentDeliveryType: string) => {
    const [{ data: communesData }, { data: feeData }] = await Promise.all([
      supabase
        .from("communes")
        .select("commune_id, commune_name_arabic")
        .eq("wilaya_id", wilayaId),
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
      void loadInitialData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitialData]);

  useEffect(() => {
    if (!id) return;
    const timer = setTimeout(() => {
      void loadProduct(id);
    }, 0);
    return () => clearTimeout(timer);
  }, [id, loadProduct]);

  useEffect(() => {
    if (!selectedWilaya) return;
    const timer = setTimeout(() => {
      void loadWilayaDetails(selectedWilaya, deliveryType);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedWilaya, deliveryType, loadWilayaDetails]);

  const handleWilayaChange = (value: string) => {
    const wilayaId = value ? Number(value) : null;
    setSelectedWilaya(wilayaId);
    setSelectedCommune(null);
    const carriers = WILAYA_CARRIERS.find((w) => w.code === wilayaId)?.carriers;
    if (carriers?.length) setCarrier((prev) => (carriers.includes(prev) ? prev : carriers[0]));
    if (!wilayaId) {
      setCommunes([]);
      setShippingData(null);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product.id);
    showToast(`تمت إضافة "${product.ar_name}" إلى السلة`);
    trackEvent("AddToCart", { contentIds: [product.id], value: product.price, currency: "DZD", numItems: 1 });
  };

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !name || !phone || !selectedWilaya || !selectedCommune) {
      showToast("يرجى ملء جميع الحقول");
      return;
    }

    if (!shippingData) {
      showToast("عذراً، سعر التوصيل غير متوفر لهذه الولاية");
      return;
    }

    setSubmitting(true);

    const wilayaObj = wilayas.find((w) => w.wilaya_id === selectedWilaya);
    const communeObj = communes.find((c) => c.commune_id === selectedCommune);
    const total = product.price + shippingData.fee;

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: user?.id || null,
        customer_name: name,
        phone: phone,
        shipping_method_id: shippingData.id,
        wilaya_name: wilayaObj?.wilaya_name_arabic || "",
        company_name: carrier,
        delivery_type: deliveryType,
        address: `${communeObj?.commune_name_arabic} - ${addressDetails} - شركة التوصيل: ${carrier}`,
        subtotal: product.price,
        shipping_fee: shippingData.fee,
        discount: 0,
        total: total,
        items: [{ product_id: product.id, product_name: product.name, price_at_time: product.price, qty: 1 }],
      }),
    });

    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      console.log(data.error || "حدث خطأ");
      return;
    }

    const orderNumber = data.order.order_number;
    trackEvent("Purchase", { value: total, currency: "DZD", contentIds: [product.id], eventId: orderNumber });

    window.location.href = `/order-success?order=${orderNumber}&name=${encodeURIComponent(name)}&total=${total}&wilaya=${encodeURIComponent(wilayaObj?.wilaya_name_arabic || "")}`;
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd", fontSize: "1.5rem", color: "#4a1c2e", fontWeight: "bold" }}>
        جاري تحميل المنتج...
      </div>
    );
  }

  if (!product) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd", fontSize: "1.5rem", color: "#4a1c2e", fontWeight: "bold" }}>
        المنتج غير موجود
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #fdfbf7 0%, #f5eadd 100%)", padding: "40px 20px", fontFamily: "inherit" }} dir="rtl">
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ background: "#ffffff", borderRadius: "24px", padding: "30px", boxShadow: "0 15px 40px rgba(74, 28, 46, 0.08)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "40px", alignItems: "start" }}>
          <div style={{ background: "#fdf8f2", borderRadius: "20px", padding: "30px", display: "flex", alignItems: "center", justifyContent: "center", minHeight: "400px", border: "1px solid #f0e3d5", position: "sticky", top: "20px" }}>
            {product.image_url ? (
              <img src={product.image_url} alt={product.ar_name} style={{ width: "100%", maxHeight: "500px", objectFit: "contain" }} />
            ) : (
              <div style={{ fontSize: "6rem", opacity: 0.5 }}>🧴</div>
            )}
          </div>

          <div>
            <div style={{ marginBottom: "24px" }}>
              <h1 style={{ fontSize: "2rem", fontWeight: 900, color: "#2f101e", marginBottom: "12px", lineHeight: 1.3 }}>{product.ar_name}</h1>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <p style={{ fontSize: "2rem", fontWeight: 900, color: "#8a2b4a" }}>{product.price.toLocaleString("fr-DZ")} دج</p>
              </div>
            </div>

            {product.description && (
              <p style={{ fontSize: "1rem", color: "#6c4654", marginBottom: "30px", lineHeight: 1.8, borderBottom: "1px solid #f0e3d5", paddingBottom: "20px" }}>{product.description}</p>
            )}

            <div style={{ display: "flex", gap: "15px", marginBottom: "30px" }}>
              <button onClick={handleAddToCart} style={{ flex: 1, background: "#4a1c2e", color: "#fff", padding: "15px", borderRadius: "12px", fontWeight: "bold", cursor: "pointer", border: "none", fontSize: "1.1rem" }}>
                🛒 أضيفي إلى السلة
              </button>
            </div>

            <div style={{ background: "#fdf8f2", borderRadius: "20px", padding: "25px", border: "1px solid #f0e3d5" }}>
              <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ background: "#4a1c2e", color: "#fff", borderRadius: "50%", width: "30px", height: "30px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>1</span>
                اطلبي الآن مباشرة
              </h2>

              <form onSubmit={handleOrder}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
                  <div className="form-group">
                    <label style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>الاسم الكامل *</label>
                    <input type="text" required value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                  </div>
                  <div className="form-group">
                    <label style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>رقم الهاتف *</label>
                    <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} pattern="[0-9]{10}" title="يرجى إدخال رقم هاتف صحيح مكون من 10 أرقام" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
                  <div className="form-group">
                    <label style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>الولاية *</label>
                    <select value={selectedWilaya || ""} onChange={(e) => handleWilayaChange(e.target.value)} required style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}>
                      <option value="">-- اختاري الولاية --</option>
                      {wilayas.map((w) => (
                        <option key={w.wilaya_id} value={w.wilaya_id}>{w.wilaya_name_arabic}</option>
                      ))}
                    </select>
                  </div>
                  {selectedWilaya && (
                    <div className="form-group">
                      <label style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>البلدية *</label>
                      <select value={selectedCommune || ""} onChange={(e) => setSelectedCommune(Number(e.target.value))} required style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}>
                        <option value="">-- اختاري البلدية --</option>
                        {communes.map((c) => (
                          <option key={c.commune_id} value={c.commune_id}>{c.commune_name_arabic}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ marginBottom: "15px" }}>
                  <label style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>نوع التوصيل *</label>
                  <select value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)} required style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}>
                    <option value="home">توصيل للمنزل</option>
                    <option value="office">توصيل للمكتب</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: "15px" }}>
                  <label htmlFor="prodCarrier" style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>شركة التوصيل *</label>
                  <select id="prodCarrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} required style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}>
                    {(WILAYA_CARRIERS.find((w) => w.code === selectedWilaya)?.carriers || ["DHD", "Anderson", "ZR Express"]).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: "20px" }}>
                  <label style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px", display: "block" }}>تفاصيل العنوان (الحي، الشارع) *</label>
                  <input type="text" required value={addressDetails} onChange={(e) => setAddressDetails(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                </div>

                <div style={{ background: "#fff", color: "#2f101e", padding: "16px", borderRadius: "12px", margin: "20px 0", border: "1px solid #e8cba6" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "0.95rem" }}>
                    <span>سعر المنتج:</span>
                    <strong>{product.price.toLocaleString("fr-DZ")} دج</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "0.95rem" }}>
                    <span>تكلفة التوصيل:</span>
                    <strong>{shippingData?.fee.toLocaleString("fr-DZ") || 0} دج</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #f0e3d5", paddingTop: "12px", marginTop: "8px", fontWeight: 900, color: "#4a1c2e", fontSize: "1.1rem" }}>
                    <span>الإجمالي:</span>
                    <strong>{(product.price + (shippingData?.fee || 0)).toLocaleString("fr-DZ")} دج</strong>
                  </div>
                </div>

                <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "15px", fontSize: "1.1rem", borderRadius: "12px", background: "#4a1c2e", color: "#fff", border: "none", fontWeight: "bold", cursor: "pointer" }} disabled={submitting}>
                  {submitting ? "جاري إرسال الطلب..." : "تأكيد الطلب الآن"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}