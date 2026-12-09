from playwright.sync_api import sync_playwright

url = "https://ultimatedz.com/products/SKU-0802"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(3000)

    # طباعة أول 5000 حرف من HTML الكامل للصفحة
    html = page.content()
    print(html[:5000])
    
    browser.close()
