import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  if (!supabaseAdmin) return NextResponse.json({ communes: [] }, { status: 500 });
  const { data } = await supabaseAdmin.from("communes").select("*, wilayas(name)").limit(100);
  return NextResponse.json({ communes: data || [] });
}
