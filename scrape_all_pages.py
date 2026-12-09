from playwright.sync_api import sync_playwright
import re
import json

base_url = "https://ultimatedz.com/products"

all_products = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()

    for page_num in range(1, 18): # 17 صفحة
        url = f"{base_url}?page={page_num}"
        print(f"⏳ جارٍ سحب الصفحة {page_num}...")
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(2000)
            
            body_text = page.locator("body").inner_text()
            lines = [l.strip() for l in body_text.split('\n') if l.strip()]
            
            for i, line in enumerate(lines):
                if line.startswith("SKU-"):
                    sku = line
                    name = lines[i-1] if i > 0 else "غير معروف"
                    
                    # البحث عن السعر في السطر التالي أو الذي يليه
                    price = ""
                    for j in range(i+1, min(i+4, len(lines))):
                        # نمط السعر: أرقام، مسافة، أرقام، نقطة، أرقام (مثل 2 640.00)
                        match = re.search(r'(\d[\d\s]*\.\d{2})', lines[j])
                        if match:
                            price = match.group(1).replace(' ', '')
                            break
                    
                    all_products.append({
                        "sku": sku,
                        "name": name,
                        "price": price,
                        "page": page_num
                    })
        except Exception as e:
            print(f"❌ خطأ في الصفحة {page_num}: {e}")

    browser.close()

# إزالة التكرار بناءً على SKU
seen = set()
unique_products = []
for prod in all_products:
    if prod["sku"] not in seen:
        seen.add(prod["sku"])
        unique_products.append(prod)

print(f"\n✅ تم جمع {len(unique_products)} منتجاً فريداً من أصل {len(all_products)}.")

with open("all_products.json", "w", encoding="utf-8") as f:
    json.dump(unique_products, f, ensure_ascii=False, indent=2)

print("💾 تم الحفظ في all_products.json")
