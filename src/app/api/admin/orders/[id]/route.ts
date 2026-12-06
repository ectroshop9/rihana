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
    // 1. جلب الإعدادات من قاعدة البيانات
    const { data: settingsData } = await supabaseAdmin
      .from("settings")
      .select("key, value")
      .in("key", ["loyalty_percentage", "loyalty_max_points", "loyalty_discount_value"]);

    const settings = settingsData?.reduce((acc, item) => {
      acc[item.key] = parseFloat(item.value);
      return acc;
    }, {} as Record<string, number>) || {};

    const percentage = settings.loyalty_percentage || 5;
    const maxPoints = settings.loyalty_max_points || 10000;
    const discountValue = settings.loyalty_discount_value || 500;

    // 2. حساب النقاط المكتسبة
    const earnedPoints = Math.floor(existingOrder.total * (percentage / 100));

    if (earnedPoints > 0) {
      const { data: customer } = await supabaseAdmin
        .from("customers")
        .select("points_balance")
        .eq("id", existingOrder.customer_id)
        .single();

      let currentBalance = customer?.points_balance || 0;
      let newBalance = currentBalance + earnedPoints;

      // تسجيل النقاط المكتسبة
      await supabaseAdmin.from("loyalty_transactions").insert({
        customer_id: existingOrder.customer_id,
        order_id: existingOrder.id,
        points: earnedPoints,
        type: "earned",
      });

      // 3. التحقق من الوصول للحد الأقصى
      if (newBalance >= maxPoints) {
        // أ. إنشاء مكافأة تلقائية بقيمة الخصم من الإعدادات
        const { data: reward } = await supabaseAdmin
          .from("rewards")
          .insert({
            title: `مكافأة الولاء الكبرى (خصم ${discountValue} دج)`,
            description: `مكافأة تلقائية عند الوصول إلى ${maxPoints} نقطة`,
            points_cost: maxPoints,
            reward_type: "discount",
            reward_value: discountValue,
            is_active: true,
          })
          .select()
          .single();

        if (reward) {
          // ب. منح المكافأة للعميل
          await supabaseAdmin.from("customer_rewards").insert({
            customer_id: existingOrder.customer_id,
            reward_id: reward.id,
            status: "available",
          });
        }

        // ج. تصفير رصيد النقاط (مع الاحتفاظ بالفائض إذا وجد)
        const excessPoints = newBalance - maxPoints;
        await supabaseAdmin
          .from("customers")
          .update({ points_balance: excessPoints })
          .eq("id", existingOrder.customer_id);

        // د. تسجيل حركة الاستبدال
        await supabaseAdmin.from("loyalty_transactions").insert({
          customer_id: existingOrder.customer_id,
          points: -maxPoints,
          type: "redeemed",
        });
      } else {
        // تحديث الرصيد العادي
        await supabaseAdmin
          .from("customers")
          .update({ points_balance: newBalance })
          .eq("id", existingOrder.customer_id);
      }
    }
  }

  return NextResponse.json({ success: true });
}
