// Tetapan: grafik, bunyi dan kebolehcapaian.
import { sound } from '../bunyi.ts';
import { kilau } from '../kereta/pemain.ts';
import { rainGeo } from '../paparan/dunia.ts';
import { nosLight } from '../paparan/kesan.ts';
import { buangNeon } from '../paparan/neon.ts';
import { renderer, resize } from '../paparan/pemapar.ts';
import { adaGetar } from '../teras/getar.ts';
import type { NamaMutu } from '../teras/jenis.ts';
import { MUTU, papar } from '../teras/keadaan.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, dekat, esc } from '../teras/util.ts';
import { adaAkaun, akaun, emailAkaun } from './akaun.ts';
import { panel } from './panel.ts';

export const grafik = () => {
  papar.mutu = MUTU[save.set.q] || MUTU.auto;
  papar.ratio = Math.min(devicePixelRatio || 1, papar.mutu.nisbah);
  renderer.setPixelRatio(papar.ratio);
  resize();
  rainGeo.setDrawRange(0, papar.mutu.hujan * 2);
  nosLight.visible = papar.mutu.cahaya;
  if (!papar.mutu.neon) buangNeon();
  kilau();
};
export const guna = () => {
  const c = document.documentElement.classList;
  c.toggle('besar', save.set.big);
  c.toggle('kiri', save.set.left);
  sound.volume();
};
const tetapan = () => {
  const S = save.set,
    gelang = (k: 'music' | 'fx', n: string) =>
      `<label class="tetap"><span>${n}</span><output>${S[k]}%</output><input type="range" min="0" max="100" step="5" value="${S[k]}" data-k="${k}"></label>`,
    suis = (k: 'sound' | 'big' | 'left' | 'shake' | 'getar', n: string, v: boolean) =>
      `<label class="tetap suis"><span>${n}</span><input type="checkbox" role="switch" data-k="${k}" ${v ? 'checked' : ''}></label>`;
  const pilih = () =>
    `<div class="tetap mutu" role="group" aria-label="Graphics quality"><span>Graphics</span><div>${Object.keys(MUTU)
      .map((k) => `<button data-q="${k}" aria-pressed="${k === S.q}">${k[0].toUpperCase() + k.slice(1)}</button>`)
      .join('')}</div></div>`;
  panel(
    'Settings',
    (adaAkaun
      ? `<div class="tetap"><span>Account<br><small>${esc(emailAkaun() ?? 'Not logged in')}</small></span><button id="akBuka">${emailAkaun() ? 'Open' : 'Log in'}</button></div>`
      : '') +
      pilih() +
      suis('sound', 'Sound', !save.mute) +
      gelang('music', 'Music') +
      gelang('fx', 'Sound effects') +
      suis('big', 'Larger text', S.big) +
      suis('left', 'Nitro button on the left', S.left) +
      suis('shake', 'Screen shake', S.shake) +
      (adaGetar ? suis('getar', 'Vibration', S.getar) : ''),
  );
  $('pB').onclick = (e) => {
    if (dekat(e, '#akBuka')) return akaun();
    const b = dekat(e, '[data-q]');
    if (!b) return;
    S.q = b.dataset.q as NamaMutu;
    store();
    grafik();
    for (const q of b.parentElement?.children ?? []) q.setAttribute('aria-pressed', String(q === b));
  };
  $('pB').oninput = (e) => {
    const t = e.target as HTMLInputElement,
      k = t.dataset.k;
    if (k === 'sound') {
      save.mute = !t.checked;
      if (t.checked) sound.wake();
    } else if (k === 'music' || k === 'fx') {
      S[k] = Number(t.value);
      if (t.previousElementSibling) t.previousElementSibling.textContent = t.value + '%';
    } else if (k === 'big' || k === 'left' || k === 'shake' || k === 'getar') S[k] = t.checked;
    else return;
    store();
    guna();
    if (k === 'fx') {
      sound.wake();
      sound.tick();
    }
  };
};
$('tetapan').onclick = $('tetapan2').onclick = tetapan;
