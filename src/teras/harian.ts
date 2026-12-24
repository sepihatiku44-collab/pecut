// Kiraan ganjaran harian: naik setiap hari berturut-turut, kitaran 7 hari.
import { hariIni } from './misi.ts';

export const HARIAN = [50, 75, 100, 150, 200, 300, 500];
/** boleh = ada ganjaran untuk dituntut; kali = bilangan hari berturut-turut yang sudah dituntut. */
export function kiraHarian(masuk: { hari: string; kali: number } | undefined, d = new Date()): { boleh: boolean; kali: number } {
  const m = masuk ?? { hari: '', kali: 0 },
    semalam = hariIni(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)),
    ini = hariIni(d);
  return { boleh: m.hari < ini, kali: m.hari === semalam || m.hari >= ini ? m.kali : 0 };
}
