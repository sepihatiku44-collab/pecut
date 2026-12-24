// Bos lori: model dan tingkah laku.
import * as THREE from 'three';
import { sound } from '../bunyi.ts';
import { trail } from './barang.ts';
import { BLOCK, letak, fling, pool } from './trafik.ts';
import { blobGeo, blobMat, carMat } from '../paparan/bahan.ts';
import { brush } from '../paparan/bentuk.ts';
import { lampMat } from '../paparan/dunia.ts';
import { burst } from '../paparan/kesan.ts';
import { scene } from '../paparan/pemapar.ts';
import { B, FLOW, G, P, papar } from '../teras/keadaan.ts';
import { catat } from '../teras/simpanan.ts';
import { $, clamp, laneX, pick } from '../teras/util.ts';
import { toast } from '../ui/skrin.ts';

// bos: lori gergasi yang melontar tong
const bosLen = 11;
export const bos = new THREE.Group();
{
  const b = brush(),
    l = brush(),
    tong = (x: number, y: number, z: number, c: string) => {
      const g = new THREE.CylinderGeometry(0.5, 0.5, 1.15, 12);
      g.translate(x, y, z);
      b.put(g, c);
      for (const q of [-0.3, 0.3]) {
        const r = new THREE.CylinderGeometry(0.53, 0.53, 0.08, 12);
        r.translate(x, y + q, z);
        b.put(r, '#2a2430');
      }
    };
  b.box(3, 0.4, 10.4, 0, 0.95, 0, '#2a2733');
  b.box(3.1, 2.7, 2.7, 0, 2.5, -3.7, '#7a1420');
  b.box(2.7, 1, 0.1, 0, 3.1, -5.08, '#10131a');
  b.box(2.5, 0.7, 1.6, 0, 4.15, -3.5, '#5c0e18'); // kepala lori
  for (const s of [-1, 1]) {
    b.box(0.16, 1.2, 7, s * 1.5, 1.8, 1.45, '#7a1420');
    for (let i = 0; i < 5; i++) b.box(0.2, 1.7, 0.2, s * 1.5, 2.1, -1.8 + i * 1.6, '#3a3542');
    const p = new THREE.CylinderGeometry(0.17, 0.17, 3.4, 8);
    p.translate(s * 1.35, 3.8, -2.15);
    b.put(p, '#b9bdc8');
    for (const z of [-3.6, 1.7, 3.2, 4.6]) {
      const g = new THREE.CylinderGeometry(0.68, 0.68, 0.5, 12);
      g.rotateZ(Math.PI / 2);
      g.translate(s * 1.35, 0.68, z);
      b.put(g, '#15141b');
    }
    l.box(0.55, 0.3, 0.08, s * 1.1, 1.75, 5.3, '#ff2036');
  }
  for (let i = 0; i < 8; i++) b.box(0.4, 0.62, 0.14, -1.4 + i * 0.4, 1.15, 5.24, i % 2 ? '#15141b' : '#ffc21a');
  b.box(3, 0.16, 7, 0, 1.25, 1.5, '#4a4552');
  for (let i = 0; i < 5; i++)
    for (const x of [-0.8, 0.35])
      tong(x + (i % 2) * 0.3, 1.95, -1.2 + i * 1.25, (i + (x > 0 ? 1 : 0)) % 2 ? '#ff7a1a' : '#2f8f6a');
  for (let i = 0; i < 3; i++) tong(-0.1, 3.1, -0.4 + i * 1.5, '#ff7a1a');
  for (const x of [-0.55, 0.55]) l.box(0.6, 0.28, 0.08, x, 4.6, -2.65, '#ffb21a');
  bos.add(new THREE.Mesh(b.done(), carMat), new THREE.Mesh(l.done(), lampMat));
  const t = new THREE.Mesh(blobGeo, blobMat);
  t.position.y = 0.03;
  t.scale.set(4.6, 1, 13);
  bos.add(t);
  bos.traverse((o) => (o.frustumCulled = false));
  bos.visible = false;
  scene.add(bos);
}
// bos setiap 5 km. Tewas apabila 10 gelombang tong dielak, atau lebih cepat jika dirempuh dengan nitro.
export function bosOff() {
  B.st = 'off';
  bos.visible = false;
  $('bos').hidden = true;
}
const bosLuka = (n: number) => {
  B.hp = Math.max(0, B.hp - n);
  $('bos').style.setProperty('--w', B.hp + '%');
};
function bosTewas() {
  B.st = 'mati';
  B.t = 0;
  B.n++;
  $('bos').hidden = true;
  const h = 100 * B.n;
  G.coins += h;
  G.score += 5000;
  catat('coin', h);
  papar.shake = 1;
  sound.crash();
  sound.power();
  toast('Boss down!', '+' + h);
  for (let i = 0; i < 4; i++)
    burst(
      B.x + (Math.random() - 0.5) * 3,
      1 + Math.random() * 3,
      B.z + (Math.random() - 0.5) * 8,
      34,
      i % 2 ? '#ffb040' : '#ff5a2a',
      24,
    );
  trail(laneX(G.lane), laneX(G.lane), Math.min(-60, B.z), 40);
  G.row = -250;
  G.bossAt = Math.floor(G.dist / 5000 + 1) * 5000;
  G.workAt = Math.max(G.workAt, G.dist + 600);
  G.copAt = Math.max(G.copAt, G.dist + 900);
}
/** Lontar satu gelombang tong. Lorong G.path dibiarkan kosong dan sentiasa bersebelahan dengan yang sebelumnya. */
function bosLontar() {
  G.prevPath = G.path;
  G.path = clamp(G.path + pick([-1, 0, 1]), 0, 3);
  const lain = [0, 1, 2, 3].filter((l) => l !== G.path).sort(() => Math.random() - 0.5);
  if (G.path !== G.prevPath) lain.sort((a, b) => Number(b === G.prevPath) - Number(a === G.prevPath));
  const n = 1 + (Math.random() < 0.65 ? 1 : 0) + (B.n > 0 && Math.random() < 0.3 ? 1 : 0);
  for (const l of lain.slice(0, n))
    letak(BLOCK.tong, l, B.x, B.z + bosLen / 2, { still: true, y: 2.6, toss: { t: 0, x0: B.x } })?.s.scale.set(2, 1, 1.6);
  B.lane = lain[0];
  if (Math.random() < 0.5) trail(laneX(G.path), laneX(G.path), B.z + bosLen / 2 - 6, 11);
  sound.bump();
}
export function bosStep(dt: number, play: boolean) {
  if (B.st === 'off') {
    if (play && G.dist > G.bossAt && G.wait <= 0 && P.st === 'off') {
      B.st = 'call';
      B.t = 0;
      toast('Road boss ahead!');
      sound.siren(true);
    }
    return;
  }
  B.t += dt;
  B.inv = Math.max(0, B.inv - dt);
  if (B.st === 'mati') {
    B.z += G.go * 0.55;
    B.x += B.sisi * 6 * dt;
    bos.position.y = Math.max(0, Math.sin(Math.min(1, B.t) * Math.PI) * 2.6);
    bos.rotation.z -= B.sisi * dt * 1.6;
    if (B.z > 26 || B.t > 4) bosOff();
    return;
  }
  if (!play) {
    B.z -= FLOW * dt;
    return;
  }
  const jauh = -clamp(G.v * 1.5, 48, 92) - bosLen / 2;
  if (B.st === 'call') {
    if (!pool.some((c) => c.on && c.z < 4)) {
      B.st = 'enter';
      B.hp = 100;
      B.x = laneX(1.5);
      B.z = -230;
      B.lane = 1;
      B.cd = 0.8;
      G.path = G.prevPath = G.lane;
      bos.visible = true;
      bos.rotation.z = 0;
      bos.position.y = 0;
      $('bos').hidden = false;
      bosLuka(0);
      if (!B.n) toast('Dodge! Ram it with nitro');
    }
    return;
  }
  if (B.st === 'enter') {
    B.z += 75 * dt;
    if (B.z >= jauh) B.st = 'fight';
  } else {
    const kejar = G.boost > 0 && B.inv <= 0,
      had = Math.abs(B.x - G.x) < 3.3 ? 40 : -bosLen / 2 - 5;
    B.z = kejar ? Math.min(had, B.z + 62 * dt) : B.z + clamp(jauh - B.z, -60 * dt, 40 * dt);
    if (kejar && B.z > -bosLen / 2 - 2.4 && Math.abs(B.x - G.x) < 3.3) {
      B.inv = 1.2;
      B.z -= 3;
      papar.shake = 0.9;
      sound.smash();
      burst(G.x, 1.4, -3, 50, '#ffc060', 20);
      G.score += 1000;
      toast('Direct hit!', '+1,000');
      G.boost = Math.min(G.boost, 0.25);
      G.smashN++;
      catat('smash');
      bosLuka(40);
      G.path = G.prevPath = G.lane;
      for (const c of pool)
        if (c.on && c.f.kind === 'tong' && !c.fly) {
          c.toss = null;
          fling(c);
        }
    }
    B.cd -= dt;
    if (!kejar && B.hp > 0 && B.inv <= 0 && B.cd <= 0 && B.z < jauh + 6) {
      B.cd = Math.max(1.1, 1.5 - B.n * 0.08);
      bosLontar();
      bosLuka(10);
      G.energy = Math.min(100, G.energy + 14);
    }
  }
  if (G.boost <= 0) B.x += clamp((laneX(clamp(B.lane, 0.15, 2.85)) - B.x) * 2.4, -5, 5) * dt;
  if (B.hp <= 0 && B.inv <= 0 && !pool.some((c) => c.on && c.f.kind === 'tong' && !c.fly && c.z < 2)) {
    B.sisi = B.x > 0 ? 1 : -1;
    bosTewas();
  }
}
