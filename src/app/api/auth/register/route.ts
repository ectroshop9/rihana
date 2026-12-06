import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { verifyTurnstile, TurnstileError } from "nextjs-turnstile/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const { username, password, turnstileToken } = await req.json();

    // 1. التحقق من Turnstile
    try {
      await verifyTurnstile(turnstileToken);
    } catch (e) {
      if (e instanceof TurnstileError) {
        return NextResponse.json({ error: "فشل التحقق الأمني" }, { status: 400 });
      }
      throw e;
    }

    if (!username || !password || password.length < 6) {
      return NextResponse.json({ error: "اسم المستخدم وكلمة المرور مطلوبان (6 أحرف على الأقل)" }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();

    if (!supabaseAdmin) {
      return NextResponse.json({ error: "خطأ في إعداد الخادم" }, { status: 500 });
    }

    const { data: existing } = await supabaseAdmin
      .from("customers")
      .select("id")
      .eq("username", cleanUsername)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: "اسم المستخدم مستخدم بالفعل" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const { data: customer, error } = await supabaseAdmin
      .from("customers")
      .insert({ username: cleanUsername, password_hash: passwordHash })
      .select("id, username")
      .single();

    if (error || !customer) {
      return NextResponse.json({ error: "حدث خطأ أثناء إنشاء الحساب" }, { status: 500 });
    }

    return NextResponse.json({ success: true, customer });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}
