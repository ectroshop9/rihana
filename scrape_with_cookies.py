import requests
from bs4 import BeautifulSoup
import re
import json
import time

# الكوكيز التي استخرجتها
cookies = {
    "XSRF-TOKEN": "eyJpdiI6InhCMjhyVDdHS1BWOFNwcEZHUkQxRGc9PSIsInZhbHVlIjoiWGFQaTl5SzdNQWI2UGZ0VkwwamhybG4yaHl2RENHdDRuekZXejZwcnBUNkcraWNjbzVkaHY0WXd4S3FjU0wzRUp4ekp0ay8rNDhrU09WWlUxSDliOFc2eDBQaGVkTlFZbWtLbCtjYTdYY3FsVmJ5QUQ2RUZIY1VTNHFqNlNkRm4iLCJtYWMiOiIwYTdkNGIyMTg2ZWZhYWVhMDFjY2ZlODA0OGVlN2U5YTNjZmVlYTBkOGM2MjAwMDVlMDgwNjI1OGE4YjIwM2IwIn0%3D",
    "ultimatedz_session": "eyJpdiI6Ill3bjRVNUlvZFJLaGlPMVZGSE92SVE9PSIsInZhbHVlIjoidTk0Y3JOQWFEMHZuMVJvYWtYVU53Y1ZtSXVRdzJWb0Z2V2NURGJ6VEJ1TS9TMThSVDJZZmk3S1NzenZzSTBUWTU5bXo3MkJQdUVuUkQyMC9GWGlyZ3gySGRLbGFRdXBhZCtDbUc5TldHNFBqVExYaVBaWm4xa0c2OVZGRXZTR2EiLCJtYWMiOiIzYjFlY2FkMDUyMDJiZTQwY2NmNWFiNWY2YzcyZGI0YmYzNzBiYTdkM2JjNjIxNWM2ZjY3MzRlY2E1MjcwZGJmIn0%3D"
}

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
}

base_url = "https://ultimatedz.com/products"
all_products = []

# المرور على 17 صفحة
for page_num in range(1, 18):
    url = f"{base_url}?page={page_num}"
    print(f"⏳ جارٍ سحب الصفحة {page_num}...")
    try:
        response = requests.get(url, headers=headers, cookies=cookies, timeout=15)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, 'html.parser')

        # البحث عن جميع المنتجات في الصفحة
        # نبحث عن أي عنصر يحتوي على class="product__title" أو ما شابه
        product_cards = soup.find_all('div', class_='product__item')
        
        if not product_cards:
            # محاولة بديلة: البحث عن النص الذي يحتوي على SKU
            text_content = soup.get_text()
            lines = [l.strip() for l in text_content.split('\n') if l.strip()]
            for i, line in enumerate(lines):
                if line.startswith("SKU-"):
                    sku = line
                    name = lines[i-1] if i > 0 else "غير معروف"
                    # البحث عن السعر في الأسطر القريبة
                    price = ""
                    for j in range(max(0, i-3), min(len(lines), i+5)):
                        match = re.search(r'(\d[\d\s]*\.\d{2})', lines[j])
                        if match:
                            price = match.group(1).replace(' ', '')
                            break
                    all_products.append({"sku": sku, "name": name, "price": price})
        else:
            for card in product_cards:
                # استخراج الاسم
                title_tag = card.find('div', class_='product__title')
                name = title_tag.text.strip() if title_tag else "غير معروف"
                
                # استخراج SKU
                ref_tag = card.find('div', class_='product__ref')
                sku = ref_tag.text.strip() if ref_tag else "غير معروف"
                
                # استخراج السعر (من داخل البطاقة)
                price = ""
                price_tag = card.find('div', class_='product__price')
                if price_tag:
                    match = re.search(r'(\d[\d\s]*\.\d{2})', price_tag.text)
                    if match:
                        price = match.group(1).replace(' ', '')
                if not price:
                    # البحث في النص الكامل للبطاقة
                    match = re.search(r'(\d[\d\s]*\.\d{2})', card.get_text())
                    if match:
                        price = match.group(1).replace(' ', '')
                
                # استخراج الصورة
                img_tag = card.find('img', class_='product__thumb-image')
                img_url = img_tag['src'] if img_tag else ""
                
                all_products.append({
                    "sku": sku,
                    "name": name,
                    "price": price,
                    "image_url": img_url
                })
        
        time.sleep(1) # تأخير بسيط بين الصفحات
        
    except Exception as e:
        print(f"❌ خطأ في الصفحة {page_num}: {e}")

# إزالة التكرار
seen = set()
unique_products = []
for prod in all_products:
    if prod["sku"] not in seen:
        seen.add(prod["sku"])
        unique_products.append(prod)

print(f"\n✅ تم جمع {len(unique_products)} منتجاً.")

# حفظ النتائج
with open("final_products.json", "w", encoding="utf-8") as f:
    json.dump(unique_products, f, ensure_ascii=False, indent=2)

print("💾 تم الحفظ في final_products.json")

# طباعة أول 5 منتجات كعينة
print("\n📋 عينة من المنتجات:")
for prod in unique_products[:5]:
    print(f"  - {prod['name']} | {prod['sku']} | {prod['price']} DZD")
