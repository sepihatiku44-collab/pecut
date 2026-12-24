// Papan skor dalam talian melalui REST Firebase (Auth tanpa nama + Realtime Database).
// Setiap pemain hanya boleh menulis skor sendiri; peraturannya ada dalam firebase-rules.json.
import { PAPAN } from '../teras/config.ts';
export const adaPapan = !!(PAPAN.dbUrl && PAPAN.apiKey);
const KEY = 'pecut-papan',
  db = PAPAN.dbUrl.replace(/\/+$/, '');
interface Sesi {
  id: string;
  token: string;
  segar: string;
  /** Masa token luput (ms). */
  tamat: number;
}
let sesi: Sesi | null = null;
try {
  sesi = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Sesi | null;
} catch {
  /* storan tidak tersedia */
}
const simpan = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(sesi));
  } catch {
    /* tanpa simpanan */
  }
};
export const bersihNama = (s: unknown) =>
  String(s || '')
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);

class RalatHttp extends Error {
  status: number;
  constructor(status: number) {
    super('HTTP ' + status);
    this.status = status;
  }
}
async function ambil<T>(url: string, opt: RequestInit = {}): Promise<T> {
  const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new RalatHttp(r.status);
  return r.json() as Promise<T>;
}
const hantar = (url: string, isi: object) =>
  ambil<Record<string, string>>(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(isi),
  });

/** Log masuk tanpa nama sekali, kemudian perbaharui token bila perlu. */
let menunggu: Promise<Sesi> | null = null;
const masuk = () =>
  (menunggu ??= (async (): Promise<Sesi> => {
    if (sesi && sesi.tamat > Date.now() + 60000) return sesi;
    let r = null;
    if (sesi?.segar) {
      try {
        const j = await hantar(`https://securetoken.googleapis.com/v1/token?key=${PAPAN.apiKey}`, {
          grant_type: 'refresh_token',
          refresh_token: sesi.segar,
        });
        r = { id: j.user_id, token: j.id_token, segar: j.refresh_token, saat: j.expires_in };
      } catch (e) {
        if (!(e instanceof RalatHttp) || e.status !== 400) throw e;
      }
    }
    if (!r) {
      const j = await hantar(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${PAPAN.apiKey}`, {
        returnSecureToken: true,
      });
      r = { id: j.localId, token: j.idToken, segar: j.refreshToken, saat: j.expiresIn };
    }
    sesi = { id: r.id, token: r.token, segar: r.segar, tamat: Date.now() + Number(r.saat) * 1000 };
    simpan();
    return sesi;
  })().finally(() => (menunggu = null)));

export const idSaya = () => sesi?.id;
export async function hantarSkor(nama: string, skor: number, kereta: string) {
  const s = await masuk();
  return ambil(`${db}/skor/${s.id}.json?auth=${s.token}`, {
    method: 'PUT',
    body: JSON.stringify({ n: nama, s: Math.floor(skor), k: kereta, t: { '.sv': 'timestamp' } }),
  });
}
export async function senaraiTeratas(n = 20) {
  const j =
    (await ambil<Record<string, { n?: unknown; s?: unknown; k?: unknown }> | null>(
      `${db}/skor.json?orderBy=${encodeURIComponent('"s"')}&limitToLast=${n}`,
    )) || {};
  return Object.entries(j)
    .map(([id, v]) => ({ id, nama: bersihNama(v.n) || '?', skor: Number(v.s) || 0, kereta: String(v.k || '') }))
    .sort((a, b) => b.skor - a.skor);
}
