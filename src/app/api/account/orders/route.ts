import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET(req: NextRequest) {
  const userId = req.cookies.get("rihana_user_id")?.value;
  if (!userId || !supabaseAdmin) {
    return NextResponse.json({ orders: [] });
  }

  const { data: orders } = await supabaseAdmin
    .from("orders")
    .select("id, order_number, total, status, created_at")
    .eq("customer_id", userId)
    .order("created_at", { ascending: false });

  return NextResponse.json({ orders: orders || [] });
}
