export const maxDuration = 60;
import { NextRequest, NextResponse } from "next/server";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

// ضروري لـ Vercel Serverless
export const runtime = 'nodejs';
export const maxDuration = 60; // وقت أقصى 60 ثانية

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category");
  if (!category) {
    return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });
  }

  try {
    const products = await fetchUltimateProducts(category);
    return NextResponse.json({ products });
  } catch (e: any) {
    console.error("Scraping error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
