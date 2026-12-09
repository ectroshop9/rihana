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

    // تمرير الصفحة لتفعيل الصور
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 100));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1000);

    // استخراج المنتجات من الحاويات products__box
    const products = await page.evaluate(() => {
      const boxes = document.querySelectorAll('.products__box');
      const results = [];

      boxes.forEach((box) => {
        // الصورة
        const img = box.querySelector('img.products__thumb');
        let imageUrl = '';
        if (img) {
          const src = img.getAttribute('src') || img.currentSrc || '';
          imageUrl = src.startsWith('/') ? `https://ultimatedz.com${src}` : src;
        }

        // الاسم
        const titleEl = box.querySelector('.products__title');
        const name = titleEl ? titleEl.textContent.trim() : 'غير معروف';

        // SKU
        const refEl = box.querySelector('.products__ref');
        const sku = refEl ? refEl.textContent.trim() : '';

        // السعر
        const priceEl = box.querySelector('.products__price');
        let price = '';
        if (priceEl) {
          price = priceEl.textContent.trim().replace(/\s/g, '');
        }

        if (sku) {
          results.push({ sku, name, price, image_url: imageUrl });
        }
      });

      return results;
    });

    return products;
  } finally {
    await browser.close();
  }
}
