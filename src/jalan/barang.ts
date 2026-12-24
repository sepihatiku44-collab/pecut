// Syiling dan kuasa di atas jalan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from '../kereta/bina.ts';
import { carMat } from '../paparan/bahan.ts';
import { brush } from '../paparan/bentuk.ts';
import { bend, scene } from '../paparan/pemapar.ts';
import type { JenisKuasa, Syiling } from '../teras/jenis.ts';
import { atur, lerp, smoothstep } from '../teras/util.ts';

const COINS = 90;
const coinGeo = (() => {
  const g = new THREE.CylinderGeometry(0.46, 0.46, 0.13, 18),
    h = new THREE.CylinderGeometry(0.3, 0.3, 0.17, 5);
  g.rotateX(Math.PI / 2);
  h.rotateX(Math.PI / 2);
  return mergeGeometries([g, h]);
})();
export const coinMesh = new THREE.InstancedMesh(
  coinGeo,
  bend(std({ color: '#ffc21f', metalness: 0.75, roughness: 0.25, emissive: '#a85a00', emissiveIntensity: 0.55 })),
  COINS,
);
coinMesh.frustumCulled = false;
scene.add(coinMesh);
export const coins: Syiling[] = Array.from({ length: COINS }, () => ({ on: false, x: 0, y: 0, z: 0, got: 0 }));
export const POWER: Record<JenisKuasa, { name: string; col: string }> = {
  magnet: { name: 'Magnet', col: '#ff4f6d' },
  shield: { name: 'Shield', col: '#38d6e8' },
  dbl: { name: 'Coins 2x', col: '#ffd23a' },
  slow: { name: 'Slow motion', col: '#a77bff' },
};
export const gifts = (Object.keys(POWER) as JenisKuasa[]).map((k) => {
  const p = POWER[k],
    g = new THREE.Group(),
    glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12),
      bend(new THREE.MeshBasicMaterial({ color: p.col, transparent: true, opacity: 0.32, depthWrite: false })),
    ),
    b = brush();
  if (k === 'magnet') {
    const t = new THREE.TorusGeometry(0.38, 0.15, 8, 14, Math.PI);
    b.put(t, '#ff2f4f');
    for (const s of [-1, 1]) {
      b.box(0.3, 0.32, 0.3, s * 0.38, -0.16, 0, '#ff2f4f');
      b.box(0.3, 0.18, 0.3, s * 0.38, -0.4, 0, '#ffffff');
    }
  } else if (k === 'dbl') {
    for (const [x, y, z, c] of [
      [-0.17, 0.12, -0.12, '#ffb800'],
      [0.17, -0.1, 0.12, '#ffe066'],
    ] as const) {
      const o = new THREE.CylinderGeometry(0.42, 0.42, 0.13, 18),
        q = new THREE.CylinderGeometry(0.25, 0.25, 0.17, 5);
      for (const g of [o, q]) {
        g.rotateX(Math.PI / 2);
        g.translate(x, y, z);
      }
      b.put(o, c);
      b.put(q, '#c9820f');
    }
  } else if (k === 'slow') {
    for (const s of [-1, 1]) {
      const c = new THREE.ConeGeometry(0.34, 0.5, 12);
      if (s > 0) c.rotateX(Math.PI);
      c.translate(0, s * 0.24, 0);
      b.put(c, s > 0 ? '#e9dcff' : '#ffd98a');
      const p = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14);
      p.translate(0, s * 0.53, 0);
      b.put(p, '#7a4be0');
    }
  } else {
    const s = new THREE.Shape();
    s.moveTo(0, 0.55);
    s.lineTo(0.48, 0.36);
    s.quadraticCurveTo(0.46, -0.3, 0, -0.58);
    s.quadraticCurveTo(-0.46, -0.3, -0.48, 0.36);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
    e.translate(0, 0, -0.08);
    b.put(e, '#5fe9f7');
  }
  const core = new THREE.Mesh(b.done(), carMat);
  g.add(core, glow);
  g.visible = false;
  g.traverse((o) => (o.frustumCulled = false));
  scene.add(g);
  return { g, core, kind: k, on: false, x: 0, z: 0 };
});
export function trail(a: number, b: number, z: number, len: number) {
  const cnt = Math.floor(len / 2.6);
  for (let i = 0; i < cnt; i++) {
    const c = coins.find((q) => !q.on);
    if (!c) break;
    const k = i / cnt;
    atur(c, { on: true, x: lerp(a, b, smoothstep(k, 0.35, 0.75)), y: 0.85, z: z + len * (1 - k) + 2, got: 0 });
  }
}
