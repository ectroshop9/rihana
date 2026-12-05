"use client";

import { useUI } from "@/context/UIContext";

export default function Navbar() {
  const { openModal } = useUI();

  return (
    <nav className="header-nav" aria-label="التنقل الرئيسي">
      <div className="container nav-inner">
        <div className="nav-links">
          <a href="#top" className="nav-link active">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
            </svg>
            <span>الرئيسية</span>
          </a>
          <button type="button" className="nav-link" onClick={() => openModal("من نحن - ريحانة للصحة والجمال", <div>قريباً...</div>)}>من نحن</button>
          <button type="button" className="nav-link" onClick={() => openModal("سياسة الاسترجاع والاستبدال", <div>قريباً...</div>)}>سياسة الاسترجاع والاستبدال</button>
          <button type="button" className="nav-link" onClick={() => openModal("شروط الاستخدام", <div>قريباً...</div>)}>شروط الاستخدام</button>
        </div>

        <button type="button" className="rose-pill-btn cod-pill" onClick={() => openModal("خدمة الدفع عند الاستلام", <div>قريباً...</div>)}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <rect x="1" y="3" width="15" height="13"></rect>
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
            <circle cx="5.5" cy="18.5" r="2.5"></circle>
            <circle cx="18.5" cy="18.5" r="2.5"></circle>
          </svg>
          <span>الدفع عند الاستلام</span>
        </button>
      </div>
    </nav>
  );
}
