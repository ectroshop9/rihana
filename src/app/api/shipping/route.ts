import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "خطأ في إعداد الخادم", methods: [] },
      { status: 500 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from("shipping_methods")
    .select("id, wilaya_id, company, delivery_type, fee, estimated_days, is_active")
    .eq("is_active", true)
    .order("fee", { ascending: true });

  if (error) {
    console.error("Public shipping fetch error:", error);
    return NextResponse.json(
      { error: "تعذّر جلب أسعار التوصيل", methods: [] },
      { status: 500 }
    );
  }

  return NextResponse.json({ methods: data || [] });
}