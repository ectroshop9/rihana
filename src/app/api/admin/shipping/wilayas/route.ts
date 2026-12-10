import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ wilayas: [] }, { status: 500 });
  
  // استخدام العمود 'name' بدلاً من 'wilaya_name_arabic'
  const { data, error } = await supabaseAdmin
    .from("wilayas")
    .select("wilaya_id, name, wilaya_name_latin")
    .order("wilaya_id");

  if (error) {
    console.error("Error fetching wilayas:", error);
    return NextResponse.json({ wilayas: [] });
  }

  return NextResponse.json({ wilayas: data || [] });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const body = await req.json();
  
  // إضافة ولاية جديدة باستخدام العمود 'name'
  const { error } = await supabaseAdmin
    .from("wilayas")
    .insert({ name: body.name, wilaya_name_latin: body.name, is_active: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
