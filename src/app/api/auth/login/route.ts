import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: "اسم المستخدم وكلمة المرور مطلوبان" }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();

    if (!supabaseAdmin) {
      return NextResponse.json({ error: "خطأ في إعداد الخادم" }, { status: 500 });
    }

    const { data: customer } = await supabaseAdmin
      .from("customers")
      .select("id, username, password_hash")
      .eq("username", cleanUsername)
      .maybeSingle();

    if (!customer) {
      return NextResponse.json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, customer.password_hash);
    if (!isValid) {
      return NextResponse.json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" }, { status: 401 });
    }

    const response = NextResponse.json({ success: true, customer: { id: customer.id, username: customer.username } });
    response.cookies.set("rihana_user_id", customer.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    response.cookies.set("rihana_username", customer.username, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}
