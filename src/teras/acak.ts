// Nombor rawak pusingan. Biasanya Math.random; dalam cabaran harian ia berbiji, supaya semua pemain mendapat jalan yang sama.
let s: number | null = null;
let asas = 0;
let baris = 0;
const kacau = (n: number) => {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return (n ^ (n >>> 15)) >>> 0;
};
export const cap = (teks: string) => {
  let n = 2166136261;
  for (const c of teks) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return kacau(n);
};
/** Mula urutan berbiji, atau null untuk kembali kepada Math.random. */
export function semai(biji: number | null) {
  s = biji;
  asas = biji ?? 0;
  baris = 0;
}
/** Setiap baris trafik mempunyai bijinya sendiri, jadi bos atau polis tidak mengubah baris selepasnya. */
export const semaiBaris = () => {
  if (s !== null) s = kacau(asas + ++baris * 7919);
};
export const acak = () => {
  if (s === null) return Math.random();
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
