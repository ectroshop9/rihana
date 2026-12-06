"use server";

import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function uploadProductImage(formData: FormData) {
  const file = formData.get("file") as File;
  if (!file) {
    return { error: "لم يتم اختيار ملف" };
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
  if (!allowedTypes.includes(file.type)) {
    return { error: "نوع الملف غير مدعوم. يرجى رفع صورة (JPG, PNG, WebP)" };
  }

  const maxSize = 5 * 1024 * 1024;
  if (file.size > maxSize) {
    return { error: "حجم الصورة كبير جداً. الحد الأقصى 5 ميجابايت" };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const optimizedBuffer = await sharp(buffer)
      .resize(1000, 1000, { 
        fit: "cover",          // يقص الصورة لتملأ المربع
        position: "center",    // يقص من المنتصف
        withoutEnlargement: false 
      })
      .webp({ quality: 90 })
      .toBuffer();

    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const fileName = `products/${timestamp}-${randomStr}.webp`;

    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .upload(fileName, optimizedBuffer, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      console.error("Supabase upload error:", error);
      return { error: `فشل الرفع: ${error.message}` };
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from("product-images")
      .getPublicUrl(fileName);

    return { success: true, url: publicUrlData.publicUrl };
  } catch (error) {
    console.error("Image processing error:", error);
    return { error: `خطأ في المعالجة: ${error instanceof Error ? error.message : "غير معروف"}` };
  }
}
