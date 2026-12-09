import { NextResponse } from "next/server";
import { chromium as playwright } from 'playwright-core';
import chromium from '@sparticuz/chromium';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function GET() {
  const xsrfToken = process.env.ULTIMATEDZ_XSRF_TOKEN;
  const session = process.env.ULTIMATEDZ_SESSION;

  if (!xsrfToken || !session) {
    return NextResponse.json({ valid: false, error: "الكوكيز غير موجودة في متغيرات البيئة" });
  }

  let browser;
  try {
    browser = await playwright.launch({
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
    await page.goto("https://ultimatedz.com/products", { waitUntil: "domcontentloaded", timeout: 20000 });
    
    // نتحقق من وجود عناصر تدل على أننا مسجلون (مثل ظهور الأسعار أو زر السلة)
    const bodyText = await page.locator("body").innerText();
    const isLoggedIn = bodyText.includes("DZD") || bodyText.includes("Au panier");

    await browser.close();

    if (isLoggedIn) {
      return NextResponse.json({ valid: true });
    } else {
      return NextResponse.json({ valid: false, error: "الكوكيز منتهية أو غير صالحة" });
    }
  } catch (e: any) {
    if (browser) await browser.close();
    return NextResponse.json({ valid: false, error: e.message });
  }
}
