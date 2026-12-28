import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import deliveryData from "@/data/delivery-company.json";

export const dynamic = "force-dynamic";

// Company-matched delivery data (UltimateDZ order form, 2026-12-28):
// 57 wilayas (56 Djanet not served), home fee per wilaya, office
// (StopDesk) fee where the company offers it. Fees here override the
// database so the store always matches the company; existing
// shipping_methods ids are preserved for order records.
type WilayaData = {
  code: number;
  home_fee: number;
  office_fee: number | null;
  carriers: string[];
};

export async function GET() {
  const wilayas = (deliveryData as { wilayas: WilayaData[] }).wilayas;

  let dbMethods: Array<{
    id: number;
    wilaya_id: number;
    delivery_type: string;
  }> = [];
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from("shipping_methods")
      .select("id, wilaya_id, delivery_type")
      .eq("is_active", true);
    dbMethods = data || [];
  }
  const idFor = (wilayaId: number, type: string) =>
    dbMethods.find(
      (m) => Number(m.wilaya_id) === wilayaId && m.delivery_type === type
    )?.id ?? null;

  const methods = wilayas.flatMap((w) => {
    const rows = [
      {
        id: idFor(w.code, "home"),
        wilaya_id: w.code,
        company: w.carriers[0],
        carriers: w.carriers,
        delivery_type: "home",
        fee: w.home_fee,
        estimated_days: null,
        is_active: true,
      },
    ];
    if (w.office_fee !== null) {
      rows.push({
        id: idFor(w.code, "office"),
        wilaya_id: w.code,
        company: w.carriers[0],
        carriers: w.carriers,
        delivery_type: "office",
        fee: w.office_fee,
        estimated_days: null,
        is_active: true,
      });
    }
    return rows;
  });

  return NextResponse.json({ methods });
}
