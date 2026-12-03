const V = 'f1-v5.1', C = 'flousi-' + V; // ارفع V مع VER في index.html عند كل إصدار
const D = 'flousi-data'; // بيانات السوق: من الشبكة أولاً، والنسخة المحفوظة عند انقطاع الإنترنت (الحالة تُحسب في التطبيق فلا يُعرض القديم كحالي)
const F = ['./', './index.html', './core.js', './engine.js', './logic.js', './stocks.js', './plan.js', './store.js', './backup.js', './selftest.js', './selftest2.js', './theme.js', './nabd.js', './pulse.js', './disc.js', './mind.js', './advisor.js', './decide.js', './selftest3.js', './app.js', './ui-kit.js', './ui-base.js', './ui-home.js', './ui-nabd.js', './ui-insights.js', './ui-help-settings.js', './ui-features.js', './tab-wallet.js', './wallet-items.js', './tab-ops.js', './tab-home.js', './tab-insights.js', './ui-coach.js', './ui-ask.js', './ui-alerts.js', './ui-boot.js', './register.js', './manifest.webmanifest', './apple-touch-icon.png', './icon-512.png', './art/royal-l.svg', './art/royal-d.svg', './art/dinar-l.svg', './art/dinar-d.svg', './art/emerald-l.svg', './art/emerald-d.svg', './art/crystal-l.svg', './art/crystal-d.svg', './art/babylon-l.svg', './art/babylon-d.svg', './art/engraved-l.svg', './art/engraved-d.svg'];
const FT = 'flousi-fonts'; // خطوط العناوين: تُنزَّل عند أول استعمال لثيمها ثم تبقى محفوظة
// reload: يتجاوز مخزن المتصفح المؤقت فلا يُخزَّن ملف قديم. لا بيانات للمستخدم هنا إطلاقاً (هي في IndexedDB).
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('flousi-') && x !== C && x !== D && x !== FT).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).pathname.includes('/data/')) { e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(D).then(x => x.put(e.request.url.split('?')[0], c)); } return r; }).catch(() => caches.match(e.request.url.split('?')[0]).then(r => r || new Response('{}', { status: 503 })))); return; }
  if (new URL(e.request.url).pathname.includes('/fonts/')) { e.respondWith(caches.open(FT).then(c => c.match(e.request).then(r => r || fetch(e.request).then(x => { if (x.ok) c.put(e.request, x.clone()); return x; })))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('./index.html'))));
});
