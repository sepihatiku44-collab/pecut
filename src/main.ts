// Titik mula: gelung bingkai dan permulaan permainan.
import { sound } from './bunyi.ts';
import { finish, kiraan, pause, revive, start, toMenu } from './jalan/aliran.ts';
import { coins, gifts } from './jalan/barang.ts';
import { bos } from './jalan/bos.ts';
import { selekoh } from './jalan/drift.ts';
import { boost, die, move, reset, step } from './jalan/peraturan.ts';
import { BLOCK, FLEET, pool, spawnWorks } from './jalan/trafik.ts';
import { rosakkan } from './kereta/rosak.ts';
import { CARS } from './kereta/senarai.ts';
import { garageCars, seat } from './kereta/pemain.ts';
import { THEMES, now, toll } from './paparan/dunia.ts';
import { draw, eye, look } from './paparan/lukis.ts';
import { camera, renderer, resize, rig } from './paparan/pemapar.ts';
import { D, MUTU, B, G, P, SLOW, cruise, papar } from './teras/keadaan.ts';
import { hariIni } from './teras/misi.ts';
import { save } from './teras/simpanan.ts';
import { $, clamp, laneX } from './teras/util.ts';
import { browse } from './ui/garaj.ts';
import { harian, statusHarian } from './ui/harian.ts';
import { papan } from './ui/panel.ts';
import './ui/kawalan.ts';
import { mulaAkaun } from './ui/akaun.ts';
import './ui/mod.ts';
import './ui/bengkel.ts';
import { kad } from './ui/kongsi.ts';
import { tiketPusingan } from './ui/papan.ts';
import { hud } from './ui/skrin.ts';
import { grafik, guna } from './ui/tetapan.ts';

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol))
  navigator.serviceWorker.register('sw.js').catch(() => {});
declare global {
  interface Window {
    ready?: boolean;
    /** Hanya dengan ?debug: digunakan oleh ujian/bot.ts. */
    dbg?: Dbg;
  }
}
let slow = 0;
function frame(t: number) {
  const raw = (t - papar.last) / 1000;
  papar.last = t;
  let dt = clamp(raw, 0, 0.05),
    sim = G.mode === 'dead' ? dt * (G.dead < 0.35 ? 0.35 : 1) : G.slow > 0 ? dt * SLOW : dt;
  G.go = 0;
  if (G.mode === 'count') {
    kiraan(clamp(raw, 0, 0.1));
    hud();
  }
  if (G.mode === 'play' || G.mode === 'dead') {
    let go = 0;
    for (let n = Math.ceil(sim / 0.017), i = 0; i < n; i++) {
      step(sim / n);
      go += G.go;
    }
    G.go = go;
    hud();
    if (G.mode === 'dead' && G.dead > 1.5) finish();
  }
  sound.engine(G.v, G.mode === 'play');
  sound.music(G.mode === 'play');
  if (G.mode !== 'pause') draw(dt);
  if (raw > 0.024 && raw < 0.1 && G.mode === 'play') {
    if (++slow > 50 && papar.ratio > 1 && papar.mutu === MUTU.auto) {
      papar.ratio = Math.max(1, papar.ratio - 0.25);
      renderer.setPixelRatio(papar.ratio);
      resize();
      slow = 0;
    }
  } else slow = Math.max(0, slow - 0.5); // turunkan resolusi jika telefon tidak sempat
}
guna();
grafik();
papar.viewing = CARS[save.car] && save.cars.includes(save.car) ? save.car : 0;
seat(papar.viewing);
reset();
toMenu();
tiketPusingan();
void mulaAkaun();
draw(0.05);
papar.last = performance.now();
window.ready = true;
$<HTMLButtonElement>('play').disabled = false;
renderer.setAnimationLoop(frame);
/** Alat pepijat dan ujian: dibuka dengan ?debug. */
const dbg = {
  D,
  selekoh,
  B,
  bos,
  grafik,
  statusHarian,
  harian,
  hariIni,
  frame,
  pause,
  P,
  FLEET,
  BLOCK,
  THEMES,
  toll,
  spawnWorks,
  revive,
  finish,
  hud,
  papan,
  kad,
  papar,
  toMenu,
  die,
  rosakkan,
  now,
  coins,
  CARS,
  garageCars,
  browse,
  look,
  eye,
  camera,
  rig,
  cruise,
  G,
  step,
  move,
  boost,
  start,
  rows: () => G.rows,
  pool,
  renderer,
  reset,
  draw,
  laneX,
  /** Simpanan boleh diganti selepas log masuk, jadi sentiasa baca yang semasa. */
  get save() {
    return save;
  },
  frameOff: () => renderer.setAnimationLoop(null),
  gifts,
};
export type Dbg = typeof dbg;
if (location.search.includes('debug')) window.dbg = dbg;
