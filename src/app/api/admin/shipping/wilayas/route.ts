import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ wilayas: [] }, { status: 500 });
  
  const { data, error } = await supabaseAdmin
    .from("wilayas")
    .select("wilaya_id, wilaya_name_arabic, wilaya_name_latin")
    .order("wilaya_id", { ascending: true });

  if (error) {
    return NextResponse.json({ wilayas: [], error: error.message }, { status: 500 });
  }
  return NextResponse.json({ wilayas: data ?? [] });
}
