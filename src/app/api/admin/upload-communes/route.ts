import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import Papa from "papaparse";

export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const formData = await req.formData();
  const file = formData.get("file") as File;
  if (!file) return NextResponse.json({ error: "لم يتم اختيار ملف" }, { status: 400 });

  const text = await file.text();
  
  return new Promise((resolve) => {
    Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const communes = results.data.map((row: any) => ({
          commune_id: Number(row.commune_id),
          wilaya_id: Number(row.wilaya_id),
          commune_name_arabic: row.commune_name_arabic,
          commune_name_latin: row.commune_name_latin,
        })).filter(c => !isNaN(c.commune_id) && !isNaN(c.wilaya_id));

        if (communes.length === 0) {
          resolve(NextResponse.json({ error: "الملف فارغ أو غير صالح" }, { status: 400 }));
          return;
        }

        const { error } = await supabaseAdmin.from("communes").upsert(communes, { onConflict: "commune_id" });
        
        if (error) {
          resolve(NextResponse.json({ error: error.message }, { status: 500 }));
        } else {
          resolve(NextResponse.json({ success: true, count: communes.length }));
        }
      },
      error: (error: any) => {
        resolve(NextResponse.json({ error: error.message }, { status: 500 }));
      }
    });
  });
}
