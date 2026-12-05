import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const { id } = await params;
  const { reward_id } = await req.json();

  if (!reward_id) return NextResponse.json({ error: "معرف المكافأة مطلوب" }, { status: 400 });

  // جلب المكافأة
  const { data: reward } = await supabaseAdmin.from("rewards").select("*").eq("id", reward_id).single();
  if (!reward) return NextResponse.json({ error: "المكافأة غير موجودة" }, { status: 404 });

  // منح المكافأة (إضافة سجل في customer_rewards)
  const { error } = await supabaseAdmin.from("customer_rewards").insert({
    customer_id: id,
    reward_id: reward_id,
    status: "available",
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // إذا كانت المكافأة من نوع bonus_points، أضف النقاط مباشرة
  if (reward.reward_type === "bonus_points") {
    const { data: customer } = await supabaseAdmin.from("customers").select("points_balance").eq("id", id).single();
    await supabaseAdmin
      .from("customers")
      .update({ points_balance: (customer?.points_balance || 0) + reward.reward_value })
      .eq("id", id);

    await supabaseAdmin.from("loyalty_transactions").insert({
      customer_id: id,
      points: reward.reward_value,
      type: "earned",
    });
  }

  return NextResponse.json({ success: true });
}
