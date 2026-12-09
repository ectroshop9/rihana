import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category");
  if (!category) {
    return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });
  }

  try {
    // تمرير الكوكيز كمتغيرات بيئة إلى سكربت Python
    const env = {
      ...process.env,
      ULTIMATEDZ_XSRF_TOKEN: process.env.ULTIMATEDZ_XSRF_TOKEN || "",
      ULTIMATEDZ_SESSION: process.env.ULTIMATEDZ_SESSION || "",
    };

    const { stdout, stderr } = await execAsync(
      `python3 scripts/fetch_ultimate.py "${category}"`,
      { env, timeout: 60000 }
    );
    
    if (stderr) console.error("Python stderr:", stderr);
    
    // محاولة تحليل النتيجة
    const products = JSON.parse(stdout);
    
    if (products.error) {
      return NextResponse.json({ error: products.error }, { status: 500 });
    }
    
    return NextResponse.json({ products });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
