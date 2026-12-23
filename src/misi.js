// Misi harian: tiga misi (mudah, sederhana, sukar) yang sama untuk semua pemain pada hari yang sama.
const JENIS = {
  near: { teks: (n) => `Nyaris ${n} kali`, had: [12, 25, 45] },
  smash: { teks: (n) => `Rempuh ${n} kenderaan`, had: [5, 12, 22] },
  coin: { teks: (n) => `Kutip ${n} syiling`, had: [150, 350, 700] },
  dist: { teks: (n) => `Pandu ${n / 1000} km`, had: [4000, 9000, 16000] },
  nitro: { teks: (n) => `Guna nitro ${n} kali`, had: [3, 7, 12] },
  gift: { teks: (n) => `Ambil ${n} kuasa`, had: [3, 6, 10] },
  cop: { teks: (n) => `Lepas daripada polis ${n} kali`, had: [1, 2, 4] },
};
export const HADIAH = [100, 200, 400];

export const hariIni = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function buatMisi(hari) {
  let s = 7; for (const c of hari) s = (s * 31 + c.charCodeAt(0)) % 2147483647;
  const acak = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, baki = Object.keys(JENIS); acak(); acak();
  return HADIAH.map((_, tahap) => { const [k] = baki.splice(Math.floor(acak() * baki.length), 1); return { k, had: JENIS[k].had[tahap], n: 0, siap: false }; });
}

/** Pastikan simpanan memegang misi hari ini. */
export function semak(save) { const h = hariIni(); if (save.misi?.hari !== h || !Array.isArray(save.misi.senarai)) save.misi = { hari: h, senarai: buatMisi(h) }; return save.misi.senarai; }

/** Tambah kemajuan. Pulangkan jumlah hadiah jika ada misi yang baru siap. */
export function kira(save, k, n = 1) {
  let hadiah = 0;
  save.misi.senarai.forEach((m, i) => { if (m.k !== k || m.siap) return; m.n = Math.min(m.had, m.n + n); if (m.n >= m.had) { m.siap = true; hadiah += HADIAH[i]; } });
  return hadiah;
}
export const teksMisi = (m) => JENIS[m.k].teks(m.had);
