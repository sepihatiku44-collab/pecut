// Kerosakan: bampar kemik, bonet terangkat dan lampu depan padam selepas langgar.
import * as THREE from 'three';
import type { Geo } from '../teras/jenis.ts';
import { papar } from '../teras/keadaan.ts';
import { clamp } from '../teras/util.ts';
import { glowMat } from './bina.ts';

let asal: { mesh: THREE.Mesh; geo: Geo }[] = [];
export function rosakkan() {
  if (!papar.cur || asal.length) return;
  const q = papar.clock % 6;
  for (const m of papar.cur.car.children) {
    if (!(m instanceof THREE.Mesh)) continue;
    const lama = m.geometry as Geo,
      g = lama.clone(),
      p = g.attributes.position,
      c = g.attributes.color,
      n = g.attributes.normal,
      kena = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      if (x < 0.5) continue;
      const d = clamp((x - 1.05) / 1.15, 0, 1) ** 1.6,
        // gelombang perlahan, supaya tampalan bergerak bersama badan di bawahnya
        a = Math.sin(z * 4.7 + q) * Math.cos(y * 6 + q * 2),
        bonet =
          Math.max(0, 1 - Math.abs(x - 1.25) / 0.75) * clamp((y - 0.62) / 0.15, 0, 1) * (1 - Math.min(1, Math.abs(z) / 0.8) ** 2);
      p.setXYZ(i, x - d * (0.24 + 0.2 * a), y + bonet * 0.12 + d * 0.05 * a, z * (1 - d * 0.06) + d * 0.06 * Math.sin(y * 9 + q));
      kena.add(Math.floor(i / 3));
      if (m.material === glowMat && x > 1) c.setXYZ(i, 0.03, 0.03, 0.04);
    }
    const [A, B, C] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const t of kena) {
      A.fromBufferAttribute(p, t * 3);
      B.fromBufferAttribute(p, t * 3 + 1).sub(A);
      C.fromBufferAttribute(p, t * 3 + 2).sub(A);
      B.cross(C);
      if (B.lengthSq() < 1e-14) continue;
      B.normalize();
      for (let k = 0; k < 3; k++) n.setXYZ(t * 3 + k, B.x, B.y, B.z);
    }
    asal.push({ mesh: m, geo: lama });
    m.geometry = g;
  }
}
export function baiki() {
  for (const { mesh, geo } of asal) {
    mesh.geometry.dispose();
    mesh.geometry = geo;
  }
  asal = [];
}
