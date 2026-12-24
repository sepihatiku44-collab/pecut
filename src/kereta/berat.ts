// Kenderaan berat poligon: lori, bas dan lori bos. Hadapan ialah +x semasa dibina; separuh kanan dicerminkan.
import type { Geo, Titik } from '../teras/jenis.ts';
import { V } from '../teras/util.ts';
import { tayar } from './awam.ts';
import { HITAM, LAMPU, MERAH } from './bahagian.ts';
import { Bongkah } from './poligon.ts';

const KELABU = '#2a2d33',
  KROM = '#b9bfc7',
  KACA = '#151b24',
  KUNING = '#ffb21a',
  PLAT = '#f4f4f0';
type Dua = Titik;
/** Kotak dengan tepi atas dan sisi yang diserongkan. */
function peti(b: Bongkah, zon: 'paint' | 'mix', warna: string, [x0, x1]: Dua, [y0, y1]: Dua, w: number, s: number) {
  const p = (x: number, k: number) => [V(x, y0, 0), V(x, y0, w - k), V(x, y1 - s, w - k), V(x, y1 - k, 0)],
    q = (x: number, k: number) => [V(x, y1 - s, 0), V(x, y1 - s, w - k), V(x, y1 - k, w - s - k), V(x, y1 - k, 0)];
  b.bongkah(zon, warna, p(x0, 0), p(x1, 0));
  b.bongkah(zon, warna, q(x0, 0), q(x1, 0));
}
/** Gerbang roda gelap di sisi badan. */
function gerbang(b: Bongkah, x: number, R: number, z: number) {
  const p: Titik[] = Array.from({ length: 9 }, (_, i) => [
    x + Math.cos((i / 8) * Math.PI) * (R + 0.09),
    R + Math.sin((i / 8) * Math.PI) * (R + 0.09),
  ]);
  b.keping('mix', '#0b0c0e', [...p, [x - R - 0.09, 0.42], [x + R + 0.09, 0.42]], z - 0.06, z + 0.006);
}
const cerminBesar = (b: Bongkah, x: number, y: number, z: number) => {
  b.kotak('mix', HITAM, [x - 0.03, x + 0.03], [y + 0.3, y + 0.35], [z - 0.05, z + 0.16]);
  b.bongkah(
    'mix',
    HITAM,
    [
      V(x - 0.06, y - 0.2, z + 0.08),
      V(x - 0.06, y - 0.2, z + 0.24),
      V(x - 0.06, y + 0.36, z + 0.26),
      V(x - 0.06, y + 0.36, z + 0.08),
    ],
    [
      V(x + 0.06, y - 0.12, z + 0.1),
      V(x + 0.05, y - 0.12, z + 0.2),
      V(x + 0.05, y + 0.3, z + 0.21),
      V(x + 0.06, y + 0.3, z + 0.1),
    ],
  );
};
/** Muka condong: keping antara dua ketinggian pada garis hadapan, dengan lebar di bawah dan di atas. */
const mukaSerong = (
  b: Bongkah,
  zon: 'mix' | 'glass' | 'glow',
  warna: string,
  [x0, y0]: Dua,
  [x1, y1]: Dua,
  [z0, z1]: Dua,
  naik = 0.012,
  mula = 0,
) => {
  const n = V(y1 - y0, x0 - x1, 0)
    .normalize()
    .multiplyScalar(naik);
  b.k.poli(
    zon,
    warna,
    [V(x0, y0, mula), V(x0, y0, z0), V(x1, y1, z1), V(x1, y1, mula)].map((p) => p.add(n)),
    n.clone().normalize(),
  );
};

function kabinLori(b: Bongkah, x: number, k: number, w: number, cat: 'paint' | 'mix' = 'paint', warna = '#ffffff') {
  // garis sisi kabin: bampar, gril, cermin depan, bumbung dengan pemesong angin
  const g = (dx: number, y: number): Titik => [x + dx * k, y * k],
    sisi: Titik[] = [g(-2.05, 0.55), g(0, 0.5), g(0.05, 0.8), g(0, 1.42), g(-0.36, 2.42), g(-0.62, 2.58), g(-2.05, 2.62)],
    dalam = w - 0.12;
  b.keping(cat, warna, sisi, 0, dalam);
  // sisi diserong supaya tepinya menangkap cahaya
  sisi.forEach((p, i) => {
    const q = sisi[(i + 1) % sisi.length],
      kecil = ([px, py]: Titik): Titik => [x - k + (px - x + k) * 0.94, 1.5 * k + (py - 1.5 * k) * 0.94],
      [a, c] = [kecil(p), kecil(q)],
      n = V(q[1] - p[1], p[0] - q[0], 0)
        .normalize()
        .add(V(0, 0, 0.8))
        .normalize();
    b.k.poli(cat, warna, [V(p[0], p[1], dalam), V(q[0], q[1], dalam), V(c[0], c[1], w), V(a[0], a[1], w)], n);
  });
  b.k.poli(
    cat,
    warna,
    sisi.map(([px, py]) => V(x - k + (px - x + k) * 0.94, 1.5 * k + (py - 1.5 * k) * 0.94, w)),
    V(0, 0, 1),
  );
  const [a, c] = [g(-0.03, 1.5), g(-0.34, 2.36)];
  mukaSerong(b, 'glass', '#ffffff', a, c, [w - 0.2, w - 0.24]);
  b.keping('glass', '#ffffff', [g(-0.28, 1.5), g(-0.54, 2.3), g(-1.25, 2.3), g(-1.25, 1.5)], w, w + 0.012);
  b.keping('mix', HITAM, [g(-1.34, 0.6), g(-1.36, 0.6), g(-1.36, 2.35), g(-1.34, 2.35)], w, w + 0.006);
  b.kotak('mix', HITAM, [x - 1.25 * k, x - 1.08 * k], [1.3 * k, 1.35 * k], [w, w + 0.03]);
  // gril dan lampu
  mukaSerong(b, 'mix', HITAM, g(0.05, 0.86), g(0.015, 1.3), [w - 0.42, w - 0.46]);
  for (const y of [0.94, 1.04, 1.14, 1.24])
    mukaSerong(b, 'mix', KROM, g(0.045, y), g(0.042, y + 0.03), [w - 0.46, w - 0.46], 0.02);
  mukaSerong(b, 'glow', LAMPU, g(0.045, 0.84), g(0.03, 1.02), [w - 0.1, w - 0.12], 0.016, w - 0.38);
  b.bongkah(
    'mix',
    KELABU,
    [V(x - 0.1, 0.42 * k, 0), V(x - 0.1, 0.42 * k, w), V(x - 0.1, 0.74 * k, w), V(x - 0.1, 0.74 * k, 0)],
    [
      V(x + 0.14 * k, 0.46 * k, 0),
      V(x + 0.05 * k, 0.46 * k, w - 0.05),
      V(x + 0.05 * k, 0.7 * k, w - 0.05),
      V(x + 0.14 * k, 0.7 * k, 0),
    ],
  );
  cerminBesar(b, x - 0.12 * k, 1.75 * k, w);
}

export function lori(cat: string): Geo {
  const b = new Bongkah();
  b.kotak('mix', KELABU, [-3.95, 3.6], [0.62, 0.86], [0, 0.62]);
  kabinLori(b, 4.02, 1, 1.12);
  b.bongkah(
    'paint',
    '#ffffff',
    [V(3.1, 2.6, 0), V(3.1, 2.6, 0.8), V(3.1, 2.63, 0.8), V(3.1, 2.63, 0)],
    [V(2.0, 2.6, 0), V(2.0, 2.6, 0.95), V(2.0, 3.2, 0.95), V(2.0, 3.25, 0)],
  );
  // peti muatan dengan rusuk, jalur warna dan pintu belakang
  peti(b, 'mix', '#efebe2', [-4.02, 1.7], [0.92, 3.45], 1.17, 0.07);
  for (let i = 0; i <= 9; i++) b.kotak('mix', '#d3cec3', [-3.96 + i * 0.62, -3.9 + i * 0.62], [0.95, 3.34], [1.17, 1.19]);
  b.keping('paint', '#ffffff', [[-4.0, 1.3], [1.68, 1.55], [1.68, 2.05], [-4.0, 1.75]], 1.17, 1.182); // prettier-ignore
  b.kotak('mix', KELABU, [-4.05, 1.72], [0.84, 0.95], [0, 1.18]);
  b.kotak('mix', '#d9d4c8', [-4.05, -4.02], [1.0, 3.32], [0.03, 1.08]);
  for (const z of [0.3, 0.8]) {
    b.kotak('mix', '#8f959d', [-4.085, -4.05], [1.0, 3.3], [z, z + 0.035]);
    b.kotak('mix', KELABU, [-4.1, -4.05], [1.7, 1.77], [z - 0.12, z + 0.05]);
  }
  for (const y of [1.25, 2.9]) b.kotak('mix', '#8f959d', [-4.07, -4.05], [y, y + 0.08], [0.9, 1.1]);
  // bampar belakang, lampu dan sepatbor
  b.kotak('mix', KELABU, [-4.1, -3.98], [0.5, 0.66], [0, 1.12]);
  b.kotak('glow', MERAH, [-4.13, -4.09], [0.66, 0.82], [0.72, 1.12]);
  b.kotak('glow', KUNING, [-4.13, -4.09], [0.66, 0.82], [0.58, 0.7]);
  b.kotak('mix', PLAT, [-4.13, -4.09], [0.52, 0.64], [0, 0.24]);
  b.kotak('mix', KROM, [0.15, 1.25], [0.45, 0.85], [0.7, 1.08]); // tangki
  for (const x of [-2.95, -1.95, 3.0]) {
    gerbang(b, x, 0.46, 1.06);
    tayar(b, x, 0.46, 0.34, 1.13);
  }
  b.k.cermin();
  return b.k.satu(cat, KACA).rotateY(Math.PI / 2);
}

export function bas(cat: string): Geo {
  const b = new Bongkah(),
    L = 4.72,
    w = 1.17;
  peti(b, 'paint', '#ffffff', [-L, 4.3], [0.42, 2.95], w, 0.12);
  // hidung: cermin depan condong di atas panel lampu
  const p = (x: number, z: number, y0: number, y1: number) => [V(x, y0, 0), V(x, y0, z), V(x, y1, z), V(x, y1, 0)];
  b.bongkah('paint', '#ffffff', p(4.3, w, 0.42, 1.4), p(L, w - 0.1, 0.46, 1.36));
  b.bongkah('paint', '#ffffff', p(4.3, w, 1.4, 2.9), [
    V(L, 1.36, 0),
    V(L, 1.36, w - 0.1),
    V(4.45, 2.88, w - 0.14),
    V(4.45, 2.9, 0),
  ]);
  mukaSerong(b, 'glass', '#ffffff', [L, 1.42], [4.5, 2.62], [w - 0.16, w - 0.2]);
  mukaSerong(b, 'glow', KUNING, [4.49, 2.68], [4.465, 2.82], [0.6, 0.6], 0.014);
  b.kotak('glow', LAMPU, [L - 0.02, L + 0.02], [0.82, 1.02], [0.62, 1.02]);
  b.kotak('mix', HITAM, [L - 0.02, L + 0.012], [0.5, 0.74], [0, 0.7]);
  // tingkap sisi dengan tiang, pintu di hadapan
  b.keping('mix', HITAM, [[-4.45, 1.55], [4.2, 1.55], [4.1, 2.52], [-4.45, 2.52]], w, w + 0.006); // prettier-ignore
  for (let i = 0; i < 7; i++) b.kotak('glass', '#ffffff', [-4.38 + i * 1.08, -3.42 + i * 1.08], [1.62, 2.46], [w, w + 0.014]);
  b.kotak('mix', HITAM, [3.25, 4.12], [0.55, 2.5], [w, w + 0.01]);
  for (const x of [3.3, 3.72]) b.kotak('glass', '#ffffff', [x, x + 0.36], [0.72, 2.42], [w, w + 0.018]);
  // jalur putih menaik ke belakang, garis panel bagasi
  b.keping('mix', '#ffffff', [[3.2, 1.02], [3.2, 1.2], [-2.6, 1.2], [-L, 1.46], [-L, 1.1], [-2.6, 1.02]], w, w + 0.008); // prettier-ignore
  for (let i = 0; i < 4; i++) b.kotak('mix', KELABU, [-1.7 + i * 0.95, -1.68 + i * 0.95], [0.5, 0.96], [w, w + 0.006]);
  // bumbung: penghawa dingin
  peti(b, 'mix', '#e6e6e2', [-2.6, -0.4], [2.93, 3.14], 0.75, 0.1);
  peti(b, 'mix', '#e6e6e2', [0.9, 2.2], [2.93, 3.08], 0.6, 0.08);
  // belakang: cermin, gril enjin, lampu
  b.keping('glass', '#ffffff', [[-L - 0.012, 1.75], [-L, 1.75], [-L, 2.55], [-L - 0.012, 2.55]], 0, 0.92); // prettier-ignore
  b.kotak('mix', HITAM, [-L - 0.012, -L], [0.86, 1.42], [0, 0.62]);
  for (const y of [0.94, 1.06, 1.18, 1.3]) b.kotak('mix', '#4a4f57', [-L - 0.026, -L], [y, y + 0.04], [0, 0.6]);
  b.kotak('glow', MERAH, [-L - 0.03, -L], [0.86, 1.2], [0.72, 1.0]);
  b.kotak('glow', KUNING, [-L - 0.03, -L], [1.24, 1.4], [0.72, 1.0]);
  b.kotak('mix', KELABU, [-L - 0.08, -L + 0.1], [0.4, 0.62], [0, 1.12]);
  b.kotak('mix', PLAT, [-L - 0.1, -L], [0.64, 0.78], [0, 0.26]);
  for (const x of [-2.9, 2.6]) {
    gerbang(b, x, 0.48, w + 0.005);
    tayar(b, x, 0.48, 0.3, w + 0.02);
  }
  cerminBesar(b, 4.5, 2.0, w - 0.1);
  b.k.cermin();
  return b.k.satu(cat, KACA).rotateY(Math.PI / 2);
}

/** Badan lori bos sepanjang 11 m. Tong dan lampu amarannya ditambah oleh bos.ts. */
export function loriBos(): Geo {
  const b = new Bongkah(),
    CAT = '#7a1420',
    GELAP = '#4d0c16';
  b.kotak('mix', KELABU, [-5.2, 5.0], [0.78, 1.16], [0, 1.0]);
  kabinLori(b, 5.12, 1.42, 1.52, 'mix', CAT);
  // pembajak besi di hadapan dan perisai di atas cermin
  b.bongkah(
    'mix',
    '#3a3e45',
    [V(5.1, 0.3, 0), V(5.1, 0.3, 1.6), V(5.1, 1.25, 1.55), V(5.1, 1.25, 0)],
    [V(5.9, 0.22, 0), V(5.45, 0.22, 1.66), V(5.35, 0.75, 1.6), V(5.6, 0.85, 0)],
  );
  for (const z of [0.2, 0.7, 1.2])
    b.bongkah(
      'mix',
      KROM,
      [V(5.5, 0.5, z - 0.09), V(5.5, 0.5, z + 0.09), V(5.5, 0.7, z + 0.09), V(5.5, 0.7, z - 0.09)],
      [V(6.05, 0.42, z - 0.01), V(6.05, 0.42, z + 0.01), V(6.05, 0.45, z + 0.01), V(6.05, 0.45, z - 0.01)],
    );
  b.bongkah(
    'mix',
    GELAP,
    [V(4.25, 3.66, 0), V(4.25, 3.66, 1.3), V(4.25, 3.74, 1.3), V(4.25, 3.74, 0)],
    [V(2.3, 3.66, 0), V(2.3, 3.66, 1.42), V(2.3, 4.45, 1.3), V(2.3, 4.6, 0)],
  );
  // ekzos tegak bersegi
  for (const [x, r] of [[1.95, 0.17]]) {
    const o = Array.from({ length: 8 }, (_, i): Titik => [Math.cos((i / 8) * 6.2832) * r, Math.sin((i / 8) * 6.2832) * r]);
    o.forEach(([dx, dz], i) => {
      const [ex, ez] = o[(i + 1) % 8];
      b.k.poli(
        'mix',
        KROM,
        [V(x + dx, 1.6, 1.36 + dz), V(x + ex, 1.6, 1.36 + ez), V(x + ex, 4.75, 1.36 + ez), V(x + dx, 4.75, 1.36 + dz)],
        V(dx + ex, 0, dz + ez).normalize(),
      );
    });
    b.k.poli(
      'mix',
      '#050506',
      o.map(([dx, dz]) => V(x + dx, 4.75, 1.36 + dz)),
      V(0, 1, 0),
    );
  }
  // bak terbuka: lantai, dinding rendah condong dan tiang
  b.kotak('mix', '#4a4552', [-5.05, 1.7], [1.16, 1.34], [0, 1.5]);
  b.bongkah(
    'mix',
    CAT,
    [V(-5.1, 1.2, 1.42), V(-5.1, 1.2, 1.6), V(-5.1, 2.35, 1.56), V(-5.1, 2.35, 1.46)],
    [V(1.7, 1.2, 1.42), V(1.7, 1.2, 1.6), V(1.7, 2.55, 1.56), V(1.7, 2.55, 1.46)],
  );
  for (let i = 0; i < 5; i++)
    b.bongkah(
      'mix',
      '#3a3542',
      [V(-4.95 + i * 1.6, 1.1, 1.58), V(-4.75 + i * 1.6, 1.1, 1.58), V(-4.75 + i * 1.6, 1.1, 1.7), V(-4.95 + i * 1.6, 1.1, 1.7)],
      [
        V(-4.92 + i * 1.6, 2.95, 1.5),
        V(-4.78 + i * 1.6, 2.95, 1.5),
        V(-4.78 + i * 1.6, 2.95, 1.6),
        V(-4.92 + i * 1.6, 2.95, 1.6),
      ],
    );
  // belakang: papan amaran berjalur, separuh kanan sahaja kerana dicerminkan
  b.kotak('mix', '#15141b', [-5.3, -5.1], [0.78, 1.5], [0, 1.6]);
  for (let i = 0; i < 4; i++) b.keping('mix', '#ffc21a', [[-5.312, 0.86], [-5.3, 0.86], [-5.3, 1.42], [-5.312, 1.42]], 0.1 + i * 0.38, 0.29 + i * 0.38); // prettier-ignore
  for (const x of [-4.6, -3.2, -1.7, 3.6]) {
    gerbang(b, x, 0.68, 1.5);
    tayar(b, x, 0.68, 0.5, 1.62, '#6d737c');
  }
  b.k.cermin();
  return b.k.satu('#ffffff', KACA).rotateY(Math.PI / 2);
}
