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
    
    # تمرير الصفحة لتفعيل الصور
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(2000)
    
    # البحث عن أول بطاقة منتج
    # نبحث عن العنصر الذي يحتوي على SKU-
    first_sku = page.locator("text=SKU-").first
    if first_sku.count() > 0:
        # نصعد للعنصر الأب (البطاقة)
        card = first_sku.locator("xpath=ancestor::div[contains(@class, 'product') or contains(@class, 'item')][1]")
        if card.count() > 0:
            html = card.inner_html()
            print("🔍 HTML الخاص بأول بطاقة منتج:")
            print(html[:3000]) # طباعة أول 3000 حرف
        else:
            # إذا لم نجد البطاقة، نطبع العنصر الأب المباشر
            parent = first_sku.locator("xpath=..")
            print("🔍 HTML الخاص بالعنصر الأب (لم نجد بطاقة):")
            print(parent.inner_html()[:3000])
    else:
        print("❌ لم يتم العثور على أي SKU في الصفحة.")
    
    browser.close()
