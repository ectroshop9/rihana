"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getQuestions, getCategories } from "@/lib/quiz";

export default function QuizAdminPage() {
  const [stats, setStats] = useState({ questions: 0, categories: 0, products: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [qs, cats] = await Promise.all([getQuestions(), getCategories()]);
        setStats({
          questions: qs.length,
          categories: cats.length,
          products: 0,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cards = [
    { href: "/admin/quiz/questions", label: "الأسئلة", icon: "❓", value: stats.questions },
    { href: "/admin/quiz/categories", label: "الفئات", icon: "📂", value: stats.categories },
    { href: "/admin/quiz/products", label: "المنتجات", icon: "🛍️", value: stats.products },
    { href: "/admin/quiz/settings", label: "الإعدادات", icon: "⚙️", value: "—" },
  ];

  return (
    <div style={{ padding: "24px" }}>
      <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px" }}>
        🧪 اختبار العناية بالبشرة
      </h1>
      <p style={{ color: "#6c4654", marginBottom: "24px", fontSize: "0.9rem" }}>
        إدارة الأسئلة والفئات والمنتجات المقترحة.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px" }}>
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            style={{
              background: "#fffaf3",
              border: "1px solid #e8cba6",
              borderRadius: "16px",
              padding: "20px",
              textDecoration: "none",
              color: "#2f101e",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              transition: "all 0.2s",
            }}
          >
            <div style={{ fontSize: "2rem" }}>{c.icon}</div>
            <div style={{ fontWeight: 800, fontSize: "1.05rem" }}>{c.label}</div>
            <div style={{ color: "#ae7159", fontWeight: 700, fontSize: "0.9rem" }}>
              {loading ? "..." : c.value}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
