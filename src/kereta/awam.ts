// Kereta trafik dan polis: kit poligon yang sama, tetapi ringan dan dicantum menjadi satu geometri.
import * as THREE from 'three';
import type { Geo } from '../teras/jenis.ts';
import { HITAM, LAMPU, MERAH, cerminSisi, gelap, kabin, plat } from './bahagian.ts';
import { Badan, type Bongkah } from './poligon.ts';
import { sedanBiasa, vanBiasa } from './rangka.ts';

const KELABU = '#24272c';
/** Tayar ringkas: dua belas segi, rim rata dengan lima jejari. Muka luarnya di z1. */
export function tayar(b: Bongkah, x: number, R: number, w: number, z1: number, warna = '#9ba1a9') {
  const gelang = (q: number, z: number, m = 12) =>
      Array.from(
        { length: m },
        (_, i) => new THREE.Vector3(x + Math.cos((i / m) * 6.2832) * q, R + Math.sin((i / m) * 6.2832) * q, z),
      ),
    [luar, dalam, rim] = [gelang(R, z1), gelang(R, z1 - w), gelang(R * 0.66, z1 + 0.006)],
    sisi = new THREE.Vector3(0, 0, 1);
  b.k.poli('mix', '#17181a', luar, sisi);
  b.k.poli('mix', warna, rim, sisi);
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12,
      n = luar[i]
        .clone()
        .add(luar[j])
        .multiplyScalar(0.5)
        .sub(new THREE.Vector3(x, R, z1))
        .normalize();
    b.k.poli('mix', '#17181a', [luar[i], luar[j], dalam[j], dalam[i]], n);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.2832 + 0.3,
      p = (q: number, d: number) => new THREE.Vector3(x + Math.cos(a + d) * q, R + Math.sin(a + d) * q, z1 + 0.011);
    b.k.poli('mix', '#22252a', [p(R * 0.2, -0.3), p(R * 0.56, -0.38), p(R * 0.56, 0.38), p(R * 0.2, 0.3)], sisi);
  }
}
const siap: Partial<Record<'sedan' | 'van', Badan>> = {};
/** Bina sedan atau van. hias boleh menampal jalur pada badan sebelum ia dicantum. Hadapan ialah -z. */
export function kenderaanAwam(jenis: 'sedan' | 'van', cat: string, hias?: (b: Badan) => void): Geo {
  // badan biasa dibina sekali sahaja, kemudian diwarnakan semula
  const b = hias ? bina(jenis, hias) : (siap[jenis] ??= bina(jenis));
  return b.k.satu(cat, '#151b24').rotateY(Math.PI / 2);
}
function bina(jenis: 'sedan' | 'van', hias?: (b: Badan) => void): Badan {
  const van = jenis === 'van',
    r = van ? vanBiasa : sedanBiasa,
    b = new Badan(r),
    n = van ? 0.12 : 0; // semua butiran muka van lebih tinggi
  kabin(b, r);
  cerminSisi(b, r.cerminD[1] - 0.14, 'mix', HITAM);
  // muka: gril, lampu dan bampar bawah
  gelap(b, 'muka', [
    [0, 0.5 + n],
    [0.4, 0.5 + n],
    [0.44, 0.66 + n],
    [0, 0.66 + n],
  ]);
  b.tampal(
    'muka',
    'glow',
    LAMPU,
    [
      [0.48, 0.54 + n],
      [0.8, 0.55 + n],
      [0.84, 0.7 + n],
      [0.5, 0.66 + n],
    ],
    0.01,
    0.12,
  );
  gelap(
    b,
    'muka',
    [
      [0, 0.24],
      [0.7, 0.24],
      [0.64, 0.4],
      [0, 0.4],
    ],
    KELABU,
  );
  // belakang
  if (van) {
    b.tampal(
      'buntut',
      'mix',
      HITAM,
      [
        [0, 1.2],
        [0.76, 1.2],
        [0.7, 1.76],
        [0, 1.78],
      ],
      0.008,
    );
    b.tampal(
      'buntut',
      'glow',
      MERAH,
      [
        [0.76, 0.78],
        [0.92, 0.78],
        [0.9, 1.12],
        [0.76, 1.12],
      ],
      0.012,
      0.1,
    );
    b.garis(
      'buntut',
      HITAM,
      [
        [0.72, 0.5],
        [0.72, 1.16],
      ],
      0.02,
    );
  } else {
    b.tampal(
      'buntut',
      'glow',
      MERAH,
      [
        [0.44, 0.72],
        [0.84, 0.72],
        [0.84, 0.9],
        [0.5, 0.88],
      ],
      0.01,
      0.1,
    );
    b.garis(
      'buntut',
      HITAM,
      [
        [0, 0.93],
        [0.46, 0.92],
      ],
      0.03,
    );
  }
  plat(b, van ? 0.66 : 0.76);
  gelap(
    b,
    'buntut',
    [
      [0, 0.2],
      [0.84, 0.2],
      [0.82, 0.42],
      [0, 0.44],
    ],
    KELABU,
  );
  hias?.(b);
  for (const [x, R, w] of [r.depan, r.belakang]) tayar(b, x, R, w, b.f.lebar(x));
  b.k.cermin();
  return b;
}
