import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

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

    const packsByCategory: Record<string, any[]> = {};
    (links || []).forEach((link: any) => {
      const cat = categories?.find((c: any) => c.id === link.category_id);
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

    const questionsByCategory: Record<string, any[]> = {};
    (questions || []).forEach((q: any) => {
      const cat = categories?.find((c: any) => c.id === q.category_id);
      if (!cat) return;
      if (!questionsByCategory[cat.name]) questionsByCategory[cat.name] = [];
      questionsByCategory[cat.name].push({
        id: String(q.id),
        text: q.text,
        categoryId: q.category_id,
        options: (q.quiz_options || [])
          .filter((o: any) => o.is_active)
          .sort((a: any, b: any) => a.sort_order - b.sort_order)
          .map((o: any) => ({
            id: String(o.id),
            text: o.text,
            scores: o.scores || {},
            excludes: o.excludes || [],
          })),
      });
    });

    return NextResponse.json({
      categories: (categories || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        label: c.label,
        hasQuestions: (questionsByCategory[c.name] || []).length > 0,
      })),
      questionsByCategory,
      packsByCategory,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
