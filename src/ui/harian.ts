// Ganjaran harian: naik setiap hari berturut-turut, kitaran 7 hari.
import { sound } from '../bunyi.ts';
import { HARIAN, kiraHarian } from '../teras/harian.ts';
import { hariIni } from '../teras/misi.ts';
import { save, store } from '../teras/simpanan.ts';
import { $ } from '../teras/util.ts';
import { garage } from './garaj.ts';
import { panel } from './panel.ts';

export const statusHarian = () => kiraHarian(save.masuk);
export const harian = () => {
  const { boleh, kali } = statusHarian(),
    ke = boleh ? kali % 7 : (kali - 1) % 7,
    hari = boleh ? kali + 1 : kali;
  panel(
    'Daily reward',
    `<p>${boleh ? (kali ? `${hari} days in a row. Keep it going!` : 'Come back every day for bigger rewards.') : `Claimed! Come back tomorrow for ${HARIAN[kali % 7]} coins.`}</p><div id="harian7">${HARIAN.map((h, i) => `<div class="${i < ke || (!boleh && i === ke) ? 'dah' : i === ke ? 'kini' : ''}"><small>Day ${i + 1}</small><i class="dot"></i><b>${h}</b></div>`).join('')}</div>${boleh ? `<button class="go" id="ambil">Claim <i class="dot"></i>${HARIAN[ke]}</button>` : ''}`,
  );
  if (boleh)
    $('ambil').onclick = () => {
      if (!statusHarian().boleh) return;
      save.coins += HARIAN[ke];
      save.masuk = { hari: hariIni(), kali: kali + 1 };
      store();
      sound.buy();
      garage();
      harian();
    };
};
$('harian').onclick = harian;
// pemain baharu melihatnya selepas pusingan pertama
export const tawarHarian = () => {
  if (statusHarian().boleh && (save.best || save.coins)) harian();
};
