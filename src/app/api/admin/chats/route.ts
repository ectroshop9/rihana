import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ chats: [] }, { status: 500 });
  
  const { data } = await supabaseAdmin
    .from("conversations")
    .select("*")
    .order("updated_at", { ascending: false });

  return NextResponse.json({ chats: data || [] });
}
