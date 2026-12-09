import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 60;

// أسماء التصنيفات مطابقة لـ UltimateDZ
const CATEGORIES = [
  "Complément Alimentaire",
  "Pack Complément Alimentaire",
  "Cosmétique Bio et Naturel",
  "Pack Cosmétique",
  "Outils de travail",
  "Make up",
  "Parfums",
];

export async function GET(req: NextRequest) {
  try {
    // مسح الكاش القديم
    await supabaseAdmin.from("ultimate_products_cache").delete().neq("id", 0);

    const allProducts: any[] = [];

    for (const catName of CATEGORIES) {
      try {
        console.log(`⏳ جلب تصنيف: ${catName}`);
        const products = await fetchUltimateProducts(catName);
        
        for (const p of products) {
          allProducts.push({
            sku: p.sku,
            name: p.name,
            price: p.price,
            category: catName, // نستخدم الاسم الفرنسي (المطابق)
          });
        }
      } catch (e) {
        console.error(`خطأ في تصنيف ${catName}:`, e);
      }
    }

    // إزالة التكرار
    const seen = new Set();
    const uniqueProducts = allProducts.filter(p => {
      if (seen.has(p.sku)) return false;
      seen.add(p.sku);
      return true;
    });

    if (uniqueProducts.length > 0) {
      const { error } = await supabaseAdmin
        .from("ultimate_products_cache")
        .insert(uniqueProducts);
      
      if (error) throw error;
    }

    return NextResponse.json({
      success: true,
      count: uniqueProducts.length,
    });
  } catch (e: any) {
    console.error("Cache error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
