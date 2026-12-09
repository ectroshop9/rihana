from playwright.sync_api import sync_playwright
import re
import json

url = "https://ultimatedz.com/products"

with sync_playwright() as p:
    print(f"⏳ جارٍ فتح المتصفح وسحب قائمة المنتجات من: {url}")
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(3000)

    # الحصول على النص الكامل للصفحة
    body_text = page.locator("body").inner_text()
    
    # استخراج جميع أكواد SKU
    sku_matches = re.findall(r'SKU-\d+', body_text)
    sku_matches = list(set(sku_matches)) # إزالة التكرار
    
    print(f"✅ تم العثور على {len(sku_matches)} منتجاً.")
    
    # محاولة استخراج الأسماء والأسعار من النص
    lines = [l.strip() for l in body_text.split('\n') if l.strip()]
    
    products = []
    for i, line in enumerate(lines):
        if line.startswith("SKU-"):
            sku = line
            # الاسم هو السطر الذي يسبق SKU
            name = lines[i-1] if i > 0 else "غير معروف"
            # السعر هو السطر الذي يلي SKU (قد يكون فيه أرقام)
            price = ""
            for j in range(i+1, min(i+5, len(lines))):
                if re.match(r'^\d[\d\s]*\.\d{2}$', lines[j]):
                    price = lines[j].replace(' ', '')
                    break
            
            products.append({
                "sku": sku,
                "name": name,
                "price": price
            })
    
    # طباعة أول 10 منتجات كعينة
    print("\n📋 عينة من المنتجات المستخرجة:")
    for prod in products[:10]:
        print(f"  - {prod['name']} | {prod['sku']} | {prod['price']} DZD")

    # حفظ النتائج في ملف JSON
    with open("products.json", "w", encoding="utf-8") as f:
        json.dump(products, f, ensure_ascii=False, indent=2)
    
    print(f"\n💾 تم حفظ {len(products)} منتجاً في ملف products.json")

    browser.close()
