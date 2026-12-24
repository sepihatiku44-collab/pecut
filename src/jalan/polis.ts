// Kereta polis: model dan tingkah laku.
import * as THREE from 'three';
import { sound } from '../bunyi.ts';
import { trail } from './barang.ts';
import { die } from './peraturan.ts';
import { fling, letak, pool, vehicle } from './trafik.ts';
import { blobGeo, blobMat, carMat } from '../paparan/bahan.ts';
import { tambahCahaya } from '../paparan/neon.ts';
import { bend, scene } from '../paparan/pemapar.ts';
import { acak } from '../teras/acak.ts';
import { getar } from '../teras/getar.ts';
import { B, FLOW, G, HIT_X, P, khas, modDrift, papar } from '../teras/keadaan.ts';
import { catat } from '../teras/simpanan.ts';
import { $, clamp, laneX, num } from '../teras/util.ts';
import { toast } from '../ui/skrin.ts';

const COPF = vehicle(
  'sedan',
  '#f7f8fa',
  (b) => b.box(1.2, 0.09, 0.34, 0, 1.49, -0.1, '#22222a'),
  (b) => {
    b.tampal(
      'sisi',
      'mix',
      '#1743a8',
      [
        [-1.95, 0.5],
        [1.85, 0.5],
        [1.85, 0.74],
        [-1.95, 0.74],
      ],
      0.005,
    );
    b.tampal(
      'atas',
      'mix',
      '#1743a8',
      [
        [1.2, 0],
        [2.0, 0],
        [2.0, 0.3],
        [1.3, 0.42],
      ],
      0.005,
    );
  },
);
export const cop = new THREE.Group();
const copCar = new THREE.Mesh(COPF.geo, carMat);
export const copLamp = (
  [
    ['#ff2036', -0.36],
    ['#2f6bff', 0.36],
  ] as const
).map(([c, x]) => {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.2, 0.3).translate(x, 1.62, -0.1),
    bend(new THREE.MeshBasicMaterial({ color: c, toneMapped: false })),
  );
  return m;
});
const copBlob = new THREE.Mesh(blobGeo, blobMat);
copBlob.position.y = 0.03;
copBlob.scale.set(2.7, 1, 5.4);
tambahCahaya(...copLamp.map((m) => m.material));
cop.add(copCar, copBlob, ...copLamp);
cop.traverse((o) => (o.frustumCulled = false));
cop.visible = false;
scene.add(cop);
// polis: muncul dari belakang, memintas, kemudian brek di lorong pemain. Tiga cubaan.
export function copOff() {
  P.st = 'off';
  cop.visible = false;
  $('siren').classList.remove('on');
}
function copEnd(teks: string, mata: number) {
  copOff();
  G.score += mata;
  toast(teks, '+' + num(mata));
  G.row = -250;
  G.copAt = G.dist + 2600 + acak() * 1200;
  catat('cop');
}
export function copStep(dt: number, play: boolean) {
  if (P.st === 'off') {
    if (
      play &&
      G.jenis !== 'masa' &&
      !modDrift() &&
      G.dist > G.copAt &&
      G.wait <= 0 &&
      B.st === 'off' &&
      G.dist < G.bossAt - 900
    ) {
      P.st = 'call';
      P.t = 0;
      P.n = 0;
      G.energy = Math.min(100, G.energy + 30);
      toast('Police chase!');
      $('siren').classList.add('on');
    }
    return;
  }
  const beat = Math.floor(P.t / 0.36);
  P.t += dt;
  if (play && Math.floor(P.t / 0.36) !== beat && (P.st !== 'call' || P.t < 2.5)) sound.siren(Math.floor(P.t / 0.36) % 2 === 1);
  if (!play) {
    P.z -= FLOW * dt;
    return;
  }
  const enter = () => {
    P.st = 'enter';
    P.lane = G.lane === 0 ? 1 : G.lane === 3 ? 2 : G.lane + (acak() < 0.5 ? -1 : 1);
    P.x = laneX(P.lane);
    P.z = 15;
    cop.visible = true;
  };
  if (P.st === 'call') {
    if (!pool.some((c) => c.on && c.z < 4)) enter();
    return;
  }
  if (P.st === 'enter') {
    const sekat = Math.abs(P.x - G.x) < 2.3;
    P.z = sekat && P.z > 5 ? Math.max(6.5, P.z - 16 * dt) : P.z - 17 * dt;
    if (sekat && P.z > 5) {
      P.lane = G.lane === 0 ? 1 : G.lane - 1;
    }
    if (P.z < -26) {
      P.st = 'hunt';
      P.cd = 1.5 + acak() * 0.5;
    }
  } else if (P.st === 'hunt') {
    P.cd -= dt;
    if (P.cd > 0.6) P.lane = G.lane;
    if (P.cd <= 0) {
      P.st = 'ram';
      P.near = false;
    }
    if (G.boost > 0) P.z += 16 * dt;
  } else if (P.st === 'ram') {
    P.z += (G.boost > 0 ? 40 : 27 + Math.min(8, G.t / 30)) * dt;
    if (P.z > 4 && !P.near) {
      P.near = true;
      G.nearN++;
      catat('near');
      G.score += 200;
      G.energy = Math.min(100, G.energy + 22);
      toast('Near miss!', '+200');
      getar(25);
      sound.near();
    }
    if (P.z > 15) {
      if (++P.n >= (khas('hantu') ? 2 : 3)) return copEnd('Escaped!', 1000);
      enter();
    }
  }
  P.x += clamp((laneX(P.lane) - P.x) * 6, -11, 11) * dt;
  if (P.st === 'enter' && Math.abs(P.z) < 5.5 && Math.abs(P.x - G.x) < 2.4 && G.boost <= 0) P.x = G.x + (P.x < G.x ? -2.4 : 2.4); // tolak ke tepi, bukan menembusi pemain
  if (Math.abs(P.z) < COPF.len / 2 + 1.95 && Math.abs(P.x - G.x) < HIT_X && (P.st !== 'enter' || G.boost > 0)) {
    const lontar = () => {
      const c = letak(COPF, P.lane, P.x, P.z);
      if (c) fling(c);
    };
    if (G.boost > 0 || G.safe > 0 || G.shield) {
      if (!(G.boost > 0 || G.safe > 0)) {
        G.shield = 0;
        G.safe = 1.2;
      }
      lontar();
      papar.shake = 0.6;
      sound.smash();
      G.smashN++;
      catat('smash');
      trail(laneX(G.lane), laneX(G.lane), -70, 40);
      copEnd('Police smashed!', 2000);
    } else {
      papar.shake = 1;
      lontar();
      copOff();
      die();
    }
  }
}
