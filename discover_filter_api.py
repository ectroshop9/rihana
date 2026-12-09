from playwright.sync_api import sync_playwright
import json

url = "https://ultimatedz.com/products"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()

    # قائمة لالتقاط طلبات الشبكة
    captured_requests = []

    def on_request(request):
        # نبحث عن الطلبات التي قد تحتوي على تصفية
        if "filter" in request.url or "category" in request.url or "cat=" in request.url:
            captured_requests.append({
                "url": request.url,
                "method": request.method,
                "headers": dict(request.headers),
                "post_data": request.post_data
            })

    page.on("request", on_request)

    print(f"⏳ فتح الصفحة: {url}")
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(3000)

    # محاولة النقر على تصنيف "Parfums" (عطور) كتجربة
    print("🖱️ محاولة النقر على تصنيف Parfums...")
    try:
        # البحث عن عنصر يحتوي على النص "Parfums" والنقر عليه
        parfums_element = page.locator("text=Parfums").first
        if parfums_element.count() > 0:
            parfums_element.click()
            page.wait_for_timeout(3000) # انتظار تحميل المنتجات
            print("✅ تم النقر على Parfums.")
        else:
            print("⚠️ لم يتم العثور على عنصر Parfums.")
    except Exception as e:
        print(f"❌ خطأ أثناء النقر: {e}")

    print(f"\n📋 تم التقاط {len(captured_requests)} طلب تصفية:")
    for req in captured_requests:
        print(f"\n🔗 الرابط: {req['url']}")
        print(f"   الطريقة: {req['method']}")
        if req['post_data']:
            print(f"   البيانات المرسلة: {req['post_data'][:200]}")

    browser.close()
