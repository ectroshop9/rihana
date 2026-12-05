import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ methods: [] }, { status: 500 });
  const { data } = await supabaseAdmin
    .from("shipping_methods")
    .select("*, wilayas(name)")
    .order("id");
  return NextResponse.json({ methods: data || [] });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const body = await req.json();
  const { wilaya_id, company, delivery_type, fee, estimated_days, is_active } = body;
  if (!wilaya_id || !company || !delivery_type || !fee) {
    return NextResponse.json({ error: "جميع الحقول مطلوبة" }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin
    .from("shipping_methods")
    .insert({ wilaya_id, company, delivery_type, fee, estimated_days, is_active: is_active !== false })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, method: data });
}
