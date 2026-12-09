import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const { categoryId, name, price, sku } = await req.json();

    if (!name || !categoryId) {
      return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
    }

    // تحويل السعر إلى عدد صحيح
    const priceInt = parseInt(String(price).replace(/[^\d]/g, "")) || 0;

    // التحقق إذا كان المنتج موجوداً مسبقاً (بناءً على الاسم)
    const { data: existing } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("name", name)
      .limit(1);

    if (existing && existing.length > 0) {
      // تحديث المنتج الموجود
      const { error } = await supabaseAdmin
        .from("products")
        .update({
          price: priceInt,
          category_id: categoryId,
          description: `منتج ${sku}`,
          is_active: true,
        })
        .eq("id", existing[0].id);
      
      if (error) throw error;
      return NextResponse.json({ success: true, action: "updated" });
    } else {
      // إدخال منتج جديد
      const { error } = await supabaseAdmin.from("products").insert({
        name,
        ar_name: name,
        price: priceInt,
        category_id: categoryId,
        description: `منتج ${sku}`,
        is_active: true,
        stock: 0,
      });
      
      if (error) throw error;
      return NextResponse.json({ success: true, action: "created" });
    }
  } catch (e: any) {
    console.error("Import error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
