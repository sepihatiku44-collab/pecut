// Alat ganti yang boleh dibeli. Nombor 0 ialah bentuk asal kereta. Simpanan merujuk nombor, jadi tambah di hujung sahaja.
import type { JenisAlat, Rim } from './jenis.ts';

export const RIM: { nama: string; harga: number; rim?: Rim }[] = [
  { nama: 'Stock', harga: 0 },
  { nama: 'Star', harga: 250, rim: { n: 5, hab: 0.05, tepi: 0.036, col: '#d9b13b', bibir: '#f0dc9a' } },
  { nama: 'Mesh', harga: 350, rim: { n: 10, hab: 0.018, tepi: 0.013, kembar: true, col: '#d5dae0' } },
  { nama: 'Turbine', harga: 500, rim: { n: 9, hab: 0.026, tepi: 0.036, pusing: 0.55, col: '#3b4047', bibir: '#ff4f6d' } },
  { nama: 'Ice', harga: 700, rim: { n: 6, hab: 0.055, tepi: 0.075, col: '#eef3f6', bibir: '#38d6e8' } },
];
export const SAYAP: { nama: string; harga: number }[] = [
  { nama: 'Stock', harga: 0 },
  { nama: 'None', harga: 0 },
  { nama: 'Ducktail', harga: 300 },
  { nama: 'GT wing', harga: 500 },
  { nama: 'Biplane', harga: 800 },
];
export const JALUR: { nama: string; harga: number; warna?: string; gaya?: 'kembar' | 'tengah' | 'sisi' }[] = [
  { nama: 'Stock', harga: 0 },
  { nama: 'None', harga: 0 },
  { nama: 'Twin white', harga: 200, warna: '#f2f1ec', gaya: 'kembar' },
  { nama: 'Twin black', harga: 200, warna: '#15171a', gaya: 'kembar' },
  { nama: 'Red centre', harga: 300, warna: '#d8232f', gaya: 'tengah' },
  { nama: 'Side flash', harga: 400, warna: '#38d6e8', gaya: 'sisi' },
];
export const ALAT: Record<JenisAlat, { tajuk: string; senarai: { nama: string; harga: number }[] }> = {
  rim: { tajuk: 'Rims', senarai: RIM },
  sayap: { tajuk: 'Wing', senarai: SAYAP },
  jalur: { tajuk: 'Stripes', senarai: JALUR },
};
