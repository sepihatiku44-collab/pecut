// Panel: misi, senarai kereta, papan skor dan cara pasang.
import { CARS } from '../kereta/senarai.ts';
import { G, papar } from '../teras/keadaan.ts';
import { HADIAH, semak, teksMisi } from '../teras/misi.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, dekat, esc, num } from '../teras/util.ts';
import { browse, garage } from './garaj.ts';
import { adaPapan, bersihNama, hantarSkor, saya, segerak, senaraiTeratas } from './papan.ts';
import { type NamaSkrin, show } from './skrin.ts';

/** Skrin yang dibuka semula apabila panel ditutup. */
let kembali: NamaSkrin = 'menu';
/** Buka panel. Hanya dari garaj, skrin tamat atau jeda. */
export const panel = (tajuk: string, isi: string) => {
  const asal: NamaSkrin | null = G.mode === 'pause' ? 'paused' : G.mode === 'menu' || G.mode === 'over' ? G.mode : null;
  if (!asal) return;
  if ($('panel').hidden) kembali = asal;
  $('pB').onclick = $('pB').oninput = null;
  $('pB').scrollTop = 0;
  $('pT').textContent = tajuk;
  $('pB').innerHTML = isi;
  show('panel');
};
$('tutup').onclick = () => {
  garage();
  show(kembali);
};
$('misi').onclick = () =>
  panel(
    "Today's missions",
    semak(save)
      .map(
        (m, i) =>
          `<div class="misi${m.siap ? ' siap' : ''}"><span>${teksMisi(m)}</span><b>${m.siap ? 'Done' : `<i class="dot"></i>${HADIAH[i]}`}</b><i class="bar" style="--w:${Math.round((m.n / m.had) * 100)}%"></i><small>${num(m.n)} / ${num(m.had)}</small></div>`,
      )
      .join('') + '<p>New missions every day. Rewards go straight to your garage.</p>',
  );
$('semua').onclick = () => {
  panel(
    'Garage',
    `<div id="grid">${CARS.map((c, i) => {
      const ada = save.cars.includes(i);
      return `<button data-i="${i}" aria-pressed="${i === papar.viewing}" class="${ada ? '' : 'kunci'}"><img src="icons/cars/${i}.webp" alt="" width="200" height="130"><b>${c.name}</b><small>${ada ? 'Owned' : `<svg viewBox="0 0 24 24" aria-label="Locked"><path d="M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zm3 0h6V7a3 3 0 0 0-6 0z"/></svg><i class="dot"></i>${num(c.cost)}`}</small></button>`;
    }).join('')}</div>`,
  );
  $('pB').onclick = (e) => {
    const b = dekat(e, '[data-i]');
    if (!b) return;
    browse(Number(b.dataset.i) - papar.viewing);
    show('menu');
  };
};
export async function papan() {
  panel('Leaderboard', '<p>Loading…</p>');
  let borang = `<form id="borang"><label for="nama">Nickname (not your full name)</label><div class="row"><input id="nama" maxlength="12" autocomplete="off" value="${esc(save.nama || '')}"><button>${save.nama ? 'Change' : 'Join'}</button></div><p id="status" role="status"></p></form>`;
  let isi: string;
  try {
    await segerak(save.nama, save.best, CARS[save.car].name);
    const l = await senaraiTeratas(),
      aku = saya(),
      tempat = l.findIndex((r) => r.id === aku?.id) + 1 || aku?.kedudukan;
    if (tempat) borang = `<p id="tempat">Your rank: #${num(tempat)}</p>` + borang;
    isi = l.length
      ? `<ol>${l.map((r) => `<li${r.id === aku?.id ? ' class="saya"' : ''}><span>${esc(r.nama)}<small>${esc(r.kereta)}</small></span><b>${num(r.skor)}</b></li>`).join('')}</ol>`
      : '<p>No scores yet. Be the first!</p>';
  } catch {
    isi = '<p>Could not reach the leaderboard. Check your internet and try again.</p>';
  }
  if ($('panel').hidden || $('pT').textContent !== 'Leaderboard') return;
  $('pB').innerHTML = isi + borang;
  $('borang').onsubmit = async (e) => {
    e.preventDefault();
    const n = bersihNama($<HTMLInputElement>('nama').value),
      st = $('status');
    if (!n) {
      st.textContent = 'Enter a name first.';
      return;
    }
    save.nama = n;
    store();
    if (!save.best) {
      st.textContent = 'Name saved. Your score is sent after your first record.';
      return;
    }
    st.textContent = 'Sending…';
    try {
      await hantarSkor(n, save.best, CARS[save.car].name);
      void papan();
    } catch {
      st.textContent = 'Could not send. Try again.';
    }
  };
}
$('papan').hidden = $('papan2').hidden = !adaPapan;
$('papan').onclick = $('papan2').onclick = papan;
/** Peristiwa Chrome yang belum ada dalam jenis DOM standard. */
interface TawaranPasang extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<unknown>;
}
const terpasang =
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let tawaran: TawaranPasang | null = null;
$('pasang').hidden = terpasang || !ios;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  tawaran = e as TawaranPasang;
  $('pasang').hidden = false;
});
addEventListener('appinstalled', () => ($('pasang').hidden = true));
$('pasang').onclick = async () => {
  if (tawaran) {
    const t = tawaran;
    tawaran = null;
    await t.prompt();
    await t.userChoice;
    $('pasang').hidden = true;
  } else
    panel(
      'Install Speed',
      '<p>1. Open this page in Safari.</p><p>2. Tap the Share button.</p><p>3. Choose "Add to Home Screen".</p><p>After opening it once online, you can play Speed offline.</p>',
    );
};
