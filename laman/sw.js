// Simpan permainan untuk dimainkan tanpa internet. alat/bina.ts mengisi VERSI dan FAIL, jadi tiada apa perlu ditukar di sini.
const VERSI = 'pecut-__VERSI__';
const FAIL = __FAIL__;
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(VERSI)
      .then((c) => c.addAll(FAIL.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((n) => n.startsWith('pecut-') && n !== VERSI).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // papan skor sentiasa terus ke rangkaian
  const tetap = /\/(fon|icons)\/|\/app-\w+\.js$/.test(u.pathname); // kandungan tidak pernah berubah bagi versi ini
  e.respondWith(
    (async () => {
      const c = await caches.open(VERSI),
        ada = await c.match(e.request, { ignoreSearch: true });
      if (ada && tetap) return ada;
      const baru = fetch(e.request, { cache: 'no-cache' }).then((r) => {
        if (r.ok) c.put(u.origin + u.pathname, r.clone());
        return r;
      });
      if (!ada) return baru;
      baru.catch(() => {}); // rangkaian dahulu; guna simpanan jika tiada talian atau terlalu perlahan
      return Promise.race([baru.then((r) => (r.ok ? r : ada)), new Promise((ok) => setTimeout(ok, 2500, ada))]).catch(() => ada);
    })(),
  );
});
