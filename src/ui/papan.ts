// Papan skor dalam talian melalui dua fungsi Supabase: speed_hantar dan speed_teratas (supabase/papan-skor.sql).
// Pemain tidak perlu log masuk. Pelayar menyimpan satu kunci rawak yang membuktikan rekod itu miliknya.
import { PAPAN } from '../teras/config.ts';
export const adaPapan = !!(PAPAN.url && PAPAN.kunci);
const KEY = 'pecut-papan';
interface Pemain {
  /** Rahsia pelayar ini. Pangkalan data hanya menyimpan cap jarinya. */
  kunci: string;
  /** Nombor awam rekod, untuk menanda baris sendiri dalam senarai. */
  id?: string;
  kedudukan?: number;
  /** Skor terakhir yang berjaya dihantar. */
  skor: number;
}
let pemain: Pemain | null = null;
try {
  pemain = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Pemain | null;
} catch {
  /* storan tidak tersedia */
}
export const bersihNama = (s: unknown) =>
  String(s || '')
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12)
    .trim();

async function panggil<T>(fungsi: string, isi: object): Promise<T> {
  const r = await fetch(`${PAPAN.url}/rest/v1/rpc/${fungsi}`, {
    method: 'POST',
    headers: { apikey: PAPAN.kunci, 'Content-Type': 'application/json' },
    body: JSON.stringify(isi),
    signal: AbortSignal.timeout(9000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json() as Promise<T>;
}

/** Rekod pemain ini di papan skor, jika sudah menyertai. */
export const saya = (): Readonly<Pemain> | null => pemain;
export async function hantarSkor(nama: string, skor: number, kereta: string) {
  pemain ??= { kunci: crypto.randomUUID(), skor: 0 };
  const p = pemain,
    s = Math.floor(skor);
  const [r] = await panggil<{ id: string; kedudukan: number }[]>('speed_hantar', {
    p_kunci: p.kunci,
    p_nama: nama,
    p_skor: s,
    p_kereta: kereta,
  });
  Object.assign(p, { id: r.id, kedudukan: r.kedudukan, skor: Math.max(p.skor, s) });
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* tanpa simpanan */
  }
}
/** Hantar rekod yang belum sampai, contohnya kerana dicapai tanpa internet. Hanya untuk pemain yang sudah memilih nama. */
export const segerak = (nama: string | undefined, skor: number, kereta: string): Promise<void> =>
  adaPapan && nama && Math.floor(skor) > (pemain?.skor ?? 0) ? hantarSkor(nama, skor, kereta).catch(() => {}) : Promise.resolve();
export async function senaraiTeratas(n = 20) {
  const l = await panggil<{ id: string; nama: string; skor: number; kereta: string }[]>('speed_teratas', { p_had: n });
  return l.map((v) => ({ id: v.id, nama: bersihNama(v.nama) || '?', skor: Number(v.skor) || 0, kereta: String(v.kereta) }));
}
