import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const categoryName = req.nextUrl.searchParams.get("category");
  if (!categoryName) {
    return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });
  }

  try {
    // جلب category_id من جدول categories
    const { data: catData, error: catErr } = await supabaseAdmin
      .from("categories")
      .select("id")
      .eq("name", categoryName)
      .single();
    
    if (catErr || !catData) {
      return NextResponse.json({ error: "التصنيف غير موجود" }, { status: 404 });
    }
    const categoryId = catData.id;

    // ✅ حذف الكاش القديم لهذا التصنيف أولاً
    await supabaseAdmin
      .from("ultimate_products_cache")
      .delete()
      .eq("category_id", categoryId);

    console.log(`⏳ جلب تصنيف: ${categoryName} (ID: ${categoryId})`);
    const products = await fetchUltimateProducts(categoryName);
    
    const toInsert = products.map(p => ({
      sku: p.sku,
      name: p.name,
      price: p.price,
      category: categoryName,
      category_id: categoryId,
    }));

    if (toInsert.length > 0) {
      // ✅ استخدام upsert بدلاً من insert لتجنب التكرار
      const { error } = await supabaseAdmin
        .from("ultimate_products_cache")
        .upsert(toInsert, { onConflict: "sku" });
      if (error) throw error;
    }

    return NextResponse.json({
      success: true,
      count: toInsert.length,
    });
  } catch (e: any) {
    console.error("Cache error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
