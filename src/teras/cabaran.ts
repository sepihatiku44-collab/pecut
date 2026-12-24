// Cabaran harian: hari dikira ikut waktu Malaysia, sama seperti pangkalan data.
import { cap } from './acak.ts';

export const hariCabaran = (d = new Date()) => new Date(d.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
/** Kereta yang dipandu oleh semua pemain pada hari itu. */
export const keretaCabaran = (hari: string, bilangan: number) => {
  // giliran tetap: setiap kereta muncul sekali sebelum berulang (5 perdana dengan 13 kereta)
  const n = Math.round(Date.parse(hari) / 86400_000);
  return (((n * 5) % bilangan) + bilangan) % bilangan;
};
export const bijiCabaran = (hari: string) => cap('speed' + hari);
