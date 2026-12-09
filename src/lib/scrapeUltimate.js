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

    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 100));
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

      const boxes = document.querySelectorAll('.products__box');
      const results = [];

      boxes.forEach((box) => {
        const img = box.querySelector('img.products__thumb');
        const image_url = extractImgSrc(img);

        const titleEl = box.querySelector('.products__title');
        const name = titleEl ? titleEl.textContent.trim() : 'غير معروف';

        const refEl = box.querySelector('.products__ref');
        const sku = refEl ? refEl.textContent.trim() : '';

        const priceEl = box.querySelector('.products__price');
        let price = '';
        if (priceEl) {
          price = priceEl.textContent.trim().replace(/\s/g, '');
        }

        // ✅ استخراج حالة المخزون
        let stock_status = 'available';
        const boxText = box.innerText || '';
        // البحث عن كلمات تدل على نفاد المخزون
        const outOfStockKeywords = ['Rupture', 'rupture', 'غير متوفر', 'نفد', 'Indisponible'];
        for (const keyword of outOfStockKeywords) {
          if (boxText.includes(keyword)) {
            stock_status = 'out_of_stock';
            break;
          }
        }

        if (sku) {
          results.push({ sku, name, price, image_url, stock_status });
        }
      });

      return results;
    });

    return products;
  } finally {
    await browser.close();
  }
}
