// Aliran pusingan: mula, jeda, tamat, sambung dan kembali ke garaj.
import { sound } from '../bunyi.ts';
import { bosOff } from './bos.ts';
import { driftMula, reset } from './peraturan.ts';
import { copOff } from './polis.ts';
import { hide, pool } from './trafik.ts';
import { seat } from '../kereta/pemain.ts';
import { baiki } from '../kereta/rosak.ts';
import { CARS } from '../kereta/senarai.ts';
import { eye } from '../paparan/lukis.ts';
import { semai } from '../teras/acak.ts';
import { bijiCabaran, hariCabaran, keretaCabaran } from '../teras/cabaran.ts';
import type { JenisPusingan } from '../teras/jenis.ts';
import { B, D, G, HARGA, khas, modDrift, papar } from '../teras/keadaan.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, LANE, atur, clamp, num } from '../teras/util.ts';
import { garage } from '../ui/garaj.ts';
import { tawarHarian } from '../ui/harian.ts';
import { catatRekod, segerak, tiketPusingan } from '../ui/papan.ts';
import { show, toast } from '../ui/skrin.ts';

/** Kereta di garaj, untuk dikembalikan selepas cabaran harian. */
let garajAsal: number | null = null;
let hari = '';
let tiket = '';
const kembaliKereta = () => {
  if (garajAsal !== null) papar.viewing = garajAsal;
  garajAsal = null;
};
/** Syiling dibayar untuk kereta sendiri dan cabaran harian, bukan pandu uji. */
const dibayar = () => G.jenis === 'harian' || save.cars.includes(papar.viewing);
export function bayar() {
  if (!dibayar()) return;
  save.coins += G.coins - G.banked;
  G.banked = G.coins;
}
export function start(jenis: JenisPusingan = 'biasa') {
  sound.wake();
  kembaliKereta();
  G.jenis = jenis;
  semai(null);
  if (jenis === 'harian') {
    hari = hariCabaran();
    garajAsal = papar.viewing;
    papar.viewing = keretaCabaran(hari, CARS.length);
    seat(papar.viewing);
    semai(bijiCabaran(hari));
  }
  tiket = tiketPusingan();
  reset();
  if (modDrift()) {
    driftMula();
    G.x = 0;
  }
  if (khas('mula')) G.energy = 100;
  if (khas('perisai')) G.shield = 1;
  if (jenis === 'biasa' && !save.tutor && !save.best) G.tutor = 1;
  G.mode = 'play';
  show('hud');
  eye.set(G.x, 2.6, 6);
  if (!G.tutor)
    toast(
      modDrift()
        ? 'Hold left or right to drift'
        : jenis === 'masa'
          ? '60 seconds!'
          : jenis === 'harian'
            ? CARS[papar.viewing].name
            : 'Go!',
    );
}
/** Tempat rekod setiap mod disimpan. Cabaran harian disimpan bersama harinya. */
const REKOD = { biasa: 'best', masa: 'bestMasa', drift: 'bestDrift', touge: 'bestTouge', harian: null } as const;
export function finish() {
  G.mode = 'over';
  const trial = !dibayar(),
    s = Math.floor(G.score),
    kunci = REKOD[G.jenis],
    lama = kunci ? save[kunci] : save.cabaran?.hari === hari ? save.cabaran.skor : 0,
    best = !trial && s > lama;
  bayar();
  if (best) {
    if (kunci) save[kunci] = s;
    else save.cabaran = { hari, skor: s };
  }
  if (!trial && (G.jenis === 'biasa' || G.jenis === 'harian'))
    catatRekod({
      tiket,
      skor: s,
      kereta: CARS[papar.viewing].name,
      masa: Math.round(G.t * 10) / 10,
      jarak: Math.round(G.dist),
      nyaris: G.nearN,
      rempuh: G.smashN,
      syiling: G.coins,
      hari: G.jenis === 'harian' ? hari : null,
    });
  store();
  garage();
  $('overT').textContent = best ? 'New record!' : G.habis ? "Time's up!" : 'Crashed!';
  $('total').textContent = num(s);
  $('sum').innerHTML = [
    ['Distance', num(G.dist) + ' m'],
    ['Coins', trial ? 'Test drive only' : '+' + num(G.coins)],
    ...(modDrift()
      ? [
          ['Best drift', num(D.paling)],
          ['Corners drifted', D.kiraan],
        ]
      : [
          ['Near misses', G.nearN],
          ['Smashes', G.smashN],
        ]),
    [G.jenis === 'harian' ? 'Best today' : 'Best', num(Math.max(lama, best ? s : 0))],
  ]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
    .join('');
  $('revive').hidden = G.jenis !== 'biasa' || trial || G.revived || save.coins < HARGA;
  $('revive').innerHTML = `Continue <i class="dot"></i>${HARGA}`;
  void segerak(save.nama).catch(() => {});
  show('over');
}
/** Sambung pusingan sekali sahaja dengan membayar syiling. */
export function revive() {
  if (G.mode !== 'over' || G.jenis !== 'biasa' || G.revived || save.coins < HARGA || !save.cars.includes(papar.viewing)) return;
  save.coins -= HARGA;
  store();
  sound.wake();
  baiki();
  for (const c of pool) hide(c);
  G.rows = [];
  copOff();
  if (B.st !== 'off') {
    bosOff();
    G.bossAt = G.dist + 1000;
  }
  G.lane = clamp(Math.round(G.x / LANE + 1.5), 0, 3);
  atur(G, {
    mode: 'count',
    count: KIRA,
    revived: true,
    dead: 0,
    vx: 0,
    v: 18,
    safe: 2.6,
    boost: 0,
    slow: 0,
    combo: 0,
    comboT: 0,
    energy: Math.max(50, G.energy),
    row: -120,
    wait: 0,
    path: G.lane,
    prevPath: G.lane,
    workAt: G.dist + 700,
    copAt: Math.max(G.copAt, G.dist + 900),
    spin: 0,
    roll: 0,
  });
  papar.last = performance.now();
  show('hud');
}
export function toMenu() {
  G.mode = 'menu';
  $('count').hidden = true;
  kembaliKereta();
  G.jenis = 'biasa';
  semai(null);
  reset();
  G.x = 0;
  G.v = 0;
  garage();
  show('menu');
  tawarHarian();
}
// tiga kiraan, 0.7 saat setiap satu
const KIRA = 2.09;
export function pause(on: boolean) {
  if (on && (G.mode === 'play' || G.mode === 'count')) {
    store();
    G.mode = 'pause';
    $('count').hidden = true;
    show('paused');
  } else if (!on && G.mode === 'pause') {
    sound.wake();
    G.mode = 'count';
    G.count = KIRA;
    show('hud');
    papar.last = performance.now();
  }
}
export function kiraan(dt: number) {
  const n = Math.ceil(G.count / 0.7),
    el = $('count');
  if (el.hidden || el.textContent !== String(n)) {
    el.textContent = String(n);
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    sound.tick();
  }
  G.count -= dt;
  if (G.count <= 0) {
    el.hidden = true;
    G.mode = 'play';
    toast('Go!');
  }
}
