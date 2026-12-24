// Skrin, HUD dan mesej ringkas.
import type { JenisKuasa } from '../teras/jenis.ts';
import { selekohDepan } from '../jalan/drift.ts';
import { D, G, bermasa, comboT, modDrift, nosTime } from '../teras/keadaan.ts';
import { $, clamp, num } from '../teras/util.ts';

const SKRIN = ['hud', 'menu', 'over', 'paused', 'panel'] as const;
export type NamaSkrin = (typeof SKRIN)[number];
export const show = (id: NamaSkrin) => {
  for (const s of SKRIN) $(s).hidden = s !== id && !(s === 'hud' && id === 'paused');
};
export function toast(a: string, b = '') {
  const t = $('toast');
  t.textContent = b ? `${a} ${b}` : a;
  t.classList.remove('on');
  void t.offsetWidth;
  t.classList.add('on');
}
const TUTOR = [
  ['Swipe left or right', 'Change lanes twice'],
  ['Tap NITRO or swipe up', 'Nitro smashes through traffic'],
  ['Dodge at the last moment', 'Near misses give points and nitro'],
];
/** Nilai terakhir yang ditulis, supaya DOM hanya disentuh apabila berubah. */
const old: Record<string, string | number> = {};
const put = (id: string, v: string) => {
  if (old[id] !== v) {
    old[id] = v;
    $(id).textContent = v;
  }
};
type Cip = [jenis: JenisKuasa | 'combo', nama: string, baki: number];
const IKON: Record<Cip[0], string> = {
  magnet: '<path d="M5 3v9a7 7 0 0 0 14 0V3h-5v9a2 2 0 0 1-4 0V3z"/>',
  shield: '<path d="M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z"/>',
  dbl: '<circle cx="9" cy="9" r="6.500"/><path d="M17.200 8.500a6.500 6.500 0 1 1-8.700 8.700 8.500 8.500 0 0 0 8.700-8.700z"/>',
  slow: '<path d="M5 2h14v4l-5 6 5 6v4H5v-4l5-6-5-6z"/>',
  combo: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
};
/** Kuasa yang sedang aktif; baki 0..1. */
const kuasa = (): Cip[] => {
  const c: Cip[] = [];
  if (G.magnet > 0) c.push(['magnet', 'Magnet', G.magnet / (G.magnetMax || 7)]);
  if (G.shield) c.push(['shield', 'Shield', 1]);
  if (G.dbl > 0) c.push(['dbl', 'Coins 2x', G.dbl / 10]);
  if (G.slow > 0) c.push(['slow', 'Slow motion', G.slow / 3.6]);
  if (G.comboT > 0 && G.combo > 1) c.push(['combo', 'Combo', G.comboT / comboT()]);
  return c;
};
export function hud() {
  put('score', num(G.score));
  const masa = bermasa();
  put('dist', masa ? G.masa.toFixed(1) + ' s' : num(G.dist) + ' m');
  const gaya = masa ? (G.masa < 10 ? 'masa genting' : 'masa') : '';
  if (old.gaya !== gaya) $('dist').className = String((old.gaya = gaya));
  const drift = modDrift(),
    d = drift && G.mode !== 'over' ? selekohDepan() : undefined,
    n1 = Math.round(D.rantai),
    kad = !drift
      ? ''
      : `${n1 ? `<b>${num(n1)}</b><em>x${D.combo}</em>` : ''}|${d ? (d.c < 0 ? 'kiri' : 'kanan') : ''}|${d && G.dist > d.mula - 45 ? 'kini' : ''}`;
  if (old.drift !== kad) {
    old.drift = kad;
    const e = $('drift'),
      [isi, arah, kini] = kad.split('|');
    e.hidden = !drift;
    e.className = `${arah} ${kini}`;
    e.innerHTML = `<i></i><span>${isi}</span><i></i>`;
  }
  if (old.tutor !== G.tutor) {
    old.tutor = G.tutor;
    $('tutor').hidden = !G.tutor;
    $('tutor').dataset.n = String(G.tutor);
    $('tutor').innerHTML = G.tutor ? `<i></i><b>${TUTOR[G.tutor - 1][0]}</b><span>${TUTOR[G.tutor - 1][1]}</span>` : '';
  }
  put('coins', num(G.coins));
  put('kmh', String(Math.round(G.v * 4.2)));
  const n = Math.round(G.boost > 0 ? (G.boost / nosTime()) * 100 : G.energy);
  if (old.n !== n) {
    old.n = n;
    $('nitro').style.setProperty('--n', String(n));
    $('nitro').classList.toggle('full', n >= 100 && G.boost <= 0);
  }
  const c = kuasa(),
    p = c.map((q) => q[0] + (q[0] === 'combo' ? G.combo : '')).join();
  if (old.p !== p) {
    old.p = p;
    $('power').innerHTML = c
      .map(
        ([k, n]) =>
          `<span class="${k}" role="img" aria-label="${n}"><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[k]}</svg>${k === 'combo' ? `<b>x${G.combo}</b>` : ''}<i></i></span>`,
      )
      .join('');
  }
  c.forEach(([, , f], i) => {
    const w = Math.round(clamp(f, 0, 1) * 50) * 2;
    if (old['w' + i] === p + w) return;
    old['w' + i] = p + w;
    ($('power').children[i] as HTMLElement).style.setProperty('--w', w + '%');
  });
}
