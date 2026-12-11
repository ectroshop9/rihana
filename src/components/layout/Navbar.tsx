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
          <button type="button" className="nav-link" onClick={() => openModal(
            "من نحن - ريحانة للصحة والجمال",
            <div style={{ fontSize: "0.95rem", lineHeight: 1.9, color: "#3d1628" }}>
              <p style={{ marginBottom: "12px" }}>
                <strong>Rihana Santé &amp; Beauté</strong> هو متجر جزائري متخصص في منتجات العناية بالبشرة والشعر والجسم، المكياج والعطور الفاخرة.
              </p>
              <p style={{ marginBottom: "12px" }}>
                نحن <strong>موزع معتمد</strong> لشركة <strong>Ultimate Health &amp; Beauty</strong>، أول شركة جزائرية متخصصة في البيع المباشر للمكملات الغذائية ومستحضرات التجميل عالية الجودة. هذا يعني أن جميع منتجاتنا:
              </p>
              <ul style={{ paddingRight: "20px", marginBottom: "12px", listStyleType: "disc" }}>
                <li style={{ marginBottom: "6px" }}><strong>أصلية 100%</strong> ومضمونة من المصدر.</li>
                <li style={{ marginBottom: "6px" }}><strong>مصنوعة من مكونات طبيعية</strong> وخاضعة لرقابة صارمة على الجودة.</li>
                <li style={{ marginBottom: "6px" }}><strong>بأسعار مناسبة</strong> تنافس السوق، مع توصيل سريع لجميع الولايات.</li>
              </ul>
              <p>
                رؤيتنا: أن نكون وجهتك الأولى للجمال والصحة في الجزائر، من خلال تقديم منتجات عالمية الجودة وخدمة عملاء استثنائية.
              </p>
            </div>
          )}>من نحن</button>

          <button type="button" className="nav-link" onClick={() => openModal(
            "سياسة الاسترجاع والاستبدال",
            <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
              <p style={{ marginBottom: "10px" }}>نضمن لكِ حق استبدال أو استرجاع أي منتج خلال <strong>7 أيام</strong> من تاريخ الاستلام في حال وجود أي خلل مصنعي أو عدم تطابق مع الطلب.</p>
              <p style={{ marginBottom: "10px" }}>يشترط أن يكون المنتج في عبوته الأصلية غير مفتوح، وسيتكفل فريق خدمة العملاء بترتيب عملية الاستبدال مجاناً.</p>
              <p>نلتزم بسياسة استرجاع عادلة وشفافة، لأن رضاك هو أساس تعاملنا.</p>
            </div>
          )}>سياسة الاسترجاع والاستبدال</button>

          <button type="button" className="nav-link" onClick={() => openModal(
            "شروط الاستخدام",
            <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
              <p style={{ marginBottom: "10px" }}>جميع الأسعار المعروضة بالدينار الجزائري (دج) وتشمل الضمان على أصالة المنتجات.</p>
              <p style={{ marginBottom: "10px" }}>يتم تأكيد الطلبات عبر الهاتف قبل الشحن لضمان دقة العنوان وموعد التسليم. التوصيل مجاني للطلبات التي تتجاوز 10,000 دج.</p>
              <p>باستخدامك لهذا الموقع، فإنك توافقين على هذه الشروط. نحتفظ بالحق في تحديثها في أي وقت.</p>
            </div>
          )}>شروط الاستخدام</button>

          {/* الرابط الجديد لصفحة كن معنا موزعاً */}
          <a href="/become-distributor" className="nav-link" style={{ textDecoration: "none" }}>
            كن معنا موزعاً
          </a>
        </div>

        <button type="button" className="rose-pill-btn cod-pill" onClick={() => openModal(
          "خدمة الدفع عند الاستلام",
          <div style={{ fontSize: "0.95rem", lineHeight: 1.8, color: "#3d1628" }}>
            <p style={{ marginBottom: "10px" }}>تسوقي بكل أمان وراحة: لا حاجة لبطاقة بنكية! ادفعي نقداً لمندوب التوصيل عند استلام طلبيتك ومعاينتها.</p>
            <p>متوفر في جميع الولايات الـ 58 خلال 24 إلى 72 ساعة.</p>
          </div>
        )}>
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
