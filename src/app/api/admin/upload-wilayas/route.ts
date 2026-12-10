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
        const wilayas = results.data.map((row: any) => ({
          wilaya_id: Number(row.wilaya_id),
          wilaya_name_latin: row.wilaya_name_latin,
          wilaya_name_arabic: row.wilaya_name_arabic,
        })).filter(w => !isNaN(w.wilaya_id));

        if (wilayas.length === 0) {
          resolve(NextResponse.json({ error: "الملف لا يحتوي على بيانات صالحة" }, { status: 400 }));
          return;
        }

        const { error } = await supabaseAdmin.from("wilayas").upsert(wilayas, { onConflict: "wilaya_id" });
        
        if (error) {
          resolve(NextResponse.json({ error: error.message }, { status: 500 }));
        } else {
          resolve(NextResponse.json({ success: true, count: wilayas.length }));
        }
      },
      error: (error: any) => {
        resolve(NextResponse.json({ error: error.message }, { status: 500 }));
      }
    });
  });
}
