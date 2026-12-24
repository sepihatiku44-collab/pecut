// Mod drift: selekoh, fizik gelincir, markah berantai dan pagar.
// Jalan kekal lurus dalam simulasi; selekoh menolak kereta ke luar, dan pelorek melengkungkan dunia mengikutnya.
import { sound } from '../bunyi.ts';
import { rosakkan } from '../kereta/rosak.ts';
import { CARS } from '../kereta/senarai.ts';
import { asapTayar, burst } from '../paparan/kesan.ts';
import { acak } from '../teras/acak.ts';
import { getar } from '../teras/getar.ts';
import { D, G, papar } from '../teras/keadaan.ts';
import { atur, clamp, laneX, lerp, smoothstep } from '../teras/util.ts';
import { toast } from '../ui/skrin.ts';
import { FLEET, letak } from './trafik.ts';

/** Kereta menyentuh pagar pada jarak ini dari tengah jalan. */
export const TEPI = 6.7;
const LICIN = 0.24, // tolakan keluar selekoh penuh, sebagai pecahan kelajuan
  GELINCIR = 0.42, // gerakan sisi pada sudut penuh
  SUDUT = 0.78; // sudut drift paling besar, radian
export const COMBO_MAX = 10;

/** Kelengkungan jalan pada jarak s: -1 kiri penuh, 1 kanan penuh. */
export function selekoh(s: number) {
  for (const b of D.selekoh) {
    if (s < b.mula || s > b.mula + b.panjang) continue;
    return b.c * smoothstep(s - b.mula, 0, 38) * smoothstep(b.mula + b.panjang - s, 0, 38);
  }
  return 0;
}
/** Selekoh yang sedang dilalui atau yang seterusnya. */
export const selekohDepan = () => D.selekoh.find((b) => b.mula + b.panjang - 25 > G.dist);
function tambahSelekoh() {
  const akhir = D.selekoh[D.selekoh.length - 1],
    susah = clamp(G.dist / 3500, 0, 1),
    lurus = lerp(34, 12, susah) + acak() * 22,
    arah = akhir ? (acak() < 0.72 ? -Math.sign(akhir.c) : Math.sign(akhir.c)) : acak() < 0.5 ? -1 : 1;
  D.selekoh.push({
    mula: akhir ? akhir.mula + akhir.panjang + lurus : 70,
    panjang: 125 + acak() * 110,
    c: arah * (lerp(0.5, 0.78, susah) + acak() * 0.2),
  });
}
export function driftMula() {
  atur(D, {
    arah: 0,
    sudut: 0,
    rantai: 0,
    combo: 1,
    sela: 0,
    paling: 0,
    selekoh: [],
    terakhir: 0,
    tepiT: 0,
    kiraan: 0,
    kereta: 420,
  });
  for (let i = 0; i < 4; i++) tambahSelekoh();
}
/** Simpan rantai ke dalam skor. */
function simpanRantai() {
  const n = Math.round(D.rantai * D.combo);
  if (n >= 200) {
    G.score += n;
    G.coins += Math.floor(n / 240);
    D.paling = Math.max(D.paling, n);
    toast(D.combo >= 6 ? 'Insane drift!' : D.combo >= 3 ? 'Great drift!' : 'Drift!', `+${n.toLocaleString('en-MY')}`);
    sound.near();
  }
  atur(D, { rantai: 0, combo: 1, terakhir: 0 });
}
export const driftTamat = simpanRantai;
/** Touge berakhir dengan perlanggaran: separuh rantai yang belum disimpan masih dikira. */
export const driftHempas = () => {
  D.rantai *= 0.5;
  simpanRantai();
};

/** Satu langkah. Pulangkan true jika kereta terhempas (Touge sahaja). */
export function driftStep(dt: number): boolean {
  while (D.selekoh[0].mula + D.selekoh[0].panjang < G.dist - 20) {
    D.selekoh.shift();
    tambahSelekoh();
  }
  const c = selekoh(G.dist),
    lincah = CARS[papar.viewing].grip,
    sasar = D.arah * SUDUT;
  D.sudut += (sasar - D.sudut) * Math.min(1, dt * (D.arah ? 2.7 : 4.2) * (0.75 + lincah * 0.25));
  // di dalam selekoh, kereta yang drift memeluk pagar dalam dan tidak menembusinya
  const dalam = Math.sign(D.sudut) === Math.sign(c) && Math.abs(c) > 0.2;
  let sisi = Math.sin(D.sudut) * GELINCIR;
  if (dalam) {
    const baki = clamp((TEPI - 0.35 - G.x * Math.sign(c)) / 3, 0, 1);
    sisi = lerp(c * LICIN, sisi, Math.sign(sisi - c * LICIN) === Math.sign(c) ? baki : 1);
  }
  const mahu = G.v * (sisi - c * LICIN);
  G.vx += (mahu - G.vx) * Math.min(1, dt * 5);
  G.x += G.vx * dt;

  const a = Math.abs(D.sudut),
    drift = a > 0.24 && dalam;
  D.tepiT = Math.max(0, D.tepiT - dt);
  if (drift) {
    D.sela = 0;
    // setiap selekoh baharu dalam rantai yang sama menaikkan combo
    const b = D.selekoh.find((q) => G.dist >= q.mula && G.dist <= q.mula + q.panjang);
    if (b && b.mula !== D.terakhir) {
      if (D.terakhir) D.combo = Math.min(COMBO_MAX, D.combo + 1);
      D.terakhir = b.mula;
      D.kiraan++;
    }
    const rapat = TEPI - Math.abs(G.x) < 1.1;
    if (rapat && !D.tepiT) {
      D.tepiT = 2.5;
      D.rantai += 250;
      toast('Wall tap!', '+250');
      getar(25);
    }
    D.rantai += (a / SUDUT) * G.v * 4 * dt * (rapat ? 1.6 : 1) * (G.boost > 0 ? 2 : 1);
    if (G.boost <= 0) G.energy = Math.min(100, G.energy + dt * 9);
  } else if (D.rantai && (D.sela += dt) > 2.7) simpanRantai();
  asapTayar(dt, a > 0.2 ? a / SUDUT : 0);

  if (Math.abs(G.x) > TEPI) {
    const s = Math.sign(G.x);
    G.x = s * TEPI;
    if (G.safe <= 0 && G.boost <= 0) {
      burst(G.x + s, 0.8, -1, 40, '#ffc060', 16);
      if (G.shield) {
        G.shield = 0; // rantai selamat
        G.safe = 1.2;
        toast('Shield broken');
        sound.smash();
      } else if (G.jenis === 'touge') return true;
      else {
        atur(D, { rantai: 0, combo: 1, terakhir: 0 });
        rosakkan();
        G.masa = Math.max(0.01, G.masa - 4);
        G.safe = 1.4;
        G.v *= 0.6;
        toast('Crash!', '-4 s');
        sound.crash();
      }
      papar.shake = 0.9;
      getar([80, 40, 120]);
    }
    G.vx = -s * 5;
    D.sudut *= 0.3;
  }
  // Touge: sesekali sebuah kereta perlahan di hadapan
  if (G.jenis === 'touge' && G.dist > D.kereta) {
    const l = Math.floor(acak() * 4),
      f = FLEET.sedan[Math.floor(acak() * 6)];
    letak(f, l, laneX(l), -190);
    D.kereta = G.dist + lerp(430, 230, clamp(G.dist / 6000, 0, 1)) + acak() * 120;
  }
  return false;
}
/** Kelajuan sasaran. */
export const driftLaju = () =>
  (G.jenis === 'touge' ? lerp(27, 41, 1 - Math.exp(-G.t / 80)) : 33) * (0.88 + CARS[papar.viewing].speed * 0.12);
