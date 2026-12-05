import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ customerRewards: [] }, { status: 500 });
  const { data } = await supabaseAdmin
    .from("customer_rewards")
    .select("*, customers(username), rewards(title, reward_type, reward_value)")
    .order("created_at", { ascending: false });
  return NextResponse.json({ customerRewards: data || [] });
}
