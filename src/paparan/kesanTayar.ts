// Kesan tayar di atas jalan semasa drift: satu arahan lukis untuk semua jalur.
import * as THREE from 'three';
import { D, G } from '../teras/keadaan.ts';
import { bend, scene } from './pemapar.ts';

const N = 150,
  L = 0.95;
const mesh = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.27, L * 1.15).rotateX(-Math.PI / 2),
  bend(new THREE.MeshBasicMaterial({ color: '#0b0910', transparent: true, opacity: 0.42, depthWrite: false })),
  N,
);
mesh.frustumCulled = false;
mesh.visible = false;
mesh.renderOrder = -2;
scene.add(mesh);
const jalur = Array.from({ length: N }, () => ({ x: 0, z: 99, r: 0 }));
let di = 0,
  jarak = 0;
const mx = new THREE.Matrix4();
export function lukisTayar() {
  const drift = G.jenis === 'drift' || G.jenis === 'touge';
  if (!drift && !mesh.visible) return;
  let ada = false;
  for (const j of jalur) {
    j.z += G.go;
    if (j.z < 14) ada = true;
  }
  if (drift && G.mode === 'play' && Math.abs(D.sudut) > 0.2) {
    jarak += G.go;
    while (jarak > L) {
      jarak -= L;
      const [s, c] = [Math.sin(D.sudut), Math.cos(D.sudut)];
      for (const q of [-0.82, 0.82])
        jalur[di++ % N] = { x: G.x + q * c - 1.3 * s, z: 1.3 * c + q * s + jarak, r: -Math.atan2(G.vx, Math.max(8, G.v)) };
      ada = true;
    }
  }
  jalur.forEach((j, i) =>
    mesh.setMatrixAt(i, j.z < 14 ? mx.makeRotationY(j.r).setPosition(j.x, 0.035, j.z) : mx.makeScale(0, 0, 0)),
  );
  mesh.instanceMatrix.needsUpdate = true;
  mesh.visible = ada;
}
