import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const categoryName = req.nextUrl.searchParams.get("category");
  const pageNum = parseInt(req.nextUrl.searchParams.get("page") || "1");

  if (!categoryName) {
    return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });
  }

  try {
    const { data: catData, error: catErr } = await supabaseAdmin
      .from("categories")
      .select("id")
      .eq("name", categoryName)
      .single();
    
    if (catErr || !catData) {
      return NextResponse.json({ error: "التصنيف غير موجود" }, { status: 404 });
    }
    const categoryId = catData.id;

    if (pageNum === 1) {
      await supabaseAdmin
        .from("ultimate_products_cache")
        .delete()
        .eq("category_id", categoryId);
    }

    console.log(`⏳ جلب تصنيف: ${categoryName} (ID: ${categoryId}) - صفحة ${pageNum}`);
    const products = await fetchUltimateProducts(categoryName, pageNum);
    
    const toInsert = products.map(p => ({
      sku: p.sku,
      name: p.name,
      price: p.price,
      category: categoryName,
      category_id: categoryId,
      image_url: p.image_url || null, // ✅ إضافة الصورة
    }));

    if (toInsert.length > 0) {
      const { error } = await supabaseAdmin
        .from("ultimate_products_cache")
        .upsert(toInsert, { onConflict: "sku" });
      if (error) throw error;
    }

    return NextResponse.json({
      success: true,
      count: toInsert.length,
      page: pageNum,
    });
  } catch (e: any) {
    console.error("Cache error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
