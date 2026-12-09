import requests
from bs4 import BeautifulSoup
import re

url = "https://ultimatedz.com/products/SKU-0802"

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
}

try:
    print(f"⏳ جارٍ سحب: {url}")
    response = requests.get(url, headers=headers, timeout=15)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, 'html.parser')

    # 1. استخراج الاسم (كما نجحنا سابقاً)
    text_content = soup.get_text()
    name = "غير معروف"
    lines = [line.strip() for line in text_content.split('\n') if line.strip()]
    for i, line in enumerate(lines):
        if "Nouveau produit" in line and i + 1 < len(lines):
            name = lines[i+1]
            break

    # 2. استخراج السعر (البحث عن أي رقم يحتوي على نقطة عشرية)
    # نبحث عن النمط: أرقام، ثم مسافة (اختيارية)، ثم أرقام، ثم . ثم رقمين
    price_matches = re.findall(r'(\d[\d\s]*\.\d{2})', text_content)
    # إذا وجدنا أكثر من سعر، نأخذ الأول (لأنه عادة السعر الرئيسي)
    price = price_matches[0].replace(' ', '').strip() if price_matches else "غير معروف"

    # 3. استخراج SKU
    sku_match = re.search(r'SKU-[\w]+', text_content)
    sku = sku_match.group(0) if sku_match else "غير معروف"

    # 4. استخراج الصورة
    img_tag = soup.find('img', src=re.compile(r'images/products'))
    img_url = img_tag['src'] if img_tag else "لا توجد صورة"
    if img_url and img_url.startswith('/'):
        img_url = "https://ultimatedz.com" + img_url

    print("\n✅ تم استخراج البيانات بنجاح:")
    print(f"📌 الاسم: {name}")
    print(f"🔢 SKU: {sku}")
    print(f"💰 السعر: {price} DZD")
    print(f"🖼️ الصورة: {img_url}")

    # طباعة أول 5 أسعار تم العثور عليها للمساعدة في التشخيص
    if price_matches:
        print(f"\n🔍 جميع الأسعار المكتشفة: {price_matches[:5]}")
    else:
        print("\n⚠️ لم يتم العثور على أي نمط سعر. قد يكون السعر في عنصر HTML مخفي.")

except Exception as e:
    print(f"❌ حدث خطأ: {e}")
