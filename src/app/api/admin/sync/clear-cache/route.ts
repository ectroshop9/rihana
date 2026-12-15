import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const { categoryId } = await req.json();

    if (!categoryId) {
      return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("ultimate_products_cache")
      .delete()
      .eq("category_id", categoryId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    console.error("Clear cache error:", e);
    const message = e instanceof Error ? e.message : "حدث خطأ غير متوقع";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}