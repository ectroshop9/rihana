import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  publishProductToFacebook,
  deleteFacebookPost,
  getFacebookPostInsights,
} from "@/lib/facebook";

export async function GET(req: NextRequest) {
  try {
    const postId = req.nextUrl.searchParams.get("postId");
    if (!postId) {
      return NextResponse.json({ error: "معرف المنشور مطلوب" }, { status: 400 });
    }

    const stats = await getFacebookPostInsights(postId);
    return NextResponse.json({ success: true, stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "فشل جلب التفاعل";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { productId, triggerType, customCaption, scheduledPublishTime } = await req.json();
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
      triggerType === "retry" ? "retry" : "manual",
      {
        customCaption: typeof customCaption === "string" ? customCaption : undefined,
        scheduledPublishTime:
          typeof scheduledPublishTime === "number" ? scheduledPublishTime : undefined,
      }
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

export async function DELETE(req: NextRequest) {
  try {
    const { logId } = await req.json();
    if (!logId) {
      return NextResponse.json({ error: "معرف السجل مطلوب" }, { status: 400 });
    }

    const { data: log, error } = await supabaseAdmin
      .from("facebook_publish_logs")
      .select("id, fb_post_id, status")
      .eq("id", logId)
      .single();

    if (error || !log) {
      return NextResponse.json({ error: "السجل غير موجود" }, { status: 404 });
    }

    if (log.status === "success" && log.fb_post_id) {
      await deleteFacebookPost(log.fb_post_id);
    }

    const { error: deleteErr } = await supabaseAdmin
      .from("facebook_publish_logs")
      .delete()
      .eq("id", logId);

    if (deleteErr) {
      return NextResponse.json({ error: deleteErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "فشل حذف المنشور";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
