"use client";

import { useUI } from "@/context/UIContext";

export default function Footer() {
  const { openModal } = useUI();


  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-script gold-text" style={{ fontSize: "2rem", lineHeight: 1 }}>Rihana</div>
            <div style={{ fontSize: "0.85rem", color: "#f4d3b8", marginBottom: "6px" }}>Santé &amp; Beauté</div>
            <p style={{ fontSize: "0.9rem", color: "#f3dfc5" }}>
              ريحانة للصحة والجمال — موزع معتمد لشركة Ultimate Health &amp; Beauty. وجهتك الأولى لمنتجات العناية الأصلية والتوصيل السريع لجميع ولايات الجزائر.
            </p>
            <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
              <a
                href="https://www.facebook.com/rihanabeauty.dz"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="فيسبوك ريحانة"
                title="فيسبوك ريحانة"
                style={{ width: "40px", height: "40px", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#1877f2", color: "#fff", textDecoration: "none" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5Z" /></svg>
              </a>
              <a
                href="https://www.instagram.com/riha.nabio/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="إنستغرام ريحانة"
                title="إنستغرام ريحانة"
                style={{ width: "40px", height: "40px", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)", color: "#fff", textDecoration: "none" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" /></svg>
              </a>
              <a
                href="https://www.tiktok.com/@rihanapub"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="تيك توك ريحانة"
                title="تيك توك ريحانة"
                style={{ width: "40px", height: "40px", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#000", color: "#fff", textDecoration: "none", border: "1px solid rgba(255,255,255,0.35)" }}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2 1.8 3.5 3.9 3.7v3c-1.5 0-2.9-.5-3.9-1.3v6.4c0 3.4-2.5 5.7-5.8 5.7A5.6 5.6 0 0 1 5 15a5.6 5.6 0 0 1 5.8-5.6c.3 0 .7 0 1 .1v3.2a2.6 2.6 0 0 0-1-.2 2.5 2.5 0 0 0-2.6 2.5 2.5 2.5 0 0 0 2.6 2.5c1.5 0 2.6-1.1 2.6-2.8V3h3.2Z" /></svg>
              </a>
              <a
                href="https://www.youtube.com/@rihana.beauty"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="يوتيوب ريحانة"
                title="يوتيوب ريحانة"
                style={{ width: "40px", height: "40px", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#ff0000", color: "#fff", textDecoration: "none" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 12s0-3.3-.4-4.8a2.5 2.5 0 0 0-1.8-1.8C19.3 5 12 5 12 5s-7.3 0-8.8.4A2.5 2.5 0 0 0 1.4 7.2C1 8.7 1 12 1 12s0 3.3.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.5.4 8.8.4 8.8.4s7.3 0 8.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.5.4-4.8.4-4.8ZM9.8 15.5v-7l6 3.5-6 3.5Z" /></svg>
              </a>
              <a
                href="https://www.pinterest.com/ectroshop9/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="بينترست ريحانة"
                title="بينترست ريحانة"
                style={{ width: "40px", height: "40px", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#E60023", color: "#fff", textDecoration: "none" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.5 2 2 6.5 2 12c0 4.2 2.6 7.8 6.3 9.3-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.4 1.8-2.4.9 0 1.3.6 1.3 1.4 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.5 1.9 1.9 0 3.3-2 3.3-4.8 0-2.5-1.8-4.3-4.4-4.3a4.6 4.6 0 0 0-4.8 4.6c0 .9.4 1.9.8 2.4.1.1.1.2.1.3l-.3 1.1c0 .2-.2.2-.4.1-1.2-.6-2-2.3-2-3.8 0-3.1 2.2-5.9 6.5-5.9 3.4 0 6 2.4 6 5.7 0 3.4-2.1 6.1-5.1 6.1-1 0-1.9-.5-2.3-1.1l-.6 2.4c-.2.9-.8 2-1.2 2.6.9.3 1.9.4 2.9.4 5.5 0 10-4.5 10-10S17.5 2 12 2Z" /></svg>
              </a>
            </div>
          </div>

          <div>
            <h3 className="footer-heading">روابط مهمة</h3>
            <ul className="footer-links-list">
              <li><button type="button" onClick={() => openModal(
                "من نحن - ريحانة للصحة والجمال",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.9, color: "#3d1628" }}>
                  <p style={{ marginBottom: "12px" }}>
                    <strong>Rihana Santé &amp; Beauté</strong> هو متجر جزائري متخصص في منتجات العناية بالبشرة والشعر والجسم، المكياج والعطور الفاخرة.
                  </p>
                  <p style={{ marginBottom: "12px" }}>
                    نحن <strong>موزع معتمد</strong> لشركة <strong>Ultimate Health &amp; Beauty</strong>، أول شركة جزائرية متخصصة في البيع المباشر للمكملات الغذائية ومستحضرات التجميل عالية الجودة.
                  </p>
                  <ul style={{ paddingRight: "20px", marginBottom: "12px", listStyleType: "disc" }}>
                    <li style={{ marginBottom: "6px" }}><strong>أصلية 100%</strong> ومضمونة من المصدر.</li>
                    <li style={{ marginBottom: "6px" }}><strong>مصنوعة من مكونات طبيعية</strong> وخاضعة لرقابة صارمة على الجودة.</li>
                    <li style={{ marginBottom: "6px" }}><strong>بأسعار مناسبة</strong> تنافس السوق.</li>
                  </ul>
                </div>
              )}>من نحن</button></li>
              <li><button type="button" onClick={() => openModal(
                "سياسة الاسترجاع والاستبدال",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
                  <p style={{ marginBottom: "10px" }}>نضمن لكِ حق استبدال أو استرجاع أي منتج خلال <strong>7 أيام</strong> من تاريخ الاستلام في حال وجود أي خلل مصنعي أو عدم تطابق مع الطلب.</p>
                  <p>نلتزم بسياسة استرجاع عادلة وشفافة، لأن رضاك هو أساس تعاملنا.</p>
                </div>
              )}>سياسة الاسترجاع والاستبدال</button></li>
              <li><button type="button" onClick={() => openModal(
                "شروط الاستخدام",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
                  <p style={{ marginBottom: "10px" }}>جميع الأسعار المعروضة بالدينار الجزائري (دج) وتشمل الضمان على أصالة المنتجات.</p>
                  <p>يتم تأكيد الطلبات عبر الهاتف قبل الشحن لضمان دقة العنوان وموعد التسليم.</p>
                </div>
              )}>شروط الاستخدام</button></li>
              
              {/* رابط كن معنا موزعاً - ينتقل إلى الصفحة المستقلة */}
              <li><a href="/become-distributor" style={{ color: "inherit", textDecoration: "none" }}>كن معنا موزعاً</a></li>

              <li><button type="button" onClick={() => openModal(
                "الدفع عند الاستلام",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
                  <p>تسوقي بكل أمان وراحة: لا حاجة لبطاقة بنكية! ادفعي نقداً لمندوب التوصيل عند استلام طلبيتك ومعاينتها.</p>
                </div>
              )}>الدفع عند الاستلام</button></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          ♡ © 2026 ريحانة للصحة والجمال - جميع الحقوق محفوظة ♡
        </div>
      </div>
    </footer>
  );
}
