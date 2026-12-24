// Lukis banyak salinan satu bentuk dengan satu arahan sahaja (instancing).
import * as THREE from 'three';
import type { Geo } from '../teras/jenis.ts';
import { scene } from './pemapar.ts';

/** Setiap bingkai: mula(), tambah() bagi setiap salinan, kemudian siap(). */
export class Ramai {
  readonly mesh: THREE.InstancedMesh<Geo, THREE.Material>;
  private n = 0;
  private readonly had: number;
  constructor(geo: Geo, mat: THREE.Material, had: number, susunan = 0) {
    this.had = had;
    this.mesh = new THREE.InstancedMesh(geo, mat, had);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; // dunia dilengkungkan oleh pelorek, jadi kotak sempadan tidak tepat
    this.mesh.renderOrder = susunan;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  mula() {
    this.n = 0;
  }
  tambah(m: THREE.Matrix4) {
    if (this.n < this.had) this.mesh.setMatrixAt(this.n++, m);
  }
  siap() {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
