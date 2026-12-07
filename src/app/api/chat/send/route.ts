import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const { conversation_id, sender_type, content } = await req.json();

  if (!conversation_id || !sender_type || !content) {
    return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("messages")
    .insert({ conversation_id, sender_type, content })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  
  // تحديث وقت آخر رسالة في المحادثة
  await supabaseAdmin
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversation_id);

  return NextResponse.json({ success: true, message: data });
}
