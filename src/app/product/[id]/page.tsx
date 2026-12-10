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

interface Commune {
  commune_id: number;
  commune_name_arabic: string;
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
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [selectedCommune, setSelectedCommune] = useState<number | null>(null);
  const [addressDetails, setAddressDetails] = useState("");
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

  // جلب الولايات
  useEffect(() => {
    const fetchWilayas = async () => {
      const { data } = await supabase.from("wilayas").select("id, name").eq("is_active", true).order("id");
      if (data) setWilayas(data);
    };
    fetchWilayas();
  }, []);

  // جلب البلديات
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

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!name.trim() || !phone.trim() || !selectedWilaya || !selectedCommune) {
      showToast("يرجى ملء جميع الحقول المطلوبة (الاسم، الهاتف، الولاية، البلدية)");
      return;
    }

    setSubmitting(true);

    const wilayaObj = wilayas.find((w) => w.id === selectedWilaya);
    const communeObj = communes.find((c) => c.commune_id === selectedCommune);
    const fullAddress = `${communeObj?.commune_name_arabic} - ${addressDetails}`;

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
        shipping_method_id: 1,
        wilaya_name: wilayaObj?.name || "",
        company_name: "Yalidine",
        delivery_type: "home",
        address: fullAddress,
        subtotal: product.price,
        shipping_fee: 0,
        discount: 0,
        total: product.price,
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
          المبلغ المطلوب عند الاستلام: {product.price.toLocaleString("fr-DZ")} دج
        </div>
        <button type="button" className="rose-pill-btn" style={{ padding: "10px 26px" }} onClick={closeAllOverlays}>مواصلة التسوق</button>
      </div>
    );

    showToast(`تم تسجيل طلبك #${orderNumber} بنجاح`);
  };

  if (loading) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd" }}>جاري التحميل...</div>;
  if (notFound || !product) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd" }}>المنتج غير موجود</div>;

  const isFav = wishlist.includes(product.id);

  return (
    <div style={{ minHeight: "100vh", background: "#f5eadd", padding: "20px" }} dir="rtl">
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "24px", boxShadow: "0 10px 30px rgba(0,0,0,0.08)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "32px" }}>
          <div style={{ background: "#f9eedf", borderRadius: "16px", padding: "20px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {product.image_url ? <img src={product.image_url} alt={product.ar_name} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <div style={{ fontSize: "5rem" }}>🧴</div>}
          </div>

          <div>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#2f101e" }}>{product.ar_name}</h1>
            <p style={{ fontSize: "1.8rem", fontWeight: 900, color: "#2f101e", margin: "16px 0" }}>{product.price.toLocaleString("fr-DZ")} دج</p>
            
            <div style={{ background: "#f9eedf", borderRadius: "16px", padding: "20px", border: "1px solid #e8cba6", marginTop: "20px" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2f101e", marginBottom: "16px" }}>اطلبي الآن مباشرة</h2>
              <form onSubmit={handleOrder}>
                <div className="form-group">
                  <label>الاسم الكامل *</label>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>رقم الهاتف *</label>
                  <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>الولاية *</label>
                  <select value={selectedWilaya || ""} onChange={(e) => setSelectedWilaya(Number(e.target.value))} required>
                    <option value="">-- اختاري الولاية --</option>
                    {wilayas.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                {selectedWilaya && (
                  <div className="form-group">
                    <label>البلدية *</label>
                    <select value={selectedCommune || ""} onChange={(e) => setSelectedCommune(Number(e.target.value))} required>
                      <option value="">-- اختاري البلدية --</option>
                      {communes.map((c) => <option key={c.commune_id} value={c.commune_id}>{c.commune_name_arabic}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label>تفاصيل العنوان (الحي، الشارع) *</label>
                  <input type="text" required value={addressDetails} onChange={(e) => setAddressDetails(e.target.value)} />
                </div>
                <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem", marginTop: "12px" }} disabled={submitting}>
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
