import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const { id } = await params;
  const { status } = await req.json();

  const validStatuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: "حالة غير صالحة" }, { status: 400 });
  }

  const { data: existingOrder } = await supabaseAdmin
    .from("orders")
    .select("id, customer_id, total, status")
    .eq("id", id)
    .single();

  if (!existingOrder) return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });

  const { error } = await supabaseAdmin.from("orders").update({ status }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // إضافة النقاط عند التسليم
  const wasNotDelivered = existingOrder.status !== "delivered";
  const isNowDelivered = status === "delivered";

  if (wasNotDelivered && isNowDelivered && existingOrder.customer_id) {
    const points = Math.floor(existingOrder.total * 0.05);

    if (points > 0) {
      const { data: customer } = await supabaseAdmin
        .from("customers")
        .select("points_balance")
        .eq("id", existingOrder.customer_id)
        .single();

      const currentBalance = customer?.points_balance || 0;
      const newBalance = currentBalance + points;

      await supabaseAdmin
        .from("customers")
        .update({ points_balance: newBalance })
        .eq("id", existingOrder.customer_id);

      await supabaseAdmin.from("loyalty_transactions").insert({
        customer_id: existingOrder.customer_id,
        order_id: existingOrder.id,
        points,
        type: "earned",
      });

      // التحقق من المكافآت التي يستحقها العميل
      const { data: rewards } = await supabaseAdmin
        .from("rewards")
        .select("*")
        .eq("is_active", true)
        .lte("points_cost", newBalance);

      if (rewards && rewards.length > 0) {
        // جلب المكافآت التي حصل عليها العميل مسبقاً
        const { data: existingCustomerRewards } = await supabaseAdmin
          .from("customer_rewards")
          .select("reward_id")
          .eq("customer_id", existingOrder.customer_id);

        const existingRewardIds = new Set((existingCustomerRewards || []).map((r) => r.reward_id));

        // منح المكافآت الجديدة فقط
        const newRewards = rewards.filter((r) => !existingRewardIds.has(r.id));

        if (newRewards.length > 0) {
          await supabaseAdmin.from("customer_rewards").insert(
            newRewards.map((r) => ({
              customer_id: existingOrder.customer_id,
              reward_id: r.id,
              status: "available",
            }))
          );
        }
      }
    }
  }

  return NextResponse.json({ success: true });
}
