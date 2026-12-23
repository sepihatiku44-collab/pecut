// Simpan permainan untuk dimainkan tanpa internet. Tukar VERSI apabila fail dalam vendor/ atau icons/ berubah.
const VERSI = 'pecut-4';
const FAIL = ['./', 'index.html', 'manifest.webmanifest', 'src/main.js', 'src/cars.js', 'src/hatch.js', 'src/hyper.js', 'src/util.js', 'src/misi.js', 'src/papan.js', 'src/config.js', 'vendor/three.module.js', 'vendor/three.core.js', 'vendor/BufferGeometryUtils.js', 'vendor/saira-condensed-latin-600-normal.woff2', 'vendor/saira-extra-condensed-latin-800-normal.woff2', 'icons/192.png', 'icons/512.png', 'icons/180.png', ...Array.from({ length: 13 }, (_, i) => `icons/cars/${i}.webp`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSI).then((c) => c.addAll(FAIL.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('pecut-') && n !== VERSI).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; // papan skor sentiasa terus ke rangkaian
  const tetap = /\/(vendor|icons)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(VERSI), ada = await c.match(e.request, { ignoreSearch: true });
    if (ada && tetap) return ada;
    const baru = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(u.origin + u.pathname, r.clone()); return r; });
    if (!ada) return baru;
    baru.catch(() => {}); // rangkaian dahulu; guna simpanan jika tiada talian atau terlalu perlahan
    return Promise.race([baru.then((r) => (r.ok ? r : ada)), new Promise((ok) => setTimeout(ok, 2500, ada))]).catch(() => ada);
  })());
});
