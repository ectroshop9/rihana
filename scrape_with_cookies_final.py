from playwright.sync_api import sync_playwright
import re
import json

# الكوكيز الخاصة بك
cookies = [
    {
        "name": "XSRF-TOKEN",
        "value": "eyJpdiI6InhCMjhyVDdHS1BWOFNwcEZHUkQxRGc9PSIsInZhbHVlIjoiWGFQaTl5SzdNQWI2UGZ0VkwwamhybG4yaHl2RENHdDRuekZXejZwcnBUNkcraWNjbzVkaHY0WXd4S3FjU0wzRUp4ekp0ay8rNDhrU09WWlUxSDliOFc2eDBQaGVkTlFZbWtLbCtjYTdYY3FsVmJ5QUQ2RUZIY1VTNHFqNlNkRm4iLCJtYWMiOiIwYTdkNGIyMTg2ZWZhYWVhMDFjY2ZlODA0OGVlN2U5YTNjZmVlYTBkOGM2MjAwMDVlMDgwNjI1OGE4YjIwM2IwIn0%3D",
        "domain": "ultimatedz.com",
        "path": "/"
    },
    {
        "name": "ultimatedz_session",
        "value": "eyJpdiI6Ill3bjRVNUlvZFJLaGlPMVZGSE92SVE9PSIsInZhbHVlIjoidTk0Y3JOQWFEMHZuMVJvYWtYVU53Y1ZtSXVRdzJWb0Z2V2NURGJ6VEJ1TS9TMThSVDJZZmk3S1NzenZzSTBUWTU5bXo3MkJQdUVuUkQyMC9GWGlyZ3gySGRLbGFRdXBhZCtDbUc5TldHNFBqVExYaVBaWm4xa0c2OVZGRXZTR2EiLCJtYWMiOiIzYjFlY2FkMDUyMDJiZTQwY2NmNWFiNWY2YzcyZGI0YmYzNzBiYTdkM2JjNjIxNWM2ZjY3MzRlY2E1MjcwZGJmIn0%3D",
        "domain": "ultimatedz.com",
        "path": "/"
    }
]

url = "https://ultimatedz.com/products"
categories_to_scrape = ["Cosmétique Bio et Naturel", "Make up", "Parfums"]
all_products = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context()
    # إضافة الكوكيز إلى السياق
    context.add_cookies(cookies)
    page = context.new_page()
    
    print(f"⏳ فتح الصفحة: {url} (مع الكوكيز)")
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(3000)

    for category_name in categories_to_scrape:
        print(f"\n🖱️ النقر على تصنيف: {category_name}")
        try:
            category_element = page.locator(f"text={category_name}").first
            if category_element.count() > 0:
                category_element.click()
                page.wait_for_timeout(4000) # انتظار أطول لتحميل الأسعار
                print(f"✅ تم النقر على {category_name}.")
            else:
                print(f"⚠️ لم يتم العثور على {category_name}.")
                continue

            body_text = page.locator("body").inner_text()
            lines = [l.strip() for l in body_text.split('\n') if l.strip()]
            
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
                    
                    all_products.append({
                        "sku": sku,
                        "name": name,
                        "price": price,
                        "category": category_name
                    })
            
            count = len([p for p in all_products if p['category'] == category_name])
            print(f"✅ تم استخراج {count} منتجاً من {category_name}.")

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

with open("products_by_category_with_prices.json", "w", encoding="utf-8") as f:
    json.dump(unique_products, f, ensure_ascii=False, indent=2)

print("💾 تم الحفظ في products_by_category_with_prices.json")

print("\n📋 عينة:")
for prod in unique_products[:5]:
    print(f"  - {prod['category']} | {prod['name']} | {prod['sku']} | {prod['price']} DZD")
