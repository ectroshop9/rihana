import { supabase } from "./supabase";

// ============================================
// الأنواع
// ============================================
export type QuizCategory = {
  id: number;
  slug: string;
  label: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
};

export type QuizOption = {
  id: number;
  question_id: number;
  text: string;
  sort_order: number;
  scores: Record<string, number>;
  excludes: string[];
  is_active: boolean;
};

export type QuizQuestion = {
  id: number;
  text: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  quiz_options: QuizOption[];
};

// ============================================
// الأسئلة
// ============================================
export async function getQuestions(): Promise<QuizQuestion[]> {
  const { data, error } = await supabase
    .from("quiz_questions")
    .select("*, quiz_options(*)")
    .order("sort_order");
  if (error) throw error;
  return (data || []).map((q: any) => ({
    ...q,
    quiz_options: (q.quiz_options || []).sort(
      (a: QuizOption, b: QuizOption) => a.sort_order - b.sort_order
    ),
  }));
}

export async function getQuestion(id: number): Promise<QuizQuestion | null> {
  const { data, error } = await supabase
    .from("quiz_questions")
    .select("*, quiz_options(*)")
    .eq("id", id)
    .single();
  if (error) return null;
  return data;
}

export async function createQuestion(text: string, sort_order: number) {
  const { data, error } = await supabase
    .from("quiz_questions")
    .insert({ text, sort_order })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateQuestion(id: number, updates: Partial<QuizQuestion>) {
  const { error } = await supabase
    .from("quiz_questions")
    .update(updates)
    .eq("id", id);
  if (error) throw error;
}

export async function deleteQuestion(id: number) {
  const { error } = await supabase
    .from("quiz_questions")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

// ============================================
// الخيارات
// ============================================
export async function createOption(option: {
  question_id: number;
  text: string;
  sort_order: number;
  scores: Record<string, number>;
  excludes: string[];
}) {
  const { data, error } = await supabase
    .from("quiz_options")
    .insert(option)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateOption(id: number, updates: Partial<QuizOption>) {
  const { error } = await supabase
    .from("quiz_options")
    .update(updates)
    .eq("id", id);
  if (error) throw error;
}

export async function deleteOption(id: number) {
  const { error } = await supabase
    .from("quiz_options")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

// ============================================
// الفئات
// ============================================
export async function getCategories(): Promise<QuizCategory[]> {
  const { data, error } = await supabase
    .from("quiz_categories")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data || [];
}

export async function updateCategory(id: number, updates: Partial<QuizCategory>) {
  const { error } = await supabase
    .from("quiz_categories")
    .update(updates)
    .eq("id", id);
  if (error) throw error;
}

// ============================================
// ربط المنتجات بالفئات
// ============================================
export type LinkedProduct = {
  id: number;
  category_id: number;
  product_id: string;
  reason: string | null;
  priority: number;
  is_active: boolean;
  products: {
    id: string;
    name: string;
    ar_name: string;
    price: number;
    image_url: string | null;
    is_active: boolean;
  };
};

export async function getProductsForCategory(categoryId: number) {
  const { data: allProducts, error: pErr } = await supabase
    .from("products")
    .select("id, name, ar_name, price, image_url, is_active")
    .eq("is_active", true)
    .order("name");
  if (pErr) throw pErr;

  const { data: links, error: lErr } = await supabase
    .from("quiz_category_products")
    .select("*")
    .eq("category_id", categoryId);
  if (lErr) throw lErr;

  const linkMap = new Map((links || []).map((l: any) => [l.product_id, l]));

  return (allProducts || []).map((p: any) => ({
    product: p,
    link: linkMap.get(p.id) || null,
  }));
}

export async function linkProduct(
  categoryId: number,
  productId: string,
  reason: string,
  priority: number
) {
  const res = await fetch("/api/admin/quiz/link", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ categoryId, productId, reason, priority }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "فشل الربط");
  }
}

export async function unlinkProduct(categoryId: number, productId: string) {
  const res = await fetch("/api/admin/quiz/unlink", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ categoryId, productId }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "فشل إلغاء الربط");
  }
}

// ============================================
// الإعدادات
// ============================================
export async function getQuizSettings(): Promise<Record<string, string>> {
  const { data, error } = await supabase
    .from("settings")
    .select("key, value")
    .like("key", "quiz_%");
  if (error) throw error;
  const result: Record<string, string> = {};
  (data || []).forEach((s: any) => {
    result[s.key] = s.value;
  });
  return result;
}

export async function updateQuizSetting(key: string, value: string) {
  const { error } = await supabase
    .from("settings")
    .update({ value })
    .eq("key", key);
  if (error) throw error;
}
