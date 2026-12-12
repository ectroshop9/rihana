import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getFacebookConfig, verifyFacebookPage } from "@/lib/facebook";

export async function POST() {
  try {
    const config = await getFacebookConfig();
    if (!config.fb_page_id || !config.fb_access_token) {
      return NextResponse.json(
        { error: "يرجى حفظ معرف الصفحة ورمز الوصول (Token) أولاً" },
        { status: 400 }
      );
    }

    const pageInfo = await verifyFacebookPage(config.fb_page_id, config.fb_access_token);
    const now = new Date().toISOString();

    await Promise.all([
      supabaseAdmin.from("settings").upsert({ key: "fb_page_name", value: pageInfo.name }, { onConflict: "key" }),
      supabaseAdmin.from("settings").upsert({ key: "fb_connection_status", value: "connected" }, { onConflict: "key" }),
      supabaseAdmin.from("settings").upsert({ key: "fb_last_tested_at", value: now }, { onConflict: "key" }),
    ]);

    return NextResponse.json({ success: true, pageName: pageInfo.name });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "فشل الاتصال";
    await supabaseAdmin
      .from("settings")
      .upsert({ key: "fb_connection_status", value: "error" }, { onConflict: "key" });

    return NextResponse.json({ error: message }, { status: 400 });
  }
}