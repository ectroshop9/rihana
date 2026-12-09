import requests
from bs4 import BeautifulSoup
import re

cookies = {
    "XSRF-TOKEN": "eyJpdiI6InhCMjhyVDdHS1BWOFNwcEZHUkQxRGc9PSIsInZhbHVlIjoiWGFQaTl5SzdNQWI2UGZ0VkwwamhybG4yaHl2RENHdDRuekZXejZwcnBUNkcraWNjbzVkaHY0WXd4S3FjU0wzRUp4ekp0ay8rNDhrU09WWlUxSDliOFc2eDBQaGVkTlFZbWtLbCtjYTdYY3FsVmJ5QUQ2RUZIY1VTNHFqNlNkRm4iLCJtYWMiOiIwYTdkNGIyMTg2ZWZhYWVhMDFjY2ZlODA0OGVlN2U5YTNjZmVlYTBkOGM2MjAwMDVlMDgwNjI1OGE4YjIwM2IwIn0%3D",
    "ultimatedz_session": "eyJpdiI6Ill3bjRVNUlvZFJLaGlPMVZGSE92SVE9PSIsInZhbHVlIjoidTk0Y3JOQWFEMHZuMVJvYWtYVU53Y1ZtSXVRdzJWb0Z2V2NURGJ6VEJ1TS9TMThSVDJZZmk3S1NzenZzSTBUWTU5bXo3MkJQdUVuUkQyMC9GWGlyZ3gySGRLbGFRdXBhZCtDbUc5TldHNFBqVExYaVBaWm4xa0c2OVZGRXZTR2EiLCJtYWMiOiIzYjFlY2FkMDUyMDJiZTQwY2NmNWFiNWY2YzcyZGI0YmYzNzBiYTdkM2JjNjIxNWM2ZjY3MzRlY2E1MjcwZGJmIn0%3D"
}

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

url = "https://ultimatedz.com/products"
response = requests.get(url, headers=headers, cookies=cookies)
soup = BeautifulSoup(response.text, 'html.parser')

print("🔍 البحث عن التصنيفات...")

# البحث عن أي رابط يحتوي على كلمة category أو filter
category_links = soup.find_all('a', href=re.compile(r'category|filter|cat='))
if category_links:
    print("✅ تم العثور على روابط التصنيفات:")
    for link in category_links:
        print(f"  - {link.text.strip()} (الرابط: {link['href']})")
else:
    print("⚠️ لم يتم العثور على روابط تصنيفات مباشرة. سأبحث عن النص فقط:")
    # البحث عن أي عنصر يحتوي على كلمة "Catégories"
    cat_elements = soup.find_all(string=re.compile(r'Catégories', re.I))
    for el in cat_elements:
        print(f"  - وجدت: {el.strip()}")
        # طباعة العنصر الأب لرؤية الروابط المحيطة به
        print(el.parent.prettify()[:500])
