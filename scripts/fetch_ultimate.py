from playwright.sync_api import sync_playwright
import re
import json
import sys
import os

category_name = sys.argv[1] if len(sys.argv) > 1 else "Parfums"

xsrf_token = os.environ.get("ULTIMATEDZ_XSRF_TOKEN", "")
session = os.environ.get("ULTIMATEDZ_SESSION", "")

if not xsrf_token or not session:
    print(json.dumps({"error": "الكوكيز غير موجودة في متغيرات البيئة"}))
    sys.exit(1)

cookies = [
    {
        "name": "XSRF-TOKEN",
        "value": xsrf_token,
        "domain": "ultimatedz.com",
        "path": "/"
    },
    {
        "name": "ultimatedz_session",
        "value": session,
        "domain": "ultimatedz.com",
        "path": "/"
    }
]

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context()
    context.add_cookies(cookies)
    page = context.new_page()
    
    page.goto("https://ultimatedz.com/products", wait_until="networkidle")
    page.wait_for_timeout(3000)

    category_element = page.locator(f"text={category_name}").first
    if category_element.count() > 0:
        category_element.click()
        page.wait_for_timeout(4000)
    
    body_text = page.locator("body").inner_text()
    lines = [l.strip() for l in body_text.split('\n') if l.strip()]
    
    products = []
    for i, line in enumerate(lines):
        if line.startswith("SKU-"):
            sku = line
            name = lines[i-1] if i > 0 else "غير معروف"
            price = ""
            for j in range(max(0, i-3), min(len(lines), i+5)):
                match = re.search(r'(\d[\d\s]*\.\d{2})', lines[j])
                if match:
                    price = match.group(1).replace(' ', '')
                    break
            products.append({"sku": sku, "name": name, "price": price})
    
    browser.close()

print(json.dumps(products, ensure_ascii=False))
