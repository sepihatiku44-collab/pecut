// Bantuan membina geometri dan tekstur.
import * as THREE from 'three';
import type { Geo } from '../teras/jenis.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const canvasTex = (
  w: number,
  h: number,
  draw: (x: CanvasRenderingContext2D, w: number, h: number) => void,
  rep = false,
) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const radial = (stops: [number, string][]) =>
  canvasTex(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** Kumpul bentuk berwarna, kemudian cantum menjadi satu geometri. */
export function brush() {
  const parts: Geo[] = [],
    put = (g: Geo, col: string): Geo => {
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute('uv');
      const c = new THREE.Color(col),
        n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      parts.push(g);
      return g;
    };
  return {
    put,
    box: (w: number, h: number, d: number, x: number, y: number, z: number, col: string, ry = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      return put(g, col);
    },
    /** Tambah geometri yang sudah berwarna dan tidak berindeks. */
    siap: (g: Geo) => parts.push(g),
    /** Kosong bermakna geometri tanpa bucu. */
    done: (): Geo => (parts.length ? mergeGeometries(parts) : new THREE.BufferGeometry()),
  };
}
export type Berus = ReturnType<typeof brush>;
/** Jalur Gemilang menghadap kamera; (x, y) ialah penjuru kiri atas. */
export function flag(b: Berus, x: number, y: number, z: number, w: number) {
  const h = w / 2,
    j = h / 14,
    cw = w / 2,
    cy = y - j * 4;
  for (let i = 0; i < 14; i++) b.box(w, j, 0.03, x + w / 2, y - j * (i + 0.5), z, i % 2 ? '#ffffff' : '#cc0001');
  b.box(cw, j * 8, 0.05, x + cw / 2, cy, z, '#010066');
  const r = j * 2.9,
    bulan = new THREE.Shape();
  bulan.absarc(0, 0, r, 0.62, Math.PI * 2 - 0.62, false);
  bulan.absarc(r * 0.24, 0, r * 0.83, Math.PI * 2 - 0.78, 0.78, true);
  const m = new THREE.ShapeGeometry(bulan, 10);
  m.translate(x + cw * 0.4, cy, z + 0.035);
  b.put(m, '#ffcc00');
  const bintang = new THREE.Shape();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + Math.PI / 2,
      q = i % 2 ? r * 0.36 : r * 0.78;
    bintang[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  const t = new THREE.ShapeGeometry(bintang);
  t.translate(x + cw * 0.66, cy, z + 0.035);
  b.put(t, '#ffcc00');
}
export function palm(b: Berus, x: number, z: number, h: number) {
  for (let i = 0; i < 4; i++)
    b.box(0.42 - i * 0.05, h / 4 + 0.1, 0.42 - i * 0.05, x + i * i * 0.09, h / 8 + (i * h) / 4, z, i % 2 ? '#9a7448' : '#86633c');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283,
      g = new THREE.ConeGeometry(0.55, 3.4, 4);
    g.scale(1, 1, 0.3);
    g.translate(0, 1.6, 0);
    g.rotateX(1.95);
    g.rotateY(a);
    g.translate(x + 0.8, h, z);
    b.put(g, i % 2 ? '#2f9a55' : '#46b862');
  }
}
