from playwright.sync_api import sync_playwright
import re
import json
import time

url = "https://ultimatedz.com/products"

# التصنيفات التي نريد سحبها (يمكنك تعديلها)
categories_to_scrape = ["Cosmétique Bio et Naturel", "Make up", "Parfums"]

all_products = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    
    print(f"⏳ فتح الصفحة: {url}")
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(3000)

    for category_name in categories_to_scrape:
        print(f"\n🖱️ محاولة النقر على تصنيف: {category_name}")
        try:
            # البحث عن العنصر الذي يحتوي على النص والنقر عليه
            category_element = page.locator(f"text={category_name}").first
            if category_element.count() > 0:
                category_element.click()
                page.wait_for_timeout(3000) # انتظار التصفية
                print(f"✅ تم النقر على {category_name}.")
            else:
                print(f"⚠️ لم يتم العثور على {category_name}.")
                continue

            # الآن نقرأ النص من الصفحة (بعد التصفية)
            body_text = page.locator("body").inner_text()
            lines = [l.strip() for l in body_text.split('\n') if l.strip()]
            
            # استخراج المنتجات من النص
            for i, line in enumerate(lines):
                if line.startswith("SKU-"):
                    sku = line
                    name = lines[i-1] if i > 0 else "غير معروف"
                    
                    # البحث عن السعر
                    price = ""
                    for j in range(max(0, i-3), min(len(lines), i+5)):
                        match = re.search(r'(\d[\d\s]*\.\d{2})', lines[j])
                        if match:
                            price = match.group(1).replace(' ', '')
                            break
                    
                    all_products.append({
                        "sku": sku,
                        "name": name,
                        "price": price,
                        "category": category_name
                    })
            
            print(f"✅ تم استخراج {len([p for p in all_products if p['category'] == category_name])} منتجاً من {category_name}.")

        except Exception as e:
            print(f"❌ خطأ مع {category_name}: {e}")

    browser.close()

# إزالة التكرار
seen = set()
unique_products = []
for prod in all_products:
    key = (prod["sku"], prod["category"])
    if key not in seen:
        seen.add(key)
        unique_products.append(prod)

print(f"\n✅ إجمالي {len(unique_products)} منتجاً.")

with open("products_by_category.json", "w", encoding="utf-8") as f:
    json.dump(unique_products, f, ensure_ascii=False, indent=2)

print("💾 تم الحفظ في products_by_category.json")

# طباعة عينة
print("\n📋 عينة:")
for prod in unique_products[:5]:
    print(f"  - {prod['category']} | {prod['name']} | {prod['sku']} | {prod['price']} DZD")
