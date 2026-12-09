from playwright.sync_api import sync_playwright
import re
import json
import time

base_url = "https://ultimatedz.com/products"
all_products = []

with sync_playwright() as p:
    # إطلاق متصفح مرئي (ليس headless) لتتمكن من تسجيل الدخول
    browser = p.chromium.launch(headless=False)
    page = browser.new_page()

    print("⏳ جارٍ فتح صفحة تسجيل الدخول...")
    page.goto("https://ultimatedz.com/sign-in", wait_until="networkidle")

    print("\n🔴 يرجى تسجيل الدخول يدوياً في نافذة المتصفح التي ظهرت.")
    print("بعد الانتهاء من تسجيل الدخول والعودة إلى صفحة المنتجات، اضغط Enter هنا في الـ Terminal للمتابعة...")
    
    # انتظار حتى يضغط المستخدم Enter في الـ Terminal
    input()

    print("\n✅ تم استلام الإشارة. بدء سحب المنتجات...")

    # الآن نبدأ بسحب الصفحات (بعد أن أصبح المستخدم مسجلاً)
    for page_num in range(1, 18): # 17 صفحة
        url = f"{base_url}?page={page_num}"
        print(f"⏳ جارٍ سحب الصفحة {page_num}...")
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(3000) # انتظار إضافي لضمان تحميل الأسعار
            
            body_text = page.locator("body").inner_text()
            lines = [l.strip() for l in body_text.split('\n') if l.strip()]
            
            for i, line in enumerate(lines):
                if line.startswith("SKU-"):
                    sku = line
                    name = lines[i-1] if i > 0 else "غير معروف"
                    
                    # البحث عن السعر في الأسطر القريبة (قبل وبعد SKU)
                    price = ""
                    search_range = lines[max(0, i-3):min(len(lines), i+5)]
                    for text in search_range:
                        # نمط السعر: أرقام، مسافة، أرقام، نقطة، رقمين (مثل 2 640.00)
                        match = re.search(r'(\d[\d\s]*\.\d{2})', text)
                        if match:
                            price = match.group(1).replace(' ', '')
                            break
                    
                    all_products.append({
                        "sku": sku,
                        "name": name,
                        "price": price,
                    })
        except Exception as e:
            print(f"❌ خطأ في الصفحة {page_num}: {e}")

    browser.close()

# إزالة التكرار
seen = set()
unique_products = []
for prod in all_products:
    if prod["sku"] not in seen:
        seen.add(prod["sku"])
        unique_products.append(prod)

print(f"\n✅ تم جمع {len(unique_products)} منتجاً.")

with open("logged_in_products.json", "w", encoding="utf-8") as f:
    json.dump(unique_products, f, ensure_ascii=False, indent=2)

print("💾 تم الحفظ في logged_in_products.json")
