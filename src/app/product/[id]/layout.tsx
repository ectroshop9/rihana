import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const url = `https://www.rihana-beauty.store/product/${id}`;
  try {
    const { data } = await supabase.from("products").select("name, ar_name, price, image_url, description").eq("id", id).single();
    if (data) {
      const title = `${data.ar_name || data.name} | ريحانة للصحة والجمال`;
      const description = (data.description && !data.description.startsWith("منتج SKU")) ? data.description.slice(0, 160) : `${data.ar_name || data.name} - منتج أصلي من ريحانة، الدفع عند الاستلام والتوصيل لـ57 ولاية.`;
      return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, siteName: "ريحانة للصحة والجمال", locale: "ar_DZ", type: "website", images: data.image_url ? [{ url: data.image_url }] : undefined } };
    }
  } catch {}
  return { alternates: { canonical: url } };
}

export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  let related: { id: string; label: string }[] = [];
  try {
    const { data: current } = await supabase.from("products").select("*").eq("id", id).single();
    const { data } = await supabase.from("products").select("*").eq("is_active", true).neq("id", id).limit(60);
    const cat = current?.category_id || current?.category || current?.product_type;
    const rows = (data || []) as any[];
    const same = cat ? rows.filter((p) => (p.category_id || p.category || p.product_type) === cat) : [];
    related = (same.length >= 4 ? same : rows).slice(0, 8).map((p) => ({ id: p.id, label: p.ar_name || p.name }));
  } catch {}
  return (<>{children}{related.length > 0 && (<nav aria-label="منتجات أخرى من ريحانة" style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px 40px", direction: "rtl" }}><h2 style={{ fontSize: 20, marginBottom: 12 }}>منتجات أخرى تقدر تعجبك</h2><ul style={{ display: "flex", flexWrap: "wrap", gap: 10, listStyle: "none", padding: 0 }}>{related.map((p) => (<li key={p.id}><Link href={`/product/${p.id}`} style={{ display: "inline-block", padding: "8px 14px", border: "1px solid #d4af37", borderRadius: 999 }}>{p.label}</Link></li>))}</ul><p><Link href="/faq">أسئلة شائعة على العناية بالبشرة</Link> · <Link href="/quiz">اختبار الروتين</Link></p></nav>)}</>);
}
