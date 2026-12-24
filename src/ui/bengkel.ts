// Bengkel: beli dan pasang rim, sayap dan jalur.
import { sound } from '../bunyi.ts';
import { CARS } from '../kereta/senarai.ts';
import { ALAT } from '../teras/alat.ts';
import type { JenisAlat } from '../teras/jenis.ts';
import { papar } from '../teras/keadaan.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, dekat, num } from '../teras/util.ts';
import { garage } from './garaj.ts';
import { panel } from './panel.ts';

function buka(k: JenisAlat, yakin = -1, kurang = -1) {
  const { tajuk, senarai } = ALAT[k],
    hyper = CARS[papar.viewing].badan === 'hyper' && k !== 'rim';
  panel(
    tajuk,
    (hyper ? `<p>${CARS[papar.viewing].name} keeps its own bodywork. Your choice shows on every other car.</p>` : '') +
      `<div class="pilihan">${senarai
        .map(
          ({ nama, harga }, i) =>
            `<button data-i="${i}" aria-pressed="${save.alat[k] === i}" class="${i === yakin ? 'yakin' : ''}"><b>${nama}</b><small>${i === kurang ? 'Too few coins' : i === yakin ? 'Tap again to buy' : save.alat[k] === i ? 'Fitted' : save.milik[k].includes(i) ? 'Owned' : `<i class="dot"></i>${num(harga)}`}</small></button>`,
        )
        .join('')}</div><p>Coins: ${num(save.coins)}</p>`,
  );
  $('pB').onclick = (e) => {
    const b = dekat(e, '[data-i]');
    if (!b) return;
    const i = Number(b.dataset.i);
    if (!save.milik[k].includes(i)) {
      if (save.coins < senarai[i].harga) return buka(k, -1, i);
      if (i !== yakin) return buka(k, i);
      save.coins -= senarai[i].harga;
      save.milik[k] = [...save.milik[k], i];
      sound.buy();
    }
    save.alat[k] = i;
    store();
    garage();
    buka(k);
  };
}
$('alat').onclick = (e) => {
  const k = dekat(e, '[data-k]')?.dataset.k as JenisAlat | undefined;
  if (k) buka(k);
};
