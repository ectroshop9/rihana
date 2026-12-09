import { chromium as playwright } from 'playwright-core';
import chromium from '@sparticuz/chromium';

export async function fetchUltimateProducts(categoryName, pageNum = 1) {
  const xsrfToken = process.env.ULTIMATEDZ_XSRF_TOKEN;
  const session = process.env.ULTIMATEDZ_SESSION;

  if (!xsrfToken || !session) {
    throw new Error("الكوكيز غير موجودة في متغيرات البيئة");
  }

  const browser = await playwright.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: true,
  });

  const context = await browser.newContext();
  await context.addCookies([
    { name: "XSRF-TOKEN", value: xsrfToken, domain: "ultimatedz.com", path: "/" },
    { name: "ultimatedz_session", value: session, domain: "ultimatedz.com", path: "/" }
  ]);

  const page = await context.newPage();

  try {
    const url = pageNum === 1
      ? "https://ultimatedz.com/products"
      : `https://ultimatedz.com/products?page=${pageNum}`;

    await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(2000);

    if (pageNum === 1 && categoryName) {
      const categoryElement = page.locator(`text=${categoryName}`).first();
      if (await categoryElement.count() > 0) {
        await categoryElement.click();
        await page.waitForLoadState("networkidle").catch(() => {});
        await page.waitForTimeout(3000);
      }
    }

    // تمرير تدريجي لتفعيل الصور ذات التحميل الكسول (Lazy Load)
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 150));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1000);

    const products = await page.evaluate(() => {
      const normalizeUrl = (raw) => {
        if (!raw) return "";
        const clean = raw.trim();
        if (!clean || clean.startsWith("data:image")) return "";
        if (clean.startsWith("http://") || clean.startsWith("https://")) return clean;
        return clean.startsWith("/") ? `https://ultimatedz.com${clean}` : `https://ultimatedz.com/${clean}`;
      };

      const extractImgSrc = (img) => {
        if (!img) return "";
        const candidates = [
          img.currentSrc,
          img.getAttribute("src"),
          img.getAttribute("data-src"),
          img.getAttribute("data-lazy-src"),
          img.getAttribute("data-original"),
        ];
        for (const c of candidates) {
          const url = normalizeUrl(c);
          if (url) return url;
        }
        const srcset = img.getAttribute("srcset");
        if (srcset) {
          const firstUrl = srcset.split(",")[0]?.trim().split(/\s+/)[0];
          const url = normalizeUrl(firstUrl);
          if (url) return url;
        }
        return "";
      };

      // إيجاد العناصر التي تحتوي على SKU-
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const skuNodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.includes("SKU-")) {
          skuNodes.push(node.parentElement);
        }
      }

      const results = [];
      const seenSkus = new Set();

      for (const skuEl of skuNodes) {
        if (!skuEl) continue;

        const fullText = skuEl.innerText || "";
        const skuMatch = fullText.match(/SKU-[A-Za-z0-9_-]+/);
        const sku = skuMatch ? skuMatch[0].trim() : "";
        if (!sku || seenSkus.has(sku)) continue;

        // الصعود لأقرب حاوية للبطاقة تحتوي على صورة
        let card = skuEl;
        for (let depth = 0; depth < 6 && card.parentElement; depth++) {
          const parent = card.parentElement;
          const imgsInParent = parent.querySelectorAll("img");
          if (imgsInParent.length === 1) {
            card = parent;
            break;
          }
          if (imgsInParent.length > 1) {
            break;
          }
          card = parent;
        }

        const cardText = (card.innerText || "").trim();
        const lines = cardText.split("\n").map((l) => l.trim()).filter(Boolean);

        const skuIndex = lines.findIndex((l) => l.includes(sku));
        const name =
          (skuIndex > 0 ? lines[skuIndex - 1] : "") ||
          lines.find((l) => !l.includes(sku) && !/\d[\d\s]*\.\d{2}/.test(l) && !/DZD/i.test(l)) ||
          "غير معروف";

        let price = "";
        for (const l of lines) {
          const m = l.match(/(\d[\d\s]*\.\d{2})/);
          if (m) {
            price = m[1].replace(/\s/g, "");
            break;
          }
        }

        const imgEl = card.querySelector("img");
        const image_url = extractImgSrc(imgEl);

        seenSkus.add(sku);
        results.push({ sku, name, price, image_url });
      }

      return results;
    });

    return products;
  } finally {
    await browser.close();
  }
}
