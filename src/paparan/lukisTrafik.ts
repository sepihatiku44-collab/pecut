// Lukis kolam trafik: kenderaan dan halangan dikumpulkan mengikut bentuk, bayang dan lampu isyarat masing-masing sekali lukis.
import * as THREE from 'three';
import { pool } from '../jalan/trafik.ts';
import type { Bentuk } from '../teras/jenis.ts';
import { papar } from '../teras/keadaan.ts';
import { blobGeo, blobMat, carMat } from './bahan.ts';
import { tambahCahaya } from './neon.ts';
import { bend } from './pemapar.ts';
import { Ramai } from './ramai.ts';

const had = pool.length,
  badan = new Map<Bentuk, Ramai>(),
  bayang = new Ramai(blobGeo, blobMat, had, -1),
  isyaratMat = bend(new THREE.MeshBasicMaterial({ color: '#ffab1a', toneMapped: false })),
  isyarat = new Ramai(new THREE.BoxGeometry(0.34, 0.24, 0.12), isyaratMat, had);
tambahCahaya(isyaratMat);
const mx = new THREE.Matrix4(),
  qt = new THREE.Quaternion(),
  eu = new THREE.Euler(),
  kedudukan = new THREE.Vector3(),
  skala = new THREE.Vector3(),
  satu = new THREE.Vector3(1, 1, 1),
  lurus = new THREE.Quaternion();

export function lukisTrafik(dt: number) {
  for (const r of badan.values()) r.mula();
  bayang.mula();
  isyarat.mula();
  const kelip = Math.floor(papar.clock * 6) % 2 === 0;
  for (const c of pool) {
    if (!c.on) continue;
    if (c.fly) {
      c.rx -= dt * 7;
      c.ry += dt * 3 * Math.sign(c.vx);
    } else {
      const t = c.turn;
      c.ry = t && t.t > 0 && t.t < 1 ? (c.lane - t.to) * 0.12 : 0;
      if (!c.f.flat) bayang.tambah(mx.compose(kedudukan.set(c.x, 0.03, c.z), lurus, skala.set(c.bw, 1, c.bl)));
      if (kelip && t && t.t < 1 && c.z > t.at * 1.7)
        isyarat.tambah(mx.makeTranslation(c.x + (t.to - c.lane) * (c.f.w / 2 - 0.05), 0.95, c.z + c.f.len / 2 + 0.06));
    }
    let r = badan.get(c.f);
    if (!r) badan.set(c.f, (r = new Ramai(c.f.geo, carMat, had)));
    r.tambah(mx.compose(kedudukan.set(c.x, c.y, c.z), qt.setFromEuler(eu.set(c.rx, c.ry, 0)), satu));
  }
  for (const r of badan.values()) r.siap();
  bayang.siap();
  isyarat.siap();
}
