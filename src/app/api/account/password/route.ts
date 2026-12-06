import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function PATCH(req: NextRequest) {
  const userId = req.cookies.get("rihana_user_id")?.value;
  if (!userId || !supabaseAdmin) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const { current_password, new_password } = await req.json();

  if (!current_password || !new_password || new_password.length < 6) {
    return NextResponse.json({ error: "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل" }, { status: 400 });
  }

  // جلب كلمة المرور الحالية
  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("password_hash")
    .eq("id", userId)
    .single();

  if (!customer) return NextResponse.json({ error: "العميل غير موجود" }, { status: 404 });

  // التحقق من كلمة المرور الحالية
  const isValid = await bcrypt.compare(current_password, customer.password_hash);
  if (!isValid) return NextResponse.json({ error: "كلمة المرور الحالية غير صحيحة" }, { status: 400 });

  // تشفير كلمة المرور الجديدة
  const newHash = await bcrypt.hash(new_password, 10);

  const { error } = await supabaseAdmin
    .from("customers")
    .update({ password_hash: newHash })
    .eq("id", userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
