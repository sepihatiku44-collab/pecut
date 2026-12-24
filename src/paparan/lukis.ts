// Lukisan setiap bingkai: menyalin keadaan permainan ke dalam adegan.
import * as THREE from 'three';
import { sound } from '../bunyi.ts';
import { coinMesh, coins, gifts } from '../jalan/barang.ts';
import { bos } from '../jalan/bos.ts';
import { cop, copLamp } from '../jalan/polis.ts';
import { ANGKA, THEMES, WARNA, hemi, lampMat, lukisPemandangan, now, rain, rainU, roadTex, sky, sun, towerMat } from './dunia.ts';
import { nitroFx, shade, shieldBall, sparkGeo, sparkPos, sparks, streak, streaks } from './kesan.ts';
import { lukisTrafik } from './lukisTrafik.ts';
import { lukisAdegan } from './neon.ts';
import { camera, curveU, kabus, rig, scene } from './pemapar.ts';
import { selekoh } from '../jalan/drift.ts';
import { lukisTayar } from './kesanTayar.ts';
import { B, D, G, P, kereta, modDrift, papar } from '../teras/keadaan.ts';
import { save } from '../teras/simpanan.ts';
import { V, clamp, laneX, lerp } from '../teras/util.ts';

const mx = new THREE.Matrix4();
const qt = new THREE.Quaternion();
const eu = new THREE.Euler();
const one = V(1, 1, 1);
const zero = V(0, 0, 0);
const pv = V(0, 0, 0);
export const look = V(0, 1, -8);
export const eye = V(0, 5, 10);
let lengkung = 0;
export function draw(dt: number) {
  papar.clock += dt;
  const T = THEMES[G.theme],
    k = Math.min(1, dt * 0.7),
    menu = G.mode === 'menu';
  for (const q of WARNA) now[q].lerp(tmp.set(T[q]), k);
  for (const q of ANGKA) now[q] += (T[q] - now[q]) * k;
  kabus.color.copy(now.hor);
  sun.color.copy(now.sun);
  sun.intensity = now.sunI;
  hemi.color.copy(now.hemi);
  hemi.intensity = now.hemiI;
  scene.environmentIntensity = now.env;
  towerMat.emissiveIntensity = 0.25 + now.lamp * 1.5;
  sky.material.uniforms.k.value = 1 - now.lamp * now.lamp;
  lampMat.color.setScalar(0.75 + now.lamp * 0.35);
  kabus.far = 300 - now.rain * 80;
  rain.visible = now.rain > 0.02;
  rainU.uT.value = papar.clock % 160;
  rainU.uD.value = (rainU.uD.value + G.go) % 60;
  rainU.uA.value = now.rain;
  rain.position.x = G.x * 0.8;
  sound.rain(G.mode === 'play' ? now.rain : 0);
  if (bos.visible) {
    bos.position.x = B.x;
    bos.position.z = B.z;
    if (B.st !== 'mati') {
      bos.position.y = Math.abs(Math.sin(papar.clock * 9)) * 0.04;
      bos.rotation.y = clamp((laneX(B.lane) - B.x) * -0.02, -0.06, 0.06);
    }
  }
  if (cop.visible) {
    cop.position.set(P.x, 0, P.z);
    cop.rotation.y = clamp((laneX(P.lane) - P.x) * -0.05, -0.15, 0.15);
    const kunci = P.st === 'hunt' && P.cd < 0.6;
    copLamp.forEach((m, i) => (m.visible = kunci || Math.floor(papar.clock * 4) % 2 === i));
  }
  roadTex.offset.y = (roadTex.offset.y + G.go / 24) % 1;
  curveU.value.set(
    Math.sin(G.dist / 330) * 0.0011 + Math.sin(G.dist / 137) * 0.0005,
    -0.00035 + Math.sin(G.dist / 260) * 0.00045,
  );
  if (modDrift()) {
    // lengkung yang dilihat mendahului selekoh sedikit, supaya pemain sempat bersedia
    lengkung += ((selekoh(G.dist + 32) * 0.65 + selekoh(G.dist + 8) * 0.35) * 0.0034 - lengkung) * Math.min(1, dt * 5);
    curveU.value.x = lengkung;
  }
  // kereta
  const dead = G.mode === 'dead' || G.mode === 'over';
  rig.position.x = G.x;
  if (dead) {
    G.roll += dt;
    rig.rotation.y += G.spin * dt * clamp(G.v / Math.max(1, G.impact), 0, 1);
    rig.position.y = Math.max(0, Math.sin(Math.min(1, G.dead * 1.6) * Math.PI) * 1.1);
    rig.rotation.z = Math.sin(Math.min(1, G.dead * 1.4) * Math.PI) * 0.35 * Math.sign(G.spin);
  } else {
    rig.position.y = Math.sin(papar.clock * 31) * 0.004 * (G.v / 30);
    rig.rotation.set(
      (G.squat = G.squat + ((G.boost > 0 ? 0.034 + 0.02 * Math.exp(-papar.nosT * 3) : 0) - G.squat) * Math.min(1, dt * 7)),
      menu ? papar.clock * 0.45 + 2.1 : modDrift() ? -D.sudut * 1.05 : -G.vx * 0.021,
      menu ? 0 : modDrift() ? D.sudut * 0.05 : G.vx * 0.0045,
    );
  }
  const roll = G.go / 0.35;
  for (const w of kereta().wheels) {
    const u = w.userData;
    u.spin.rotation.z -= roll * u.side;
    if (u.front) w.rotation.y = (u.side < 0 ? Math.PI : 0) + (modDrift() ? D.sudut * 0.85 : -G.vx * 0.018); // roda melawan arah semasa drift
  }
  shade.position.x = G.x;
  shade.rotation.y = rig.rotation.y;
  shieldBall.visible = !!G.shield && !dead && !menu;
  if (G.safe > 0 && !G.boost) kereta().car.visible = Math.floor(papar.clock * 14) % 2 === 0;
  else kereta().car.visible = true;
  nitroFx(dt);
  lukisTrafik(dt);
  lukisPemandangan();
  lukisTayar();
  coinMesh.material.emissive.set(G.dbl > 0 ? '#ff8a00' : '#a85a00');
  coins.forEach((c, i) => {
    eu.set(0, papar.clock * 4 + c.z * 0.12, 0);
    mx.compose(pv.set(c.x, c.y + Math.sin(papar.clock * 5 + c.z * 0.4) * 0.08, c.z), qt.setFromEuler(eu), c.on ? one : zero);
    coinMesh.setMatrixAt(i, mx);
  });
  coinMesh.instanceMatrix.needsUpdate = true;
  for (const g of gifts)
    if (g.on) {
      g.g.position.set(g.x, 1.15 + Math.sin(papar.clock * 4) * 0.12, g.z);
      g.core.rotation.y = papar.clock * 2.6;
    }
  streak.visible = papar.mutu.kilat && (G.boost > 0 || (G.v > 48 && G.mode === 'play'));
  if (streak.visible) {
    streaks.forEach((s, i) => {
      s.z += G.v * dt * 1.6;
      if (s.z > 12) s.z -= 100;
      mx.makeTranslation(s.x + G.x * 0.5, s.y, s.z);
      streak.setMatrixAt(i, mx);
    });
    streak.instanceMatrix.needsUpdate = true;
    streak.material.opacity = G.boost > 0 ? 0.2 : 0.1;
  }
  sparks.forEach((s, i) => {
    if (s.t <= 0) return;
    s.t -= dt;
    s.v.y -= 18 * dt;
    sparkPos[i * 3] += s.v.x * dt;
    sparkPos[i * 3 + 1] = s.t > 0 ? Math.max(0.05, sparkPos[i * 3 + 1] + s.v.y * dt) : -99;
    sparkPos[i * 3 + 2] += (s.v.z + G.v * 0.3) * dt;
  });
  sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true;
  // kamera
  papar.shake = Math.max(0, papar.shake - dt * 1.8);
  const wide = clamp((camera.aspect - 0.5) / 1.2, 0, 1),
    sh = save.set.shake ? papar.shake * papar.shake * 0.5 + (menu ? 0 : papar.nosP * 0.022) : 0,
    e = Math.min(1, dt * (menu ? 3 : 7));
  if (menu) {
    eye.lerp(pv.set(0.6, 2.3, lerp(11.6, 7.6, wide)), e);
    look.lerp(pv.set(0, lerp(-0.95 - clamp((1.95 - 1 / camera.aspect) * 2.4, 0, 0.9), 0.1, wide), 0), e);
  } else {
    eye.lerp(pv.set(G.x * 0.82, lerp(4.5, 3.5, wide), lerp(9.8, 7.6, wide) + (G.boost > 0 ? 1.1 : 0)), e);
    look.lerp(pv.set(G.x * 0.86, 0.9, -8), e);
  }
  camera.position.set(eye.x + (Math.random() - 0.5) * sh, eye.y + (Math.random() - 0.5) * sh, eye.z);
  camera.lookAt(look);
  const fov = (menu ? 46 : 58 + clamp(G.v - 25, 0, 60) * 0.22 + (G.boost > 0 ? 7 : 0)) - wide * 6;
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov += (fov - camera.fov) * e;
    camera.updateProjectionMatrix();
  }
  sky.position.copy(camera.position);
  lukisAdegan();
}
const tmp = new THREE.Color();
