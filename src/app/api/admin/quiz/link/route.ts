import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const { categoryId, productId, reason, priority } = await req.json();

    if (!categoryId || !productId) {
      return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("quiz_category_products")
      .upsert(
        {
          category_id: categoryId,
          product_id: productId,
          reason: reason || null,
          priority: priority || 1,
          is_active: true,
        },
        { onConflict: "category_id,product_id" }
      );

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "حدث خطأ غير متوقع";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}