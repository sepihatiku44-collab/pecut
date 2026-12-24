// Potret kereta pemain di atas latar lut sinar, untuk kad kongsi.
import * as THREE from 'three';
import { kereta, papar } from '../teras/keadaan.ts';
import { renderer, resize, rig, scene } from './pemapar.ts';

export function potret(w: number, h: number): HTMLCanvasElement {
  const adegan = new THREE.Scene(),
    kamera = new THREE.PerspectiveCamera(27, w / h, 0.1, 50),
    cahaya = new THREE.DirectionalLight('#fff1dc', 2.6),
    k = kereta().car,
    nampak = k.visible,
    c = document.createElement('canvas');
  adegan.environment = scene.environment;
  adegan.environmentIntensity = 0.8;
  cahaya.position.set(-5, 10, -8);
  adegan.add(cahaya, new THREE.HemisphereLight('#cfe0ff', '#4a4450', 0.9), k);
  k.visible = true;
  kamera.position.set(-3.9, 2, -5.2);
  kamera.lookAt(0.18, 0.62, -0.13);
  c.width = w;
  c.height = h;
  // pemapar tidak lut sinar: lukis di atas hitam dan putih, kemudian kira lut sinarnya
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  const ambil = (warna: string) => {
    adegan.background = new THREE.Color(warna);
    renderer.render(adegan, kamera);
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.drawImage(renderer.domElement, 0, 0);
    return x.getImageData(0, 0, w, h);
  };
  const [hitam, putih] = [ambil('#000000'), ambil('#ffffff')],
    latar = putih.data[1] - hitam.data[1] || 1;
  for (let i = 0; i < hitam.data.length; i += 4) {
    const a = 1 - Math.min(1, Math.max(0, (putih.data[i + 1] - hitam.data[i + 1]) / latar));
    for (let q = 0; q < 3; q++) hitam.data[i + q] = a > 0.01 ? Math.min(255, hitam.data[i + q] / a) : 0;
    hitam.data[i + 3] = a * 255;
  }
  c.getContext('2d')!.putImageData(hitam, 0, 0);
  k.visible = nampak;
  rig.add(k);
  renderer.setPixelRatio(papar.ratio);
  resize();
  return c;
}
