import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const categoryName = req.nextUrl.searchParams.get("category");
  const pageNum = parseInt(req.nextUrl.searchParams.get("page") || "1");

  if (!categoryName) {
    return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });
  }

  try {
    }

    console.log(`⏳ جلب تصنيف: ${categoryName} (ID: ${categoryId}) - صفحة ${pageNum}`);
    const products = await fetchUltimateProducts(categoryName, pageNum);
    
    const toInsert = [];

    for (const p of products) {
      let finalImageUrl = null;

      if (p.image_url && p.image_url.startsWith("http")) {
        try {
          const imgRes = await fetch(p.image_url);
          if (imgRes.ok) {
            const buffer = await imgRes.arrayBuffer();
            const ext = p.image_url.split('.').pop()?.split('?')[0] || 'jpg';
            const fileName = `${p.sku}.${ext}`;
            
