/* غيّر الرقم ده كل ما تحدّث أي ملف في الموقع */
const CACHE_VERSION = 'v2';
const CACHE_NAME = 'aghani-' + CACHE_VERSION;

/* كل الملفات اللي لازم تتخزن أول مرة (مسارات نسبية عشان تشتغل في أي مجلد فرعي) */
const PRECACHE = [
  './',
  './index.html',
  './eq.js',
  './eq.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
  /* لو ضفت ملفات (style.css, app.js, صور, خطوط) ضيفها هنا */
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('aghani-') && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* دعم Range Requests (للصوت): نقص الملف المخزّن ونرجّع 206 */
async function rangeResponse(request, cached) {
  const header = request.headers.get('range');
  const m = /bytes=(\d*)-(\d*)/.exec(header || '');
  if (!m) return cached;
  const buf = await cached.arrayBuffer();
  const size = buf.byteLength;
  let start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req.url, { ignoreSearch: req.mode === 'navigate' });

    if (req.headers.has('range')) {
      if (cached) return rangeResponse(req, cached);
      return fetch(req);
    }
    if (cached) return cached;

    try {
      const res = await fetch(req);
      if (res && res.status === 200 && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        const fallback = await cache.match('./index.html') || await cache.match('./');
        if (fallback) return fallback;
      }
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
