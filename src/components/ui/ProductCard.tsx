"use client";

import { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";

export default function ProductCard({ product }: { product: Product }) {
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const { openCart, openModal, showToast } = useUI();
  const isFav = wishlist.includes(product.id);

  const handleAddToCart = () => {
    addToCart(product.id);
    showToast(`تمت إضافة "${product.arName}" إلى السلة`);
  };

  const handleWishlist = () => {
    toggleWishlist(product.id);
    showToast(isFav ? "تمت الإزالة من المفضلة" : "تمت الإضافة إلى المفضلة ♥");
  };

  const handleProductClick = () => {
    openModal(
      product.arName,
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: "18px", alignItems: "center" }}>
        <img src={product.image} alt={product.arName} style={{ borderRadius: "16px", width: "100%", aspectRatio: "1/1", objectFit: "cover" }} />
        <div>
          <span className="product-badge">{product.badge}</span>
          <h4 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#2f101e", margin: "8px 0 4px" }}>{product.name}</h4>
          <div style={{ fontSize: "0.86rem", color: "#6c4654", marginBottom: "10px" }}>الحجم: {product.size}</div>
          <p style={{ fontSize: "0.92rem", color: "#3d1628", marginBottom: "14px" }}>{product.description}</p>
          <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#2f101e", marginBottom: "14px" }}>{product.price.toLocaleString("fr-DZ")} دج</div>
          <button
            type="button"
            className="add-to-cart-btn"
            onClick={() => {
              addToCart(product.id);
              openCart();
              showToast(`تمت إضافة "${product.arName}" إلى السلة`);
            }}
          >
            <span>أضيفي إلى السلة واطلبي الآن</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <article className="product-card">
      <div>
        <div className="product-card-top">
          <span className="product-badge">{product.badge}</span>
          <button
            type="button"
            className={`wishlist-btn ${isFav ? "active" : ""}`}
            aria-label="إضافة للمفضلة"
            onClick={handleWishlist}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill={isFav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
        </div>
        <div className="product-img-box" onClick={handleProductClick}>
          <img src={product.image} alt={product.arName} loading="lazy" />
        </div>
        <div className="product-cat-tag">{product.categoryLabel}</div>
        <h3 className="product-title" onClick={handleProductClick}>{product.name}</h3>
        <div style={{ fontSize: "0.8rem", color: "#6c4654", marginBottom: "8px" }}>{product.arName}</div>
      </div>
      <div>
        <div className="product-price">{product.price.toLocaleString("fr-DZ")} دج</div>
        <button type="button" className="add-to-cart-btn" onClick={handleAddToCart}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="9" cy="21" r="1"></circle>
            <circle cx="20" cy="21" r="1"></circle>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
          </svg>
          <span>أضيفي إلى السلة</span>
        </button>
      </div>
    </article>
  );
}
