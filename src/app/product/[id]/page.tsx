"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { getCurrentUser, AuthUser } from "@/lib/auth";

interface Product {
  id: string;
  name: string;
  ar_name: string;
  category_id: number | null;
  price: number;
  badge: string | null;
  best_seller: boolean;
  size: string | null;
  image_url: string | null;
  description: string | null;
  stock: number;
}

interface Category {
  id: number;
  label: string;
}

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

export default function ProductPage() {
  const params = useParams();
  const router = useRouter();
  const { addToCart, wishlist, toggleWishlist } = useCart();
  const { openModal, showToast, closeAllOverlays } = useUI();

  const [product, setProduct] = useState<Product | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [selectedWilaya, setSelectedWilaya] = useState<number | null>(null);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<number | null>(null);
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const id = params?.id as string;

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      if (u?.username) setName(u.username);
    });
  }, []);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .eq("is_active", true)
        .single();

      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProduct(data);

      if (data.category_id) {
        const { data: catData } = await supabase
          .from("categories")
          .select("id, label")
          .eq("id", data.category_id)
          .single();
        if (catData) setCategory(catData);
      }

      setLoading(false);
    };
    fetchProduct();
  }, [id]);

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

  const selectedMethod = shippingMethods.find((m) => m.id === selectedShipping);
  const shippingFee = 0;
  const total = product ? product.price + shippingFee : 0;

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!name.trim() || !phone.trim() || !address.trim() || !selectedWilaya || !selectedShipping) {
      showToast("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    setSubmitting(true);

    const wilayaObj = wilayas.find((w) => w.id === selectedWilaya);

    const items = [{
      product_id: product.id,
      product_name: product.name,
      price_at_time: product.price,
      qty: 1,
    }];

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
        subtotal: product.price,
        shipping_fee: shippingFee,
        discount: 0,
        total: total,
        items,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "حدث خطأ أثناء إرسال الطلب");
      setSubmitting(false);
      return;
    }

    const orderNumber = data.order.order_number;
    setSubmitting(false);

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

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd" }}>
        <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "#4a1c2e" }}>جاري التحميل...</p>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f5eadd", padding: "20px", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#2f101e", marginBottom: "12px" }}>المنتج غير موجود</h1>
        <p style={{ fontSize: "0.95rem", color: "#6c4654", marginBottom: "20px" }}>ربما تم حذف المنتج أو أن الرابط غير صحيح.</p>
        <a href="/" style={{ background: "#4a1c2e", color: "#fff", padding: "12px 24px", borderRadius: "999px", fontWeight: 700 }}>العودة إلى المتجر</a>
      </div>
    );
  }

  const isFav = wishlist.includes(product.id);

  return (
    <div style={{ minHeight: "100vh", background: "#f5eadd", padding: "20px" }} dir="rtl">
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ marginBottom: "20px" }}>
          <button onClick={() => router.push("/")} style={{ background: "transparent", color: "#4a1c2e", fontWeight: 700, fontSize: "0.9rem" }}>
            ← العودة إلى المتجر
          </button>
        </div>

        <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "24px", boxShadow: "0 10px 30px rgba(0,0,0,0.08)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "32px", alignItems: "start" }}>
          <div style={{ background: "#f9eedf", borderRadius: "16px", padding: "20px", display: "flex", alignItems: "center", justifyContent: "center", aspectRatio: "1/1" }}>
            {product.image_url ? (
              <img src={product.image_url} alt={product.ar_name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            ) : (
              <div style={{ fontSize: "5rem" }}>🧴</div>
            )}
          </div>

          <div>
            {product.badge && (
              <span style={{ background: "#d4af37", color: "#2f101e", padding: "4px 12px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 800 }}>
                {product.badge}
              </span>
            )}
            <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#2f101e", margin: "12px 0 4px" }}>{product.ar_name}</h1>
            <p style={{ fontSize: "0.9rem", color: "#6c4654", marginBottom: "4px" }}>{product.name}</p>
            {category && <p style={{ fontSize: "0.85rem", color: "#d49873", fontWeight: 700, marginBottom: "12px" }}>القسم: {category.label}</p>}

            <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#2f101e", margin: "16px 0" }}>
              {product.price.toLocaleString("fr-DZ")} دج
            </div>

            {product.size && (
              <p style={{ fontSize: "0.9rem", color: "#3d1628", marginBottom: "12px" }}>
                <strong>الحجم:</strong> {product.size}
              </p>
            )}

            <p style={{ fontSize: "0.92rem", color: "#3d1628", lineHeight: 1.8, marginBottom: "16px" }}>{product.description}</p>

            <p style={{ fontSize: "0.85rem", color: product.stock > 0 ? "#2a7a2a" : "#a33", fontWeight: 700, marginBottom: "20px" }}>
              {product.stock > 0 ? `✓ متوفر (${product.stock} قطعة)` : "✗ غير متوفر حالياً"}
            </p>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "24px" }}>
              <button
                onClick={() => { addToCart(product.id); showToast(`تمت إضافة ${product.ar_name} إلى السلة`); }}
                style={{ flex: 1, minWidth: "150px", background: "linear-gradient(135deg, #4a1c2e, #2f101e)", color: "#fff", padding: "12px 20px", borderRadius: "999px", fontWeight: 800, fontSize: "0.9rem", cursor: "pointer" }}
              >
                أضيفي إلى السلة
              </button>
              <button
                onClick={() => toggleWishlist(product.id)}
                style={{ background: isFav ? "#a33" : "#fff", color: isFav ? "#fff" : "#a33", border: "2px solid #a33", padding: "12px 20px", borderRadius: "999px", fontWeight: 800, cursor: "pointer" }}
              >
                ♥ {isFav ? "في المفضلة" : "المفضلة"}
              </button>
            </div>

            {/* نموذج الطلب المباشر */}
            <div style={{ background: "#f9eedf", borderRadius: "16px", padding: "20px", border: "1px solid #e8cba6" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2f101e", marginBottom: "16px" }}>اطلبي الآن مباشرة</h2>
              <form onSubmit={handleOrder}>
                <div className="form-group">
                  <label>الاسم الكامل *</label>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: سارة بن علي" />
                </div>
                <div className="form-group">
                  <label>رقم الهاتف *</label>
                  <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05XX XX XX XX" />
                </div>
                <div className="form-group">
                  <label>الولاية *</label>
                  <select value={selectedWilaya || ""} onChange={(e) => setSelectedWilaya(Number(e.target.value))} required>
                    <option value="">-- اختاري الولاية --</option>
                    {wilayas.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                {selectedWilaya && shippingMethods.length > 0 && (
                  <div className="form-group">
                    <label>نوع التوصيل *</label>
                    {shippingMethods.map((m) => (
                      <label key={m.id} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px", cursor: "pointer" }}>
                        <input type="radio" name="shipping" value={m.id} checked={selectedShipping === m.id} onChange={() => setSelectedShipping(m.id)} />
                        <span>{m.delivery_type === "home" ? "🏠 للمنزل" : "🏢 للمكتب"} — {m.fee === 0 ? "مجاني" : `${m.fee} دج`}</span>
                      </label>
                    ))}
                  </div>
                )}
                <div className="form-group">
                  <label>البلدية / العنوان *</label>
                  <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="الحي، الشارع أو نقطة الاستلام" />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "12px 0", fontWeight: 800, fontSize: "1.1rem", color: "#2f101e" }}>
                  <span>الإجمالي:</span>
                  <span>{total.toLocaleString("fr-DZ")} دج</span>
                </div>
                <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem" }} disabled={submitting}>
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
