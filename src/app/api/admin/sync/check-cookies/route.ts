import { NextResponse } from "next/server";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function GET() {
  try {
    // نحاول جلب منتجات من صفحة واحدة فقط
    // إذا نجحنا في جلب أي منتج، فهذا يعني أن الكوكيز شغالة
    const products = await fetchUltimateProducts("Parfums", 1);
    
    if (products && products.length > 0) {
      return NextResponse.json({ valid: true, count: products.length });
    } else {
      return NextResponse.json({ valid: false, error: "لم يتم جلب أي منتجات (قد تكون الكوكيز منتهية أو الموقع تغير)" });
    }
  } catch (e: any) {
    return NextResponse.json({ valid: false, error: e.message });
  }
}
