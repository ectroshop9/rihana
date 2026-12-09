import { chromium as playwright } from 'playwright-core';
import chromium from '@sparticuz/chromium';

export async function fetchUltimateProducts(categoryName) {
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
    // الانتقال إلى صفحة المنتجات
    await page.goto("https://ultimatedz.com/products", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(3000);

    // النقر على التصنيف
    const categoryElement = page.locator(`text=${categoryName}`).first();
    if (await categoryElement.count() > 0) {
      await categoryElement.click();
      await page.waitForTimeout(4000);
    }

    const allProducts = [];
    let pageNum = 1;
    let hasNextPage = true;

    // حلقة لجلب كل الصفحات
    while (hasNextPage) {
      console.log(`⏳ جلب الصفحة ${pageNum} من تصنيف ${categoryName}...`);
      
      // جلب نص الصفحة الحالية
      const bodyText = await page.locator("body").innerText();
      const lines = bodyText.split('\n').map(l => l.trim()).filter(l => l);
      
      // استخراج المنتجات من الصفحة الحالية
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
          
          // تجنب التكرار في نفس الصفحة
          if (!allProducts.find(p => p.sku === sku)) {
            allProducts.push({ sku, name, price });
          }
        }
      }

      // البحث عن زر "الصفحة التالية" أو "Next"
      // الموقع يستخدم أيقونة ">>" أو رابط "Page Suivante"
      const nextButton = page.locator('a:has-text(">>"), a:has-text("Suivant"), button:has-text("Suivant"), .pagination__next, [aria-label="Next"]').first();
      
      if (await nextButton.count() > 0 && await nextButton.isEnabled()) {
        await nextButton.click();
        await page.waitForTimeout(3000);
        pageNum++;
      } else {
        hasNextPage = false;
      }
    }

    console.log(`✅ تم جلب ${allProducts.length} منتجاً من تصنيف ${categoryName}.`);
    return allProducts;

  } finally {
    await browser.close();
  }
}
