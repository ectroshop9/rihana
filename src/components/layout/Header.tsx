"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { getCurrentUser, AuthUser } from "@/lib/auth";

export default function Header() {
  const { cartCount, wishlist } = useCart();
  const { openCart, openWishlist, showToast } = useUI();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    getCurrentUser().then(setUser);
  }, []);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = e.currentTarget.querySelector("input") as HTMLInputElement;
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
    if (input.value) showToast(`جاري البحث عن: ${input.value}`);
  };

  return (
    <header className="site-header" id="top">
      <div className="container">
        <div className="header-top">
          <a href="#top" className="brand-logo">
            <svg width="42" height="42" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <circle cx="32" cy="32" r="30" stroke="#f4d3b8" strokeWidth="1.5" strokeDasharray="4 3"/>
              <path d="M32 14C36 22 44 26 44 34C44 41 38.6 46 32 46C25.4 46 20 41 20 34C20 26 28 22 32 14Z" fill="#d9a07b" fillOpacity="0.25" stroke="#f4d3b8" strokeWidth="1.8"/>
              <path d="M32 19C32 19 26 28 32 42C38 28 32 19 32 19Z" fill="#f4d3b8"/>
              <path d="M21 32C15 29 13 35 19 39C23 41.5 27 40 30 38" stroke="#f4d3b8" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M43 32C49 29 51 35 45 39C41 41.5 37 40 34 38" stroke="#f4d3b8" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <div className="brand-logo-text">
              <span className="brand-script brand-logo-title gold-text">Rihana</span>
              <span className="brand-logo-sub">Santé &amp; Beauté</span>
              <span className="brand-logo-ar">ريحانة للصحة والجمال</span>
            </div>
          </a>

          <form className="search-bar" onSubmit={handleSearch} role="search">
            <input type="search" placeholder="ابحث عن منتج... (فيتامين سي، كولاجين، عطور)" aria-label="البحث عن منتج"/>
            <button type="submit" aria-label="بحث">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </form>

          <div className="header-actions">
            <Link href={user ? "/account" : "/login"} className="header-action-btn" style={{ textDecoration: "none" }}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span>{user ? user.username : "دخول"}</span>
            </Link>

            <button type="button" className="header-action-btn" onClick={openWishlist}>
              <span className="badge-count">{wishlist.length}</span>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              <span>المفضلة</span>
            </button>

            <button type="button" className="header-action-btn" onClick={openCart}>
              <span className="badge-count">{cartCount}</span>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              <span>سلة التسوق</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
