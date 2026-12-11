"use client";

import { useUI } from "@/context/UIContext";

export default function Footer() {
  const { openModal, showToast } = useUI();

  const handleNewsletter = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = (e.currentTarget.elements.namedItem("email") as HTMLInputElement).value;
    if (email) {
      showToast("شكراً لاشتراكك! ستصلك أحدث العروض قريباً");
      e.currentTarget.reset();
    }
  };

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
          </div>

          <div>
            <h3 className="footer-heading">تابعينا للاستفادة من آخر العروض</h3>
            <p style={{ fontSize: "0.86rem", color: "#f3dfc5" }}>اشتركي في نشرتنا البريدية للحصول على تخفيضات حصرية.</p>
            <form className="newsletter-form" onSubmit={handleNewsletter}>
              <input type="email" name="email" required placeholder="أدخلي بريدك الإلكتروني" />
              <button type="submit">إرسال</button>
            </form>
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
              <li><button type="button" onClick={() => openModal(
                "كن معنا موزعاً",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.9, color: "#3d1628", textAlign: "center" }}>
                  <p style={{ marginBottom: "16px", fontWeight: 700, fontSize: "1.05rem" }}>
                    انضم إلى شبكة موزعي Rihana وابدأ بتحقيق أرباح إضافية!
                  </p>
                  <p style={{ marginBottom: "16px" }}>
                    نوفر لك منتجات أصلية 100%، عمولات مجزية، ودعماً مستمراً لتبدأ رحلتك في عالم التجارة الإلكترونية بثقة.
                  </p>
                  <a 
                    href="https://ultimatedz.com/sponsor/499d9afe5b4f88f2585fbff224d8c0f5" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ 
                      display: "inline-block", 
                      background: "#4a1c2e", 
                      color: "#fff", 
                      padding: "12px 32px", 
                      borderRadius: "8px", 
                      fontWeight: "bold", 
                      textDecoration: "none",
                      marginTop: "8px"
                    }}
                  >
                    سجل الآن كموزع ←
                  </a>
                </div>
              )}>كن معنا موزعاً</button></li>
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
