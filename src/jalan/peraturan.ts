// Peraturan permainan: satu langkah simulasi, gerakan, nitro dan perlanggaran.
import { sound } from '../bunyi.ts';
import { POWER, coins, gifts } from './barang.ts';
import { bosOff, bosStep } from './bos.ts';
import { copOff, copStep } from './polis.ts';
import { fling, hide, pool, spawnRow, spawnWorks } from './trafik.ts';
import { CARS } from '../kereta/senarai.ts';
import { SEG, THEMES, dress, segs, setTheme, toll } from '../paparan/dunia.ts';
import { burst } from '../paparan/kesan.ts';
import { rig } from '../paparan/pemapar.ts';
import { B, BONUS, FLOW, G, HIT_X, MAGNET, P, cruise, nosTime, papar } from '../teras/keadaan.ts';
import { catat, save } from '../teras/simpanan.ts';
import { $, atur, clamp, laneX, lerp, smoothstep } from '../teras/util.ts';
import { toast } from '../ui/skrin.ts';

export function reset() {
  atur(G, {
    t: 0,
    dist: 0,
    score: 0,
    coins: 0,
    lane: 1,
    x: laneX(1),
    vx: 0,
    v: 14,
    energy: 30,
    boost: 0,
    magnet: 0,
    shield: 0,
    safe: 0,
    combo: 0,
    comboT: 0,
    theme: 0,
    nearN: 0,
    smashN: 0,
    row: -95,
    path: 1,
    prevPath: 1,
    gift: 5,
    roll: 0,
    spin: 0,
    dead: 0,
    dbl: 0,
    slow: 0,
    wait: 0,
    workAt: 650,
    copAt: 2300,
    revived: false,
    banked: 0,
  });
  copOff();
  bosOff();
  G.bossAt = 5000;
  B.n = 0;
  toll.visible = false;
  G.rows = [];
  for (const c of pool) hide(c);
  for (const c of coins) c.on = false;
  for (const g of gifts) {
    g.on = false;
    g.g.visible = false;
  }
  rig.rotation.set(0, 0, 0);
  rig.position.set(G.x, 0, 0);
  setTheme(0, true);
}
export function move(d: number) {
  if (G.mode !== 'play') return;
  const to = clamp(G.lane + d, 0, 3);
  if (to === G.lane) return;
  const ahead = pool.filter((c) => c.on && !c.fly && Math.abs(c.x - laneX(G.lane)) < 1.2 && c.z < 0).sort((a, b) => b.z - a.z)[0];
  if (ahead && G.boost <= 0) {
    const gap = (-ahead.z - ahead.f.len / 2 - 2.1) / (ahead.still ? G.v : G.v - FLOW);
    if (gap > 0 && gap < 0.62) {
      G.combo = G.comboT > 0 ? G.combo + 1 : 1;
      G.comboT = 4;
      G.nearN++;
      catat('near');
      const p = 100 * G.combo;
      G.score += p;
      G.energy = Math.min(100, G.energy + 14);
      toast(G.combo > 1 ? `Near miss! x${G.combo}` : 'Near miss!', `+${p}`);
      sound.near();
    }
  }
  G.lane = to;
  sound.swipe();
}
export function boost() {
  if (G.mode !== 'play' || G.energy < 100 || G.boost > 0) return;
  G.boost = nosTime();
  G.energy = 0;
  papar.nosT = 0;
  catat('nitro');
  sound.nitro(G.boost);
  toast('NITRO!');
}
export function die() {
  G.mode = 'dead';
  G.dead = 0;
  G.impact = G.v;
  G.spin = (Math.random() < 0.5 ? -1 : 1) * 7;
  burst(G.x, 1, -2, 60, '#ffb040', 20);
  sound.crash();
  $('fade').animate([{ opacity: 0.75 }, { opacity: 0 }], 350);
}
export function step(dt: number) {
  const play = G.mode === 'play';
  if (G.mode === 'dead') {
    G.dead += dt;
    G.v = Math.max(0, G.v - G.impact * dt * 0.95);
  }
  if (play) {
    G.t += dt;
    const goal = cruise(G.t) * (G.boost > 0 ? 1.65 : 1);
    G.v += (goal - G.v) * Math.min(1, dt * (G.boost > 0 ? 3.5 : 1.6));
    for (const k of ['boost', 'magnet', 'safe', 'comboT', 'dbl', 'slow'] as const) {
      const was = G[k];
      G[k] = Math.max(0, G[k] - dt);
      if (k === 'boost' && was > 0 && !G.boost) G.safe = 1.1;
    }
    if (G.boost <= 0) G.energy = Math.min(100, G.energy + dt * 1.6);
  }
  const go = G.v * dt,
    rel = (G.v - (play ? FLOW : Math.min(FLOW, G.v))) * dt;
  G.go = go;
  G.dist += go;
  if (play) {
    G.kmQ += go;
    if (G.kmQ > 100) {
      catat('dist', 100);
      G.kmQ -= 100;
    }
  }
  if (play) G.score += go * (G.boost > 0 ? 3 : 1) * BONUS(save.up.bonus);
  // kereta pemain
  const tx = laneX(G.lane),
    grip = CARS[papar.viewing].grip,
    want = clamp((tx - G.x) * 11 * grip, -17 * grip, 17 * grip);
  if (play) {
    G.vx += (want - G.vx) * Math.min(1, dt * 22);
    G.x += G.vx * dt;
  } else if (G.mode === 'dead') {
    G.vx *= 1 - dt * 2;
    G.x = clamp(G.x + G.vx * dt, -6.3, 6.3);
  }
  // trafik
  for (const c of pool)
    if (c.on) {
      if (c.fly) {
        c.fly += dt;
        c.vy -= 26 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.z += go + c.vz * dt;
        if (c.y < 0) {
          c.y = 0;
          c.vy *= -0.35;
        }
        if (c.fly > 2.2 || c.z > 25) hide(c);
        continue;
      }
      c.z += c.still ? go : rel;
      if (c.toss) {
        const q = (c.toss.t = Math.min(1, c.toss.t + dt * 2.4));
        c.x = lerp(c.toss.x0, laneX(c.lane), q);
        c.y = 2.6 * (1 - q) + Math.sin(q * Math.PI) * 1.6;
        if (q === 1) {
          c.y = 0;
          c.toss = null;
        }
      }
      if (c.turn && c.z > c.turn.at * 1.7 && c.turn.t < 1) {
        if (c.z > c.turn.at) {
          c.turn.t = Math.min(1, c.turn.t + dt * 1.6);
          c.x = lerp(laneX(c.lane), laneX(c.turn.to), smoothstep(c.turn.t, 0, 1));
        }
      }
      const dz = Math.abs(c.z),
        dx = Math.abs(c.x - G.x);
      const kena = play && dz < c.f.len / 2 + 1.95 && dx < HIT_X;
      if (kena && c.f.soft) {
        if (!c.hit) {
          c.hit = true;
          const kebal = G.boost > 0 || G.safe > 0;
          if (!c.f.flat) fling(c);
          if (!kebal || !c.f.flat) sound.bump();
          if (!kebal) {
            papar.shake = Math.max(papar.shake, 0.6);
            G.energy = Math.max(0, G.energy - 20);
            G.combo = G.comboT = 0;
            if (c.f.flat) G.v *= 0.72;
            toast(c.f.flat ? 'Pothole!' : 'Cones hit!');
          }
        }
      } else if (kena) {
        if (G.boost > 0 || G.safe > 0) {
          fling(c);
          G.smashN++;
          catat('smash');
          G.score += 250;
          toast('Smash!', '+250');
          sound.smash();
          papar.shake = 0.35;
        } else if (G.shield) {
          G.shield = 0;
          G.safe = 1.2;
          fling(c);
          toast('Shield broken');
          sound.smash();
          papar.shake = 0.5;
        } else {
          papar.shake = 1;
          fling(c);
          die();
        }
      }
      if (c.z > 16) hide(c);
    }
  for (const c of coins)
    if (c.on) {
      c.z += go;
      const dx = G.x - c.x,
        dz = -c.z;
      if (play && G.magnet > 0 && dz < 26 && dz > -3) c.got = Math.min(1, c.got + dt * 3.2);
      if (c.got) {
        c.x += dx * Math.min(1, dt * 14 * c.got);
        c.z += dz * Math.min(1, dt * 7 * c.got);
      }
      if (play && Math.abs(G.x - c.x) < 1.35 && Math.abs(c.z) < 2.5) {
        c.on = false;
        const nilai = G.dbl > 0 ? 2 : 1;
        G.coins += nilai;
        catat('coin', nilai);
        G.score += 10;
        if (G.boost <= 0) G.energy = Math.min(100, G.energy + 1.5);
        burst(c.x, 1, -1.5, 3, '#ffd850', 5);
        sound.coin();
      } else if (c.z > 9) c.on = false;
    }
  for (const g of gifts)
    if (g.on) {
      g.z += go;
      if (play && Math.abs(G.x - g.x) < 1.6 && Math.abs(g.z) < 2.6) {
        g.on = false;
        g.g.visible = false;
        if (g.kind === 'magnet') G.magnet = G.magnetMax = MAGNET(save.up.magnet);
        else if (g.kind === 'shield') G.shield = 1;
        else if (g.kind === 'dbl') G.dbl = 10;
        else G.slow = 3.6;
        catat('gift');
        toast(POWER[g.kind].name);
        sound.power();
        burst(g.x, 1, -1, 20, POWER[g.kind].col, 9);
      } else if (g.z > 9) {
        g.on = false;
        g.g.visible = false;
      }
    }
  for (const r of G.rows) {
    r.z += rel;
    r.end += rel;
  }
  while (G.rows[0] && G.rows[0].end > 3) G.rows.shift();
  if (G.wait > 0) {
    G.wait -= go;
    if (G.wait <= 0) G.row = -250;
  } else G.row += rel;
  copStep(dt, play);
  bosStep(dt, play);
  if (play) {
    let guard = 0;
    const lapang = () => G.wait <= 0 && P.st === 'off' && (B.st === 'off' || B.st === 'mati');
    while (lapang() && G.row > -250 && guard++ < 12) {
      if (G.dist > G.workAt && G.row < -200) spawnWorks();
      else spawnRow();
    }
  }
  const kerja = pool.find((c) => c.on && c.still && c.f.kind === 'pagar' && !c.fly);
  if (play && kerja && kerja.z > -120 && !G.warned) {
    G.warned = true;
    toast('Roadworks!');
  } else if (!kerja) G.warned = false;
  const hingga = 1400 - (G.dist % 1400);
  if (toll.visible) {
    toll.position.z += go;
    if (toll.position.z > 24) toll.visible = false;
  } else if (play && B.st === 'off' && hingga < 300 && hingga > 200) {
    toll.visible = true;
    toll.position.z = -hingga;
  }
  const th = Math.floor(G.dist / 1400) % THEMES.length;
  if (play && th !== G.theme) {
    setTheme(th);
    toast(THEMES[th].name);
  }
  for (const s of segs) {
    s.g.position.z += go;
    if (s.g.position.z > SEG + 14) {
      s.g.position.z -= SEG * segs.length;
      dress(s, THEMES[G.theme].set);
    }
  }
}
