import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getFacebookConfig } from "@/lib/facebook";

export async function GET() {
  try {
    const config = await getFacebookConfig();

    const [{ data: logs }, { data: products }] = await Promise.all([
      supabaseAdmin
        .from("facebook_publish_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabaseAdmin
        .from("products")
        .select("id, ar_name, name, price, image_url, is_active")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    return NextResponse.json({
      settings: {
        fb_page_id: config.fb_page_id,
        fb_page_name: config.fb_page_name,
        has_token: Boolean(config.fb_access_token),
        fb_auto_publish: config.fb_auto_publish,
        fb_store_url: config.fb_store_url,
        fb_caption_header: config.fb_caption_header,
        fb_connection_status: config.fb_connection_status,
        fb_last_tested_at: config.fb_last_tested_at,
      },
      logs: logs || [],
      products: products || [],
    });
  } catch {
    return NextResponse.json({ error: "فشل تحميل البيانات" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const entries: Record<string, string> = {
      fb_page_id: String(body.fb_page_id || "").trim(),
      fb_auto_publish: String(Boolean(body.fb_auto_publish)),
      fb_store_url: String(body.fb_store_url || "").trim(),
      fb_caption_header: String(body.fb_caption_header || "").trim(),
    };

    // نحدث التوكن فقط إذا أدخل المشرف توكن جديداً
    if (body.fb_access_token && String(body.fb_access_token).trim().length > 0) {
      entries.fb_access_token = String(body.fb_access_token).trim();
      entries.fb_connection_status = "unknown";
    }

    for (const [key, value] of Object.entries(entries)) {
      await supabaseAdmin.from("settings").upsert({ key, value }, { onConflict: "key" });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "فشل حفظ الإعدادات" }, { status: 500 });
  }
}
