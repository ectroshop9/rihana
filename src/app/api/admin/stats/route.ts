import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const { count: totalOrders } = await supabaseAdmin.from("orders").select("*", { count: "exact", head: true });
  const { count: pendingOrders } = await supabaseAdmin.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending");
  const { count: totalProducts } = await supabaseAdmin.from("products").select("*", { count: "exact", head: true });

  const { data: orders } = await supabaseAdmin.from("orders").select("total").eq("status", "delivered");
  const totalSales = orders?.reduce((sum, o) => sum + o.total, 0) || 0;

  return NextResponse.json({
    totalOrders: totalOrders || 0,
    pendingOrders: pendingOrders || 0,
    totalSales,
    totalProducts: totalProducts || 0,
  });
}
