// Akaun pilihan: email dan password melalui Supabase Auth, supaya kemajuan ikut pemain ke telefon lain.
// Password dihantar terus kepada Supabase melalui HTTPS dan tidak pernah disimpan di sini.
import { AKAUN, PAPAN, SMTP } from '../teras/config.ts';
import { pilih } from '../teras/gabung.ts';
import type { Simpanan } from '../teras/jenis.ts';
import { G, papar } from '../teras/keadaan.ts';
import { gantiSimpanan, lengkap, padaSimpan, save, simpananBaharu } from '../teras/simpanan.ts';
import { $, dekat, esc } from '../teras/util.ts';
import { garage } from './garaj.ts';
import { bawaPapan, lupakanPapan, terimaPapan } from './papan.ts';
import { panel } from './panel.ts';

export const adaAkaun = AKAUN || (typeof location !== 'undefined' && location.search.includes('akaun'));
const KEY = 'pecut-akaun';
interface Sesi {
  token: string;
  segar: string;
  /** Masa tamat token, ms. */
  tamat: number;
  id: string;
  email: string;
  /** Versi simpanan awan yang terakhir dilihat, dan sama ada telefon ini ada perubahan selepasnya. */
  versi: number;
  ubah: boolean;
}
let sesi: Sesi | null = null;
try {
  if (adaAkaun) sesi = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Sesi | null;
} catch {
  /* storan tidak tersedia */
}
const simpanSesi = () => {
  try {
    if (sesi) localStorage.setItem(KEY, JSON.stringify(sesi));
    else localStorage.removeItem(KEY);
  } catch {
    /* tanpa simpanan */
  }
};
class Ralat extends Error {
  readonly status: number;
  constructor(kod: string, status: number) {
    super(kod);
    this.status = status;
  }
}
async function minta<T>(
  jalan: string,
  kaedah: string,
  isi?: object,
  token?: string,
  kepala: Record<string, string> = {},
): Promise<T> {
  const r = await fetch(PAPAN.url + jalan, {
    method: kaedah,
    headers: {
      apikey: PAPAN.kunci,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...kepala,
    },
    body: isi && JSON.stringify(isi),
    signal: AbortSignal.timeout(12_000),
  });
  const j = (await r.json().catch(() => null)) as (T & { error_code?: string; message?: string }) | null;
  if (!r.ok) throw new Ralat(j?.error_code ?? j?.message ?? '', r.status);
  return j as T;
}
interface JawapanSesi {
  access_token?: string;
  refresh_token: string;
  expires_in: number;
  user: { id: string; email: string };
}
const terima = (j: JawapanSesi) => {
  const sama = sesi?.id === j.user.id ? sesi : null;
  sesi = {
    token: j.access_token!,
    segar: j.refresh_token,
    tamat: Date.now() + (j.expires_in - 60) * 1000,
    id: j.user.id,
    email: j.user.email,
    versi: sama?.versi ?? 0,
    ubah: sama?.ubah ?? true,
  };
  simpanSesi();
};
/** Token yang masih sah. Sesi dibuang jika pelayan menolaknya, tetapi bukan jika tiada internet. */
async function token(): Promise<string> {
  if (!sesi) throw new Ralat('tiada_sesi', 401);
  if (Date.now() < sesi.tamat) return sesi.token;
  try {
    terima(await minta<JawapanSesi>('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: sesi.segar }));
  } catch (e) {
    if (e instanceof Ralat && e.status >= 400 && e.status < 404) {
      sesi = null;
      simpanSesi();
    }
    throw e;
  }
  return sesi.token;
}

interface Awan {
  data: { save: Partial<Simpanan>; papan: unknown };
  versi: number;
}
let sibuk: Promise<void> | null = null;
/** Samakan simpanan telefon dengan akaun. Jika telefon lain menulis dahulu, gabungkan dan cuba semula. */
export function samakan(): Promise<void> {
  return (sibuk ??= (async () => {
    for (let cuba = 0; cuba < 3 && sesi; cuba++) {
      const t = await token(),
        s = sesi,
        [awan] = await minta<Awan[]>('/rest/v1/speed_simpanan?select=data,versi', 'GET', undefined, t);
      if (awan) {
        const baru = pilih(save, lengkap(awan.data.save), s.versi, awan.versi, s.ubah);
        terimaPapan(awan.data.papan);
        if (baru !== save) {
          gantiSimpanan(baru);
          if (G.mode === 'menu') {
            papar.viewing = save.cars.includes(save.car) ? save.car : 0;
            garage();
          }
        }
        if (s.versi !== awan.versi) {
          s.ubah = s.ubah || !s.versi;
          s.versi = awan.versi;
        }
      }
      if (awan && !s.ubah) break;
      s.ubah = false;
      const v = await minta<number>(
        '/rest/v1/rpc/speed_simpan',
        'POST',
        { p_versi: s.versi, p_data: { save, papan: bawaPapan() } },
        t,
      );
      if (v > 0) {
        s.versi = v;
        break;
      }
      s.ubah = true; // telefon lain menulis dahulu
    }
    simpanSesi();
  })().finally(() => (sibuk = null)));
}
let masa: ReturnType<typeof setTimeout> | undefined;
const senyap = () => void samakan().catch(() => {});
if (adaAkaun) {
  padaSimpan(() => {
    if (!sesi) return;
    if (!sesi.ubah) {
      sesi.ubah = true;
      simpanSesi();
    }
    clearTimeout(masa);
    masa = setTimeout(senyap, 8000);
  });
  addEventListener('online', senyap);
}

const PESAN: Record<string, string> = {
  invalid_credentials: 'Wrong email or password.',
  email_not_confirmed: 'Open the link in our email first, then log in.',
  user_already_exists: 'This email already has an account. Log in instead.',
  weak_password: 'Choose a stronger password.',
  email_address_invalid: 'Check your email address.',
  over_email_send_rate_limit: 'Too many emails sent. Try again in an hour.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes.',
  same_password: 'Choose a password you have not used before.',
};
const pesan = (e: unknown) => (e instanceof Ralat && PESAN[e.message]) || 'Could not connect. Try again.';
const tulis = (t: string) => {
  const s = document.getElementById('akStatus');
  if (s) s.textContent = t;
};
/** Jalankan satu tindakan dengan butang dimatikan, dan tunjukkan ralatnya. */
const buat = async (kerja: () => Promise<void>) => {
  const b = [...$('pB').querySelectorAll('button')];
  for (const q of b) q.disabled = true;
  tulis('Please wait…');
  try {
    await kerja();
  } catch (e) {
    tulis(pesan(e));
  }
  for (const q of b) q.disabled = false;
};
const medanPw = (id: string, label: string, baharu: boolean) =>
  `<label for="${id}">${label}</label><input id="${id}" type="password" required minlength="${baharu ? 8 : 1}" maxlength="72" autocomplete="${baharu ? 'new-password' : 'current-password'}">`;

export function akaun(daftar = false, email = ''): void {
  if (sesi) return profil();
  panel(
    daftar ? 'Sign up' : 'Log in',
    `<p>Keep your cars, coins and records when you change phones. Playing without an account is fine too.</p>
<form id="akBorang"><label for="akEmail">Email</label><input id="akEmail" type="email" required autocomplete="email" value="${esc(email)}">
${medanPw('akPw', daftar ? 'Password (at least 8 characters)' : 'Password', daftar)}
<button class="go">${daftar ? 'Create account' : 'Log in'}</button></form>${daftar && !SMTP ? '<p>Keep your password safe. Only the developer can reset it.</p>' : ''}<p id="akStatus" role="status"></p>
<div class="row"><button data-a="tukar">${daftar ? 'I have an account' : 'Create account'}</button>${daftar || !SMTP ? '' : '<button data-a="lupa">Forgot password</button>'}</div>`,
  );
  const e = () => $<HTMLInputElement>('akEmail').value.trim();
  $('akBorang').onsubmit = (q) => {
    q.preventDefault();
    const isi = { email: e(), password: $<HTMLInputElement>('akPw').value };
    void buat(async () => {
      if (daftar) {
        const j = await minta<JawapanSesi>('/auth/v1/signup?redirect_to=' + encodeURIComponent(alamat()), 'POST', isi);
        if (!j.access_token) {
          panel('Check your email', `<p>We sent a link to <b>${esc(isi.email)}</b>. Open it, then come back and log in.</p>`);
          return;
        }
        terima(j);
      } else terima(await minta<JawapanSesi>('/auth/v1/token?grant_type=password', 'POST', isi));
      await samakan().catch(() => {});
      profil();
    });
  };
  $('pB').onclick = (q) => {
    const a = dekat(q, '[data-a]')?.dataset.a;
    if (a === 'tukar') akaun(!daftar, e());
    if (a === 'lupa') {
      if (!e()) return tulis('Type your email first.');
      void buat(async () => {
        await minta('/auth/v1/recover?redirect_to=' + encodeURIComponent(alamat()), 'POST', { email: e() });
        tulis('If this email has an account, a reset link is on its way.');
      });
    }
  };
}
const alamat = () => location.origin + location.pathname;

function profil(sahkan: '' | 'padam' = ''): void {
  if (!sesi) return akaun();
  panel(
    'Account',
    `<p>Logged in as <b>${esc(sesi.email)}</b></p><p>Progress is saved to your account automatically.</p><p id="akStatus" role="status"></p>
<div class="row"><button data-a="kini">Save now</button><button data-a="keluar">Log out</button></div>
<div class="row"><button data-a="pw">Change password</button><button data-a="padam">${sahkan ? 'Tap again to delete' : 'Delete account'}</button></div>`,
  );
  $('pB').onclick = (q) => {
    const a = dekat(q, '[data-a]')?.dataset.a;
    if (a === 'kini')
      void buat(async () => {
        await samakan();
        tulis('Saved.');
      });
    if (a === 'pw') return tukarPw();
    if (a === 'keluar')
      void buat(async () => {
        // kemajuan mesti selamat di akaun sebelum telefon dikosongkan untuk orang lain
        await samakan();
        if (!sesi || sesi.ubah) throw new Error('belum disimpan');
        await minta('/auth/v1/logout?scope=local', 'POST', {}, await token()).catch(() => {});
        kosongkan();
        panel('Logged out', '<p>Your progress is safe in your account. Log in again to get it back.</p>');
      });
    if (a === 'padam') {
      if (!sahkan) return profil('padam');
      void buat(async () => {
        await minta('/rest/v1/rpc/speed_padam_akaun', 'POST', {}, await token());
        sesi = null;
        simpanSesi();
        panel('Account deleted', '<p>Your account and online scores are gone. Your progress on this phone stays.</p>');
      });
    }
  };
}
/** Password lama disahkan dahulu, supaya orang yang meminjam telefon tidak boleh menukarnya. */
function tukarPw() {
  panel(
    'Change password',
    `<form id="akBorang">${medanPw('akLama', 'Current password', false)}${medanPw('akPw', 'New password (at least 8 characters)', true)}<button class="go">Save password</button></form><p id="akStatus" role="status"></p>`,
  );
  $('akBorang').onsubmit = (q) => {
    q.preventDefault();
    const [lama, baharu] = ['akLama', 'akPw'].map((i) => $<HTMLInputElement>(i).value);
    void buat(async () => {
      if (!sesi) return;
      terima(await minta<JawapanSesi>('/auth/v1/token?grant_type=password', 'POST', { email: sesi.email, password: lama }));
      await minta('/auth/v1/user', 'PUT', { password: baharu }, await token());
      profil();
      tulis('Password changed.');
    });
  };
}
function kosongkan() {
  sesi = null;
  simpanSesi();
  clearTimeout(masa);
  lupakanPapan();
  gantiSimpanan({ ...simpananBaharu(), set: save.set, mute: save.mute });
  papar.viewing = 0;
  garage();
}
/** Pautan daripada email: #access_token=...&type=recovery atau signup. */
export async function mulaAkaun() {
  if (!adaAkaun) return;
  const h = new URLSearchParams(location.hash.slice(1)),
    t = h.get('access_token'),
    segar = h.get('refresh_token');
  if (t && segar) {
    history.replaceState(null, '', location.pathname + location.search); // jangan tinggalkan token dalam sejarah
    try {
      const user = await minta<JawapanSesi['user']>('/auth/v1/user', 'GET', undefined, t);
      terima({ access_token: t, refresh_token: segar, expires_in: Number(h.get('expires_in')) || 3600, user });
      if (h.get('type') === 'recovery') {
        panel(
          'New password',
          `<form id="akBorang">${medanPw('akPw', 'New password (at least 8 characters)', true)}<button class="go">Save password</button></form><p id="akStatus" role="status"></p>`,
        );
        $('akBorang').onsubmit = (q) => {
          q.preventDefault();
          void buat(async () => {
            await minta('/auth/v1/user', 'PUT', { password: $<HTMLInputElement>('akPw').value }, await token());
            await samakan().catch(() => {});
            profil();
          });
        };
        return;
      }
    } catch {
      panel('Link expired', '<p>Ask for a new link and try again.</p>');
      return;
    }
  } else if (h.get('error_code')) {
    history.replaceState(null, '', location.pathname + location.search);
    panel('Link expired', '<p>Ask for a new link and try again.</p>');
    return;
  }
  if (sesi) senyap();
}
export const emailAkaun = () => sesi?.email;
