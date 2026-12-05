import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ products: [] }, { status: 500 });
  const { data } = await supabaseAdmin.from("products").select("*").order("created_at", { ascending: false });
  return NextResponse.json({ products: data || [] });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const body = await req.json();
  const { name, ar_name, category_id, price, badge, best_seller, size, image_url, description, stock, is_active } = body;

  if (!name || !ar_name || !price) {
    return NextResponse.json({ error: "الاسم والسعر مطلوبان" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({
      name,
      ar_name,
      category_id: category_id || null,
      price,
      badge: badge || null,
      best_seller: best_seller || false,
      size: size || null,
      image_url: image_url || null,
      description: description || null,
      stock: stock || 0,
      is_active: is_active !== false,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, product: data });
}
