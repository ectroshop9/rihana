import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ customers: [] }, { status: 500 });
  const { data } = await supabaseAdmin
    .from("customers")
    .select("id, username, full_name, phone, points_balance, created_at")
    .order("created_at", { ascending: false });
  return NextResponse.json({ customers: data || [] });
}
