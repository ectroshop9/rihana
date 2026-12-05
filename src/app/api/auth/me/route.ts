import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET(req: NextRequest) {
  const userId = req.cookies.get("rihana_user_id")?.value;
  if (!userId || !supabaseAdmin) {
    return NextResponse.json({ user: null });
  }

  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("id, username, full_name, phone, points_balance")
    .eq("id", userId)
    .maybeSingle();

  return NextResponse.json({ user: customer || null });
}
