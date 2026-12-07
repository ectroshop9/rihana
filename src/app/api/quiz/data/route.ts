import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    // 1. الأسئلة + الخيارات
    const { data: questions, error: qErr } = await supabase
      .from("quiz_questions")
      .select("*, quiz_options(*)")
      .eq("is_active", true)
      .order("sort_order");
    if (qErr) throw qErr;

    // 2. الفئات
    const { data: categories, error: cErr } = await supabase
      .from("quiz_categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order");
    if (cErr) throw cErr;

    // 3. المنتجات المرتبطة بكل فئة (مع بيانات المنتج)
    const { data: links, error: lErr } = await supabase
      .from("quiz_category_products")
      .select("*, products(id, name, ar_name, price, image_url, is_active)")
      .eq("is_active", true)
      .order("priority");
    if (lErr) throw lErr;

    // 4. تنظيم المنتجات حسب الفئة
    const packsByCategory: Record<string, any[]> = {};
    (links || []).forEach((link: any) => {
      const cat = categories?.find((c: any) => c.id === link.category_id);
      if (!cat) return;
      if (!packsByCategory[cat.slug]) packsByCategory[cat.slug] = [];
      if (link.products && link.products.is_active) {
        packsByCategory[cat.slug].push({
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

    return NextResponse.json({
      questions: (questions || []).map((q: any) => ({
        id: String(q.id),
        text: q.text,
        options: (q.quiz_options || [])
          .filter((o: any) => o.is_active)
          .sort((a: any, b: any) => a.sort_order - b.sort_order)
          .map((o: any) => ({
            id: String(o.id),
            text: o.text,
            scores: o.scores || {},
            excludes: o.excludes || [],
          })),
      })),
      categories: (categories || []).map((c: any) => ({
        id: c.id,
        slug: c.slug,
        label: c.label,
      })),
      packs: packsByCategory,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
