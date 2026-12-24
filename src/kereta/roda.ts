// Roda poligon: tayar bersegi dengan bunga, rim berjejari, cakera brek. Dikongsi oleh semua kereta.
import * as THREE from 'three';
import type { Geo, Rim } from '../teras/jenis.ts';
import { V } from '../teras/util.ts';
import { type Bahagian, tinted } from './bina.ts';

const asal = new THREE.Matrix4();
/** Geometri satu roda berjejari R dan selebar w, muka luar ke +z, berpusat pada asal. */
export function rodaPoligon(R: number, w: number, rim: Rim, segi = 24): Geo {
  const l: Bahagian[] = [],
    h = w / 2,
    q = R * 0.76, // jejari rim
    put = (g: Geo, c: string) => {
      const rata = g.index ? g.toNonIndexed() : g;
      rata.computeVertexNormals();
      l.push([rata, { color: new THREE.Color(c) }, asal]);
    },
    larik = (p: number[][], c: string, n = segi) =>
      put(
        new THREE.LatheGeometry(
          p.map(([r, z]) => new THREE.Vector2(r, z)),
          n,
        ).rotateX(Math.PI / 2),
        c,
      ),
    warna = rim.col ?? '#a4abb3';
  larik(
    [
      [q - 0.01, -h],
      [R - 0.022, -h],
      [R, -h + 0.03],
      [R, -0.012],
      [R - 0.01, -0.008],
      [R - 0.01, 0.008],
      [R, 0.012],
      [R, h - 0.03],
      [R - 0.022, h],
      [q + 0.012, h + 0.004],
      [q, h - 0.008],
    ],
    '#17181a',
  );
  larik(
    [
      [q + 0.004, h],
      [q - 0.014, h + 0.002],
      [q - 0.022, h - 0.02],
      [q - 0.03, h - 0.13],
    ],
    rim.bibir ?? warna,
  );
  larik(
    [
      [q - 0.03, h - 0.13],
      [0.02, h - 0.14],
    ],
    '#0d0e10',
    16,
  );
  larik(
    [
      [q * 0.8, h - 0.1],
      [q * 0.8, h - 0.085],
      [q * 0.4, h - 0.085],
      [q * 0.36, h - 0.07],
      [0, h - 0.07],
    ],
    '#8f959b',
    18,
  );
  const bongkah = (a0: number, a1: number, r0: number, r1: number, b0: number, b1: number, z0: number, z1: number) => {
    // jejari: muka hadapan lebih sempit daripada tapak supaya tepinya menangkap cahaya
    const p: THREE.Vector3[] = [];
    for (const [a, r, b, z] of [
      [a0, r0, b0, z0],
      [a1, r1, b1, z1],
    ])
      for (const [s, dz, k] of [
        [-1, -0.035, 1],
        [1, -0.035, 1],
        [1, 0, 0.62],
        [-1, 0, 0.62],
      ])
        p.push(V(Math.cos(a) * r - Math.sin(a) * b * s * k, Math.sin(a) * r + Math.cos(a) * b * s * k, z + dz));
    const g = new THREE.BufferGeometry().setFromPoints(p);
    g.setIndex([3, 2, 6, 3, 6, 7, 2, 1, 5, 2, 5, 6, 0, 3, 7, 0, 7, 4]);
    put(g, warna);
  };
  for (let i = 0; i < rim.n; i++) {
    const a = (i / rim.n) * Math.PI * 2 + Math.PI / 2,
      p = rim.pusing ?? 0;
    for (const s of rim.kembar ? [-1, 1] : [0])
      bongkah(a, a + p + (s * Math.PI * 0.42) / rim.n, 0.035, q - 0.016, rim.hab, rim.tepi, h - 0.028, h - 0.012);
  }
  larik(
    [
      [0.058, h - 0.05],
      [0.052, h - 0.02],
      [0.03, h - 0.012],
      [0, h - 0.012],
    ],
    '#26292d',
    10,
  );
  return tinted(l, new THREE.Group());
}
