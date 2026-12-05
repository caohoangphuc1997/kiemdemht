/* BTSmart Hiện trường – lưu sẵn ứng dụng để mở được khi không có mạng */
var CACHE = 'btsmart-ht-0.6.6';
var ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    /* Có mạng: lấy bản mới (chờ tối đa 3 giây); mất mạng hoặc sóng yếu: dùng bản đã lưu */
    /* no-cache: luôn hỏi lại máy chủ, không dùng bản index.html trình duyệt còn giữ trong bộ nhớ đệm HTTP (GitHub Pages giữ tới 10 phút) */
    var net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (resp) {
      if (resp && resp.ok) { var copy = resp.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }); }
      return resp;
    });
    var timeout = new Promise(function (res) { setTimeout(res, 3000); });
    e.respondWith(Promise.race([net.catch(function () { return null; }), timeout]).then(function (resp) {
      return resp || caches.match('./index.html').then(function (c) { return c || net; });
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (r) { return r || fetch(req); }));
});
