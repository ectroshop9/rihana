"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import QuestionForm from "@/components/admin/quiz/QuestionForm";
import { getQuestion, QuizQuestion } from "@/lib/quiz";

export default function EditQuestionPage() {
  const params = useParams();
  const id = Number(params.id);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const q = await getQuestion(id);
      setQuestion(q);
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <div style={{ padding: "24px" }}>جارٍ التحميل...</div>;
  if (!question) return <div style={{ padding: "24px" }}>السؤال غير موجود</div>;

  return <QuestionForm question={question} />;
}
