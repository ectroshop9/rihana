import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ rewards: [] }, { status: 500 });
  const { data } = await supabaseAdmin.from("rewards").select("*").order("id", { ascending: false });
  return NextResponse.json({ rewards: data || [] });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const body = await req.json();
  const { title, description, points_cost, reward_type, reward_value, is_active } = body;

  if (!title || !points_cost || !reward_type || !reward_value) {
    return NextResponse.json({ error: "جميع الحقول مطلوبة" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("rewards")
    .insert({ title, description, points_cost, reward_type, reward_value, is_active: is_active !== false })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, reward: data });
}
