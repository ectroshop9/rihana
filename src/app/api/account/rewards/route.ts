import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET(req: NextRequest) {
  const userId = req.cookies.get("rihana_user_id")?.value;
  if (!userId || !supabaseAdmin) return NextResponse.json({ rewards: [] });

  const { data } = await supabaseAdmin
    .from("customer_rewards")
    .select("*, rewards(title, description, reward_type, reward_value)")
    .eq("customer_id", userId)
    .eq("status", "available")
    .order("created_at", { ascending: false });

  return NextResponse.json({ rewards: data || [] });
}
