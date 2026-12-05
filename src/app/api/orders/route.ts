import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customer_id, customer_name, phone, shipping_method_id, wilaya_name,
      company_name, delivery_type, address, subtotal, shipping_fee, discount, total, items,
    } = body;

    if (!customer_name || !phone || !address || !items || items.length === 0) {
      return NextResponse.json({ error: "بيانات الطلب غير مكتملة" }, { status: 400 });
    }

    if (!supabaseAdmin) return NextResponse.json({ error: "خطأ في إعداد الخادم" }, { status: 500 });

    const orderNumber = "RH-" + Math.floor(100000 + Math.random() * 900000);

    const { data: orderData, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_id: customer_id || null,
        customer_name,
        phone,
        shipping_method_id,
        wilaya_name,
        company_name,
        delivery_type,
        address,
        subtotal,
        shipping_fee,
        discount: discount || 0,
        total,
        status: "pending",
      })
      .select()
      .single();

    if (orderError || !orderData) {
      console.error("Order insert error:", orderError);
      return NextResponse.json({ error: "حدث خطأ أثناء حفظ الطلب" }, { status: 500 });
    }

    const orderItems = items.map((item: any) => ({
      order_id: orderData.id,
      product_id: item.product_id,
      product_name: item.product_name,
      price_at_time: item.price_at_time,
      qty: item.qty,
    }));

    const { error: itemsError } = await supabaseAdmin.from("order_items").insert(orderItems);
    if (itemsError) console.error("Order items insert error:", itemsError);

    return NextResponse.json({ success: true, order: orderData });
  } catch (error) {
    console.error("Order API error:", error);
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}
