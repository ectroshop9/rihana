import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.rihana-beauty.store";
  const { data: products } = await supabase.from("products").select("id, created_at").eq("is_active", true);
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/quiz`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/serumvitac`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/faq`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
  ];
  const productPages: MetadataRoute.Sitemap = (products || []).map((product) => ({ url: `${baseUrl}/product/${product.id}`, lastModified: new Date(product.created_at), changeFrequency: "weekly" as const, priority: 0.8 }));
  return [...staticPages, ...productPages];
}
