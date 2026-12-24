// Bahan yang dikongsi oleh trafik, polis, bos dan barang.
import * as THREE from 'three';
import { std } from '../kereta/bina.ts';
import { radial } from './bentuk.ts';
import { bend } from './pemapar.ts';

export const carMat = bend(std({ vertexColors: true, roughness: 0.42, metalness: 0.15 }));
export const blobTex = radial([
  [0, 'rgba(10,4,20,.85)'],
  [0.55, 'rgba(10,4,20,.6)'],
  [1, 'rgba(10,4,20,0)'],
]);
export const blobMat = bend(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
export const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
