import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { publishProductToFacebook } from "@/lib/facebook";

export async function POST(req: NextRequest) {
  try {
    const { productId, triggerType } = await req.json();
    if (!productId) {
      return NextResponse.json({ error: "معرف المنتج مطلوب" }, { status: 400 });
    }

    const { data: product, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();

    if (error || !product) {
      return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
    }

    const log = await publishProductToFacebook(
      product,
      triggerType === "retry" ? "retry" : "manual"
    );

    if (!log || log.status === "failed") {
      return NextResponse.json(
        { error: log?.error_message || "فشل نشر المنتج", log },
        { status: 422 }
      );
    }

    return NextResponse.json({ success: true, log });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "خطأ في الخادم";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}