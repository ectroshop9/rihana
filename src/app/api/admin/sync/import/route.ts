import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const { categoryId, name, price, sku, image_url, stock_status } = await req.json();

    if (!name || !categoryId) {
      return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
    }

    // ✅ تحويل السعر
    const cleanPrice = String(price).replace(/\s/g, "").replace(/[^\d.]/g, "");
    const priceInt = Math.round(parseFloat(cleanPrice)) || 0;

    // ✅ تعيين المخزون بناءً على stock_status
    const stockQuantity = stock_status === "out_of_stock" ? 0 : 10;

    let finalImageUrl = null;

    if (image_url && image_url.startsWith("http")) {
      try {
        const imgRes = await fetch(image_url);

        if (imgRes.ok) {
          const buffer = await imgRes.arrayBuffer();
          const ext = image_url.split(".").pop()?.split("?")[0] || "jpg";
          const fileName = `${sku}.${ext}`;
          const filePath = `${fileName}`;

          const { error: uploadError } = await supabaseAdmin.storage
            .from("products")
            .upload(filePath, buffer, {
              contentType: `image/${ext === "jpg" ? "jpeg" : ext}`,
              upsert: true,
            });

          if (uploadError) throw uploadError;

          const { data: publicUrlData } = supabaseAdmin.storage
            .from("products")
            .getPublicUrl(filePath);

          finalImageUrl = publicUrlData.publicUrl;
        }
      } catch (err) {
        console.error("❌ خطأ في معالجة الصورة:", err);
      }
    }

    const { data: existing } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("name", name)
      .limit(1);

    if (existing && existing.length > 0) {
      const { error } = await supabaseAdmin
        .from("products")
        .update({
          price: priceInt,
          category_id: categoryId,
          description: `منتج ${sku}`,
          image_url: finalImageUrl,
          stock: stockQuantity, // ✅ تعيين المخزون
          is_active: true,
        })
        .eq("id", existing[0].id);

      if (error) throw error;
      return NextResponse.json({ success: true, action: "updated", image: finalImageUrl });
    } else {
      const { error } = await supabaseAdmin.from("products").insert({
        name,
        ar_name: name,
        price: priceInt,
        category_id: categoryId,
        description: `منتج ${sku}`,
        image_url: finalImageUrl,
        stock: stockQuantity, // ✅ تعيين المخزون
        is_active: true,
      });

      if (error) throw error;
      return NextResponse.json({ success: true, action: "created", image: finalImageUrl });
    }
  } catch (e: unknown) {
    console.error("Import error:", e);
    const message = e instanceof Error ? e.message : "حدث خطأ غير متوقع";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}