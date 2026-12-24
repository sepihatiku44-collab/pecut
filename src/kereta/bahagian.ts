// Bahagian kereta yang dikongsi: tingkap, cermin sisi, pintu, sayap, peresap, corong, lampu.
import type { Rupa, Titik } from '../teras/jenis.ts';
import { V, lerp } from '../teras/util.ts';
import type { Badan } from './poligon.ts';

export const HITAM = '#111316';
const KACA = '#ffffff';
/** Cermin depan, cermin belakang dan tingkap sisi berserta bingkai hitamnya. */
export function kabin(b: Badan, r: Rupa) {
  const { f } = b,
    [kaki, tepi, atas] = r.cerminD;
  for (const [zon, warna, naik, g] of [
    ['mix', HITAM, 0.004, 0.025],
    ['glass', KACA, 0.007, 0],
  ] as const) {
    const rel = (x: number) => f.relZ(x) - 0.03 + g,
      kosong = () => 0;
    b.jalur('atas', zon, warna, atas - g, tepi + g * 0.5, kosong, rel, naik);
    // kaki cermin melengkung ke hadapan di tengah
    b.tampal(
      'atas',
      zon,
      warna,
      [
        [tepi + g * 0.5, 0],
        [kaki + g * 0.5, 0],
        [lerp(kaki, tepi, 0.6) + g * 0.5, f.relZ(tepi) * 0.6],
        [tepi + g * 0.5, rel(tepi)],
      ],
      naik,
      0.05,
    );
    if (r.cerminB) b.jalur('atas', zon, warna, r.cerminB[1] - g * 0.5, r.cerminB[0] + g, kosong, (x) => rel(x) - 0.02, naik);
  }
  const akhir = r.tingkap[r.tingkap.length - 1][1];
  b.jalur(
    'sisi',
    'mix',
    HITAM,
    r.tingkap[0][0] - 0.05,
    akhir + 0.05,
    (x) => f.birai(x) + 0.004,
    (x) => f.relY(x) - 0.012,
    0.004,
  );
  for (const [x0, x1] of r.tingkap)
    b.jalur(
      'sisi',
      'glass',
      KACA,
      x0,
      x1,
      (x) => f.birai(x) + 0.026,
      (x) => f.relY(x) - 0.036,
      0.007,
    );
}
/** Cermin sisi bersegi pada tangkai. */
export function cerminSisi(b: Badan, x: number, zon: 'paint' | 'mix' = 'paint', warna = '#ffffff') {
  const y = b.f.birai(x),
    z = b.f.lebar(x) - b.f.masuk(x);
  b.bongkah(
    'mix',
    HITAM,
    [
      V(x - 0.05, y - 0.02, z - 0.03),
      V(x + 0.05, y - 0.02, z - 0.03),
      V(x + 0.04, y + 0.02, z - 0.03),
      V(x - 0.04, y + 0.02, z - 0.03),
    ],
    [V(x - 0.06, y + 0.05, z + 0.11), V(x + 0.01, y + 0.05, z + 0.11), V(x, y + 0.08, z + 0.11), V(x - 0.05, y + 0.08, z + 0.11)],
  );
  const q = (dx: number, k: number, g: number) => [
    V(x + dx, y + 0.09 - 0.055 * k, z + 0.055 + g),
    V(x + dx, y + 0.085 - 0.045 * k, z + 0.24 - g),
    V(x + dx, y + 0.1 + 0.045 * k, z + 0.25 - g),
    V(x + dx, y + 0.1 + 0.06 * k, z + 0.07 + g),
  ];
  b.bongkah(zon, warna, q(-0.06, 1, 0), q(0.02, 1, 0));
  b.bongkah(zon, warna, q(0.02, 1, 0), q(0.09, 0.45, 0.035));
  b.bongkah('mix', '#aebccb', q(-0.064, 0.85, 0.012), q(-0.06, 0.85, 0.012));
}

export const LAMPU = '#f4f9ff';
export const MERAH = '#ff1c34';
export const KARBON = '#1b1d21';
export const KROM = '#c3c8ce';
/** Garis pintu: dari tiang A ke bawah, sepanjang sil, naik ke tiang B. */
export const pintu = (b: Badan, x0: number, x1: number, bawah = 0.32) => {
  b.garis('sisi', HITAM, [
    [x1, b.f.birai(x1)],
    [x1 + 0.03, b.f.bahu(x1) - 0.06],
    [x1 - 0.05, bawah],
    [x0 + 0.08, bawah],
    [x0, b.f.bahu(x0) - 0.1],
    [x0 + 0.02, b.f.birai(x0)],
  ]);
};
export const pemegang = (b: Badan, x: number, warna = HITAM) => {
  const y = b.f.bahu(x) - 0.035;
  b.tampal(
    'sisi',
    'mix',
    warna,
    [
      [x, y],
      [x + 0.17, y],
      [x + 0.16, y + 0.028],
      [x + 0.01, y + 0.028],
    ],
    0.014,
  );
};
/** Skirt sisi yang menebal antara dua roda. */
export const skirt = (b: Badan, warna = KARBON, luar = 0.03) => {
  const r = b.r,
    [x0, x1] = [r.belakang[0] + r.belakang[1] + 0.06, r.depan[0] - r.depan[1] - 0.06],
    p = (x: number, y0: number, y1: number, k: number) => {
      const w = b.f.lebar(x);
      return [V(x, y0, w - 0.2), V(x, y0, w + k), V(x, y1, w + k - 0.012), V(x, y1 + 0.02, w - 0.2)];
    };
  b.bongkah(
    'mix',
    warna,
    p(x0, r.lantai - 0.03, r.lantai + 0.07, luar),
    p((x0 + x1) / 2, r.lantai - 0.03, r.lantai + 0.055, luar * 0.7),
  );
  b.bongkah(
    'mix',
    warna,
    p((x0 + x1) / 2, r.lantai - 0.03, r.lantai + 0.055, luar * 0.7),
    p(x1, r.lantai - 0.03, r.lantai + 0.07, luar),
  );
};
/** Bibir hadapan yang mengikut lengkung bampar. */
export const bibirD = (b: Badan, warna = KARBON, keluar = 0.06, y = b.r.lantai) => {
  const w = b.f.lebar(b.r.muncung),
    z = [0, 0.4, 0.72, 1].map((t) => t * w * 0.98),
    p = (i: number) => {
      const e = b.hujung(b.r.muncung, z[i], y + 0.03).x;
      return [
        V(e - 0.2, y - 0.02, z[i]),
        V(e + keluar, y - 0.02, z[i]),
        V(e + keluar - 0.01, y + 0.008, z[i]),
        V(e - 0.2, y + 0.015, z[i]),
      ];
    };
  for (let i = 0; i < 3; i++) b.bongkah('mix', warna, p(i), p(i + 1));
};
/** Peresap belakang dengan sirip. */
export const peresap = (b: Badan, sirip: number[], lebar = 0.62, tinggi = 0.2, warna = KARBON) => {
  const e = b.hujung(b.r.ekor, 0, b.r.lantai + 0.1).x,
    y = b.r.lantai;
  b.bongkah(
    'mix',
    '#0c0d0f',
    [V(e + 0.45, y - 0.02, 0), V(e + 0.45, y - 0.02, lebar), V(e + 0.45, y + 0.02, lebar), V(e + 0.45, y + 0.02, 0)],
    [
      V(e - 0.02, y + tinggi - 0.03, 0),
      V(e - 0.02, y + tinggi - 0.03, lebar),
      V(e - 0.02, y + tinggi, lebar),
      V(e - 0.02, y + tinggi, 0),
    ],
  );
  for (const z of sirip)
    b.keping(
      'mix',
      warna,
      [
        [e + 0.42, y - 0.03],
        [e - 0.05, y - 0.03],
        [e - 0.07, y + tinggi * 0.6],
        [e - 0.02, y + tinggi],
      ],
      z - 0.008,
      z + 0.008,
    );
};
export const plat = (b: Badan, y: number) =>
  b.tampal(
    'buntut',
    'mix',
    '#e9e9e4',
    [
      [0, y - 0.05],
      [0.2, y - 0.05],
      [0.2, y + 0.05],
      [0, y + 0.05],
    ],
    0.012,
  );
/** Sayap belakang bersegi: kerajang, tiang dan plat hujung. */
export const sayap = (
  b: Badan,
  x: number,
  y: number,
  w: number,
  { tiang = 0.42, warna = KARBON, hujung = 'mix' as 'mix' | 'paint', kail = 1.0, tapak = 0.02 } = {},
) => {
  if (b.tanpa.sayap) return;
  const p: Titik[] = [
    [x + 0.17, y],
    [x + 0.08, y + 0.03],
    [x - 0.1, y + 0.055],
    [x - 0.19, y + 0.1],
    [x - 0.185, y + 0.075],
    [x - 0.06, y + 0.015],
    [x + 0.1, y - 0.012],
  ];
  b.keping(
    'mix',
    warna,
    p.map(([a, c]) => [x + (a - x) * kail, c]),
    0,
    w,
  );
  b.keping(
    hujung,
    hujung === 'paint' ? '#ffffff' : warna,
    [
      [x + 0.2, y - 0.03],
      [x + 0.16, y + 0.05],
      [x - 0.2, y + 0.15],
      [x - 0.23, y - 0.06],
    ],
    w,
    w + 0.016,
  );
  const dek = b.f.atas(x + 0.12) - tapak;
  b.keping(
    'mix',
    HITAM,
    [
      [x + 0.28, dek],
      [x + 0.08, dek],
      [x - 0.05, y + 0.02],
      [x + 0.07, y + 0.01],
    ],
    tiang - 0.012,
    tiang + 0.012,
  );
};

/** Jalur cat dari muncung ke ekor, di bawah cermin. */
export const jalurCat = (
  b: Badan,
  z0: number,
  z1: number,
  warna = '#f4f1ea',
  { bonet = true, muka = true, bumbung = true, ekor = true } = {},
) => {
  if (b.tanpa.jalur) return;
  const { muncung, ekor: hujung, cerminD, cerminB } = b.r,
    petak = (x0: number, x1: number) =>
      b.tampal(
        'atas',
        'mix',
        warna,
        [
          [x0, z0],
          [x1, z0],
          [x1, z1],
          [x0, z1],
        ],
        0.003,
        0.2,
      );
  if (bonet) petak(cerminD[0] - 0.1, muncung + 0.1);
  if (muka) {
    b.tampal(
      'muka',
      'mix',
      warna,
      [
        [z0, 0.15],
        [z1, 0.15],
        [z1, 0.8],
        [z0, 0.8],
      ],
      0.003,
      0.35,
    );
  }
  if (bumbung) petak((cerminB?.[0] ?? -1) - 0.1, cerminD[2] + 0.1);
  if (ekor) {
    petak(hujung - 0.1, (cerminB?.[1] ?? hujung + 0.4) + 0.1);
    b.tampal(
      'buntut',
      'mix',
      warna,
      [
        [z0, 0.3],
        [z1, 0.3],
        [z1, 1.05],
        [z0, 1.05],
      ],
      0.003,
      0.35,
    );
  }
};
/** Bilah pengudaraan melintang di atas penutup enjin. */
export const bilah = (b: Badan, x0: number, x1: number, n: number, z: (x: number) => number, warna = KARBON) => {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, i / (n - 1)),
      p = (q: number, naik: number) => {
        const y = b.f.atas(q);
        return [V(q, y - 0.02, 0), V(q, y - 0.045, z(q)), V(q, y + naik - 0.028, z(q)), V(q, y + naik, 0)];
      };
    b.bongkah('mix', warna, p(x, 0.035), p(x + 0.1, 0.008));
  }
};
/** Corong udara: bongkah meruncing dengan mulut gelap menghadap ke depan. */
export const corong = (b: Badan, x0: number, x1: number, z0: number, z1: number, h: number, zon: 'paint' | 'mix' = 'paint') => {
  const y = (x: number) => b.f.atas(x) - 0.03,
    p = (x: number, k: number, g: number) => [
      V(x, y(x), z0 ? z0 - g : 0),
      V(x, y(x) - 0.01, z1 + g),
      V(x, y(x) + 0.03 + h * k, z1 - 0.02),
      V(x, y(x) + 0.03 + h * k, z0 ? z0 + 0.02 : 0),
    ],
    warna = zon === 'paint' ? '#ffffff' : KARBON;
  b.bongkah(zon, warna, p(x0, 0, 0), p(lerp(x0, x1, 0.6), 0.85, 0));
  b.bongkah(zon, warna, p(lerp(x0, x1, 0.6), 0.85, 0), p(x1, 1, 0));
  const m = p(x1 + 0.003, 0.86, -0.02);
  b.bongkah(
    'mix',
    '#050506',
    m,
    m.map((v) => v.clone().setX(x1 + 0.006)),
  );
};
/** Sirip tegak di tengah belakang. */
export const sirip = (b: Badan, x0: number, x1: number, y: number, zon: 'paint' | 'mix' = 'mix') =>
  b.keping(
    zon,
    zon === 'paint' ? '#ffffff' : KARBON,
    [
      [x0, b.f.atas(x0) - 0.03],
      [lerp(x0, x1, 0.45), y],
      [x1, y],
      [x1 + 0.06, b.f.atas(x1 + 0.06) - 0.03],
    ],
    0,
    0.011,
  );
/** Bibir terpesong ke atas di hujung but. */
export const ekorItik = (b: Badan, h: number, zon: 'paint' | 'mix' = 'paint', panjang = 0.24) => {
  if (b.tanpa.sayap) return;
  const r = b.r,
    w = b.f.relZ(r.ekor),
    z = [0, 0.55, 0.9, 1.22].map((t) => Math.min(t * w, b.f.lebar(r.ekor) - 0.06)),
    y = (x: number, q: number) => lerp(b.f.atas(x), b.f.birai(x), Math.min(1, (q / b.f.lebar(x)) ** 2)) - 0.02,
    p = (q: number) => {
      const e = b.hujung(r.ekor, q, y(r.ekor, q)).x,
        a = e + panjang;
      return [
        V(a, y(a, q), q),
        V(e, y(r.ekor, q) - 0.02, q),
        V(e - 0.045, y(r.ekor, q) + h, q),
        V(e + 0.01, y(r.ekor, q) + h + 0.012, q),
      ];
    };
  for (let i = 0; i < 3; i++) b.bongkah(zon, zon === 'paint' ? '#ffffff' : KARBON, p(z[i]), p(z[i + 1]));
};
/** Lampu: kanta gelap, jalur nyala dan projektor. */
export const lampuD = (b: Badan, kanta: Titik[], jalur: Titik[], projektor: Titik[] = [], tebal = 0.018) => {
  b.tampal('muka', 'glass', '#ffffff', kanta, 0.008, 0.08);
  if (jalur.length) b.garis('muka', LAMPU, jalur, tebal, 'glow', 0.014);
  for (const [z, y] of projektor)
    b.tampal(
      'muka',
      'glow',
      LAMPU,
      [
        [z - 0.032, y - 0.016],
        [z + 0.03, y - 0.012],
        [z + 0.034, y + 0.018],
        [z - 0.028, y + 0.014],
      ],
      0.014,
      0.08,
    );
};
export const gelap = (b: Badan, arah: 'muka' | 'buntut' | 'sisi' | 'atas', p: Titik[], warna = '#08090a', naik = 0.006) =>
  b.tampal(arah, 'mix', warna, p, naik, arah === 'sisi' ? 0.1 : 0.2);
export const palang = (b: Badan, ys: number[], z: (y: number) => number, warna = '#3a3e44', z0 = 0) => {
  for (const y of ys)
    b.garis(
      'muka',
      warna,
      [
        [z0, y],
        [z(y), y],
      ],
      0.012,
      'mix',
      0.012,
    );
};
