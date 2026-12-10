import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ communes: [] }, { status: 500 });
  
  const { data, error } = await supabaseAdmin
    .from("communes")
    .select(`
      commune_id,
      commune_name_arabic,
      wilaya_id,
      wilayas ( wilaya_name_arabic )
    `)
    .order("commune_name_arabic");

  if (error) {
    return NextResponse.json({ communes: [], error: error.message }, { status: 500 });
  }
  return NextResponse.json({ communes: data || [] });
}
