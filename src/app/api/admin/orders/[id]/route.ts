import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

const ALLOWED_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "خطأ في إعداد الخادم" }, { status: 500 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const status = typeof body?.status === "string" ? body.status : "";

    if (!id || !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "معرف الطلب أو الحالة غير صالحة" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("orders")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Order update error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, order: data });
  } catch (error) {
    console.error("PATCH order error:", error);
    return NextResponse.json({ error: "فشل تحديث حالة الطلب" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "خطأ في إعداد الخادم" }, { status: 500 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "معرف الطلب مطلوب" }, { status: 400 });
    }

    // 1. حذف عناصر الطلب المرتبطة أولاً لتفادي تعارض المفتاح الأجنبي
    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .delete()
      .eq("order_id", id);

    if (itemsError) {
      console.error("Order items delete error:", itemsError);
      return NextResponse.json({ error: itemsError.message }, { status: 500 });
    }

    // 2. حذف الطلب الرئيسي
    const { error: orderError } = await supabaseAdmin
      .from("orders")
      .delete()
      .eq("id", id);

    if (orderError) {
      console.error("Order delete error:", orderError);
      return NextResponse.json({ error: orderError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("DELETE order error:", error);
    return NextResponse.json({ error: "فشل حذف الطلب" }, { status: 500 });
  }
}
