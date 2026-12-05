import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ knowledge: [] }, { status: 500 });
  const { data } = await supabaseAdmin.from("bot_knowledge").select("*").order("id", { ascending: false });
  return NextResponse.json({ knowledge: data || [] });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const { title, content, keywords, category, is_active } = await req.json();

  if (!title || !content) {
    return NextResponse.json({ error: "العنوان والمحتوى مطلوبان" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("bot_knowledge")
    .insert({
      title,
      content,
      keywords: Array.isArray(keywords) ? keywords : [],
      category: category || "info",
      is_active: is_active !== false,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, knowledge: data });
}
