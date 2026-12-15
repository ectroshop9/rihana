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

async function waitForPageSettle(page, timeoutMs = 3000) {
  await page.waitForLoadState("domcontentloaded", { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(timeoutMs);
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

  const selected = await page.evaluate((target) => {
    const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

    const allCatBoxes = Array.from(
      document.querySelectorAll('input[type="checkbox"][name^="category"]')
    );
    for (const cb of allCatBoxes) {
      if (cb instanceof HTMLInputElement && cb.checked) {
        cb.checked = false;
        cb.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    const labels = Array.from(document.querySelectorAll("label"));
    let matchedLabel = labels.find((lbl) => norm(lbl.textContent) === target);
    if (!matchedLabel) {
      matchedLabel = labels.find((lbl) => {
        const txt = norm(lbl.textContent);
        return txt.length > 0 && txt.includes(target);
      });
    }

    let checkbox = null;
    if (matchedLabel) {
      const forId = matchedLabel.getAttribute("for");
      if (forId) {
        checkbox = document.getElementById(forId);
      }
      if (!checkbox) {
        checkbox = matchedLabel.querySelector('input[type="checkbox"]');
      }
      if (!checkbox && matchedLabel.parentElement) {
        checkbox = matchedLabel.parentElement.querySelector('input[type="checkbox"]');
      }
    }

    if (checkbox instanceof HTMLInputElement) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event("input", { bubbles: true }));
      checkbox.dispatchEvent(new Event("change", { bubbles: true }));
      if (matchedLabel instanceof HTMLElement) {
        matchedLabel.click();
        if (!checkbox.checked) {
          checkbox.checked = true;
          checkbox.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    } else if (matchedLabel instanceof HTMLElement) {
      matchedLabel.click();
    } else {
      return false;
    }

    const buttons = Array.from(document.querySelectorAll("button, input[type='submit']"));
    const searchBtn = buttons.find((b) => norm(b.textContent || b.value) === "rechercher");
    if (searchBtn instanceof HTMLElement) {
      searchBtn.click();
      return true;
    }

    return true;
  }, targetNorm);

  if (selected) {
    await waitForPageSettle(page, 2500);
  }
  return selected;
}

async function scrollAndExtract(page, category) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.waitForSelector(".products__box", { timeout: 8000 }).catch(() => {});
      await page.evaluate(async () => {
        for (let y = 0; y <= document.body.scrollHeight; y += 800) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 100));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(800);
      return await extractBoxesOnPage(page, category);
    } catch (err) {
      const msg = String(err?.message || err);
      if (msg.includes("Execution context was destroyed") && attempt < 3) {
        await waitForPageSettle(page, 2000);
        continue;
      }
      throw err;
    }
  }
  return [];
}

async function scrapeCategoryStream(page, maxPages, category, collectedBySku) {
  const seenPageSignatures = new Set();

  await page.goto("https://ultimatedz.com/products", {
    waitUntil: "domcontentloaded",
    timeout: 45000,
  });
  await waitForPageSettle(page, 2000);

  const applied = await applyCategorySelection(page, category.name);
  if (!applied && category.label) {
    await applyCategorySelection(page, category.label);
  }

  for (let p = 1; p <= maxPages; p++) {
    if (p > 1) {
      const moved = await page.evaluate((targetPage) => {
        const links = Array.from(document.querySelectorAll("a"));
        const exactLink = links.find((a) => {
          const txt = (a.textContent || "").trim();
          if (txt === String(targetPage)) return true;
          const href = a.getAttribute("href") || "";
          return href.includes(`page=${targetPage}`);
        });
        if (exactLink instanceof HTMLElement) {
          exactLink.click();
          return true;
        }
        return false;
      }, p);

      if (!moved) {
        break;
      }
      await waitForPageSettle(page, 2500);
    }

    const items = await scrollAndExtract(page, category);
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
      if (!existing) {
        newInThisPage += 1;
      }
      collectedBySku.set(item.sku, {
        ...existing,
        ...item,
        category: item.category || existing?.category || null,
        category_id: item.category_id ?? existing?.category_id ?? null,
      });
    }

    console.log(
      `Page ${p} [${category.label || category.name}]: ${items.length} items (${newInThisPage} new), total unique: ${collectedBySku.size}`
    );

    if (newInThisPage === 0 && p > 1) {
      break;
    }
  }
}

async function scrapeGeneralStream(page, maxPages, collectedBySku) {
  const seenPageSignatures = new Set();

  for (let p = 1; p <= maxPages; p++) {
    const baseUrl = "https://ultimatedz.com/products";
    const url = p === 1 ? baseUrl : `${baseUrl}?page=${p}`;

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitForPageSettle(page, 2000);

    const items = await scrollAndExtract(page, null);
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
      if (!existing) {
        newInThisPage += 1;
      }
      collectedBySku.set(item.sku, {
        ...existing,
        ...item,
        category: existing?.category || item.category || null,
        category_id: existing?.category_id ?? item.category_id ?? null,
      });
    }

    console.log(
      `Page ${p} [All]: ${items.length} items (${newInThisPage} new), total unique: ${collectedBySku.size}`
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

    if (categories.length > 0) {
      for (const cat of categories) {
        const sizeBefore = collectedBySku.size;
        await scrapeCategoryStream(page, maxPages, cat, collectedBySku);
        const addedFromCat = collectedBySku.size - sizeBefore;
        console.log(`Category "${cat.label || cat.name}" finished (+${addedFromCat} new unique items).`);
      }
    }

    await scrapeGeneralStream(page, maxPages, collectedBySku);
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
