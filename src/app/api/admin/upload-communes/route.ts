import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import Papa from "papaparse";

type CommuneCsvRow = string[];

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "لم يتم اختيار ملف" }, { status: 400 });
  }

  const text = await file.text();

  return new Promise<NextResponse>((resolve) => {
    Papa.parse<CommuneCsvRow>(text, {
      header: false, // تعطيل العناوين، قراءة الأعمدة بالترتيب
      skipEmptyLines: true,
      complete: async (results) => {
        // تصفية الأسطر الفارغة أو التي لا تحتوي على 4 أعمدة
        const rows = results.data.filter(
          (row) => Array.isArray(row) && row.length >= 4 && Boolean(row[0]) && Boolean(row[1])
        );

        if (rows.length === 0) {
          resolve(
            NextResponse.json(
              { error: "الملف لا يحتوي على بيانات صالحة" },
              { status: 400 }
            )
          );
          return;
        }

        const communes = rows
          .map((row) => ({
            commune_id: Number(row[0]), // العمود الأول: رقم البلدية
            wilaya_id: Number(row[1]), // العمود الثاني: رقم الولاية
            commune_name_arabic: row[2], // العمود الثالث: الاسم بالعربية
            commune_name_latin: row[3], // العمود الرابع: الاسم باللاتينية
          }))
          .filter((c) => !Number.isNaN(c.commune_id) && !Number.isNaN(c.wilaya_id));

        if (communes.length === 0) {
          resolve(
            NextResponse.json(
              { error: "لم يتم العثور على بيانات صالحة بعد المعالجة" },
              { status: 400 }
            )
          );
          return;
        }

        // استخدام upsert لتجنب التكرار
        const { error } = await supabaseAdmin
          .from("communes")
          .upsert(communes, { onConflict: "commune_id" });

        if (error) {
          resolve(NextResponse.json({ error: error.message }, { status: 500 }));
        } else {
          resolve(
            NextResponse.json({ success: true, count: communes.length })
          );
        }
      },
      error: (error: Error) => {
        resolve(NextResponse.json({ error: error.message }, { status: 500 }));
      },
    });
  });
}