/* Ghazal service worker - v42
   v42-26: المسارات بقت نسبية (start_url / scope / الأيقونات / sw.js) عشان التطبيق يشتغل
   على GitHub Pages اللي جوه /english-kids-academy/ وكمان على Vercel من الجذر.
   الأول كان كله بمسار مطلق "/" وده كان بيخلي المانيفست والأيقونات والـ sw تروح لصفحة
   "Site not found" على Pages، فالتثبيت مكنش بيكتمل والتطبيق مش بيظهر.
   كمان: التنقل بقى network-first بمهلة ٦ ثواني و fallback من الكاش أو شاشة بسيطة،
   فمفيش شاشة بيضا على نت ضعيف.
   الفيديوهات (/videos/) مش داخلة الكاش خالص - بتيجي من النت على طول عشان التطبيق يفضل صغير. */
const CACHE = 'ghazal-v71';
const OFFLINE_URL = 'index.html';
const ASSETS = [
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon-180.png'
];

const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Ghazal</title></head>' +
  '<body style="margin:0;background:#0f0e2e;color:#facc15;font-family:sans-serif;font-weight:900;' +
  'text-align:center;padding:35vh 24px 0;font-size:20px;line-height:1.7">' +
  'محتاجين نت مرة واحدة عشان التطبيق يفتح<br><span style="color:#fff;font-size:16px;font-weight:700">' +
  'شغّل النت وافتح التطبيق تاني</span></body></html>';

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) {
        return Promise.all(ASSETS.map(function (u) {
          return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function withTimeout(promise, ms) {
  return new Promise(function (resolve, reject) {
    const t = setTimeout(function () { reject(new Error('timeout')); }, ms);
    promise.then(function (v) { clearTimeout(t); resolve(v); },
                 function (e) { clearTimeout(t); reject(e); });
  });
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  /* الفيديوهات مش بتتخزن في الكاش - الطلب بيروح للنت على طول */
  if (url.pathname.indexOf('/videos/') !== -1) return;
  /* ملف الـ APK مش بيتخزن ومش بيتعترض - عشان أي نسخة جديدة توصلكم على طول */
  if (/\.apk$/i.test(url.pathname)) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(CACHE).then(function (c) {
        return withTimeout(fetch(req), 6000)
          .then(function (resp) {
            if (resp && resp.ok) {
              c.put(OFFLINE_URL, resp.clone()).catch(function () {});
              return resp;
            }
            throw new Error('bad response');
          })
          .catch(function () {
            return c.match(OFFLINE_URL)
              .then(function (r) { return r || c.match('./'); })
              .then(function (r) {
                return r || new Response(OFFLINE_HTML, {
                  status: 200,
                  headers: { 'Content-Type': 'text/html; charset=utf-8' }
                });
              });
          });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (resp) {
        if (resp && resp.ok && resp.type === 'basic') {
          const copy = resp.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return resp;
      });
    })
  );
});
