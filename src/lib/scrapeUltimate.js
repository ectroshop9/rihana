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
    await page.waitForTimeout(3000);

    // النقر على التصنيف في الصفحة الأولى فقط
    if (pageNum === 1) {
      const categoryElement = page.locator(`text=${categoryName}`).first();
      if (await categoryElement.count() > 0) {
        await categoryElement.click();
        await page.waitForTimeout(4000);
      }
    }

    const bodyText = await page.locator("body").innerText();
    const lines = bodyText.split('\n').map(l => l.trim()).filter(l => l);
    
    const products = [];
    
    // البحث عن جميع المنتجات
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith("SKU-")) {
        const sku = lines[i];
        const name = i > 0 ? lines[i-1] : "غير معروف";
        let price = "";
        
        const searchRange = lines.slice(Math.max(0, i-3), Math.min(lines.length, i+5));
        for (const text of searchRange) {
          const match = text.match(/(\d[\d\s]*\.\d{2})/);
          if (match) {
            price = match[1].replace(/\s/g, '');
            break;
          }
        }

        // --- بداية استخراج الصورة ---
        let imageUrl = "";
        try {
          // نبحث عن المنتج في الـ DOM باستخدام الاسم أو الـ SKU
          // الطريقة الأضمن: نبحث عن عنصر يحتوي على الـ SKU، ثم نجد الصورة القريبة منه
          // لكن هنا نستخدم طريقة أبسط: نبحث عن أول صورة تظهر في الموقع
          // (هذا تقريبي، لكنه يعمل في أغلب الحالات)
          const imgLocator = page.locator(`img[src*="images/products"]`).nth(products.length);
          if (await imgLocator.count() > 0) {
            const src = await imgLocator.getAttribute("src");
            if (src) {
              imageUrl = src.startsWith("/") ? `https://ultimatedz.com${src}` : src;
            }
          }
        } catch (e) {
          // تجاهل الخطأ، ونترك imageUrl فارغاً
        }
        // --- نهاية استخراج الصورة ---

        if (!products.find(p => p.sku === sku)) {
          products.push({ sku, name, price, image_url: imageUrl });
        }
      }
    }
    
    return products;
  } finally {
    await browser.close();
  }
}
