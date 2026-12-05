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
            <p style={{ fontSize: "0.9rem", color: "#f3dfc5" }}>ريحانة للصحة والجمال — وجهتك الأولى لمنتجات العناية الأصلية والتوصيل السريع لجميع ولايات الجزائر.</p>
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
                <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
                  <p style={{ marginBottom: "10px" }}><strong>Rihana Santé &amp; Beauté</strong> هو متجر جزائري متخصص في منتجات العناية بالبشرة والشعر والجسم، المكياج والعطور الفاخرة.</p>
                  <p>نحرص على اختيار منتجات أصلية ومضمونة 100% بأسعار تنافسية مع خدمة توصيل سريعة إلى 58 ولاية وإمكانية الدفع عند الاستلام.</p>
                </div>
              )}>من نحن</button></li>
              <li><button type="button" onClick={() => openModal(
                "سياسة الاسترجاع والاستبدال",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
                  <p style={{ marginBottom: "10px" }}>نضمن لكِ حق استبدال أو استرجاع أي منتج خلال <strong>7 أيام</strong> من تاريخ الاستلام في حال وجود أي خلل مصنعي أو عدم تطابق مع الطلب.</p>
                  <p>يشترط أن يكون المنتج في عبوته الأصلية غير مفتوح، وسيتكفل فريق خدمة العملاء بترتيب عملية الاستبدال مجاناً.</p>
                </div>
              )}>سياسة الاسترجاع والاستبدال</button></li>
              <li><button type="button" onClick={() => openModal(
                "شروط الاستخدام",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
                  <p style={{ marginBottom: "10px" }}>جميع الأسعار المعروضة بالدينار الجزائري (دج) وتشمل الضمان على أصالة المنتجات.</p>
                  <p>يتم تأكيد الطلبات عبر الهاتف قبل الشحن لضمان دقة العنوان وموعد التسليم. التوصيل مجاني للطلبات التي تتجاوز 10,000 دج.</p>
                </div>
              )}>شروط الاستخدام</button></li>
              <li><button type="button" onClick={() => openModal(
                "الدفع عند الاستلام",
                <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
                  <p>تسوقي بكل أمان وراحة: لا حاجة لبطاقة بنكية! ادفعي نقداً لمندوب التوصيل عند استلام طلبيتك ومعاينتها. متوفر في جميع الولايات الـ 58.</p>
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
