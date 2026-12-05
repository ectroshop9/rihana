import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ wilayas: [] }, { status: 500 });
  const { data } = await supabaseAdmin.from("wilayas").select("*").order("id");
  return NextResponse.json({ wilayas: data || [] });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const { name, is_active } = await req.json();
  if (!name) return NextResponse.json({ error: "اسم الولاية مطلوب" }, { status: 400 });
  const { data, error } = await supabaseAdmin
    .from("wilayas")
    .insert({ name, is_active: is_active !== false })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, wilaya: data });
}
