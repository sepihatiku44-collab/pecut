// Kereta yang sedang dipilih oleh pemain.
import { Mesh } from 'three';
import { baiki } from './rosak.ts';
import { CARS } from './senarai.ts';
import { buildHyper } from './hyper.ts';
import { buildPoligon } from './pembina.ts';
import { setPipes } from '../paparan/kesan.ts';
import { rig, scene } from '../paparan/pemapar.ts';
import { MUTU, kereta, papar } from '../teras/keadaan.ts';
import type { Kereta } from '../teras/jenis.ts';
import { save } from '../teras/simpanan.ts';
import { PAINT } from '../ui/garaj.ts';

export const garageCars: Kereta[] = [];
/** Alat ganti semasa setiap model dibina. */
const dibina: string[] = [];
scene.add(rig);
export const kilau = () => {
  if (papar.cur) kereta().paint.clearcoat = papar.mutu === MUTU.low ? 0 : 1;
};
export function seat(i: number) {
  const D = CARS[i],
    kunci = JSON.stringify(save.alat);
  if (garageCars[i] && dibina[i] !== kunci) {
    // alat ganti bertukar: buang model lama dan bina semula
    baiki();
    if (papar.cur === garageCars[i]) {
      rig.remove(garageCars[i].car);
      papar.cur = null;
    }
    garageCars[i].car.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    garageCars[i].paint.dispose();
    delete garageCars[i];
  }
  dibina[i] = kunci;
  const n = (garageCars[i] ??= D.badan === 'hyper' ? buildHyper(D, save.alat.rim) : buildPoligon(D, save.alat));
  if (n !== papar.cur) {
    baiki();
    if (papar.cur) rig.remove(kereta().car);
    papar.cur = n;
    rig.add(kereta().car);
  }
  kilau();
  setPipes();
  paintCar();
}
const tintOf = () => PAINT[save.paint][1] || CARS[papar.viewing].col;
function paintCar() {
  kereta().paint.color.set(tintOf());
}
