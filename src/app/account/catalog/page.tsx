"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function AccountCatalogPage() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <div style={{ background: "#fffaf3", borderRadius: "20px", padding: isMobile ? "12px" : "24px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
      <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e", marginBottom: "16px", textAlign: "center" }}>
        كتالوج Ultimate Health & Beauty
      </h1>

      <p style={{ fontSize: "0.9rem", color: "#6c4654", textAlign: "center", marginBottom: "20px" }}>
        تصفحي أحدث المنتجات بلمسة واحدة. يمكنك تقليب الصفحات بإصبعك.
      </p>

      {/* حاوية الكتاب التفاعلي */}
      <div style={{
        position: "relative",
        width: "100%",
        height: isMobile ? "550px" : "700px",
        borderRadius: "12px",
        overflow: "hidden",
        border: "1px solid #e8cba6"
      }}>
        <iframe
          allowFullScreen
          allow="autoplay; fullscreen; clipboard-write"
          scrolling="no"
          style={{ width: "100%", height: "100%", border: "none" }}
          src="https://heyzine.com/flip-book/b40935ed80.html"
        ></iframe>
      </div>

      <div style={{ textAlign: "center", marginTop: "20px" }}>
        <Link href="/" style={{ fontSize: "0.9rem", color: "#4a1c2e", fontWeight: 700 }}>
          ← العودة إلى المتجر
        </Link>
      </div>
    </div>
  );
}