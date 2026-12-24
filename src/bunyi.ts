// Bunyi dan muzik, semuanya disintesis.
import { save } from './teras/simpanan.ts';

export const sound = (() => {
  let a: AudioContext | undefined;
  // nod di bawah dicipta oleh wake() bersama a
  let muzik!: GainNode, kesan!: GainNode, bas!: GainNode, engGain!: GainNode, wet!: GainNode;
  let eng!: OscillatorNode, eng2!: OscillatorNode, filt!: BiquadFilterNode, noise!: AudioBuffer;
  let decit = 0;
  let step = 0,
    next = 0;
  const tone = (f: number, t: number, d: number, type: OscillatorType = 'square', v = 0.12, to = f) => {
    if (!a || save.mute) return;
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g).connect(bas);
    o.start(t);
    o.stop(t + d + 0.02);
  };
  const hiss = (t: number, d: number, v: number, f: number, to = f) => {
    if (!a || save.mute) return;
    const s = a.createBufferSource(),
      g = a.createGain(),
      q = a.createBiquadFilter();
    s.buffer = noise;
    s.loop = true;
    q.type = 'bandpass';
    q.frequency.setValueAtTime(f, t);
    q.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(q).connect(g).connect(bas);
    s.start(t);
    s.stop(t + d);
  };
  const BASS = [45, 45, 41, 43],
    LEAD = [0, 7, 12, 7, 15, 12, 7, 10],
    hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
  let pitch = 0,
    pitchT: ReturnType<typeof setTimeout> | undefined;
  return {
    wake() {
      if (!a) {
        try {
          a = new (
            window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
          )();
        } catch {
          return;
        }
        const master = a.createGain();
        master.gain.value = 0.7;
        master.connect(a.destination);
        muzik = a.createGain();
        kesan = a.createGain();
        muzik.connect(master);
        kesan.connect(master);
        bas = kesan;
        this.volume();
        noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        filt = a.createBiquadFilter();
        filt.type = 'lowpass';
        engGain = a.createGain();
        engGain.gain.value = 0;
        eng = a.createOscillator();
        eng2 = a.createOscillator();
        eng.type = 'sawtooth';
        eng2.type = 'square';
        eng.connect(filt);
        eng2.connect(filt);
        filt.connect(engGain).connect(kesan);
        eng.start();
        eng2.start();
        wet = a.createGain();
        wet.gain.value = 0;
        const r = a.createBufferSource(),
          rf = a.createBiquadFilter();
        r.buffer = noise;
        r.loop = true;
        rf.type = 'lowpass';
        rf.frequency.value = 3200;
        r.connect(rf).connect(wet).connect(kesan);
        r.start();
      }
      void a.resume();
    },
    volume() {
      if (a) {
        muzik.gain.value = (save.set.music / 100) ** 2;
        kesan.gain.value = (save.set.fx / 100) ** 2;
      }
    },
    engine(v: number, on: boolean) {
      if (!a) return;
      const t = a.currentTime,
        gear = (v * 0.085) % 1,
        f = 48 + gear * 46 + v * 0.55;
      eng.frequency.setTargetAtTime(f, t, 0.05);
      eng2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
      filt.frequency.setTargetAtTime(260 + v * 11, t, 0.1);
      engGain.gain.setTargetAtTime(on && !save.mute ? 0.055 : 0, t, 0.08);
    },
    rain(v: number) {
      if (a) wet.gain.setTargetAtTime(save.mute ? 0 : v * 0.1, a.currentTime, 0.3);
    },
    siren(k: boolean) {
      if (a) tone(k ? 960 : 720, a.currentTime, 0.32, 'triangle', 0.07, k ? 720 : 960);
    },
    bump() {
      if (a) {
        tone(95, a.currentTime, 0.2, 'square', 0.2, 40);
        hiss(a.currentTime, 0.15, 0.3, 700, 200);
      }
    },
    music(on: boolean) {
      if (!a || !on || save.mute) {
        next = 0;
        return;
      }
      const t = a.currentTime,
        len = 60 / 132 / 4;
      if (next < t) next = t + 0.03;
      bas = muzik;
      while (next < t + 0.12) {
        const bar = BASS[Math.floor(step / 16) % 4],
          s = step % 16;
        if (s % 4 === 0) tone(130, next, 0.13, 'sine', 0.3, 42);
        if (s % 4 === 2) hiss(next, 0.04, 0.05, 8000);
        if (s % 8 === 4) hiss(next, 0.11, 0.1, 1900);
        if (s % 2 === 0) tone(hz(bar - 12 + (s % 4 ? 12 : 0)), next, len * 1.7, 'triangle', 0.16);
        if (Math.floor(step / 64) % 2 && s % 2 === 0) tone(hz(bar + 12 + LEAD[(s / 2) % 8]), next, 0.13, 'square', 0.022);
        next += len;
        step++;
      }
      bas = kesan;
    },
    coin() {
      if (!a) return;
      pitch = Math.min(pitch + 1, 12);
      clearTimeout(pitchT);
      pitchT = setTimeout(() => (pitch = 0), 500);
      const f = 880 * 2 ** (pitch / 12);
      tone(f, a.currentTime, 0.06, 'square', 0.04);
      tone(f * 1.5, a.currentTime + 0.05, 0.1, 'square', 0.035);
    },
    /** Tayar berdecit semasa drift; dipanggil berulang kali. */
    cicit(k: number) {
      if (!a || a.currentTime < decit) return;
      decit = a.currentTime + 0.09;
      hiss(a.currentTime, 0.2, 0.05 + k * 0.11, 1500 + k * 700 + Math.random() * 250, 1250 + k * 500);
    },
    swipe() {
      if (a) hiss(a.currentTime, 0.16, 0.1, 900, 2600);
    },
    near() {
      if (a) {
        tone(660, a.currentTime, 0.1, 'triangle', 0.14, 1320);
        hiss(a.currentTime, 0.3, 0.14, 2400, 500);
      }
    },
    nitro(d: number) {
      if (!a) return;
      const t = a.currentTime;
      tone(1900, t, 0.03, 'square', 0.12, 500);
      hiss(t, 0.45, 0.4, 6500, 3800);
      hiss(t + 0.16, 0.5, 0.55, 260, 900);
      hiss(t + 0.2, d, 0.42, 700, 420);
      hiss(t + 0.2, d * 0.9, 0.16, 2400, 3600);
      tone(58, t + 0.16, 0.5, 'sine', 0.5, 34);
      tone(500, t + 0.2, d * 0.8, 'sine', 0.035, 2300);
    },
    pop() {
      if (a) {
        hiss(a.currentTime, 0.1, 0.7, 500, 120);
        tone(150, a.currentTime, 0.08, 'square', 0.16, 45);
      }
    },
    smash() {
      if (a) {
        hiss(a.currentTime, 0.4, 0.4, 1500, 200);
        tone(170, a.currentTime, 0.25, 'square', 0.14, 45);
      }
    },
    crash() {
      if (a) {
        hiss(a.currentTime, 0.9, 0.6, 1100, 110);
        tone(130, a.currentTime, 0.7, 'sawtooth', 0.22, 28);
      }
    },
    power() {
      const t = a?.currentTime ?? 0;
      [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.06, 0.13, 'triangle', 0.13));
    },
    tick() {
      if (a) tone(620, a.currentTime, 0.1, 'triangle', 0.16);
    },
    buy() {
      this.wake();
      const t = a?.currentTime ?? 0;
      [784, 1175].forEach((f, i) => tone(f, t + i * 0.08, 0.16, 'triangle', 0.15));
    },
  };
})();
