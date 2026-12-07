import QuizClient from "./quiz-client";
import "./quiz.css";

export const metadata = {
  title: "اكتشفي روتينك المثالي | ريحانة",
  description: "اختبار تجميلي لاقتراح المنتجات المناسبة لبشرتك",
};

export default function QuizPage() {
  return <QuizClient />;
}
