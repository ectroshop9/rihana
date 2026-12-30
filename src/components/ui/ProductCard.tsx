"use client";

import Image from "next/image";
import Link from "next/link";
import { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";

export default function ProductCard({ product }: { product: Product }) {
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const { showToast } = useUI();
  const isFav = wishlist.includes(product.id);

  const handleAddToCart = () => {
    addToCart(product.id);
    showToast(`تمت إضافة "${product.arName}" إلى السلة`);
  };

  const handleWishlist = () => {
    toggleWishlist(product.id);
    showToast(isFav ? "تمت الإزالة من المفضلة" : "تمت الإضافة إلى المفضلة ♥");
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
        <Link href={`/product/${product.id}`} className="product-img-box">
          {product.image ? (
            <Image
              src={product.image}
              alt={product.arName}
              width={300}
              height={300}
              loading="lazy"
              sizes="(max-width: 768px) 50vw, 25vw"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "3rem" }}>🧴</div>
          )}
        </Link>
        <div className="product-cat-tag">{product.categoryLabel}</div>
        <Link href={`/product/${product.id}`} style={{ textDecoration: "none" }}>
          <h3 className="product-title">{product.name}</h3>
        </Link>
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
