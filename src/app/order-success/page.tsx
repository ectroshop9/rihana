"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";

function SuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const orderNumber = searchParams.get("order") || "";
  const name = searchParams.get("name") || "";
  const total = searchParams.get("total") || "0";
  const wilaya = searchParams.get("wilaya") || "";

  return (
    <div style={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", background: "#fdfbf7" }}>
      <div style={{ background: "#fff", padding: "40px 20px", borderRadius: "20px", maxWidth: "500px", width: "100%", textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
        
        <div style={{ width: 80, height: 80, margin: "0 auto 20px", borderRadius: "50%", background: "#3d1628", color: "#f4d3b8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2.5rem" }}>
          ✓
        </div>

        <h1 style={{ fontSize: "1.8rem", fontWeight: 800, color: "#2f101e", marginBottom: "10px" }}>شكراً لك، {name}!</h1>
        
        <p style={{ fontSize: "1rem", color: "#522037", marginBottom: "20px", lineHeight: 1.6 }}>
          تم تسجيل طلبك رقم <strong style={{ color: "#3d1628" }}>#{orderNumber}</strong> بنجاح. 
          سيتصل بك فريقنا قريباً لتأكيد التوصيل إلى <strong>{wilaya}</strong>.
        </p>

        <div style={{ background: "#f9eedf", padding: "15px", borderRadius: "12px", marginBottom: "30px", fontSize: "1.1rem", fontWeight: 700, color: "#2f101e" }}>
          المبلغ المطلوب عند الاستلام: {Number(total).toLocaleString("fr-DZ")} دج
        </div>

        <button 
          onClick={() => router.push("/")} 
          className="rose-pill-btn" 
          style={{ width: "100%", padding: "14px", fontSize: "1.1rem" }}
        >
          مواصلة التسوق
        </button>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: "center", padding: "50px" }}>جاري التحميل...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
