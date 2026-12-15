import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

interface CategoryRow {
  id: number;
  name: string;
  label: string;
}

interface LinkedProductRow {
  id: number;
  name: string;
  ar_name: string | null;
  price: number | string;
  image_url: string | null;
  is_active: boolean;
  category_id: number;
}

interface LinkRow {
  id: number;
  category_id: number;
  reason: string | null;
  priority: number;
  products: LinkedProductRow | null;
}

interface QuizOptionRow {
  id: number | string;
  text: string;
  scores: Record<string, number> | null;
  excludes: string[] | null;
  sort_order: number;
  is_active: boolean;
}

interface QuizQuestionRow {
  id: number | string;
  text: string;
  category_id: number;
  quiz_options: QuizOptionRow[] | null;
}

interface PackItem {
  linkId: number;
  productId: number;
  name: string;
  nameEn: string;
  price: number | string;
  img: string;
  link: string;
  reason: string;
  priority: number;
}

interface QuizQuestionItem {
  id: string;
  text: string;
  categoryId: number;
  options: {
    id: string;
    text: string;
    scores: Record<string, number>;
    excludes: string[];
  }[];
}

export async function GET() {
  try {
    const { data: categories, error: cErr } = await supabase
      .from("categories")
      .select("id, name, label")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (cErr) throw cErr;

    const { data: questions, error: qErr } = await supabase
      .from("quiz_questions")
      .select("*, quiz_options(*)")
      .eq("is_active", true)
      .order("category_id", { ascending: true })
      .order("sort_order", { ascending: true });
    if (qErr) throw qErr;

    const { data: links, error: lErr } = await supabase
      .from("quiz_category_products")
      .select("*, products(id, name, ar_name, price, image_url, is_active, category_id)")
      .eq("is_active", true)
      .order("priority", { ascending: true });
    if (lErr) throw lErr;

    const categoryRows = (categories as CategoryRow[] | null) || [];
    const questionRows = (questions as QuizQuestionRow[] | null) || [];
    const linkRows = (links as LinkRow[] | null) || [];

    const packsByCategory: Record<string, PackItem[]> = {};
    linkRows.forEach((link) => {
      const cat = categoryRows.find((c) => c.id === link.category_id);
      if (!cat) return;
      if (!packsByCategory[cat.name]) packsByCategory[cat.name] = [];
      if (link.products && link.products.is_active) {
        packsByCategory[cat.name].push({
          linkId: link.id,
          productId: link.products.id,
          name: link.products.ar_name || link.products.name,
          nameEn: link.products.name,
          price: link.products.price,
          img: link.products.image_url || "/placeholder.png",
          link: `/product/${link.products.id}`,
          reason: link.reason || "",
          priority: link.priority,
        });
      }
    });

    const questionsByCategory: Record<string, QuizQuestionItem[]> = {};
    questionRows.forEach((q) => {
      const cat = categoryRows.find((c) => c.id === q.category_id);
      if (!cat) return;
      if (!questionsByCategory[cat.name]) questionsByCategory[cat.name] = [];
      questionsByCategory[cat.name].push({
        id: String(q.id),
        text: q.text,
        categoryId: q.category_id,
        options: (q.quiz_options || [])
          .filter((o) => o.is_active)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((o) => ({
            id: String(o.id),
            text: o.text,
            scores: o.scores || {},
            excludes: o.excludes || [],
          })),
      });
    });

    return NextResponse.json({
      categories: categoryRows.map((c) => ({
        id: c.id,
        name: c.name,
        label: c.label,
        hasQuestions: (questionsByCategory[c.name] || []).length > 0,
      })),
      questionsByCategory,
      packsByCategory,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "حدث خطأ غير متوقع";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}