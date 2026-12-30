"use client";

import { useUI } from "@/context/UIContext";

export default function HeroSection() {
  const { showToast } = useUI();

  const handleShopNow = () => {
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
    showToast("مرحباً بكِ في متجر ريحانة!");
  };

  return (
    <section className="hero-section">
      <div className="container">
        <div className="hero-card">
          <img src="/assets/images/hero-banner.jpg" alt="ريحانة للصحة والجمال" className="hero-bg-img" loading="eager" fetchPriority="high" decoding="async"/>
          <div className="hero-overlay"></div>

          <div className="hero-content">
            <h1 className="hero-title">جمالك يستحق الأفضل</h1>
            <p className="hero-subtitle">مع ريحانة للصحة والجمال</p>
            <span className="hero-tagline">منتجات مختارة بعناية ... لجمال يدوم</span>
            <div className="hero-cta-row">
              <button type="button" className="rose-pill-btn hero-cta-btn" onClick={handleShopNow}>
                <span>تسوقي الآن</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="19" y1="12" x2="5" y2="12"></line>
                  <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
              </button>
            </div>
          </div>

          <div className="hero-features">
            <div className="hero-feature-pill">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
              </svg>
              <span>جودة عالية ومضمونة</span>
            </div>
            <div className="hero-feature-pill">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span>خدمة توصيل سريعة</span>
            </div>
            <div className="hero-feature-pill">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                <line x1="7" y1="7" x2="7.01" y2="7"></line>
              </svg>
              <span>أسعار تنافسية</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
