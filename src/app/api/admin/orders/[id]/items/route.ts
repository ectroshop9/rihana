import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!supabaseAdmin) return NextResponse.json({ items: [] }, { status: 500 });

  const { id } = await params;
  const { data: items } = await supabaseAdmin
    .from("order_items")
    .select("product_name, price_at_time, qty")
    .eq("order_id", id);

  return NextResponse.json({ items: items || [] });
}
