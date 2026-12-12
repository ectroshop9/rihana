import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { revalidateTag } from "next/cache";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ settings: {} }, { status: 500 });
  const { data } = await supabaseAdmin.from("settings").select("key, value");
  const settings = data?.reduce((acc, item) => {
    acc[item.key] = item.value;
    return acc;
  }, {} as Record<string, string>) || {};
  return NextResponse.json({ settings });
}

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });
  const body = await req.json();

  for (const [key, value] of Object.entries(body)) {
    await supabaseAdmin.from("settings").upsert({ key, value: String(value) }, { onConflict: "key" });
  }

  // تحديث الكاش فوراً
  revalidateTag("pixel-settings", "max");

  return NextResponse.json({ success: true });
}
