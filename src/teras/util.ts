// Bantuan kecil yang digunakan di semua tempat.
import * as THREE from 'three';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const { clamp, lerp, smoothstep } = THREE.MathUtils;
/** Elemen mengikut id. Ralat segera jika id salah, bukan senyap. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Elemen #${id} tiada`);
  return e as T;
};
/** Elemen terdekat yang ditekan dan sepadan dengan pemilih. */
export const dekat = (e: Event, pemilih: string) => (e.target instanceof Element ? e.target.closest<HTMLElement>(pemilih) : null);
/** Object.assign yang menyemak nama dan jenis medan. */
export const atur = <T extends object>(o: T, v: Partial<T>): T => Object.assign(o, v);

export const pick = <T>(a: readonly T[], r = Math.random): T => a[Math.floor(r() * a.length)];
export const LANE = 3.2;
export const laneX = (l: number) => (l - 1.5) * LANE;
export const num = (n: number) => Math.floor(n).toLocaleString('en-MY');
const ENTITI: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (t: unknown) => String(t).replace(/[&<>"]/g, (c) => ENTITI[c]);
