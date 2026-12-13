import { supabaseAdmin } from "@/lib/supabase-admin";

const GRAPH_VERSION = "v21.0";

export interface FacebookConfigData {
  fb_page_id: string;
  fb_page_name: string;
  fb_access_token: string;
  fb_auto_publish: boolean;
  fb_store_url: string;
  fb_caption_header: string;
  fb_connection_status: string;
  fb_last_tested_at: string;
}

export async function getFacebookConfig(): Promise<FacebookConfigData> {
  const { data } = await supabaseAdmin
    .from("settings")
    .select("key, value")
    .like("key", "fb_%");

  const map = (data || []).reduce((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {} as Record<string, string>);

  return {
    fb_page_id: map.fb_page_id || "",
    fb_page_name: map.fb_page_name || "",
    fb_access_token: map.fb_access_token || "",
    fb_auto_publish: map.fb_auto_publish === "true",
    fb_store_url: map.fb_store_url || process.env.NEXT_PUBLIC_SITE_URL || "",
    fb_caption_header: map.fb_caption_header || "✨ جديد متجر ريحانة ✨",
    fb_connection_status: map.fb_connection_status || "unknown",
    fb_last_tested_at: map.fb_last_tested_at || "",
  };
}

export async function verifyFacebookPage(pageId: string, accessToken: string) {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(pageId)}?fields=id,name&access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json();

  if (!res.ok || json.error) {
    throw new Error(json.error?.message || "تعذر الاتصال بصفحة فيسبوك");
  }

  return json as { id: string; name: string };
}

export interface ProductForFacebook {
  id: string;
  name: string;
  ar_name: string;
  price: number;
  badge?: string | null;
  size?: string | null;
  image_url?: string | null;
  description?: string | null;
  is_active?: boolean | null;
  stock?: number | null;
}

export interface PublishOptions {
  customCaption?: string;
  scheduledPublishTime?: number; // Unix timestamp in seconds
}

export function buildDefaultProductCaption(
  product: ProductForFacebook,
  config: FacebookConfigData
): string {
  const baseUrl = config.fb_store_url.replace(/\/+$/, "");
  const productUrl = baseUrl ? `${baseUrl}/product/${product.id}` : "";

  const lines: string[] = [
    config.fb_caption_header,
    "",
    `🛍️ ${product.ar_name || product.name}`,
  ];

  if (product.size) lines.push(`📏 الحجم / السعة: ${product.size}`);
  lines.push(`💰 السعر: ${product.price} دج`);
  if (product.badge) lines.push(`🏷️ ${product.badge}`);
  if (product.description) {
    lines.push("", product.description.trim());
  }
  if (productUrl) {
    lines.push("", "🛒 اطلبيه الآن مباشرة من المتجر:", productUrl);
  }

  return lines.join("\n").trim();
}

export async function publishProductToFacebook(
  product: ProductForFacebook,
  triggerType: "auto" | "manual" | "retry" = "auto",
  options: PublishOptions = {}
) {
  const config = await getFacebookConfig();

  // منع التكرار في النشر التلقائي إذا سبق نشر المنتج بنجاح
  if (triggerType === "auto") {
    const { data: existingSuccess } = await supabaseAdmin
      .from("facebook_publish_logs")
      .select("id, fb_post_url")
      .eq("product_id", product.id)
      .eq("status", "success")
      .limit(1)
      .maybeSingle();

    if (existingSuccess) {
      return null;
    }
  }

  // إذا كان النشر تلقائياً والميزة غير مفعلة أو المنتج غير نشط، نتوقف بصمت
  if (triggerType === "auto" && (!config.fb_auto_publish || product.is_active === false)) {
    return null;
  }

  if (!config.fb_page_id || !config.fb_access_token) {
    if (triggerType === "auto") return null;
    throw new Error("يرجى إعداد معرف الصفحة (Page ID) ورمز الوصول (Access Token) أولاً");
  }

  const baseUrl = config.fb_store_url.replace(/\/+$/, "");
  const productUrl = baseUrl ? `${baseUrl}/product/${product.id}` : "";
  const caption =
    options.customCaption && options.customCaption.trim().length > 0
      ? options.customCaption.trim()
      : buildDefaultProductCaption(product, config);

  const isScheduled =
    typeof options.scheduledPublishTime === "number" &&
    Number.isFinite(options.scheduledPublishTime) &&
    options.scheduledPublishTime > 0;

  try {
    const hasImage = Boolean(product.image_url && product.image_url.startsWith("http"));
    const endpoint = hasImage
      ? `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(config.fb_page_id)}/photos`
      : `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(config.fb_page_id)}/feed`;

    const scheduleFields: Record<string, string | boolean | number> = isScheduled
      ? {
          published: false,
          scheduled_publish_time: Math.floor(options.scheduledPublishTime!),
        }
      : {};

    const payload: Record<string, string | boolean | number> = hasImage
      ? {
          url: product.image_url!,
          caption,
          ...scheduleFields,
          access_token: config.fb_access_token,
        }
      : {
          message: caption,
          ...(productUrl && !isScheduled ? { link: productUrl } : {}),
          ...scheduleFields,
          access_token: config.fb_access_token,
        };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (!res.ok || json.error) {
      throw new Error(json.error?.message || "فشل النشر من طرف فيسبوك");
    }

    const fbPostId: string = json.post_id || json.id || "";
    const fbPostUrl = fbPostId ? `https://www.facebook.com/${fbPostId}` : null;

    const scheduledLabel = isScheduled
      ? `مجدول (${new Date(options.scheduledPublishTime! * 1000).toLocaleString("ar-DZ")})`
      : null;

    const { data: log } = await supabaseAdmin
      .from("facebook_publish_logs")
      .insert({
        product_id: product.id,
        product_name_snapshot: product.ar_name || product.name,
        trigger_type: triggerType,
        status: "success",
        fb_post_id: fbPostId,
        fb_post_url: fbPostUrl,
        error_message: scheduledLabel,
      })
      .select()
      .single();

    return log;
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "خطأ غير معروف";

    const { data: log } = await supabaseAdmin
      .from("facebook_publish_logs")
      .insert({
        product_id: product.id,
        product_name_snapshot: product.ar_name || product.name,
        trigger_type: triggerType,
        status: "failed",
        error_message: errorMessage,
      })
      .select()
      .single();

    return log;
  }
}

export async function deleteFacebookPost(fbPostId: string) {
  const config = await getFacebookConfig();
  if (!config.fb_access_token) {
    throw new Error("رمز الوصول (Access Token) غير متوفر لحذف المنشور");
  }

  const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(fbPostId)}?access_token=${encodeURIComponent(config.fb_access_token)}`;
  const res = await fetch(endpoint, { method: "DELETE" });
  const json = await res.json();

  if (!res.ok || json.error) {
    const code = json.error?.code;
    if (code !== 100 && code !== 210 && code !== 803) {
      throw new Error(json.error?.message || "تعذر حذف المنشور من فيسبوك");
    }
  }

  return true;
}

export interface PostEngagementStats {
  likes: number;
  comments: number;
  shares: number;
}

export async function getFacebookPostInsights(fbPostId: string): Promise<PostEngagementStats> {
  const config = await getFacebookConfig();
  if (!config.fb_access_token) {
    throw new Error("رمز الوصول غير متوفر");
  }

  const fields = encodeURIComponent(
    "likes.summary(true),comments.summary(true),shares"
  );
  const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(fbPostId)}?fields=${fields}&access_token=${encodeURIComponent(config.fb_access_token)}`;
  const res = await fetch(endpoint, { cache: "no-store" });
  const json = await res.json();

  if (!res.ok || json.error) {
    throw new Error(json.error?.message || "تعذر جلب إحصائيات المنشور");
  }

  return {
    likes: Number(json.likes?.summary?.total_count ?? 0),
    comments: Number(json.comments?.summary?.total_count ?? 0),
    shares: Number(json.shares?.count ?? 0),
  };
}
