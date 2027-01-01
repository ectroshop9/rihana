import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";

function toAsciiDigits(raw: unknown): string {
  return String(raw ?? "").replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );
}

function normalizePhone(raw: unknown): string {
  let s = toAsciiDigits(raw)
    .trim()
    .replace(/^'+/g, "")
    .replace(/[\s\-().]/g, "");
  if (s.startsWith("+213")) s = "0" + s.slice(4);
  else if (s.startsWith("00213")) s = "0" + s.slice(5);
  else if (s.startsWith("213") && s.length === 12) s = "0" + s.slice(3);
  s = s.replace(/[^\d]/g, "");
  if (/^[567]\d{8}$/.test(s)) s = "0" + s;
  return s;
}

function cleanText(raw: unknown, maxLen: number): string {
  return String(raw ?? "")
    .trim()
    .slice(0, maxLen);
}

function sha256(value: string): string {
  return createHash("sha256")
    .update(value.trim().toLowerCase(), "utf8")
    .digest("hex");
}

function toMetaPhone(normalizedPhone: string): string {
  const digits = normalizedPhone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return "213" + digits.slice(1);
  }
  return digits;
}

function getClientIp(req: NextRequest): string | undefined {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp || undefined;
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
    const bodyFbclid =
      typeof body.fbclid === "string" ? body.fbclid.trim() : "";
    if (bodyFbclid) {
      refFbc = `fb.1.${Date.now()}.${bodyFbclid}`;
    } else {
      const referer = req.headers.get("referer") || "";
      try {
        const fbclid =
          new URL(referer).searchParams.get("fbclid")?.trim() || "";
        if (fbclid) {
          refFbc = `fb.1.${Date.now()}.${fbclid}`;
        }
      } catch {
        // Ignore invalid referer URL
      }
    }
  }

  return {
    fbp: cookieFbp || bodyFbp || null,
    fbc: cookieFbc || bodyFbc || refFbc || null,
  };
}

async function sendMetaCapiLead(params: {
  req: NextRequest;
  eventId: string;
  leadType: "PHARMACY" | "GENERAL";
  fullName: string;
  phone: string;
  wilaya: string;
  commune: string;
  fbp: string | null;
  fbc: string | null;
}): Promise<boolean> {
  const pixelId = (
    process.env.META_PIXEL_ID ||
    process.env.NEXT_PUBLIC_META_PIXEL_ID ||
    ""
  ).trim();
  const accessToken = (process.env.META_CAPI_ACCESS_TOKEN || "").trim();
  const apiVersion = (process.env.META_GRAPH_API_VERSION || "v21.0").trim();
  const testEventCode = (process.env.META_CAPI_TEST_EVENT_CODE || "").trim();

  if (!pixelId || !accessToken) {
    return false;
  }

  const nameParts = params.fullName.trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";

  const userData: Record<string, unknown> = {
    ph: [sha256(toMetaPhone(params.phone))],
    country: [sha256("dz")],
  };

  if (firstName) userData.fn = [sha256(firstName)];
  if (lastName) userData.ln = [sha256(lastName)];
  if (params.commune) userData.ct = [sha256(params.commune)];
  if (params.wilaya) userData.st = [sha256(params.wilaya)];
  if (params.fbp) userData.fbp = params.fbp;
  if (params.fbc) userData.fbc = params.fbc;

  const clientIp = getClientIp(params.req);
  const userAgent = params.req.headers.get("user-agent")?.trim() || "";
  if (clientIp) userData.client_ip_address = clientIp;
  if (userAgent) userData.client_user_agent = userAgent;

  const referer = params.req.headers.get("referer")?.trim() || "";
  const eventPayload: Record<string, unknown> = {
    event_name: "Lead",
    event_time: Math.floor(Date.now() / 1000),
    event_id: params.eventId,
    action_source: "website",
    user_data: userData,
    custom_data: {
      content_name:
        params.leadType === "PHARMACY"
          ? "Parapharmacie Lead"
          : "Distributor Lead",
      lead_type: params.leadType,
    },
  };

  if (referer) {
    try {
      new URL(referer);
      eventPayload.event_source_url = referer;
    } catch {
      // Ignore invalid referer URL
    }
  }

  const requestBody: Record<string, unknown> = {
    data: [eventPayload],
  };

  if (testEventCode) {
    requestBody.test_event_code = testEventCode;
  }

  const url = `https://graph.facebook.com/${apiVersion}/${pixelId}/events?access_token=${encodeURIComponent(
    accessToken
  )}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error(
        "[/api/leads] Meta CAPI error:",
        res.status,
        JSON.stringify(data),
        "lead_id:",
        params.eventId
      );
      return false;
    }
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      "[/api/leads] Meta CAPI request failed:",
      msg,
      "lead_id:",
      params.eventId
    );
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    // Honeypot anti-spam check (bots fill hidden field)
    if (String(body.website || "").trim() !== "") {
      return NextResponse.json({ success: true, id: "ok" });
    }

    const leadType =
      String(body.lead_type || "").trim().toUpperCase() === "PHARMACY"
        ? "PHARMACY"
        : "GENERAL";

    const fullName = cleanText(body.full_name, 120);
    const phone = normalizePhone(body.phone);
    const wilaya = cleanText(body.wilaya, 80);
    const commune = cleanText(body.commune, 100);
    const addressExtra = cleanText(body.address, 250);
    const shopName =
      leadType === "PHARMACY" ? cleanText(body.shop_name, 150) : "";

    if (fullName.length < 3) {
      return NextResponse.json(
        {
          success: false,
          error: "الرجاء إدخال الاسم الكامل (3 أحرف على الأقل)",
        },
        { status: 400 }
      );
    }

    if (!/^0[567]\d{8}$/.test(phone)) {
      return NextResponse.json(
        {
          success: false,
          error: "الرجاء إدخال رقم هاتف جزائري صحيح (10 أرقام)",
        },
        { status: 400 }
      );
    }

    if (!wilaya || !commune) {
      return NextResponse.json(
        { success: false, error: "الرجاء اختيار الولاية والبلدية" },
        { status: 400 }
      );
    }

    if (leadType === "PHARMACY" && shopName.length < 2) {
      return NextResponse.json(
        { success: false, error: "الرجاء إدخال اسم الصيدلية أو المحل" },
        { status: 400 }
      );
    }

    const wilayaAddress = [wilaya, commune, addressExtra]
      .filter(Boolean)
      .join(" - ");

    const { fbp, fbc } = extractFbTracking(req, body);
    const utmSource = cleanText(body.utm_source, 100);
    const utmMedium = cleanText(body.utm_medium, 100);
    const utmCampaign = cleanText(body.utm_campaign, 150);
    const utmContent = cleanText(body.utm_content, 150);
    const utmTerm = cleanText(body.utm_term, 150);
    const fbclid = cleanText(body.fbclid, 200);

    // 1) Save to Supabase (public.leads)
    const supabaseUrl =
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { success: false, error: "إعدادات Supabase غير مكتملة في الخادم" },
        { status: 500 }
      );
    }

    const sbRes = await fetch(`${supabaseUrl}/rest/v1/leads`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        lead_type: leadType,
        full_name: fullName,
        phone,
        wilaya_address: wilayaAddress,
        shop_name: shopName || null,
        status: "NEW",
      }),
    });

    if (!sbRes.ok) {
      const errText = await sbRes.text().catch(() => "");
      if (
        sbRes.status === 409 ||
        errText.includes("23505") ||
        errText.includes("leads_phone_key")
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "هذا الرقم مسجّل لدينا مسبقاً، سيتواصل معك فريقنا قريباً",
          },
          { status: 409 }
        );
      }
      console.error("[/api/leads] Supabase error:", sbRes.status, errText);
      return NextResponse.json(
        { success: false, error: "تعذّر حفظ التسجيل، حاول مرة أخرى" },
        { status: 502 }
      );
    }

    const inserted = await sbRes.json().catch(() => []);
    const saved = Array.isArray(inserted) ? inserted[0] : inserted;

    if (!saved || !saved.id) {
      return NextResponse.json(
        { success: false, error: "لم يُعد Supabase معرّف التسجيل" },
        { status: 502 }
      );
    }

    // 2) Forward the exact same id & created_at to Ultimate Leads Google Sheet
    const webhookUrl = process.env.LEADS_SHEETS_WEBHOOK_URL || "";
    const webhookToken = process.env.LEADS_SHEETS_TOKEN || "";
    let sheetSynced = false;

    if (webhookUrl && webhookToken) {
      try {
        const gsRes = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          redirect: "follow",
          body: JSON.stringify({
            token: webhookToken,
            action: "append_lead",
            lead_type: leadType,
            id: saved.id,
            created_at: saved.created_at,
            full_name: fullName,
            phone,
            wilaya,
            commune,
            wilaya_address: wilayaAddress,
            shop_name: shopName,
            activity: shopName,
            bot_note: "",
            fbp: fbp || "",
            fbc: fbc || "",
            fbclid,
            utm_source: utmSource,
            utm_medium: utmMedium,
            utm_campaign: utmCampaign,
            utm_content: utmContent,
            utm_term: utmTerm,
          }),
          signal: AbortSignal.timeout(15000),
        });
        const gsData = await gsRes.json().catch(() => ({}));
        sheetSynced =
          gsRes.ok && (gsData.status === "ok" || gsData.status === "success");
        if (!sheetSynced) {
          console.error(
            "[/api/leads] Google Sheets sync failed:",
            gsData.message || `HTTP ${gsRes.status}`,
            "lead_id:",
            saved.id
          );
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("[/api/leads] Google Sheets error:", msg, "lead_id:", saved.id);
      }
    } else {
      console.error("[/api/leads] Missing LEADS_SHEETS_WEBHOOK_URL / LEADS_SHEETS_TOKEN");
    }

    // 3) Send server-side Lead event to Meta Conversions API (CAPI)
    // Uses the exact same event_id (saved.id) as public/thank-you.html for deduplication
    const capiSynced = await sendMetaCapiLead({
      req,
      eventId: String(saved.id),
      leadType,
      fullName,
      phone,
      wilaya,
      commune,
      fbp,
      fbc,
    });

    // Do not expose internal webhook or CAPI errors to client
    return NextResponse.json({
      success: true,
      id: saved.id,
      lead_type: leadType,
      sheetSynced,
      capiSynced,
    });
  } catch (err: unknown) {
    console.error("[/api/leads] unexpected error:", err);
    return NextResponse.json(
      { success: false, error: "حدث خطأ غير متوقع، حاول مرة أخرى" },
      { status: 500 }
    );
  }
}
