import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const url = `https://www.rihana-beauty.store/product/${id}`;
  try {
    const { data } = await supabase
      .from("products")
      .select("name, ar_name, price, image_url, description")
      .eq("id", id)
      .single();
    if (data) {
      const title = `${data.ar_name || data.name} | ريحانة للصحة والجمال`;
      const description = (data.description && !data.description.startsWith("منتج SKU"))
        ? data.description.slice(0, 160)
        : `${data.ar_name || data.name} - منتج أصلي من ريحانة، الدفع عند الاستلام والتوصيل لـ57 ولاية.`;
      return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: {
          title,
          description,
          url,
          siteName: "ريحانة للصحة والجمال",
          locale: "ar_DZ",
          type: "website",
          images: data.image_url ? [{ url: data.image_url }] : undefined,
        },
      };
    }
  } catch {}
  return { alternates: { canonical: url } };
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
