import requests
from bs4 import BeautifulSoup
import re

url = "https://ultimatedz.com/products"
headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
}

try:
    print("⏳ جارٍ الاتصال بالموقع...")
    response = requests.get(url, headers=headers, timeout=15)
    response.raise_for_status()
    
    html_content = response.text
    
    # البحث عن جميع أكواد SKU في الصفحة
    sku_matches = re.findall(r'SKU-\d+', html_content)
    
    if sku_matches:
        print(f"✅ تم العثور على {len(sku_matches)} كود SKU في الصفحة.")
        print(f"🔍 عينة: {sku_matches[:5]}")
        
        # محاولة استخراج السعر المرتبط بكل SKU (بالبحث عن النص القريب)
        soup = BeautifulSoup(html_content, 'html.parser')
        text_content = soup.get_text()
        
        # البحث عن نمط السعر (أرقام متبوعة بنقطة عشرية)
        prices = re.findall(r'(\d{1,3}(?: \d{3})*\.\d{2})', text_content)
        if prices:
            print(f"💰 تم العثور على {len(prices)} سعر محتمل.")
            print(f"🔍 عينة أسعار: {prices[:5]}")
        else:
            print("⚠️ لم يتم العثور على أسعار واضحة.")
            
        # محاولة إيجاد روابط المنتجات
        links = soup.find_all('a', href=True)
        product_links = [l['href'] for l in links if 'products' in l['href'] or 'product' in l['href']]
        if product_links:
            print(f"🔗 تم العثور على {len(product_links)} رابط منتج محتمل.")
            print(f"🔍 عينة روابط: {product_links[:5]}")
        else:
            print("⚠️ لم يتم العثور على روابط منتجات.")
            
    else:
        print("❌ لم يتم العثور على أي SKU في الصفحة. قد تكون المنتجات تُحمّل عبر JavaScript.")

except Exception as e:
    print(f"❌ حدث خطأ: {e}")
