// Kenderaan, halangan kerja jalan, dan susunan baris trafik.
import * as THREE from 'three';
import { gifts, trail } from './barang.ts';
import { blobGeo, blobMat, carMat } from '../paparan/bahan.ts';
import { type Berus, brush, flag } from '../paparan/bentuk.ts';
import { burst } from '../paparan/kesan.ts';
import { bend, scene } from '../paparan/pemapar.ts';
import type { Bentuk, JenisHalangan, JenisKenderaan, Titik, Unit } from '../teras/jenis.ts';
import { FLOW, G, cruise } from '../teras/keadaan.ts';
import { atur, clamp, laneX, lerp, pick } from '../teras/util.ts';

const KINDS: Record<JenisKenderaan, number> = { sedan: 4.3, van: 4.9, lori: 8.2, bas: 9.6 };
export function vehicle(kind: JenisKenderaan, col: string, hias?: (b: Berus) => void): Bentuk {
  const b = brush(),
    len = KINDS[kind],
    tyre = (x: number, z: number, r = 0.34) => {
      const g = new THREE.CylinderGeometry(r, r, 0.26, 10);
      g.rotateZ(Math.PI / 2);
      g.translate(x, r, z);
      b.put(g, '#17161d');
      const h = new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.28, 8);
      h.rotateZ(Math.PI / 2);
      h.translate(x, r, z);
      b.put(h, '#b9bdc8');
    };
  const prof = (pts: Titik[], w: number, c: string) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), {
      depth: w - 0.16,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 1,
    });
    g.translate(0, 0, -(w - 0.16) / 2);
    g.rotateY(Math.PI / 2);
    return b.put(g, c);
  }; // z sisi = hadapan
  const lights = (y: number, w: number, z: number, h = 0.16) => {
    for (const s of [-1, 1]) {
      b.box(0.42, h, 0.08, s * (w / 2 - 0.3), y, z, '#ff2438');
      b.box(0.4, h, 0.08, s * (w / 2 - 0.3), y, -z, '#fff6d8');
    }
    b.box(0.5, 0.14, 0.06, 0, y - 0.24, z, '#f4f4f0');
  };
  if (kind === 'sedan') {
    prof(
      [
        [-2.05, 0.3],
        [2.05, 0.3],
        [2.08, 0.66],
        [1.9, 0.86],
        [0.95, 0.94],
        [-1.4, 0.98],
        [-2.05, 0.92],
      ],
      1.8,
      col,
    );
    prof(
      [
        [1.0, 0.95],
        [0.3, 1.4],
        [-0.95, 1.42],
        [-1.65, 0.98],
      ],
      1.5,
      '#1b2230',
    );
    prof(
      [
        [0.28, 1.4],
        [0.2, 1.47],
        [-0.88, 1.48],
        [-0.95, 1.42],
      ],
      1.42,
      col,
    );
    lights(0.76, 1.8, 2.13);
    b.box(1.82, 0.16, 0.1, 0, 0.4, 2.1, '#2a2a33');
    for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) tyre(s * 0.84, z);
  }
  if (kind === 'van') {
    prof(
      [
        [-2.35, 0.32],
        [2.35, 0.32],
        [2.4, 0.9],
        [2.0, 1.15],
        [1.45, 1.95],
        [-2.35, 2.0],
      ],
      1.95,
      col,
    );
    b.box(1.6, 0.6, 0.06, 0, 1.52, 2.44, '#1b2230');
    for (const s of [-1, 1]) b.box(0.05, 0.55, 3.1, s * 0.985, 1.5, 0.1, '#1b2230');
    lights(0.95, 1.95, 2.45, 0.3);
    for (const z of [-1.5, 1.5]) for (const s of [-1, 1]) tyre(s * 0.9, z, 0.37);
  }
  if (kind === 'lori') {
    b.box(2.35, 2.6, 5.7, 0, 2.15, 1.15, '#f1ede4');
    b.box(2.38, 0.5, 5.72, 0, 1.6, 1.15, col);
    for (const x of [-0.58, 0.58]) b.box(1.1, 2.3, 0.05, x, 2.15, 4.02, '#dcd7cc');
    prof(
      [
        [2.0, 0.5],
        [4.0, 0.5],
        [4.0, 1.5],
        [3.7, 2.6],
        [2.0, 2.65],
      ],
      2.2,
      col,
    );
    b.box(2.0, 0.8, 0.1, 0, 2.0, -3.98, '#1b2230');
    b.box(2.1, 0.25, 7.6, 0, 0.7, 0.1, '#33323d');
    lights(0.72, 2.3, 4.08, 0.2);
    for (const z of [-3, 1.9, 3]) for (const s of [-1, 1]) tyre(s * 1.0, z, 0.46);
  }
  if (kind === 'bas') {
    prof(
      [
        [-4.7, 0.4],
        [4.7, 0.4],
        [4.72, 2.7],
        [4.4, 2.95],
        [-4.7, 2.95],
      ],
      2.35,
      col,
    );
    for (const s of [-1, 1]) b.box(0.05, 0.85, 8.4, s * 1.185, 2.0, 0, '#1b2230');
    b.box(2, 0.9, 0.06, 0, 2.05, 4.78, '#1b2230');
    b.box(2.38, 0.22, 9.2, 0, 1.2, 0, '#ffffff');
    lights(0.95, 2.35, 4.78, 0.3);
    for (const z of [-3, 3]) for (const s of [-1, 1]) tyre(s * 1.08, z, 0.46);
  }
  hias?.(b);
  return { geo: b.done(), len, w: kind === 'sedan' ? 1.8 : kind === 'van' ? 1.95 : 2.35, kind };
}
export const FLEET: Record<JenisKenderaan, Bentuk[]> = {
  sedan: ['#3f8ee0', '#f2f0ea', '#e9b93a', '#7b5cd6', '#2fa88a', '#c23b4a'].map((c) => vehicle('sedan', c)),
  van: ['#f7f3ea', '#f08a3c', '#4a9ad4'].map((c) => vehicle('van', c)),
  lori: ['#d8453f', '#2f73c9', '#2f9a62'].map((c) => vehicle('lori', c)),
  bas: ['#e94f7c', '#23a6a0'].map((c) => vehicle('bas', c)),
};
// kereta hiasan Merdeka
FLEET.sedan.push(
  vehicle('sedan', '#f4f4f0', (b) => {
    for (const s of [-1, 1]) {
      b.box(0.04, 1.1, 0.04, s * 0.82, 1.45, 1.5, '#e8e8e8');
      flag(b, s > 0 ? 0.84 : -0.8 - 0.75, 2, 1.5, 0.75);
    }
    b.box(1.83, 0.12, 3.6, 0, 0.62, 0, '#cc0001');
    b.box(1.84, 0.1, 3.6, 0, 0.5, 0, '#010066');
    b.box(0.5, 0.02, 0.9, 0, 1.49, -0.35, '#ffcc00');
  }),
);
/** Halangan kerja jalan. soft = tidak menamatkan pusingan. Semuanya pegun di atas jalan. */
export const BLOCK: Record<JenisHalangan, Bentuk> = {
  kon: {
    len: 0.8,
    w: 2.2,
    soft: true,
    kind: 'kon',
    geo: (() => {
      const b = brush();
      for (const x of [-0.85, 0, 0.85]) {
        b.box(0.56, 0.07, 0.56, x, 0.05, 0, '#2a2a33');
        const g = new THREE.ConeGeometry(0.24, 0.95, 10);
        g.translate(x, 0.54, 0);
        b.put(g, '#ff6a13');
        const w = new THREE.CylinderGeometry(0.125, 0.185, 0.22, 10);
        w.translate(x, 0.56, 0);
        b.put(w, '#ffffff');
      }
      return b.done();
    })(),
  },
  lubang: {
    len: 1.4,
    w: 2,
    soft: true,
    flat: true,
    kind: 'lubang',
    geo: (() => {
      const b = brush();
      for (const [r, y, c] of [
        [1.12, 0.05, '#77747f'],
        [0.96, 0.065, '#2b2932'],
        [0.62, 0.08, '#0f0e14'],
      ] as const) {
        const g = new THREE.CircleGeometry(r, 11);
        const p = g.attributes.position;
        for (let i = 1; i < p.count; i++) {
          const k = 1 + Math.sin(i * 2.7) * 0.13;
          p.setXY(i, p.getX(i) * k, p.getY(i) * k);
        }
        g.rotateX(-Math.PI / 2);
        g.translate(0, y, 0);
        b.put(g, c);
      }
      return b.done();
    })(),
  },
  pagar: {
    len: 0.6,
    w: 2.8,
    kind: 'pagar',
    geo: (() => {
      const b = brush();
      for (const s of [-1, 1]) {
        b.box(0.12, 1.5, 0.12, s * 1.15, 0.75, 0, '#e8e8ea');
        b.box(0.16, 0.1, 1, s * 1.15, 0.06, 0, '#55535e');
      }
      for (const y of [0.55, 1.15])
        for (let i = 0; i < 6; i++) b.box(0.47, 0.34, 0.12, -1.175 + i * 0.47, y, 0.08, i % 2 ? '#ffffff' : '#e0222c');
      for (const s of [-1, 1]) b.box(0.24, 0.24, 0.16, s * 1.15, 1.6, 0.04, '#ffb21a');
      return b.done();
    })(),
  },
  tong: {
    len: 1,
    w: 1.6,
    kind: 'tong',
    geo: (() => {
      const b = brush();
      for (const [x, c] of [
        [-0.55, '#ff7a1a'],
        [0.55, '#ff9a3a'],
      ] as const) {
        const g = new THREE.CylinderGeometry(0.48, 0.48, 1.1, 12);
        g.translate(x, 0.56, 0);
        b.put(g, c);
        for (const q of [0.28, 0.84]) {
          const r = new THREE.CylinderGeometry(0.51, 0.51, 0.09, 12);
          r.translate(x, q, 0);
          b.put(r, '#2a2430');
        }
        b.box(0.4, 0.3, 0.06, x, 0.56, 0.47, '#ffffff');
      }
      return b.done();
    })(),
  },
};
const blinkMat = bend(new THREE.MeshBasicMaterial({ color: '#ffab1a', toneMapped: false }));
const blinkGeo = new THREE.BoxGeometry(0.34, 0.24, 0.12);
export const pool: Unit[] = Array.from({ length: 46 }, () => {
  const m = new THREE.Mesh(FLEET.sedan[0].geo, carMat),
    s = new THREE.Mesh(blobGeo, blobMat),
    k = new THREE.Mesh(blinkGeo, blinkMat);
  s.position.y = 0.03;
  for (const o of [m, s, k]) {
    o.visible = false;
    o.frustumCulled = false;
    scene.add(o);
  }
  return {
    m,
    s,
    k,
    on: false,
    f: FLEET.sedan[0],
    still: false,
    lane: 0,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    fly: 0,
    hit: false,
    id: 0,
    turn: null,
    toss: null,
  };
});
export const hide = (c: Unit) => {
  c.on = false;
  c.m.visible = c.s.visible = c.k.visible = false;
};
/** Letakkan satu bentuk di tempat kosong dalam kolam. null jika kolam penuh. */
export function letak(f: Bentuk, lane: number, x: number, z: number, lain: Partial<Unit> = {}): Unit | null {
  const c = pool.find((q) => !q.on);
  if (!c) return null;
  atur(c, {
    on: true,
    f,
    still: false,
    lane,
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    fly: 0,
    hit: false,
    id: ++G.uid,
    turn: null,
    toss: null,
    ...lain,
  });
  c.m.geometry = f.geo;
  c.m.rotation.set(0, 0, 0);
  c.m.visible = true;
  c.s.visible = !f.flat;
  return c;
}
/** Kerja jalan: satu lorong tepi ditutup, dengan halangan pegun lain. Diletakkan supaya tiba selepas baris trafik terakhir, dan satu lorong sentiasa selamat. */
export function spawnWorks() {
  const v = cruise(G.t + 5),
    hard = clamp(G.t / 110, 0, 1),
    jeda = v * lerp(1.5, 1.05, hard),
    n = 3 + Math.floor(Math.random() * 3),
    shut = G.path < 2 ? 3 : 0;
  let z = -v * (-G.row / (v - FLOW) + 0.5);
  const put = (kind: JenisHalangan, l: number, zz: number) => {
    const f = BLOCK[kind];
    letak(f, l, laneX(l), zz, { still: true })?.s.scale.set(f.w * 1.2, 1, 1.4);
  };
  for (let i = 0; i < n; i++) {
    G.prevPath = G.path;
    const boleh = [G.path - 1, G.path, G.path + 1].filter((l) => l >= 0 && l < 4 && l !== shut);
    G.path = pick(boleh);
    put('pagar', shut, z);
    put('kon', shut, z - jeda * 0.5);
    const lain = [0, 1, 2, 3].filter((l) => l !== shut && l !== G.path);
    const l = lain.includes(G.prevPath) ? G.prevPath : pick(lain);
    put(Math.random() < 0.35 + hard * 0.25 ? 'pagar' : pick(['kon', 'lubang'] as const), l, z);
    if (Math.random() < hard * 0.6) {
      const lagi = lain.find((q) => q !== l);
      if (lagi !== undefined) put(pick(['lubang', 'kon'] as const), lagi, z);
    }
    trail(laneX(G.prevPath), laneX(G.path), z, jeda * 0.8);
    z -= jeda;
  }
  trail(laneX(G.path), laneX(G.path), z - v, 30);
  G.wait = -z - 235;
  G.workAt = G.dist - z + 800 + Math.random() * 500;
}
/** Satu baris trafik. Sekurang-kurangnya satu lorong (path) sentiasa kosong dan boleh dicapai dari baris sebelumnya. */
export function spawnRow() {
  const rel = cruise(G.t + 5) - FLOW,
    hard = clamp(G.t / 110, 0, 1),
    secs = lerp(1.55, 0.92, hard) + Math.random() * 0.35,
    z = G.row;
  G.prevPath = G.path;
  const r = Math.random();
  G.path = clamp(G.path + (r < 0.4 ? -1 : r < 0.8 ? 1 : 0), 0, 3);
  const free = [0, 1, 2, 3].filter((l) => l !== G.path).sort(() => Math.random() - 0.5),
    n = Math.random() < lerp(0.25, 0.75, hard) ? (Math.random() < hard * 0.55 ? 3 : 2) : 1,
    used = free.slice(0, n);
  if (Math.random() < 0.7 && !used.includes(G.prevPath) && G.prevPath !== G.path) used[0] = G.prevPath; // paksa pemain bergerak
  let long = 0;
  for (const l of new Set(used)) {
    const q = Math.random(),
      kind = q < 0.6 ? 'sedan' : q < 0.8 ? 'van' : q < 0.92 ? 'lori' : 'bas',
      f = pick(FLEET[kind]);
    letak(f, l, laneX(l), z - f.len / 2 - Math.random() * 2)?.s.scale.set(f.w * 1.5, 1, f.len * 1.25);
    long = Math.max(long, f.len);
  }
  if (hard > 0.15 && Math.random() < 0.3 * hard) {
    // tukar lorong dengan lampu isyarat, tidak pernah ke lorong selamat
    const taken = new Set(used),
      sebelah = (q: Unit) => [q.lane - 1, q.lane + 1].find((l) => l >= 0 && l < 4 && l !== G.path && !taken.has(l)),
      c = pool.find((q) => q.on && q.id > G.uid - used.length && sebelah(q) !== undefined),
      to = c && sebelah(c);
    if (c && to !== undefined) c.turn = { to, at: -rel * 1.5, t: 0 };
  }
  const gap = rel * secs + long;
  G.rows.push({ z, end: z - long - 3, lane: G.path });
  if (Math.random() < 0.72) {
    trail(laneX(G.prevPath), laneX(G.path), z, Math.min(gap * 0.95, 30));
  } else if (--G.gift <= 0) {
    const g = pick(gifts);
    if (!g.on) {
      atur(g, { on: true, x: laneX(G.path), z: z + 6 });
      g.g.visible = true;
      G.gift = 5;
    }
  }
  G.gift -= 0.5;
  G.row = z - gap;
}
export function fling(c: Unit) {
  c.fly = 0.01;
  c.vx = (c.x - G.x >= 0 ? 1 : -1) * (7 + Math.random() * 8);
  c.vy = 9 + Math.random() * 5;
  c.vz = -G.v * 0.75;
  c.k.visible = c.s.visible = false;
  burst(c.x, 1, c.z + 1, 26, '#ffc060', 15);
}
