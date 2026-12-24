// Bina kereta pemain daripada kerangka poligon (rupa.ts), kemudian pasang roda.
import * as THREE from 'three';
import type { Kereta, SpecKereta } from '../teras/jenis.ts';
import { V } from '../teras/util.ts';
import { kabin } from './bahagian.ts';
import { glowMat, mixMat, wheelMat } from './bina.ts';
import { Badan } from './poligon.ts';
import { rodaPoligon } from './roda.ts';
import { RUPA } from './rupa.ts';

export function buildPoligon(D: SpecKereta): Kereta {
  const car = new THREE.Group(),
    wheels: THREE.Group[] = [],
    { rupa: r, hias } = RUPA[D.badan as keyof typeof RUPA],
    b = new Badan(r),
    paint = new THREE.MeshPhysicalMaterial({
      color: D.col,
      metalness: 0.45,
      roughness: 0.36,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
    glass = new THREE.MeshPhysicalMaterial({ color: '#0b1014', roughness: 0.2, envMapIntensity: 0.6 });
  kabin(b, r);
  hias(b, D);
  // angkup brek
  for (const [x, R, w] of [r.depan, r.belakang]) {
    const z = b.f.lebar(x) - w * 0.5;
    b.kotak('mix', '#d8232f', [x - R * 0.62, x - R * 0.4], [R * 0.75, R * 1.4], [z - 0.02, z + 0.025]);
  }
  for (const [y, z, k] of D.pipes)
    if (z >= 0 && !r.elektrik) {
      const e = b.hujung(r.ekor, z, y).x,
        c = (R: number, x: number) =>
          Array.from({ length: 10 }, (_, i) => V(x, y + Math.sin((i / 10) * 6.2832) * R, z + Math.cos((i / 10) * 6.2832) * R));
      const [R, L] = [0.056 * k, 0.05];
      const [a, d, s] = [c(R, e + 0.06), c(R, e - L), c(R * 0.8, e - L)];
      for (let i = 0; i < 10; i++) {
        const j = (i + 1) % 10;
        if (!z && a[i].z + a[j].z < -1e-6) continue; // separuh lagi datang daripada cermin
        const n = V(0, (a[i].y + a[j].y) / 2 - y, (a[i].z + a[j].z) / 2 - z).normalize();
        b.k.poli('mix', '#c3c8ce', [a[i], a[j], d[j], d[i]], n);
        b.k.poli('mix', '#8d9298', [d[i], d[j], s[j], s[i]], V(-1, 0, 0));
        b.k.poli('mix', '#050506', [s[i], s[j], V(e - L + 0.03, y, z)], V(-1, 0, 0));
      }
    }
  b.k.cermin();
  for (const [k, m] of [
    ['paint', paint],
    ['glass', glass],
    ['mix', mixMat],
    ['glow', glowMat],
  ] as const) {
    const o = new THREE.Mesh(b.k.geo(k), m);
    o.castShadow = k !== 'glow';
    o.receiveShadow = true;
    car.add(o);
  }
  for (const [x, R, w] of [r.depan, r.belakang]) {
    const geo = rodaPoligon(R, w, D.rim);
    for (const s of [1, -1]) {
      const g = new THREE.Group(),
        spin = new THREE.Mesh(geo, wheelMat);
      spin.castShadow = true;
      g.position.set(x, R, s * (b.f.lebar(x) + 0.004 - w / 2));
      if (s < 0) g.rotation.y = Math.PI;
      g.add(spin);
      g.userData = { spin, side: s, front: x > 0 };
      wheels.push(g);
      car.add(g);
    }
  }
  car.rotation.y = Math.PI / 2; // hadapan kereta kini -z
  return { car, wheels, paint, pipes: D.pipes.map(([y, z, q]) => [z, y, -r.ekor + 0.12, q]) };
}
