import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FB_ACCESS_TOKEN = Deno.env.get("FB_ACCESS_TOKEN")!;
const FB_API_VERSION = Deno.env.get("FB_API_VERSION") || "v21.0";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function sha256(value?: string | null): Promise<string | undefined> {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return undefined;
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeDzPhone(phone?: string | null): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return undefined;
  return digits.startsWith("0") ? `213${digits.slice(1)}` : digits;
}

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const record = body.record;
    const oldRecord = body.old_record;

    if (!record || !record.id) {
      return new Response("No record", { status: 400 });
    }
    if (record.status !== "confirmed") {
      return new Response("Ignored: status is not confirmed", { status: 200 });
    }
    if (record.fb_event_sent === true) {
      return new Response("Ignored: already sent", { status: 200 });
    }
    if (oldRecord && oldRecord.status === "confirmed") {
      return new Response("Ignored: already confirmed previously", { status: 200 });
    }

    // قراءة إعدادات البيكسل مباشرة من جدول settings (صفحة الإدارة)
    const { data: settingsRows, error: settingsError } = await supabase
      .from("settings")
      .select("key, value")
      .in("key", ["meta_pixel_enabled", "meta_pixel_id"]);

    if (settingsError) {
      console.error("Settings fetch error:", settingsError);
      return new Response(JSON.stringify({ error: settingsError.message }), { status: 500 });
    }

    const settings = Object.fromEntries(
      (settingsRows || []).map((row) => [row.key, String(row.value || "").trim()])
    );

    if (settings.meta_pixel_enabled !== "true") {
      return new Response("Ignored: meta_pixel_enabled is not true", { status: 200 });
    }

    const pixelId = settings.meta_pixel_id;
    if (!pixelId) {
      return new Response("Ignored: meta_pixel_id is empty", { status: 200 });
    }

    if (!FB_ACCESS_TOKEN) {
      console.error("Missing FB_ACCESS_TOKEN secret");
      return new Response("Missing FB_ACCESS_TOKEN secret", { status: 500 });
    }

    const userData: Record<string, unknown> = {
      country: [await sha256("dz")],
    };

    const phoneHash = await sha256(normalizeDzPhone(record.phone));
    const nameHash = await sha256(record.customer_name);
    const cityHash = await sha256(record.wilaya_name);

    if (phoneHash) userData.ph = [phoneHash];
    if (nameHash) userData.fn = [nameHash];
    if (cityHash) userData.ct = [cityHash];
    if (record.fbp) userData.fbp = record.fbp;
    if (record.fbc) userData.fbc = record.fbc;

    const fbPayload = {
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          event_id: `order_${record.id}`,
          action_source: "website",
          user_data: userData,
          custom_data: {
            currency: "DZD",
            value: Number(record.total || 0),
            order_id: String(record.order_number || record.id),
          },
        },
      ],
    };

    const fbRes = await fetch(
      `https://graph.facebook.com/${FB_API_VERSION}/${pixelId}/events?access_token=${FB_ACCESS_TOKEN}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fbPayload),
      }
    );

    const fbResult = await fbRes.json();
    if (!fbRes.ok) {
      console.error("FB CAPI Error:", fbResult);
      return new Response(JSON.stringify({ error: fbResult }), { status: 500 });
    }

    await supabase
      .from("orders")
      .update({
        fb_event_sent: true,
        fb_sent_at: new Date().toISOString(),
      })
      .eq("id", record.id);

    return new Response(JSON.stringify({ success: true, fbResult }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err) {
    console.error("Function error:", err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
