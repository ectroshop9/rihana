import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 60;

const CATEGORIES = [
  { label: "مستحضرات تجميل طبيعية", source: "Cosmétique Bio et Naturel" },
  { label: "مكياج", source: "Make up" },
  { label: "عطور", source: "Parfums" },
];

export async function GET(req: NextRequest) {
  try {
    await supabaseAdmin.from("ultimate_products_cache").delete().neq("id", 0);

    const allProducts: any[] = [];

    for (const cat of CATEGORIES) {
      try {
        console.log(`⏳ جلب تصنيف: ${cat.source}`);
        const products = await fetchUltimateProducts(cat.source);
        
        for (const p of products) {
          allProducts.push({
            sku: p.sku,
            name: p.name,
            price: p.price,
            category: cat.label,
          });
        }
      } catch (e) {
        console.error(`خطأ في تصنيف ${cat.source}:`, e);
      }
    }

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
