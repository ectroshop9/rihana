"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import QuestionForm from "@/components/admin/quiz/QuestionForm";
import { getQuestion, QuizQuestion } from "@/lib/quiz";

export default function EditQuestionPage() {
  const params = useParams();
  const id = Number(params.id);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [loading, setLoading] = useState(true);

  const loadQuestion = useCallback(async (questionId: number) => {
    try {
      const q = await getQuestion(questionId);
      setQuestion(q);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadQuestion(id);
    }, 0);
    return () => clearTimeout(timer);
  }, [id, loadQuestion]);

  if (loading) return <div style={{ padding: "24px" }}>جارٍ التحميل...</div>;
  if (!question) return <div style={{ padding: "24px" }}>السؤال غير موجود</div>;

  return <QuestionForm question={question} />;
}