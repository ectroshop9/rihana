"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { getQuestions, deleteQuestion, QuizQuestion } from "@/lib/quiz";

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getQuestions();
      setQuestions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadQuestions();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadQuestions]);

  const handleDelete = async (id: number) => {
    if (!confirm("حذف هذا السؤال وكل خياراته؟")) return;
    await deleteQuestion(id);
    void loadQuestions();
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e" }}>الأسئلة</h1>
          <p style={{ color: "#6c4654", fontSize: "0.85rem" }}>{questions.length} سؤال</p>
        </div>
        <Link
          href="/admin/quiz/questions/new"
          style={{
            background: "#4a1c2e",
            color: "#fffaf3",
            padding: "10px 20px",
            borderRadius: "10px",
            textDecoration: "none",
            fontWeight: 700,
          }}
        >
          + سؤال جديد
        </Link>
      </div>

      {loading ? (
        <p style={{ color: "#6c4654" }}>جارٍ التحميل...</p>
      ) : questions.length === 0 ? (
        <div style={{ background: "#fffaf3", padding: "40px", borderRadius: "16px", textAlign: "center", color: "#6c4654" }}>
          لا توجد أسئلة بعد. ابدأ بإضافة سؤال جديد.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {questions.map((q, i) => (
            <div
              key={q.id}
              style={{
                background: "#fffaf3",
                border: "1px solid #e8cba6",
                borderRadius: "12px",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, color: "#2f101e", marginBottom: "4px" }}>
                  {i + 1}. {q.text}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>
                  {q.quiz_options.length} خيار
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <Link
                  href={`/admin/quiz/questions/${q.id}`}
                  style={{ background: "#f4d3b8", color: "#2f101e", padding: "6px 14px", borderRadius: "8px", textDecoration: "none", fontWeight: 700, fontSize: "0.85rem" }}
                >
                  تعديل
                </Link>
                <button
                  onClick={() => handleDelete(q.id)}
                  style={{ background: "#fde8e8", color: "#b91c1c", border: "none", padding: "6px 14px", borderRadius: "8px", cursor: "pointer", fontWeight: 700, fontSize: "0.85rem" }}
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}