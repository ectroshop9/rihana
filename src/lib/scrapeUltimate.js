import { chromium as playwright } from 'playwright-core';
import chromium from '@sparticuz/chromium';

export async function fetchUltimateProducts(categoryName, pageNum = 1) {
  const xsrfToken = process.env.ULTIMATEDZ_XSRF_TOKEN;
  const session = process.env.ULTIMATEDZ_SESSION;

  if (!xsrfToken || !session) {
    throw new Error("الكوكيز غير موجودة");
  }

  let browser = null;
  try {
    browser = await playwright.launch({
      args: [
        ...chromium.args,
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--single-process',
        '--disable-blink-features=AutomationControlled', // إخفاء علامة الأتمتة
        '--disable-features=IsolateOrigins,site-per-process'
      ],
      executablePath: await chromium.executablePath(),
      headless: true,
    });

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      viewport: { width: 1366, height: 768 },
      locale: 'fr-FR',
      timezoneId: 'Africa/Algiers',
      deviceScaleFactor: 1,
      hasTouch: false,
      isMobile: false,
    });

    // إخفاء علامة webdriver
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    });

    await context.addCookies([
      { name: "XSRF-TOKEN", value: xsrfToken, domain: "ultimatedz.com", path: "/" },
      { name: "ultimatedz_session", value: session, domain: "ultimatedz.com", path: "/" }
    ]);

    const page = await context.newPage();

    const url = pageNum === 1
      ? "https://ultimatedz.com/products"
      : `https://ultimatedz.com/products?page=${pageNum}`;

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    
    // انتظار أطول ليتجاوز تحدي Cloudflare إذا وجد
    await page.waitForTimeout(5000);

    if (pageNum === 1 && categoryName) {
      try {
        const categoryElement = page.locator(`text=${categoryName}`).first();
        if (await categoryElement.count() > 0) {
          await categoryElement.click();
          await page.waitForLoadState("domcontentloaded").catch(() => {});
          await page.waitForTimeout(3000);
        }
      } catch (e) {}
    }

    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 800) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 100));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(2000);

    const products = await page.evaluate(() => {
      const boxes = document.querySelectorAll('.products__box');
      const results = [];
      boxes.forEach((box) => {
        const img = box.querySelector('img.products__thumb');
        const name = box.querySelector('.products__title')?.textContent.trim() || 'غير معروف';
        const sku = box.querySelector('.products__ref')?.textContent.trim() || '';
        const price = box.querySelector('.products__price')?.textContent.trim().replace(/\s/g, '') || '';
        
        let image_url = img?.getAttribute('src') || '';
        if (image_url && !image_url.startsWith('http')) {
          image_url = image_url.startsWith('/') ? `https://ultimatedz.com${image_url}` : `https://ultimatedz.com/${image_url}`;
        }

        let stock_status = 'available';
        if (box.innerText.includes('Rupture') || box.innerText.includes('غير متوفر')) {
          stock_status = 'out_of_stock';
        }

        if (sku) results.push({ sku, name, price, image_url, stock_status });
      });
      return results;
    });

    return products;
  } finally {
    if (browser) await browser.close();
  }
}
