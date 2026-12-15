"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  QuizQuestion,
  createQuestion,
  updateQuestion,
  createOption,
  updateOption,
  deleteOption,
  getCategories,
  QuizCategory,
} from "@/lib/quiz";

type OptionDraft = {
  id?: number;
  text: string;
  sort_order: number;
  scores: Record<string, number>;
  excludes: string[];
  _deleted?: boolean;
};

type Props = {
  question?: QuizQuestion;
};

export default function QuestionForm({ question }: Props) {
  const router = useRouter();
  const [text, setText] = useState(question?.text || "");
  const [sortOrder, setSortOrder] = useState(question?.sort_order ?? 1);
  const [isActive, setIsActive] = useState(question?.is_active ?? true);
  const [options, setOptions] = useState<OptionDraft[]>(
    question?.quiz_options.map((o) => ({
      id: o.id,
      text: o.text,
      sort_order: o.sort_order,
      scores: o.scores || {},
      excludes: o.excludes || [],
    })) || [
      { text: "", sort_order: 1, scores: {}, excludes: [] },
    ]
  );
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      void getCategories().then(setCategories).catch(console.error);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const addOption = () => {
    setOptions([
      ...options,
      { text: "", sort_order: options.length + 1, scores: {}, excludes: [] },
    ]);
  };

  const removeOption = (idx: number) => {
    const opt = options[idx];
    if (opt.id) {
      // علّم للحذف لاحقاً
      setOptions(options.map((o, i) => (i === idx ? { ...o, _deleted: true } : o)));
    } else {
      setOptions(options.filter((_, i) => i !== idx));
    }
  };

  const updateOptionField = <K extends keyof OptionDraft>(
    idx: number,
    field: K,
    value: OptionDraft[K]
  ) => {
    setOptions(
      options.map((o, i) => (i === idx ? { ...o, [field]: value } : o))
    );
  };

  const updateScore = (idx: number, catSlug: string, value: number) => {
    const opt = options[idx];
    const newScores = { ...(opt.scores || {}), [catSlug]: value };
    updateOptionField(idx, "scores", newScores);
  };

  const toggleExclude = (idx: number, catSlug: string) => {
    const opt = options[idx];
    const exists = (opt.excludes || []).includes(catSlug);
    const newExcludes = exists
      ? (opt.excludes || []).filter((e) => e !== catSlug)
      : [...(opt.excludes || []), catSlug];
    updateOptionField(idx, "excludes", newExcludes);
  };

  const handleSave = async () => {
    setError("");
    if (!text.trim()) {
      setError("نص السؤال مطلوب");
      return;
    }

    const visibleOptions = options.filter((o) => !o._deleted);
    if (visibleOptions.length === 0) {
      setError("أضف خياراً واحداً على الأقل");
      return;
    }
    if (visibleOptions.some((o) => !o.text.trim())) {
      setError("كل خيار يجب أن يكون له نص");
      return;
    }

    setSaving(true);
    try {
      let questionId = question?.id;
      if (!questionId) {
        const created = await createQuestion(text, sortOrder);
        questionId = created.id;
      } else {
        await updateQuestion(questionId, { text, sort_order: sortOrder, is_active: isActive });
      }

      for (const opt of options) {
        if (opt._deleted && opt.id) {
          await deleteOption(opt.id);
        } else if (!opt._deleted && opt.id) {
          await updateOption(opt.id, {
            text: opt.text,
            sort_order: opt.sort_order,
            scores: opt.scores,
            excludes: opt.excludes,
          });
        } else if (!opt._deleted && !opt.id) {
          await createOption({
            question_id: questionId!,
            text: opt.text,
            sort_order: opt.sort_order,
            scores: opt.scores,
            excludes: opt.excludes,
          });
        }
      }

      router.push("/admin/quiz/questions");
      router.refresh();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "حدث خطأ";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "900px" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px" }}>
        {question ? "تعديل السؤال" : "سؤال جديد"}
      </h1>

      {error && (
        <div style={{ background: "#fde8e8", color: "#b91c1c", padding: "12px", borderRadius: "10px", marginBottom: "16px", fontWeight: 700 }}>
          {error}
        </div>
      )}

      <div style={{ background: "#fffaf3", border: "1px solid #e8cba6", borderRadius: "16px", padding: "20px", marginBottom: "16px" }}>
        <div style={{ marginBottom: "14px" }}>
          <label style={{ display: "block", fontWeight: 700, marginBottom: "6px", color: "#2f101e" }}>نص السؤال *</label>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="مثال: كيف تبدو بشرتك بعد غسلها بساعتين؟"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #e8cba6", fontSize: "0.95rem" }}
          />
        </div>

        <div style={{ display: "flex", gap: "12px" }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontWeight: 700, marginBottom: "6px", color: "#2f101e" }}>الترتيب</label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #e8cba6" }}
            />
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "flex-end" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "#2f101e" }}>
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              مفعّل
            </label>
          </div>
        </div>
      </div>

      <div style={{ background: "#fffaf3", border: "1px solid #e8cba6", borderRadius: "16px", padding: "20px", marginBottom: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2f101e" }}>الخيارات</h2>
          <button onClick={addOption} style={{ background: "#4a1c2e", color: "#fffaf3", border: "none", padding: "8px 16px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>
            + خيار
          </button>
        </div>

        {options.map((opt, idx) => {
          if (opt._deleted) {
            return (
              <div key={idx} style={{ background: "#fde8e8", padding: "10px", borderRadius: "8px", marginBottom: "10px", color: "#b91c1c", fontWeight: 700 }}>
                (سيُحذف) {opt.text}
                <button onClick={() => updateOptionField(idx, "_deleted", false)} style={{ marginRight: "10px", background: "transparent", border: "none", color: "#b91c1c", cursor: "pointer", textDecoration: "underline" }}>تراجع</button>
              </div>
            );
          }
          return (
            <div key={idx} style={{ border: "1px solid #e8cba6", borderRadius: "12px", padding: "14px", marginBottom: "10px", background: "#fff" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "10px" }}>
                <span style={{ fontWeight: 800, color: "#ae7159" }}>#{idx + 1}</span>
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => updateOptionField(idx, "text", e.target.value)}
                  placeholder="نص الخيار"
                  style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "1px solid #e8cba6" }}
                />
                <input
                  type="number"
                  value={opt.sort_order}
                  onChange={(e) => updateOptionField(idx, "sort_order", Number(e.target.value))}
                  style={{ width: "70px", padding: "8px", borderRadius: "6px", border: "1px solid #e8cba6" }}
                  title="الترتيب"
                />
                <button onClick={() => removeOption(idx)} style={{ background: "#fde8e8", color: "#b91c1c", border: "none", padding: "6px 12px", borderRadius: "6px", cursor: "pointer", fontWeight: 700 }}>
                  حذف
                </button>
              </div>

              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#6c4654", marginBottom: "6px" }}>النقاط:</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px", marginBottom: "10px" }}>
                {categories.map((c) => (
                  <div key={c.slug}>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "#6c4654", marginBottom: "2px" }}>{c.label}</label>
                    <input
                      type="number"
                      value={opt.scores?.[c.slug] ?? 0}
                      onChange={(e) => updateScore(idx, c.slug, Number(e.target.value))}
                      style={{ width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #e8cba6" }}
                    />
                  </div>
                ))}
              </div>

              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#6c4654", marginBottom: "6px" }}>استبعاد (لا تقترح هذه الفئة إذا اختير هذا الخيار):</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                {categories.map((c) => (
                  <label key={c.slug} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.8rem", color: "#2f101e" }}>
                    <input
                      type="checkbox"
                      checked={(opt.excludes || []).includes(c.slug)}
                      onChange={() => toggleExclude(idx, c.slug)}
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: "10px" }}>
        <button onClick={handleSave} disabled={saving} style={{ background: "#4a1c2e", color: "#fffaf3", border: "none", padding: "12px 32px", borderRadius: "10px", fontWeight: 800, cursor: "pointer", opacity: saving ? 0.6 : 1 }}>
          {saving ? "جارٍ الحفظ..." : "حفظ"}
        </button>
        <button onClick={() => router.push("/admin/quiz/questions")} style={{ background: "transparent", color: "#6c4654", border: "1px solid #e8cba6", padding: "12px 24px", borderRadius: "10px", fontWeight: 700, cursor: "pointer" }}>
          إلغاء
        </button>
      </div>
    </div>
  );
}