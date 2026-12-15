"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getCurrentUser, logoutUser, AuthUser } from "@/lib/auth";

const menuItems = [
  { href: "/account", label: "الملف الشخصي", icon: "👤" },
  { href: "/account/catalog", label: "تصفح الكتالوج", icon: "🛍️" },
  { href: "/account/orders", label: "طلباتي", icon: "📦" },
  { href: "/account/rewards", label: "مكافآتي", icon: "🎁" },
  { href: "/account/settings", label: "الإعدادات", icon: "⚙️" },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    getCurrentUser().then((u) => {
      if (!u) {
        router.push("/login");
        return;
      }
      setUser(u);
      setLoading(false);
    });
  }, [router]);

  const handleLogout = async () => {
    await logoutUser();
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5eadd" }}>
        <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "#4a1c2e" }}>جاري التحميل...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f5eadd" }} dir="rtl">
      <aside style={{
        width: "240px",
        background: "linear-gradient(180deg, #2f101e, #4a1c2e)",
        color: "#fffaf3",
        padding: "20px 0",
        display: "flex",
        flexDirection: "column",
        position: "fixed",
        top: 0,
        right: 0,
        height: "100vh",
        zIndex: 50,
        transition: "transform 0.3s ease",
        transform: sidebarOpen ? "translateX(0)" : "translateX(100%)",
        boxShadow: sidebarOpen ? "-4px 0 20px rgba(0,0,0,0.2)" : "none",
      }}>
        <div style={{ textAlign: "center", padding: "0 20px 20px", borderBottom: "1px solid rgba(244,211,184,0.2)" }}>
          <div style={{ width: "60px", height: "60px", borderRadius: "50%", background: "#f4d3b8", color: "#2f101e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", margin: "0 auto 12px", fontWeight: 800 }}>
            {user.username.charAt(0).toUpperCase()}
          </div>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#f4d3b8" }}>{user.username}</h2>
          <p style={{ fontSize: "0.85rem", color: "#d9a07b" }}>{user.points_balance || 0} نقطة</p>
        </div>

        <nav style={{ flex: 1, padding: "20px 0", overflowY: "auto" }}>
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)} style={{
                display: "flex", alignItems: "center", gap: "10px", padding: "12px 20px",
                color: isActive ? "#2f101e" : "#f4d3b8", background: isActive ? "#f4d3b8" : "transparent",
                textDecoration: "none", fontWeight: isActive ? 800 : 600, fontSize: "0.9rem", transition: "all 0.2s",
              }}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div style={{ padding: "20px", borderTop: "1px solid rgba(244,211,184,0.2)" }}>
          <button onClick={handleLogout} style={{ width: "100%", background: "transparent", color: "#f4d3b8", border: "1px solid #d9a07b", padding: "10px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", fontSize: "0.85rem" }}>
            🚪 تسجيل الخروج
          </button>
        </div>
      </aside>

      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 40 }} />}

      <div style={{ flex: 1, minHeight: "100vh", width: "100%" }}>
        <div style={{
          background: "#fffaf3",
          padding: isMobile ? "12px 16px" : "16px 24px",
          borderBottom: "1px solid #e8cba6",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          position: "sticky",
          top: 0,
          zIndex: 30,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button onClick={() => setSidebarOpen(true)} style={{
              background: "#4a1c2e", color: "#fffaf3", border: "none", borderRadius: "8px",
              width: "40px", height: "40px", fontSize: "1.3rem", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }} aria-label="فتح القائمة">☰</button>
            <h2 style={{ fontSize: isMobile ? "0.95rem" : "1.1rem", fontWeight: 800, color: "#2f101e" }}>
              {menuItems.find((i) => i.href === pathname)?.label || "حسابي"}
            </h2>
          </div>
          <Link href="/" style={{ fontSize: "0.85rem", color: "#4a1c2e", fontWeight: 700 }}>← المتجر</Link>
        </div>

        <div style={{ padding: isMobile ? "12px" : "24px", maxWidth: "800px", margin: "0 auto" }}>
          {children}
        </div>
      </div>
    </div>
  );
}