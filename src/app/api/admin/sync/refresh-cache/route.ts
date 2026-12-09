import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category");
  if (!category) {
    return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });
  }

  try {
    // مسح الكاش القديم لهذا التصنيف فقط
    await supabaseAdmin.from("ultimate_products_cache").delete().eq("category", category);

    console.log(`⏳ جلب تصنيف: ${category}`);
    const products = await fetchUltimateProducts(category);
    
    const toInsert = products.map(p => ({
      sku: p.sku,
      name: p.name,
      price: p.price,
      category: category,
    }));

    if (toInsert.length > 0) {
      const { error } = await supabaseAdmin
        .from("ultimate_products_cache")
        .insert(toInsert);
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
