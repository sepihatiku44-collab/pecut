// Gabungkan simpanan telefon ini dengan simpanan akaun. Tiada kereta, alat atau rekod yang hilang.
import type { JenisAlat, NaikTaraf, Simpanan } from './jenis.ts';

const satu = (a: number[], b: number[]) => [...new Set([...a, ...b])].sort((x, y) => x - y);
/** Syiling diambil yang lebih banyak, bukan dijumlahkan, supaya log masuk berulang tidak menggandakannya. */
export function gabung(sini: Simpanan, awan: Simpanan): Simpanan {
  const o: Simpanan = {
    ...awan,
    // tetapan bunyi dan grafik milik telefon, bukan akaun
    set: sini.set,
    mute: sini.mute,
    coins: Math.max(sini.coins, awan.coins),
    best: Math.max(sini.best, awan.best),
    bestMasa: Math.max(sini.bestMasa, awan.bestMasa),
    bestDrift: Math.max(sini.bestDrift, awan.bestDrift),
    bestTouge: Math.max(sini.bestTouge, awan.bestTouge),
    own: satu(sini.own, awan.own),
    cars: satu(sini.cars, awan.cars),
    tutor: sini.tutor || awan.tutor,
    nama: awan.nama ?? sini.nama,
  };
  o.up = { ...awan.up };
  for (const k of Object.keys(o.up) as NaikTaraf[]) o.up[k] = Math.max(sini.up[k] ?? 0, awan.up[k] ?? 0);
  o.milik = { ...awan.milik };
  for (const k of Object.keys(o.milik) as JenisAlat[]) o.milik[k] = satu(sini.milik[k] ?? [0], awan.milik[k] ?? [0]);
  // ganjaran harian dan misi: yang paling baharu, supaya tidak boleh dituntut dua kali
  if ((sini.masuk?.hari ?? '') > (awan.masuk?.hari ?? '')) o.masuk = sini.masuk;
  if ((sini.misi?.hari ?? '') >= (awan.misi?.hari ?? '')) o.misi = sini.misi;
  if (!awan.cabaran || (sini.cabaran && [sini.cabaran.hari, sini.cabaran.skor] > [awan.cabaran.hari, awan.cabaran.skor]))
    o.cabaran = sini.cabaran;
  return o;
}
/** Simpanan mana yang dipakai: ubah = telefon ini ada perubahan yang belum dihantar. */
export const pilih = (sini: Simpanan, awan: Simpanan, versiSini: number, versiAwan: number, ubah: boolean): Simpanan =>
  versiSini === versiAwan ? sini : ubah || !versiSini ? gabung(sini, awan) : { ...awan, set: sini.set, mute: sini.mute };
