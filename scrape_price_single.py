from playwright.sync_api import sync_playwright
import re

url = "https://ultimatedz.com/products/SKU-0802"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(5000) # انتظار 5 ثوانٍ

    body_text = page.locator("body").inner_text()
    
    # البحث عن أي رقم يحتوي على نقطة عشرية
    matches = re.findall(r'(\d[\d\s]*\.\d{2})', body_text)
    print("🔍 الأرقام التي تم العثور عليها في الصفحة:")
    for m in matches:
        print(f"  - {m}")
    
    if not matches:
        print("❌ لم يتم العثور على أي أرقام.")
        # طباعة جزء من النص للتحليل
        print("\n📄 جزء من النص:")
        print(body_text[:1000])

    browser.close()
