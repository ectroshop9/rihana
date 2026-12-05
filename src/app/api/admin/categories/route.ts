import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ categories: [] }, { status: 500 });
  const { data } = await supabaseAdmin.from("categories").select("*").order("sort_order", { ascending: true });
  return NextResponse.json({ categories: data || [] });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const body = await req.json();
  const { name, label, image_url, sort_order, is_active } = body;

  if (!name || !label) {
    return NextResponse.json({ error: "الاسم بالإنجليزية والعربية مطلوبان" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("categories")
    .insert({
      name,
      label,
      image_url: image_url || null,
      sort_order: sort_order || 0,
      is_active: is_active !== false,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, category: data });
}
