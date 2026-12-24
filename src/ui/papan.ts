// Papan skor dalam talian melalui fungsi Supabase (supabase/01-papan-skor.sql).
// Pemain tidak perlu log masuk. Pelayar menyimpan satu kunci rawak yang membuktikan rekod itu miliknya.
// Setiap skor disertai tiket bertanda tangan pelayan yang diambil sebelum pusingan bermula, jadi pelayan tahu masa main itu benar.
import { PAPAN } from '../teras/config.ts';
export const adaPapan = !!(PAPAN.url && PAPAN.kunci);
const KEY = 'pecut-papan';
/** Satu pusingan yang boleh dihantar. */
export interface Rekod {
  tiket: string;
  skor: number;
  kereta: string;
  masa: number;
  jarak: number;
  nyaris: number;
  rempuh: number;
  syiling: number;
  /** Hari cabaran, atau null untuk papan biasa. */
  hari: string | null;
}
interface Pemain {
  /** Rahsia pelayar ini. Pangkalan data hanya menyimpan cap jarinya. */
  kunci: string;
  /** Nombor awam rekod, untuk menanda baris sendiri dalam senarai. */
  id?: string;
  kedudukan?: number;
  /** Skor terakhir yang berjaya dihantar ke papan biasa. */
  skor: number;
  harian?: { hari: string; skor: number; kedudukan: number };
  /** Rekod terbaik yang belum sampai. */
  tunggu: Rekod[];
}
let pemain: Pemain | null = null;
try {
  const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Pemain | null;
  if (p) pemain = { ...p, tunggu: p.tunggu ?? [] };
} catch {
  /* storan tidak tersedia */
}
const simpan = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(pemain));
  } catch {
    /* tanpa simpanan */
  }
};
export const bersihNama = (s: unknown) =>
  String(s || '')
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12)
    .trim();

/** Ditolak oleh pelayan, dengan sebabnya. Kegagalan rangkaian ialah ralat biasa. */
export class Ditolak extends Error {}
async function panggil<T>(fungsi: string, isi: object): Promise<T> {
  const r = await fetch(`${PAPAN.url}/rest/v1/rpc/${fungsi}`, {
    method: 'POST',
    headers: { apikey: PAPAN.kunci, 'Content-Type': 'application/json' },
    body: JSON.stringify(isi),
    signal: AbortSignal.timeout(9000),
  });
  if (r.ok) return r.json() as Promise<T>;
  const sebab = ((await r.json().catch(() => null)) as { message?: string } | null)?.message ?? '';
  throw /^[a-z_]+$/.test(sebab) ? new Ditolak(sebab) : new Error('HTTP ' + r.status);
}

let tiket: { isi: string; pada: number } | null = null;
let ambil = false;
/** Tiket untuk pusingan yang akan bermula; kosong jika tiada internet. Tiket baharu diambil setiap 12 jam. */
export function tiketPusingan(): string {
  if (adaPapan && !ambil && (!tiket || Date.now() - tiket.pada > 12 * 3600_000)) {
    ambil = true;
    panggil<string>('speed_mula', {})
      .then((isi) => (tiket = { isi, pada: Date.now() }))
      .catch(() => {})
      .finally(() => (ambil = false));
  }
  return tiket?.isi ?? '';
}
/** Rekod pemain ini di papan skor, jika sudah menyertai. */
export const saya = (): Readonly<Pemain> | null => pemain;
/** Simpan pusingan jika ia lebih baik daripada yang sudah dihantar. Belum menghantar apa-apa. */
export function catatRekod(r: Rekod) {
  if (!adaPapan || !r.tiket || r.skor < 1) return;
  pemain ??= { kunci: crypto.randomUUID(), skor: 0, tunggu: [] };
  const sudah = r.hari === null ? pemain.skor : pemain.harian?.hari === r.hari ? pemain.harian.skor : 0,
    lama = pemain.tunggu.find((q) => q.hari === r.hari);
  if (r.skor <= Math.max(sudah, lama?.skor ?? 0)) return;
  pemain.tunggu = [...pemain.tunggu.filter((q) => q !== lama), r];
  simpan();
}
/** Kunci papan skor yang ikut akaun, supaya rekod yang sama boleh dikemas kini dari telefon lain. */
export const bawaPapan = () => pemain && { kunci: pemain.kunci, id: pemain.id, skor: pemain.skor };
export const lupakanPapan = () => {
  pemain = null;
  simpan();
};
export function terimaPapan(p: unknown) {
  const q = p as Partial<Pemain> | null | undefined;
  if (!q || !/^[0-9a-f-]{36}$/.test(String(q.kunci)) || q.kunci === pemain?.kunci) return;
  pemain = { kunci: q.kunci!, id: q.id, skor: Number(q.skor) || 0, tunggu: pemain?.tunggu ?? [] };
  simpan();
}
let giliran: Promise<void> = Promise.resolve();
/** Hantar rekod yang menunggu. Hanya untuk pemain yang sudah memilih nama. Gagal dengan Ditolak jika nama tidak dibenarkan. */
export const segerak = (nama: string | undefined): Promise<void> => {
  const kerja = giliran.then(async () => {
    const p = pemain;
    if (!adaPapan || !nama || !p) return;
    for (const r of [...p.tunggu]) {
      try {
        const [k] = await panggil<{ id: string; kedudukan: number }[]>('speed_rekod', {
          p_kunci: p.kunci,
          p_nama: nama,
          p_tiket: r.tiket,
          p_skor: r.skor,
          p_kereta: r.kereta,
          p_masa: r.masa,
          p_jarak: r.jarak,
          p_nyaris: r.nyaris,
          p_rempuh: r.rempuh,
          p_syiling: r.syiling,
          p_hari: r.hari,
        });
        p.id = k.id;
        if (r.hari === null) Object.assign(p, { kedudukan: k.kedudukan, skor: Math.max(p.skor, r.skor) });
        else p.harian = { hari: r.hari, skor: r.skor, kedudukan: k.kedudukan };
      } catch (e) {
        // cuba lagi kemudian jika rangkaian gagal atau terlalu kerap; rekod yang ditolak tidak akan diterima lagi
        if (!(e instanceof Ditolak) || e.message === 'terlalu_kerap') return;
        if (e.message === 'nama_ditolak') throw e;
      }
      p.tunggu = p.tunggu.filter((q) => q !== r);
      simpan();
      if (p.tunggu.length) await new Promise((siap) => setTimeout(siap, 3300)); // pelayan menerima satu rekod setiap 3 saat
    }
  });
  giliran = kerja.catch(() => {});
  return kerja;
};
/** Semak dan tukar nama. Gagal dengan Ditolak jika nama tidak dibenarkan. */
export async function tukarNama(nama: string) {
  pemain ??= { kunci: crypto.randomUUID(), skor: 0, tunggu: [] };
  simpan();
  await panggil('speed_tukar_nama', { p_kunci: pemain.kunci, p_nama: nama });
}
export async function senaraiTeratas(harian = false, n = 20) {
  const l = await panggil<{ id: string; nama: string; skor: number; kereta?: string }[]>(
    harian ? 'speed_teratas_harian' : 'speed_teratas',
    { p_had: n },
  );
  return l.map((v) => ({
    id: v.id,
    nama: bersihNama(v.nama) || '?',
    skor: Number(v.skor) || 0,
    kereta: String(v.kereta ?? ''),
  }));
}
