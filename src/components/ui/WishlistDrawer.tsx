"use client";

import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";

export default function WishlistDrawer() {
  const { wishlist, products, toggleWishlist, addToCart } = useCart();
  const { isWishlistOpen, closeWishlist, showToast } = useUI();

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <>
      <div className={`backdrop ${isWishlistOpen ? "open" : ""}`} onClick={closeWishlist} />
      <aside className={`cart-drawer ${isWishlistOpen ? "open" : ""}`} aria-label="المفضلة">
        <div className="drawer-header">
          <h3 style={{ fontWeight: 800, fontSize: "1.1rem" }}>المفضلة ({wishlistProducts.length})</h3>
          <button type="button" onClick={closeWishlist} style={{ color: "#f4d3b8", fontSize: "1.3rem" }} aria-label="إغلاق">✕</button>
        </div>
        <div className="drawer-body">
          {wishlistProducts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 16px", color: "#6c4654" }}>
              <p style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "6px" }}>قائمة المفضلة فارغة</p>
              <p style={{ fontSize: "0.86rem" }}>أضيفي منتجاتك المفضلة بالضغط على القلب ♥</p>
            </div>
          ) : (
            wishlistProducts.map((p) => (
              <div key={p.id} className="cart-item">
                <img src={p.image} alt={p.arName} />
                <div className="cart-item-info">
                  <div className="cart-item-title">{p.name}</div>
                  <div className="cart-item-price">{p.price.toLocaleString("fr-DZ")} دج</div>
                  <div style={{ display: "flex", gap: "6px", marginTop: "6px" }}>
                    <button
                      type="button"
                      onClick={() => { addToCart(p.id); showToast(`تمت إضافة ${p.arName} إلى السلة`); }}
                      style={{ background: "#4a1c2e", color: "#fff", padding: "4px 10px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}
                    >
                      أضيفي للسلة
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(p.id)}
                      style={{ background: "#a33", color: "#fff", padding: "4px 10px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}
                    >
                      حذف
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </>
  );
}
