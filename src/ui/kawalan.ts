// Butang, leretan dan papan kekunci.
import { sound } from '../bunyi.ts';
import { bayar, pause, revive, start, toMenu } from '../jalan/aliran.ts';
import { boost, move } from '../jalan/peraturan.ts';
import { D, G, modDrift } from '../teras/keadaan.ts';
import { save, store } from '../teras/simpanan.ts';
import { $, dekat } from '../teras/util.ts';
import { browse, garage } from './garaj.ts';

$('play').onclick = () => start();
$('again').onclick = () => start(G.jenis);
$('home').onclick = toMenu;
$('revive').onclick = revive;
$('quit').onclick = () => {
  bayar();
  store();
  toMenu();
};
$('pause').onclick = () => {
  lepasSemua();
  pause(true);
};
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
/** Jari dan kekunci yang sedang ditahan dalam mod drift; yang terakhir menang. */
const jari = new Map<number | string, number>();
const arahDrift = () => (D.arah = [...jari.values()].pop() ?? 0);
const lepas = (k: number | string) => {
  if (jari.delete(k)) arahDrift();
};
const lepasSemua = () => {
  jari.clear();
  D.arah = 0;
};
let px: number | null = null;
let py = 0;
let up = false;
addEventListener('pointerdown', (e) => {
  if (dekat(e, 'button,.card')) return;
  if (modDrift() && G.mode === 'play') {
    // tahan sebelah kiri atau kanan skrin untuk drift
    jari.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1);
    arahDrift();
    return;
  }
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
for (const n of ['pointerup', 'pointercancel'] as const)
  addEventListener(n, (e) => {
    px = null;
    lepas(e.pointerId);
  });
addEventListener('keyup', (e) => lepas(e.key.toLowerCase()));
addEventListener('blur', lepasSemua);
addEventListener('keydown', (e) => {
  if (e.repeat || dekat(e, 'input') || !$('panel').hidden) return;
  const k = e.key.toLowerCase();
  const arah = k === 'arrowleft' || k === 'a' ? -1 : k === 'arrowright' || k === 'd' ? 1 : 0;
  if (arah && modDrift() && G.mode === 'play') {
    jari.set(k, arah);
    arahDrift();
  } else if (arah) (G.mode === 'menu' ? browse : move)(arah);
  else if ((k === 'arrowup' || k === ' ' || k === 'w') && G.mode === 'play') {
    e.preventDefault();
    boost();
  } else if (k === 'escape' || k === 'p') pause(G.mode !== 'pause');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    lepasSemua();
    pause(true);
  }
});
document.addEventListener(
  'touchmove',
  (e) => {
    if (!dekat(e, '.scroll')) e.preventDefault();
  },
  { passive: false },
);
