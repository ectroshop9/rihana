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
  } catch (e: any) {
    console.error("Clear cache error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
