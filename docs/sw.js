// Cho phép mở app khi mất mạng. File có mã băm trong tên thì lấy từ bộ nhớ đệm, còn lại ưu tiên bản mới trên mạng.
const CACHE = 'so-nha-minh-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const save = (res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  };
  if (url.pathname.includes('/assets/')) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save)));
  else e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
