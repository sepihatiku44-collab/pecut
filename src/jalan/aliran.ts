// Aliran pusingan: mula, jeda, tamat, sambung dan kembali ke garaj.
import { sound } from '../bunyi.ts';
import { bosOff } from './bos.ts';
import { reset } from './peraturan.ts';
import { copOff } from './polis.ts';
import { hide, pool } from './trafik.ts';
import { CARS } from '../kereta/senarai.ts';
import { eye } from '../paparan/lukis.ts';
import { B, G, HARGA, papar } from '../teras/keadaan.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, LANE, atur, clamp, num } from '../teras/util.ts';
import { garage } from '../ui/garaj.ts';
import { tawarHarian } from '../ui/harian.ts';
import { adaPapan, hantarSkor } from '../ui/papan.ts';
import { show, toast } from '../ui/skrin.ts';

export function start() {
  sound.wake();
  reset();
  G.mode = 'play';
  show('hud');
  eye.set(G.x, 2.6, 6);
  toast(save.best ? 'Go!' : 'Swipe to dodge');
}
export function finish() {
  G.mode = 'over';
  const trial = !save.cars.includes(papar.viewing),
    s = Math.floor(G.score),
    best = !trial && s > save.best;
  if (!trial) {
    save.coins += G.coins - G.banked;
    G.banked = G.coins;
  }
  if (best) save.best = s;
  store();
  garage();
  $('overT').textContent = best ? 'New record!' : 'Crashed!';
  $('total').textContent = num(s);
  $('sum').innerHTML = [
    ['Distance', num(G.dist) + ' m'],
    ['Coins', trial ? 'Test drive only' : '+' + num(G.coins)],
    ['Near misses', G.nearN],
    ['Smashes', G.smashN],
    ['Best', num(save.best)],
  ]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
    .join('');
  $('revive').hidden = trial || G.revived || save.coins < HARGA;
  $('revive').innerHTML = `Continue <i class="dot"></i>${HARGA}`;
  if (adaPapan && best && save.nama) hantarSkor(save.nama, save.best, CARS[papar.viewing].name).catch(() => {});
  show('over');
}
/** Sambung pusingan sekali sahaja dengan membayar syiling. */
export function revive() {
  if (G.mode !== 'over' || G.revived || save.coins < HARGA || !save.cars.includes(papar.viewing)) return;
  save.coins -= HARGA;
  store();
  sound.wake();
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
