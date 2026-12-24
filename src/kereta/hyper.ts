// Pulse: hypercar konsep. Badan karbon gelap dengan panel cat, kanopi titisan air, garis cahaya sian dan sayap terbelah. Hadapan ialah +x semasa dibina.
import * as THREE from 'three';
import type { Geo, Kereta, SpecKereta, Titik } from '../teras/jenis.ts';
import { V, clamp, lerp } from '../teras/util.ts';
import { ZON, type Zon, bekasKosong, glowMat, mixMat, tinted, wheelMat } from './bina.ts';
import { RIM } from '../teras/alat.ts';
import { rodaPoligon } from './roda.ts';

const SIAN = '#22e4ff',
  MERAH = '#ff1c34',
  PERAK = '#c4cad2',
  KARBON = '#1d2026',
  GELAP = '#0b0c0f';
/** Lengkung licin melalui pasangan [x, nilai] yang disusun mengikut x. */
const alur =
  (...p: Titik[]) =>
  (x: number) => {
    if (x <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++)
      if (x <= p[i][0]) {
        const t = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
        return lerp(p[i - 1][1], p[i][1], t * t * (3 - 2 * t));
      }
    return p[p.length - 1][1];
  };
const RODA = [
  { x: 1.34, r: 0.35, w: 0.25 },
  { x: -1.36, r: 0.37, w: 0.32 },
];
const lebar = alur([-2.2, 0.9], [-1.4, 1.01], [-0.35, 0.84], [0.3, 0.83], [1.3, 0.985], [2.0, 0.93], [2.3, 0.72]);
const tulang = alur([-2.2, 0.76], [-1.2, 0.9], [-0.5, 0.86], [0.6, 0.74], [1.2, 0.62], [2.3, 0.36]);
const lembah = alur([-2.2, 0.7], [-1.3, 0.7], [-0.4, 0.55], [0.5, 0.5], [1.3, 0.54], [2.3, 0.33]);
const bahu = alur([-2.2, 0.8], [-1.45, 0.96], [-0.35, 0.62], [0.35, 0.58], [1.25, 0.87], [1.8, 0.7], [2.3, 0.38]);
const bawah = (x: number) =>
  RODA.reduce((y, q) => {
    const d = Math.abs(x - q.x),
      R = q.r + 0.06;
    return d < R ? Math.max(y, q.r + Math.sqrt(R * R - d * d)) : y;
  }, 0.2);
/** Titik pada badan: x sepanjang kereta, k = 0 tengah, 2 lembah, 3 puncak spatbor, 6 bibir bawah; k negatif ialah sebelah kiri. */
function P(x: number, k: number, naik = 0) {
  const s = k < 0 ? -1 : 1,
    W = lebar(x),
    F = bahu(x),
    lo = Math.min(bawah(x), F - 0.05),
    T = tulang(x),
    q = [
      [0, T],
      [0.17 * W, T - 0.015],
      [0.44 * W, lembah(x)],
      [0.71 * W, F],
      [0.91 * W, F - Math.min(0.09, (F - lo) * 0.4)],
      [W, lerp(F, lo, 0.62)],
      [0.975 * W, lo],
    ];
  k = Math.min(5.9999, Math.abs(k));
  const i = Math.floor(k),
    t = k - i,
    g = (n: number) => (n < 0 ? [-q[1][0], q[1][1]] : q[Math.min(6, n)]),
    [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  const [z, y] = [0, 1].map(
    (n) =>
      0.5 *
      (2 * b[n] +
        (c[n] - a[n]) * t +
        (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
        (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t),
  );
  return V(x, y + naik, (z + naik * clamp(k - 2.6, 0, 2) * 0.6) * s);
}
// jaringan badan: keratan x (rapat di sekitar gerbang roda) dan 25 titik keliling
const xs = [
  ...new Set([
    ...Array.from({ length: 15 }, (_, i) => lerp(-2.2, 2.3, i / 14)),
    ...RODA.flatMap((q) => Array.from({ length: 9 }, (_, i) => q.x - Math.cos((i / 8) * Math.PI) * (q.r + 0.0599))),
  ]),
]
  .sort((a, b) => a - b)
  .filter((x, i, l) => !i || x - l[i - 1] > 0.02);
const NOD = xs.map((x) => Array.from({ length: 25 }, (_, j) => P(x, j / 2 - 6)));
/** Titik pada segi tiga badan yang sebenar, dinaikkan sedikit dari permukaannya. */
function PK(x: number, k: number, naik = 0) {
  let i = 0;
  while (i < xs.length - 2 && x > xs[i + 1]) i++;
  const v = clamp((k + 6) * 2, 0, 24),
    j = Math.min(23, Math.floor(v)),
    a = clamp((x - xs[i]) / (xs[i + 1] - xs[i]), 0, 1),
    b = v - j,
    [p, q, r, t] = [NOD[i][j], NOD[i + 1][j], NOD[i][j + 1], NOD[i + 1][j + 1]],
    n = t.clone().sub(p).cross(q.clone().sub(r)).normalize(),
    o =
      a + b < 1
        ? p.clone().addScaledVector(q.clone().sub(p), a).addScaledVector(r.clone().sub(p), b)
        : t
            .clone()
            .addScaledVector(r.clone().sub(t), 1 - a)
            .addScaledVector(q.clone().sub(t), 1 - b);
  if (n.x * p.x * 0.2 + n.y * (p.y - 0.35) + n.z * p.z < 0) n.negate();
  return { o: o.addScaledVector(n, naik), n };
}
const KASAR = 0.4;
/** Permukaan daripada fungsi f(a, b), a dan b 0..1; muka dihadapkan ke arah luar. */
function muka(
  f: (a: number, b: number) => THREE.Vector3,
  n: number,
  m: number,
  luar: (x: number, y: number, z: number) => number[],
) {
  // petak besar: poligonnya memang untuk dilihat
  if (n > 2) n = Math.max(2, Math.round(n * KASAR));
  if (m > 2) m = Math.max(2, Math.round(m * KASAR));
  const g = new THREE.BufferGeometry(),
    p: number[] = [],
    t: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) p.push(...f(i / n, j / m).toArray());
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j,
        c = a + m + 1;
      t.push(a, c, a + 1, a + 1, c, c + 1);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(t);
  g.computeVertexNormals();
  const N = g.attributes.normal,
    q = g.attributes.position;
  let s = 0;
  for (let i = 0; i < q.count; i++) {
    const o = luar(q.getX(i), q.getY(i), q.getZ(i));
    s += o[0] * N.getX(i) + o[1] * N.getY(i) + o[2] * N.getZ(i);
  }
  if (s < 0) {
    for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]];
  }
  // setiap petak mendapat satu arah cahaya sendiri
  const pos: number[] = [],
    nor: number[] = [],
    v = (i: number) => new THREE.Vector3().fromArray(p, i * 3);
  for (let i = 0; i < t.length; i += 6) {
    const u = t.slice(i, i + 6),
      [a, b, c, , , d] = u.map(v),
      e = new THREE.Vector3()
        .crossVectors(b.sub(a), c.sub(a))
        .add(new THREE.Vector3().crossVectors(v(u[4]).sub(v(u[3])), d.sub(v(u[3]))))
        .normalize();
    for (const j of u) {
      pos.push(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]);
      nor.push(e.x, e.y, e.z);
    }
  }
  const h = new THREE.BufferGeometry();
  h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  h.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return h;
}
const KELUAR = (x: number, y: number, z: number) => [x * 0.2, y - 0.35, z];

/** Pulse mengekalkan sayap dan jalurnya; hanya rim boleh ditukar. */
export function buildHyper(D: SpecKereta, rim = 0): Kereta {
  const car = new THREE.Group(),
    wheels: THREE.Group[] = [],
    paint = new THREE.MeshPhysicalMaterial({
      color: D.col,
      metalness: 0.6,
      roughness: 0.27,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    }),
    glass = new THREE.MeshPhysicalMaterial({ color: '#080b10', roughness: 0.05, clearcoat: 1, envMapIntensity: 0.8 });
  const bin = bekasKosong(),
    asal = new THREE.Matrix4(),
    add = (k: Zon, g: Geo, c = '#ffffff') => bin[k].push([g, { color: new THREE.Color(c) }, asal]);
  const panel = (
    k: Zon,
    x0: number,
    x1: number,
    dalam: (a: number) => number,
    luar: (a: number) => number,
    c: string | undefined,
    naik = 0.014,
    n = 18,
  ) => {
    // jalur [x, k] dipotong pada garisan jaringan badan, jadi setiap keping terletak rata di atas satu segi
    const pos: number[] = [],
      nor: number[] = [],
      satah: [number, number, number][] = [];
    for (const x of xs) satah.push([1, 0, x]);
    for (let q = -12; q <= 12; q++) satah.push([0, 1, q / 2]);
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const [a0, a1] = [i / n, (i + 1) / n],
          t = (a: number, luaran: boolean): Titik => [lerp(x0, x1, a), s * (luaran ? luar(a) : dalam(a))];
        let keping: Titik[][] = [[t(a0, false), t(a1, false), t(a1, true), t(a0, true)]];
        const belah = (f: (p: Titik) => number) => {
          keping = keping.flatMap((p) => {
            const d = p.map(f);
            if (d.every((q) => q > -1e-6) || d.every((q) => q < 1e-6)) return [p];
            return [1, -1].map((arah) =>
              p.flatMap((v, j): Titik[] => {
                const w = (j + 1) % p.length,
                  o: Titik[] = d[j] * arah >= 0 ? [v] : [];
                if (d[j] * d[w] < 0) {
                  const u = d[j] / (d[j] - d[w]);
                  o.push([lerp(v[0], p[w][0], u), lerp(v[1], p[w][1], u)]);
                }
                return o;
              }),
            );
          });
        };
        for (const [u, v, c] of satah) belah((p) => u * p[0] + v * p[1] - c);
        // pepenjuru yang membahagi setiap petak kepada dua segi tiga
        keping = keping.flatMap((p) => {
          const cx = p.reduce((q, v) => q + v[0], 0) / p.length,
            ck = p.reduce((q, v) => q + v[1], 0) / p.length;
          let i = 0;
          while (i < xs.length - 2 && cx > xs[i + 1]) i++;
          const j = Math.floor((ck + 6) * 2);
          keping = [p];
          belah((v) => (v[0] - xs[i]) / (xs[i + 1] - xs[i]) + ((v[1] + 6) * 2 - j) - 1);
          return keping;
        });
        for (const p of keping) {
          if (p.length < 3) continue;
          const cx = p.reduce((q, v) => q + v[0], 0) / p.length,
            ck = p.reduce((q, v) => q + v[1], 0) / p.length,
            { n: arah } = PK(cx, ck),
            // tarik sedikit ke pusat supaya titik di tepi memilih segi yang betul
            v = p.map(([x, k]) => PK(lerp(x, cx, 1e-4), lerp(k, ck, 1e-4)).o.addScaledVector(arah, naik));
          for (let q = 1; q < v.length - 1; q++) {
            const balik =
              v[q]
                .clone()
                .sub(v[0])
                .cross(v[q + 1].clone().sub(v[0]))
                .dot(arah) < 0;
            for (const w of balik ? [v[0], v[q + 1], v[q]] : [v[0], v[q], v[q + 1]]) {
              pos.push(w.x, w.y, w.z);
              nor.push(arah.x, arah.y, arah.z);
            }
          }
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    add(k, g, c);
  };
  const tiub = (k: Zon, pts: THREE.Vector3[], r: number, c: string, licin = 24) =>
    add(k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), licin, r, 5), c);
  const garis = (pts: number[][], r: number, c: string, naik = 0.022) => {
    for (const s of [-1, 1])
      tiub(
        'glow',
        pts.flatMap(([x, k], i) =>
          (i ? [0.2, 0.4, 0.6, 0.8, 1] : [1]).map((t) => {
            const [a, b] = i ? [lerp(pts[i - 1][0], x, t), s * lerp(pts[i - 1][1], k, t)] : [x, s * k];
            // naik mengikut lengkung licin, supaya garis tidak bergerigi di sempadan segi
            return PK(a, b)
              .o.add(P(a, b, naik * 1.2))
              .sub(P(a, b));
          }),
        ),
        r,
        c,
        pts.length * 6,
      );
  };
  const kotak = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, rz = 0, ry = 0, k: Zon = 'mix') => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(k, g, c);
  };
  const kepingXY = (pts: number[][], z: number, t: number, c: string) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), {
      depth: t,
      bevelEnabled: false,
    });
    g.translate(0, 0, z - t / 2);
    add('mix', g, c);
  };
  const kepingXZ = (pts: number[][], y: number, t: number, c: string, miring = 0) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), {
      depth: t,
      bevelEnabled: false,
    });
    g.rotateX(-Math.PI / 2);
    if (miring) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.abs(p.getZ(i)) * miring);
      g.computeVertexNormals();
    }
    g.translate(0, y, 0);
    add('mix', g, c);
  };

  // badan karbon
  add(
    'mix',
    muka((a, b) => P(xs[Math.round(a * (xs.length - 1))], lerp(-6, 6, b)), (xs.length - 1) / KASAR, 24 / KASAR, KELUAR),
    KARBON,
  );
  for (const [x, arah] of [
    [-2.2, -1],
    [2.3, 1],
  ])
    add(
      'mix',
      muka(
        (a: number, b: number) => {
          const p = P(x, lerp(-6, 6, b));
          return V(x + arah * 0.02 * a, lerp(p.y, 0.24, a), p.z * lerp(1, 0.96, a));
        },
        2,
        40,
        () => [arah, 0, 0],
      ),
      GELAP,
    );
  kotak(4.2, 0.26, 1.18, 0, 0.32, 0, GELAP);
  kotak(1.7, 0.1, 1.72, 0, 0.2, 0, GELAP);

  // panel cat: spatbor hadapan dan belakang yang meruncing ke pinggang
  const runcing = (a: number, puncak: number) => Math.sin(Math.PI * clamp(a, 0, 1) ** puncak) ** 0.75;
  panel(
    'paint',
    0.38,
    2.2,
    (a: number) => 3.3 - 1.0 * runcing(Math.min(0.57, a * 0.86), 1.25) - 1.0 * Math.max(0, (a - 0.62) / 0.38),
    (a: number) => 3.3 + 2.1 * Math.min(1, a * 2.6) * (1 - 0.35 * a),
    undefined,
    0.014,
    30,
  );
  panel(
    'paint',
    -2.08,
    -0.2,
    (a: number) => 3.3 - 0.95 * runcing(0.14 + (1 - a) * 0.72, 1),
    (a: number) => 3.3 + 2.1 * Math.min(1, (1 - a) * 2.4),
    undefined,
    0.014,
    30,
  );
  panel(
    'paint',
    -0.3,
    0.6,
    (a: number) => 2.35 + 0.1 * a,
    (a: number) => 2.75 + 0.2 * a,
    undefined,
    0.012,
    12,
  ); // bilah biru di pinggang
  // jalur perak dan sirip pengudaraan
  panel(
    'mix',
    0.7,
    1.75,
    (a: number) => 1.55 - a * 0.25,
    (a: number) => 1.55 - a * 0.25 + 0.42 * Math.sin(Math.PI * Math.min(1, a + 0.12)),
    PERAK,
    0.016,
    14,
  );
  panel(
    'mix',
    -1.75,
    -0.5,
    (a: number) => 1.35 + a * 0.45,
    (a: number) => 1.35 + a * 0.45 + 0.42 * Math.sin(Math.PI * clamp(a * 0.92, 0, 1)),
    PERAK,
    0.016,
    14,
  );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      for (const [x, k] of [
        [0.62 + i * 0.14, 2.15],
        [-0.5 - i * 0.14, 2.2],
      ]) {
        const p = P(x, s * k, 0.03);
        kotak(0.035, 0.05, 0.24, p.x, p.y, p.z, '#3a3f48', 0.5, s * 0.5);
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 1.22 + i * 0.13,
      p = P(x, 0, 0.018);
    kotak(0.05, 0.03, 0.27 - i * 0.022, x, p.y, 0, i % 2 ? '#4a505a' : '#2d3138', -0.35);
  }

  // kanopi titisan air
  const kw = alur([-1.05, 0.2], [-0.2, 0.47], [0.25, 0.49], [0.8, 0.34], [1.08, 0.05]),
    kh = alur([-1.05, 0.93], [-0.35, 1.15], [0.05, 1.14], [0.6, 0.93], [1.08, 0.66]);
  const K = (x: number, b: number, naik = 0) => {
    const q = Math.PI * b,
      dasar = Math.min(tulang(x) - 0.12, kh(x) - 0.05),
      c = Math.cos(q),
      n = Math.sin(q);
    return V(
      x,
      dasar + (kh(x) - dasar + naik) * Math.pow(Math.max(0, n), 0.8),
      (kw(x) + naik) * Math.sign(c) * Math.abs(c) ** 0.85,
    );
  };
  add(
    'glass',
    muka(
      (a, b) => K(lerp(-1.05, 1.08, a), b),
      30,
      22,
      (_, y, z) => [0, y - 0.7, z],
    ),
  );
  add(
    'mix',
    muka(
      (a, b) => K(lerp(-1.03, -0.28, a), lerp(0.2 + 0.1 * a, 0.8 - 0.1 * a, b), 0.012),
      10,
      10,
      () => [0, 1, 0],
    ),
    '#2b2f37',
  ); // panel bumbung
  for (const s of [-1, 1])
    tiub(
      'mix',
      Array.from({ length: 13 }, (_, i) => {
        const x = lerp(-1.0, 1.0, i / 12),
          p = P(x, 0);
        return V(x, p.y + 0.005, s * (kw(x) + 0.015));
      }),
      0.022,
      '#33383f',
    );
  {
    const g = new THREE.CylinderGeometry(0.075, 0.1, 0.62, 4, 1);
    g.rotateY(Math.PI / 4);
    g.rotateZ(Math.PI / 2);
    g.scale(1, 0.8, 1.15);
    g.translate(-0.55, 1.17, 0);
    add('mix', g, KARBON);
    kotak(0.02, 0.07, 0.13, -0.235, 1.175, 0, GELAP);
  } // corong bumbung
  tiub(
    'glow',
    Array.from({ length: 8 }, (_, i) => K(lerp(0.12, 0.98, i / 7), 0.5, 0.008)),
    0.007,
    '#bdf6ff',
  );
  for (const s of [-1, 1]) {
    tiub('mix', [V(0.5, 0.78, s * 0.44), V(0.52, 0.88, s * 0.66), V(0.5, 0.93, s * 0.8)], 0.018, KARBON, 8);
    const m = new THREE.OctahedronGeometry(1, 1);
    m.scale(0.16, 0.05, 0.1);
    m.rotateY(s * 0.5);
    m.translate(0.52, 0.95, s * 0.88);
    add('mix', m, '#2a2e35');
  }

  // lampu hadapan dan garis sian
  panel(
    'mix',
    1.55,
    2.12,
    (a: number) => 2.5 - a * 0.35,
    (a: number) => 2.75 + Math.sin(Math.PI * a) * 1.1,
    GELAP,
    0.024,
    12,
  );
  garis(
    [
      [1.62, 3.35],
      [1.8, 3.0],
      [1.84, 3.5],
      [2.06, 2.55],
    ],
    0.017,
    '#c9faff',
    0.036,
  );
  garis(
    [
      [1.72, 3.55],
      [1.92, 3.15],
      [2.1, 2.45],
    ],
    0.01,
    SIAN,
    0.036,
  );
  garis(
    [
      [2.18, 3.6],
      [2.24, 2.6],
      [2.285, 1.7],
    ],
    0.017,
    SIAN,
    0.02,
  );
  garis(
    [
      [0.95, 1.25],
      [1.25, 1.5],
      [1.42, 1.15],
      [1.95, 0.75],
    ],
    0.013,
    SIAN,
  );
  garis(
    [
      [0.2, 3.0],
      [0.55, 2.55],
      [0.95, 2.3],
    ],
    0.008,
    SIAN,
    0.026,
  );
  // pemisah udara dan sirip sudut bertepi merah
  kepingXZ(
    [
      [1.7, -1.0],
      [2.12, -1.06],
      [2.36, -0.66],
      [2.5, -0.3],
      [2.44, 0],
      [2.5, 0.3],
      [2.36, 0.66],
      [2.12, 1.06],
      [1.7, 1.0],
    ],
    0.15,
    0.045,
    KARBON,
  );
  for (const s of [-1, 1]) {
    kepingXY(
      [
        [1.72, 0.17],
        [2.14, 0.17],
        [2.02, 0.42],
        [1.74, 0.6],
      ],
      s * 1.03,
      0.025,
      KARBON,
    );
    tiub('glow', [V(1.75, 0.6, s * 1.035), V(2.03, 0.42, s * 1.035), V(2.14, 0.2, s * 1.035)], 0.014, MERAH, 10);
    kotak(0.34, 0.03, 0.2, 2.2, 0.3, s * 0.72, KARBON, -0.18, s * 0.5);
  }

  // tulang belakang bercahaya
  tiub(
    'glow',
    Array.from({ length: 6 }, (_, i) => P(lerp(-1.05, -1.95, i / 5), 0, 0.02)),
    0.014,
    SIAN,
  );
  for (const s of [-1, 1])
    for (const [x, l] of [
      [-1.38, 0.2],
      [-1.66, 0.13],
    ])
      add(
        'glow',
        muka(
          (a: number, b: number) =>
            P(x + (a - 0.5) * l * 2, s * (0.45 + (b - 0.5) * 0.75 * (1 - Math.abs(a - 0.5) * 2) + (a - 0.5) * 0.3), 0.02),
          6,
          2,
          KELUAR,
        ),
        SIAN,
      );
  // muka belakang: garis merah, peresap dan ekzos
  for (const s of [-1, 1]) {
    tiub(
      'glow',
      [V(-2.235, 0.6, s * 0.16), V(-2.235, 0.66, s * 0.5), V(-2.225, 0.64, s * 0.72), V(-2.2, 0.5, s * 0.87)],
      0.021,
      MERAH,
      20,
    );
    garis(
      [
        [-1.72, 2.2],
        [-1.98, 2.35],
        [-2.06, 3.3],
      ],
      0.012,
      MERAH,
    );
    for (const z of [0.3, 0.52, 0.74])
      kepingXY(
        [
          [-1.9, 0.14],
          [-2.36, 0.12],
          [-2.28, 0.38],
          [-1.9, 0.38],
        ],
        s * z,
        0.022,
        '#30343c',
      );
  }
  kotak(0.05, 0.05, 1.5, -2.23, 0.42, 0, '#30343c');
  kepingXZ(
    [
      [-1.8, -0.92],
      [-2.34, -0.86],
      [-2.34, 0.86],
      [-1.8, 0.92],
    ],
    0.13,
    0.03,
    KARBON,
  );
  for (const q of D.pipes) {
    const g = new THREE.CylinderGeometry(0.075, 0.075, 0.2, 6, 1, true);
    g.rotateZ(Math.PI / 2);
    g.translate(-2.27, q[0], q[1]);
    add('mix', g, PERAK);
    const h = new THREE.CircleGeometry(0.068, 6);
    h.rotateY(-Math.PI / 2);
    h.translate(-2.29, q[0], q[1]);
    add('mix', h, GELAP);
  }
  // sayap terbelah: dua bilah berasingan dengan plat hujung bercahaya
  for (const s of [-1, 1]) {
    const f = (a: number, b: number) => V(lerp(-1.86, -2.2, b) - a * 0.16, 1.2 - a * 0.05 + b * 0.05, s * lerp(0.2, 1.0, a)); // bilah condong ke belakang dan ke luar
    add(
      'mix',
      muka(
        (a, b) => f(a, b),
        6,
        4,
        () => [0, 1, 0],
      ),
      KARBON,
    );
    add(
      'mix',
      muka(
        (a, b) => f(a, b).add(V(0, -0.03, 0)),
        6,
        4,
        () => [0, -1, 0],
      ),
      GELAP,
    );
    tiub(
      'mix',
      [f(0, 1), f(1, 1)].map((p) => p.add(V(0, -0.015, 0))),
      0.017,
      '#343942',
      6,
    );
    kepingXY(
      [
        [-1.72, 1.08],
        [-2.0, 1.36],
        [-2.3, 1.42],
        [-2.2, 1.1],
        [-1.95, 1.0],
      ],
      s * 0.2,
      0.024,
      KARBON,
    );
    tiub('glow', [V(-1.72, 1.09, s * 0.2), V(-2.0, 1.365, s * 0.2), V(-2.3, 1.425, s * 0.2)], 0.015, SIAN, 12);
    kepingXY(
      [
        [-1.92, 1.02],
        [-2.02, 1.3],
        [-2.46, 1.38],
        [-2.42, 0.98],
        [-2.1, 0.9],
      ],
      s * 1.0,
      0.024,
      KARBON,
    );
    tiub(
      'glow',
      [V(-1.92, 1.03, s * 1.005), V(-2.02, 1.305, s * 1.005), V(-2.46, 1.385, s * 1.005), V(-2.42, 1.0, s * 1.005)],
      0.016,
      SIAN,
      18,
    );
    kepingXY(
      [
        [-1.6, 0.8],
        [-1.8, 0.8],
        [-2.1, 1.2],
        [-1.92, 1.2],
      ],
      s * 0.34,
      0.03,
      KARBON,
    );
  }

  RODA.forEach((q, i) => {
    const geo = rodaPoligon(q.r, q.w, RIM[rim]?.rim ?? D.rim);
    for (const s of [1, -1]) {
      const g = new THREE.Group(),
        spin = new THREE.Mesh(geo, wheelMat);
      g.position.set(q.x, q.r, s * (lebar(q.x) - q.w / 2 + 0.005));
      if (s < 0) g.rotation.y = Math.PI;
      g.add(spin);
      g.userData = { spin, side: s, front: !i };
      wheels.push(g);
      car.add(g);
    }
  });

  const akar = new THREE.Group(),
    mats = { paint, glass, mix: mixMat, glow: glowMat };
  for (const k of ZON) {
    const m = new THREE.Mesh(tinted(bin[k], akar), mats[k]);
    m.castShadow = m.receiveShadow = true;
    car.add(m);
  }
  car.rotation.y = Math.PI / 2;
  return { car, wheels, paint, pipes: D.pipes.map(([y, z, q]) => [z, y, 2.38, q]) };
}
