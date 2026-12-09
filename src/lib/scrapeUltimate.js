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

    // استخراج المنتجات مباشرة من DOM باستخدام page.evaluate
    const products = await page.evaluate(() => {
      const result = [];
      
      // نبحث عن جميع العناصر التي تحتوي على SKU
      // (الموقع يستخدم div.product__item أو ما شابه)
      // لكن الطريقة الأضمن هي البحث عن جميع النصوص التي تبدأ بـ SKU
      // ثم الصعود إلى العنصر الأب الذي يحتوي على المنتج كاملاً
      
      const allElements = document.querySelectorAll('*');
      const seen = new Set();
      
      allElements.forEach(el => {
        const text = el.textContent || "";
        const skuMatch = text.match(/SKU-[\w-]+/);
        
        if (skuMatch && !seen.has(skuMatch[0])) {
          // وجدنا عنصراً يحتوي على SKU
          // نبحث عن الصورة داخل هذا العنصر أو العنصر الأب
          let container = el;
          let img = null;
          
          // نصعد في الشجرة حتى نجد صورة
          for (let i = 0; i < 5; i++) {
            if (container.querySelector('img')) {
              img = container.querySelector('img');
              break;
            }
            if (container.parentElement) {
              container = container.parentElement;
            } else {
              break;
            }
          }
          
          // استخراج الاسم والسعر
          const lines = text.split('\n').map(l => l.trim()).filter(l => l);
          const sku = skuMatch[0];
          const skuIndex = lines.findIndex(l => l.includes(sku));
          const name = skuIndex > 0 ? lines[skuIndex - 1] : "غير معروف";
          
          let price = "";
          for (let j = skuIndex + 1; j < Math.min(lines.length, skuIndex + 5); j++) {
            const match = lines[j].match(/(\d[\d\s]*\.\d{2})/);
            if (match) {
              price = match[1].replace(/\s/g, '');
              break;
            }
          }
          
          let imageUrl = "";
          if (img && img.src) {
            imageUrl = img.src.startsWith('/') ? `https://ultimatedz.com${img.src}` : img.src;
          }
          
          seen.add(sku);
          result.push({ sku, name, price, image_url: imageUrl });
        }
      });
      
      return result;
    });

    return products;
  } finally {
    await browser.close();
  }
}
