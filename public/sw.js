// Service Worker لتخزين الصفحات (Offline Capability)
const CACHE_NAME = 'rihana-cache-v1';
const OFFLINE_URL = '/';

// 1. التثبيت: تخزين الصفحة الرئيسية
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([OFFLINE_URL]);
    })
  );
  self.skipWaiting();
});

// 2. التفعيل: مسح الكاش القديم
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// 3. الاعتراض: محاولة جلب الصفحة من الشبكة، وإذا فشلت (لا يوجد إنترنت)، اجلبها من الكاش
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match(OFFLINE_URL);
      })
    );
  }
});
