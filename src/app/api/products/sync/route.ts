import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type SyncRow = {
  sku: string;
  name: string;
  price: string | null;
  image_url: string | null;
  stock_status: "available" | "out_of_stock";
  category: string;
  category_id: number | null;
  fetched_at: string;
};

type CategoryRef = {
  id: number;
  name: string;
  label: string | null;
};

const CATEGORY_ALIASES: Record<string, string[]> = {
  "complément alimentaire": ["complement alimentaire", "مكملات غذائية"],
  "pack complément alimentaire": [
    "pack complement alimentaire",
    "حزم مكملات غذائية",
    "باقات مكملات غذائية",
  ],
  "cosmétique bio et naturel": [
    "cosmetique bio et naturel",
    "مستحضرات تجميل طبيعية",
  ],
  "pack cosmétique": ["pack cosmetique", "حزم تجميل", "باقات تجميل"],
  "outils de travail": ["outils de travail", "أدوات عمل"],
  "make up": ["makeup", "مكياج"],
  parfums: ["parfum", "عطور"],
  home: ["maison", "المنزل", "العناية المنزلية"],
};

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function POST(req: NextRequest) {
  try {
    const syncSecret = process.env.SYNC_SECRET;
    const providedSecret = req.headers.get("x-sync-secret");

    if (syncSecret && providedSecret !== syncSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const products = Array.isArray(body?.products) ? body.products : [];

    if (products.length === 0) {
      return NextResponse.json(
        { error: "Products array is empty or invalid" },
        { status: 400 }
      );
    }

    const supabaseUrl =
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const fetchedAt = new Date().toISOString();

    const { data: categoriesData } = await supabase
      .from("categories")
      .select("id, name, label");

    const categories: CategoryRef[] = Array.isArray(categoriesData)
      ? categoriesData
      : [];

    const resolveCategoryId = (
      rawCategory: string,
      rawCategoryId: unknown
    ): number | null => {
      const numericId =
        typeof rawCategoryId === "number"
          ? rawCategoryId
          : typeof rawCategoryId === "string" && /^\d+$/.test(rawCategoryId.trim())
          ? Number(rawCategoryId.trim())
          : null;

      if (numericId !== null && categories.some((c) => c.id === numericId)) {
        return numericId;
      }

      const normalized = normalizeText(rawCategory);
      if (!normalized) return numericId;

      const directMatch = categories.find(
        (c) =>
          normalizeText(c.name) === normalized ||
          (c.label && normalizeText(c.label) === normalized)
      );
      if (directMatch) return directMatch.id;

      for (const [canonical, aliases] of Object.entries(CATEGORY_ALIASES)) {
        const candidates = [canonical, ...aliases].map(normalizeText);
        if (candidates.includes(normalized)) {
          const aliasMatch = categories.find((c) => {
            const catNames = [c.name, c.label]
              .filter((v): v is string => Boolean(v))
              .map(normalizeText);
            return catNames.some((n) => candidates.includes(n));
          });
          if (aliasMatch) return aliasMatch.id;
        }
      }

      return numericId;
    };

    const rows: SyncRow[] = products
      .map((item: Record<string, unknown>): SyncRow => {
        const rawCategory =
          typeof item.category === "string" && item.category.trim()
            ? item.category.trim()
            : typeof item.category_name === "string" && item.category_name.trim()
            ? item.category_name.trim()
            : item.category_id !== undefined && item.category_id !== null
            ? String(item.category_id).trim()
            : "عام";

        const resolvedCatId = resolveCategoryId(
          rawCategory || "عام",
          item.category_id
        );

        return {
          sku: String(item.sku ?? "").trim(),
          name: String(item.name ?? "غير معروف").trim(),
          price: item.price ? String(item.price).trim() : null,
          image_url: item.image_url ? String(item.image_url).trim() : null,
          stock_status:
            item.stock_status === "out_of_stock" ? "out_of_stock" : "available",
          category: rawCategory || "عام",
          category_id: resolvedCatId,
          fetched_at: fetchedAt,
        };
      })
      .filter((row: SyncRow) => row.sku.length > 0);

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No valid products with SKU found" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("ultimate_products_cache")
      .upsert(rows, { onConflict: "sku" });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      syncedCount: rows.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
