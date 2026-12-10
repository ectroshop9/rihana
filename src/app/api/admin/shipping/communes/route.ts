import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ communes: [] }, { status: 500 });
  
  // جلب البلديات وربطها باسم الولاية
  const { data, error } = await supabaseAdmin
    .from("communes")
    .select(`
      commune_id,
      commune_name_arabic,
      commune_name_latin,
      wilaya_id,
      wilayas ( name )
    `)
    .order("commune_name_arabic");

  if (error) {
    console.error("Error fetching communes:", error);
    return NextResponse.json({ communes: [] });
  }

  return NextResponse.json({ communes: data || [] });
}
