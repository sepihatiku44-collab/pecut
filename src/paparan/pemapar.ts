// Pemapar Three.js, kamera, tahap grafik dan lengkungan dunia.
import * as THREE from 'three';
import type { Simpanan } from '../teras/jenis.ts';
import { papar } from '../teras/keadaan.ts';

// antialias hanya boleh dipilih semasa mula
const mutuAwal = (() => {
  try {
    return (JSON.parse(localStorage.getItem('pecut-v1') ?? 'null') as Partial<Simpanan> | null)?.set?.q;
  } catch {
    return '';
  }
})();
export const renderer = new THREE.WebGLRenderer({ antialias: mutuAwal !== 'low', powerPreference: 'high-performance' });
renderer.setPixelRatio(papar.ratio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.prepend(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 700);
export const kabus = new THREE.Fog('#ff9466', 60, 300);
scene.fog = kabus;
/** Semua bahan dunia melengkung bersama, jadi jalan lurus kelihatan membelok dan beralun. */
export const curveU = { value: new THREE.Vector2(0, -0.0004) };
/** Bahan yang sudah dilengkungkan oleh bend(). */
export const dilengkung = new WeakSet<THREE.Material>();
export const bend = <T extends THREE.Material>(m: T): T => {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r);
    s.uniforms.uCurve = curveU;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uCurve;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n{ float d = max(0., -mvPosition.z - 14.); mvPosition.xy += uCurve * d * d; gl_Position = projectionMatrix * mvPosition; }',
      );
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => 'bend' + key;
  dilengkung.add(m);
  return m;
};
export const rig = new THREE.Group();
{
  // pantulan studio untuk cat kereta
  const s = new THREE.Scene(),
    box = (w: number, h: number, d: number, x: number, y: number, z: number, k: number, c: string) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }),
      );
      m.position.set(x, y, z);
      s.add(m);
    };
  s.background = new THREE.Color('#5a5a78');
  box(40, 1, 40, 0, -6, 0, 1, '#23222c');
  box(2, 0.1, 16, 0, 9, 0, 12, '#ffffff');
  for (const x of [-7, 7]) box(0.8, 0.1, 16, x, 7, 0, 8, '#ffffff');
  box(24, 3, 0.1, 0, 3, -14, 3.5, '#ffd0a0');
  box(24, 3, 0.1, 0, 4, 14, 2.5, '#c0d8ff');
  box(0.1, 2, 18, 13, 3, 0, 3, '#ffe6cc');
  box(0.1, 2, 18, -13, 3, 0, 3, '#cfe0ff');
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.015, 0.1, 60).texture;
}
export const resize = () => {
  const w = innerWidth,
    h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();
