import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function PATCH(req: NextRequest) {
  const userId = req.cookies.get("rihana_user_id")?.value;
  if (!userId || !supabaseAdmin) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const { full_name, phone } = await req.json();

  const { error } = await supabaseAdmin
    .from("customers")
    .update({ full_name, phone })
    .eq("id", userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
