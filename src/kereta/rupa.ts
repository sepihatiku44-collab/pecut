// Butiran setiap kereta di atas kerangkanya: muka, sisi dan ekor. Semua rekaan asli.
import type { NamaRupa, Rupa, SpecKereta, Titik } from '../teras/jenis.ts';
import { V } from '../teras/util.ts';
import {
  HITAM,
  KARBON,
  KROM,
  LAMPU,
  MERAH,
  bibirD,
  bilah,
  cerminSisi,
  corong,
  ekorItik,
  gelap,
  jalurCat,
  lampuD,
  palang,
  pemegang,
  peresap,
  pintu,
  plat,
  sayap,
  sirip,
  skirt,
} from './bahagian.ts';
import { baji, coupe, elektrik, enjinTengah, gt, hatch, hiper, naga, otot, retro, sedanLumba, trek } from './rangka.ts';
import type { Badan } from './poligon.ts';

// prettier-ignore
export const RUPA: Record<NamaRupa, { rupa: Rupa; hias: (b: Badan, D: SpecKereta) => void }> = {
  coupe: {
    rupa: coupe,
    hias(b) {
      pintu(b, -0.5, 0.72);
      pemegang(b, -0.38);
      cerminSisi(b, 0.62);
      skirt(b);
      bibirD(b);
      // gril bersegi enam, saluran udara dan lampu depan
      b.tampal('muka', 'mix', '#08090a', [[0, 0.24], [0.3, 0.24], [0.42, 0.36], [0.34, 0.5], [0, 0.5]]);
      for (const y of [0.3, 0.36, 0.42])
        b.garis('muka', '#3a3e44', [[0, y], [0.36, y]], 0.012, 'mix', 0.012);
      b.tampal('muka', 'mix', '#08090a', [[0.52, 0.22], [0.8, 0.24], [0.78, 0.38], [0.56, 0.33]]);
      b.tampal('muka', 'glass', '#ffffff', [[0.45, 0.5], [0.8, 0.53], [0.86, 0.66], [0.52, 0.575]], 0.008, 0.1);
      b.garis('muka', LAMPU, [[0.47, 0.51], [0.79, 0.545]], 0.018, 'glow', 0.014);
      b.tampal('muka', 'glow', LAMPU, [[0.6, 0.555], [0.66, 0.562], [0.67, 0.59], [0.61, 0.58]], 0.014, 0.1);
      b.tampal('muka', 'glow', LAMPU, [[0.71, 0.57], [0.77, 0.578], [0.78, 0.61], [0.72, 0.6]], 0.014, 0.1);
      // bonet
      b.garis('atas', HITAM, [[0.86, 0.6], [1.5, 0.53], [2.02, 0.4], [2.07, 0]]);
      b.tampal('atas', 'mix', HITAM, [[1.2, 0.2], [1.42, 0.17], [1.36, 0.4], [1.14, 0.44]]);
      // sisi
      b.tampal('sisi', 'mix', HITAM, [[0.86, 0.42], [0.92, 0.62], [0.78, 0.6], [0.7, 0.45]]);
      // ekor
      b.tampal('buntut', 'mix', HITAM, [[0, 0.68], [0.84, 0.7], [0.84, 0.82], [0, 0.8]]);
      b.tampal('buntut', 'glow', MERAH, [[0.36, 0.73], [0.83, 0.735], [0.83, 0.785], [0.4, 0.765]], 0.012);
      b.garis('buntut', MERAH, [[0, 0.745], [0.4, 0.748]], 0.014, 'glow', 0.012);
      b.tampal('buntut', 'mix', KARBON, [[0, 0.15], [0.8, 0.15], [0.76, 0.36], [0.6, 0.42], [0, 0.42]]);
      plat(b, 0.58);
      peresap(b, [0.12, 0.32, 0.52]);
      sayap(b, -1.98, 1.2, 0.8, { hujung: 'paint' });
    },
  },
  otot: {
    rupa: otot,
    hias(b, D) {
      jalurCat(b, 0.1, 0.33, D.stripe, { muka: false, ekor: false });
      if (!b.tanpa.jalur) b.tampal('atas', 'mix', D.stripe ?? HITAM, [[-2.4, 0.1], [-1.75, 0.1], [-1.75, 0.33], [-2.4, 0.33]], 0.003, 0.2);
      if (!b.tanpa.jalur) b.tampal('muka', 'mix', D.stripe ?? HITAM, [[0.1, 0.75], [0.33, 0.75], [0.33, 0.9], [0.1, 0.9]], 0.003, 0.1);
      pintu(b, -0.6, 0.5, 0.36);
      pemegang(b, -0.46);
      cerminSisi(b, 0.42);
      skirt(b, KARBON, 0.02);
      bibirD(b, KARBON, 0.05);
      // muka lebar dengan gril penuh dan empat lampu bulat bersegi
      gelap(b, 'muka', [[0, 0.52], [0.84, 0.52], [0.88, 0.7], [0.8, 0.75], [0, 0.75]]);
      palang(b, [0.57, 0.615, 0.66, 0.705], () => 0.44);
      for (const z of [0.55, 0.73]) {
        const o = Array.from({ length: 8 }, (_, i): Titik => [z + Math.cos((i * Math.PI) / 4) * 0.072, 0.635 + Math.sin((i * Math.PI) / 4) * 0.072]),
          kecil = o.map(([a, c]): Titik => [z + (a - z) * 0.5, 0.635 + (c - 0.635) * 0.5]);
        b.tampal('muka', 'glow', LAMPU, o, 0.012, 0.1);
        b.tampal(
          'muka',
          'glass',
          '#ffffff',
          o.map(([a, c]): Titik => [z + (a - z) * 0.78, 0.635 + (c - 0.635) * 0.78]),
          0.016,
          0.1,
        );
        b.tampal('muka', 'glow', LAMPU, kecil, 0.02, 0.1);
      }
      gelap(b, 'muka', [[0, 0.22], [0.5, 0.22], [0.44, 0.38], [0, 0.38]]);
      palang(b, [0.28, 0.33], () => 0.44);
      gelap(b, 'muka', [[0.62, 0.26], [0.82, 0.27], [0.8, 0.37], [0.6, 0.36]]);
      corong(b, 0.95, 1.55, 0, 0.24, 0.085);
      b.garis('atas', HITAM, [[0.68, 0.64], [1.6, 0.6], [2.12, 0.54], [2.14, 0]]);
      for (const x of [-1.02, -1.12, -1.22])
        gelap(b, 'sisi', [[x, 0.98], [x + 0.05, 0.98], [x + 0.03, 1.1], [x - 0.02, 1.08]], HITAM, 0.011);
      gelap(b, 'sisi', [[0.94, 0.52], [0.98, 0.64], [0.86, 0.64], [0.82, 0.52]]);
      // ekor: dua jalur lampu bertindih
      gelap(b, 'buntut', [[0, 0.66], [0.87, 0.66], [0.87, 0.86], [0, 0.86]], HITAM);
      for (const y of [0.69, 0.785])
        b.tampal('buntut', 'glow', MERAH, [[0.36, y], [0.88, y], [0.88, y + 0.055], [0.4, y + 0.055]], 0.012, 0.12);
      gelap(b, 'buntut', [[0, 0.17], [0.82, 0.17], [0.78, 0.36], [0, 0.4]], KARBON);
      plat(b, 0.52);
      peresap(b, [0.2, 0.42], 0.6, 0.16);
      ekorItik(b, 0.075);
    },
  },
  enjinTengah: {
    rupa: enjinTengah,
    hias(b) {
      pintu(b, -0.42, 0.88, 0.3);
      pemegang(b, -0.3);
      cerminSisi(b, 0.74, 'mix', HITAM);
      skirt(b, KARBON, 0.05);
      bibirD(b, KARBON, 0.07);
      // muka
      gelap(b, 'muka', [[0, 0.17], [0.34, 0.17], [0.42, 0.3], [0, 0.34]]);
      gelap(b, 'muka', [[0.46, 0.17], [0.82, 0.18], [0.8, 0.36], [0.52, 0.32]]);
      palang(b, [0.22, 0.27], () => 0.8);
      lampuD(b, [[0.44, 0.46], [0.74, 0.47], [0.9, 0.66], [0.8, 0.66], [0.6, 0.56]], [[0.48, 0.475], [0.72, 0.49], [0.84, 0.63]], [[0.64, 0.525], [0.72, 0.56]]);
      b.garis('atas', HITAM, [[1.12, 0.62], [1.5, 0.52], [1.98, 0.36], [2.04, 0]]);
      gelap(b, 'atas', [[1.5, 0.1], [1.75, 0.12], [1.68, 0.4], [1.46, 0.46]], HITAM);
      // salur besar di hadapan roda belakang
      gelap(b, 'sisi', [[-0.42, 0.56], [-0.82, 0.76], [-0.9, 0.5], [-0.84, 0.32], [-0.62, 0.34]]);
      b.garis('sisi', KARBON, [[-0.42, 0.56], [-0.62, 0.34]], 0.03, 'mix', 0.014);
      gelap(b, 'sisi', [[0.8, 0.24], [-0.6, 0.24], [-0.5, 0.33], [0.7, 0.33]], KARBON);
      bilah(b, -1.62, -0.86, 5, (x) => b.f.relZ(x) - 0.08);
      // ekor
      gelap(b, 'buntut', [[0, 0.6], [0.9, 0.62], [0.9, 0.8], [0, 0.78]], '#08090a');
      for (const z of [0.56, 0.69, 0.82])
        b.tampal('buntut', 'glow', MERAH, [[z - 0.1, 0.65], [z - 0.04, 0.65], [z + 0.01, 0.76], [z - 0.05, 0.76]], 0.012, 0.15);
      gelap(b, 'buntut', [[0, 0.13], [0.84, 0.13], [0.86, 0.4], [0.6, 0.46], [0, 0.42]], KARBON);
      plat(b, 0.535);
      peresap(b, [0.1, 0.28, 0.46, 0.64], 0.7, 0.24);
      sayap(b, -1.94, 1.03, 0.8, { tiang: 0.56, kail: 0.9 });
    },
  },
  sedanLumba: {
    rupa: sedanLumba,
    hias(b, D) {
      jalurCat(b, 0.3, 0.46, D.stripe, { muka: false, bumbung: false, ekor: false });
      if (!b.tanpa.jalur) b.tampal('sisi', 'mix', D.stripe ?? HITAM, [[-1.0, 0.36], [0.94, 0.3], [0.94, 0.38], [-1.0, 0.5]], 0.004);
      pintu(b, -0.33, 0.72, 0.33);
      pintu(b, -1.02, -0.37, 0.33);
      pemegang(b, -0.22);
      pemegang(b, -0.98);
      cerminSisi(b, 0.66, 'mix', KARBON);
      skirt(b, KARBON, 0.06);
      bibirD(b, KARBON, 0.1);
      // muka: gril lebar, lampu berkuku
      gelap(b, 'muka', [[0, 0.5], [0.34, 0.5], [0.42, 0.57], [0.4, 0.66], [0, 0.66]]);
      palang(b, [0.54, 0.585, 0.63], () => 0.37);
      gelap(b, 'muka', [[0, 0.2], [0.5, 0.2], [0.44, 0.37], [0, 0.38]]);
      palang(b, [0.26, 0.31], () => 0.44);
      gelap(b, 'muka', [[0.6, 0.2], [0.86, 0.22], [0.84, 0.44], [0.66, 0.36]]);
      lampuD(b, [[0.42, 0.58], [0.84, 0.56], [0.9, 0.7], [0.44, 0.67]], [], [[0.6, 0.615], [0.76, 0.625]]);
      for (const z of [0.5, 0.67])
        b.garis('muka', LAMPU, [[z, 0.59], [z + 0.05, 0.66], [z + 0.13, 0.665]], 0.016, 'glow', 0.014);
      gelap(b, 'atas', [[1.1, 0.1], [1.5, 0.12], [1.42, 0.4], [1.06, 0.44]], HITAM);
      for (const x of [1.17, 1.27, 1.37])
        b.garis('atas', '#33373d', [[x, 0.14], [x - 0.03, 0.4]], 0.03, 'mix', 0.014);
      for (const y of [0.56, 0.63, 0.7])
        gelap(b, 'sisi', [[0.95, y], [0.78, y - 0.02], [0.79, y + 0.02], [0.95, y + 0.04]]);
      // ekor
      b.tampal('buntut', 'glow', MERAH, [[0.42, 0.76], [0.86, 0.74], [0.86, 0.88], [0.44, 0.85]], 0.01, 0.12);
      gelap(b, 'buntut', [[0.46, 0.785], [0.8, 0.775], [0.8, 0.825], [0.47, 0.82]], HITAM, 0.014);
      gelap(b, 'buntut', [[0, 0.15], [0.84, 0.15], [0.8, 0.36], [0.62, 0.42], [0, 0.42]], KARBON);
      plat(b, 0.79);
      peresap(b, [0.1, 0.3, 0.5, 0.66], 0.7, 0.2);
      sayap(b, -2.08, 1.36, 0.84, { tiang: 0.38, kail: 1.1 });
    },
  },
  gt: {
    rupa: gt,
    hias(b) {
      pintu(b, -0.76, 0.42, 0.31);
      pemegang(b, -0.64);
      cerminSisi(b, 0.36);
      skirt(b, KARBON, 0.02);
      bibirD(b, KARBON, 0.04);
      // muncung jerung: mulut lebar rendah, lampu sipi
      gelap(b, 'muka', [[0, 0.21], [0.36, 0.21], [0.56, 0.3], [0.5, 0.42], [0, 0.44]]);
      palang(b, [0.26, 0.305, 0.35, 0.395], (y) => 0.42 + (y < 0.3 ? -0.04 : 0.06));
      gelap(b, 'muka', [[0.64, 0.22], [0.76, 0.24], [0.76, 0.34], [0.66, 0.32]]);
      lampuD(b, [[0.5, 0.5], [0.72, 0.49], [0.88, 0.66], [0.8, 0.67], [0.62, 0.57]], [[0.53, 0.51], [0.7, 0.505], [0.85, 0.65]], [[0.7, 0.555]]);
      b.garis('atas', HITAM, [[0.62, 0.61], [1.5, 0.52], [2.1, 0.34], [2.18, 0]]);
      gelap(b, 'atas', [[1.0, 0.24], [1.34, 0.2], [1.3, 0.38], [0.98, 0.44]], HITAM);
      for (const x of [1.04, 1.12, 1.2])
        b.garis('atas', '#3b4046', [[x, 0.25], [x, 0.41]], 0.025, 'mix', 0.014);
      for (let i = 0; i < 4; i++)
        gelap(b, 'sisi', [[0.96 - i * 0.085, 0.44], [1.0 - i * 0.085, 0.65], [0.96 - i * 0.085, 0.65], [0.92 - i * 0.085, 0.44]]);
      // ekor bulat dengan jalur lampu putus-putus
      gelap(b, 'buntut', [[0, 0.64], [0.8, 0.66], [0.8, 0.77], [0, 0.76]], '#08090a');
      for (let i = 0; i < 7; i++)
        b.tampal('buntut', 'glow', MERAH, [[0.05 + i * 0.108, 0.675], [0.13 + i * 0.108, 0.675], [0.13 + i * 0.108, 0.735], [0.05 + i * 0.108, 0.735]], 0.012, 0.12);
      gelap(b, 'buntut', [[0, 0.14], [0.76, 0.14], [0.7, 0.36], [0, 0.4]], KARBON);
      plat(b, 0.55);
      peresap(b, [0.16, 0.36, 0.54], 0.6, 0.2);
      ekorItik(b, 0.05);
      sirip(b, -1.98, -1.2, 1.17, 'paint');
    },
  },
  elektrik: {
    rupa: elektrik,
    hias(b) {
      // bumbung kaca
      b.tampal('atas', 'glass', '#ffffff', [[0.18, 0], [0.18, 0.49], [-0.4, 0.5], [-1.06, 0.46], [-1.06, 0]], 0.005, 0.2);
      b.garis('atas', HITAM, [[-0.42, 0], [-0.42, 0.5]], 0.05, 'mix', 0.009);
      pintu(b, -0.27, 0.92, 0.3);
      pintu(b, -1.0, -0.31, 0.3);
      pemegang(b, -0.18, '#9aa3ab');
      pemegang(b, -0.94, '#9aa3ab');
      cerminSisi(b, 0.8, 'mix', HITAM);
      skirt(b, '#24282d', 0.015);
      bibirD(b, '#24282d', 0.03);
      // muka tertutup dengan satu jalur cahaya
      b.garis('muka', LAMPU, [[0, 0.545], [0.6, 0.55], [0.88, 0.62]], 0.022, 'glow', 0.012);
      b.tampal('muka', 'glass', '#ffffff', [[0.52, 0.4], [0.84, 0.42], [0.86, 0.52], [0.58, 0.5]], 0.008, 0.1);
      for (const z of [0.64, 0.74])
        b.tampal('muka', 'glow', LAMPU, [[z, 0.435], [z + 0.06, 0.44], [z + 0.06, 0.48], [z, 0.475]], 0.014, 0.1);
      gelap(b, 'muka', [[0, 0.18], [0.56, 0.18], [0.5, 0.28], [0, 0.29]]);
      palang(b, [0.235], () => 0.52);
      gelap(b, 'muka', [[0.6, 0.2], [0.72, 0.21], [0.71, 0.34], [0.64, 0.32]]);
      b.garis('atas', HITAM, [[1.14, 0.63], [1.6, 0.52], [1.98, 0.4], [2.02, 0]]);
      // ekor
      b.garis('buntut', MERAH, [[0, 0.8], [0.62, 0.8], [0.84, 0.86]], 0.026, 'glow', 0.012);
      b.garis('buntut', MERAH, [[0.84, 0.86], [0.8, 0.74], [0.6, 0.72]], 0.02, 'glow', 0.012);
      gelap(b, 'buntut', [[0, 0.14], [0.76, 0.14], [0.7, 0.34], [0, 0.36]], '#24282d');
      plat(b, 0.58);
      peresap(b, [0.24, 0.48], 0.58, 0.16, '#24282d');
      ekorItik(b, 0.07, 'mix');
    },
  },
  trek: {
    rupa: trek,
    hias(b, D) {
      jalurCat(b, 0, 0.13, D.stripe);
      pintu(b, -0.44, 0.7, 0.27);
      cerminSisi(b, 0.6, 'mix', KARBON);
      skirt(b, KARBON, 0.08);
      bibirD(b, KARBON, 0.13);
      gelap(b, 'muka', [[0, 0.16], [0.42, 0.16], [0.5, 0.3], [0, 0.32]]);
      palang(b, [0.21, 0.26], () => 0.46);
      gelap(b, 'muka', [[0.54, 0.16], [0.78, 0.17], [0.77, 0.34], [0.6, 0.3]]);
      lampuD(b, [[0.42, 0.42], [0.66, 0.41], [0.88, 0.6], [0.84, 0.66], [0.62, 0.56]], [], [[0.6, 0.475], [0.7, 0.53], [0.78, 0.585]]);
      b.garis('muka', LAMPU, [[0.45, 0.43], [0.65, 0.425], [0.85, 0.59]], 0.014, 'glow', 0.014);
      gelap(b, 'atas', [[1.22, 0.16], [1.6, 0.16], [1.5, 0.36], [1.18, 0.42]], HITAM);
      for (const x of [1.26, 1.34, 1.42])
        b.garis('atas', '#33373d', [[x, 0.18], [x - 0.02, 0.38]], 0.028, 'mix', 0.014);
      // kanard di bucu bampar
      for (const y of [0.3, 0.4]) {
        const e = b.hujung(b.r.muncung - 0.1, 0.8, y);
        b.bongkah('mix', KARBON, [V(e.x - 0.2, y + 0.05, e.z - 0.05), V(e.x - 0.2, y + 0.05, e.z + 0.12), V(e.x - 0.2, y + 0.062, e.z + 0.12), V(e.x - 0.2, y + 0.062, e.z - 0.05)], [V(e.x + 0.03, y, e.z - 0.12), V(e.x, y, e.z + 0.03), V(e.x, y + 0.01, e.z + 0.03), V(e.x + 0.03, y + 0.01, e.z - 0.12)]);
      }
      gelap(b, 'sisi', [[-0.34, 0.5], [-0.72, 0.72], [-0.78, 0.44], [-0.72, 0.28], [-0.5, 0.3]]);
      gelap(b, 'sisi', [[0.78, 0.2], [-0.5, 0.2], [-0.4, 0.3], [0.68, 0.3]], KARBON);
      corong(b, -1.0, -0.22, 0, 0.14, 0.1);
      bilah(b, -1.44, -0.98, 4, (x) => b.f.relZ(x) - 0.08);
      gelap(b, 'buntut', [[0, 0.52], [0.86, 0.54], [0.86, 0.74], [0, 0.72]]);
      for (const z of [0.52, 0.66])
        b.tampal('buntut', 'glow', MERAH, [[z, 0.58], [z + 0.1, 0.58], [z + 0.13, 0.63], [z + 0.1, 0.68], [z, 0.68], [z - 0.03, 0.63]], 0.012, 0.15);
      gelap(b, 'buntut', [[0, 0.12], [0.8, 0.12], [0.8, 0.38], [0, 0.4]], KARBON);
      peresap(b, [0.08, 0.24, 0.4, 0.56, 0.7], 0.74, 0.26);
      sayap(b, -1.82, 1.12, 0.86, { tiang: 0.34, kail: 1.05 });
      sayap(b, -1.92, 1.26, 0.86, { tiang: 0.34, kail: 0.7, tapak: -0.2 });
    },
  },
  baji: {
    rupa: baji,
    hias(b, D) {
      const nyala = D.stripe ?? '#8fe9ff';
      b.garis('sisi', nyala, [[1.0, 0.3], [-0.72, 0.36], [-0.92, 0.7]], 0.02, 'mix', 0.012);
      pintu(b, -0.42, 1.0, 0.3);
      cerminSisi(b, 0.78, 'mix', HITAM);
      skirt(b, KARBON, 0.05);
      bibirD(b, KARBON, 0.08);
      gelap(b, 'muka', [[0, 0.16], [0.24, 0.16], [0.34, 0.3], [0, 0.28]]);
      gelap(b, 'muka', [[0.34, 0.15], [0.84, 0.16], [0.82, 0.36], [0.62, 0.36], [0.46, 0.3]]);
      b.garis('muka', KARBON, [[0.5, 0.16], [0.66, 0.36]], 0.03, 'mix', 0.014);
      lampuD(b, [[0.4, 0.4], [0.62, 0.39], [0.92, 0.5], [0.94, 0.6], [0.72, 0.53]], [[0.44, 0.41], [0.66, 0.43], [0.72, 0.5], [0.92, 0.57]], [], 0.02);
      b.garis('muka', LAMPU, [[0.66, 0.43], [0.9, 0.49]], 0.016, 'glow', 0.014);
      b.garis('atas', HITAM, [[1.2, 0.64], [2.0, 0.42], [2.12, 0]]);
      b.garis('atas', HITAM, [[1.24, 0.3], [2.06, 0.16]]);
      gelap(b, 'atas', [[1.6, 0.34], [1.86, 0.26], [1.82, 0.42], [1.56, 0.52]]);
      gelap(b, 'sisi', [[-0.36, 0.52], [-0.84, 0.82], [-0.92, 0.58], [-0.82, 0.32], [-0.56, 0.32]]);
      gelap(b, 'atas', [[-0.7, 0.62], [-1.2, 0.6], [-1.3, 0.72], [-0.86, 0.78]]);
      // penutup enjin: tiga bilah berbentuk V
      for (const x of [-0.84, -1.08, -1.32, -1.54]) {
        const y = b.f.atas(x),
          z = b.f.relZ(x) - 0.07;
        b.bongkah('mix', KARBON, [V(x, y - 0.03, 0), V(x + 0.14, y - 0.03, 0), V(x + 0.14, y + 0.02, 0), V(x, y + 0.045, 0)], [V(x - 0.1, y - 0.06, z), V(x + 0.04, y - 0.06, z), V(x + 0.04, y - 0.01, z), V(x - 0.1, y + 0.015, z)]);
      }
      gelap(b, 'buntut', [[0, 0.56], [0.92, 0.58], [0.92, 0.82], [0, 0.8]]);
      for (const s of [0, 0.19])
        b.garis('buntut', MERAH, [[0.4 + s, 0.62], [0.48 + s, 0.7], [0.4 + s, 0.78]], 0.022, 'glow', 0.012);
      b.garis('buntut', MERAH, [[0.78, 0.62], [0.86, 0.7], [0.78, 0.78]], 0.022, 'glow', 0.012);
      gelap(b, 'buntut', [[0, 0.12], [0.9, 0.12], [0.9, 0.42], [0.5, 0.46], [0, 0.4]], KARBON);
      peresap(b, [0.12, 0.3, 0.48, 0.66], 0.74, 0.27);
      sayap(b, -2.0, 1.15, 0.88, { tiang: 0.5, hujung: 'paint' });
    },
  },
  naga: {
    rupa: naga,
    hias(b, D) {
      const emas = D.stripe ?? '#d9a53a';
      jalurCat(b, 0, 0.07, emas);
      pintu(b, -0.4, 0.88, 0.29);
      cerminSisi(b, 0.74, 'mix', KARBON);
      skirt(b, KARBON, 0.07);
      bibirD(b, KARBON, 0.1);
      b.garis('sisi', emas, [[0.9, 0.225], [-0.86, 0.225]], 0.014, 'mix', 0.012);
      // muka bertaring
      gelap(b, 'muka', [[0.05, 0.15], [0.4, 0.15], [0.3, 0.32], [0.05, 0.36]]);
      gelap(b, 'muka', [[0.46, 0.15], [0.88, 0.16], [0.88, 0.4], [0.6, 0.34], [0.38, 0.33]]);
      b.garis('muka', emas, [[0.41, 0.15], [0.33, 0.33], [0.05, 0.38]], 0.014, 'mix', 0.014);
      palang(b, [0.21, 0.27], () => 0.84, '#33373d', 0.46);
      lampuD(b, [[0.42, 0.43], [0.7, 0.42], [0.96, 0.66], [0.92, 0.76], [0.7, 0.56]], [], []);
      for (const k of [0, 1, 2])
        b.garis('muka', LAMPU, [[0.5 + k * 0.13, 0.435 + k * 0.045], [0.6 + k * 0.13, 0.47 + k * 0.07]], 0.024, 'glow', 0.014);
      b.garis('atas', HITAM, [[1.16, 0.62], [1.6, 0.48], [2.1, 0.3], [2.16, 0]]);
      gelap(b, 'atas', [[1.5, 0.12], [1.86, 0.1], [1.8, 0.32], [1.46, 0.42]]);
      for (let i = 0; i < 4; i++)
        gelap(b, 'atas', [[1.24 + i * 0.085, 0.72], [1.28 + i * 0.085, 0.72], [1.26 + i * 0.085, 0.86], [1.22 + i * 0.085, 0.86]], HITAM, 0.012);
      gelap(b, 'sisi', [[-0.32, 0.48], [-0.8, 0.84], [-0.94, 0.62], [-0.9, 0.3], [-0.52, 0.28]]);
      b.garis('sisi', emas, [[-0.32, 0.48], [-0.8, 0.84]], 0.016, 'mix', 0.014);
      gelap(b, 'sisi', [[0.94, 0.3], [0.6, 0.34], [0.74, 0.6], [0.9, 0.66]]);
      corong(b, -1.06, -0.2, 0, 0.17, 0.12);
      bilah(b, -1.7, -1.1, 5, (x) => b.f.relZ(x) - 0.06);
      gelap(b, 'buntut', [[0, 0.56], [0.95, 0.6], [0.95, 0.86], [0, 0.78]]);
      for (const k of [0, 1, 2, 3])
        b.garis('buntut', MERAH, [[0.42 + k * 0.13, 0.62 + k * 0.012], [0.5 + k * 0.13, 0.76 + k * 0.018]], 0.032, 'glow', 0.012);
      gelap(b, 'buntut', [[0, 0.12], [0.92, 0.12], [0.92, 0.42], [0, 0.46]], KARBON);
      peresap(b, [0.1, 0.28, 0.46, 0.64, 0.8], 0.84, 0.28);
      sayap(b, -2.04, 1.17, 0.94, { tiang: 0.4, kail: 1.1 });
      sayap(b, -2.14, 1.32, 0.94, { tiang: 0.4, kail: 0.72, hujung: 'paint', tapak: -0.24 });
    },
  },
  retro: {
    rupa: retro,
    hias(b, D) {
      jalurCat(b, 0.26, 0.42, D.stripe, { bumbung: false });
      pintu(b, -0.44, 0.8, 0.3);
      cerminSisi(b, 0.66);
      skirt(b, '#1a1c1f', 0.02);
      bibirD(b, '#1a1c1f', 0.05);
      // hidung rata: lampu segi empat dan gril nipis
      gelap(b, 'muka', [[0, 0.3], [0.88, 0.3], [0.88, 0.42], [0, 0.42]]);
      palang(b, [0.335, 0.36, 0.385], () => 0.42);
      b.tampal('muka', 'glow', LAMPU, [[0.46, 0.32], [0.64, 0.32], [0.64, 0.4], [0.46, 0.4]], 0.012, 0.1);
      b.tampal('muka', 'glow', '#ffb347', [[0.67, 0.32], [0.84, 0.32], [0.84, 0.4], [0.67, 0.4]], 0.012, 0.1);
      gelap(b, 'muka', [[0, 0.17], [0.7, 0.17], [0.66, 0.25], [0, 0.25]]);
      // lampu timbul tertutup di atas bonet
      b.garis('atas', HITAM, [[1.72, 0.42], [2.02, 0.42], [2.02, 0.72], [1.7, 0.74], [1.72, 0.42]]);
      b.garis('atas', HITAM, [[1.0, 0.66], [1.64, 0.62], [1.64, 0]]);
      // corong segi tiga di hadapan roda belakang dan jalur sisi
      gelap(b, 'sisi', [[-0.46, 0.68], [-0.88, 0.7], [-0.86, 0.4], [-0.74, 0.36]]);
      b.garis('sisi', '#ffffff', [[-0.6, 0.5], [-0.88, 0.56]], 0.03, 'paint', 0.016);
      if (!b.tanpa.jalur) b.tampal('sisi', 'mix', D.stripe ?? '#ffffff', [[0.94, 0.33], [-0.8, 0.33], [-0.78, 0.37], [0.94, 0.4]], 0.004);
      bilah(b, -1.3, -0.72, 6, (x) => b.f.relZ(x) - 0.05);
      for (const x of [-1.5, -1.66, -1.82])
        b.garis('atas', HITAM, [[x, 0], [x, 0.56]], 0.05);
      // ekor lebar dengan jerjak
      gelap(b, 'buntut', [[0, 0.56], [0.97, 0.56], [0.97, 0.82], [0, 0.82]]);
      b.tampal('buntut', 'glow', MERAH, [[0.4, 0.6], [0.92, 0.6], [0.92, 0.78], [0.4, 0.78]], 0.01, 0.12);
      for (const y of [0.625, 0.67, 0.715, 0.76])
        b.garis('buntut', HITAM, [[0, y], [0.95, y]], 0.018, 'mix', 0.016);
      gelap(b, 'buntut', [[0, 0.14], [0.92, 0.14], [0.9, 0.4], [0, 0.4]], '#1a1c1f');
      plat(b, 0.48);
      peresap(b, [0.3, 0.56], 0.7, 0.18, '#1a1c1f');
      sayap(b, -1.98, 1.13, 0.9, { tiang: 0.72, warna: '#1a1c1f', hujung: 'paint', kail: 1.15 });
    },
  },
  hiper: {
    rupa: hiper,
    hias(b, D) {
      const jingga = D.stripe ?? '#ff9a1a';
      cerminSisi(b, 0.8, 'mix', KARBON);
      pintu(b, -0.52, 0.94, 0.27);
      skirt(b, KARBON, 0.1);
      bibirD(b, KARBON, 0.12);
      b.garis('sisi', jingga, [[0.96, 0.24], [-0.4, 0.27], [-0.9, 0.5]], 0.016, 'mix', 0.012);
      gelap(b, 'muka', [[0, 0.14], [0.3, 0.14], [0.36, 0.26], [0, 0.3]]);
      gelap(b, 'muka', [[0.42, 0.14], [0.82, 0.15], [0.86, 0.34], [0.5, 0.29]]);
      b.garis('muka', jingga, [[0.36, 0.14], [0.44, 0.3], [0.8, 0.37]], 0.014, 'mix', 0.014);
      lampuD(b, [[0.42, 0.37], [0.7, 0.38], [0.94, 0.66], [0.88, 0.72], [0.66, 0.5]], [[0.45, 0.38], [0.69, 0.4], [0.9, 0.64]], [[0.7, 0.47], [0.78, 0.56]], 0.022);
      b.garis('atas', jingga, [[1.3, 0.5], [1.8, 0.36], [2.24, 0.22]], 0.014);
      gelap(b, 'atas', [[1.56, 0.1], [2.0, 0.08], [1.92, 0.24], [1.5, 0.34]]);
      for (let i = 0; i < 4; i++)
        gelap(b, 'atas', [[1.26 + i * 0.09, 0.68], [1.3 + i * 0.09, 0.68], [1.28 + i * 0.09, 0.84], [1.24 + i * 0.09, 0.84]], '#050506', 0.012);
      gelap(b, 'sisi', [[-0.3, 0.42], [-0.82, 0.76], [-0.96, 0.56], [-0.9, 0.28], [-0.5, 0.25]]);
      gelap(b, 'sisi', [[0.96, 0.24], [0.52, 0.26], [0.7, 0.52], [0.92, 0.6]]);
      corong(b, -1.0, -0.12, 0, 0.13, 0.09, 'mix');
      sirip(b, -2.0, -0.9, 1.14);
      gelap(b, 'buntut', [[0, 0.5], [0.92, 0.54], [0.92, 0.76], [0, 0.7]]);
      b.garis('buntut', MERAH, [[0, 0.66], [0.6, 0.68], [0.9, 0.74], [0.88, 0.58], [0.7, 0.56]], 0.024, 'glow', 0.012);
      gelap(b, 'buntut', [[0, 0.11], [0.9, 0.11], [0.9, 0.4], [0, 0.42]], KARBON);
      peresap(b, [0.1, 0.28, 0.46, 0.64, 0.8], 0.86, 0.3);
      sayap(b, -2.12, 1.1, 0.95, { tiang: 0.52, kail: 1.15 });
    },
  },
  hatch: {
    rupa: hatch,
    hias(b, D) {
      const aksen = D.stripe ?? '#19c3b4';
      pintu(b, -0.23, 0.74, 0.36);
      pintu(b, -0.94, -0.29, 0.36);
      pemegang(b, -0.14, aksen);
      pemegang(b, -0.88, aksen);
      cerminSisi(b, 0.68, 'mix', aksen);
      skirt(b, '#1a1c1f', 0.025);
      bibirD(b, '#1a1c1f', 0.03);
      b.tampal('sisi', 'mix', aksen, [[-0.72, 0.3], [0.74, 0.3], [0.7, 0.33], [-0.68, 0.33]], 0.012);
      // muka: jalur gelap dengan lampu piksel
      gelap(b, 'muka', [[0, 0.56], [0.8, 0.56], [0.82, 0.74], [0, 0.72]], HITAM);
      for (let k = 0; k < 3; k++)
        for (let q = 0; q < 2; q++)
          if (k + q < 3)
            b.tampal('muka', 'glow', LAMPU, [[0.61 - k * 0.12, 0.655 - q * 0.075], [0.71 - k * 0.12, 0.655 - q * 0.075], [0.71 - k * 0.12, 0.715 - q * 0.075], [0.61 - k * 0.12, 0.715 - q * 0.075]], 0.012, 0.08);
      gelap(b, 'muka', [[0, 0.24], [0.5, 0.24], [0.44, 0.44], [0, 0.44]]);
      palang(b, [0.3, 0.35, 0.4], () => 0.44);
      b.tampal('muka', 'mix', aksen, [[0.58, 0.28], [0.74, 0.29], [0.73, 0.4], [0.6, 0.4]], 0.01);
      b.garis('atas', HITAM, [[0.96, 0.64], [1.4, 0.57], [1.62, 0.5], [1.65, 0]]);
      // bumbung: aksen dan rel
      for (const z of [0, 0.3])
        b.tampal('atas', 'mix', z ? HITAM : aksen, [[-1.4, z ? z - 0.05 : 0], [0.02, z ? z - 0.05 : 0], [0.02, z + 0.05], [-1.4, z + 0.05]], 0.004);
      for (const [x0, x1] of [[-1.34, 0.0]]) {
        const p = (x: number) => {
          const y = b.f.relY(x),
            z = b.f.relZ(x) - 0.03;
          return [V(x, y + 0.035, z - 0.016), V(x, y + 0.035, z + 0.016), V(x, y + 0.062, z + 0.012), V(x, y + 0.062, z - 0.012)];
        };
        b.bongkah('mix', KROM, p(x0), p(-0.6));
        b.bongkah('mix', KROM, p(-0.6), p(x1));
        for (const x of [x0 + 0.04, -0.64, x1 - 0.1])
          b.kotak('mix', KROM, [x, x + 0.07], [b.f.relY(x) - 0.02, b.f.relY(x) + 0.05], [b.f.relZ(x) - 0.045, b.f.relZ(x) - 0.018]);
      }
      // belakang: cermin besar, tiang bercahaya, bampar tebal
      gelap(b, 'buntut', [[0, 0.99], [0.68, 0.99], [0.58, 1.36], [0, 1.4]], HITAM, 0.004);
      b.tampal('buntut', 'glass', '#ffffff', [[0, 1.02], [0.54, 1.02], [0.48, 1.34], [0, 1.37]], 0.009, 0.1);
      for (let k = 0; k < 4; k++)
        b.tampal('buntut', 'glow', MERAH, [[0.59 - k * 0.012, 0.86 + k * 0.105], [0.71 - k * 0.02, 0.86 + k * 0.105], [0.7 - k * 0.02, 0.94 + k * 0.105], [0.585 - k * 0.012, 0.94 + k * 0.105]], 0.014, 0.06);
      gelap(b, 'buntut', [[0, 0.18], [0.76, 0.18], [0.76, 0.44], [0, 0.48]], '#1a1c1f');
      plat(b, 0.68);
      b.garis('buntut', HITAM, [[0, 0.52], [0.62, 0.52], [0.62, 0.96]]);
      b.keping('mix', aksen, [[-1.42, 1.5], [-1.44, 1.535], [-1.78, 1.5], [-1.8, 1.47]], 0, 0.54);
      b.garis('buntut', MERAH, [[0, 1.41], [0.2, 1.41]], 0.02, 'glow', 0.02);
    },
  },
};
