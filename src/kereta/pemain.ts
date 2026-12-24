// Kereta yang sedang dipilih oleh pemain.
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
scene.add(rig);
export const kilau = () => {
  if (papar.cur) kereta().paint.clearcoat = papar.mutu === MUTU.low ? 0 : 1;
};
export function seat(i: number) {
  const D = CARS[i],
    n = (garageCars[i] ??= D.badan === 'hyper' ? buildHyper(D) : buildPoligon(D));
  if (n !== papar.cur) {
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
