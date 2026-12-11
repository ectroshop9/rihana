import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchUltimateProducts } from "@/lib/scrapeUltimate";

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const categoryName = req.nextUrl.searchParams.get("category");
  const pageNum = parseInt(req.nextUrl.searchParams.get("page") || "1");

  if (!categoryName) return NextResponse.json({ error: "التصنيف مطلوب" }, { status: 400 });

  try {
    const { data: catData } = await supabaseAdmin.from("categories").select("id").eq("name", categoryName).single();
    if (!catData) return NextResponse.json({ error: "التصنيف غير موجود" }, { status: 404 });
    
    const categoryId = catData.id;
    const products = await fetchUltimateProducts(categoryName, pageNum);
    
    const toInsert = await Promise.all(products.map(async (p) => {
      let finalImageUrl = null;
      
      // التحقق من وجود رابط الصورة
      if (p.image_url && p.image_url.startsWith("http")) {
        try {
          // إضافة مهلة 15 ثانية للتحميل حتى لا يتعلق
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000);
          
          const imgRes = await fetch(p.image_url, { signal: controller.signal });
          clearTimeout(timeoutId);

          if (imgRes.ok) {
            const buffer = await imgRes.arrayBuffer();
            
            // تنظيف اسم الملف من أي رموز غريبة
            const cleanSku = p.sku.replace(/[^a-zA-Z0-9_-]/g, '');
            // استخراج الامتداد بشكل آمن
            let ext = 'jpg';
            if (p.image_url.includes('.png')) ext = 'png';
            else if (p.image_url.includes('.webp')) ext = 'webp';
            else if (p.image_url.includes('.jpeg')) ext = 'jpeg';
            
            const fileName = `${cleanSku}.${ext}`;
            
            const { error: uploadError } = await supabaseAdmin.storage
              .from("products")
              .upload(fileName, buffer, { 
                contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`, 
                upsert: true 
              });

            if (!uploadError) {
              const { data } = supabaseAdmin.storage.from("products").getPublicUrl(fileName);
              finalImageUrl = data.publicUrl;
            }
          }
        } catch (err) { 
          console.error(`خطأ في صورة ${p.sku}:`, err); 
        }
      }

      return {
        name: p.name,
        ar_name: p.name,
        price: parseFloat(p.price.replace(/[^0-9.]/g, '')) || 0,
        image_url: finalImageUrl,
        description: "",
        category_id: categoryId,
        sku: p.sku,
        stock_status: p.stock_status
      };
    }));

    if (toInsert.length > 0) {
      const { error } = await supabaseAdmin.from("products").upsert(toInsert, { onConflict: "sku" });
      if (error) throw error;
    }

    return NextResponse.json({ success: true, count: toInsert.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
