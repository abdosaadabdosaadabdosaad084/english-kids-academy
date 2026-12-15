/* Ghazal service worker - v42
   بيخزن هيكل التطبيق (الصفحة + المانيفست + الأيقونات) عشان يفتح من غير نت بعد أول زيارة.
   v52: قسم قواعد النطق (٨ فيديوهات في /videos/pron/) - والفيديوهات دي كمان مش داخلة الكاش.
   v52d: النسخة النهائية لدروس النطق (صوت عبدالله المستنسخ) - الكاش اتغير عشان توصل.
   v52e: فيديو الحروف الإنجليزية بقى بصوت عبدالله المستنسخ (٤٩ ثانية) - الكاش اتغير عشان يوصل.
   v45: صف كابيتال + صف سمول + أرقام، والحرف كبير على الشاشة + تتبع الحروف + مايك المساعد + فيديوهات وريلز + الفيديو بيحمّل وقت التشغيل بس - والكاش اتغير اسمه عشان النسخة الجديدة تنزل.
   الفيديوهات نفسها (/videos/) مش داخلة الكاش خالص - بتيجي من النت على طول عشان التطبيق يفضل صغير. */
const CACHE = 'ghazal-v42-25';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-180.png'
];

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

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  /* v39: الفيديوهات مش بتتخزن في الكاش - الطلب بيروح للنت على طول (واللي مش متوصل بالنت بياخد رسالة جوه التطبيق) */
  if (url.pathname.indexOf('/videos/') === 0) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(function (resp) {
          if (resp.ok) {
            const copy = resp.clone();
            e.waitUntil(caches.open(CACHE).then(function (c) { return c.put('/index.html', copy); }).catch(function () {}));
          }
          return resp;
        })
        .catch(function () {
          return caches.match('/index.html').then(function (r) {
            return r || caches.match('/');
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
