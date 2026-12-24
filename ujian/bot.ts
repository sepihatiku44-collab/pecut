// Ujian dalam pelayar sebenar: bot memandu, melawan bos dan polis, membeli-belah, dan bermain tanpa internet.
// Jalankan `npm run bina` dahulu. Semua nombor rawak berbiji tetap, jadi keputusan sama setiap kali selagi kod tidak berubah.
import { readFileSync } from 'node:fs';
import { type Server, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { type Page, chromium } from 'playwright';
import type { Dbg } from '../src/main.ts';

/** Fungsi yang dipasang oleh ujian ini ke dalam halaman. */
interface Ujian {
  dbg: Dbg;
  biji(n: number): void;
  bot(nitro: boolean): void;
}

const dist = join(import.meta.dirname, '../dist');
const JENIS: Record<string, string> = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
let gagal = 0;
const semak = (nama: string, ok: boolean, butiran = '') => {
  console.log(`${ok ? '  ok  ' : 'GAGAL '} ${nama}${butiran ? `  (${butiran})` : ''}`);
  if (!ok) gagal++;
};

const layan = (): Promise<Server> =>
  new Promise((siap) => {
    const s = createServer((q, r) => {
      const jalan = (q.url ?? '/').split('?')[0];
      try {
        const isi = readFileSync(join(dist, jalan === '/' ? 'index.html' : jalan));
        r.setHeader('content-type', JENIS[extname(jalan === '/' ? '.html' : jalan)] ?? 'text/html');
        r.end(isi);
      } catch {
        r.statusCode = 404;
        r.end();
      }
    }).listen(0, () => siap(s));
  });

const pelayan = await layan(),
  url = `http://localhost:${(pelayan.address() as AddressInfo).port}/`;
const pelayar = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const ralat: string[] = [];
const pantau = (p: Page) => {
  p.on('pageerror', (e) => ralat.push(e.message));
  p.on('response', (r) => r.status() >= 400 && ralat.push(`${r.status()} ${r.url()}`));
};

// ---------------------------------------------------------------- permainan
const konteks = await pelayar.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block' });
const hal = await konteks.newPage();
pantau(hal);
await hal.addInitScript(() => {
  window.requestAnimationFrame = () => 0; // masa hanya bergerak apabila ujian memanggil step()
  (window as unknown as Ujian).biji = (n) => {
    let s = n;
    Math.random = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  localStorage['pecut-v1'] ??= JSON.stringify({ coins: 1000, best: 1, masuk: { hari: '2000-01-01', kali: 5 } });
});
await hal.goto(url + '?debug');
await hal.waitForFunction('window.ready', null, { timeout: 120_000 });

await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { G, P, pool, laneX, move, boost } = w.dbg;
  /** Masa (saat) sebelum sesuatu tiba di lorong l. */
  const bebas = (l: number) => {
    let t = 9;
    for (const c of pool) {
      if (!c.on || c.fly) continue;
      const xs = c.toss ? [laneX(c.lane)] : c.turn ? [laneX(c.lane), laneX(c.turn.to)] : [c.x],
        h = c.f.len / 2 + 2.3;
      if (c.z - h > 0 || !xs.some((x) => Math.abs(x - laneX(l)) < 1.9)) continue;
      t = Math.min(t, Math.max(-1, (-c.z - h) / (c.still ? G.v : G.v - 9)));
    }
    const menyerang = (P.st === 'hunt' && P.cd < 0.6) || P.st === 'ram';
    if (menyerang && P.z < 4 && Math.abs(laneX(P.lane) - laneX(l)) < 1.9) t = Math.min(t, Math.max(0, -P.z / 40));
    return t;
  };
  w.bot = (nitro) => {
    if (Math.abs(G.x - laneX(G.lane)) < 0.5) {
      const kini = bebas(G.lane);
      if (kini < 1.6) {
        let pilih = G.lane,
          masa = kini;
        for (const l of [G.lane - 1, G.lane + 1]) {
          if (l < 0 || l > 3) continue;
          const a = bebas(l);
          if (a > 0.35 && a > masa + 0.05) [pilih, masa] = [l, a];
        }
        if (pilih === G.lane && kini < 1.2)
          for (const s of [-1, 1]) {
            const l = G.lane + s;
            if (l + s >= 0 && l + s <= 3 && bebas(l) > 0.4 && bebas(l + s) > 1.5) pilih = l;
          }
        if (pilih !== G.lane) move(pilih - G.lane);
      }
    }
    if (nitro && G.energy >= 100) boost();
  };
});

const pusingan = await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { G, start, step } = w.dbg,
    o: { hidup: boolean; jarak: number; nan: boolean }[] = [];
  for (let i = 0; i < 24; i++) {
    w.biji(100 + i);
    start();
    for (let n = 0; n < 60 * 75 && G.mode === 'play'; n++) {
      step(1 / 60);
      w.bot(i % 2 === 1);
    }
    o.push({ hidup: G.mode === 'play', jarak: Math.round(G.dist), nan: ![G.x, G.v, G.score, G.energy].every(Number.isFinite) });
  }
  return o;
});
const hidup = pusingan.filter((p) => p.hidup).length;
semak('Trafik dan kerja jalan boleh dielak', hidup >= 17, `bot bertahan 75 saat dalam ${hidup}/24 pusingan`);
semak('Tiada nombor rosak', !pusingan.some((p) => p.nan));

const bos = await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { B, G, start, step } = w.dbg,
    o: string[] = [];
  for (let i = 0; i < 24; i++) {
    w.biji(500 + i);
    start();
    Object.assign(G, { dist: 4950, t: 60 + (i % 3) * 40, v: 45, copAt: 1e9, workAt: 1e9 });
    B.n = i % 3;
    let n = 0;
    while (G.mode === 'play' && B.st !== 'mati' && n++ < 60 * 90) {
      step(1 / 60);
      w.bot(i % 2 === 1);
    }
    o.push(B.st === 'mati' ? 'tewas' : G.mode === 'play' ? 'tersekat' : 'kalah');
  }
  return o;
});
const kira = (l: string[], k: string) => l.filter((q) => q === k).length;
semak('Bos sentiasa berkesudahan', kira(bos, 'tersekat') === 0);
semak('Bos boleh ditewaskan', kira(bos, 'tewas') >= 18, `${kira(bos, 'tewas')}/24 pertarungan`);

const polis = await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { G, P, start, step } = w.dbg,
    o: string[] = [];
  for (let i = 0; i < 24; i++) {
    w.biji(900 + i);
    start();
    Object.assign(G, { dist: 2400, t: 40, copAt: 0, workAt: 1e9 });
    let n = 0,
      mula = false;
    while (G.mode === 'play' && n++ < 60 * 60) {
      step(1 / 60);
      w.bot(false);
      if (P.st !== 'off') mula = true;
      else if (mula) break;
    }
    o.push(G.mode !== 'play' ? 'kalah' : P.st === 'off' && mula ? 'lepas' : 'tersekat');
  }
  return o;
});
semak('Kejaran polis sentiasa berkesudahan', kira(polis, 'tersekat') === 0);
semak('Polis boleh dielak', kira(polis, 'lepas') >= 18, `${kira(polis, 'lepas')}/24 kejaran`);

const kereta = await hal.evaluate(() => {
  const { CARS, browse, draw, rig } = (window as unknown as Ujian).dbg;
  return CARS.map((c, i) => {
    if (i) browse(1);
    draw(0.016);
    let segi = 0;
    rig.traverse((o) => {
      const g = (o as { geometry?: { index: { count: number } | null; attributes: { position: { count: number } } } }).geometry;
      if (g) segi += (g.index?.count ?? g.attributes.position.count) / 3;
    });
    return { nama: c.name, segi: Math.round(segi) };
  });
});
semak(
  'Semua kereta boleh dibina dan dilukis',
  kereta.every((k) => k.segi > 5_000 && k.segi < 60_000),
  `${kereta.length} kereta, paling berat ${Math.max(...kereta.map((k) => k.segi)).toLocaleString('en')} segi tiga`,
);

// ---------------------------------------------------------------- skrin
const simpanan = () => hal.evaluate(() => structuredClone((window as unknown as Ujian).dbg.save));
await hal.evaluate(() => {
  const { G, finish } = (window as unknown as Ujian).dbg;
  G.mode = 'dead';
  finish();
});
await hal.click('#home');
semak('Ganjaran harian ditawarkan', await hal.isVisible('#ambil'));
const sebelum = (await simpanan()).coins;
await hal.click('#ambil');
semak('Ganjaran harian dibayar', (await simpanan()).coins > sebelum && !(await hal.isVisible('#ambil')));
await hal.click('#tutup');

await hal.click('#semua');
await hal.click('#grid [data-i="11"]');
await hal.click('#buy');
semak('Belian perlu disahkan', !(await simpanan()).cars.includes(11));
await hal.click('#buy');
semak('Kereta dibeli selepas disahkan', (await simpanan()).cars.includes(11));

for (const q of ['low', 'medium', 'high', 'auto'] as const) {
  await hal.click('#tetapan');
  await hal.click(`[data-q=${q}]`);
  await hal.click('#tutup');
  await hal.evaluate(() => (window as unknown as Ujian).dbg.draw(0.016));
}
semak('Semua tahap grafik boleh dilukis', (await simpanan()).set.q === 'auto');

const beban = await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { G, draw, finish, grafik, renderer, rig, save, start, step } = w.dbg,
    adegan = rig.parent!;
  /** Bahan dan keterlihatan setiap objek, untuk memastikan neon memulangkan semuanya. */
  const cap = () => {
    const o: string[] = [];
    adegan.traverse((q) => o.push(`${q.id}:${q.visible}:${(q as { material?: { uuid: string } }).material?.uuid ?? ''}`));
    return o.join();
  };
  w.biji(42);
  start();
  Object.assign(G, { dist: 1400 * 4 + 200, t: 110, copAt: 1e9, workAt: 1e9, bossAt: 1e9 });
  let paling = 0;
  for (let n = 0; n < 900; n++) {
    G.safe = 9;
    step(1 / 60);
    if (n % 60 === 59) {
      draw(1 / 60);
      paling = Math.max(paling, renderer.info.render.calls);
    }
  }
  draw(0);
  const asal = cap();
  save.set.q = 'high';
  grafik();
  draw(0);
  const pulih = cap() === asal && renderer.getRenderTarget() === null && renderer.autoClear;
  save.set.q = 'auto';
  grafik();
  G.mode = 'dead';
  finish();
  return { paling, pulih };
});
semak('Beban lukisan dalam trafik padat', beban.paling <= 48, `paling banyak ${beban.paling} arahan lukis, had 48`);
semak('Neon tidak mengubah adegan asal', beban.pulih);
await hal.click('#home');

// papan skor: pelayan tiruan, supaya ujian tidak menulis ke pangkalan data sebenar
const rekod = new Map([['lain', { id: 'lain', nama: 'Siti', skor: 999_999, kereta: 'Pulse' }]]);
const hantaran: { p_kunci: string; p_nama: string; p_skor: number; p_kereta: string }[] = [];
await konteks.route('**/rest/v1/rpc/*', async (r) => {
  const q = r.request(),
    kepala = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: kepala });
  const isi = q.postDataJSON();
  if (q.url().endsWith('speed_teratas'))
    return r.fulfill({ headers: kepala, json: [...rekod.values()].sort((a, b) => b.skor - a.skor) });
  hantaran.push(isi);
  rekod.set('saya', { id: 'saya', nama: isi.p_nama, skor: isi.p_skor, kereta: isi.p_kereta });
  return r.fulfill({ headers: kepala, json: [{ id: 'saya', kedudukan: 2 }] });
});
await hal.click('#papan');
await hal.waitForSelector('#nama');
semak('Papan skor tidak menghantar apa-apa sebelum pemain menyertai', hantaran.length === 0);
await hal.fill('#nama', 'Ali <3');
await hal.click('#borang button');
await hal.waitForSelector('.saya');
if (process.env.GAMBAR) await hal.screenshot({ path: process.env.GAMBAR });
semak(
  'Skor dihantar selepas menyertai',
  hantaran.length === 1 &&
    hantaran[0].p_nama === 'Ali 3' &&
    Number.isInteger(hantaran[0].p_skor) &&
    (await hal.textContent('#tempat')) === 'Your rank: #2',
);
await hal.click('#tutup');
await hal.evaluate(() => {
  const { G, finish, save, start } = (window as unknown as Ujian).dbg;
  start();
  G.score = save.best + 5000;
  G.mode = 'dead';
  finish();
});
await hal.waitForTimeout(300);
semak(
  'Rekod baharu dihantar sendiri dengan kunci yang sama',
  hantaran.length === 2 && hantaran[1].p_kunci === hantaran[0].p_kunci,
);
await hal.click('#home');

await hal.click('#play');
await hal.click('#pause');
await hal.click('#resume');
const kiraan = await hal.evaluate(() => {
  const { G, frame } = (window as unknown as Ujian).dbg,
    t = performance.now(),
    jarak = G.dist,
    dilihat = new Set<string>();
  let bergerak = false;
  for (let i = 1; i < 60 && G.mode === 'count'; i++) {
    frame(t + i * 50);
    if (G.mode === 'count') {
      dilihat.add(document.querySelector('#count')?.textContent ?? '');
      bergerak ||= G.dist !== jarak;
    }
  }
  return { urutan: [...dilihat].join(''), bergerak, mode: G.mode as string };
});
semak('Kiraan 3-2-1 selepas jeda', kiraan.urutan === '321' && !kiraan.bergerak && kiraan.mode === 'play', kiraan.urutan);
await konteks.close();

// ---------------------------------------------------------------- tanpa internet
const luar = await pelayar.newContext({ viewport: { width: 360, height: 640 } }),
  hal2 = await luar.newPage();
pantau(hal2);
await hal2.goto(url);
await hal2.waitForFunction('window.ready', null, { timeout: 120_000 });
await hal2.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60_000 });
await new Promise((siap) => {
  pelayan.close(siap);
  pelayan.closeAllConnections();
});
await hal2.reload({ waitUntil: 'commit' });
semak(
  'Boleh dimainkan tanpa internet',
  await hal2.waitForFunction('window.ready', null, { timeout: 120_000 }).then(
    () => true,
    () => false,
  ),
);
semak('Tiada ralat dalam pelayar', ralat.length === 0, ralat.slice(0, 3).join(' | '));

await pelayar.close();
console.log(gagal ? `\n${gagal} ujian gagal` : '\nSemua ujian lulus');
process.exit(gagal ? 1 : 0);
