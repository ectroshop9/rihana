import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

type IncomingProduct = {
  sku: string;
  name: string;
  price?: string | null;
  image_url?: string | null;
  stock_status?: string | null;
  category_id?: number | null;
  category_name?: string | null;
};

export async function POST(req: NextRequest) {
  try {
    const syncSecret = process.env.SYNC_SECRET;
    const providedSecret = req.headers.get("x-sync-secret");

    if (!syncSecret || providedSecret !== syncSecret) {
      return NextResponse.json({ error: "غير مصرح بالمزامنة" }, { status: 401 });
    }

    const body = await req.json();
    const products: IncomingProduct[] = Array.isArray(body?.products) ? body.products : [];

    if (products.length === 0) {
      return NextResponse.json(
        { error: "مصفوفة المنتجات فارغة أو غير صالحة" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    const rowsToUpsert = products
      .filter((p) => p && typeof p.sku === "string" && p.sku.trim().length > 0)
      .map((p) => ({
        sku: p.sku.trim(),
        name: (p.name || "غير معروف").trim(),
        price: p.price ?? "",
        image_url: p.image_url ?? null,
        stock_status: p.stock_status ?? "available",
        category_id: typeof p.category_id === "number" ? p.category_id : null,
        fetched_at: now,
      }));

    if (rowsToUpsert.length === 0) {
      return NextResponse.json(
        { error: "لا توجد منتجات صالحة تحتوي على SKU" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("ultimate_products_cache")
      .upsert(rowsToUpsert, { onConflict: "sku" })
      .select("id, sku");

    if (error) {
      console.error("Supabase upsert error in /api/products/sync:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      syncedCount: data?.length ?? rowsToUpsert.length,
      syncedAt: now,
    });
  } catch (err: unknown) {
    console.error("Sync route error:", err);
    const message = err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء المزامنة";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}