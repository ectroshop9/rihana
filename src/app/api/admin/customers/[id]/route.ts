import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;
  const body = await req.json();

  const { data: currentCustomer, error: fetchError } = await supabaseAdmin
    .from("customers")
    .select("id, points_balance")
    .eq("id", id)
    .single();

  if (fetchError || !currentCustomer) {
    return NextResponse.json({ error: "العميل غير موجود" }, { status: 404 });
  }

  const updates: {
    full_name?: string | null;
    phone?: string | null;
    points_balance?: number;
  } = {};

  if (typeof body.full_name === "string" || body.full_name === null) {
    const trimmed = typeof body.full_name === "string" ? body.full_name.trim() : null;
    updates.full_name = trimmed ? trimmed : null;
  }

  if (typeof body.phone === "string" || body.phone === null) {
    const trimmedPhone = typeof body.phone === "string" ? body.phone.trim() : null;
    updates.phone = trimmedPhone ? trimmedPhone : null;
  }

  let pointsDelta = 0;
  if (typeof body.points_balance === "number" && Number.isFinite(body.points_balance)) {
    const nextPoints = Math.max(0, Math.round(body.points_balance));
    const currentPoints = Number(currentCustomer.points_balance || 0);
    pointsDelta = nextPoints - currentPoints;
    updates.points_balance = nextPoints;
  }

  const { data: updatedCustomer, error: updateError } = await supabaseAdmin
    .from("customers")
    .update(updates)
    .eq("id", id)
    .select("id, username, full_name, phone, points_balance, created_at")
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  if (pointsDelta !== 0) {
    await supabaseAdmin.from("loyalty_transactions").insert({
      customer_id: id,
      points: pointsDelta,
      type: pointsDelta > 0 ? "earned" : "adjusted",
    });
  }

  return NextResponse.json({ success: true, customer: updatedCustomer });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;

  await supabaseAdmin.from("customer_rewards").delete().eq("customer_id", id);
  await supabaseAdmin.from("loyalty_transactions").delete().eq("customer_id", id);

  const { error: deleteError } = await supabaseAdmin
    .from("customers")
    .delete()
    .eq("id", id);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
