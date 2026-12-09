from playwright.sync_api import sync_playwright
import os
from dotenv import load_dotenv

load_dotenv(".env.local")
xsrf = os.getenv("ULTIMATEDZ_XSRF_TOKEN")
session = os.getenv("ULTIMATEDZ_SESSION")

cookies = [
    {"name": "XSRF-TOKEN", "value": xsrf, "domain": "ultimatedz.com", "path": "/"},
    {"name": "ultimatedz_session", "value": session, "domain": "ultimatedz.com", "path": "/"}
]

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context()
    context.add_cookies(cookies)
    page = context.new_page()
    
    page.goto("https://ultimatedz.com/products", wait_until="networkidle")
    page.wait_for_timeout(3000)
    
    # النقر على تصنيف "Make up"
    page.locator("text=Make up").first.click()
    page.wait_for_timeout(4000)
    
    # تمرير الصفحة
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(2000)
    
    # 1. طباعة جميع الصور في الصفحة
    print("🔍 جميع الصور في الصفحة:")
    images = page.evaluate("""
        () => Array.from(document.querySelectorAll('img')).map(img => ({
            src: img.src,
            dataSrc: img.getAttribute('data-src'),
            className: img.className,
            parentClass: img.parentElement?.className
        }))
    """)
    for i, img in enumerate(images):
        print(f"  {i+1}. src: {img['src'][:80]}... | data-src: {img['dataSrc']} | class: {img['className']} | parent: {img['parentClass']}")
    
    # 2. البحث عن الحاوية التي تحتوي على SKU والصورة معاً
    print("\n🔍 البحث عن عنصر يحتوي على SKU-0802 وصورة:")
    container = page.evaluate("""
        () => {
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let node;
            while (node = walker.nextNode()) {
                if (node.nodeValue && node.nodeValue.includes('SKU-0802')) {
                    let el = node.parentElement;
                    for (let i = 0; i < 6; i++) {
                        if (el.querySelector('img')) {
                            return {
                                html: el.innerHTML.substring(0, 2000),
                                className: el.className
                            };
                        }
                        if (el.parentElement) el = el.parentElement;
                        else break;
                    }
                }
            }
            return null;
        }
    """)
    if container:
        print(f"✅ وجدت حاوية (class: {container['className']}):")
        print(container['html'])
    else:
        print("❌ لم أجد أي عنصر أب يحتوي على صورة.")
    
    browser.close()
