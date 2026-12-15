"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Category = {
  id: number;
  name: string;
  label: string;
  is_active: boolean;
};

type CategoryLinkRow = {
  category_id: number | null;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [questionCounts, setQuestionCounts] = useState<Record<number, number>>({});
  const [productCounts, setProductCounts] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);

  const loadQuizCategories = useCallback(async () => {
    try {
      const { data: cats } = await supabase
        .from("categories")
        .select("id, name, label, is_active")
        .order("id");
      setCategories(cats || []);

      const { data: questions } = await supabase
        .from("quiz_questions")
        .select("category_id");
      const qCounts: Record<number, number> = {};
      ((questions as CategoryLinkRow[] | null) || []).forEach((q) => {
        if (q.category_id) {
          qCounts[q.category_id] = (qCounts[q.category_id] || 0) + 1;
        }
      });
      setQuestionCounts(qCounts);

      const { data: links } = await supabase
        .from("quiz_category_products")
        .select("category_id")
        .eq("is_active", true);
      const pCounts: Record<number, number> = {};
      ((links as CategoryLinkRow[] | null) || []).forEach((l) => {
        if (l.category_id) {
          pCounts[l.category_id] = (pCounts[l.category_id] || 0) + 1;
        }
      });
      setProductCounts(pCounts);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadQuizCategories();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadQuizCategories]);

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>الفئات</h1>
          <p style={{ color: "#6c4654", fontSize: "0.85rem" }}>
            {categories.length} فئة — تُدار من صفحة التصنيفات الرئيسية.
          </p>
        </div>
        <Link
          href="/admin/categories"
          style={{
            background: "#4a1c2e",
            color: "#fffaf3",
            padding: "10px 20px",
            borderRadius: "10px",
            textDecoration: "none",
            fontWeight: 700,
          }}
        >
          إدارة التصنيفات
        </Link>
      </div>

      {loading ? (
        <p style={{ color: "#6c4654" }}>جارٍ التحميل...</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {categories.map((cat) => (
            <div
              key={cat.id}
              style={{
                background: "#fffaf3",
                border: "1px solid #e8cba6",
                borderRadius: "12px",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, color: "#2f101e", marginBottom: "4px" }}>
                  {cat.label}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>
                  <code style={{ background: "#f2e8dc", padding: "2px 6px", borderRadius: "4px" }}>{cat.name}</code>
                  {" — "}
                  {questionCounts[cat.id] || 0} سؤال
                  {" · "}
                  {productCounts[cat.id] || 0} منتج مرتبط
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                {questionCounts[cat.id] ? (
                  <span style={{ background: "#e8f5e9", color: "#2e7d32", padding: "4px 10px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                    مفعّل
                  </span>
                ) : (
                  <span style={{ background: "#fff3e0", color: "#e65100", padding: "4px 10px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                    بدون أسئلة
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}