from playwright.sync_api import sync_playwright
import re

url = "https://ultimatedz.com/products/SKU-0802"

with sync_playwright() as p:
    print(f"⏳ جارٍ فتح المتصفح وسحب: {url}")
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    
    # الانتظار حتى تحميل الصفحة بالكامل
    page.goto(url, wait_until="networkidle")
    
    # انتظار إضافي للتأكد من تحميل العناصر الديناميكية
    page.wait_for_timeout(3000) 
    
    # الحصول على النص الكامل للصفحة
    body_text = page.locator("body").inner_text()
    
    # 1. اسم المنتج: البحث عن أول سطر طويل (أكثر من 10 أحرف) لا يحتوي على كلمات مثل Menu
    lines = [l.strip() for l in body_text.split('\n') if l.strip()]
    name = "غير معروف"
    for line in lines:
        if len(line) > 10 and "Menu" not in line and "Rechercher" not in line and "Ultimate" not in line and "Nouveau" not in line:
            name = line
            break
            
    # 2. السعر: البحث عن أرقام تحتوي على نقطة عشرية
    price_matches = re.findall(r'(\d[\d\s]*\.\d{2})', body_text)
    price = price_matches[0].replace(' ', '').strip() if price_matches else "غير معروف"
    
    # 3. SKU
    sku_match = re.search(r'SKU-[\w]+', body_text)
    sku = sku_match.group(0) if sku_match else "غير معروف"
    
    print("\n✅ تم استخراج البيانات:")
    print(f"📌 الاسم: {name}")
    print(f"🔢 SKU: {sku}")
    print(f"💰 السعر: {price} DZD")
    
    # طباعة أول 20 سطراً من النص لمساعدتنا في التشخيص
    print("\n🔍 أول 20 سطراً من النص:")
    for l in lines[:20]:
        print(f"  - {l}")

    browser.close()
