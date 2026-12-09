from playwright.sync_api import sync_playwright
import re
import json

base_url = "https://ultimatedz.com/products"
all_products = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()

    for page_num in range(1, 4): # نبدأ بأول 3 صفحات كتجربة
        url = f"{base_url}?page={page_num}"
        print(f"⏳ جارٍ سحب الصفحة {page_num}...")
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(2000)
            
            # البحث عن جميع المنتجات في الصفحة (باستخدام عناصر HTML)
            # نبحث عن أي عنصر يحتوي على SKU
            product_elements = page.locator("text=SKU-").all()
            
            # الحصول على النص الكامل للصفحة لتحليل الأسعار
            body_text = page.locator("body").inner_text()
            
            # تقسيم النص إلى كتل (كل كتلة تمثل منتجاً)
            # نبحث عن نمط: اسم المنتج، ثم SKU، ثم السعر
            lines = [l.strip() for l in body_text.split('\n') if l.strip()]
            
            for i, line in enumerate(lines):
                if line.startswith("SKU-"):
                    sku = line
                    name = lines[i-1] if i > 0 else "غير معروف"
                    
                    # البحث عن السعر في السطرين السابقين واللاحقين
                    price = ""
                    search_range = lines[max(0, i-2):min(len(lines), i+3)]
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
                        "page": page_num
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
print("\n📋 عينة من المنتجات مع الأسعار:")
for prod in unique_products[:5]:
    print(f"  - {prod['name']} | {prod['sku']} | {prod['price']} DZD")

with open("all_products_fixed.json", "w", encoding="utf-8") as f:
    json.dump(unique_products, f, ensure_ascii=False, indent=2)
