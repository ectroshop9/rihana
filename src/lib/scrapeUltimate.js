import { chromium as playwright } from 'playwright-core';
import chromium from '@sparticuz/chromium';

export async function fetchUltimateProducts(categoryName) {
  const xsrfToken = process.env.ULTIMATEDZ_XSRF_TOKEN;
  const session = process.env.ULTIMATEDZ_SESSION;

  if (!xsrfToken || !session) {
    throw new Error("الكوكيز غير موجودة في متغيرات البيئة");
  }

  // إعداد المتصفح للعمل على Vercel
  const browser = await playwright.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: true, // ضروري لـ Serverless
  });

  const context = await browser.newContext();
  
  // إضافة الكوكيز
  await context.addCookies([
    { name: "XSRF-TOKEN", value: xsrfToken, domain: "ultimatedz.com", path: "/" },
    { name: "ultimatedz_session", value: session, domain: "ultimatedz.com", path: "/" }
  ]);

  const page = await context.newPage();
  
  try {
    await page.goto("https://ultimatedz.com/products", { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(3000);

    // النقر على التصنيف
    const categoryElement = page.locator(`text=${categoryName}`).first();
    if (await categoryElement.count() > 0) {
      await categoryElement.click();
      await page.waitForTimeout(4000);
    }

    const bodyText = await page.locator("body").innerText();
    const lines = bodyText.split('\n').map(l => l.trim()).filter(l => l);
    
    const products = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith("SKU-")) {
        const sku = lines[i];
        const name = i > 0 ? lines[i-1] : "غير معروف";
        let price = "";
        
        // البحث عن السعر في الأسطر القريبة
        const searchRange = lines.slice(Math.max(0, i-3), Math.min(lines.length, i+5));
        for (const text of searchRange) {
          const match = text.match(/(\d[\d\s]*\.\d{2})/);
          if (match) {
            price = match[1].replace(/\s/g, '');
            break;
          }
        }
        
        products.push({ sku, name, price });
      }
    }
    
    return products;
  } finally {
    await browser.close();
  }
}
