"use client";

import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";

export default function CartDrawer() {
  const { cart, updateQty, removeFromCart, cartSubtotal, getProduct } = useCart();
  const { isCartOpen, closeCart, openModal, showToast } = useUI();

  const shipping = cartSubtotal >= 10000 ? 0 : 600;
  const total = cartSubtotal + shipping;

  const handleCheckout = () => {
    if (cart.length === 0) {
      showToast("سلة التسوق فارغة، أضيفي منتجاً أولاً");
      return;
    }
    closeCart();
    openModal("تأكيد الطلب - الدفع عند الاستلام", <CheckoutFormPlaceholder />);
  };

  return (
    <>
      <div className={`backdrop ${isCartOpen ? "open" : ""}`} onClick={closeCart} />
      <aside className={`cart-drawer ${isCartOpen ? "open" : ""}`} aria-label="سلة التسوق">
        <div className="drawer-header">
          <h3 style={{ fontWeight: 800, fontSize: "1.1rem" }}>سلة التسوق</h3>
          <button type="button" onClick={closeCart} style={{ color: "#f4d3b8", fontSize: "1.3rem" }} aria-label="إغلاق">✕</button>
        </div>
        <div className="drawer-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 16px", color: "#6c4654" }}>
              <p style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "6px" }}>سلة التسوق فارغة حالياً</p>
              <p style={{ fontSize: "0.86rem" }}>أضيفي منتجاتك المفضلة للاستفادة من خدمة الدفع عند الاستلام.</p>
            </div>
          ) : (
            cart.map((item) => {
              const p = getProduct(item.id);
              if (!p) return null;
              return (
                <div key={item.id} className="cart-item">
                  <img src={p.image} alt={p.arName} />
                  <div className="cart-item-info">
                    <div className="cart-item-title">{p.name}</div>
                    <div className="cart-item-price">{p.price.toLocaleString("fr-DZ")} دج</div>
                    <div className="qty-controls">
                      <button type="button" onClick={() => updateQty(p.id, -1)} aria-label="إنقاص">-</button>
                      <span style={{ fontWeight: 700, fontSize: "0.88rem" }}>{item.qty}</span>
                      <button type="button" onClick={() => updateQty(p.id, 1)} aria-label="زيادة">+</button>
                    </div>
                  </div>
                  <button type="button" onClick={() => removeFromCart(p.id)} style={{ color: "#a33", fontSize: "0.8rem", fontWeight: 700 }} aria-label="حذف">حذف</button>
                </div>
              );
            })
          )}
        </div>
        <div className="drawer-footer">
          <div className="summary-row"><span>المجموع الفرعي:</span><strong>{cartSubtotal.toLocaleString("fr-DZ")} دج</strong></div>
          <div className="summary-row"><span>التوصيل التقديري:</span><strong>{shipping === 0 ? "مجاني" : `${shipping.toLocaleString("fr-DZ")} دج`}</strong></div>
          <div className="summary-row summary-total"><span>الإجمالي:</span><strong>{total.toLocaleString("fr-DZ")} دج</strong></div>
          <button
            type="button"
            className="rose-pill-btn"
            style={{ width: "100%", padding: "12px", marginTop: "10px", fontSize: "0.96rem" }}
            onClick={handleCheckout}
            disabled={cart.length === 0}
          >
            إتمام الطلب (الدفع عند الاستلام)
          </button>
        </div>
      </aside>
    </>
  );
}

function CheckoutFormPlaceholder() {
  return <div>جاري تحميل نموذج الطلب...</div>;
}
