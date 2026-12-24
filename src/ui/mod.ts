// Panel pilihan mod: tanpa had, cabaran harian dan Time Attack.
import { start } from '../jalan/aliran.ts';
import { CARS } from '../kereta/senarai.ts';
import { hariCabaran, keretaCabaran } from '../teras/cabaran.ts';
import type { JenisPusingan } from '../teras/jenis.ts';
import { save } from '../teras/simpanan.ts';
import { $, dekat, num } from '../teras/util.ts';
import { panel } from './panel.ts';

$('mod').onclick = () => {
  const hari = hariCabaran(),
    k = keretaCabaran(hari, CARS.length),
    hariIni = save.cabaran?.hari === hari ? save.cabaran.skor : 0,
    kad = (j: JenisPusingan, tajuk: string, teks: string, rekod: number, gambar = '') =>
      `<button class="mod" data-j="${j}">${gambar}<b>${tajuk}</b><span>${teks}</span><small>${rekod ? 'Best ' + num(rekod) : 'Not played yet'}</small></button>`;
  panel(
    'Modes',
    kad('biasa', 'Endless', 'Drive until you crash.', save.best) +
      kad(
        'harian',
        'Daily challenge',
        `Same road for everyone, in the ${CARS[k].name}.`,
        hariIni,
        `<img src="icons/cars/${k}.webp" alt="" width="200" height="130">`,
      ) +
      kad('drift', 'Drift', '60 seconds. Hold a side to slide, link corners for combos.', save.bestDrift) +
      kad('touge', 'Touge', 'Drift a mountain road. Touch the rail and it is over.', save.bestTouge) +
      kad('masa', 'Time attack', '60 seconds. Near misses add time.', save.bestMasa),
  );
  $('pB').onclick = (e) => {
    const j = dekat(e, '[data-j]')?.dataset.j as JenisPusingan | undefined;
    if (j) start(j);
  };
};
