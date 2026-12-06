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

  // التحقق من نوع الملف
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
  if (!allowedTypes.includes(file.type)) {
    return { error: "نوع الملف غير مدعوم. يرجى رفع صورة (JPG, PNG, WebP)" };
  }

  // التحقق من الحجم (بحد أقصى 5 ميجابايت)
  const maxSize = 5 * 1024 * 1024;
  if (file.size > maxSize) {
    return { error: "حجم الصورة كبير جداً. الحد الأقصى 5 ميجابايت" };
  }

  try {
    // قراءة الملف كـ Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // ضغط وتحويل الصورة إلى WebP باستخدام sharp
    const optimizedBuffer = await sharp(buffer)
      .resize(800, 800, { fit: "inside", withoutEnlargement: true }) // أقصى أبعاد 800x800
      .webp({ quality: 80 }) // تحويل إلى WebP بجودة 80
      .toBuffer();

    // إنشاء اسم فريد للملف
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const fileName = `products/${timestamp}-${randomStr}.webp`;

    // رفع الملف إلى Supabase Storage
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .upload(fileName, optimizedBuffer, {
        contentType: "image/webp",
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("Upload error:", error);
      return { error: "حدث خطأ أثناء رفع الصورة" };
    }

    // الحصول على الرابط العام
    const { data: publicUrlData } = supabaseAdmin.storage
      .from("product-images")
      .getPublicUrl(fileName);

    return { success: true, url: publicUrlData.publicUrl };
  } catch (error) {
    console.error("Image processing error:", error);
    return { error: "حدث خطأ أثناء معالجة الصورة" };
  }
}
