// Getaran telefon. Tidak disokong oleh Safari iPhone; di situ ia tidak berbuat apa-apa.
import { save } from './simpanan.ts';
export const adaGetar = typeof navigator !== 'undefined' && 'vibrate' in navigator;
export const getar = (corak: number | number[]) => {
  if (adaGetar && save.set.getar) navigator.vibrate(corak);
};
