// Kawasan, langit, jalan, pemandangan, hujan dan plaza tol.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carMat } from './bahan.ts';
import { type Berus, brush, canvasTex, flag, palm, rnd } from './bentuk.ts';
import { bend, scene } from './pemapar.ts';
import { Ramai } from './ramai.ts';
import type { Geo } from '../teras/jenis.ts';
import { G } from '../teras/keadaan.ts';
import { laneX } from '../teras/util.ts';

type Pemandangan = 'city' | 'coast' | 'hills' | 'village';
/** Geometri satu kepingan: [pemandangan, lampu, menara]. */
type Kepingan = [Geo, Geo, Geo | null];
interface Kawasan {
  name: string;
  set: Pemandangan;
  top: string;
  hor: string;
  left: string;
  right: string;
  sun: string;
  sunI: number;
  hemi: string;
  hemiI: number;
  env: number;
  lamp: number;
  /** 0 = cerah, 1 = hujan lebat. */
  rain: number;
}
export const THEMES: Kawasan[] = [
  {
    name: 'Sunset City',
    set: 'city',
    top: '#4a2c86',
    hor: '#ff9a6b',
    left: '#6b4a63',
    right: '#6b4a63',
    sun: '#ffb27a',
    sunI: 2.6,
    hemi: '#c9a0ff',
    hemiI: 1.5,
    env: 0.9,
    lamp: 0.6,
    rain: 0,
  },
  {
    name: 'Paddy Village',
    set: 'village',
    top: '#2f88d4',
    hor: '#f6d58c',
    left: '#8fbf3f',
    right: '#8fbf3f',
    sun: '#ffe9b0',
    sunI: 3,
    hemi: '#e9f5ff',
    hemiI: 1.7,
    env: 1.05,
    lamp: 0,
    rain: 0,
  },
  {
    name: 'East Coast',
    set: 'coast',
    top: '#1f86d8',
    hor: '#c4eef2',
    left: '#17a0bb',
    right: '#efd59d',
    sun: '#fff2d4',
    sunI: 3.2,
    hemi: '#d6f3ff',
    hemiI: 1.9,
    env: 1.1,
    lamp: 0,
    rain: 0,
  },
  {
    name: 'Heavy Rain',
    set: 'village',
    top: '#3d4a5c',
    hor: '#8b9aa8',
    left: '#5c7d3c',
    right: '#5c7d3c',
    sun: '#8796a6',
    sunI: 0.9,
    hemi: '#b4c4d6',
    hemiI: 1.5,
    env: 0.6,
    lamp: 0.3,
    rain: 1,
  },
  {
    name: 'Neon City',
    set: 'city',
    top: '#070922',
    hor: '#4a2275',
    left: '#17142f',
    right: '#17142f',
    sun: '#8a8cff',
    sunI: 0.7,
    hemi: '#6a5cff',
    hemiI: 1.1,
    env: 0.45,
    lamp: 1,
    rain: 0,
  },
  {
    name: 'Green Highlands',
    set: 'hills',
    top: '#3c96d6',
    hor: '#e6f3cf',
    left: '#6fae49',
    right: '#7dba50',
    sun: '#fff3cf',
    sunI: 3,
    hemi: '#e2f5ff',
    hemiI: 1.7,
    env: 1.05,
    lamp: 0,
    rain: 0,
  },
];
export const WARNA = ['top', 'hor', 'left', 'right', 'sun', 'hemi'] as const;
export const ANGKA = ['sunI', 'hemiI', 'env', 'lamp', 'rain'] as const;
/** Suasana semasa: beransur-ansur menghampiri kawasan yang sedang dilalui. */
export const now = {
  ...(Object.fromEntries(WARNA.map((k) => [k, new THREE.Color(THEMES[0][k])])) as Record<(typeof WARNA)[number], THREE.Color>),
  ...(Object.fromEntries(ANGKA.map((k) => [k, THEMES[0][k]])) as Record<(typeof ANGKA)[number], number>),
};
export const sky = new THREE.Mesh(
  new THREE.SphereGeometry(600, 24, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { a: { value: now.top }, b: { value: now.hor }, s: { value: now.sun }, k: { value: 1 } },
    vertexShader:
      'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b,s;uniform float k;varying vec3 p;void main(){vec3 d=normalize(p);float y=max(0.,d.y);vec3 c=mix(b,a,smoothstep(.0,.5,y));float q=dot(d,normalize(vec3(-.12,.17,-1.)));c+=s*(smoothstep(.9984,.9988,q)*.9+pow(max(q,0.),60.)*.35)*k;c+=(1.-k)*step(.9985,fract(sin(dot(floor(d.xy*170.),vec2(12.9,78.2)))*43758.5))*smoothstep(.1,.4,y);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }),
);
sky.renderOrder = -10;
scene.add(sky);
export const sun = new THREE.DirectionalLight('#fff', 2.5);
sun.position.set(-3, 6, 4);
export const hemi = new THREE.HemisphereLight('#fff', '#5a4a5a', 1.5);
scene.add(sun, hemi);
export const roadTex = canvasTex(
  512,
  512,
  (x, w, h) => {
    // 16 m lebar, 24 m panjang
    x.fillStyle = '#4b4a55';
    x.fillRect(0, 0, w, h);
    const n = x.getImageData(0, 0, w, h);
    for (let i = 0; i < n.data.length; i += 4) {
      const v = (Math.random() - 0.5) * 8;
      n.data[i] += v;
      n.data[i + 1] += v;
      n.data[i + 2] += v;
    }
    x.putImageData(n, 0, 0);
    const X = (m: number) => ((m + 8) / 16) * w;
    x.fillStyle = 'rgba(40,38,50,.28)';
    for (let l = 0; l < 4; l++) for (const o of [-0.75, 0.75]) x.fillRect(X(laneX(l) + o) - 9, 0, 18, h);
    x.fillStyle = '#ffffff';
    for (const m of [-3.2, 0, 3.2]) for (let k = 0; k < 2; k++) x.fillRect(X(m) - 3, k * 256 + 20, 6, 110);
    x.fillStyle = '#ffc93d';
    for (const m of [-6.75, 6.75]) x.fillRect(X(m) - 4, 0, 8, h);
    x.fillStyle = '#57555f';
    x.fillRect(0, 0, X(-7.3), h);
    x.fillRect(X(7.3), 0, w, h);
  },
  true,
);
roadTex.repeat.set(1, 14);
const strip = (w: number, x: number, y: number, mat: THREE.MeshLambertMaterial, seg = 70) => {
  const g = new THREE.PlaneGeometry(w, 336, w > 100 ? 8 : 2, seg);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, -148);
  const m = new THREE.Mesh(g, bend(mat));
  m.frustumCulled = false;
  scene.add(m);
  return m;
};
const lamb = (o: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(o);
strip(16, 0, 0, lamb({ map: roadTex }));
const landL = strip(260, -138, -0.25, lamb({ color: now.left }));
const landR = strip(260, 138, -0.25, lamb({ color: now.right }));
landL.material.color = now.left;
landR.material.color = now.right;
export const SEG = 56;
const SEGS = 6;
const winTex = canvasTex(
  128,
  128,
  (x) => {
    x.fillStyle = '#16122a';
    x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        x.fillStyle = rnd() < 0.45 ? ['#ffd98a', '#ffe9bd', '#8fe4ff', '#ff9ecb'][Math.floor(rnd() * 4)] : '#241d40';
        x.fillRect(i * 16 + 3, j * 16 + 3, 10, 9);
      }
  },
  true,
);
const sceneMat = bend(lamb({ vertexColors: true }));
export const lampMat = bend(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
export const towerMat = bend(lamb({ vertexColors: true, emissiveMap: winTex, emissive: '#fff', emissiveIntensity: 0.5 }));
function common(b: Berus, l: Berus, arch: boolean) {
  for (const s of [-1, 1]) {
    b.box(0.35, 0.32, SEG, s * 7.85, 0.85, -SEG / 2, '#d5d8e0');
    b.box(0.5, 0.35, SEG, s * 7.85, 0.05, -SEG / 2, '#8b8798');
    for (let z = 3; z < SEG; z += 7) b.box(0.16, 0.8, 0.16, s * 7.95, 0.4, -z, '#8d90a0');
  }
  for (const z of [14, 42])
    for (const s of [-1, 1]) {
      b.box(0.2, 8, 0.2, s * 8.7, 4, -z, '#565a70');
      b.box(2.8, 0.16, 0.2, s * 7.4, 8, -z, '#565a70');
      l.box(1.1, 0.1, 0.36, s * 6.4, 7.9, -z, '#fff0c0');
    }
  if (arch) {
    for (const s of [-1, 1]) b.box(0.5, 8, 0.5, s * 9.2, 4, -28, '#6a6f86');
    b.box(18.9, 0.6, 0.5, 0, 8, -28, '#6a6f86');
    for (const x of [-3.6, 3.6]) {
      b.box(6, 2.4, 0.2, x, 8.4, -27.6, '#1766a8');
      for (const [w, h, dx, dy] of [
        [0.3, 1.1, 0, -0.15],
        [0.9, 0.28, 0, 0.45],
        [0.5, 0.28, 0, 0.7],
      ])
        l.box(w, h, 0.05, x - 2 + dx, 8.4 + dy, -27.45, '#ffffff');
      for (const k of [0.45, -0.2]) l.box(2.6 + k, 0.28, 0.05, x + 0.9, 8.4 + k, -27.45, '#e8f3ff');
    }
  }
}
const BUILD: Record<Pemandangan, (v: number) => Kepingan> = {
  city(v: number) {
    const b = brush(),
      l = brush(),
      t = [];
    common(b, l, v === 0);
    for (const s of [-1, 1]) {
      b.box(8, 0.3, SEG, s * 13, -0.1, -SEG / 2, '#8a7f98');
      for (let z = 6; z < SEG; z += 12 + rnd() * 5) {
        const w = 9 + rnd() * 9,
          d = 9 + rnd() * 6,
          h = 10 + rnd() * rnd() * 62,
          x = s * (18 + w / 2 + rnd() * 8),
          g = new THREE.BoxGeometry(w, h, d).toNonIndexed(),
          u = g.attributes.uv,
          n = g.attributes.normal,
          c = new THREE.Color(['#7d6aa8', '#a3688f', '#5f74a8', '#8f6f86', '#c08a7a'][Math.floor(rnd() * 5)]),
          a = new Float32Array(u.count * 3);
        const o = Math.floor(rnd() * 8) / 8;
        for (let i = 0; i < u.count; i++) {
          a.set([c.r, c.g, c.b], i * 3);
          const up = Math.abs(n.getY(i)) > 0.5;
          u.setXY(
            i,
            up ? 0.01 : o + (u.getX(i) * Math.round((Math.abs(n.getX(i)) > 0.5 ? d : w) / 2)) / 8,
            up ? 0.01 : (u.getY(i) * Math.round(h / 3)) / 8,
          );
        }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3));
        g.translate(x, h / 2, -z);
        t.push(g);
        b.box(w * 0.4, 2, d * 0.4, x, h + 1, -z, '#5c5470');
        if (rnd() < 0.6)
          l.box(
            0.3,
            3 + rnd() * 4,
            1.6,
            x - s * (w / 2 + 0.3),
            5 + rnd() * 5,
            -z + d / 2 - 1,
            ['#ff4f8a', '#3be4f2', '#ffd23a', '#8dff7a'][Math.floor(rnd() * 4)],
          );
      }
      for (let z = 5; z < SEG; z += 14) {
        b.box(0.3, 2.2, 0.3, s * 11, 1.1, -z, '#5b3f3a');
        const g = new THREE.IcosahedronGeometry(1.5, 0);
        g.translate(s * 11, 3.2, -z);
        b.put(g, '#3f8f6a');
      }
    }
    return [b.done(), l.done(), mergeGeometries(t)];
  },
  coast(v: number) {
    const b = brush(),
      l = brush();
    common(b, l, v === 0);
    b.box(5, 0.3, SEG, -10.6, -0.15, -SEG / 2, '#f0dcae');
    for (let k = 0; k < 9; k++) l.box(6 + rnd() * 10, 0.05, 0.35, -22 - rnd() * 60, -0.2, -rnd() * SEG, '#dff8fa');
    for (let z = 5; z < SEG; z += 9) {
      palm(b, 11 + rnd() * 3, -z, 6 + rnd() * 3);
      if (rnd() < 0.5) palm(b, -10.6, -z - 4, 6 + rnd() * 2);
    }
    for (let k = 0; k < 5; k++) {
      const x = 19 + rnd() * 18,
        z = -rnd() * SEG,
        g = new THREE.ConeGeometry(2.1, 0.9, 8);
      g.translate(x, 2.7, z);
      b.put(g, ['#ff5a5f', '#ffd23a', '#38b6e8'][k % 3]);
      b.box(0.1, 2.6, 0.1, x, 1.2, z, '#ffffff');
      b.box(1, 0.3, 2.2, x + 1.2, 0.1, z, '#ffffff');
    }
    const wd = 7,
      hx = 34 + rnd() * 14,
      hz = -rnd() * 40 - 8,
      r = new THREE.ConeGeometry(6.4, 3.2, 4);
    b.box(wd, 4, 7, hx, 2, hz, '#fff1d8');
    r.rotateY(Math.PI / 4);
    r.translate(hx, 5.6, hz);
    b.put(r, '#e0654a');
    return [b.done(), l.done(), null];
  },
  hills(v: number) {
    const b = brush(),
      l = brush();
    common(b, l, v === 0);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const g = new THREE.IcosahedronGeometry(1, 2),
          r = 22 + rnd() * 20;
        g.scale(r, r * (0.4 + rnd() * 0.35), r * 0.9);
        g.translate(s * (52 + rnd() * 30), -3, -8 - k * 18);
        b.put(g, ['#5b9a45', '#4c8a4a', '#79b554'][k]);
      }
      for (let k = 0; k < 13; k++) {
        const x = s * (11 + rnd() * rnd() * 26),
          z = -rnd() * SEG,
          h = 3 + rnd() * 4;
        b.box(0.4, 1.6, 0.4, x, 0.6, z, '#6d4a33');
        for (let j = 0; j < 3; j++) {
          const g = new THREE.ConeGeometry((1.9 - j * 0.45) * (h / 5), h * 0.5, 6);
          g.translate(x, 1.4 + j * h * 0.27 + h * 0.2, z);
          b.put(g, ['#2c7a45', '#35904d', '#4aa658'][j]);
        }
      }
    }
    return [b.done(), l.done(), null];
  },
  village(v: number) {
    const b = brush(),
      l = brush();
    common(b, l, v === 0);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++)
        for (let q = 0; q < 3; q++)
          b.box(
            17.4,
            0.1,
            13.2,
            s * (31 + q * 18),
            -0.2 + (k % 2) * 0.02,
            -7 - k * 14,
            ['#7fc241', '#a9cf45', '#d2c14a', '#5fae3f', '#86b9c4'][Math.floor(rnd() * 5)],
          ); // petak sawah
      for (let k = 0; k < 26; k++)
        b.box(2.6, 0.45, 0.14, s * (24 + rnd() * 34), 0.02, -rnd() * SEG, k % 2 ? '#6fb23a' : '#c3d65a');
      for (let z = 6; z < SEG; z += 13) palm(b, s * (11.5 + rnd() * 3), -z - rnd() * 4, 6 + rnd() * 4);
      const hx = s * (17 + rnd() * 2),
        hz = -14 - rnd() * 26,
        dinding = ['#b9783f', '#5b9bb0', '#d9a441'][v]; // rumah kampung bertiang
      for (const x of [-2.8, 0, 2.8]) for (const z of [-2.4, 2.4]) b.box(0.3, 1.7, 0.3, hx + x, 0.6, hz + z, '#6b4a33');
      b.box(6.6, 0.3, 5.8, hx, 1.5, hz, '#7a5638');
      b.box(6, 2.4, 5.2, hx, 2.8, hz, dinding);
      for (const x of [-1.7, 1.7]) b.box(1.1, 1.2, 0.08, hx + x, 2.9, hz + 2.64, '#3a2a24');
      b.box(1, 1.9, 0.08, hx, 2.6, hz + 2.65, '#f0e2c0');
      for (let k = 0; k < 3; k++) b.box(1.3, 0.22, 0.5, hx, 1.2 - k * 0.45, hz + 3.1 + k * 0.45, '#8a6240');
      const r = new THREE.CylinderGeometry(0.2, 5.1, 2.6, 4);
      r.rotateY(Math.PI / 4);
      r.scale(1, 1, 0.86);
      r.translate(hx, 5.2, hz);
      b.put(r, '#9c4a34');
      if (s > 0 && v !== 1) {
        const z = hz + 7;
        b.box(0.12, 5.6, 0.12, 10.4, 2.6, z, '#f4f4f4');
        flag(b, 10.5, 5.3, z, 2.6);
      }
    }
    return [b.done(), l.done(), null];
  },
};
const variasi = (k: Pemandangan) => [0, 1, 2].map((v) => BUILD[k](v));
const SETS: Record<Pemandangan, Kepingan[]> = {
  city: variasi('city'),
  coast: variasi('coast'),
  hills: variasi('hills'),
  village: variasi('village'),
};
/** Kepingan jalan yang dikitar semula: z = hujung dekat, i memilih variasi. */
export const segs = Array.from({ length: SEGS + 1 }, (_, i) => ({ i, z: 0, set: 'city' as Pemandangan }));
const kelompok = new Map<Pemandangan, Ramai[][]>(),
  geserZ = new THREE.Matrix4();
export function lukisPemandangan() {
  for (const v of kelompok.values()) for (const r of v.flat()) r.mula();
  for (const s of segs) {
    let v = kelompok.get(s.set);
    if (!v) {
      const had = Math.ceil(segs.length / 3),
        bahan = [sceneMat, lampMat, towerMat];
      v = SETS[s.set].map((k) => k.flatMap((g, j) => (g ? [new Ramai(g, bahan[j], had)] : [])));
      kelompok.set(s.set, v);
    }
    geserZ.makeTranslation(0, 0, s.z);
    for (const r of v[s.i % 3]) r.tambah(geserZ);
  }
  for (const v of kelompok.values()) for (const r of v.flat()) r.siap();
}
const RAIN = 700;
export const rainU = { uT: { value: 0 }, uD: { value: 0 }, uA: { value: 0 } };
export const rainGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(RAIN * 6),
    e = new Float32Array(RAIN * 2);
  for (let i = 0; i < RAIN; i++) {
    const q = [(Math.random() - 0.5) * 34, Math.random() * 16, Math.random() * 60];
    p.set(q, i * 6);
    p.set(q, i * 6 + 3);
    e[i * 2 + 1] = 1;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  rainGeo.setAttribute('aE', new THREE.BufferAttribute(e, 1));
}
export const rain = new THREE.LineSegments(
  rainGeo,
  new THREE.ShaderMaterial({
    uniforms: rainU,
    transparent: true,
    depthWrite: false,
    vertexShader:
      'attribute float aE;uniform float uT,uD;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uT*26.,16.)+aE*.75;p.z=mod(p.z+uD,60.)-52.-aE*.5;vA=1.-aE*.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform float uA;varying float vA;void main(){gl_FragColor=vec4(.8,.88,.97,uA*vA*.5);}',
  }),
);
rain.frustumCulled = false;
rain.visible = false;
scene.add(rain);
export const toll = new THREE.Group();
{
  const b = brush();
  for (const x of [-6.9, -3.2, 0, 3.2, 6.9]) {
    b.box(0.5, 0.5, 9, x, 0.2, 0, '#e8b72c');
    b.box(0.5, 2.1, 2.4, x, 1.5, -0.6, '#2f6f9f');
    b.box(0.52, 0.8, 1.7, x, 1.9, -0.6, '#bfe6f2');
    b.box(0.34, 5.6, 0.34, x, 2.9, -2.4, '#d5d8e0');
    b.box(0.09, 2.8, 0.09, x + 0.2, 2.4, 1.4, x ? '#e0222c' : '#ffffff');
  }
  b.box(18, 0.5, 8, 0, 5.8, -1, '#f1ede4');
  b.box(18.3, 0.35, 8.3, 0, 6.15, -1, '#c2452f');
  for (const x of [-4.8, -1.6, 1.6, 4.8]) {
    b.box(1.1, 0.7, 0.12, x, 5.4, 3.1, '#1d2430');
    b.box(0.5, 0.34, 0.06, x, 5.4, 3.2, '#3ddc6a');
  }
  const m = new THREE.Mesh(b.done(), carMat),
    t = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 1.7),
      bend(
        new THREE.MeshBasicMaterial({
          map: canvasTex(512, 97, (x) => {
            x.fillStyle = '#0f6a3a';
            x.fillRect(0, 0, 512, 97);
            x.strokeStyle = '#fff';
            x.lineWidth = 5;
            x.strokeRect(6, 6, 500, 85);
            x.fillStyle = '#fff';
            x.font = '700 60px system-ui,sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('TOLL PLAZA', 256, 51);
          }),
        }),
      ),
    );
  t.position.set(0, 7.3, 3.2);
  toll.add(m, t);
  toll.traverse((o) => (o.frustumCulled = false));
  toll.visible = false;
  scene.add(toll);
}
export function setTheme(i: number, snap = false) {
  G.theme = i;
  if (snap) {
    segs.forEach((s, k) => {
      s.z = SEG - k * SEG;
      s.set = THEMES[i].set;
    });
    for (const k of WARNA) now[k].set(THEMES[i][k]);
    for (const k of ANGKA) now[k] = THEMES[i][k];
  }
}
