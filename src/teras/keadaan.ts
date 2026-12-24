// Keadaan permainan yang dikongsi: G = pusingan semasa, P = polis, B = bos, papar = paparan.
import type { JenisPusingan, Kebolehan, Kereta, KeadaanBos, KeadaanPolis, Mod, Mutu, NaikTaraf, NamaMutu } from './jenis.ts';
import { CARS } from '../kereta/senarai.ts';
import { save } from './simpanan.ts';

// kesan setiap tahap naik taraf
export const NITRO = (l: number) => 3 + l * 0.6;
export const MAGNET = (l: number) => 7 + l * 1.5;
export const BONUS = (l: number) => 1 + l * 0.2;
export const G = {
  mode: 'menu' as Mod,
  jenis: 'biasa' as JenisPusingan,
  /** Time Attack: saat yang tinggal. */
  masa: 0,
  habis: false,
  /** Langkah tutorial: 0 tiada, 1 kemudi, 2 nitro, 3 near miss. */
  tutor: 0,
  tutorN: 0,
  tutorT: 0,
  coinN: 0,
  shieldAt: 0,
  t: 0,
  dist: 0,
  score: 0,
  coins: 0,
  lane: 1,
  x: 0,
  vx: 0,
  v: 0,
  energy: 0,
  boost: 0,
  magnet: 0,
  shield: 0,
  safe: 0,
  combo: 0,
  comboT: 0,
  theme: 0,
  nearN: 0,
  smashN: 0,
  row: 0,
  path: 1,
  prevPath: 1,
  gift: 0,
  roll: 0,
  spin: 0,
  dbl: 0,
  slow: 0,
  wait: 0,
  workAt: 0,
  copAt: 0,
  revived: false,
  banked: 0,
  /** Baris trafik yang masih di hadapan, terdekat dahulu. */
  rows: [] as { z: number; end: number; lane: number }[],
  uid: 0,
  /** Jarak dilalui dalam langkah terakhir. */
  go: 0,
  dead: 0,
  impact: 0,
  count: 0,
  bossAt: 0,
  magnetMax: 0,
  kmQ: 0,
  squat: 0,
  warned: false,
};
// polis: off → call → enter → hunt → ram → (enter | off)
export const P = { st: 'off' as KeadaanPolis, t: 0, x: 0, z: 0, lane: 0, n: 0, cd: 0, near: false };
// bos: off → call → enter → fight → mati
export const B = { st: 'off' as KeadaanBos, hp: 0, n: 0, x: 0, z: 0, lane: 1, cd: 0, t: 0, inv: 0, sisi: 1 };
/** Keadaan mod drift. */
export const D = {
  /** Jari yang ditahan: -1 kiri, 1 kanan. */
  arah: 0,
  sudut: 0,
  rantai: 0,
  combo: 1,
  /** Saat sejak drift terakhir. */
  sela: 0,
  /** Rantai terbaik pusingan ini. */
  paling: 0,
  /** Selekoh terakhir yang dikira, dan bilangan selekoh yang di-drift. */
  terakhir: 0,
  kiraan: 0,
  tepiT: 0,
  kereta: 0,
  selekoh: [] as { mula: number; panjang: number; c: number }[],
};
export const modDrift = () => G.jenis === 'drift' || G.jenis === 'touge';
/** Mod yang tamat apabila masa habis. */
export const bermasa = () => G.jenis === 'masa' || G.jenis === 'drift';
// kelajuan masa, harga sambung
export const SLOW = 0.6;
export const HARGA = 200;
// kelajuan trafik (m/s), lebar perlanggaran
export const FLOW = 9;
export const HIT_X = 1.72;
/** Tahap grafik. nisbah = had ketajaman piksel; auto bermula tinggi dan menurunkan ketajaman sendiri jika telefon tidak sempat. */
export const MUTU: Record<NamaMutu, Mutu> = {
  auto: { nisbah: 2, zarah: 1, asap: true, hujan: 700, kilat: true, cahaya: true, neon: false },
  low: { nisbah: 0.8, zarah: 0.35, asap: false, hujan: 220, kilat: false, cahaya: false, neon: false },
  medium: { nisbah: 1.25, zarah: 0.7, asap: true, hujan: 450, kilat: true, cahaya: false, neon: false },
  high: { nisbah: 2, zarah: 1, asap: true, hujan: 700, kilat: true, cahaya: true, neon: true },
};
/** Keadaan paparan: bukan sebahagian daripada peraturan permainan. */
export const papar = {
  cur: null as Kereta | null,
  viewing: 0,
  mutu: MUTU.auto,
  ratio: Math.min(devicePixelRatio || 1, 2),
  clock: 0,
  shake: 0,
  nosP: 0,
  nosT: 9,
  last: 0,
};
/** Kereta yang sedang dipaparkan. */
export const kereta = () => {
  if (!papar.cur) throw new Error('Kereta belum dipilih');
  return papar.cur;
};
export const cruise = (t: number) => (25 + 33 * (1 - Math.exp(-t / 95))) * CARS[papar.viewing].speed;
/** Tahap naik taraf yang berkuat kuasa. Cabaran harian adil: tiada naik taraf. */
export const aras = (k: NaikTaraf) => (G.jenis === 'harian' ? 0 : save.up[k]);
export const khas = (k: Kebolehan) => CARS[papar.viewing].khas[0] === k;
/** Masa yang menentukan kesukaran. Cabaran harian mengira dari jarak, supaya jalannya sama untuk semua. */
export const masaReka = () => (G.jenis === 'harian' ? G.dist / 48 : G.t);
export const comboT = () => (khas('combo') ? 6 : 4);
export const nosTime = () => NITRO(aras('nitro')) * CARS[papar.viewing].nos;
