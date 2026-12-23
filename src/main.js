import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, clamp, lerp, smoothstep, $ } from './util.js';
import { buildCar, CARS, std } from './cars.js';
import { buildHatch } from './hatch.js';
import { buildHyper } from './hyper.js';
import { hariIni, semak, kira, teksMisi, HADIAH } from './misi.js';
import { adaPapan, hantarSkor, senaraiTeratas, bersihNama, idSaya } from './papan.js';

// ================================================================= pemapar
const mutuAwal = (() => { try { return JSON.parse(localStorage.getItem('pecut-v1'))?.set?.q; } catch { return ''; } })(); // antialias hanya boleh dipilih semasa mula
const renderer = new THREE.WebGLRenderer({ antialias: mutuAwal !== 'low', powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(ratio);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
document.body.prepend(renderer.domElement);
/** Tahap grafik. nisbah = had ketajaman piksel; auto bermula tinggi dan menurunkan ketajaman sendiri jika telefon tidak sempat. */
const MUTU = {
  auto: { nisbah: 2, zarah: 1, asap: true, hujan: 700, kilat: true, cahaya: true },
  low: { nisbah: 0.8, zarah: 0.35, asap: false, hujan: 220, kilat: false, cahaya: false },
  medium: { nisbah: 1.25, zarah: 0.7, asap: true, hujan: 450, kilat: true, cahaya: false },
  high: { nisbah: 2, zarah: 1, asap: true, hujan: 700, kilat: true, cahaya: true },
};
let mutu = MUTU.auto;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.3, 700);
scene.fog = new THREE.Fog('#ff9466', 60, 300);
/** Semua bahan dunia melengkung bersama, jadi jalan lurus kelihatan membelok dan beralun. */
const curveU = { value: new THREE.Vector2(0, -0.0004) };
const bend = (m) => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.uniforms.uCurve = curveU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uCurve;').replace('#include <project_vertex>', '#include <project_vertex>\n{ float d = max(0., -mvPosition.z - 14.); mvPosition.xy += uCurve * d * d; gl_Position = projectionMatrix * mvPosition; }'); }; const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => 'bend' + key; return m; };

const rig = new THREE.Group(), garageCars = []; scene.add(rig); let cur = null, viewing = 0;
const kilau = () => { if (cur) for (const m of [cur.paint, cur.shell]) m.clearcoat = mutu === MUTU.low ? 0 : 1; };
function seat(i) { const n = (garageCars[i] ??= (CARS[i].hatch ? buildHatch : CARS[i].hyper ? buildHyper : buildCar)(CARS[i])); if (n !== cur) { if (cur) rig.remove(cur.car); cur = n; rig.add(cur.car); } kilau(); setPipes(); paintCar(); }

// ================================================================= tekstur dan bantuan geometri
const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const radial = (stops) => canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, pick = (a) => a[Math.floor(Math.random() * a.length)];
const LANE = 3.2, laneX = (l) => (l - 1.5) * LANE;
function brush() { // kumpul bentuk berwarna, kemudian cantum
  const parts = [], put = (g, col) => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); return g; };
  return { put, box: (w, h, d, x, y, z, col, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return put(g, col); }, done: () => (parts.length ? mergeGeometries(parts) : null) };
}

/** Jalur Gemilang menghadap kamera; (x, y) ialah penjuru kiri atas. */
function flag(b, x, y, z, w) {
  const h = w / 2, j = h / 14, cw = w / 2, cy = y - j * 4;
  for (let i = 0; i < 14; i++) b.box(w, j, 0.03, x + w / 2, y - j * (i + 0.5), z, i % 2 ? '#ffffff' : '#cc0001');
  b.box(cw, j * 8, 0.05, x + cw / 2, cy, z, '#010066');
  const r = j * 2.9, bulan = new THREE.Shape(); bulan.absarc(0, 0, r, 0.62, Math.PI * 2 - 0.62, false); bulan.absarc(r * 0.24, 0, r * 0.83, Math.PI * 2 - 0.78, 0.78, true);
  const m = new THREE.ShapeGeometry(bulan, 10); m.translate(x + cw * 0.4, cy, z + 0.035); b.put(m, '#ffcc00');
  const bintang = new THREE.Shape(); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.36 : r * 0.78; bintang[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const t = new THREE.ShapeGeometry(bintang); t.translate(x + cw * 0.66, cy, z + 0.035); b.put(t, '#ffcc00');
}
function palm(b, x, z, h) {
  for (let i = 0; i < 4; i++) b.box(0.42 - i * 0.05, h / 4 + 0.1, 0.42 - i * 0.05, x + i * i * 0.09, h / 8 + (i * h) / 4, z, i % 2 ? '#9a7448' : '#86633c');
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, g = new THREE.ConeGeometry(0.55, 3.4, 4); g.scale(1, 1, 0.3); g.translate(0, 1.6, 0); g.rotateX(1.95); g.rotateY(a); g.translate(x + 0.8, h, z); b.put(g, i % 2 ? '#2f9a55' : '#46b862'); }
}

// ================================================================= langit, jalan, tanah
const THEMES = [
  { name: 'Sunset City', set: 'city', top: '#4a2c86', hor: '#ff9a6b', left: '#6b4a63', right: '#6b4a63', sun: '#ffb27a', sunI: 2.6, hemi: '#c9a0ff', hemiI: 1.5, env: 0.9, lamp: 0.6 },
  { name: 'Paddy Village', set: 'village', top: '#2f88d4', hor: '#f6d58c', left: '#8fbf3f', right: '#8fbf3f', sun: '#ffe9b0', sunI: 3, hemi: '#e9f5ff', hemiI: 1.7, env: 1.05, lamp: 0 },
  { name: 'East Coast', set: 'coast', top: '#1f86d8', hor: '#c4eef2', left: '#17a0bb', right: '#efd59d', sun: '#fff2d4', sunI: 3.2, hemi: '#d6f3ff', hemiI: 1.9, env: 1.1, lamp: 0 },
  { name: 'Heavy Rain', set: 'village', top: '#3d4a5c', hor: '#8b9aa8', left: '#5c7d3c', right: '#5c7d3c', sun: '#8796a6', sunI: 0.9, hemi: '#b4c4d6', hemiI: 1.5, env: 0.6, lamp: 0.3, rain: 1 },
  { name: 'Neon City', set: 'city', top: '#070922', hor: '#4a2275', left: '#17142f', right: '#17142f', sun: '#8a8cff', sunI: 0.7, hemi: '#6a5cff', hemiI: 1.1, env: 0.45, lamp: 1 },
  { name: 'Green Highlands', set: 'hills', top: '#3c96d6', hor: '#e6f3cf', left: '#6fae49', right: '#7dba50', sun: '#fff3cf', sunI: 3, hemi: '#e2f5ff', hemiI: 1.7, env: 1.05, lamp: 0 },
];
const now = {}; for (const k of ['top', 'hor', 'left', 'right', 'sun', 'hemi']) now[k] = new THREE.Color(THEMES[0][k]); for (const t of THEMES) t.rain ??= 0; for (const k of ['sunI', 'hemiI', 'env', 'lamp', 'rain']) now[k] = THEMES[0][k];
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: now.top }, b: { value: now.hor }, s: { value: now.sun }, k: { value: 1 } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 a,b,s;uniform float k;varying vec3 p;void main(){vec3 d=normalize(p);float y=max(0.,d.y);vec3 c=mix(b,a,smoothstep(.0,.5,y));float q=dot(d,normalize(vec3(-.12,.17,-1.)));c+=s*(smoothstep(.9984,.9988,q)*.9+pow(max(q,0.),60.)*.35)*k;c+=(1.-k)*step(.9985,fract(sin(dot(floor(d.xy*170.),vec2(12.9,78.2)))*43758.5))*smoothstep(.1,.4,y);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); sky.renderOrder = -10; scene.add(sky);
const sun = new THREE.DirectionalLight('#fff', 2.5); sun.position.set(-3, 6, 4); const hemi = new THREE.HemisphereLight('#fff', '#5a4a5a', 1.5); scene.add(sun, hemi);
const roadTex = canvasTex(512, 512, (x, w, h) => { // 16 m lebar, 24 m panjang
  x.fillStyle = '#4b4a55'; x.fillRect(0, 0, w, h); const n = x.getImageData(0, 0, w, h); for (let i = 0; i < n.data.length; i += 4) { const v = (Math.random() - 0.5) * 8; n.data[i] += v; n.data[i + 1] += v; n.data[i + 2] += v; } x.putImageData(n, 0, 0);
  const X = (m) => ((m + 8) / 16) * w; x.fillStyle = 'rgba(40,38,50,.28)'; for (let l = 0; l < 4; l++) for (const o of [-0.75, 0.75]) x.fillRect(X(laneX(l) + o) - 9, 0, 18, h);
  x.fillStyle = '#ffffff'; for (const m of [-3.2, 0, 3.2]) for (let k = 0; k < 2; k++) x.fillRect(X(m) - 3, k * 256 + 20, 6, 110);
  x.fillStyle = '#ffc93d'; for (const m of [-6.75, 6.75]) x.fillRect(X(m) - 4, 0, 8, h); x.fillStyle = '#57555f'; x.fillRect(0, 0, X(-7.3), h); x.fillRect(X(7.3), 0, w, h);
}, true); roadTex.repeat.set(1, 14);
const strip = (w, x, y, mat, seg = 70) => { const g = new THREE.PlaneGeometry(w, 336, w > 100 ? 8 : 2, seg); g.rotateX(-Math.PI / 2); g.translate(x, y, -148); const m = new THREE.Mesh(g, bend(mat)); m.frustumCulled = false; scene.add(m); return m; };
const lamb = (o) => new THREE.MeshLambertMaterial(o);
strip(16, 0, 0, lamb({ map: roadTex })); const landL = strip(260, -138, -0.25, lamb({ color: now.left })), landR = strip(260, 138, -0.25, lamb({ color: now.right }));
landL.material.color = now.left; landR.material.color = now.right;

// ================================================================= pemandangan tepi jalan: kepingan 56 m yang dikitar semula
const SEG = 56, SEGS = 6;
const winTex = canvasTex(128, 128, (x) => { x.fillStyle = '#16122a'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = rnd() < 0.45 ? ['#ffd98a', '#ffe9bd', '#8fe4ff', '#ff9ecb'][Math.floor(rnd() * 4)] : '#241d40'; x.fillRect(i * 16 + 3, j * 16 + 3, 10, 9); } }, true);
const sceneMat = bend(lamb({ vertexColors: true })), lampMat = bend(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), towerMat = bend(lamb({ vertexColors: true, emissiveMap: winTex, emissive: '#fff', emissiveIntensity: 0.5 }));
function common(b, l, arch) {
  for (const s of [-1, 1]) { b.box(0.35, 0.32, SEG, s * 7.85, 0.85, -SEG / 2, '#d5d8e0'); b.box(0.5, 0.35, SEG, s * 7.85, 0.05, -SEG / 2, '#8b8798'); for (let z = 3; z < SEG; z += 7) b.box(0.16, 0.8, 0.16, s * 7.95, 0.4, -z, '#8d90a0'); }
  for (const z of [14, 42]) for (const s of [-1, 1]) { b.box(0.2, 8, 0.2, s * 8.7, 4, -z, '#565a70'); b.box(2.8, 0.16, 0.2, s * 7.4, 8, -z, '#565a70'); l.box(1.1, 0.1, 0.36, s * 6.4, 7.9, -z, '#fff0c0'); }
  if (arch) { for (const s of [-1, 1]) b.box(0.5, 8, 0.5, s * 9.2, 4, -28, '#6a6f86'); b.box(18.9, 0.6, 0.5, 0, 8, -28, '#6a6f86'); for (const x of [-3.6, 3.6]) { b.box(6, 2.4, 0.2, x, 8.4, -27.6, '#1766a8'); for (const [w, h, dx, dy] of [[0.3, 1.1, 0, -0.15], [0.9, 0.28, 0, 0.45], [0.5, 0.28, 0, 0.7]]) l.box(w, h, 0.05, x - 2 + dx, 8.4 + dy, -27.45, '#ffffff'); for (const k of [0.45, -0.2]) l.box(2.6 + k, 0.28, 0.05, x + 0.9, 8.4 + k, -27.45, '#e8f3ff'); } }
}
const BUILD = {
  city(v) { const b = brush(), l = brush(), t = [];
    common(b, l, v === 0);
    for (const s of [-1, 1]) { b.box(8, 0.3, SEG, s * 13, -0.1, -SEG / 2, '#8a7f98'); for (let z = 6; z < SEG; z += 12 + rnd() * 5) { const w = 9 + rnd() * 9, d = 9 + rnd() * 6, h = 10 + rnd() * rnd() * 62, x = s * (18 + w / 2 + rnd() * 8), g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), u = g.attributes.uv, n = g.attributes.normal, c = new THREE.Color(['#7d6aa8', '#a3688f', '#5f74a8', '#8f6f86', '#c08a7a'][Math.floor(rnd() * 5)]), a = new Float32Array(u.count * 3); const o = Math.floor(rnd() * 8) / 8;
        for (let i = 0; i < u.count; i++) { a.set([c.r, c.g, c.b], i * 3); const up = Math.abs(n.getY(i)) > 0.5; u.setXY(i, up ? 0.01 : o + u.getX(i) * Math.round((Math.abs(n.getX(i)) > 0.5 ? d : w) / 2) / 8, up ? 0.01 : u.getY(i) * Math.round(h / 3) / 8); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.translate(x, h / 2, -z); t.push(g); b.box(w * 0.4, 2, d * 0.4, x, h + 1, -z, '#5c5470');
        if (rnd() < 0.6) l.box(0.3, 3 + rnd() * 4, 1.6, x - s * (w / 2 + 0.3), 5 + rnd() * 5, -z + d / 2 - 1, ['#ff4f8a', '#3be4f2', '#ffd23a', '#8dff7a'][Math.floor(rnd() * 4)]); }
      for (let z = 5; z < SEG; z += 14) { b.box(0.3, 2.2, 0.3, s * 11, 1.1, -z, '#5b3f3a'); const g = new THREE.IcosahedronGeometry(1.5, 0); g.translate(s * 11, 3.2, -z); b.put(g, '#3f8f6a'); } }
    return [b.done(), l.done(), mergeGeometries(t)]; },
  coast(v) { const b = brush(), l = brush(); common(b, l, v === 0);
    b.box(5, 0.3, SEG, -10.6, -0.15, -SEG / 2, '#f0dcae'); for (let k = 0; k < 9; k++) l.box(6 + rnd() * 10, 0.05, 0.35, -22 - rnd() * 60, -0.2, -rnd() * SEG, '#dff8fa');
    for (let z = 5; z < SEG; z += 9) { palm(b, 11 + rnd() * 3, -z, 6 + rnd() * 3); if (rnd() < 0.5) palm(b, -10.6, -z - 4, 6 + rnd() * 2); }
    for (let k = 0; k < 5; k++) { const x = 19 + rnd() * 18, z = -rnd() * SEG, g = new THREE.ConeGeometry(2.1, 0.9, 8); g.translate(x, 2.7, z); b.put(g, ['#ff5a5f', '#ffd23a', '#38b6e8'][k % 3]); b.box(0.1, 2.6, 0.1, x, 1.2, z, '#ffffff'); b.box(1, 0.3, 2.2, x + 1.2, 0.1, z, '#ffffff'); }
    const wd = 7, hx = 34 + rnd() * 14, hz = -rnd() * 40 - 8, r = new THREE.ConeGeometry(6.4, 3.2, 4); b.box(wd, 4, 7, hx, 2, hz, '#fff1d8'); r.rotateY(Math.PI / 4); r.translate(hx, 5.6, hz); b.put(r, '#e0654a');
    return [b.done(), l.done(), null]; },
  hills(v) { const b = brush(), l = brush(); common(b, l, v === 0);
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { const g = new THREE.IcosahedronGeometry(1, 2), r = 22 + rnd() * 20; g.scale(r, r * (0.4 + rnd() * 0.35), r * 0.9); g.translate(s * (52 + rnd() * 30), -3, -8 - k * 18); b.put(g, ['#5b9a45', '#4c8a4a', '#79b554'][k]); }
      for (let k = 0; k < 13; k++) { const x = s * (11 + rnd() * rnd() * 26), z = -rnd() * SEG, h = 3 + rnd() * 4; b.box(0.4, 1.6, 0.4, x, 0.6, z, '#6d4a33'); for (let j = 0; j < 3; j++) { const g = new THREE.ConeGeometry((1.9 - j * 0.45) * (h / 5), h * 0.5, 6); g.translate(x, 1.4 + j * h * 0.27 + h * 0.2, z); b.put(g, ['#2c7a45', '#35904d', '#4aa658'][j]); } } }
    return [b.done(), l.done(), null]; },
  village(v) { const b = brush(), l = brush(); common(b, l, v === 0);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) for (let q = 0; q < 3; q++) b.box(17.4, 0.1, 13.2, s * (31 + q * 18), -0.2 + (k % 2) * 0.02, -7 - k * 14, ['#7fc241', '#a9cf45', '#d2c14a', '#5fae3f', '#86b9c4'][Math.floor(rnd() * 5)]); // petak sawah
      for (let k = 0; k < 26; k++) b.box(2.6, 0.45, 0.14, s * (24 + rnd() * 34), 0.02, -rnd() * SEG, k % 2 ? '#6fb23a' : '#c3d65a');
      for (let z = 6; z < SEG; z += 13) palm(b, s * (11.5 + rnd() * 3), -z - rnd() * 4, 6 + rnd() * 4);
      const hx = s * (17 + rnd() * 2), hz = -14 - rnd() * 26, dinding = ['#b9783f', '#5b9bb0', '#d9a441'][v]; // rumah kampung bertiang
      for (const x of [-2.8, 0, 2.8]) for (const z of [-2.4, 2.4]) b.box(0.3, 1.7, 0.3, hx + x, 0.6, hz + z, '#6b4a33');
      b.box(6.6, 0.3, 5.8, hx, 1.5, hz, '#7a5638'); b.box(6, 2.4, 5.2, hx, 2.8, hz, dinding); for (const x of [-1.7, 1.7]) b.box(1.1, 1.2, 0.08, hx + x, 2.9, hz + 2.64, '#3a2a24'); b.box(1, 1.9, 0.08, hx, 2.6, hz + 2.65, '#f0e2c0'); for (let k = 0; k < 3; k++) b.box(1.3, 0.22, 0.5, hx, 1.2 - k * 0.45, hz + 3.1 + k * 0.45, '#8a6240');
      const r = new THREE.CylinderGeometry(0.2, 5.1, 2.6, 4); r.rotateY(Math.PI / 4); r.scale(1, 1, 0.86); r.translate(hx, 5.2, hz); b.put(r, '#9c4a34');
      if (s > 0 && v !== 1) { const z = hz + 7; b.box(0.12, 5.6, 0.12, 10.4, 2.6, z, '#f4f4f4'); flag(b, 10.5, 5.3, z, 2.6); }
    }
    return [b.done(), l.done(), null]; },
};
const SETS = Object.fromEntries(Object.entries(BUILD).map(([k, f]) => [k, [0, 1, 2].map(f)]));
const segs = Array.from({ length: SEGS + 1 }, (_, i) => { const g = new THREE.Group(), m = [sceneMat, lampMat, towerMat].map((q) => { const x = new THREE.Mesh(undefined, q); x.frustumCulled = false; g.add(x); return x; }); scene.add(g); return { g, m, i }; });
const dress = (s, set) => { const p = SETS[set][s.i % 3]; s.m.forEach((m, i) => { m.visible = !!p[i]; if (p[i]) m.geometry = p[i]; }); };

// ---- hujan: garis yang digerakkan sepenuhnya oleh pelorek
const RAIN = 700, rainU = { uT: { value: 0 }, uD: { value: 0 }, uA: { value: 0 } }, rainGeo = new THREE.BufferGeometry();
{ const p = new Float32Array(RAIN * 6), e = new Float32Array(RAIN * 2); for (let i = 0; i < RAIN; i++) { const q = [(Math.random() - 0.5) * 34, Math.random() * 16, Math.random() * 60]; p.set(q, i * 6); p.set(q, i * 6 + 3); e[i * 2 + 1] = 1; } rainGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); rainGeo.setAttribute('aE', new THREE.BufferAttribute(e, 1)); }
const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, vertexShader: 'attribute float aE;uniform float uT,uD;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uT*26.,16.)+aE*.75;p.z=mod(p.z+uD,60.)-52.-aE*.5;vA=1.-aE*.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float uA;varying float vA;void main(){gl_FragColor=vec4(.8,.88,.97,uA*vA*.5);}' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

// ================================================================= trafik
const KINDS = { sedan: 4.3, van: 4.9, lori: 8.2, bas: 9.6 };
function vehicle(kind, col, hias) {
  const b = brush(), len = KINDS[kind], tyre = (x, z, r = 0.34) => { const g = new THREE.CylinderGeometry(r, r, 0.26, 10); g.rotateZ(Math.PI / 2); g.translate(x, r, z); b.put(g, '#17161d'); const h = new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.28, 8); h.rotateZ(Math.PI / 2); h.translate(x, r, z); b.put(h, '#b9bdc8'); };
  const prof = (pts, w, c) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: w - 0.16, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }); g.translate(0, 0, -(w - 0.16) / 2); g.rotateY(Math.PI / 2); return b.put(g, c); }; // z sisi = hadapan
  const lights = (y, w, z, h = 0.16) => { for (const s of [-1, 1]) { b.box(0.42, h, 0.08, s * (w / 2 - 0.3), y, z, '#ff2438'); b.box(0.4, h, 0.08, s * (w / 2 - 0.3), y, -z, '#fff6d8'); } b.box(0.5, 0.14, 0.06, 0, y - 0.24, z, '#f4f4f0'); };
  if (kind === 'sedan') { prof([[-2.05, 0.3], [2.05, 0.3], [2.08, 0.66], [1.9, 0.86], [0.95, 0.94], [-1.4, 0.98], [-2.05, 0.92]], 1.8, col); prof([[1.0, 0.95], [0.3, 1.4], [-0.95, 1.42], [-1.65, 0.98]], 1.5, '#1b2230'); prof([[0.28, 1.4], [0.2, 1.47], [-0.88, 1.48], [-0.95, 1.42]], 1.42, col); lights(0.76, 1.8, 2.13); b.box(1.82, 0.16, 0.1, 0, 0.4, 2.1, '#2a2a33'); for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) tyre(s * 0.84, z); }
  if (kind === 'van') { prof([[-2.35, 0.32], [2.35, 0.32], [2.4, 0.9], [2.0, 1.15], [1.45, 1.95], [-2.35, 2.0]], 1.95, col); b.box(1.6, 0.6, 0.06, 0, 1.52, 2.44, '#1b2230'); for (const s of [-1, 1]) b.box(0.05, 0.55, 3.1, s * 0.985, 1.5, 0.1, '#1b2230'); lights(0.95, 1.95, 2.45, 0.3); for (const z of [-1.5, 1.5]) for (const s of [-1, 1]) tyre(s * 0.9, z, 0.37); }
  if (kind === 'lori') { b.box(2.35, 2.6, 5.7, 0, 2.15, 1.15, '#f1ede4'); b.box(2.38, 0.5, 5.72, 0, 1.6, 1.15, col); for (const x of [-0.58, 0.58]) b.box(1.1, 2.3, 0.05, x, 2.15, 4.02, '#dcd7cc'); prof([[2.0, 0.5], [4.0, 0.5], [4.0, 1.5], [3.7, 2.6], [2.0, 2.65]], 2.2, col); b.box(2.0, 0.8, 0.1, 0, 2.0, -3.98, '#1b2230'); b.box(2.1, 0.25, 7.6, 0, 0.7, 0.1, '#33323d'); lights(0.72, 2.3, 4.08, 0.2); for (const z of [-3, 1.9, 3]) for (const s of [-1, 1]) tyre(s * 1.0, z, 0.46); }
  if (kind === 'bas') { prof([[-4.7, 0.4], [4.7, 0.4], [4.72, 2.7], [4.4, 2.95], [-4.7, 2.95]], 2.35, col); for (const s of [-1, 1]) b.box(0.05, 0.85, 8.4, s * 1.185, 2.0, 0, '#1b2230'); b.box(2, 0.9, 0.06, 0, 2.05, 4.78, '#1b2230'); b.box(2.38, 0.22, 9.2, 0, 1.2, 0, '#ffffff'); lights(0.95, 2.35, 4.78, 0.3); for (const z of [-3, 3]) for (const s of [-1, 1]) tyre(s * 1.08, z, 0.46); }
  hias?.(b);
  return { geo: b.done(), len, w: kind === 'sedan' ? 1.8 : kind === 'van' ? 1.95 : 2.35, kind };
}
const FLEET = { sedan: ['#3f8ee0', '#f2f0ea', '#e9b93a', '#7b5cd6', '#2fa88a', '#c23b4a'].map((c) => vehicle('sedan', c)), van: ['#f7f3ea', '#f08a3c', '#4a9ad4'].map((c) => vehicle('van', c)), lori: ['#d8453f', '#2f73c9', '#2f9a62'].map((c) => vehicle('lori', c)), bas: ['#e94f7c', '#23a6a0'].map((c) => vehicle('bas', c)) };
FLEET.sedan.push(vehicle('sedan', '#f4f4f0', (b) => { for (const s of [-1, 1]) { b.box(0.04, 1.1, 0.04, s * 0.82, 1.45, 1.5, '#e8e8e8'); flag(b, s > 0 ? 0.84 : -0.8 - 0.75, 2, 1.5, 0.75); } b.box(1.83, 0.12, 3.6, 0, 0.62, 0, '#cc0001'); b.box(1.84, 0.1, 3.6, 0, 0.5, 0, '#010066'); b.box(0.5, 0.02, 0.9, 0, 1.49, -0.35, '#ffcc00'); })); // kereta hiasan Merdeka
/** Halangan kerja jalan. soft = tidak menamatkan pusingan. Semuanya pegun di atas jalan. */
const BLOCK = {
  kon: { len: 0.8, w: 2.2, soft: 1, kind: 'kon', geo: (() => { const b = brush(); for (const x of [-0.85, 0, 0.85]) { b.box(0.56, 0.07, 0.56, x, 0.05, 0, '#2a2a33'); const g = new THREE.ConeGeometry(0.24, 0.95, 10); g.translate(x, 0.54, 0); b.put(g, '#ff6a13'); const w = new THREE.CylinderGeometry(0.125, 0.185, 0.22, 10); w.translate(x, 0.56, 0); b.put(w, '#ffffff'); } return b.done(); })() },
  lubang: { len: 1.4, w: 2, soft: 1, flat: 1, kind: 'lubang', geo: (() => { const b = brush(); for (const [r, y, c] of [[1.12, 0.05, '#77747f'], [0.96, 0.065, '#2b2932'], [0.62, 0.08, '#0f0e14']]) { const g = new THREE.CircleGeometry(r, 11); const p = g.attributes.position; for (let i = 1; i < p.count; i++) { const k = 1 + Math.sin(i * 2.7) * 0.13; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } g.rotateX(-Math.PI / 2); g.translate(0, y, 0); b.put(g, c); } return b.done(); })() },
  pagar: { len: 0.6, w: 2.8, kind: 'pagar', geo: (() => { const b = brush(); for (const s of [-1, 1]) { b.box(0.12, 1.5, 0.12, s * 1.15, 0.75, 0, '#e8e8ea'); b.box(0.16, 0.1, 1, s * 1.15, 0.06, 0, '#55535e'); } for (const y of [0.55, 1.15]) for (let i = 0; i < 6; i++) b.box(0.47, 0.34, 0.12, -1.175 + i * 0.47, y, 0.08, i % 2 ? '#ffffff' : '#e0222c'); for (const s of [-1, 1]) b.box(0.24, 0.24, 0.16, s * 1.15, 1.6, 0.04, '#ffb21a'); return b.done(); })() },
};
const carMat = bend(std({ vertexColors: true, roughness: 0.42, metalness: 0.15 })), blobTex = radial([[0, 'rgba(10,4,20,.85)'], [0.55, 'rgba(10,4,20,.6)'], [1, 'rgba(10,4,20,0)']]), blobMat = bend(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })), blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const blinkMat = bend(new THREE.MeshBasicMaterial({ color: '#ffab1a', toneMapped: false })), blinkGeo = new THREE.BoxGeometry(0.34, 0.24, 0.12);
const pool = Array.from({ length: 46 }, () => { const m = new THREE.Mesh(FLEET.sedan[0].geo, carMat), s = new THREE.Mesh(blobGeo, blobMat), k = new THREE.Mesh(blinkGeo, blinkMat); s.position.y = 0.03; for (const o of [m, s, k]) { o.visible = false; o.frustumCulled = false; scene.add(o); } return { m, s, k, on: false }; });

// ---- plaza tol: menandakan pertukaran kawasan. Hiasan sahaja, semua lorong terbuka.
const toll = new THREE.Group(); {
  const b = brush(); for (const x of [-6.9, -3.2, 0, 3.2, 6.9]) { b.box(0.5, 0.5, 9, x, 0.2, 0, '#e8b72c'); b.box(0.5, 2.1, 2.4, x, 1.5, -0.6, '#2f6f9f'); b.box(0.52, 0.8, 1.7, x, 1.9, -0.6, '#bfe6f2'); b.box(0.34, 5.6, 0.34, x, 2.9, -2.4, '#d5d8e0'); b.box(0.09, 2.8, 0.09, x + 0.2, 2.4, 1.4, x ? '#e0222c' : '#ffffff'); }
  b.box(18, 0.5, 8, 0, 5.8, -1, '#f1ede4'); b.box(18.3, 0.35, 8.3, 0, 6.15, -1, '#c2452f'); for (const x of [-4.8, -1.6, 1.6, 4.8]) { b.box(1.1, 0.7, 0.12, x, 5.4, 3.1, '#1d2430'); b.box(0.5, 0.34, 0.06, x, 5.4, 3.2, '#3ddc6a'); }
  const m = new THREE.Mesh(b.done(), carMat), t = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), bend(new THREE.MeshBasicMaterial({ map: canvasTex(512, 97, (x) => { x.fillStyle = '#0f6a3a'; x.fillRect(0, 0, 512, 97); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(6, 6, 500, 85); x.fillStyle = '#fff'; x.font = '700 60px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TOLL PLAZA', 256, 51); }) })));
  t.position.set(0, 7.3, 3.2); toll.add(m, t); toll.traverse((o) => (o.frustumCulled = false)); toll.visible = false; scene.add(toll);
}
// ---- kereta polis
const COPF = vehicle('sedan', '#f7f8fa', (b) => { b.box(1.83, 0.24, 3.7, 0, 0.62, 0, '#1743a8'); b.box(1.2, 0.08, 0.34, 0, 1.52, -0.3, '#22222a'); });
const cop = new THREE.Group(), copCar = new THREE.Mesh(COPF.geo, carMat), copLamp = [['#ff2036', -0.36], ['#2f6bff', 0.36]].map(([c, x]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.3).translate(x, 1.65, -0.3), bend(new THREE.MeshBasicMaterial({ color: c, toneMapped: false }))); return m; }), copBlob = new THREE.Mesh(blobGeo, blobMat);
copBlob.position.y = 0.03; copBlob.scale.set(2.7, 1, 5.4); cop.add(copCar, copBlob, ...copLamp); cop.traverse((o) => (o.frustumCulled = false)); cop.visible = false; scene.add(cop);

// ---- bos: lori gergasi yang melontar tong
const bosLen = 11, bos = new THREE.Group(); {
  const b = brush(), l = brush(), tong = (x, y, z, c) => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1.15, 12); g.translate(x, y, z); b.put(g, c); for (const q of [-0.3, 0.3]) { const r = new THREE.CylinderGeometry(0.53, 0.53, 0.08, 12); r.translate(x, y + q, z); b.put(r, '#2a2430'); } };
  b.box(3, 0.4, 10.4, 0, 0.95, 0, '#2a2733'); b.box(3.1, 2.7, 2.7, 0, 2.5, -3.7, '#7a1420'); b.box(2.7, 1, 0.1, 0, 3.1, -5.08, '#10131a'); b.box(2.5, 0.7, 1.6, 0, 4.15, -3.5, '#5c0e18'); // kepala lori
  for (const s of [-1, 1]) { b.box(0.16, 1.2, 7, s * 1.5, 1.8, 1.45, '#7a1420'); for (let i = 0; i < 5; i++) b.box(0.2, 1.7, 0.2, s * 1.5, 2.1, -1.8 + i * 1.6, '#3a3542'); const p = new THREE.CylinderGeometry(0.17, 0.17, 3.4, 8); p.translate(s * 1.35, 3.8, -2.15); b.put(p, '#b9bdc8'); for (const z of [-3.6, 1.7, 3.2, 4.6]) { const g = new THREE.CylinderGeometry(0.68, 0.68, 0.5, 12); g.rotateZ(Math.PI / 2); g.translate(s * 1.35, 0.68, z); b.put(g, '#15141b'); } l.box(0.55, 0.3, 0.08, s * 1.1, 1.75, 5.3, '#ff2036'); }
  for (let i = 0; i < 8; i++) b.box(0.4, 0.62, 0.14, -1.4 + i * 0.4, 1.15, 5.24, i % 2 ? '#15141b' : '#ffc21a'); b.box(3, 0.16, 7, 0, 1.25, 1.5, '#4a4552');
  for (let i = 0; i < 5; i++) for (const x of [-0.8, 0.35]) tong(x + (i % 2) * 0.3, 1.95, -1.2 + i * 1.25, (i + (x > 0)) % 2 ? '#ff7a1a' : '#2f8f6a'); for (let i = 0; i < 3; i++) tong(-0.1, 3.1, -0.4 + i * 1.5, '#ff7a1a');
  for (const x of [-0.55, 0.55]) l.box(0.6, 0.28, 0.08, x, 4.6, -2.65, '#ffb21a');
  bos.add(new THREE.Mesh(b.done(), carMat), new THREE.Mesh(l.done(), lampMat)); const t = new THREE.Mesh(blobGeo, blobMat); t.position.y = 0.03; t.scale.set(4.6, 1, 13); bos.add(t); bos.traverse((o) => (o.frustumCulled = false)); bos.visible = false; scene.add(bos);
}
BLOCK.tong = { len: 1, w: 1.6, kind: 'tong', geo: (() => { const b = brush(); for (const [x, c] of [[-0.55, '#ff7a1a'], [0.55, '#ff9a3a']]) { const g = new THREE.CylinderGeometry(0.48, 0.48, 1.1, 12); g.translate(x, 0.56, 0); b.put(g, c); for (const q of [0.28, 0.84]) { const r = new THREE.CylinderGeometry(0.51, 0.51, 0.09, 12); r.translate(x, q, 0); b.put(r, '#2a2430'); } b.box(0.4, 0.3, 0.06, x, 0.56, 0.47, '#ffffff'); } return b.done(); })() };

// ================================================================= syiling, kuasa, kesan
const COINS = 90, coinGeo = (() => { const g = new THREE.CylinderGeometry(0.46, 0.46, 0.13, 18), h = new THREE.CylinderGeometry(0.3, 0.3, 0.17, 5); g.rotateX(Math.PI / 2); h.rotateX(Math.PI / 2); return mergeGeometries([g, h]); })();
const coinMesh = new THREE.InstancedMesh(coinGeo, bend(std({ color: '#ffc21f', metalness: 0.75, roughness: 0.25, emissive: '#a85a00', emissiveIntensity: 0.55 })), COINS); coinMesh.frustumCulled = false; scene.add(coinMesh);
const coins = Array.from({ length: COINS }, () => ({ on: false, x: 0, y: 0, z: 0 }));
const POWER = { magnet: { name: 'Magnet', col: '#ff4f6d' }, shield: { name: 'Shield', col: '#38d6e8' }, dbl: { name: 'Coins 2x', col: '#ffd23a' }, slow: { name: 'Slow motion', col: '#a77bff' } };
const gifts = Object.entries(POWER).map(([k, p]) => { const g = new THREE.Group(), glow = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), bend(new THREE.MeshBasicMaterial({ color: p.col, transparent: true, opacity: 0.32, depthWrite: false }))), b = brush();
  if (k === 'magnet') { const t = new THREE.TorusGeometry(0.38, 0.15, 8, 14, Math.PI); b.put(t, '#ff2f4f'); for (const s of [-1, 1]) { b.box(0.3, 0.32, 0.3, s * 0.38, -0.16, 0, '#ff2f4f'); b.box(0.3, 0.18, 0.3, s * 0.38, -0.4, 0, '#ffffff'); } } else if (k === 'dbl') { for (const [x, y, z, c] of [[-0.17, 0.12, -0.12, '#ffb800'], [0.17, -0.1, 0.12, '#ffe066']]) { const o = new THREE.CylinderGeometry(0.42, 0.42, 0.13, 18), q = new THREE.CylinderGeometry(0.25, 0.25, 0.17, 5); for (const g of [o, q]) { g.rotateX(Math.PI / 2); g.translate(x, y, z); } b.put(o, c); b.put(q, '#c9820f'); }
  } else if (k === 'slow') { for (const s of [-1, 1]) { const c = new THREE.ConeGeometry(0.34, 0.5, 12); if (s > 0) c.rotateX(Math.PI); c.translate(0, s * 0.24, 0); b.put(c, s > 0 ? '#e9dcff' : '#ffd98a'); const p = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14); p.translate(0, s * 0.53, 0); b.put(p, '#7a4be0'); }
  } else { const s = new THREE.Shape(); s.moveTo(0, 0.55); s.lineTo(0.48, 0.36); s.quadraticCurveTo(0.46, -0.3, 0, -0.58); s.quadraticCurveTo(-0.46, -0.3, -0.48, 0.36); const e = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }); e.translate(0, 0, -0.08); b.put(e, '#5fe9f7'); }
  const core = new THREE.Mesh(b.done(), carMat); g.add(core, glow); g.visible = false; g.traverse((o) => (o.frustumCulled = false)); scene.add(g); return { g, core, kind: k, on: false, x: 0, z: 0 }; });
const shieldBall = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=pow(1.-abs(dot(n,normalize(p.xyz))),2.);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float f;void main(){gl_FragColor=vec4(.2,.85,1.,f*.8);}' })); shieldBall.scale.set(1.6, 1.3, 2.8); shieldBall.position.y = 0.6; shieldBall.visible = false; rig.add(shieldBall);
const shade = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); shade.scale.set(2.8, 1, 5.6); shade.position.y = 0.025; scene.add(shade);
// ---- nitro: semburan api berisi padu. Setiap titik ialah hirisan api yang mengalir keluar dari ekzos.
const FL = 44, PIPES = 4, puffV = `attribute float aSize,aAlpha;varying float vA;uniform float uH;void main(){vA=aAlpha;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(400.,aSize*uH*projectionMatrix[1][1]/max(.5,-p.z));}`;
const flameU = { uT: { value: 0 }, uP: { value: 0 }, uH: { value: 400 }, uK: { value: 1 } }, flameGeo = new THREE.BufferGeometry();
{ const n = FL * PIPES, a = new Float32Array(n), id = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = ((i % FL) + 0.5) / FL; id[i] = i; } flameGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); flameGeo.setAttribute('aT', new THREE.BufferAttribute(a, 1)); flameGeo.setAttribute('aId', new THREE.BufferAttribute(id, 1)); flameGeo.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(n), 1)); }
const flame = new THREE.Points(flameGeo, new THREE.ShaderMaterial({ uniforms: flameU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float aT,aId,aR;uniform float uT,uP,uH,uK;varying vec3 vC;varying float vA;
float h(float n){return fract(sin(n*91.7)*43758.5);}float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f)*2.-1.;}
void main(){float pipe=floor(aId/${FL}.),t=fract(aT+uT*(2.6+h(aId)*.5));float flick=.86+.14*ns(uT*34.+pipe*7.);float L=(1.9+.9*max(0.,uP-1.))*min(uP,1.)*flick;
vec3 p=position;float w=t*t*.17;p.x+=ns(t*3.2-uT*19.+pipe*11.)*w;p.y+=ns(t*3.7-uT*17.+pipe*5.+40.)*w+t*t*.07;p.z+=t*L;
float diamond=pow(.5+.5*cos(t*26.),3.)*smoothstep(.62,.05,t);
vC=mix(vec3(.5,.75,1.),vec3(.05,.24,1.),smoothstep(0.,.16,t));vC=mix(vC,vec3(.38,.12,.95),smoothstep(.32,.55,t));vC=mix(vC,vec3(1.,.36,.06),smoothstep(.5,.8,t));vC+=vec3(.5,.62,.75)*diamond*.7;
vA=uK*(.15+.2*diamond)*smoothstep(1.,.35,t)*smoothstep(0.,.03,t)*min(uP,1.4)*step(.001,aR);
vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=aR*(.17+.26*sin(min(1.,t*1.35)*3.14)*(1.-t*.35))*(.9+.2*h(aId+3.))*uH*projectionMatrix[1][1]/max(.5,-m.z);}`,
fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.6)*smoothstep(1.,.7,d)*vA;gl_FragColor=vec4(vC,a);
#include <colorspace_fragment>
}` })); flame.frustumCulled = false; flame.visible = false; rig.add(flame);
const pipeGlow = Array.from({ length: PIPES }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, 'rgba(255,255,255,.95)'], [0.3, 'rgba(150,205,255,.55)'], [1, 'rgba(60,110,255,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.visible = false; rig.add(s); return s; });
const roadGlow = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(110,165,255,.75)'], [0.45, 'rgba(70,110,255,.28)'], [1, 'rgba(60,80,255,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); roadGlow.position.set(0, 0.04, 3.3); roadGlow.visible = false; rig.add(roadGlow);
const nosLight = new THREE.PointLight('#7fb2ff', 0, 11, 1.7); nosLight.position.set(0, 0.55, 3.1); rig.add(nosLight);
function setPipes() { const p = flameGeo.attributes.position, r = flameGeo.attributes.aR; for (let i = 0; i < FL * PIPES; i++) { const q = cur.pipes[Math.floor(i / FL)]; p.setXYZ(i, q ? q[0] : 0, q ? q[1] : 0, q ? q[2] - 0.03 : 0); r.setX(i, q ? 0.75 + q[3] * 0.35 : 0); } p.needsUpdate = r.needsUpdate = true; flameU.uK.value = 1.15 / Math.sqrt(cur.pipes.length); pipeGlow.forEach((s, i) => { const q = cur.pipes[i]; s.userData.on = !!q; if (q) { s.position.set(q[0], q[1], q[2] + 0.03); s.userData.r = q[3]; } }); }
// wap nitrus sejuk dan asap nipis
const PUFF = 90, puffs = Array.from({ length: PUFF }, () => ({ t: 0, life: 1, v: V(0, 0, 0), s: 1, a: 0 })), puffGeo = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['aSize', 1], ['aAlpha', 1]]) puffGeo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(PUFF * n), n)); let puffAt = 0;
const puffPts = new THREE.Points(puffGeo, new THREE.ShaderMaterial({ uniforms: { uH: flameU.uH, uC: { value: new THREE.Color('#eef4ff') } }, transparent: true, depthWrite: false, vertexShader: puffV, fragmentShader: 'uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uC,exp(-d*d*2.6)*smoothstep(1.,.6,d)*vA);}' })); puffPts.frustumCulled = false; scene.add(puffPts);
const puff = (x, y, z, vx, vy, vz, s, a, life) => { if (!mutu.asap) return; const i = puffAt++ % PUFF, p = puffs[i]; puffGeo.attributes.position.setXYZ(i, x, y, z); p.v.set(vx, vy, vz); p.s = s; p.a = a; p.t = p.life = life; };
let nosP = 0, nosT = 9, popN = 0, popT = 0, puffT = 0;
function nitroFx(dt) { // tekanan melonjak semasa dinyalakan, stabil, kemudian padam dengan letupan kecil
  const on = G.boost > 0 && G.mode === 'play'; if (on) nosT += dt; else { if (nosP > 0.5 && nosT < 9) { popN = 3; popT = 0.05; } nosT = 9; }
  const lit = on && nosT > 0.16, goal = lit ? 1 + 0.75 * Math.exp(-(nosT - 0.16) * 5) : 0; nosP += (goal - nosP) * Math.min(1, dt * (goal > nosP ? 26 : 13));
  if (popN && (popT -= dt) < 0) { popN--; popT = 0.09 + Math.random() * 0.13; nosP = 0.75; sound.pop(); for (const q of cur.pipes) burst(G.x + q[0], q[1], q[2] + 0.2, 5, '#ff9a3c', 3.5); }
  flameU.uT.value = clock % 60; flameU.uP.value = nosP; flameU.uH.value = renderer.domElement.height * 0.5; flame.visible = nosP > 0.02; roadGlow.visible = flame.visible; const f = nosP * (0.85 + Math.random() * 0.3); roadGlow.scale.set(3.4, 1, 4.6); roadGlow.material.opacity = Math.min(0.75, f * 0.5); nosLight.intensity = f * 5;
  pipeGlow.forEach((s) => { s.visible = flame.visible && s.userData.on; if (s.visible) s.scale.setScalar((0.17 + 0.13 * f) * (0.8 + s.userData.r * 0.3)); });
  puffT -= dt; if (on && puffT < 0) { puffT = 0.018; if (nosT < 0.42) for (const s of [-1, 1]) puff(G.x + s * 0.72, 0.95, -0.9, s * (3.5 + Math.random() * 2), 3 + Math.random() * 2, 6, 0.35, 0.5, 0.5); else if (Math.random() < 0.55) { const q = pick(cur.pipes); puff(G.x + q[0], q[1] + 0.1, q[2] + 1.5, (Math.random() - 0.5) * 1.5, 0.7 + Math.random(), 11, 0.4, 0.13, 0.5); } }
  const P = puffGeo.attributes; puffs.forEach((p, i) => { if (p.t <= 0) { P.aAlpha.setX(i, 0); return; } p.t -= dt; const k = 1 - Math.max(0, p.t) / p.life; P.position.setXYZ(i, P.position.getX(i) + p.v.x * dt, P.position.getY(i) + p.v.y * dt, P.position.getZ(i) + (p.v.z + G.v * 0.12) * dt); p.v.multiplyScalar(1 - dt * 2.5); P.aSize.setX(i, p.s * (0.5 + k * 3)); P.aAlpha.setX(i, p.a * (1 - k) * Math.min(1, k * 9)); }); P.position.needsUpdate = P.aSize.needsUpdate = P.aAlpha.needsUpdate = true;
  $('rush').style.opacity = clamp(nosP, 0, 1) * 0.85;
}
const STREAK = 46, streak = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.018, 9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), STREAK), streaks = Array.from({ length: STREAK }, () => { const a = Math.random() * Math.PI; return { x: Math.cos(a) * (5 + Math.random() * 5), y: Math.sin(a) * 6 + 0.4, z: -Math.random() * 90 }; }); streak.frustumCulled = false; streak.visible = false; scene.add(streak);
const SPARK = 160, sparkPos = new Float32Array(SPARK * 3).fill(-99), sparkCol = new Float32Array(SPARK * 3), sparks = Array.from({ length: SPARK }, () => ({ t: 0, v: V(0, 0, 0) })), sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3)); const sparkPts = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.28, map: radial([[0, '#fff'], [1, 'rgba(255,255,255,0)']]), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sparkPts.frustumCulled = false; scene.add(sparkPts); let sparkAt = 0;
const burst = (x, y, z, n, col, pow) => { const c = new THREE.Color(col); n = Math.ceil(n * mutu.zarah); for (let i = 0; i < n; i++) { const k = sparkAt++ % SPARK; sparkPos.set([x, y, z], k * 3); sparkCol.set([c.r, c.g, c.b], k * 3); sparks[k].t = 0.35 + Math.random() * 0.4; sparks[k].v.set((Math.random() - 0.5) * pow, Math.random() * pow * 0.8, (Math.random() - 0.3) * pow); } };

{ // pantulan studio untuk cat kereta
  const s = new THREE.Scene(), box = (w, h, d, x, y, z, k, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  s.background = new THREE.Color('#5a5a78'); box(40, 1, 40, 0, -6, 0, 1, '#23222c'); box(2, 0.1, 16, 0, 9, 0, 12, '#ffffff'); for (const x of [-7, 7]) box(0.8, 0.1, 16, x, 7, 0, 8, '#ffffff'); box(24, 3, 0.1, 0, 3, -14, 3.5, '#ffd0a0'); box(24, 3, 0.1, 0, 4, 14, 2.5, '#c0d8ff'); box(0.1, 2, 18, 13, 3, 0, 3, '#ffe6cc'); box(0.1, 2, 18, -13, 3, 0, 3, '#cfe0ff');
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.015, 0.1, 60).texture;
}

// ================================================================= simpanan dan garaj
const PAINT = [['Stock', '', 0], ['Red', '#b30613', 150], ['Blue', '#0b3fae', 200], ['Green', '#0c6a3c', 250], ['Silver', '#a9afb5', 300], ['Purple', '#5a1a9c', 400]];
const NITRO = (l) => 3 + l * 0.6, MAGNET = (l) => 7 + l * 1.5, BONUS = (l) => 1 + l * 0.2; // kesan setiap tahap naik taraf
const UPS = { nitro: ['Nitro', (l) => (NITRO(l) * CARS[viewing].nos).toFixed(1) + 's'], magnet: ['Magnet', (l) => MAGNET(l).toFixed(1) + 's'], bonus: ['Score', (l) => 'x' + BONUS(l).toFixed(1)] }, cost = (l) => 100 * (l + 1) * (l + 1), MAX = 5;
const KEY = 'pecut-v1'; let save = { coins: 0, best: 0, paint: 0, own: [0], car: 0, cars: [0], up: { nitro: 0, magnet: 0, bonus: 0 }, mute: false, set: { q: 'auto', music: 100, fx: 100, big: false, left: false, shake: !matchMedia('(prefers-reduced-motion:reduce)').matches } };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = { ...save, ...s, up: { ...save.up, ...s.up }, set: { ...save.set, ...s.set } }; } catch { /* storan tidak tersedia */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* main tanpa simpanan */ } };
semak(save);
const catat = (k, n = 1) => { const h = kira(save, k, n); if (h) { save.coins += h; store(); later(() => { toast('Mission done!', '+' + h); sound.buy(); }); } };
let laterT = 0; const later = (f) => { clearTimeout(laterT); laterT = setTimeout(f, 900); };
const num = (n) => Math.floor(n).toLocaleString('en-MY');
const tintOf = () => PAINT[save.paint][1] || CARS[viewing].col;
function paintCar() { cur.paint.color.set(tintOf()); cur.shell.color.set(tintOf()); }
function garage() {
  seat(viewing); const D = CARS[viewing], mine = save.cars.includes(viewing), bar = (n, v) => `<div><span>${n}</span><i style="--w:${Math.round(v * 100)}%"></i></div>`;
  $('carName').textContent = D.name; $('carNo').textContent = `${viewing + 1} / ${CARS.length} · All cars`; yakin = null; $('stats').innerHTML = bar('Speed', 0.35 + (D.speed - 1) * 2.5) + bar('Handling', 0.35 + (D.grip - 1) * 1.6) + bar('Nitro', 0.35 + (D.nos - 1) * 1.05);
  $('play').textContent = mine ? 'Go!' : 'Test drive'; $('buy').hidden = mine; $('buy').classList.remove('yakin'); $('buy').disabled = save.coins < D.cost; $('buy').innerHTML = `Buy <i class="dot"></i>${num(D.cost)}`;
  $('bank').textContent = num(save.coins); $('best').textContent = save.best ? `Best ${num(save.best)}` : '';
  $('paints').innerHTML = PAINT.map(([n, c, p], i) => `<button aria-label="${n}" aria-pressed="${i === save.paint}" style="--c:${c || CARS[viewing].col}"><i></i><span>${save.own.includes(i) ? n : `<i class="dot"></i>${num(p)}`}</span></button>`).join('');
  $('ups').innerHTML = Object.entries(UPS).map(([k, [n, kesan]]) => { const l = save.up[k]; return `<button data-k="${k}" ${l >= MAX || save.coins < cost(l) ? 'disabled' : ''}>${n}<u>${Array.from({ length: MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</u><em>${l >= MAX ? kesan(l) : `${kesan(l)} → ${kesan(l + 1)}`}</em><small>${l >= MAX ? 'Max' : `<i class="dot"></i>${num(cost(l))}`}</small></button>`; }).join('');
  $('harian').classList.toggle('ada', statusHarian().boleh);
  $('misi').textContent = `Missions ${semak(save).filter((m) => m.siap).length}/3`;
  document.querySelectorAll('.mute').forEach((b) => (b.textContent = `Sound: ${save.mute ? 'off' : 'on'}`));
}
/** Belian perlu ditekan dua kali: tekanan pertama menukar label, tekanan kedua dalam 3 saat membeli. */
let yakin = null, yakinT = 0; const sahkan = (kunci, tanda) => { clearTimeout(yakinT); if (yakin === kunci) { yakin = null; return true; } garage(); yakin = kunci; tanda(); yakinT = setTimeout(() => { if (yakin === kunci) garage(); }, 3000); return false; };
$('paints').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const i = [...$('paints').children].indexOf(b), label = (t) => { const q = $('paints').children[i]; q.classList.add('yakin'); q.lastChild.textContent = t; }; if (!save.own.includes(i)) { if (save.coins < PAINT[i][2]) { label('Too few'); clearTimeout(yakinT); yakinT = setTimeout(garage, 900); return; } if (!sahkan('cat' + i, () => { label('Buy?'); if (PAINT[i][1]) { cur.paint.color.set(PAINT[i][1]); cur.shell.color.set(PAINT[i][1]); } })) return; save.coins -= PAINT[i][2]; save.own.push(i); sound.buy(); } save.paint = i; store(); garage(); };
let tab = 'stats'; const bukaTab = (t) => { tab = t; for (const b of $('tabs').children) b.setAttribute('aria-selected', String(b.dataset.t === t)); for (const k of ['stats', 'paints', 'ups']) $(k).hidden = k !== t; };
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { garage(); bukaTab(b.dataset.t); } }; bukaTab('stats');
function browse(d) { viewing = (viewing + d + CARS.length) % CARS.length; if (save.cars.includes(viewing)) { save.car = viewing; store(); } sound.swipe(); garage(); }
$('prev').onclick = () => browse(-1); $('next').onclick = () => browse(1);
$('buy').onclick = () => { const D = CARS[viewing]; if (save.coins < D.cost || save.cars.includes(viewing)) return; if (!sahkan('kereta' + viewing, () => { $('buy').classList.add('yakin'); $('buy').innerHTML = `Confirm <i class="dot"></i>${num(D.cost)}`; })) return; save.coins -= D.cost; save.cars.push(viewing); save.car = viewing; sound.buy(); store(); garage(); };
$('ups').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.k; if (!sahkan('ups' + k, () => { const q = $('ups').querySelector(`[data-k=${k}]`); q.classList.add('yakin'); q.lastChild.textContent = 'Confirm?'; })) return; save.coins -= cost(save.up[k]); save.up[k]++; sound.buy(); store(); garage(); };

// ================================================================= bunyi (semuanya disintesis)
const sound = (() => {
  let a, master, muzik, kesan, bas, eng, eng2, filt, engGain, wet, noise, step = 0, next = 0;
  const tone = (f, t, d, type = 'square', v = 0.12, to = f) => { if (!a || save.mute) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g).connect(bas); o.start(t); o.stop(t + d + 0.02); };
  const hiss = (t, d, v, f, to = f) => { if (!a || save.mute) return; const s = a.createBufferSource(), g = a.createGain(), q = a.createBiquadFilter(); s.buffer = noise; s.loop = true; q.type = 'bandpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(q).connect(g).connect(bas); s.start(t); s.stop(t + d); };
  const BASS = [45, 45, 41, 43], LEAD = [0, 7, 12, 7, 15, 12, 7, 10], hz = (n) => 440 * 2 ** ((n - 69) / 12); let pitch = 0;
  return {
    wake() { if (!a) { try { a = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } master = a.createGain(); master.gain.value = 0.7; master.connect(a.destination); muzik = a.createGain(); kesan = a.createGain(); muzik.connect(master); kesan.connect(master); bas = kesan; this.volume(); noise = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; filt = a.createBiquadFilter(); filt.type = 'lowpass'; engGain = a.createGain(); engGain.gain.value = 0; eng = a.createOscillator(); eng2 = a.createOscillator(); eng.type = 'sawtooth'; eng2.type = 'square'; eng.connect(filt); eng2.connect(filt); filt.connect(engGain).connect(kesan); eng.start(); eng2.start(); wet = a.createGain(); wet.gain.value = 0; const r = a.createBufferSource(), rf = a.createBiquadFilter(); r.buffer = noise; r.loop = true; rf.type = 'lowpass'; rf.frequency.value = 3200; r.connect(rf).connect(wet).connect(kesan); r.start(); } a.resume?.(); },
    volume() { if (a) { muzik.gain.value = (save.set.music / 100) ** 2; kesan.gain.value = (save.set.fx / 100) ** 2; } },
    engine(v, on) { if (!a) return; const t = a.currentTime, gear = (v * 0.085) % 1, f = 48 + gear * 46 + v * 0.55; eng.frequency.setTargetAtTime(f, t, 0.05); eng2.frequency.setTargetAtTime(f * 0.5, t, 0.05); filt.frequency.setTargetAtTime(260 + v * 11, t, 0.1); engGain.gain.setTargetAtTime(on && !save.mute ? 0.055 : 0, t, 0.08); },
    rain(v) { if (a) wet.gain.setTargetAtTime(save.mute ? 0 : v * 0.1, a.currentTime, 0.3); }, siren(k) { if (a) tone(k ? 960 : 720, a.currentTime, 0.32, 'triangle', 0.07, k ? 720 : 960); }, bump() { if (a) { tone(95, a.currentTime, 0.2, 'square', 0.2, 40); hiss(a.currentTime, 0.15, 0.3, 700, 200); } },
    music(on) { if (!a || !on || save.mute) { next = 0; return; } const t = a.currentTime, len = 60 / 132 / 4; if (next < t) next = t + 0.03; bas = muzik; while (next < t + 0.12) { const bar = BASS[Math.floor(step / 16) % 4], s = step % 16; if (s % 4 === 0) tone(130, next, 0.13, 'sine', 0.3, 42); if (s % 4 === 2) hiss(next, 0.04, 0.05, 8000); if (s % 8 === 4) hiss(next, 0.11, 0.1, 1900); if (s % 2 === 0) tone(hz(bar - 12 + (s % 4 ? 12 : 0)), next, len * 1.7, 'triangle', 0.16); if (Math.floor(step / 64) % 2 && s % 2 === 0) tone(hz(bar + 12 + LEAD[(s / 2) % 8]), next, 0.13, 'square', 0.022); next += len; step++; } bas = kesan; },
    coin() { if (!a) return; pitch = Math.min(pitch + 1, 12); clearTimeout(this.q); this.q = setTimeout(() => (pitch = 0), 500); const f = 880 * 2 ** (pitch / 12); tone(f, a.currentTime, 0.06, 'square', 0.04); tone(f * 1.5, a.currentTime + 0.05, 0.1, 'square', 0.035); },
    swipe() { if (a) hiss(a.currentTime, 0.16, 0.1, 900, 2600); }, near() { if (a) { tone(660, a.currentTime, 0.1, 'triangle', 0.14, 1320); hiss(a.currentTime, 0.3, 0.14, 2400, 500); } },
    nitro(d) { if (!a) return; const t = a.currentTime; tone(1900, t, 0.03, 'square', 0.12, 500); hiss(t, 0.45, 0.4, 6500, 3800); hiss(t + 0.16, 0.5, 0.55, 260, 900); hiss(t + 0.2, d, 0.42, 700, 420); hiss(t + 0.2, d * 0.9, 0.16, 2400, 3600); tone(58, t + 0.16, 0.5, 'sine', 0.5, 34); tone(500, t + 0.2, d * 0.8, 'sine', 0.035, 2300); }, pop() { if (a) { hiss(a.currentTime, 0.1, 0.7, 500, 120); tone(150, a.currentTime, 0.08, 'square', 0.16, 45); } }, smash() { if (a) { hiss(a.currentTime, 0.4, 0.4, 1500, 200); tone(170, a.currentTime, 0.25, 'square', 0.14, 45); } },
    crash() { if (a) { hiss(a.currentTime, 0.9, 0.6, 1100, 110); tone(130, a.currentTime, 0.7, 'sawtooth', 0.22, 28); } }, power() { if (a) [523, 659, 784, 1047].forEach((f, i) => tone(f, a.currentTime + i * 0.06, 0.13, 'triangle', 0.13)); }, tick() { if (a) tone(620, a.currentTime, 0.1, 'triangle', 0.16); }, buy() { this.wake(); if (a) [784, 1175].forEach((f, i) => tone(f, a.currentTime + i * 0.08, 0.16, 'triangle', 0.15)); },
  };
})();

// ================================================================= peraturan permainan
const G = { mode: 'menu', t: 0, dist: 0, score: 0, coins: 0, lane: 1, x: 0, vx: 0, v: 0, energy: 0, boost: 0, magnet: 0, shield: 0, safe: 0, combo: 0, comboT: 0, theme: 0, nearN: 0, smashN: 0, row: 0, path: 1, prevPath: 1, gift: 0, roll: 0, spin: 0, lastLane: 0, dbl: 0, slow: 0, wait: 0, workAt: 0, copAt: 0, revived: false, banked: 0 };
const P = { st: 'off', t: 0, x: 0, z: 0, lane: 0, n: 0 }; // polis: off → call → enter → hunt → ram → (enter | off)
const B = { st: 'off', hp: 0, n: 0, x: 0, z: 0, lane: 1, cd: 0, t: 0, inv: 0 }; // bos: off → call → enter → fight → mati
const SLOW = 0.6, HARGA = 200; // kelajuan masa, harga sambung
const FLOW = 9, HIT_X = 1.72; // kelajuan trafik (m/s), lebar perlanggaran
let rows = [], uid = 0;
const cruise = (t) => (25 + 33 * (1 - Math.exp(-t / 95))) * CARS[viewing].speed, nosTime = () => NITRO(save.up.nitro) * CARS[viewing].nos;
function reset() {
  Object.assign(G, { t: 0, dist: 0, score: 0, coins: 0, lane: 1, x: laneX(1), vx: 0, v: 14, energy: 30, boost: 0, magnet: 0, shield: 0, safe: 0, combo: 0, comboT: 0, theme: 0, nearN: 0, smashN: 0, row: -95, path: 1, prevPath: 1, gift: 5, roll: 0, spin: 0, lastLane: 0, dead: 0, dbl: 0, slow: 0, wait: 0, workAt: 650, copAt: 2300, revived: false, banked: 0 });
  copOff(); bosOff(); G.bossAt = 5000; B.n = 0; toll.visible = false;
  rows = []; for (const c of pool) hide(c); for (const c of coins) c.on = false; for (const g of gifts) { g.on = false; g.g.visible = false; }
  rig.rotation.set(0, 0, 0); rig.position.set(G.x, 0, 0); setTheme(0, true);
}
const hide = (c) => { c.on = false; c.m.visible = c.s.visible = c.k.visible = false; };
function setTheme(i, snap) { G.theme = i; if (snap) { segs.forEach((s, k) => { s.g.position.z = SEG - k * SEG; dress(s, THEMES[i].set); }); for (const k in now) now[k].isColor ? now[k].set(THEMES[i][k]) : (now[k] = THEMES[i][k]); } }
/** Kerja jalan: satu lorong tepi ditutup, dengan halangan pegun lain. Diletakkan supaya tiba selepas baris trafik terakhir, dan satu lorong sentiasa selamat. */
function spawnWorks() {
  const v = cruise(G.t + 5), hard = clamp(G.t / 110, 0, 1), jeda = v * lerp(1.5, 1.05, hard), n = 3 + Math.floor(Math.random() * 3), shut = G.path < 2 ? 3 : 0;
  let z = -v * (-G.row / (v - FLOW) + 0.5);
  const put = (kind, l, zz) => { const c = pool.find((q) => !q.on); if (!c) return; Object.assign(c, { on: true, f: BLOCK[kind], still: true, toss: null, hit: 0, lane: l, x: laneX(l), z: zz, vz: 0, vx: 0, vy: 0, y: 0, fly: 0, turn: null, id: ++uid }); c.m.geometry = c.f.geo; c.m.rotation.set(0, 0, 0); c.m.visible = true; c.s.visible = !c.f.flat; c.s.scale.set(c.f.w * 1.2, 1, 1.4); };
  for (let i = 0; i < n; i++) {
    G.prevPath = G.path; const boleh = [G.path - 1, G.path, G.path + 1].filter((l) => l >= 0 && l < 4 && l !== shut); G.path = pick(boleh);
    put('pagar', shut, z); put('kon', shut, z - jeda * 0.5);
    const lain = [0, 1, 2, 3].filter((l) => l !== shut && l !== G.path); let l = lain.includes(G.prevPath) ? G.prevPath : pick(lain); put(Math.random() < 0.35 + hard * 0.25 ? 'pagar' : pick(['kon', 'lubang']), l, z);
    if (Math.random() < hard * 0.6) { l = lain.find((q) => q !== l); if (l !== undefined) put(pick(['lubang', 'kon']), l, z); }
    trail(laneX(G.prevPath), laneX(G.path), z, jeda * 0.8); z -= jeda;
  }
  trail(laneX(G.path), laneX(G.path), z - v, 30); G.wait = -z - 235; G.workAt = G.dist - z + 800 + Math.random() * 500;
}
function trail(a, b, z, len) { const cnt = Math.floor(len / 2.6); for (let i = 0; i < cnt; i++) { const c = coins.find((q) => !q.on); if (!c) break; const k = i / cnt; Object.assign(c, { on: true, x: lerp(a, b, smoothstep(k, 0.35, 0.75)), y: 0.85, z: z + len * (1 - k) + 2, got: 0 }); } }

// ---- polis: muncul dari belakang, memintas, kemudian brek di lorong pemain. Tiga cubaan.
function copOff() { P.st = 'off'; cop.visible = false; $('siren').classList.remove('on'); }
function copEnd(teks, mata) { copOff(); G.score += mata; toast(teks, '+' + num(mata)); G.row = -250; G.copAt = G.dist + 2600 + Math.random() * 1200; catat('cop'); }
function copStep(dt, play) {
  if (P.st === 'off') { if (play && G.dist > G.copAt && G.wait <= 0 && B.st === 'off' && G.dist < G.bossAt - 900) { P.st = 'call'; P.t = 0; P.n = 0; G.energy = Math.min(100, G.energy + 30); toast('Police chase!'); $('siren').classList.add('on'); } return; }
  const beat = Math.floor(P.t / 0.36); P.t += dt; if (play && Math.floor(P.t / 0.36) !== beat && (P.st !== 'call' || P.t < 2.5)) sound.siren(Math.floor(P.t / 0.36) % 2);
  if (!play) { P.z -= FLOW * dt; return; }
  const enter = () => { P.st = 'enter'; P.lane = G.lane === 0 ? 1 : G.lane === 3 ? 2 : G.lane + (Math.random() < 0.5 ? -1 : 1); P.x = laneX(P.lane); P.z = 15; cop.visible = true; };
  if (P.st === 'call') { if (!pool.some((c) => c.on && c.z < 4)) enter(); return; }
  if (P.st === 'enter') { const sekat = Math.abs(P.x - G.x) < 2.3; P.z = sekat && P.z > 5 ? Math.max(6.5, P.z - 16 * dt) : P.z - 17 * dt; if (sekat && P.z > 5) { P.lane = G.lane === 0 ? 1 : G.lane - 1; } if (P.z < -26) { P.st = 'hunt'; P.cd = 1.5 + Math.random() * 0.5; } }
  else if (P.st === 'hunt') { P.cd -= dt; if (P.cd > 0.6) P.lane = G.lane; if (P.cd <= 0) { P.st = 'ram'; P.near = false; } if (G.boost > 0) P.z += 16 * dt; }
  else if (P.st === 'ram') { P.z += (G.boost > 0 ? 40 : 27 + Math.min(8, G.t / 30)) * dt; if (P.z > 4 && !P.near) { P.near = true; G.nearN++; catat('near'); G.score += 200; G.energy = Math.min(100, G.energy + 22); toast('Near miss!', '+200'); sound.near(); } if (P.z > 15) { if (++P.n >= 3) return copEnd('Escaped!', 1000); enter(); } }
  P.x += clamp((laneX(P.lane) - P.x) * 6, -11, 11) * dt;
  if (P.st === 'enter' && Math.abs(P.z) < 5.5 && Math.abs(P.x - G.x) < 2.4 && G.boost <= 0) P.x = G.x + (P.x < G.x ? -2.4 : 2.4); // tolak ke tepi, bukan menembusi pemain
  if (Math.abs(P.z) < COPF.len / 2 + 1.95 && Math.abs(P.x - G.x) < HIT_X && (P.st !== 'enter' || G.boost > 0)) {
    const lontar = () => { const c = pool.find((q) => !q.on); if (c) { Object.assign(c, { on: true, f: COPF, still: false, toss: null, x: P.x, z: P.z, y: 0, turn: null, id: ++uid }); c.m.geometry = COPF.geo; c.m.rotation.set(0, 0, 0); c.m.visible = true; fling(c); } };
    if (G.boost > 0 || G.safe > 0 || G.shield) { if (!(G.boost > 0 || G.safe > 0)) { G.shield = 0; G.safe = 1.2; } lontar(); shake = 0.6; sound.smash(); G.smashN++; catat('smash'); trail(laneX(G.lane), laneX(G.lane), -70, 40); copEnd('Police smashed!', 2000); }
    else { shake = 1; lontar(); copOff(); die(); }
  }
}
// ---- bos setiap 5 km. Tewas apabila 10 gelombang tong dielak, atau lebih cepat jika dirempuh dengan nitro.
function bosOff() { B.st = 'off'; bos.visible = false; $('bos').hidden = true; }
const bosLuka = (n) => { B.hp = Math.max(0, B.hp - n); $('bos').style.setProperty('--w', B.hp + '%'); };
function bosTewas() {
  B.st = 'mati'; B.t = 0; B.n++; $('bos').hidden = true; const h = 100 * B.n; G.coins += h; G.score += 5000; catat('coin', h); shake = 1; sound.crash(); sound.power(); toast('Boss down!', '+' + h);
  for (let i = 0; i < 4; i++) burst(B.x + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, B.z + (Math.random() - 0.5) * 8, 34, i % 2 ? '#ffb040' : '#ff5a2a', 24);
  trail(laneX(G.lane), laneX(G.lane), Math.min(-60, B.z), 40); G.row = -250; G.bossAt = Math.floor(G.dist / 5000 + 1) * 5000; G.workAt = Math.max(G.workAt, G.dist + 600); G.copAt = Math.max(G.copAt, G.dist + 900);
}
/** Lontar satu gelombang tong. Lorong G.path dibiarkan kosong dan sentiasa bersebelahan dengan yang sebelumnya. */
function bosLontar() {
  G.prevPath = G.path; G.path = clamp(G.path + pick([-1, 0, 1]), 0, 3); const lain = [0, 1, 2, 3].filter((l) => l !== G.path).sort(() => Math.random() - 0.5); if (G.path !== G.prevPath) lain.sort((a, b) => (b === G.prevPath) - (a === G.prevPath));
  const n = 1 + (Math.random() < 0.65) + (B.n > 0 && Math.random() < 0.3);
  lain.slice(0, n).forEach((l) => { const c = pool.find((q) => !q.on); if (!c) return; Object.assign(c, { on: true, f: BLOCK.tong, still: true, hit: 0, lane: l, x: B.x, z: B.z + bosLen / 2, vz: 0, vx: 0, vy: 0, y: 2.6, fly: 0, turn: null, toss: { t: 0, x0: B.x }, id: ++uid }); c.m.geometry = c.f.geo; c.m.rotation.set(0, 0, 0); c.m.visible = c.s.visible = true; c.s.scale.set(2, 1, 1.6); });
  B.lane = lain[0]; if (Math.random() < 0.5) trail(laneX(G.path), laneX(G.path), B.z + bosLen / 2 - 6, 11); sound.bump();
}
function bosStep(dt, play) {
  if (B.st === 'off') { if (play && G.dist > G.bossAt && G.wait <= 0 && P.st === 'off') { B.st = 'call'; B.t = 0; toast('Road boss ahead!'); sound.siren(1); } return; }
  B.t += dt; B.inv = Math.max(0, B.inv - dt);
  if (B.st === 'mati') { B.z += G.go * 0.55; B.x += B.sisi * 6 * dt; bos.position.y = Math.max(0, Math.sin(Math.min(1, B.t) * Math.PI) * 2.6); bos.rotation.z -= B.sisi * dt * 1.6; if (B.z > 26 || B.t > 4) bosOff(); return; }
  if (!play) { B.z -= FLOW * dt; return; }
  const jauh = -clamp(G.v * 1.5, 48, 92) - bosLen / 2;
  if (B.st === 'call') { if (!pool.some((c) => c.on && c.z < 4)) { B.st = 'enter'; B.hp = 100; B.x = laneX(1.5); B.z = -230; B.lane = 1; B.cd = 0.8; G.path = G.prevPath = G.lane; bos.visible = true; bos.rotation.z = 0; bos.position.y = 0; $('bos').hidden = false; bosLuka(0); if (!B.n) toast('Dodge! Ram it with nitro'); } return; }
  if (B.st === 'enter') { B.z += 75 * dt; if (B.z >= jauh) B.st = 'fight'; }
  else {
    const kejar = G.boost > 0 && B.inv <= 0, had = Math.abs(B.x - G.x) < 3.3 ? 40 : -bosLen / 2 - 5; B.z = kejar ? Math.min(had, B.z + 62 * dt) : B.z + clamp(jauh - B.z, -60 * dt, 40 * dt);
    if (kejar && B.z > -bosLen / 2 - 2.4 && Math.abs(B.x - G.x) < 3.3) { B.inv = 1.2; B.z -= 3; shake = 0.9; sound.smash(); burst(G.x, 1.4, -3, 50, '#ffc060', 20); G.score += 1000; toast('Direct hit!', '+1,000'); G.boost = Math.min(G.boost, 0.25); G.smashN++; catat('smash'); bosLuka(40); G.path = G.prevPath = G.lane; for (const c of pool) if (c.on && c.f.kind === 'tong' && !c.fly) { c.toss = null; fling(c); } }
    B.cd -= dt; if (!kejar && B.hp > 0 && B.inv <= 0 && B.cd <= 0 && B.z < jauh + 6) { B.cd = Math.max(1.1, 1.5 - B.n * 0.08); bosLontar(); bosLuka(10); G.energy = Math.min(100, G.energy + 14); }
  }
  if (G.boost <= 0) B.x += clamp((laneX(clamp(B.lane, 0.15, 2.85)) - B.x) * 2.4, -5, 5) * dt;
  if (B.hp <= 0 && B.inv <= 0 && !pool.some((c) => c.on && c.f.kind === 'tong' && !c.fly && c.z < 2)) { B.sisi = B.x > 0 ? 1 : -1; bosTewas(); }
}
/** Satu baris trafik. Sekurang-kurangnya satu lorong (path) sentiasa kosong dan boleh dicapai dari baris sebelumnya. */
function spawnRow() {
  const rel = cruise(G.t + 5) - FLOW, hard = clamp(G.t / 110, 0, 1), secs = lerp(1.55, 0.92, hard) + Math.random() * 0.35, z = G.row;
  G.prevPath = G.path; const r = Math.random(); G.path = clamp(G.path + (r < 0.4 ? -1 : r < 0.8 ? 1 : 0), 0, 3);
  const free = [0, 1, 2, 3].filter((l) => l !== G.path).sort(() => Math.random() - 0.5), n = Math.random() < lerp(0.25, 0.75, hard) ? (Math.random() < hard * 0.55 ? 3 : 2) : 1, used = free.slice(0, n); if (Math.random() < 0.7 && !used.includes(G.prevPath) && G.prevPath !== G.path) used[0] = G.prevPath; // paksa pemain bergerak
  let long = 0;
  for (const l of new Set(used)) { const c = pool.find((q) => !q.on); if (!c) break; const q = Math.random(), kind = q < 0.6 ? 'sedan' : q < 0.8 ? 'van' : q < 0.92 ? 'lori' : 'bas', f = pick(FLEET[kind]); Object.assign(c, { on: true, f, still: false, lane: l, toss: null, x: laneX(l), z: z - f.len / 2 - Math.random() * 2, vz: 0, vx: 0, vy: 0, y: 0, fly: 0, turn: null, passed: false, id: ++uid }); long = Math.max(long, f.len); c.m.geometry = f.geo; c.m.rotation.set(0, 0, 0); c.m.visible = c.s.visible = true; c.s.scale.set(f.w * 1.5, 1, f.len * 1.25); }
  if (hard > 0.15 && Math.random() < 0.3 * hard) { const taken = new Set(used), c = pool.find((q) => q.on && q.id > uid - used.length && [q.lane - 1, q.lane + 1].some((l) => l >= 0 && l < 4 && l !== G.path && !taken.has(l))); if (c) c.turn = { to: [c.lane - 1, c.lane + 1].find((l) => l >= 0 && l < 4 && l !== G.path && !taken.has(l)), at: -rel * 1.5, t: 0 }; } // tukar lorong dengan lampu isyarat, tidak pernah ke lorong selamat
  const gap = rel * secs + long; rows.push({ z, end: z - long - 3, lane: G.path });
  if (Math.random() < 0.72) { const a = laneX(G.prevPath), b = laneX(G.path), len = Math.min(gap * 0.95, 30), cnt = Math.floor(len / 2.6); for (let i = 0; i < cnt; i++) { const c = coins.find((q) => !q.on); if (!c) break; const k = i / cnt; Object.assign(c, { on: true, x: lerp(a, b, smoothstep(k, 0.35, 0.75)), y: 0.85, z: z + gap * 0.0 + len * (1 - k) + 2, got: 0 }); } }
  else if (--G.gift <= 0) { const g = pick(gifts); if (!g.on) { Object.assign(g, { on: true, x: laneX(G.path), z: z + 6 }); g.g.visible = true; G.gift = 5; } }
  G.gift -= 0.5; G.row = z - gap;
}
function move(d) {
  if (G.mode !== 'play') return; const to = clamp(G.lane + d, 0, 3); if (to === G.lane) return;
  const ahead = pool.filter((c) => c.on && !c.fly && Math.abs(c.x - laneX(G.lane)) < 1.2 && c.z < 0).sort((a, b) => b.z - a.z)[0];
  if (ahead && G.boost <= 0) { const gap = (-ahead.z - ahead.f.len / 2 - 2.1) / (ahead.still ? G.v : G.v - FLOW); if (gap > 0 && gap < 0.62) { G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 4; G.nearN++; catat('near'); const p = 100 * G.combo; G.score += p; G.energy = Math.min(100, G.energy + 14); toast(G.combo > 1 ? `Near miss! x${G.combo}` : 'Near miss!', `+${p}`); sound.near(); } }
  G.lane = to; sound.swipe();
}
function boost() { if (G.mode !== 'play' || G.energy < 100 || G.boost > 0) return; G.boost = nosTime(); G.energy = 0; nosT = 0; catat('nitro'); sound.nitro(G.boost); toast('NITRO!'); }
function fling(c) { c.fly = 0.01; c.vx = (c.x - G.x >= 0 ? 1 : -1) * (7 + Math.random() * 8); c.vy = 9 + Math.random() * 5; c.vz = -G.v * 0.75; c.k.visible = c.s.visible = false; burst(c.x, 1, c.z + 1, 26, '#ffc060', 15); }
function die() { G.mode = 'dead'; G.dead = 0; G.impact = G.v; G.spin = (Math.random() < 0.5 ? -1 : 1) * 7; burst(G.x, 1, -2, 60, '#ffb040', 20); sound.crash(); $('fade').animate?.([{ opacity: 0.75 }, { opacity: 0 }], 350); }
let shake = 0;
function step(dt) {
  const play = G.mode === 'play'; if (G.mode === 'dead') { G.dead += dt; G.v = Math.max(0, G.v - G.impact * dt * 0.95); }
  if (play) { G.t += dt; const goal = cruise(G.t) * (G.boost > 0 ? 1.65 : 1); G.v += (goal - G.v) * Math.min(1, dt * (G.boost > 0 ? 3.5 : 1.6)); for (const k of ['boost', 'magnet', 'safe', 'comboT', 'dbl', 'slow']) { const was = G[k]; G[k] = Math.max(0, G[k] - dt); if (k === 'boost' && was > 0 && !G.boost) G.safe = 1.1; } if (G.boost <= 0) G.energy = Math.min(100, G.energy + dt * 1.6); }
  const go = G.v * dt, rel = (G.v - (play ? FLOW : Math.min(FLOW, G.v))) * dt; G.go = go; G.dist += go; if (play) { G.kmQ = (G.kmQ || 0) + go; if (G.kmQ > 100) { catat('dist', 100); G.kmQ -= 100; } } if (play) G.score += go * (G.boost > 0 ? 3 : 1) * BONUS(save.up.bonus);
  // kereta pemain
  const tx = laneX(G.lane), grip = CARS[viewing].grip, want = clamp((tx - G.x) * 11 * grip, -17 * grip, 17 * grip); if (play) { G.vx += (want - G.vx) * Math.min(1, dt * 22); G.x += G.vx * dt; } else if (G.mode === 'dead') { G.vx *= 1 - dt * 2; G.x = clamp(G.x + G.vx * dt, -6.3, 6.3); }
  // trafik
  for (const c of pool) if (c.on) {
    if (c.fly) { c.fly += dt; c.vy -= 26 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += go + c.vz * dt; if (c.y < 0) { c.y = 0; c.vy *= -0.35; } if (c.fly > 2.2 || c.z > 25) hide(c); continue; }
    c.z += c.still ? go : rel; if (c.toss) { const q = (c.toss.t = Math.min(1, c.toss.t + dt * 2.4)); c.x = lerp(c.toss.x0, laneX(c.lane), q); c.y = 2.6 * (1 - q) + Math.sin(q * Math.PI) * 1.6; if (q === 1) { c.y = 0; c.toss = null; } } if (c.turn && c.z > c.turn.at * 1.7 && c.turn.t < 1) { if (c.z > c.turn.at) { c.turn.t = Math.min(1, c.turn.t + dt * 1.6); c.x = lerp(laneX(c.lane), laneX(c.turn.to), smoothstep(c.turn.t, 0, 1)); } }
    const dz = Math.abs(c.z), dx = Math.abs(c.x - G.x);
    const kena = play && dz < c.f.len / 2 + 1.95 && dx < HIT_X;
    if (kena && c.f.soft) { if (!c.hit) { c.hit = 1; const kebal = G.boost > 0 || G.safe > 0; if (!c.f.flat) fling(c); if (!kebal || !c.f.flat) sound.bump(); if (!kebal) { shake = Math.max(shake, 0.6); G.energy = Math.max(0, G.energy - 20); G.combo = G.comboT = 0; if (c.f.flat) G.v *= 0.72; toast(c.f.flat ? 'Pothole!' : 'Cones hit!'); } } }
    else if (kena) { if (G.boost > 0 || G.safe > 0) { fling(c); G.smashN++; catat('smash'); G.score += 250; toast('Smash!', '+250'); sound.smash(); shake = 0.35; } else if (G.shield) { G.shield = 0; G.safe = 1.2; fling(c); toast('Shield broken'); sound.smash(); shake = 0.5; } else { shake = 1; fling(c); die(); } }
    if (c.z > 16) hide(c);
  }
  for (const c of coins) if (c.on) {
    c.z += go; const dx = G.x - c.x, dz = -c.z; if (play && G.magnet > 0 && dz < 26 && dz > -3) c.got = Math.min(1, c.got + dt * 3.2); if (c.got) { c.x += dx * Math.min(1, dt * 14 * c.got); c.z += dz * Math.min(1, dt * 7 * c.got); }
    if (play && Math.abs(G.x - c.x) < 1.35 && Math.abs(c.z) < 2.5) { c.on = false; const nilai = G.dbl > 0 ? 2 : 1; G.coins += nilai; catat('coin', nilai); G.score += 10; if (G.boost <= 0) G.energy = Math.min(100, G.energy + 1.5); burst(c.x, 1, -1.5, 3, '#ffd850', 5); sound.coin(); } else if (c.z > 9) c.on = false;
  }
  for (const g of gifts) if (g.on) { g.z += go; if (play && Math.abs(G.x - g.x) < 1.6 && Math.abs(g.z) < 2.6) { g.on = false; g.g.visible = false; if (g.kind === 'magnet') G.magnet = G.magnetMax = MAGNET(save.up.magnet); else if (g.kind === 'shield') G.shield = 1; else if (g.kind === 'dbl') G.dbl = 10; else G.slow = 3.6; catat('gift'); toast(POWER[g.kind].name); sound.power(); burst(g.x, 1, -1, 20, POWER[g.kind].col, 9); } else if (g.z > 9) { g.on = false; g.g.visible = false; } }
  for (const r of rows) { r.z += rel; r.end += rel; } while (rows[0] && rows[0].end > 3) rows.shift();
  if (G.wait > 0) { G.wait -= go; if (G.wait <= 0) G.row = -250; } else G.row += rel;
  copStep(dt, play); bosStep(dt, play);
  if (play) { let guard = 0; const lapang = () => G.wait <= 0 && P.st === 'off' && (B.st === 'off' || B.st === 'mati'); while (lapang() && G.row > -250 && guard++ < 12) { if (G.dist > G.workAt && G.row < -200) spawnWorks(); else spawnRow(); } }
  const kerja = pool.find((c) => c.on && c.still && c.f.kind === 'pagar' && !c.fly); if (play && kerja && kerja.z > -120 && !G.warned) { G.warned = true; toast('Roadworks!'); } else if (!kerja) G.warned = false;
  const hingga = 1400 - (G.dist % 1400); if (toll.visible) { toll.position.z += go; if (toll.position.z > 24) toll.visible = false; } else if (play && B.st === 'off' && hingga < 300 && hingga > 200) { toll.visible = true; toll.position.z = -hingga; }
  const th = Math.floor(G.dist / 1400) % THEMES.length; if (play && th !== G.theme) { setTheme(th); toast(THEMES[th].name); }
  for (const s of segs) { s.g.position.z += go; if (s.g.position.z > SEG + 14) { s.g.position.z -= SEG * segs.length; dress(s, THEMES[G.theme].set); } }
}

// ================================================================= lukisan setiap bingkai
const mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), one = V(1, 1, 1), zero = V(0, 0, 0), pv = V(0, 0, 0), look = V(0, 1, -8), eye = V(0, 5, 10); let clock = 0;
function draw(dt) {
  clock += dt; const T = THEMES[G.theme], k = Math.min(1, dt * 0.7), menu = G.mode === 'menu';
  for (const q of ['top', 'hor', 'left', 'right', 'sun', 'hemi']) now[q].lerp(tmp.set(T[q]), k); for (const q of ['sunI', 'hemiI', 'env', 'lamp', 'rain']) now[q] += (T[q] - now[q]) * k;
  scene.fog.color.copy(now.hor); sun.color.copy(now.sun); sun.intensity = now.sunI; hemi.color.copy(now.hemi); hemi.intensity = now.hemiI; scene.environmentIntensity = now.env; towerMat.emissiveIntensity = 0.25 + now.lamp * 1.5; sky.material.uniforms.k.value = 1 - now.lamp * now.lamp; lampMat.color.setScalar(0.75 + now.lamp * 0.35);
  scene.fog.far = 300 - now.rain * 80; rain.visible = now.rain > 0.02; rainU.uT.value = clock % 160; rainU.uD.value = (rainU.uD.value + (G.go || 0)) % 60; rainU.uA.value = now.rain; rain.position.x = G.x * 0.8; sound.rain(G.mode === 'play' ? now.rain : 0);
  if (bos.visible) { bos.position.x = B.x; bos.position.z = B.z; if (B.st !== 'mati') { bos.position.y = Math.abs(Math.sin(clock * 9)) * 0.04; bos.rotation.y = clamp((laneX(B.lane) - B.x) * -0.02, -0.06, 0.06); } }
  if (cop.visible) { cop.position.set(P.x, 0, P.z); cop.rotation.y = clamp((laneX(P.lane) - P.x) * -0.05, -0.15, 0.15); const kunci = P.st === 'hunt' && P.cd < 0.6; copLamp.forEach((m, i) => (m.visible = kunci || Math.floor(clock * 4) % 2 === i)); }
  roadTex.offset.y = (roadTex.offset.y + (G.go || 0) / 24) % 1;
  curveU.value.set(Math.sin(G.dist / 330) * 0.0011 + Math.sin(G.dist / 137) * 0.0005, -0.00035 + Math.sin(G.dist / 260) * 0.00045);
  // kereta
  const dead = G.mode === 'dead' || G.mode === 'over'; rig.position.x = G.x;
  if (dead) { G.roll += dt; rig.rotation.y += G.spin * dt * clamp(G.v / Math.max(1, G.impact), 0, 1); rig.position.y = Math.max(0, Math.sin(Math.min(1, G.dead * 1.6) * Math.PI) * 1.1); rig.rotation.z = Math.sin(Math.min(1, G.dead * 1.4) * Math.PI) * 0.35 * Math.sign(G.spin); }
  else { rig.position.y = Math.sin(clock * 31) * 0.004 * (G.v / 30); rig.rotation.set(G.squat = (G.squat || 0) + ((G.boost > 0 ? 0.034 + 0.02 * Math.exp(-nosT * 3) : 0) - (G.squat || 0)) * Math.min(1, dt * 7), menu ? clock * 0.45 + 2.1 : -G.vx * 0.021, menu ? 0 : G.vx * 0.0045); }
  const roll = (G.go || 0) / 0.35; for (const w of cur.wheels) { const u = w.userData; u.spin.rotation.z -= roll * u.side; if (u.front) w.rotation.y = (u.side < 0 ? Math.PI : 0) - G.vx * 0.018; }
  shade.position.x = G.x; shade.rotation.y = rig.rotation.y; shieldBall.visible = !!G.shield && !dead; if (G.safe > 0 && !G.boost) cur.car.visible = Math.floor(clock * 14) % 2 === 0; else cur.car.visible = true;
  nitroFx(dt);
  for (const c of pool) if (c.on) { c.m.position.set(c.x, c.y, c.z); if (c.fly) { c.m.rotation.x -= dt * 7; c.m.rotation.y += dt * 3 * Math.sign(c.vx); } else { c.s.position.set(c.x, 0.03, c.z); const tu = c.turn, on = tu && tu.t < 1 && c.z > tu.at * 1.7; c.m.rotation.y = tu && tu.t > 0 && tu.t < 1 ? (c.lane - tu.to) * 0.12 : 0; c.k.visible = !!on && Math.floor(clock * 6) % 2 === 0; if (on) c.k.position.set(c.x + (tu.to - c.lane) * (c.f.w / 2 - 0.05), 0.95, c.z + c.f.len / 2 + 0.06); } }
  coinMesh.material.emissive.set(G.dbl > 0 ? '#ff8a00' : '#a85a00'); coins.forEach((c, i) => { eu.set(0, clock * 4 + c.z * 0.12, 0); mx.compose(pv.set(c.x, c.y + Math.sin(clock * 5 + c.z * 0.4) * 0.08, c.z), qt.setFromEuler(eu), c.on ? one : zero); coinMesh.setMatrixAt(i, mx); }); coinMesh.instanceMatrix.needsUpdate = true;
  for (const g of gifts) if (g.on) { g.g.position.set(g.x, 1.15 + Math.sin(clock * 4) * 0.12, g.z); g.core.rotation.y = clock * 2.6; }
  streak.visible = mutu.kilat && (G.boost > 0 || (G.v > 48 && G.mode === 'play')); if (streak.visible) { streaks.forEach((s, i) => { s.z += G.v * dt * 1.6; if (s.z > 12) s.z -= 100; mx.makeTranslation(s.x + G.x * 0.5, s.y, s.z); streak.setMatrixAt(i, mx); }); streak.instanceMatrix.needsUpdate = true; streak.material.opacity = G.boost > 0 ? 0.2 : 0.1; }
  sparks.forEach((s, i) => { if (s.t <= 0) return; s.t -= dt; s.v.y -= 18 * dt; sparkPos[i * 3] += s.v.x * dt; sparkPos[i * 3 + 1] = s.t > 0 ? Math.max(0.05, sparkPos[i * 3 + 1] + s.v.y * dt) : -99; sparkPos[i * 3 + 2] += (s.v.z + G.v * 0.3) * dt; }); sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true;
  // kamera
  shake = Math.max(0, shake - dt * 1.8); const wide = clamp((camera.aspect - 0.5) / 1.2, 0, 1), sh = save.set.shake ? shake * shake * 0.5 + (menu ? 0 : nosP * 0.022) : 0, e = Math.min(1, dt * (menu ? 3 : 7));
  if (menu) { eye.lerp(pv.set(0.6, 2.3, lerp(11.6, 7.6, wide)), e); look.lerp(pv.set(0, lerp(-0.95 - clamp((1.95 - 1 / camera.aspect) * 2.4, 0, 0.9), 0.1, wide), 0), e); } else { eye.lerp(pv.set(G.x * 0.82, lerp(4.5, 3.5, wide), lerp(9.8, 7.6, wide) + (G.boost > 0 ? 1.1 : 0)), e); look.lerp(pv.set(G.x * 0.86, 0.9, -8), e); }
  camera.position.set(eye.x + (Math.random() - 0.5) * sh, eye.y + (Math.random() - 0.5) * sh, eye.z); camera.lookAt(look); const fov = (menu ? 46 : 58 + clamp(G.v - 25, 0, 60) * 0.22 + (G.boost > 0 ? 7 : 0)) - wide * 6; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * e; camera.updateProjectionMatrix(); } sky.position.copy(camera.position);
  renderer.render(scene, camera);
}
const tmp = new THREE.Color();

// ================================================================= skrin dan kawalan
const show = (id) => { for (const s of ['hud', 'menu', 'over', 'paused', 'panel']) $(s).hidden = s !== id && !(s === 'hud' && id === 'paused'); };
let toastT = 0; function toast(a, b = '') { const t = $('toast'); t.textContent = b ? `${a} ${b}` : a; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); }
let old = {}; const put = (id, v) => { if (old[id] !== v) { old[id] = v; $(id).textContent = v; } };
const IKON = { magnet: '<path d="M5 3v9a7 7 0 0 0 14 0V3h-5v9a2 2 0 0 1-4 0V3z"/>', shield: '<path d="M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z"/>', dbl: '<circle cx="9" cy="9" r="6.500"/><path d="M17.200 8.500a6.500 6.500 0 1 1-8.700 8.700 8.500 8.500 0 0 0 8.700-8.700z"/>', slow: '<path d="M5 2h14v4l-5 6 5 6v4H5v-4l5-6-5-6z"/>', combo: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>' };
const kuasa = () => [G.magnet > 0 && ['magnet', 'Magnet', G.magnet / (G.magnetMax || 7)], G.shield && ['shield', 'Shield', 1], G.dbl > 0 && ['dbl', 'Coins 2x', G.dbl / 10], G.slow > 0 && ['slow', 'Slow motion', G.slow / 3.6], G.comboT > 0 && G.combo > 1 && ['combo', 'Combo', G.comboT / 4]].filter(Boolean);
const put2 = (id, v, f, set) => { const k = set + v; if (old[id] !== k) { old[id] = k; f(); } };
function hud() { put('score', num(G.score)); put('dist', num(G.dist) + ' m'); put('coins', num(G.coins)); put('kmh', String(Math.round(G.v * 4.2))); const n = Math.round(G.boost > 0 ? (G.boost / nosTime()) * 100 : G.energy); if (old.n !== n) { old.n = n; $('nitro').style.setProperty('--n', n); $('nitro').classList.toggle('full', n >= 100 && G.boost <= 0); } const c = kuasa(), p = c.map((q) => q[0] + (q[0] === 'combo' ? G.combo : '')).join(); if (old.p !== p) { old.p = p; $('power').innerHTML = c.map(([k, n]) => `<span class="${k}" role="img" aria-label="${n}"><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[k] || ''}</svg>${k === 'combo' ? `<b>x${G.combo}</b>` : ''}<i></i></span>`).join(''); } c.forEach(([, , f], i) => { const w = Math.round(clamp(f, 0, 1) * 50) * 2; put2('w' + i, w, () => $('power').children[i].style.setProperty('--w', w + '%'), p); }); }
function start() { sound.wake(); reset(); G.mode = 'play'; show('hud'); eye.set(G.x, 2.6, 6); toast(save.best ? 'Go!' : 'Swipe to dodge'); }
function finish() { G.mode = 'over'; const trial = !save.cars.includes(viewing), s = Math.floor(G.score), best = !trial && s > save.best; if (!trial) { save.coins += G.coins - G.banked; G.banked = G.coins; } if (best) save.best = s; store(); garage(); $('overT').textContent = best ? 'New record!' : 'Crashed!'; $('total').textContent = num(s); $('sum').innerHTML = [['Distance', num(G.dist) + ' m'], ['Coins', trial ? 'Test drive only' : '+' + num(G.coins)], ['Near misses', G.nearN], ['Smashes', G.smashN], ['Best', num(save.best)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('revive').hidden = trial || G.revived || save.coins < HARGA; $('revive').innerHTML = `Continue <i class="dot"></i>${HARGA}`; if (adaPapan && best && save.nama) hantarSkor(save.nama, save.best, CARS[viewing].name).catch(() => {}); show('over'); }
/** Sambung pusingan sekali sahaja dengan membayar syiling. */
function revive() {
  if (G.mode !== 'over' || G.revived || save.coins < HARGA || !save.cars.includes(viewing)) return; save.coins -= HARGA; store(); sound.wake();
  for (const c of pool) hide(c); rows = []; copOff(); if (B.st !== 'off') { bosOff(); G.bossAt = G.dist + 1000; } G.lane = clamp(Math.round(G.x / LANE + 1.5), 0, 3); Object.assign(G, { mode: 'count', count: KIRA, revived: true, dead: 0, vx: 0, v: 18, safe: 2.6, boost: 0, slow: 0, combo: 0, comboT: 0, energy: Math.max(50, G.energy), row: -120, wait: 0, path: G.lane, prevPath: G.lane, workAt: G.dist + 700, copAt: Math.max(G.copAt, G.dist + 900), spin: 0, roll: 0 });
  last = performance.now(); show('hud');
}
// ---- panel: misi, papan skor, cara pasang
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let kembali = 'menu'; const panel = (tajuk, isi) => { const asal = { menu: 'menu', over: 'over', pause: 'paused' }[G.mode]; if (!asal) return; if ($('panel').hidden) kembali = asal; $('pB').onclick = $('pB').oninput = null; $('pB').scrollTop = 0; $('pT').textContent = tajuk; $('pB').innerHTML = isi; show('panel'); };
$('tutup').onclick = () => { garage(); show(kembali); };
$('misi').onclick = () => panel("Today's missions", semak(save).map((m, i) => `<div class="misi${m.siap ? ' siap' : ''}"><span>${teksMisi(m)}</span><b>${m.siap ? 'Done' : `<i class="dot"></i>${HADIAH[i]}`}</b><i class="bar" style="--w:${Math.round((m.n / m.had) * 100)}%"></i><small>${num(m.n)} / ${num(m.had)}</small></div>`).join('') + '<p>New missions every day. Rewards go straight to your garage.</p>');
// ---- ganjaran harian: naik setiap hari berturut-turut, kitaran 7 hari
const HARIAN = [50, 75, 100, 150, 200, 300, 500];
const statusHarian = () => { const m = save.masuk || { hari: '', kali: 0 }, d = new Date(), semalam = hariIni(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)), ini = hariIni(d); return { boleh: m.hari < ini, kali: m.hari === semalam || m.hari >= ini ? m.kali : 0 }; };
const harian = () => {
  const { boleh, kali } = statusHarian(), ke = boleh ? kali % 7 : (kali - 1) % 7, hari = boleh ? kali + 1 : kali;
  panel('Daily reward', `<p>${boleh ? (kali ? `${hari} days in a row. Keep it going!` : 'Come back every day for bigger rewards.') : `Claimed! Come back tomorrow for ${HARIAN[kali % 7]} coins.`}</p><div id="harian7">${HARIAN.map((h, i) => `<div class="${i < ke || (!boleh && i === ke) ? 'dah' : i === ke ? 'kini' : ''}"><small>Day ${i + 1}</small><i class="dot"></i><b>${h}</b></div>`).join('')}</div>${boleh ? `<button class="go" id="ambil">Claim <i class="dot"></i>${HARIAN[ke]}</button>` : ''}`);
  if (boleh) $('ambil').onclick = () => { if (!statusHarian().boleh) return; save.coins += HARIAN[ke]; save.masuk = { hari: hariIni(), kali: kali + 1 }; store(); sound.buy(); garage(); harian(); };
};
$('harian').onclick = harian;
const tawarHarian = () => { if (statusHarian().boleh && (save.best || save.coins)) harian(); }; // pemain baharu melihatnya selepas pusingan pertama
// ---- semua kereta
$('semua').onclick = () => { panel('Garage', `<div id="grid">${CARS.map((c, i) => { const ada = save.cars.includes(i); return `<button data-i="${i}" aria-pressed="${i === viewing}" class="${ada ? '' : 'kunci'}"><img src="icons/cars/${i}.webp" alt="" width="200" height="130"><b>${c.name}</b><small>${ada ? 'Owned' : `<svg viewBox="0 0 24 24" aria-label="Locked"><path d="M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zm3 0h6V7a3 3 0 0 0-6 0z"/></svg><i class="dot"></i>${num(c.cost)}`}</small></button>`; }).join('')}</div>`); $('pB').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; browse(+b.dataset.i - viewing); show('menu'); }; };
// ---- tetapan
const grafik = () => { mutu = MUTU[save.set.q] || MUTU.auto; ratio = Math.min(devicePixelRatio || 1, mutu.nisbah); renderer.setPixelRatio(ratio); resize(); rainGeo.setDrawRange(0, mutu.hujan * 2); nosLight.visible = mutu.cahaya; kilau(); };
const guna = () => { const c = document.documentElement.classList; c.toggle('besar', save.set.big); c.toggle('kiri', save.set.left); sound.volume(); };
const tetapan = () => { const S = save.set, gelang = (k, n) => `<label class="tetap"><span>${n}</span><output>${S[k]}%</output><input type="range" min="0" max="100" step="5" value="${S[k]}" data-k="${k}"></label>`, suis = (k, n, v) => `<label class="tetap suis"><span>${n}</span><input type="checkbox" role="switch" data-k="${k}" ${v ? 'checked' : ''}></label>`;
  const pilih = () => `<div class="tetap mutu" role="group" aria-label="Graphics quality"><span>Graphics</span><div>${Object.keys(MUTU).map((k) => `<button data-q="${k}" aria-pressed="${k === S.q}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>`;
  panel('Settings', pilih() + suis('sound', 'Sound', !save.mute) + gelang('music', 'Music') + gelang('fx', 'Sound effects') + suis('big', 'Larger text', S.big) + suis('left', 'Nitro button on the left', S.left) + suis('shake', 'Screen shake', S.shake));
  $('pB').onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; S.q = b.dataset.q; store(); grafik(); for (const q of b.parentNode.children) q.setAttribute('aria-pressed', String(q === b)); };
  $('pB').oninput = (e) => { const t = e.target, k = t.dataset.k; if (!k) return; if (k === 'sound') { save.mute = !t.checked; if (t.checked) sound.wake(); } else if (t.type === 'range') { S[k] = +t.value; t.previousElementSibling.textContent = t.value + '%'; } else S[k] = t.checked; store(); guna(); if (k === 'fx') { sound.wake(); sound.tick(); } }; };
$('tetapan').onclick = $('tetapan2').onclick = tetapan;
async function papan() {
  panel('Leaderboard', '<p>Loading…</p>'); const borang = `<form id="borang"><label for="nama">Nickname (not your full name)</label><div class="row"><input id="nama" maxlength="12" autocomplete="off" value="${esc(save.nama || '')}"><button>${save.nama ? 'Change' : 'Join'}</button></div><p id="status" role="status"></p></form>`;
  let isi; try { const l = await senaraiTeratas(); isi = l.length ? `<ol>${l.map((r) => `<li${r.id === idSaya() ? ' class="saya"' : ''}><span>${esc(r.nama)}<small>${esc(r.kereta)}</small></span><b>${num(r.skor)}</b></li>`).join('')}</ol>` : '<p>No scores yet. Be the first!</p>'; } catch { isi = '<p>Could not reach the leaderboard. Check your internet and try again.</p>'; }
  if ($('panel').hidden || $('pT').textContent !== 'Leaderboard') return; $('pB').innerHTML = isi + borang;
  $('borang').onsubmit = async (e) => { e.preventDefault(); const n = bersihNama($('nama').value), st = $('status'); if (!n) return (st.textContent = 'Enter a name first.'); save.nama = n; store(); if (!save.best) return (st.textContent = 'Name saved. Your score is sent after your first record.'); st.textContent = 'Sending…'; try { await hantarSkor(n, save.best, CARS[save.car].name); papan(); } catch { st.textContent = 'Could not send. Try again.'; } };
}
$('papan').hidden = $('papan2').hidden = !adaPapan; $('papan').onclick = $('papan2').onclick = papan;
// ---- pasang pada telefon
const terpasang = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let tawaran = null;
$('pasang').hidden = terpasang || !ios; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); tawaran = e; $('pasang').hidden = false; }); addEventListener('appinstalled', () => ($('pasang').hidden = true));
$('pasang').onclick = async () => { if (tawaran) { const t = tawaran; tawaran = null; t.prompt(); await t.userChoice; $('pasang').hidden = true; } else panel('Install Speed', '<p>1. Open this page in Safari.</p><p>2. Tap the Share button.</p><p>3. Choose "Add to Home Screen".</p><p>After opening it once online, you can play Speed offline.</p>'); };
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
function toMenu() { G.mode = 'menu'; $('count').hidden = true; reset(); G.x = 0; G.v = 0; garage(); show('menu'); tawarHarian(); }
const KIRA = 2.09; // tiga kiraan, 0.7 saat setiap satu
function pause(on) { if (on && (G.mode === 'play' || G.mode === 'count')) { store(); G.mode = 'pause'; $('count').hidden = true; show('paused'); } else if (!on && G.mode === 'pause') { sound.wake(); G.mode = 'count'; G.count = KIRA; show('hud'); last = performance.now(); } }
function kiraan(dt) { const n = Math.ceil(G.count / 0.7), el = $('count'); if (el.hidden || el.textContent !== String(n)) { el.textContent = n; el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; sound.tick(); } G.count -= dt; if (G.count <= 0) { el.hidden = true; G.mode = 'play'; toast('Go!'); } }
$('play').onclick = $('again').onclick = start; $('home').onclick = toMenu; $('revive').onclick = revive; $('quit').onclick = () => { if (save.cars.includes(viewing)) { save.coins += G.coins - G.banked; G.banked = G.coins; } store(); toMenu(); }; $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false);
$('nitro').addEventListener('pointerdown', (e) => { e.stopPropagation(); boost(); }); $('nitro').onclick = (e) => { if (!e.detail) boost(); };
document.querySelectorAll('.mute').forEach((b) => (b.onclick = () => { save.mute = !save.mute; if (!save.mute) sound.wake(); store(); garage(); }));
let px = null, py = 0, up = false;
addEventListener('pointerdown', (e) => { if (e.target.closest('button,.card')) return; px = e.clientX; py = e.clientY; up = false; });
addEventListener('pointermove', (e) => { if (px === null) return; if (G.mode === 'menu') { if (Math.abs(e.clientX - px) > 50) { browse(e.clientX < px ? 1 : -1); px = null; } return; } const dx = e.clientX - px, dy = e.clientY - py, th = 30; if (Math.abs(dx) > th && Math.abs(dx) > Math.abs(dy)) { move(Math.sign(dx)); px = e.clientX + Math.sign(dx) * 14; py = e.clientY; } else if (!up && dy < -55 && -dy > Math.abs(dx) * 1.4) { up = true; boost(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => (px = null));
addEventListener('keydown', (e) => { if (e.repeat || e.target.closest?.('input') || !$('panel').hidden) return; const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') G.mode === 'menu' ? browse(-1) : move(-1); else if (k === 'arrowright' || k === 'd') G.mode === 'menu' ? browse(1) : move(1); else if ((k === 'arrowup' || k === ' ' || k === 'w') && G.mode === 'play') { e.preventDefault(); boost(); } else if (k === 'escape' || k === 'p') pause(G.mode !== 'pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }); document.addEventListener('touchmove', (e) => { if (!e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();

let last = performance.now(), slow = 0;
function frame(t) {
  const raw = (t - last) / 1000; last = t; let dt = clamp(raw, 0, 0.05), sim = G.mode === 'dead' ? dt * (G.dead < 0.35 ? 0.35 : 1) : G.slow > 0 ? dt * SLOW : dt; G.go = 0; if (G.mode === 'count') { kiraan(clamp(raw, 0, 0.1)); hud(); }
  if (G.mode === 'play' || G.mode === 'dead') { let go = 0; for (let n = Math.ceil(sim / 0.017), i = 0; i < n; i++) { step(sim / n); go += G.go; } G.go = go; hud(); if (G.mode === 'dead' && G.dead > 1.5) finish(); }
  sound.engine(G.v, G.mode === 'play'); sound.music(G.mode === 'play'); if (G.mode !== 'pause') draw(dt);
  if (raw > 0.024 && raw < 0.1 && G.mode === 'play') { if (++slow > 50 && ratio > 1 && mutu === MUTU.auto) { ratio = Math.max(1, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); slow = 0; } } else slow = Math.max(0, slow - 0.5); // turunkan resolusi jika telefon tidak sempat
}
guna(); grafik(); viewing = CARS[save.car] && save.cars.includes(save.car) ? save.car : 0; seat(viewing); reset(); toMenu(); draw(0.05); window.ready = true; $('play').disabled = false; renderer.setAnimationLoop(frame);
if (location.search.includes('debug')) window.dbg = { B, bos, grafik, statusHarian, harian, hariIni, frame, pause, P, FLEET, BLOCK, THEMES, toll, spawnWorks, revive, finish, hud, papan, now, coins, CARS, garageCars, browse, look, eye, camera, rig, cruise, G, step, move, boost, start, rows: () => rows, pool, renderer, reset, draw, laneX, save, frameOff: () => renderer.setAnimationLoop(null), gifts };
