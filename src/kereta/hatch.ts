// Hatchback kecil rekaan asli: lampu jalur piksel, aksen turkuois dan tiang belakang bercahaya. Hadapan ialah +x semasa dibina.
import * as THREE from 'three';
import type { Geo, Kereta, SpecKereta, Titik } from '../teras/jenis.ts';
import { V, lerp } from '../teras/util.ts';
import { type Bahagian, ZON, type Zon, bekasKosong, glowMat, mixMat, tinted, wheelMat } from './bina.ts';

/** Titik keliling segi empat berbucu bulat (separuh lebar a, b), bermula di tengah sisi +a. */
function keliling(a: number, b: number, r: number, n = 6, c = 5) {
  const p: Titik[] = [],
    sisi = [
      [a, -b + r, a, b - r],
      [a - r, b, -a + r, b],
      [-a, b - r, -a, -b + r],
      [-a + r, -b, a - r, -b],
    ],
    pusat = [
      [a - r, b - r],
      [-a + r, b - r],
      [-a + r, -b + r],
      [a - r, -b + r],
    ];
  sisi.forEach(([x0, y0, x1, y1], i) => {
    for (let k = 0; k <= n; k++) p.push([lerp(x0, x1, k / n), lerp(y0, y1, k / n)]);
    for (let k = 1; k < c; k++) {
      const q = ((i + k / c) * Math.PI) / 2;
      p.push([pusat[i][0] + Math.cos(q) * r, pusat[i][1] + Math.sin(q) * r]);
    }
  });
  return p;
}
/** Kulit melalui beberapa gelang titik; pilih(i, j) memberi nama zon bagi setiap petak. */
function kulit<Z extends string>(gelang: THREE.Vector3[][], pilih: (i: number, j: number) => Z, luar: THREE.Vector3) {
  const m = gelang[0].length,
    pos = gelang.flat().flatMap((p) => [p.x, p.y, p.z]),
    g = new THREE.BufferGeometry(),
    zon: Partial<Record<Z, number[]>> = {};
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const semua: number[] = [];
  for (let i = 0; i < gelang.length - 1; i++)
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m,
        a = i * m + j,
        b = i * m + k,
        c = a + m,
        d = b + m,
        t = [a, c, b, b, c, d];
      (zon[pilih(i, j)] ??= []).push(...t);
      semua.push(...t);
    }
  g.setIndex(semua);
  g.computeVertexNormals();
  const n = g.attributes.normal,
    p = g.attributes.position;
  let arah = 0;
  for (let i = 0; i < p.count; i++)
    arah += (p.getX(i) - luar.x) * n.getX(i) + (p.getY(i) - luar.y) * n.getY(i) + (p.getZ(i) - luar.z) * n.getZ(i);
  if (arah < 0) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1;
  const hasil: Partial<Record<Z, Geo>> = {};
  for (const k of Object.keys(zon) as Z[]) {
    const l = zon[k] ?? [];
    if (arah < 0) for (let i = 0; i < l.length; i += 3) [l[i], l[i + 1]] = [l[i + 1], l[i]];
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', p.clone());
    q.setAttribute('normal', n.clone());
    q.setIndex(l);
    hasil[k] = q;
  }
  return hasil;
}

export function buildHatch(D: SpecKereta): Kereta {
  const car = new THREE.Group(),
    wheels: THREE.Group[] = [],
    paint = new THREE.MeshPhysicalMaterial({
      color: D.col,
      metalness: 0.35,
      roughness: 0.36,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
    }),
    glass = new THREE.MeshPhysicalMaterial({ color: '#0a1013', roughness: 0.12, envMapIntensity: 0.55 });
  const bin = bekasKosong(),
    asal = new THREE.Matrix4(),
    add = (k: Zon, g: Geo | undefined, c = '#ffffff') => {
      if (g) bin[k].push([g, { color: new THREE.Color(c) }, asal]);
    };
  const box = (k: Zon, w: number, h: number, d: number, x: number, y: number, z: number, c: string, r = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (r) g.rotateZ(r);
    g.translate(x, y, z);
    add(k, g, c);
  };
  const HITAM = '#16181b',
    AKSEN = D.stripe ?? '#19c3b4';

  // badan bawah: [x, separuh lebar, bawah, atas]
  const st = [
    [-1.84, 0.5, 0.42, 0.74],
    [-1.82, 0.66, 0.34, 0.86],
    [-1.74, 0.755, 0.27, 0.95],
    [-1.5, 0.81, 0.24, 1.0],
    [-0.8, 0.82, 0.24, 0.98],
    [0, 0.82, 0.24, 0.97],
    [0.7, 0.82, 0.24, 0.96],
    [1.1, 0.815, 0.24, 0.93],
    [1.5, 0.79, 0.25, 0.87],
    [1.72, 0.735, 0.28, 0.79],
    [1.83, 0.64, 0.34, 0.7],
    [1.86, 0.5, 0.42, 0.62],
  ];
  const badan = st.map(([x, w, lo, hi]) => keliling(w, (hi - lo) / 2, 0.13).map(([z, y]) => V(x, (hi + lo) / 2 + y, z)));
  for (const [i, x] of [
    [0, -1.845],
    [badan.length - 1, 1.865],
  ]) {
    const c = V(x, 0.55, 0),
      r = badan[i].map(() => c.clone());
    if (i) badan.push(r);
    else badan.unshift(r);
  }
  add('paint', kulit(badan, () => 'cat', V(0, 0.6, 0)).cat);

  // kabin: gelang mendatar yang mengecil ke bumbung; [y, belakang, hadapan, separuh lebar]
  const lv = [
    [0.9, -1.72, 1.02, 0.78],
    [1.0, -1.7, 0.9, 0.765],
    [1.14, -1.67, 0.72, 0.735],
    [1.28, -1.62, 0.54, 0.705],
    [1.4, -1.57, 0.38, 0.675],
    [1.47, -1.54, 0.28, 0.655],
    [1.53, -1.48, 0.16, 0.61],
    [1.56, -1.3, -0.05, 0.45],
    [1.57, -0.65, -0.63, 0.01],
  ];
  const kabin = lv.map(([y, a, b, w]) =>
    keliling((b - a) / 2, w, Math.min(0.16, w * 0.9, (b - a) * 0.45), 18).map(([x, z]) => V((a + b) / 2 + x, y, z)),
  );
  const z = kulit(
    kabin,
    (i: number, j: number) => {
      if (i >= 5) return 'bumbung';
      if (i < 1) return 'cat';
      const [, a, b, w] = lv[i],
        p = kabin[i][j],
        q = kabin[i][(j + 1) % kabin[i].length],
        u = ((p.x + q.x) / 2 - (a + b) / 2) / ((b - a) / 2),
        s = Math.abs(p.z + q.z) / 2 / w;
      if (s > 0.97) return (u > -0.72 && u < -0.1) || (u > -0.02 && u < 0.76) ? 'kaca' : 'tiang';
      return s < 0.84 ? 'kaca' : 'tiang';
    },
    V(-0.6, 1.1, 0),
  );
  add('paint', z.cat);
  add('glass', z.kaca);
  add('mix', z.tiang, HITAM);
  add('paint', z.bumbung);
  for (const q of [-0.3, 0, 0.3]) box('mix', 1.1, 0.02, 0.09, -0.68, 1.572, q, q ? HITAM : AKSEN);

  // muka: lampu bulat besar, jalur gelap di antaranya dan bampar tebal
  for (const s of [-1, 1]) {
    box('mix', 0.1, 0.2, 0.5, 1.8, 0.62, s * 0.4, HITAM);
    for (let k = 0; k < 3; k++)
      for (let q = 0; q < 2; q++)
        if (k + q < 3) box('glow', 0.03, 0.065, 0.11, 1.86, 0.665 - q * 0.085, s * (0.56 - k * 0.14), '#f2f8ff'); // lampu piksel bertangga
    box('mix', 0.1, 0.12, 0.2, 1.84, 0.38, s * 0.5, AKSEN);
    for (let k = 0; k < 4; k++)
      box('glow', 0.05, 0.085, 0.09, -1.75 + k * 0.022, 0.98 + k * 0.115, s * (0.69 - k * 0.022), '#ff1830'); // tiang belakang bercahaya
    box('mix', 2.0, 0.13, 0.05, 0, 0.3, s * 0.815, HITAM);
    box('mix', 0.17, 0.035, 0.03, -0.08, 0.86, s * 0.832, AKSEN);
    box('mix', 0.17, 0.035, 0.03, -0.98, 0.87, s * 0.832, AKSEN);
    for (const x of [0.62, -0.32, -1.08]) box('mix', 0.012, 0.5, 0.012, x, 0.66, s * 0.82, HITAM);
    const m = new THREE.SphereGeometry(1, 12, 8);
    m.scale(0.09, 0.085, 0.12);
    m.translate(0.72, 1.06, s * 0.92);
    add('mix', m, AKSEN);
    box('mix', 0.05, 0.04, 0.2, 0.73, 1.0, s * 0.82, HITAM);
    for (const x of [1.16, -1.16]) {
      const g = new THREE.TorusGeometry(0.39, 0.04, 6, 20, Math.PI);
      g.translate(x, 0.33, s * 0.815);
      add('mix', g, HITAM);
      const d = new THREE.CylinderGeometry(0.385, 0.385, 0.03, 24);
      d.rotateX(Math.PI / 2);
      d.translate(x, 0.33, s * 0.81);
      add('mix', d, '#08090a');
    }
    box('mix', 1.5, 0.035, 0.035, -0.65, 1.62, s * 0.5, '#c9ced4');
    for (const x of [-1.25, -0.05]) box('mix', 0.05, 0.1, 0.035, x, 1.57, s * 0.5, '#c9ced4'); // rel bumbung
  }
  box('mix', 0.06, 0.05, 0.3, 1.84, 0.62, 0, HITAM);
  box('mix', 0.04, 0.12, 1.2, -1.83, 0.78, 0, HITAM);
  box('mix', 0.16, 0.13, 1.3, 1.82, 0.38, 0, HITAM);
  box('mix', 0.16, 0.17, 1.4, -1.82, 0.4, 0, HITAM);
  box('mix', 0.03, 0.11, 0.42, -1.86, 0.62, 0, '#f4f4f0');
  box('mix', 0.3, 0.045, 1.1, -1.62, 1.5, 0, AKSEN, 0.08);
  box('glow', 0.02, 0.03, 0.4, -1.775, 1.485, 0, '#ff1830');
  {
    const w = new THREE.BoxGeometry(0.04, 0.02, 0.6);
    w.rotateY(0.35);
    w.translate(0.99, 0.99, 0.2);
    add('mix', w, HITAM);
  }
  for (const q of D.pipes) {
    const g = new THREE.CylinderGeometry(0.055, 0.055, 0.2, 14, 1, true);
    g.rotateZ(Math.PI / 2);
    g.translate(-1.9, q[0], q[1]);
    add('mix', g, '#c9ced4');
  }

  // roda: tayar, rim warna aksen dan enam lubang empat segi
  const rodaBin = (() => {
    const l: Bahagian[] = [],
      R = 0.33,
      put = (g: Geo, c: string) => l.push([g, { color: new THREE.Color(c) }, asal]),
      cy = (r: number, d: number, zz: number, c: string, n = 26) => {
        const g = new THREE.CylinderGeometry(r, r, d, n);
        g.rotateX(Math.PI / 2);
        g.translate(0, 0, zz);
        put(g, c);
      };
    put(
      new THREE.LatheGeometry(
        [
          [0.2, -0.1],
          [R - 0.02, -0.1],
          [R, -0.075],
          [R, 0.075],
          [R - 0.02, 0.1],
          [0.23, 0.105],
          [0.22, 0.07],
        ].map(([a, b]) => new THREE.Vector2(a, b)),
        28,
      ).rotateX(Math.PI / 2),
      '#17181a',
    );
    cy(0.222, 0.02, 0.075, AKSEN);
    cy(0.07, 0.03, 0.095, '#c9ced4', 16);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2,
        g = new THREE.BoxGeometry(0.1, 0.085, 0.012);
      g.rotateZ(a);
      g.translate(Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0.087);
      put(g, HITAM);
    }
    return l;
  })();
  const geoRoda = tinted(rodaBin, new THREE.Group());
  for (const x of [1.16, -1.16])
    for (const s of [1, -1]) {
      const g = new THREE.Group(),
        spin = new THREE.Mesh(geoRoda, wheelMat);
      g.position.set(x, 0.33, s * 0.79);
      if (s < 0) g.rotation.y = Math.PI;
      g.add(spin);
      g.userData = { spin, side: s, front: x > 0 };
      wheels.push(g);
      car.add(g);
    }

  const akar = new THREE.Group(),
    mats = { paint, glass, mix: mixMat, glow: glowMat };
  for (const k of ZON) {
    const m = new THREE.Mesh(tinted(bin[k], akar), mats[k]);
    m.castShadow = m.receiveShadow = true;
    car.add(m);
  }
  car.rotation.y = Math.PI / 2;
  return { car, wheels, paint, shell: paint, pipes: D.pipes.map(([y, zz, q]) => [zz, y, 2.02, q]) };
}
