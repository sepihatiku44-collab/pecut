// Garaj: statistik, cat, naik taraf dan belian.
import { sound } from '../bunyi.ts';
import { CARS } from '../kereta/senarai.ts';
import { seat } from '../kereta/pemain.ts';
import { BONUS, MAGNET, NITRO, kereta, papar } from '../teras/keadaan.ts';
import { ALAT } from '../teras/alat.ts';
import type { JenisAlat, NaikTaraf } from '../teras/jenis.ts';
import { semak } from '../teras/misi.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, dekat, num } from '../teras/util.ts';
import { statusHarian } from './harian.ts';

export const PAINT: [nama: string, warna: string, harga: number][] = [
  ['Stock', '', 0],
  ['Red', '#b30613', 150],
  ['Blue', '#0b3fae', 200],
  ['Green', '#0c6a3c', 250],
  ['Silver', '#a9afb5', 300],
  ['Purple', '#5a1a9c', 400],
];
const UPS: Record<NaikTaraf, [nama: string, kesan: (l: number) => string]> = {
  nitro: ['Nitro', (l) => (NITRO(l) * CARS[papar.viewing].nos).toFixed(1) + 's'],
  magnet: ['Magnet', (l) => MAGNET(l).toFixed(1) + 's'],
  bonus: ['Score', (l) => 'x' + BONUS(l).toFixed(1)],
};
const cost = (l: number) => 100 * (l + 1) * (l + 1);
const MAX = 5;
export function garage() {
  seat(papar.viewing);
  const D = CARS[papar.viewing],
    mine = save.cars.includes(papar.viewing),
    bar = (n: string, v: number) => `<div><span>${n}</span><i style="--w:${Math.round(v * 100)}%"></i></div>`;
  $('carName').textContent = D.name;
  $('carNo').textContent = `${papar.viewing + 1} / ${CARS.length} · All cars`;
  yakin = null;
  $('stats').innerHTML =
    bar('Speed', 0.35 + (D.speed - 1) * 2.5) +
    bar('Handling', 0.35 + (D.grip - 1) * 1.6) +
    bar('Nitro', 0.35 + (D.nos - 1) * 1.05) +
    `<p>${D.khas[1]}</p>`;
  $('mod').hidden = !mine;
  $('alat').innerHTML = (Object.keys(ALAT) as JenisAlat[])
    .map(
      (k) => `<button data-k="${k}">${ALAT[k].tajuk}<b>${ALAT[k].senarai[save.alat[k]].nama}</b><small>Change</small></button>`,
    )
    .join('');
  $('play').textContent = mine ? 'Go!' : 'Test drive';
  const beli = $<HTMLButtonElement>('buy');
  beli.hidden = mine;
  beli.classList.remove('yakin');
  beli.disabled = save.coins < D.cost;
  beli.innerHTML = `Buy <i class="dot"></i>${num(D.cost)}`;
  $('bank').textContent = num(save.coins);
  $('best').textContent = save.best ? `Best ${num(save.best)}` : '';
  $('paints').innerHTML = PAINT.map(
    ([n, c, p], i) =>
      `<button aria-label="${n}" aria-pressed="${i === save.paint}" style="--c:${c || CARS[papar.viewing].col}"><i></i><span>${save.own.includes(i) ? n : `<i class="dot"></i>${num(p)}`}</span></button>`,
  ).join('');
  $('ups').innerHTML = (Object.keys(UPS) as NaikTaraf[])
    .map((k) => {
      const [n, kesan] = UPS[k],
        l = save.up[k];
      return `<button data-k="${k}" ${l >= MAX || save.coins < cost(l) ? 'disabled' : ''}>${n}<u>${Array.from({ length: MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</u><em>${l >= MAX ? kesan(l) : `${kesan(l)} → ${kesan(l + 1)}`}</em><small>${l >= MAX ? 'Max' : `<i class="dot"></i>${num(cost(l))}`}</small></button>`;
    })
    .join('');
  $('harian').classList.toggle('ada', statusHarian().boleh);
  $('misi').textContent = `Missions ${semak(save).filter((m) => m.siap).length}/3`;
  document.querySelectorAll('.mute').forEach((b) => (b.textContent = `Sound: ${save.mute ? 'off' : 'on'}`));
}
let yakin: string | null = null;
let yakinT: ReturnType<typeof setTimeout> | undefined;
/** Tandakan butang yang menunggu tekanan kedua. */
const tandakan = (q: Element | null, teks: string) => {
  q?.classList.add('yakin');
  if (q?.lastElementChild) q.lastElementChild.textContent = teks;
};
/** Belian perlu ditekan dua kali: tekanan pertama menukar label, tekanan kedua dalam 3 saat membeli. */
const sahkan = (kunci: string, tanda: () => void) => {
  clearTimeout(yakinT);
  if (yakin === kunci) {
    yakin = null;
    return true;
  }
  garage();
  yakin = kunci;
  tanda();
  yakinT = setTimeout(() => {
    if (yakin === kunci) garage();
  }, 3000);
  return false;
};
$('paints').onclick = (e) => {
  const b = dekat(e, 'button');
  if (!b) return;
  const i = [...$('paints').children].indexOf(b),
    label = (t: string) => tandakan($('paints').children[i], t);
  if (!save.own.includes(i)) {
    if (save.coins < PAINT[i][2]) {
      label('Too few');
      clearTimeout(yakinT);
      yakinT = setTimeout(garage, 900);
      return;
    }
    if (
      !sahkan('cat' + i, () => {
        label('Buy?');
        if (PAINT[i][1]) kereta().paint.color.set(PAINT[i][1]);
      })
    )
      return;
    save.coins -= PAINT[i][2];
    save.own.push(i);
    sound.buy();
  }
  save.paint = i;
  store();
  garage();
};
const bukaTab = (t: string) => {
  for (const b of $('tabs').querySelectorAll<HTMLElement>('[data-t]')) b.setAttribute('aria-selected', String(b.dataset.t === t));
  for (const k of ['stats', 'paints', 'alat', 'ups']) $(k).hidden = k !== t;
};
$('tabs').onclick = (e) => {
  const t = dekat(e, 'button')?.dataset.t;
  if (t) {
    garage();
    bukaTab(t);
  }
};
bukaTab('stats');
export function browse(d: number) {
  papar.viewing = (papar.viewing + d + CARS.length) % CARS.length;
  if (save.cars.includes(papar.viewing)) {
    save.car = papar.viewing;
    store();
  }
  sound.swipe();
  garage();
}
$('prev').onclick = () => browse(-1);
$('next').onclick = () => browse(1);
$('buy').onclick = () => {
  const D = CARS[papar.viewing];
  if (save.coins < D.cost || save.cars.includes(papar.viewing)) return;
  if (
    !sahkan('kereta' + papar.viewing, () => {
      $('buy').classList.add('yakin');
      $('buy').innerHTML = `Confirm <i class="dot"></i>${num(D.cost)}`;
    })
  )
    return;
  save.coins -= D.cost;
  save.cars.push(papar.viewing);
  save.car = papar.viewing;
  sound.buy();
  store();
  garage();
};
$('ups').onclick = (e) => {
  const k = dekat(e, 'button:enabled')?.dataset.k as NaikTaraf | undefined;
  if (!k || !sahkan('ups' + k, () => tandakan($('ups').querySelector(`[data-k=${k}]`), 'Confirm?'))) return;
  save.coins -= cost(save.up[k]);
  save.up[k]++;
  sound.buy();
  store();
  garage();
};
