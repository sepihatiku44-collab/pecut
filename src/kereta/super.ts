// Kereta super: 11 kereta pertama dibina daripada lengkung yang sama dengan ukuran berbeza.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Geo, Kereta, SpecSuper } from '../teras/jenis.ts';
import { V, clamp, lerp, smoothstep } from '../teras/util.ts';
import { type Bahagian, ZON, bekasKosong, glowMat, mixMat, std, tinted, wheelMat } from './bina.ts';

/** Bina satu kereta daripada spesifikasi D. Hanya kereta yang dipilih dibina, kemudian disimpan. */
export function buildCar(D: SpecSuper): Kereta {
  const car = new THREE.Group(),
    wheels: THREE.Group[] = [];
  // bahan
  const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  const M = {
    paint: phys({ color: '#e2520c', metalness: 0.62, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03 }),
    glass: phys({ color: '#0a1013', metalness: 0, roughness: 0.03, clearcoat: 1, side: THREE.DoubleSide }),
    lens: phys({ color: '#0d1013', metalness: 0.2, roughness: 0.06, clearcoat: 1 }),
    carbon: phys({ metalness: 0.2, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 0.6 }),
    black: std({ color: '#08090a', roughness: 0.85, side: THREE.DoubleSide }),
    trim: std({ color: '#101214', roughness: 0.38, metalness: 0.3 }),
    tyre: std({ color: '#131415', roughness: 0.88 }),
    rim: std({ color: '#5b6066', metalness: 1, roughness: 0.24 }),
    steel: std({ color: '#b9bec3', metalness: 1, roughness: 0.3 }),
    mirror: std({ color: '#ffffff', metalness: 1, roughness: 0.03 }),
    caliper: std({ color: '#f2c21a', roughness: 0.35, metalness: 0.1 }),
    leather: std({ color: '#2b2624', roughness: 0.75 }),
    stitch: std({ color: '#b8431a', roughness: 0.7 }),
    drl: new THREE.MeshBasicMaterial({ color: '#e9f4ff' }),
    stripe: std({ color: D.stripe || '#f4f1ea' }),
    tail: new THREE.MeshBasicMaterial({ color: '#8d0a10', toneMapped: false }),
  };
  interface Pilihan {
    shadow?: boolean;
    parent?: THREE.Object3D;
  }
  const add = (geo: Geo, mat: THREE.Material | THREE.Material[], { shadow = true, parent = car }: Pilihan = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const both = (geo: Geo, mat: THREE.Material, o?: Pilihan) => {
    add(geo, mat, o);
    const g = geo.clone();
    g.scale(1, 1, -1);
    flip(g);
    return add(g, mat, o);
  };
  function flip(g: Geo) {
    // mirrored geometry needs its triangles turned round
    if (g.index) {
      const a = g.index.array;
      for (let i = 0; i < a.length; i += 3) {
        const t = a[i];
        a[i] = a[i + 2];
        a[i + 2] = t;
      }
    } else
      for (const k in g.attributes) {
        const { array: a, itemSize: n } = g.attributes[k] as THREE.BufferAttribute;
        for (let i = 0; i < a.length; i += n * 3)
          for (let j = 0; j < n; j++) {
            const t = a[i + j];
            a[i + j] = a[i + 2 * n + j];
            a[i + 2 * n + j] = t;
          }
      }
  }

  // ---------------------------------------------------------------- curves
  /** Smooth curve through [x, value] pairs sorted by x. */
  const curve =
    (...p: number[][]) =>
    (x: number) => {
      const n = p.length - 1;
      if (x <= p[0][0]) return p[0][1];
      if (x >= p[n][0]) return p[n][1];
      let i = 0;
      while (x > p[i + 1][0]) i++;
      const slope = (k: number) =>
        k <= 0 || k >= n
          ? (p[Math.min(n, k + 1)][1] - p[Math.max(0, k - 1)][1]) / (p[Math.min(n, k + 1)][0] - p[Math.max(0, k - 1)][0])
          : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0]);
      const h = p[i + 1][0] - p[i][0],
        t = (x - p[i][0]) / h,
        t2 = t * t,
        t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * p[i][1] +
        (t3 - 2 * t2 + t) * h * slope(i) +
        (3 * t2 - 2 * t3) * p[i + 1][1] +
        (t3 - t2) * h * slope(i + 1)
      );
    };
  /** Catmull-Rom through a list of [z, y] section points; v runs 0..points-1. */
  const across = (q: number[][], v: number) => {
    const i = Math.min(q.length - 2, Math.floor(v)),
      t = v - i,
      g = (k: number) => q[clamp(k, 0, q.length - 1)];
    const a = i === 0 ? [-q[1][0], q[1][1]] : g(i - 1),
      b = g(i),
      c = g(i + 1),
      d = g(i + 2);
    return [0, 1].map(
      (k) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
    );
  };

  // ---------------------------------------------------------------- body surface
  const NOSE = 2.12,
    TAIL = -2.12,
    CAP = 0.1; // the last 10 cm at each end roll closed into the bumpers
  const FA = { x: 1.34, y: 0.345, r: 0.345 },
    RA = { x: -1.31, y: 0.36, r: 0.36 }; // axles
  const crown0 = curve(
    [-2.12, 0.87],
    [-1.9, 0.915],
    [-1.4, 0.92],
    [-0.8, 0.9],
    [0, 0.86],
    [0.7, 0.83],
    [1.1, 0.765],
    [1.5, 0.69],
    [1.85, 0.6],
    [2.12, 0.485],
  );
  const fender0 = curve(
    [-2.12, 0.86],
    [-1.85, 0.93],
    [-1.35, 0.965],
    [-0.9, 0.93],
    [-0.4, 0.855],
    [0.2, 0.81],
    [0.8, 0.8],
    [1.3, 0.825],
    [1.65, 0.765],
    [1.92, 0.645],
    [2.12, 0.49],
  );
  const shoulder0 = curve(
    [-2.12, 0.75],
    [-1.35, 0.83],
    [-0.6, 0.72],
    [0.2, 0.675],
    [0.8, 0.67],
    [1.34, 0.7],
    [1.75, 0.6],
    [2.12, 0.42],
  );
  const half0 = curve(
    [-2.12, 0.9],
    [-1.8, 0.965],
    [-1.35, 0.995],
    [-0.9, 0.975],
    [-0.3, 0.925],
    [0.3, 0.905],
    [0.85, 0.93],
    [1.34, 0.96],
    [1.75, 0.93],
    [2.12, 0.86],
  );
  const tuck0 = curve([-2.12, 1], [-1.3, 1], [-0.75, 0.955], [0, 0.925], [0.7, 0.95], [1.3, 1], [2.12, 1]);
  const belly = curve([-2.12, 0.36], [-1.75, 0.22], [-1.3, 0.155], [0, 0.15], [1.6, 0.15], [2.12, 0.165]);
  // setiap model mengubah lengkung asas ini
  const bump = (x: number, m: number, w: number) => Math.exp(-(((x - m) / w) ** 2));
  const crown = (x: number) =>
    crown0(x) - D.nose * smoothstep(x, 0.95, 2.12) + D.tail * smoothstep(-x, 1.1, 2.12) - D.dip * bump(x, 1.3, 0.35);
  const fender = (x: number) =>
    fender0(x) -
    D.nose * smoothstep(x, 1.5, 2.12) +
    D.tail * smoothstep(-x, 1.5, 2.12) +
    D.ff * bump(x, 1.36, 0.4) +
    D.fr * bump(x, -1.35, 0.5);
  const shoulder = (x: number) =>
    shoulder0(x) - D.nose * 0.7 * smoothstep(x, 1.5, 2.12) + D.tail * 0.8 * smoothstep(-x, 1.5, 2.12);
  const half = (x: number) => half0(x) + D.hf * bump(x, 1.4, 0.5) + D.hr * bump(x, -1.45, 0.6);
  const tuck = (x: number) => tuck0(x) - D.tuck * bump(x, -0.15, 0.6);
  /** Point on the body. s = station along the car, v = 0 top centre … 3 shoulder … 6 sill … 7 floor centre; negative v is the left side. */
  function P(s: number, v: number) {
    const side = v < 0 ? -1 : 1;
    v = Math.abs(v);
    const x = clamp(s, TAIL, NOSE),
      w = half(x),
      T = crown(x),
      F = fender(x),
      S = shoulder(x),
      B = belly(x),
      k = tuck(x);
    const q = [
      [0, T],
      [w * 0.42, T * 0.86 + F * 0.14 - 0.006],
      [w * 0.8, F],
      [w * 0.965, S],
      [w * k * 0.975, lerp(S, B, 0.45)],
      [w * lerp(k, 1, 0.75), lerp(S, B, 0.82)],
      [w * 0.93, B],
      [0, B],
    ];
    let [z, y] = v >= 6 ? [w * 0.93 * (7 - v), B] : across(q, v),
      X = s;
    const over = s > NOSE ? (s - NOSE) / CAP : s < TAIL ? (TAIL - s) / CAP : 0;
    if (over) {
      const mid = s > 0 ? 0.33 : 0.62;
      y = mid + (y - mid) * Math.sqrt(Math.max(0, 1 - over * over));
    }
    const r = Math.min(1, Math.abs(z) / w);
    X -= smoothstep(s, 1.55, 2.2) * 0.42 * r ** 2.6;
    X += smoothstep(-s, 1.6, 2.2) * 0.2 * r ** 3; // plan-view sweep of the bumpers
    return V(X, y, z * side);
  }
  const E = 0.004;
  function N(s: number, v: number) {
    const a = P(s + E, v).sub(P(s - E, v)),
      b = P(s, v + E).sub(P(s, v - E)),
      n = a.cross(b).normalize(),
      p = P(s, v);
    return n.dot(V(p.x * 0.3, p.y - 0.45, p.z)) < 0 ? n.negate() : n;
  }
  const on = (s: number, v: number, up = 0) => P(s, v).addScaledVector(N(s, v), up);

  /** Mesh from a grid of points; pick(i, j) returns a material slot for each cell. */
  function grid(us: number[], vs: number[], f: (u: number, v: number) => THREE.Vector3, pick?: (u: number, v: number) => number) {
    const pos: number[] = [],
      uv: number[] = [],
      cells: number[][] = [[], [], []],
      n = vs.length;
    us.forEach((u, i) =>
      vs.forEach((v, j) => {
        const p = f(u, v);
        pos.push(p.x, p.y, p.z);
        uv.push(i / (us.length - 1), j / (n - 1));
      }),
    );
    for (let i = 0; i < us.length - 1; i++)
      for (let j = 0; j < n - 1; j++) {
        const a = i * n + j,
          b = a + n;
        cells[pick ? pick((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) : 0].push(a, b, a + 1, b, b + 1, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(cells.flat());
    let o = 0;
    if (pick)
      cells.forEach((c, i) => {
        if (c.length) g.addGroup(o, c.length, i);
        o += c.length;
      });
    g.computeVertexNormals();
    return g;
  }
  const steps = (a: number, b: number, n: number) => (
    (n = n > 20 ? Math.ceil(n * 0.36) : n > 8 ? Math.ceil(n * 0.5) : n),
    Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n))
  );
  const facing = (g: Geo, dir: (p: THREE.Vector3) => THREE.Vector3) => {
    // make sure the surface faces outwards
    const n = g.attributes.normal,
      p = g.attributes.position;
    let t = 0;
    for (let i = 0; i < n.count; i++)
      t += dir(new THREE.Vector3().fromBufferAttribute(p, i)).dot(new THREE.Vector3().fromBufferAttribute(n, i));
    if (t < 0) {
      flip(g);
      g.computeVertexNormals();
    }
    return g;
  };
  const out = (p: THREE.Vector3) => V(p.x * 0.3, p.y - 0.45, p.z);

  // wheel arches and the cabin opening are cut per pixel, which keeps their edges perfectly round
  const ARCH = [FA.r + 0.052, RA.r + 0.055];
  const cut = (mat: THREE.MeshPhysicalMaterial) => {
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCar;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar;').replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      if (abs(vCar.z) > .55 && (distance(vCar.xy, vec2(${FA.x}, ${FA.y})) < ${ARCH[0]} || distance(vCar.xy, vec2(${RA.x}, ${RA.y})) < ${ARCH[1]})) discard;`,
      );
    };
    mat.customProgramCacheKey = () => 'car-cut';
    return mat;
  };
  const shell = cut(M.paint.clone());
  const S = [
    ...[1, 0.97, 0.9, 0.78, 0.6, 0.35].map((k) => TAIL - CAP * k),
    ...steps(TAIL, NOSE, 130),
    ...[0.35, 0.6, 0.78, 0.9, 0.97, 1].map((k) => NOSE + CAP * k),
  ];
  const bodyGeo = facing(grid(S, [...steps(-7, -6, 3), ...steps(-6, 6, 96).slice(1), ...steps(6, 7, 3).slice(1)], P), out);
  const body = add(bodyGeo, shell);

  /** A panel lying on the body: corner stations and v at each end, blended between. */
  const panel = (
    s0: number,
    s1: number,
    v0: number,
    v1: number,
    mat: THREE.Material,
    {
      up = 0.004,
      skew = 0,
      skew1 = skew,
      n = 5,
      m = 8,
      mirror = true,
    }: { up?: number; skew?: number; skew1?: number; n?: number; m?: number; mirror?: boolean } = {},
  ) => {
    const g = facing(
      grid(steps(0, 1, n), steps(0, 1, m), (a: number, b: number) =>
        on(lerp(s0, s1, a) + lerp(skew, skew1, a) * b, lerp(v0, v1, b), up),
      ),
      out,
    );
    mirror ? both(g, mat, { shadow: false }) : add(g, mat, { shadow: false });
  };
  /** Shut line or bright strip that follows the body. */
  const seam = (pts: number[][], r = 0.0035, mat: THREE.Material = M.black, mirror = true) => {
    const p = pts.flatMap(([s, v], i) =>
      i
        ? steps(0, 1, 12)
            .slice(1)
            .map((t) => on(lerp(pts[i - 1][0], s, t), lerp(pts[i - 1][1], v, t), 0.0005))
        : [on(s, v, 0.0005)],
    );
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), p.length, r * 1.6, 3);
    mirror ? both(g, mat, { shadow: false }) : add(g, mat, { shadow: false });
  };
  seam([
    [0.7, 2.45],
    [0.74, 3.3],
    [0.66, 4.6],
    [0.55, 5.35],
    [-0.32, 5.35],
    [-0.5, 4.4],
    [-0.44, 3.2],
    [-0.36, 2.5],
  ]); // door
  seam([
    [1.02, 1.75],
    [1.4, 1.7],
    [1.8, 1.35],
    [1.88, 0.7],
    [1.89, 0],
  ]); // hood
  seam([
    [-1.0, 1.55],
    [-1.5, 1.62],
    [-1.93, 1.5],
    [-1.96, 0],
  ]); // engine cover
  seam([
    [-1.72, 3.1],
    [-1.78, 4.2],
    [-1.74, 5.6],
  ]);
  seam([
    [1.78, 3.0],
    [1.8, 4.2],
    [1.77, 5.6],
  ]); // bumper joints

  // front end
  const disc = (
    s: number,
    v: number,
    _rad: number,
    geo: THREE.SphereGeometry | THREE.TorusGeometry,
    mat: THREE.Material,
    up = 0.008,
  ) => {
    const p = on(s, v, up),
      g = geo.clone();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), N(s, v)));
    g.translate(p.x, p.y, p.z);
    both(g, mat);
  };
  const bulb = new THREE.SphereGeometry(0.03, 8, 5).scale(1, 1, 0.3),
    halo = (q: number) => new THREE.TorusGeometry(q, 0.009, 4, 18);
  ({
    tri() {
      panel(1.7, 2.07, 1.5, 2.62, M.lens, { skew: -0.03, skew1: -0.16, up: 0.005 });
      panel(2.02, 2.05, 1.53, 2.6, M.drl, { skew: -0.14, up: 0.009, n: 2 });
      for (const [s, v] of [
        [1.94, 1.82],
        [1.9, 2.05],
        [1.85, 2.27],
      ])
        disc(s, v, 0, bulb, M.steel);
    },
    blade() {
      panel(1.93, 2.09, 1.15, 2.72, M.lens, { skew: -0.12, skew1: -0.15, up: 0.005 });
      panel(2.035, 2.058, 1.17, 2.7, M.drl, { skew: -0.14, up: 0.01, n: 1 });
      for (const v of [1.7, 2.05, 2.4]) disc(1.99 - (v - 1.15) * 0.085, v, 0, bulb, M.steel);
    },
    stack() {
      panel(1.5, 2.04, 2.12, 2.72, M.lens, { skew: -0.06, up: 0.005 });
      for (const s of [1.58, 1.7, 1.82, 1.94]) panel(s, s + 0.04, 2.18, 2.64, M.drl, { skew: -0.06, up: 0.011, n: 1, m: 3 });
    },
    claw() {
      for (const k of [0, 1, 2]) {
        panel(1.68 + k * 0.125, 1.77 + k * 0.125, 1.45 + k * 0.1, 2.68, M.lens, { skew: -0.13, up: 0.005, n: 2 });
        panel(1.71 + k * 0.125, 1.735 + k * 0.125, 1.5 + k * 0.1, 2.64, M.drl, { skew: -0.13, up: 0.011, n: 1 });
      }
    },
    ring() {
      panel(1.66, 2.06, 1.62, 2.7, M.lens, { skew: -0.05, skew1: -0.12, up: 0.005 });
      for (const [s, v, q] of [
        [1.92, 1.92, 0.066],
        [1.8, 2.33, 0.07],
      ]) {
        disc(s, v, 0, halo(q), M.drl, 0.014);
        disc(s, v, 0, bulb, M.steel, 0.012);
      }
    },
    slit() {
      panel(2.045, 2.085, 0, 2.72, M.lens, { up: 0.005, n: 1, m: 14 });
      panel(2.058, 2.073, 0, 2.7, M.drl, { up: 0.01, n: 1, m: 14 });
      panel(1.72, 1.98, 2.2, 2.62, M.lens, { skew: -0.08, up: 0.006 });
      disc(1.86, 2.32, 0, bulb, M.steel, 0.012);
      disc(1.8, 2.48, 0, bulb, M.steel, 0.012);
    },
  })[D.lamp]();
  panel(NOSE + CAP * 0.3, NOSE + CAP * 0.985, 6.3, 7, M.black);
  panel(NOSE + CAP * 0.62, NOSE + CAP * 0.985, 0, 1.75, M.black); // centre intake
  panel(NOSE + CAP * 0.3, NOSE + CAP * 0.95, 5.5, 6.24, M.black); // brake ducts
  for (const k of [0.5, 0.7, 0.86])
    seam(
      [
        [NOSE + CAP * k, 6.34],
        [NOSE + CAP * k, 7],
      ],
      0.006,
      M.trim,
    );
  for (const k of [0.8, 0.92])
    seam(
      [
        [NOSE + CAP * k, 0],
        [NOSE + CAP * k, 1.7],
      ],
      0.006,
      M.trim,
    );
  seam(
    [
      [NOSE + CAP * 0.6, 5.6],
      [NOSE + CAP * 0.6, 6.2],
    ],
    0.008,
    M.carbon,
  );
  if (D.vent === 'pair') {
    panel(1.24, 1.5, 0.55, 1.3, M.black, { skew: -0.1 });
    for (const s of [1.27, 1.34, 1.41]) panel(s, s + 0.035, 0.58, 1.27, M.carbon, { skew: -0.1, up: 0.012, n: 2 });
  }
  if (D.vent === 'duct') {
    panel(1.38, 1.74, 0, 1.25, M.black, { skew: -0.16, m: 5 });
    panel(1.54, 1.57, 0, 1.2, M.carbon, { skew: -0.15, up: 0.014, n: 1, m: 5 });
  }
  if (D.vent === 'louvre')
    for (let k = 0; k < 5; k++) panel(1.2 + k * 0.06, 1.235 + k * 0.06, 2.05, 2.62, M.black, { up: 0.006, n: 1, m: 3 });
  if (D.stripe) {
    const w = D.band || [0, 0.3];
    panel(1.06, NOSE + CAP * 0.4, w[0], w[1], M.stripe, { up: 0.003, n: 14, m: 2 });
    panel(TAIL, -1.62, w[0], w[1], M.stripe, { up: 0.003, m: 2 });
  }
  const nosePlan = (z: number, extra: number) => NOSE + CAP + extra - 0.42 * Math.min(1, Math.abs(z) / 0.86) ** 2.6;
  const plate = (pts: number[][], h: number, mat: THREE.Material, y: number, bevel = 0.006) => {
    // horizontal plate from a [x, z] outline
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))),
      g = new THREE.ExtrudeGeometry(sh, {
        depth: h,
        bevelEnabled: bevel > 0,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 2,
      });
    g.rotateX(Math.PI / 2);
    g.translate(0, y, 0);
    return add(g, mat);
  };
  const zs = steps(-0.93, 0.93, 40);
  plate([...zs.map((z) => [nosePlan(z, 0.055), z]), [1.55, 0.86], [1.55, -0.86]], 0.014, M.carbon, 0.15); // splitter
  for (const z of [-0.5, 0.5]) {
    const g = new THREE.CylinderGeometry(0.006, 0.006, 0.13, 8);
    g.rotateZ(-0.35);
    g.translate(nosePlan(z, 0.015), 0.205, z);
    add(g, M.steel, { shadow: false });
  }
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(
        [
          [1.52, 0.15],
          [1.86, 0.15],
          [1.8, 0.27],
          [1.6, 0.21],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ),
      g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false });
    g.rotateY(-0.32 * s);
    g.translate(0.02, 0, s * 0.93 + (s > 0 ? -0.57 : 0.57));
    add(g, M.carbon);
  }

  // sides
  for (const s of [-1, 1])
    plate(
      [
        [0.92, s * 0.8],
        [0.9, s * 0.95],
        [0.3, s * 0.965],
        [-0.6, s * 1.0],
        [-0.84, s * 1.01],
        [-0.86, s * 0.8],
      ],
      0.03,
      M.carbon,
      0.17,
    );
  ({
    slash() {
      panel(-0.52, -0.86, 3.05, 4.7, M.black, { skew: -0.02, skew1: 0.08 });
      panel(-0.5, -0.54, 3.0, 4.75, M.carbon, { skew: -0.02, up: 0.016, n: 3 });
    },
    scoop() {
      panel(-0.3, -0.88, 2.75, 4.2, M.black, { skew: -0.28, skew1: 0.1 });
      panel(-0.28, -0.34, 2.7, 4.25, M.stripe, { skew: -0.28, up: 0.02, n: 2 });
    },
    gill() {
      for (let k = 0; k < 4; k++) panel(0.9 - k * 0.075, 0.86 - k * 0.075, 3.1, 4.7, M.black, { skew: -0.05, up: 0.006, n: 1 });
      panel(-0.6, -0.84, 3.3, 4.2, M.black, { skew: -0.06, skew1: 0.02 });
    },
    tunnel() {
      panel(0.82, -0.88, 4.25, 5.3, M.black, { skew: 0.02, skew1: -0.0, n: 12 });
      panel(0.8, -0.86, 4.72, 4.86, M.carbon, { up: 0.02, n: 12, m: 2 });
    },
  })[D.side]();
  if (D.two) panel(0.88, -0.88, 4.7, 5.95, M.carbon, { up: 0.005, n: 12 });
  panel(-0.2, -0.36, 2.92, 3.02, M.trim, { up: 0.007, n: 1, m: 1 }); // flush handle

  // rear end
  {
    const q = (k: number) => TAIL - CAP * k;
    panel(q(0.22), q(0.9), 0, 3.4, M.lens, { up: 0.004 });
    ({
      bar() {
        panel(q(0.4), q(0.56), 0, 3.2, M.tail, { up: 0.009, m: 14, n: 2 });
        panel(q(0.62), q(0.78), 1.75, 3.05, M.tail, { up: 0.009, m: 6, n: 2 });
      },
      rings() {
        for (const v of [1.75, 2.35]) {
          disc(q(0.6), v, 0, new THREE.TorusGeometry(0.058, 0.014, 5, 20), M.tail, 0.012);
          disc(q(0.6), v, 0, bulb, M.tail, 0.01);
        }
      },
      claw() {
        for (const k of [0, 1, 2, 3]) panel(q(0.3), q(0.84), 1.35 + k * 0.42, 1.5 + k * 0.42, M.tail, { up: 0.01, n: 4, m: 2 });
      },
      edge() {
        seam(
          [
            [q(0.36), 0.5],
            [q(0.36), 3.1],
            [q(0.6), 3.3],
            [q(0.84), 3.1],
            [q(0.84), 1.9],
          ],
          0.011,
          M.tail,
        );
      },
      dash() {
        for (let k = 0; k < 9; k++) panel(q(0.42), q(0.66), 0.08 + k * 0.35, 0.3 + k * 0.35, M.tail, { up: 0.01, n: 1, m: 2 });
      },
    })[D.rear]();
  }
  panel(TAIL - CAP * 0.1, TAIL - CAP * 0.985, 6.08, 7, M.black);
  panel(TAIL - CAP * 0.45, TAIL - CAP * 0.97, 4.6, 6.0, M.black);
  for (const k of [0.35, 0.55, 0.72, 0.86])
    seam(
      [
        [TAIL - CAP * k, 6.12],
        [TAIL - CAP * k, 7],
      ],
      0.005,
      M.trim,
    );
  {
    // diffuser with fins
    const g = grid(steps(0, 1, 10), steps(-0.72, 0.72, 2), (a: number, z: number) =>
      V(lerp(-1.72, -2.19, a), 0.15 + 0.2 * a * a, z),
    );
    add(g, Object.assign(M.carbon.clone(), { side: THREE.DoubleSide }));
    const sh = new THREE.Shape();
    sh.moveTo(-1.76, 0.14);
    sh.lineTo(-2.17, 0.15);
    sh.quadraticCurveTo(-2.22, 0.24, -2.2, 0.4);
    sh.lineTo(-2.02, 0.4);
    sh.quadraticCurveTo(-1.92, 0.24, -1.76, 0.17);
    for (const z of [-0.7, -0.46, -0.23, 0, 0.23, 0.46, 0.7]) {
      const f = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false });
      f.translate(0, 0, z - 0.006);
      add(f, M.carbon);
    }
    for (const [py, z, pr] of D.pipes) {
      const t = new THREE.LatheGeometry(
        [
          [0.052, -0.1],
          [0.052, 0.13],
          [0.062, 0.135],
          [0.066, 0.12],
          [0.066, -0.1],
        ].map(([r, y]) => new THREE.Vector2(r * pr, y)),
        14,
      );
      t.rotateZ(Math.PI / 2);
      t.translate(-2.2, py, z);
      add(t, Object.assign(M.steel.clone(), { side: THREE.DoubleSide }));
      const d = new THREE.CircleGeometry(0.053 * pr, 12);
      d.rotateY(-Math.PI / 2);
      d.translate(-2.23, py, z);
      add(d, M.black, { shadow: false });
    }
  }
  const foil = (y: number, x: number, w: number, k: number, mat = M.carbon) => {
    const s = new THREE.Shape();
    s.moveTo(0.17, 0);
    s.bezierCurveTo(0.17, 0.035, 0.02, 0.03, -0.17, 0.075);
    s.lineTo(-0.168, 0.062);
    s.bezierCurveTo(-0.02, 0.005, 0.1, -0.03, 0.17, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: w * 2, bevelEnabled: false, curveSegments: 5 });
    g.scale(k, k, 1);
    g.translate(x, y, -w);
    add(g, mat);
  };
  const slab = (pts: number[][], d: number, z: number, mat: THREE.Material) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), {
      depth: d,
      bevelEnabled: false,
    });
    g.translate(0, 0, z - d / 2);
    add(g, mat);
  };
  const ends = (y: number, x: number, w: number, up = 0.11, dn = 0.06) => {
    for (const s of [-1, 1])
      slab(
        [
          [x + 0.2, y - 0.05],
          [x + 0.17, y + 0.05],
          [x - 0.2, y + up],
          [x - 0.2, y - dn],
        ],
        0.014,
        s * w,
        M.paint,
      );
  };
  const lip = (h: number, mat: THREE.Material) => {
    const m = mat.clone();
    m.side = THREE.DoubleSide;
    add(
      grid(steps(0, 1, 4), steps(-2.5, 2.5, 16), (a: number, v: number) =>
        on(lerp(-1.78, -2.13, a), v, 0.006 + h * a * a * (1 - 0.5 * (v / 2.5) ** 4)),
      ),
      mat === M.paint ? M.paint : m,
    );
  };
  ({
    gt() {
      foil(1.17, -2, 0.83, 1);
      ends(1.17, -2, 0.837);
      for (const z of [-0.42, 0.42])
        slab(
          [
            [-1.72, 0.88],
            [-1.9, 0.88],
            [-2.03, 1.2],
            [-1.93, 1.19],
          ],
          0.018,
          z,
          M.trim,
        );
    },
    swan() {
      foil(1.24, -2.02, 0.92, 1.15);
      ends(1.24, -2.02, 0.927, 0.14, 0.12);
      for (const z of [-0.36, 0.36])
        slab(
          [
            [-1.5, 0.88],
            [-1.7, 0.88],
            [-1.92, 1.3],
            [-2.08, 1.36],
            [-2.12, 1.31],
            [-2.02, 1.29],
            [-1.86, 1.34],
            [-1.76, 1.34],
          ],
          0.022,
          z,
          M.carbon,
        );
    },
    bi() {
      foil(1.1, -1.98, 0.86, 0.95);
      foil(1.29, -2.07, 0.86, 0.75, M.paint);
      for (const s of [-1, 1])
        slab(
          [
            [-1.76, 0.94],
            [-1.8, 1.16],
            [-2.05, 1.37],
            [-2.24, 1.38],
            [-2.2, 0.94],
          ],
          0.016,
          s * 0.867,
          M.carbon,
        );
    },
    low() {
      foil(1.035, -2.02, 0.78, 0.9);
      for (const z of [-0.6, 0.6])
        slab(
          [
            [-1.86, 0.86],
            [-2.02, 0.86],
            [-2.08, 1.06],
            [-1.96, 1.04],
          ],
          0.03,
          z,
          M.carbon,
        );
    },
    lip() {
      lip(0.085, M.carbon);
    },
    tail() {
      lip(0.05, M.paint);
      for (const s of [-1, 1])
        slab(
          [
            [-1.6, 0.92],
            [-2.0, 1.12],
            [-2.2, 1.14],
            [-2.16, 0.88],
            [-1.9, 0.86],
          ],
          0.03,
          s * 0.8,
          M.paint,
        );
    },
  })[D.wing]();
  if (D.fin)
    slab(
      [
        [-0.55, 1.12],
        [-1.2, 1.2],
        [-1.98, 1.17],
        [-2.06, 0.9],
        [-1.4, 0.9],
      ].map(([a, b]) => [a + D.cab, b]),
      0.018,
      0,
      D.fin === 2 ? M.carbon : M.paint,
    );
  // ---------------------------------------------------------------- cabin
  const roof = curve(
    [-1.75, 0.86],
    [-1.35, 0.985],
    [-0.95, 1.085],
    [-0.5, 1.155],
    [-0.12, 1.175],
    [0.2, 1.145],
    [0.55, 1.03],
    [0.85, 0.895],
    [1.12, 0.745],
  );
  const base = curve([-1.75, 0.42], [-1.2, 0.6], [-0.6, 0.735], [0, 0.765], [0.6, 0.745], [1.12, 0.66]);
  function C(x: number, v: number) {
    // same idea as P, for the glasshouse
    const lift = D.roof * bump(x, -0.15, 0.6);
    const side = v < 0 ? -1 : 1,
      b = base(x) * D.cabW,
      R = roof(x) + lift,
      low = Math.min(fender(x + D.cab), fender0(x + D.cab) + 0.03) - 0.07,
      h = Math.max(0.02, R - low),
      t = b * 0.72;
    const [z, y] = across(
      [
        [0, R],
        [t * 0.56, R - (0.012 * h) / 0.4],
        [t, R - 0.17 * h],
        [lerp(t, b, 0.62) + 0.012, R - 0.6 * h],
        [b, low],
      ],
      Math.abs(v),
    );
    return V(x + D.cab, y, z * side);
  }
  const cx = [...steps(-1.75, -0.72, 26), ...steps(-0.72, 0.13, 22).slice(1), ...steps(0.13, 1.12, 26).slice(1)];
  const cvHalf = [...steps(0, 1.8, 12), ...steps(1.8, 2.12, 4).slice(1), ...steps(2.12, 3.72, 10).slice(1), 4];
  const cv = [
    ...cvHalf
      .slice(1)
      .map((v) => -v)
      .reverse(),
    ...cvHalf,
  ];
  const zone = (x: number, v: number) => {
    v = Math.abs(v);
    if (v < 1.8) return D.dark || x > 0.13 || x < -0.72 ? 1 : 0;
    return v > 2.12 && v < 3.72 && x > -0.6 && x < 0.98 ? 1 : 0;
  };
  add(
    facing(grid(cx, cv, C, zone), (p) => V(p.x * 0.2, p.y - 0.8, p.z)),
    [M.paint, M.glass],
  );
  const trimLine = (pts: THREE.Vector3[], r = 0.005) =>
    both(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r * 1.6, 3), M.black, { shadow: false });
  trimLine(
    steps(-0.6, 0.95, 30).map((x) => C(x, 2.12)),
    0.006,
  );
  trimLine(steps(0.13, 1.02, 20).map((x) => C(x, 1.8)));
  trimLine(steps(-1.6, -0.72, 20).map((x) => C(x, 1.8)));
  for (const x of [0.13, -0.72]) trimLine(steps(0, 1.8, 12).map((v) => C(x, v)));
  trimLine(
    steps(2.12, 3.72, 8).map((v) => C(-0.6, v)),
    0.007,
  );
  for (const x of [-1.0, -1.14, -1.28]) {
    const g = grid(steps(0, 1, 2), steps(-1.7, 1.7, 20), (a, v) => {
      const p = C(x - a * 0.07, v);
      p.y += 0.004 + a * 0.02;
      return p;
    });
    add(g, Object.assign(M.trim.clone(), { side: THREE.DoubleSide }), { shadow: false });
  } // engine louvres
  for (const s of [-1, 1]) {
    // side mirrors
    const g = new THREE.SphereGeometry(1, 12, 8),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) < -0.25) p.setX(i, -0.25);
    g.computeVertexNormals();
    g.scale(0.125, 0.074, 0.125);
    g.rotateY(s * 0.12);
    g.translate(0.62 + D.cab, 0.945, s * 0.955);
    add(g, M.paint);
    const m = new THREE.CircleGeometry(1, 28);
    m.rotateY(-Math.PI / 2);
    m.scale(1, 0.06, 0.104);
    m.rotateY(s * 0.12);
    m.translate(0.586 + D.cab, 0.945, s * 0.955 + s * 0.004);
    add(m, M.mirror, { shadow: false });
    const a = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        V(0.7 + D.cab, 0.78, s * 0.76),
        V(0.68 + D.cab, 0.85, s * 0.83),
        V(0.63 + D.cab, 0.92, s * 0.9),
      ]),
      14,
      0.02,
      8,
    );
    a.scale(1, 1, 1);
    add(a, M.trim);
  }

  // ---------------------------------------------------------------- wheels
  function wheel({ r, x }: { x: number; y: number; r: number }, width: number, faceZ: number) {
    const R = r,
      w = width / 2,
      rr = R - 0.085,
      L = (pts: number[][], seg = 26) => {
        const g = new THREE.LatheGeometry(
          pts.map(([a, b]) => new THREE.Vector2(a, b)),
          seg,
        );
        g.rotateX(Math.PI / 2);
        return g;
      };
    const groove = [-0.35, 0.35].flatMap((k) => [
      [R, k * w - 0.008],
      [R - 0.009, k * w - 0.006],
      [R - 0.009, k * w + 0.006],
      [R, k * w + 0.008],
    ]);
    const tyre = L(
      [
        [rr - 0.004, -w + 0.02],
        [rr + 0.012, -w + 0.004],
        [rr + 0.045, -w - 0.004],
        [R - 0.022, -w + 0.004],
        [R - 0.005, -w + 0.02],
        [R, -w + 0.036],
        ...groove,
        [R, w - 0.036],
        [R - 0.005, w - 0.02],
        [R - 0.022, w - 0.004],
        [rr + 0.05, w + 0.004],
        [rr + 0.048, w + 0.007],
        [rr + 0.03, w + 0.007],
        [rr + 0.028, w + 0.003],
        [rr + 0.012, w - 0.004],
        [rr - 0.004, w - 0.02],
      ],
      28,
    );
    const barrel = L([
      [rr - 0.012, -w + 0.02],
      [rr - 0.03, -w + 0.05],
      [rr - 0.032, w - 0.05],
      [rr - 0.018, w - 0.02],
      [rr - 0.012, w - 0.004],
      [rr + 0.004, w - 0.002],
      [rr + 0.004, w - 0.014],
    ]);
    const spokes = []; // ten split spokes
    const [count, twist, thick, twin] = D.rim;
    for (let i = 0; i < count; i++)
      for (const f of twin ? [-1, 1] : [1]) {
        const a0 = (i / count) * Math.PI * 2,
          a1 = a0 + f * twist,
          n = 4,
          g = grid(steps(0, 1, n), steps(0, 1, 7), (t: number, e: number) => {
            const rad = lerp(0.05, rr - 0.014, t),
              ang = lerp(a0, a1, smoothstep(t, 0.15, 1)),
              hw = lerp(0.016, 0.0085, t) * thick,
              z = w - 0.012 - 0.04 * (1 - t) ** 1.6 - 0.018 * t * t;
            const c = [
                [-1, -0.03],
                [-1, -0.006],
                [-0.6, 0],
                [-0.2, 0.001],
                [0.2, 0.001],
                [0.6, 0],
                [1, -0.006],
                [1, -0.03],
              ][Math.round(e * 7)],
              q = c[0] * hw;
            return V(Math.cos(ang) * rad - Math.sin(ang) * q, Math.sin(ang) * rad + Math.cos(ang) * q, z + c[1]);
          });
        facing(g, () => V(0, 0, 1));
        g.deleteAttribute('uv');
        spokes.push(g);
      }
    const hub = L(
      [
        [0, w - 0.03],
        [0.03, w - 0.03],
        [0.034, w - 0.036],
        [0.036, w - 0.052],
        [0.066, w - 0.056],
        [0.07, w - 0.09],
      ],
      10,
    );
    const disc = L(
      [
        [0.09, w - 0.105],
        [R * 0.6, w - 0.105],
        [R * 0.6, w - 0.133],
        [0.09, w - 0.133],
      ],
      20,
    );
    const bell = L(
      [
        [0, w - 0.09],
        [0.092, w - 0.092],
        [0.096, w - 0.12],
      ],
      10,
    );

    const back = new THREE.CircleGeometry(rr - 0.02, 16);
    back.translate(0, 0, w - 0.17);
    const parts: [Geo, THREE.Material][] = [
      [tyre, M.tyre],
      [barrel, Object.assign(M.rim.clone(), { side: THREE.DoubleSide })],
      [mergeGeometries(spokes), M.rim],
      [hub, M.trim],
      [disc, M.steel],
      [bell, M.trim],
      [back, M.black],
    ];
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      g.position.set(x, r, s * (faceZ - w));
      if (s < 0) g.rotation.y = Math.PI;
      car.add(g);
      wheels.push(g);
      parts.forEach(([geo, m]) => {
        add(geo, m, { parent: g, shadow: geo === tyre });
      });
    }
  }
  wheel(FA, 0.255, 0.935);
  wheel(RA, 0.315, 0.975);
  if (D.stripe && !D.dark) {
    const w = D.band || [0, 0.3];
    for (const s of [-1, 1])
      add(
        facing(
          grid(steps(-0.7, 0.11, 6), [w[0] * s * 1.25, w[1] * s * 1.25], (x, v) => {
            const p = C(x, v);
            p.y += 0.004;
            return p;
          }),
          () => V(0, 1, 0),
        ),
        M.stripe,
      );
  }
  if (D.scoop) {
    const g = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(0.5, 0.13, 0.17);
    g.translate(-0.42 + D.cab, 1.13 + D.roof * 0.8, 0);
    add(g, M.paint);
    const h = new THREE.CircleGeometry(1, 14);
    h.rotateY(Math.PI / 2);
    h.scale(1, 0.075, 0.115);
    h.rotateZ(0.5);
    h.translate(-0.02 + D.cab, 1.225 + D.roof, 0);
    add(h, M.black);
  }
  {
    // lapisan dalam gerbang roda
    for (const [a, r] of [
      [FA, ARCH[0]],
      [RA, ARCH[1]],
    ] as const) {
      const g = new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.26, 16, 1, true);
      g.rotateX(Math.PI / 2);
      g.translate(a.x, a.y, 0.68);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.16) p.setY(i, 0.16);
      both(g, M.black);
      const d = new THREE.CircleGeometry(r + 0.004, 14);
      d.translate(a.x, a.y, 0.56);
      both(d, M.black);
    }
  }

  M.carbon.color.set('#25282c');
  M.tail.color.set('#ff1830');
  M.rim.color.set(D.rimCol || '#9aa1a8');
  M.glass.side = THREE.FrontSide;
  const bins = bekasKosong(),
    isWheel = new Set<THREE.Object3D>(wheels),
    /** Bahan setiap mesh di sini sentiasa mempunyai warna. */
    warna = (o: THREE.Mesh) => o.material as THREE.MeshStandardMaterial;
  car.updateMatrixWorld(true);
  car.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o === body || (o.parent && isWheel.has(o.parent))) return;
    const geo = o.geometry as Geo;
    if (Array.isArray(o.material)) {
      const urutan = geo.index;
      if (!urutan) return;
      for (const q of geo.groups) {
        const g = geo.clone();
        g.setIndex([...urutan.array.slice(q.start, q.start + q.count)]);
        bins[q.materialIndex ? 'glass' : 'paint'].push([g, M.paint, o.matrixWorld]);
      }
      return;
    }
    const m = o.material as THREE.Material;
    bins[m === M.paint ? 'paint' : m === M.glass || m === M.lens ? 'glass' : m === M.drl || m === M.tail ? 'glow' : 'mix'].push([
      geo,
      warna(o),
      o.matrixWorld,
    ]);
  });
  const rims = wheels.map((w) =>
      tinted(
        (w.children as THREE.Mesh[]).map((o): Bahagian => [o.geometry, warna(o), o.matrixWorld]),
        w,
      ),
    ),
    mats = { paint: M.paint, glass: M.glass, mix: mixMat, glow: glowMat };
  const made = ZON.map((k) => new THREE.Mesh(tinted(bins[k], car), mats[k]));
  car.clear();
  for (const m of [body, ...made]) {
    m.scale.set(D.sx, D.sy, D.sz);
    car.add(m);
  }
  wheels.forEach((w, i) => {
    w.clear();
    const spin = new THREE.Mesh(rims[i], wheelMat);
    w.add(spin);
    w.position.x *= D.sx;
    w.position.z *= D.sz;
    w.userData = { spin, side: w.rotation.y ? -1 : 1, front: w.position.x > 0 };
    car.add(w);
  });
  car.rotation.y = Math.PI / 2; // hadapan kereta kini -z
  return { car, wheels, paint: M.paint, shell, pipes: D.pipes.map(([y, z, q]) => [z * D.sz, y * D.sy, 2.33 * D.sx, q]) };
}
