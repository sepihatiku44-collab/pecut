// Simpanan pemain dalam pelayar.
import { sound } from '../bunyi.ts';
import type { JenisMisi, Simpanan } from './jenis.ts';
import { kira, semak } from './misi.ts';
import { toast } from '../ui/skrin.ts';

const KEY = 'pecut-v1';
export let save: Simpanan = {
  coins: 0,
  best: 0,
  paint: 0,
  own: [0],
  car: 0,
  cars: [0],
  up: { nitro: 0, magnet: 0, bonus: 0 },
  mute: false,
  set: {
    q: 'auto',
    music: 100,
    fx: 100,
    big: false,
    left: false,
    shake: !matchMedia('(prefers-reduced-motion:reduce)').matches,
    getar: true,
  },
  bestMasa: 0,
  alat: { rim: 0, sayap: 0, jalur: 0 },
  milik: { rim: [0], sayap: [0, 1], jalur: [0, 1] },
};
try {
  const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Simpanan> | null;
  if (s)
    save = {
      ...save,
      ...s,
      up: { ...save.up, ...s.up },
      set: { ...save.set, ...s.set },
      alat: { ...save.alat, ...s.alat },
      milik: { ...save.milik, ...s.milik },
    };
} catch {
  /* storan tidak tersedia */
}
export const store = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* main tanpa simpanan */
  }
};
semak(save);
export const catat = (k: JenisMisi, n = 1) => {
  const h = kira(save, k, n);
  if (h) {
    save.coins += h;
    store();
    later(() => {
      toast('Mission done!', '+' + h);
      sound.buy();
    });
  }
};
let laterT: ReturnType<typeof setTimeout> | undefined;
const later = (f: () => void) => {
  clearTimeout(laterT);
  laterT = setTimeout(f, 900);
};
