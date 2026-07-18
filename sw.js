const CACHE_NAME = 'trend-cache-v3';

// استراتيجية النتوورك أولاً مع حفظ احتياطي فوري لتجنب مشاكل سفاري
self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(k => { if(k !== CACHE_NAME) return caches.delete(k); })
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  // كاش فقط لطلبات الموقع الخاص بنا
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // إذا نجح الاتصال، خذ نسخة للكاش وجددها تلقائياً
        if (response.status === 200) {
          const resClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, resClone));
        }
        return response;
      })
      .catch(() => {
        // إذا انقطع الإنترنت تماماً، ابحث عنها في الكاش مباشرة
        return caches.match(event.request).then(cachedResponse => {
          if (cachedResponse) return cachedResponse;
          
          // حل مشكلة المسار الدائري لسفاري في حال طلب المجلد بدون اسم الملف
          if (event.request.url.endsWith('/') || event.request.url.includes('index.html')) {
            return caches.match('index.html');
          }
        });
      })
  );
});