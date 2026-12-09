import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const { categoryId, name, price, sku, image_url } = await req.json();

    if (!name || !categoryId) {
      return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
    }

    // تحويل السعر
    const priceInt = parseInt(String(price).replace(/[^\d]/g, "")) || 0;

    let finalImageUrl = null;

    // إذا كان هناك رابط صورة، نقوم بتحميلها ورفعها إلى Supabase Storage
    if (image_url && image_url.startsWith("http")) {
      try {
        console.log(`⏳ جارٍ تحميل الصورة: ${image_url}`);
        const imgRes = await fetch(image_url);
        
        if (imgRes.ok) {
          const buffer = await imgRes.arrayBuffer();
          // استخراج امتداد الملف من الرابط
          const ext = image_url.split('.').pop()?.split('?')[0] || 'jpg';
          const fileName = `${sku}.${ext}`;
          const filePath = `${fileName}`;

          // رفع الصورة إلى Supabase Storage (Bucket: products)
          const { error: uploadError } = await supabaseAdmin.storage
            .from("products")
            .upload(filePath, buffer, {
              contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
              upsert: true,
            });

          if (uploadError) throw uploadError;

          // الحصول على الرابط العام للصورة
          const { data: publicUrlData } = supabaseAdmin.storage
            .from("products")
            .getPublicUrl(filePath);

          finalImageUrl = publicUrlData.publicUrl;
          console.log(`✅ تم رفع الصورة: ${finalImageUrl}`);
        } else {
          console.warn(`⚠️ فشل تحميل الصورة من المصدر: ${imgRes.status}`);
        }
      } catch (err) {
        console.error("❌ خطأ في معالجة الصورة:", err);
      }
    }

    // التحقق من وجود المنتج مسبقاً
    const { data: existing } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("name", name)
      .limit(1);

    if (existing && existing.length > 0) {
      // تحديث المنتج
      const { error } = await supabaseAdmin
        .from("products")
        .update({
          price: priceInt,
          category_id: categoryId,
          description: `منتج ${sku}`,
          image_url: finalImageUrl, // استخدام رابط Supabase
          is_active: true,
        })
        .eq("id", existing[0].id);
      
      if (error) throw error;
      return NextResponse.json({ success: true, action: "updated", image: finalImageUrl });
    } else {
      // إدخال منتج جديد
      const { error } = await supabaseAdmin.from("products").insert({
        name,
        ar_name: name,
        price: priceInt,
        category_id: categoryId,
        description: `منتج ${sku}`,
        image_url: finalImageUrl,
        is_active: true,
        stock: 0,
      });
      
      if (error) throw error;
      return NextResponse.json({ success: true, action: "created", image: finalImageUrl });
    }
  } catch (e: any) {
    console.error("Import error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
