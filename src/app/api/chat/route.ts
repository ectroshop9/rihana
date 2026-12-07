import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

// إنشاء محادثة جديدة
export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const { name, phone } = await req.json();

  if (!name || !phone) {
    return NextResponse.json({ error: "الاسم ورقم الهاتف مطلوبان" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("conversations")
    .insert({ customer_name: name, customer_phone: phone })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, conversation: data });
}

// جلب الرسائل لمحادثة معينة
export async function GET(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("id");

  if (!conversationId) return NextResponse.json({ error: "معرف المحادثة مطلوب" }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ messages: data });
}
