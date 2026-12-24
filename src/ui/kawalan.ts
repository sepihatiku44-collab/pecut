// Butang, leretan dan papan kekunci.
import { sound } from '../bunyi.ts';
import { pause, revive, start, toMenu } from '../jalan/aliran.ts';
import { boost, move } from '../jalan/peraturan.ts';
import { G, papar } from '../teras/keadaan.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, dekat } from '../teras/util.ts';
import { browse, garage } from './garaj.ts';

$('play').onclick = $('again').onclick = start;
$('home').onclick = toMenu;
$('revive').onclick = revive;
$('quit').onclick = () => {
  if (save.cars.includes(papar.viewing)) {
    save.coins += G.coins - G.banked;
    G.banked = G.coins;
  }
  store();
  toMenu();
};
$('pause').onclick = () => pause(true);
$('resume').onclick = () => pause(false);
$('nitro').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  boost();
});
$('nitro').onclick = (e) => {
  if (!e.detail) boost();
};
document.querySelectorAll<HTMLElement>('.mute').forEach(
  (b) =>
    (b.onclick = () => {
      save.mute = !save.mute;
      if (!save.mute) sound.wake();
      store();
      garage();
    }),
);
let px: number | null = null;
let py = 0;
let up = false;
addEventListener('pointerdown', (e) => {
  if (dekat(e, 'button,.card')) return;
  px = e.clientX;
  py = e.clientY;
  up = false;
});
addEventListener('pointermove', (e) => {
  if (px === null) return;
  if (G.mode === 'menu') {
    if (Math.abs(e.clientX - px) > 50) {
      browse(e.clientX < px ? 1 : -1);
      px = null;
    }
    return;
  }
  const dx = e.clientX - px,
    dy = e.clientY - py,
    th = 30;
  if (Math.abs(dx) > th && Math.abs(dx) > Math.abs(dy)) {
    move(Math.sign(dx));
    px = e.clientX + Math.sign(dx) * 14;
    py = e.clientY;
  } else if (!up && dy < -55 && -dy > Math.abs(dx) * 1.4) {
    up = true;
    boost();
  }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => (px = null));
addEventListener('keydown', (e) => {
  if (e.repeat || dekat(e, 'input') || !$('panel').hidden) return;
  const k = e.key.toLowerCase();
  const arah = k === 'arrowleft' || k === 'a' ? -1 : k === 'arrowright' || k === 'd' ? 1 : 0;
  if (arah) (G.mode === 'menu' ? browse : move)(arah);
  else if ((k === 'arrowup' || k === ' ' || k === 'w') && G.mode === 'play') {
    e.preventDefault();
    boost();
  } else if (k === 'escape' || k === 'p') pause(G.mode !== 'pause');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(true);
});
document.addEventListener(
  'touchmove',
  (e) => {
    if (!dekat(e, '.scroll')) e.preventDefault();
  },
  { passive: false },
);
