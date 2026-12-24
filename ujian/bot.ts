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
  p.on('console', (m) => /Content.Security.Policy/i.test(m.text()) && ralat.push(m.text()));
  p.on(
    'response',
    (r) => r.status() >= 400 && !/speed_tukar_nama$|grant_type=password/.test(r.url()) && ralat.push(`${r.status()} ${r.url()}`),
  );
};

// ---------------------------------------------------------------- permainan
const konteks = await pelayar.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block' });
await konteks.route('**/rest/v1/rpc/*', (r) => r.abort());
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
await hal.waitForFunction(() => window.ready, null, { timeout: 120_000 });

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

// alat ganti
await hal.evaluate(() => ((window as unknown as Ujian).dbg.save.coins += 5000));
await hal.click('[data-t=alat]');
await hal.click('#alat [data-k=sayap]');
await hal.click('.pilihan [data-i="4"]');
const belumBeli = (await simpanan()).alat.sayap === 0;
await hal.click('.pilihan [data-i="4"]');
semak('Alat ganti dibeli selepas disahkan, kemudian dipasang', belumBeli && (await simpanan()).alat.sayap === 4);
await hal.click('#tutup');
await hal.click('#alat [data-k=jalur]');
for (const i of [2, 3, 4, 5]) for (let n = 0; n < 2; n++) await hal.click(`.pilihan [data-i="${i}"]`);
await hal.click('#tutup');
const dibina = await hal.evaluate(() => {
  const { CARS, browse, draw, save } = (window as unknown as Ujian).dbg;
  let n = 0;
  for (let rim = 0; rim < 5; rim++) {
    save.alat = { rim, sayap: rim, jalur: rim + 1 };
    for (const _ of CARS) {
      browse(1);
      draw(0.016);
      n++;
    }
  }
  save.alat = { rim: 0, sayap: 0, jalur: 0 };
  browse(0);
  return n;
});
semak('Semua alat ganti boleh dipasang pada semua kereta', dibina === 65);

// mod
const mod = await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { G, papar, pool, save, start, step, finish, toMenu } = w.dbg,
    jalan = (biji: number, nitro: boolean) => {
      w.biji(biji);
      start('harian');
      const o: string[] = [];
      let akhir = 0;
      for (let n = 0; n < 60 * 25; n++) {
        G.safe = 9;
        step(1 / 60);
        w.bot(nitro);
        for (const c of pool)
          if (c.on && c.id > akhir) {
            akhir = c.id;
            o.push(c.f.kind + c.lane);
          }
      }
      return o.slice(0, 40).join();
    },
    kereta = papar.viewing;
  const sama = jalan(1, false) === jalan(2, true);
  G.mode = 'dead';
  finish();
  const harian = save.cabaran?.skor ?? 0;
  toMenu();
  const pulih = papar.viewing === kereta;
  const masa: number[] = [];
  for (let i = 0; i < 6; i++) {
    w.biji(i);
    start('masa');
    let n = 0;
    while (!G.habis && n++ < 60 * 400) {
      step(1 / 60);
      if (i % 2) w.bot(true);
    }
    masa.push(G.habis ? Math.round(G.t) : -1);
    finish();
  }
  toMenu();
  return { sama, harian, pulih, masa, bestMasa: save.bestMasa };
});
semak('Cabaran harian memberi trafik yang sama kepada semua', mod.sama);
semak('Cabaran harian disimpan dan kereta garaj dipulangkan', mod.harian > 0 && mod.pulih);
semak(
  'Time Attack sentiasa berakhir kerana masa',
  mod.masa.every((t) => t > 10 && t < 300) && mod.bestMasa > 0,
  `${mod.masa.join(', ')} saat`,
);

const drift = await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { D, G, finish, save, selekoh, start, step, toMenu } = w.dbg,
    /** Pemandu ringkas: drift mengikut selekoh, betulkan kedudukan di jalan lurus. */
    pandu = () => {
      const c = selekoh(G.dist + G.v * 0.25),
        x = G.x + G.vx * 0.35;
      D.arah = Math.abs(c) > 0.25 ? (x * Math.sign(c) < 4.6 ? Math.sign(c) : 0) : Math.abs(x) > 2.5 ? -Math.sign(x) : 0;
    },
    lari = (jenis: 'drift' | 'touge', biji: number, bot: boolean) => {
      w.biji(biji);
      start(jenis);
      let combo = 1;
      for (let n = 0; n < 60 * 240 && G.mode === 'play'; n++) {
        if (bot) pandu();
        step(1 / 60);
        combo = Math.max(combo, D.combo);
      }
      const o = {
        t: Math.round(G.t),
        habis: G.habis,
        combo,
        skor: Math.round(G.score),
        nan: ![G.x, G.vx, G.score, D.sudut].every(Number.isFinite),
        tamat: G.mode !== 'play',
      };
      D.arah = 0;
      finish();
      return o;
    },
    o = {
      masa: [1, 2, 3, 4, 5, 6].map((b) => lari('drift', b, true)),
      touge: [1, 2, 3, 4, 5, 6].map((b) => lari('touge', b, true)),
      diam: [1, 2, 3].map((b) => lari('touge', b, false)),
      rekod: [save.bestDrift, save.bestTouge],
    };
  toMenu();
  return o;
});
const semuaDrift = [...drift.masa, ...drift.touge];
semak(
  'Drift 60 saat berakhir kerana masa dan memberi markah',
  drift.masa.every((q) => q.habis && q.t <= 61 && q.skor > 500),
  drift.masa.map((q) => q.skor).join(', '),
);
semak(
  'Combo drift boleh disambung antara selekoh',
  Math.max(...semuaDrift.map((q) => q.combo)) >= 4,
  `combo paling tinggi x${Math.max(...semuaDrift.map((q) => q.combo))}`,
);
semak(
  'Touge boleh dimainkan, dan pemain yang diam terlanggar',
  drift.touge.filter((q) => q.t >= 25).length >= 3 && drift.diam.every((q) => q.tamat && q.t < 20),
  `bot ${drift.touge.map((q) => q.t).join(', ')} saat; diam ${drift.diam.map((q) => q.t).join(', ')} saat`,
);
semak(
  'Rekod drift disimpan tanpa nombor rosak',
  drift.rekod.every((r) => r > 0) && drift.touge.every((q) => q.skor > 0) && !semuaDrift.some((q) => q.nan),
);

const tutor = await hal.evaluate(() => {
  const w = window as unknown as Ujian,
    { G, boost, hud, move, save, start, step, toMenu } = w.dbg,
    best = save.best,
    o: number[] = [];
  save.best = 0;
  save.tutor = false;
  start();
  const lari = (s: number) => {
    for (let n = 0; n < 60 * s; n++) step(1 / 60);
    hud();
    o.push(G.tutor);
  };
  lari(5);
  move(1);
  move(-1);
  lari(1);
  boost();
  lari(1);
  for (let n = 0; n < 60 * 14; n++) {
    G.safe = 9;
    step(1 / 60);
  }
  o.push(G.tutor);
  save.best = best;
  const siap = !!save.tutor;
  toMenu();
  return { urutan: o.join(''), siap };
});
semak('Tutorial berjalan mengikut langkah', tutor.urutan === '1230' && tutor.siap, tutor.urutan);

const rosak = await hal.evaluate(() => {
  const { G, draw, kad, papar, reset, start } = (window as unknown as Ujian).dbg,
    x = () => {
      let m = -9;
      for (const c of papar.cur!.car.children) {
        const p = (c as unknown as { geometry?: { attributes: { position: { array: ArrayLike<number> } } } }).geometry?.attributes
          .position.array;
        if (p) for (let i = 0; i < p.length; i += 3) m = Math.max(m, p[i]);
      }
      return m;
    };
  const baharu = x();
  start('masa');
  (window as unknown as Ujian).dbg.die();
  draw(0.016);
  const kemik = x();
  reset();
  const pulih = x();
  G.score = 1234;
  const k = kad(),
    d = k.getContext('2d')!.getImageData(540, 560, 1, 1).data;
  (window as unknown as Ujian).dbg.toMenu();
  return { baharu, kemik, pulih, kad: k.width === 1080 && d[3] === 255 };
});
semak('Kereta kemik selepas langgar dan dibaiki semula', rosak.kemik < rosak.baharu - 0.05 && rosak.pulih === rosak.baharu);
semak('Kad kongsi boleh dilukis', rosak.kad);

// papan skor: pelayan tiruan, supaya ujian tidak menulis ke pangkalan data sebenar
interface Hantaran {
  p_kunci: string;
  p_nama: string;
  p_skor: number;
  p_tiket: string;
  p_masa: number;
  p_hari: string | null;
}
const rekod = new Map([['lain', { id: 'lain', nama: 'Siti', skor: 999_999, kereta: 'Pulse' }]]);
const hantaran: Hantaran[] = [];
const main = (jenis: 'biasa' | 'harian', skor: number) =>
  hal.evaluate(
    ([jenis, skor]) => {
      const { G, finish, start, step, toMenu } = (window as unknown as Ujian).dbg;
      start(jenis as 'biasa');
      for (let n = 0; n < 120; n++) step(1 / 60);
      G.score = skor as number;
      G.mode = 'dead';
      finish();
      toMenu();
    },
    [jenis, skor] as const,
  );
await main('biasa', 5000);
semak('Skor tanpa tiket pelayan tidak disimpan untuk papan', await hal.evaluate(() => !localStorage['pecut-papan']));
let tiketDiminta = 0;
await konteks.unroute('**/rest/v1/rpc/*');
await konteks.route('**/rest/v1/rpc/*', async (r) => {
  const q = r.request(),
    kepala = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: kepala });
  const isi = q.postDataJSON(),
    ke = q.url().split('/').pop();
  if (ke === 'speed_mula') {
    tiketDiminta++;
    return r.fulfill({ headers: kepala, json: '1700000000.' + 'a'.repeat(32) });
  }
  if (ke === 'speed_teratas') return r.fulfill({ headers: kepala, json: [...rekod.values()].sort((a, b) => b.skor - a.skor) });
  if (ke === 'speed_teratas_harian') return r.fulfill({ headers: kepala, json: [] });
  if (ke === 'speed_tukar_nama')
    return isi.p_nama === 'Lucah'
      ? r.fulfill({ status: 400, headers: kepala, json: { code: '22023', message: 'nama_ditolak' } })
      : r.fulfill({ headers: kepala, json: isi.p_nama });
  hantaran.push(isi);
  if (isi.p_hari === null) rekod.set('saya', { id: 'saya', nama: isi.p_nama, skor: isi.p_skor, kereta: isi.p_kereta });
  return r.fulfill({ headers: kepala, json: [{ id: 'saya', kedudukan: 2 }] });
});
await main('biasa', 100); // meminta tiket
await hal.waitForTimeout(300);
await main('biasa', 7000);
await hal.waitForTimeout(300);
semak('Tiada skor dihantar sebelum pemain menyertai', hantaran.length === 0 && tiketDiminta === 1);
await hal.click('#papan');
await hal.waitForSelector('#nama');
await hal.fill('#nama', 'Lucah');
await hal.click('#borang button');
await hal.waitForFunction(() => document.querySelector('#status')?.textContent?.includes('not allowed'), null, { polling: 50 });
semak('Nama yang ditolak pelayan tidak disimpan', !(await simpanan()).nama && hantaran.length === 0);
await hal.fill('#nama', 'Ali <3');
await hal.click('#borang button');
await hal.waitForSelector('.saya');
if (process.env.GAMBAR) await hal.screenshot({ path: process.env.GAMBAR });
semak(
  'Skor bertiket dihantar selepas menyertai',
  hantaran.length === 1 &&
    hantaran[0].p_nama === 'Ali 3' &&
    hantaran[0].p_skor === 7000 &&
    hantaran[0].p_tiket.length === 43 &&
    hantaran[0].p_masa === 2 &&
    (await hal.textContent('#tempat')) === 'Your rank: #2',
);
await hal.click('[data-h="1"]');
await hal.waitForFunction(() => document.querySelector('#pB')?.textContent?.includes('Nobody'), null, { polling: 50 });
await hal.click('#tutup');
await main('harian', 9000);
await hal.waitForTimeout(300);
semak(
  'Skor cabaran harian dihantar dengan harinya dan kunci yang sama',
  hantaran.length === 2 && /^\d{4}-\d\d-\d\d$/.test(hantaran[1].p_hari ?? '') && hantaran[1].p_kunci === hantaran[0].p_kunci,
);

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

// ---------------------------------------------------------------- akaun
const awan: { baris: { data: { save: { coins: number; cars: number[] } }; versi: number } | null } = { baris: null };
let pwBaharu = '';
const telefon = async (isi: object) => {
  const k = await pelayar.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block' });
  await k.route('**/*.supabase.co/**', async (r) => {
    const q = r.request(),
      h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
      jawab = (json: unknown, status = 200) => r.fulfill({ status, headers: h, json });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
    const u = q.url();
    if (u.includes('grant_type=password'))
      return q.postDataJSON().password === 'betul-123'
        ? jawab({ access_token: 'tok', refresh_token: 'seg', expires_in: 3600, user: { id: 'u1', email: 'ali@contoh.my' } })
        : jawab({ error_code: 'invalid_credentials' }, 400);
    if (u.endsWith('/auth/v1/user') && q.method() === 'PUT') pwBaharu = q.postDataJSON().password;
    if (u.includes('/speed_simpanan')) return jawab(awan.baris ? [awan.baris] : []);
    if (u.endsWith('/speed_simpan')) {
      const b = q.postDataJSON();
      if (b.p_versi !== (awan.baris?.versi ?? 0)) return jawab(0);
      awan.baris = { data: b.p_data, versi: b.p_versi + 1 };
      return jawab(awan.baris.versi);
    }
    return jawab({});
  });
  const p = await k.newPage();
  pantau(p);
  await p.addInitScript((isi) => {
    localStorage['pecut-v1'] ??= JSON.stringify({ masuk: { hari: '2999-01-01', kali: 1 }, best: 1, ...isi });
  }, isi);
  await p.goto(url + '?debug&akaun');
  await p.waitForFunction(() => window.ready, null, { timeout: 120_000 });
  return p;
};
const masuk = async (p: Page, pw: string) => {
  await p.click('#tetapan');
  await p.click('#akBuka');
  await p.fill('#akEmail', 'ali@contoh.my');
  await p.fill('#akPw', pw);
  await p.click('#akBorang button');
};
const milik = (p: Page) =>
  p.evaluate(() => {
    const { save } = (window as unknown as Ujian).dbg;
    return `${save.coins}:${save.cars.join()}`;
  });
const [satu, dua] = [await telefon({ coins: 700, cars: [0, 4] }), await telefon({ coins: 50, cars: [0, 11] })];
await masuk(satu, 'salah');
await satu.waitForFunction(() => document.querySelector('#akStatus')?.textContent === 'Wrong email or password.');
await satu.fill('#akPw', 'betul-123');
await satu.click('#akBorang button');
await satu.waitForSelector('[data-a=keluar]');
if (process.env.GAMBAR) await satu.screenshot({ path: process.env.GAMBAR + '-akaun.png' });
semak('Log masuk menyimpan kemajuan ke akaun', awan.baris?.data.save.coins === 700);
semak('Password tidak disimpan dalam pelayar', !(await satu.evaluate(() => JSON.stringify(localStorage))).includes('betul-123'));
await masuk(dua, 'betul-123');
await dua.waitForSelector('[data-a=keluar]');
semak('Telefon kedua mendapat kemajuan yang sama', (await milik(dua)) === '700:0,4,11', await milik(dua));
await satu.click('[data-a=kini]');
await satu.waitForFunction(() => document.querySelector('#akStatus')?.textContent === 'Saved.');
semak('Telefon pertama menerima kereta telefon kedua', (await milik(satu)) === '700:0,4,11', await milik(satu));
await satu.click('[data-a=pw]');
await satu.fill('#akLama', 'salah');
await satu.fill('#akPw', 'baharu-456');
await satu.click('#akBorang button');
await satu.waitForFunction(() => document.querySelector('#akStatus')?.textContent === 'Wrong email or password.');
const ditolak = pwBaharu === '';
await satu.fill('#akLama', 'betul-123');
await satu.click('#akBorang button');
await satu.waitForFunction(() => document.querySelector('#akStatus')?.textContent === 'Password changed.');
semak('Tukar password memerlukan password lama', ditolak && pwBaharu === 'baharu-456');
await satu.click('[data-a=keluar]');
await satu.waitForFunction(() => document.querySelector('#pT')?.textContent === 'Logged out');
semak('Log keluar mengosongkan telefon tetapi bukan akaun', (await milik(satu)) === '0:0' && awan.baris?.data.save.coins === 700);
await satu.context().close();
await dua.context().close();

// ---------------------------------------------------------------- tanpa internet
const luar = await pelayar.newContext({ viewport: { width: 360, height: 640 } }),
  hal2 = await luar.newPage();
await luar.route('**/rest/v1/rpc/*', (r) => r.abort());
pantau(hal2);
await hal2.goto(url);
await hal2.waitForFunction(() => window.ready, null, { timeout: 120_000 });
await hal2.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60_000 });
await new Promise((siap) => {
  pelayan.close(siap);
  pelayan.closeAllConnections();
});
await hal2.reload({ waitUntil: 'commit' });
semak(
  'Boleh dimainkan tanpa internet',
  await hal2
    .waitForFunction(() => window.ready, null, { timeout: 120_000 })
    .then(
      () => true,
      () => false,
    ),
);
semak('Tiada ralat dalam pelayar', ralat.length === 0, ralat.slice(0, 3).join(' | '));

await pelayar.close();
console.log(gagal ? `\n${gagal} ujian gagal` : '\nSemua ujian lulus');
process.exit(gagal ? 1 : 0);
