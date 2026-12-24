// Bahan dan bantuan yang dikongsi oleh semua pembina kereta.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Geo } from '../teras/jenis.ts';

/** Satu bentuk berwarna yang menunggu untuk dicantum: geometri, warna dan kedudukannya. */
export type Bahagian = [geo: Geo, warna: { color: THREE.Color }, kedudukan: THREE.Matrix4];
/** Empat bahan sebuah kereta: cat, kaca, campuran (warna verteks) dan cahaya. */
export type Zon = 'paint' | 'glass' | 'mix' | 'glow';
export const ZON: Zon[] = ['paint', 'glass', 'mix', 'glow'];
export type Bekas = Record<Zon, Bahagian[]>;
export const bekasKosong = (): Bekas => ({ paint: [], glass: [], mix: [], glow: [] });

/** Cantum banyak mesh menjadi satu geometri berwarna verteks: kurang draw call pada telefon. */
export function tinted(list: Bahagian[], root: THREE.Object3D): Geo {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  return mergeGeometries(
    list.map(([geo, mat, mx]) => {
      const g: Geo = geo.index ? geo.toNonIndexed() : geo.clone(),
        n = g.attributes.position.count,
        c = mat.color,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.clearGroups();
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      g.applyMatrix4(inv.clone().multiply(mx));
      return g;
    }),
  );
}
export const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
export const mixMat = std({ vertexColors: true, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
export const wheelMat = std({ vertexColors: true, roughness: 0.4, metalness: 0.55, side: THREE.DoubleSide });
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
