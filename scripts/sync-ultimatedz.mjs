import { chromium } from "playwright";

const {
  ULTIMATEDZ_XSRF_TOKEN,
  ULTIMATEDZ_SESSION,
  SYNC_ENDPOINT_URL,
  SYNC_SECRET,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  MAX_PAGES = "100",
} = process.env;

if (!ULTIMATEDZ_XSRF_TOKEN || !ULTIMATEDZ_SESSION) {
  throw new Error("Missing ULTIMATEDZ_XSRF_TOKEN or ULTIMATEDZ_SESSION");
}
if (!SYNC_ENDPOINT_URL || !SYNC_SECRET) {
  throw new Error("Missing SYNC_ENDPOINT_URL or SYNC_SECRET");
}

function normalizeText(val) {
  return String(val || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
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

async function extractBoxesOnPage(page, category) {
  return page.evaluate((cat) => {
    const boxes = document.querySelectorAll(".products__box");
    const results = [];

    boxes.forEach((box) => {
      const img = box.querySelector("img.products__thumb");
      const name = box.querySelector(".products__title")?.textContent?.trim() || "غير معروف";
      const sku = box.querySelector(".products__ref")?.textContent?.trim() || "";
      const priceEl = box.querySelector(".products__price");
      const price = priceEl?.textContent?.trim().replace(/\s+/g, "") || "";

      let image_url = img?.getAttribute("src") || img?.getAttribute("data-src") || "";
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
          category: cat?.name || null,
          category_id: cat?.id ?? null,
        });
      }
    });

    return results;
  }, category);
}

async function applyCategorySelection(page, categoryName) {
  const targetNorm = normalizeText(categoryName);
  if (!targetNorm) return false;

  const clicked = await page.evaluate((target) => {
    const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
    const candidates = Array.from(document.querySelectorAll("label, a, button, span, li"));

    // أولاً: مطابقة دقيقة للنص
    let match = candidates.find((el) => {
      if (el.children.length > 3) return false;
      return norm(el.textContent) === target;
    });

    // ثانياً: احتواء النص إذا لم توجد مطابقة دقيقة
    if (!match) {
      match = candidates.find((el) => {
        if (el.children.length > 3) return false;
        const txt = norm(el.textContent);
        return txt.length > 0 && txt.length <= 80 && txt.includes(target);
      });
    }

    if (!match) return false;

    const forId = match.getAttribute("for");
    if (forId) {
      const input = document.getElementById(forId);
      if (input instanceof HTMLElement) {
        input.click();
        return true;
      }
    }

    const innerInput = match.querySelector('input[type="checkbox"], input[type="radio"], a, button');
    if (innerInput instanceof HTMLElement) {
      innerInput.click();
      return true;
    }

    if (match instanceof HTMLElement) {
      match.click();
      return true;
    }

    return false;
  }, targetNorm);

  if (clicked) {
    await page.waitForTimeout(2500);
  }
  return clicked;
}

async function scrapeProductsFromPage(page, url, category = null, applyCategoryFilter = false) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(3000);

  if (applyCategoryFilter && category?.name) {
    const applied = await applyCategorySelection(page, category.name);
    if (!applied && category?.label) {
      await applyCategorySelection(page, category.label);
    }
  }

  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 800) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1000);

  return extractBoxesOnPage(page, category);
}

async function scrapePaginatedStream(page, maxPages, category = null, applyCategoryFilter = false, collectedBySku = new Map()) {
  const seenPageSignatures = new Set();

  for (let p = 1; p <= maxPages; p++) {
    const baseUrl = "https://ultimatedz.com/products";
    const url = p === 1 ? baseUrl : `${baseUrl}?page=${p}`;

    const items = await scrapeProductsFromPage(page, url, category, p === 1 && applyCategoryFilter);
    if (items.length === 0) {
      break;
    }

    const signature = items.map((i) => i.sku).join("|");
    if (seenPageSignatures.has(signature)) {
      break;
    }
    seenPageSignatures.add(signature);

    let newInThisPage = 0;
    for (const item of items) {
      const existing = collectedBySku.get(item.sku);
      const isNew = !existing;
      if (isNew) {
        newInThisPage += 1;
      }

      const mergedCategory = item.category || existing?.category || null;
      const mergedCategoryId = item.category_id ?? existing?.category_id ?? null;

      collectedBySku.set(item.sku, {
        ...existing,
        ...item,
        category: mergedCategory,
        category_id: mergedCategoryId,
      });
    }

    console.log(
      `Page ${p}${category ? ` [${category.label || category.name}]` : " [All]"}: ${items.length} items (${newInThisPage} new), total unique: ${collectedBySku.size}`
    );

    if (newInThisPage === 0 && p > 1) {
      break;
    }
  }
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
  const maxPages = Math.max(1, Number.parseInt(MAX_PAGES, 10) || 100);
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

    // أولاً: السحب حسب التصنيفات الثمانية لضمان ربط كل منتج بتصنيفه الصحيح
    if (categories.length > 0) {
      for (const cat of categories) {
        const sizeBefore = collectedBySku.size;
        await scrapePaginatedStream(page, maxPages, cat, true, collectedBySku);
        const addedFromCat = collectedBySku.size - sizeBefore;
        console.log(`Category "${cat.label || cat.name}" finished (+${addedFromCat} new unique items).`);
      }
    }

    // ثانياً: سحب عام تكميلي لالتقاط أي منتجات لم تظهر تحت تصنيف محدد
    await scrapePaginatedStream(page, maxPages, null, false, collectedBySku);
  } finally {
    await browser.close();
  }

  const allProducts = Array.from(collectedBySku.values());
  const uncategorizedCount = allProducts.filter((p) => !p.category).length;
  console.log(
    `Collected ${allProducts.length} unique products in total (${uncategorizedCount} without category).`
  );

  if (allProducts.length === 0) {
    throw new Error("No products scraped. Check cookies or page selectors.");
  }

  const pricedProducts = allProducts.filter((p) => /\d/.test(String(p.price || "")));
  console.log(`Products with visible prices: ${pricedProducts.length}/${allProducts.length}`);

  if (pricedProducts.length === 0) {
    throw new Error(
      "Session expired or prices hidden (0 products have prices). Update ULTIMATEDZ_SESSION and ULTIMATEDZ_XSRF_TOKEN in GitHub Secrets."
    );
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
