import { chromium } from "playwright";

const {
  ULTIMATEDZ_XSRF_TOKEN,
  ULTIMATEDZ_SESSION,
  SYNC_ENDPOINT_URL,
  SYNC_SECRET,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  MAX_PAGES = "5",
} = process.env;

if (!ULTIMATEDZ_XSRF_TOKEN || !ULTIMATEDZ_SESSION) {
  throw new Error("Missing ULTIMATEDZ_XSRF_TOKEN or ULTIMATEDZ_SESSION");
}
if (!SYNC_ENDPOINT_URL || !SYNC_SECRET) {
  throw new Error("Missing SYNC_ENDPOINT_URL or SYNC_SECRET");
}

async function getCategoriesFromSupabase() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return [];

  const res = await fetch(
    `${SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/categories?select=id,name,label&order=id.asc`,
    {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
    }
  );

  if (!res.ok) {
    console.warn("Could not fetch categories from Supabase, falling back to general /products scrape.");
    return [];
  }
  return res.json();
}

async function scrapeProductsFromPage(page, url, categoryId = null) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(4000);

  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 800) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);

  return page.evaluate((catId) => {
    const boxes = document.querySelectorAll(".products__box");
    const results = [];

    boxes.forEach((box) => {
      const img = box.querySelector("img.products__thumb");
      const name = box.querySelector(".products__title")?.textContent?.trim() || "غير معروف";
      const sku = box.querySelector(".products__ref")?.textContent?.trim() || "";
      const price =
        box.querySelector(".products__price")?.textContent?.trim().replace(/\s+/g, "") || "";

      let image_url = img?.getAttribute("src") || "";
      if (image_url && !image_url.startsWith("http")) {
        image_url = image_url.startsWith("/")
          ? `https://ultimatedz.com${image_url}`
          : `https://ultimatedz.com/${image_url}`;
      }

      const textContent = box.innerText || "";
      const stock_status =
        textContent.includes("Rupture") || textContent.includes("غير متوفر")
          ? "out_of_stock"
          : "available";

      if (sku) {
        results.push({
          sku,
          name,
          price,
          image_url: image_url || null,
          stock_status,
          category_id: catId,
        });
      }
    });

    return results;
  }, categoryId);
}

async function sendBatchToSyncEndpoint(products) {
  const res = await fetch(SYNC_ENDPOINT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-sync-secret": SYNC_SECRET,
    },
    body: JSON.stringify({ products }),
  });

  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    throw new Error(`Sync endpoint failed (${res.status}): ${json.error || text}`);
  }
  return json;
}

async function run() {
  const maxPages = Math.max(1, Number.parseInt(MAX_PAGES, 10) || 5);
  const categories = await getCategoriesFromSupabase();
  const collectedBySku = new Map();

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      viewport: { width: 1366, height: 768 },
      locale: "fr-FR",
      timezoneId: "Africa/Algiers",
    });

    await context.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => undefined });
    });

    await context.addCookies([
      {
        name: "XSRF-TOKEN",
        value: ULTIMATEDZ_XSRF_TOKEN,
        domain: "ultimatedz.com",
        path: "/",
      },
      {
        name: "ultimatedz_session",
        value: ULTIMATEDZ_SESSION,
        domain: "ultimatedz.com",
        path: "/",
      },
    ]);

    const page = await context.newPage();

    if (categories.length > 0) {
      for (const cat of categories) {
        for (let p = 1; p <= maxPages; p++) {
          const baseUrl = "https://ultimatedz.com/products";
          const url = p === 1 ? baseUrl : `${baseUrl}?page=${p}`;

          const items = await scrapeProductsFromPage(page, url, cat.id);

          if (p === 1 && cat.name) {
            const catLocator = page.locator(`text=${cat.name}`).first();
            if ((await catLocator.count()) > 0) {
              await catLocator.click().catch(() => {});
              await page.waitForTimeout(2500);
            }
          }

          if (items.length === 0) break;
          for (const item of items) {
            collectedBySku.set(item.sku, item);
          }
        }
      }
    } else {
      for (let p = 1; p <= maxPages; p++) {
        const url =
          p === 1
            ? "https://ultimatedz.com/products"
            : `https://ultimatedz.com/products?page=${p}`;
        const items = await scrapeProductsFromPage(page, url, null);
        if (items.length === 0) break;
        for (const item of items) {
          collectedBySku.set(item.sku, item);
        }
      }
    }
  } finally {
    await browser.close();
  }

  const allProducts = Array.from(collectedBySku.values());
  console.log(`Collected ${allProducts.length} unique products.`);

  if (allProducts.length === 0) {
    throw new Error("No products scraped. Check cookies or page selectors.");
  }

  const chunkSize = 200;
  let totalSynced = 0;

  for (let i = 0; i < allProducts.length; i += chunkSize) {
    const chunk = allProducts.slice(i, i + chunkSize);
    const result = await sendBatchToSyncEndpoint(chunk);
    totalSynced += result.syncedCount ?? chunk.length;
  }

  console.log(`Successfully synced ${totalSynced} products to ${SYNC_ENDPOINT_URL}`);
}

run().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
