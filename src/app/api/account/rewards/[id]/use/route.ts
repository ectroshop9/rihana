import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = req.cookies.get("rihana_user_id")?.value;
  if (!userId || !supabaseAdmin) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const { id } = await params;

  // التأكد من أن المكافأة تخص العميل وهي متاحة
  const { data: customerReward } = await supabaseAdmin
    .from("customer_rewards")
    .select("*")
    .eq("id", id)
    .eq("customer_id", userId)
    .eq("status", "available")
    .single();

  if (!customerReward) {
    return NextResponse.json({ error: "المكافأة غير متاحة" }, { status: 400 });
  }

  // تحديث حالة المكافأة إلى مستخدمة
  const { error } = await supabaseAdmin
    .from("customer_rewards")
    .update({ status: "used", used_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
