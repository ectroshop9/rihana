import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type ProductRow = {
  id: string;
  sku?: string | null;
  name?: string | null;
  ar_name?: string | null;
  price?: number | string | null;
  image_url?: string | null;
  description?: string | null;
  stock?: number | string | null;
  stock_quantity?: number | string | null;
  quantity?: number | string | null;
  categories?: { label?: string | null } | null;
};

function csvCell(value: unknown): string {
  const text = String(value ?? "").replace(/\r?\n/g, " ").trim();
  return `"${text.replace(/"/g, '""')}"`;
}

function absoluteUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `https://www.rihana-beauty.store/${value.replace(/^\//, "")}`;
}

export async function GET() {
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(label)")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    return new Response("Catalog feed unavailable", { status: 503 });
  }

  const rows = (data || []) as ProductRow[];
  const header = [
    "id",
    "title",
    "description",
    "availability",
    "condition",
    "price",
    "link",
    "image_link",
    "brand",
    "product_type",
  ];

  const lines = [header.join(",")];

  for (const product of rows) {
    const title = product.name || product.ar_name;
    const price = Number(product.price);
    if (!product.id || !title || !Number.isFinite(price) || price <= 0 || !product.image_url) {
      continue;
    }

    const stockValue = product.stock_quantity ?? product.stock ?? product.quantity;
    const stock = stockValue === null || stockValue === undefined ? null : Number(stockValue);
    const availability = stock !== null && Number.isFinite(stock) && stock <= 0
      ? "out of stock"
      : "in stock";

    lines.push([
      csvCell(product.sku || product.id),
      csvCell(title),
      csvCell(product.description || product.ar_name || title),
      csvCell(availability),
      csvCell("new"),
      csvCell(`${price.toFixed(2)} DZD`),
      csvCell(`https://www.rihana-beauty.store/product/${product.id}`),
      csvCell(absoluteUrl(product.image_url)),
      csvCell("Rihana"),
      csvCell(product.categories?.label || "Health & Beauty"),
    ].join(","));
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
