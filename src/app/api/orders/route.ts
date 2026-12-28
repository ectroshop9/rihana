import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

const DEFAULT_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbzN3tuVaAEujqmpgg9ZRTa7707TAi_und39JGRG0nhiP7NlS9iBvSDE9kMKjv3tr5RV8w/exec";

interface OrderRecord {
  id?: string | number;
  order_number?: string;
  customer_name?: string;
  phone?: string;
  wilaya_name?: string;
  commune?: string;
  address?: string;
  total?: number | null;
  company_name?: string;
  delivery_type?: string;
  shipping_fee?: number | null;
}

interface IncomingOrderItem {
  product_id: string | number;
  product_name: string;
  price_at_time: number;
  qty: number;
  sku?: string;
  product_sku?: string;
}

function normalizePhone(rawPhone: string): string {
  const cleaned = String(rawPhone || "")
    .trim()
    .replace(/^'+/, "")
    .replace(/\s+/g, "");
  if (!cleaned) return "";
  if (/^[567]\d{8}$/.test(cleaned)) {
    return "0" + cleaned;
  }
  return cleaned;
}

async function attachProductSkus(
  items: IncomingOrderItem[]
): Promise<IncomingOrderItem[]> {
  if (!Array.isArray(items) || items.length === 0 || !supabaseAdmin) {
    return items;
  }

  const productIds = items
    .map((it) => it.product_id)
    .filter((id) => id !== undefined && id !== null && String(id).trim() !== "");

  const skuMap = new Map<string, string>();

  if (productIds.length > 0) {
    try {
      const { data, error } = await supabaseAdmin
        .from("products")
        .select("id, sku")
        .in("id", productIds);

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (row && row.id !== undefined && row.sku) {
            skuMap.set(String(row.id), String(row.sku).trim());
          }
        }
      }
    } catch {
      // تجاهل الخطأ والاعتماد على البديل
    }
  }

  return items.map((item) => {
    const existingSku = String(item.sku || item.product_sku || "").trim();
    const dbSku = skuMap.get(String(item.product_id)) || "";
    const shortIdFallback = item.product_id
      ? String(item.product_id).slice(0, 8)
      : "";
    return {
      ...item,
      sku: existingSku || dbSku || shortIdFallback,
    };
  });
}

function summarizeOrderItems(
  items: IncomingOrderItem[],
  fallbackLabel: string
): { summary: string; skuSummary: string; totalQty: number } {
  if (!Array.isArray(items) || items.length === 0) {
    return { summary: fallbackLabel, skuSummary: fallbackLabel, totalQty: 1 };
  }

  const totalQty = items.reduce((acc, item) => {
    const q = Number(item.qty);
    return acc + (Number.isFinite(q) && q > 0 ? q : 1);
  }, 0);

  const summary = items
    .map((item) => {
      const skuVal = item.sku || item.product_sku;
      const skuPart = skuVal ? ` [${skuVal}]` : "";
      return `${item.product_name}${skuPart} (x${item.qty})`;
    })
    .join(" | ");

  const skuSummary = items
    .map((item) => item.sku || item.product_sku || String(item.product_id || ""))
    .filter(Boolean)
    .join(" | ");

  return { summary, skuSummary, totalQty };
}

function extractCommune(
  body: Record<string, unknown>,
  order: OrderRecord
): string {
  const candidates = [
    body.commune,
    body.commune_name,
    body.baladiya,
    body.municipality,
    body.city,
    order.commune,
  ];
  for (const val of candidates) {
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }

  const rawAddress =
    typeof body.address === "string"
      ? body.address
      : typeof order.address === "string"
        ? order.address
        : "";

  if (rawAddress.includes(" - ")) {
    const beforeDash = rawAddress.split(" - ")[0].trim();
    if (beforeDash) {
      return beforeDash;
    }
  }

  return "";
}

async function sendOrderToGoogleSheet(
  order: OrderRecord,
  items: IncomingOrderItem[],
  body: Record<string, unknown>
) {
  const scriptUrl =
    process.env.GOOGLE_SHEETS_WEBHOOK_URL || DEFAULT_SCRIPT_URL;
  const token =
    process.env.GOOGLE_SHEETS_ADMIN_TOKEN || process.env.ADMIN_TOKEN || "";

  const enrichedItems = await attachProductSkus(items);
  const { summary, skuSummary, totalQty } = summarizeOrderItems(
    enrichedItems,
    order.order_number || ""
  );

  const communeValue = extractCommune(body, order);

  const payload = {
    token,
    order_id: order.id ? String(order.id) : "",
    order_number: order.order_number || "",
    customer_name: order.customer_name || "",
    phone: normalizePhone(order.phone || ""),
    wilaya: order.wilaya_name || "",
    commune: communeValue,
    البلدية: communeValue,
    address: order.address || "",
    product_name: summary,
    product_sku: skuSummary,
    quantity: totalQty,
    total: order.total ?? 0,
    order_status: "قيد الانتظار",
    delivery_company: order.company_name || (typeof body.company_name === "string" ? body.company_name : ""),
    company_name: order.company_name || (typeof body.company_name === "string" ? body.company_name : ""),
    "شركة التوصيل": order.company_name || (typeof body.company_name === "string" ? body.company_name : ""),
    delivery_type: order.delivery_type || (typeof body.delivery_type === "string" ? body.delivery_type : ""),
    shipping_fee: order.shipping_fee ?? (typeof body.shipping_fee === "number" ? body.shipping_fee : 0),
  };

  try {
    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });

    const rawText = await response.text();
    try {
      const result = JSON.parse(rawText);
      console.log("Google Sheets response:", result);
    } catch {
      console.log("Google Sheets raw response:", rawText);
    }
  } catch (error) {
    console.error("Failed to send to Google Sheets:", error);
  }
}


function extractFbTracking(
  req: NextRequest,
  body: Record<string, unknown>
): { fbp: string | null; fbc: string | null } {
  const cookieFbp = req.cookies.get("_fbp")?.value?.trim() || "";
  const cookieFbc = req.cookies.get("_fbc")?.value?.trim() || "";

  const bodyFbp = typeof body.fbp === "string" ? body.fbp.trim() : "";
  const bodyFbc = typeof body.fbc === "string" ? body.fbc.trim() : "";

  let refFbc = "";
  if (!cookieFbc && !bodyFbc) {
    const referer = req.headers.get("referer") || "";
    try {
      const fbclid = new URL(referer).searchParams.get("fbclid")?.trim() || "";
      if (fbclid) {
        refFbc = `fb.1.${Date.now()}.${fbclid}`;
      }
    } catch {
      // تجاهل إذا كان referer غير صالح
    }
  }

  return {
    fbp: cookieFbp || bodyFbp || null,
    fbc: cookieFbc || bodyFbc || refFbc || null,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      customer_id,
      customer_name,
      phone,
      shipping_method_id,
      wilaya_name,
      company_name,
      delivery_type,
      address,
      subtotal,
      shipping_fee,
      discount,
      total,
      items,
    } = body;

    if (
      !customer_name ||
      !phone ||
      !address ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { error: "بيانات الطلب غير مكتملة" },
        { status: 400 }
      );
    }

    if (!supabaseAdmin)
      return NextResponse.json(
        { error: "خطأ في إعداد الخادم" },
        { status: 500 }
      );

    const normalizedPhone = normalizePhone(phone);
    const orderNumber = "RH-" + Math.floor(100000 + Math.random() * 900000);

    const { data: orderData, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_id: customer_id || null,
        customer_name,
        phone: normalizedPhone,
        shipping_method_id,
        wilaya_name,
        company_name,
        delivery_type,
        address,
        subtotal,
        shipping_fee,
        discount: discount || 0,
        total,
        status: "pending",
        ...extractFbTracking(req, body as Record<string, unknown>),
      })
      .select()
      .single();

    if (orderError || !orderData) {
      console.error("Order insert error:", orderError);
      return NextResponse.json(
        { error: "حدث خطأ أثناء حفظ الطلب" },
        { status: 500 }
      );
    }

    const orderItems = (items as IncomingOrderItem[]).map((item) => ({
      order_id: orderData.id,
      product_id: item.product_id,
      product_name: item.product_name,
      price_at_time: item.price_at_time,
      qty: item.qty,
    }));

    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(orderItems);
    if (itemsError) {
      console.error("Order items insert error:", itemsError);
      // لا نترك طلبًا بلا منتجات: نحذف الطلب ونطلب إعادة المحاولة
      await supabaseAdmin.from("orders").delete().eq("id", orderData.id);
      return NextResponse.json(
        { error: "تعذر تسجيل منتجات الطلب، يرجى إعادة المحاولة" },
        { status: 500 }
      );
    }

    // إرسال الطلب إلى Google Sheets
    await sendOrderToGoogleSheet(
      orderData as OrderRecord,
      items as IncomingOrderItem[],
      body as Record<string, unknown>
    );

    return NextResponse.json({ success: true, order: orderData });
  } catch (error) {
    console.error("Order API error:", error);
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}