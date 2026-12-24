// Nitro, asap, percikan, kilat laju dan perisai.
import * as THREE from 'three';
import { sound } from '../bunyi.ts';
import { blobGeo, blobTex } from './bahan.ts';
import { radial } from './bentuk.ts';
import { renderer, rig, scene } from './pemapar.ts';
import { D, G, kereta, papar } from '../teras/keadaan.ts';
import { $, V, clamp, pick } from '../teras/util.ts';

export const shieldBall = new THREE.Mesh(
  new THREE.SphereGeometry(1, 24, 14),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader:
      'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=pow(1.-abs(dot(n,normalize(p.xyz))),2.);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float f;void main(){gl_FragColor=vec4(.2,.85,1.,f*.8);}',
  }),
);
shieldBall.scale.set(1.6, 1.3, 2.8);
shieldBall.position.y = 0.6;
shieldBall.visible = false;
rig.add(shieldBall);
export const shade = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
shade.scale.set(2.8, 1, 5.6);
shade.position.y = 0.025;
scene.add(shade);
const FL = 44;
const PIPES = 4;
const puffV = `attribute float aSize,aAlpha;varying float vA;uniform float uH;void main(){vA=aAlpha;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(400.,aSize*uH*projectionMatrix[1][1]/max(.5,-p.z));}`;
export const flameU = { uT: { value: 0 }, uP: { value: 0 }, uH: { value: 400 }, uK: { value: 1 } };
const flameGeo = new THREE.BufferGeometry();
{
  const n = FL * PIPES,
    a = new Float32Array(n),
    id = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = ((i % FL) + 0.5) / FL;
    id[i] = i;
  }
  flameGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  flameGeo.setAttribute('aT', new THREE.BufferAttribute(a, 1));
  flameGeo.setAttribute('aId', new THREE.BufferAttribute(id, 1));
  flameGeo.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(n), 1));
}
export const flame = new THREE.Points(
  flameGeo,
  new THREE.ShaderMaterial({
    uniforms: flameU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aT,aId,aR;uniform float uT,uP,uH,uK;varying vec3 vC;varying float vA;
float h(float n){return fract(sin(n*91.7)*43758.5);}float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f)*2.-1.;}
void main(){float pipe=floor(aId/${FL}.),t=fract(aT+uT*(2.6+h(aId)*.5));float flick=.86+.14*ns(uT*34.+pipe*7.);float L=(1.9+.9*max(0.,uP-1.))*min(uP,1.)*flick;
vec3 p=position;float w=t*t*.17;p.x+=ns(t*3.2-uT*19.+pipe*11.)*w;p.y+=ns(t*3.7-uT*17.+pipe*5.+40.)*w+t*t*.07;p.z+=t*L;
float diamond=pow(.5+.5*cos(t*26.),3.)*smoothstep(.62,.05,t);
vC=mix(vec3(.5,.75,1.),vec3(.05,.24,1.),smoothstep(0.,.16,t));vC=mix(vC,vec3(.38,.12,.95),smoothstep(.32,.55,t));vC=mix(vC,vec3(1.,.36,.06),smoothstep(.5,.8,t));vC+=vec3(.5,.62,.75)*diamond*.7;
vA=uK*(.15+.2*diamond)*smoothstep(1.,.35,t)*smoothstep(0.,.03,t)*min(uP,1.4)*step(.001,aR);
vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=aR*(.17+.26*sin(min(1.,t*1.35)*3.14)*(1.-t*.35))*(.9+.2*h(aId+3.))*uH*projectionMatrix[1][1]/max(.5,-m.z);}`,
    fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.6)*smoothstep(1.,.7,d)*vA;gl_FragColor=vec4(vC,a);
#include <colorspace_fragment>
}`,
  }),
);
flame.frustumCulled = false;
flame.visible = false;
rig.add(flame);
export const pipeGlow = Array.from({ length: PIPES }, () => {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radial([
        [0, 'rgba(255,255,255,.95)'],
        [0.3, 'rgba(150,205,255,.55)'],
        [1, 'rgba(60,110,255,0)'],
      ]),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  s.visible = false;
  rig.add(s);
  return s;
});
const roadGlow = new THREE.Mesh(
  blobGeo,
  new THREE.MeshBasicMaterial({
    map: radial([
      [0, 'rgba(110,165,255,.75)'],
      [0.45, 'rgba(70,110,255,.28)'],
      [1, 'rgba(60,80,255,0)'],
    ]),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }),
);
roadGlow.position.set(0, 0.04, 3.3);
roadGlow.visible = false;
rig.add(roadGlow);
export const nosLight = new THREE.PointLight('#7fb2ff', 0, 11, 1.7);
nosLight.position.set(0, 0.55, 3.1);
rig.add(nosLight);
export function setPipes() {
  const p = flameGeo.attributes.position,
    r = flameGeo.attributes.aR;
  for (let i = 0; i < FL * PIPES; i++) {
    const q = kereta().pipes[Math.floor(i / FL)];
    p.setXYZ(i, q ? q[0] : 0, q ? q[1] : 0, q ? q[2] - 0.03 : 0);
    r.setX(i, q ? 0.75 + q[3] * 0.35 : 0);
  }
  p.needsUpdate = r.needsUpdate = true;
  flameU.uK.value = 1.15 / Math.sqrt(kereta().pipes.length);
  pipeGlow.forEach((s, i) => {
    const q = kereta().pipes[i];
    s.userData.on = !!q;
    if (q) {
      s.position.set(q[0], q[1], q[2] + 0.03);
      s.userData.r = q[3];
    }
  });
}
// wap nitrus sejuk dan asap nipis
const PUFF = 90;
const puffs = Array.from({ length: PUFF }, () => ({ t: 0, life: 1, v: V(0, 0, 0), s: 1, a: 0 }));
const puffGeo = new THREE.BufferGeometry();
for (const [k, n] of [
  ['position', 3],
  ['aSize', 1],
  ['aAlpha', 1],
] as const)
  puffGeo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(PUFF * n), n));
let puffAt = 0;
const puffPts = new THREE.Points(
  puffGeo,
  new THREE.ShaderMaterial({
    uniforms: { uH: flameU.uH, uC: { value: new THREE.Color('#eef4ff') } },
    transparent: true,
    depthWrite: false,
    vertexShader: puffV,
    fragmentShader:
      'uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uC,exp(-d*d*2.6)*smoothstep(1.,.6,d)*vA);}',
  }),
);
puffPts.frustumCulled = false;
scene.add(puffPts);
const puff = (x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, a: number, life: number) => {
  if (!papar.mutu.asap) return;
  const i = puffAt++ % PUFF,
    p = puffs[i];
  puffGeo.attributes.position.setXYZ(i, x, y, z);
  p.v.set(vx, vy, vz);
  p.s = s;
  p.a = a;
  p.t = p.life = life;
};
let asapT = 0;
/** Asap dari dua tayar belakang. k = 0..1. */
export function asapTayar(dt: number, k: number) {
  if (!k) return;
  if ((asapT -= dt) > 0) return;
  asapT = 0.028;
  sound.cicit(k);
  for (const s of [-0.85, 0.85])
    puff(
      G.x + s - Math.sin(D.sudut) * 1.3,
      0.3,
      1.7,
      -G.vx * 0.12 + (Math.random() - 0.5) * 2,
      0.9 + Math.random(),
      7,
      0.75 + k * 0.5,
      0.12 + k * 0.15,
      0.85,
    );
}
let popN = 0;
let popT = 0;
let puffT = 0;
export function nitroFx(dt: number) {
  // tekanan melonjak semasa dinyalakan, stabil, kemudian padam dengan letupan kecil
  const on = G.boost > 0 && G.mode === 'play';
  if (on) papar.nosT += dt;
  else {
    if (papar.nosP > 0.5 && papar.nosT < 9) {
      popN = 3;
      popT = 0.05;
    }
    papar.nosT = 9;
  }
  const lit = on && papar.nosT > 0.16,
    goal = lit ? 1 + 0.75 * Math.exp(-(papar.nosT - 0.16) * 5) : 0;
  papar.nosP += (goal - papar.nosP) * Math.min(1, dt * (goal > papar.nosP ? 26 : 13));
  if (popN && (popT -= dt) < 0) {
    popN--;
    popT = 0.09 + Math.random() * 0.13;
    papar.nosP = 0.75;
    sound.pop();
    for (const q of kereta().pipes) burst(G.x + q[0], q[1], q[2] + 0.2, 5, '#ff9a3c', 3.5);
  }
  flameU.uT.value = papar.clock % 60;
  flameU.uP.value = papar.nosP;
  flameU.uH.value = renderer.domElement.height * 0.5;
  flame.visible = papar.nosP > 0.02;
  roadGlow.visible = flame.visible;
  const f = papar.nosP * (0.85 + Math.random() * 0.3);
  roadGlow.scale.set(3.4, 1, 4.6);
  roadGlow.material.opacity = Math.min(0.75, f * 0.5);
  nosLight.intensity = f * 5;
  pipeGlow.forEach((s) => {
    s.visible = flame.visible && s.userData.on;
    if (s.visible) s.scale.setScalar((0.17 + 0.13 * f) * (0.8 + s.userData.r * 0.3));
  });
  puffT -= dt;
  if (on && puffT < 0) {
    puffT = 0.018;
    if (papar.nosT < 0.42)
      for (const s of [-1, 1])
        puff(G.x + s * 0.72, 0.95, -0.9, s * (3.5 + Math.random() * 2), 3 + Math.random() * 2, 6, 0.35, 0.5, 0.5);
    else if (Math.random() < 0.55) {
      const q = pick(kereta().pipes);
      puff(G.x + q[0], q[1] + 0.1, q[2] + 1.5, (Math.random() - 0.5) * 1.5, 0.7 + Math.random(), 11, 0.4, 0.13, 0.5);
    }
  }
  const P = puffGeo.attributes;
  puffs.forEach((p, i) => {
    if (p.t <= 0) {
      P.aAlpha.setX(i, 0);
      return;
    }
    p.t -= dt;
    const k = 1 - Math.max(0, p.t) / p.life;
    P.position.setXYZ(
      i,
      P.position.getX(i) + p.v.x * dt,
      P.position.getY(i) + p.v.y * dt,
      P.position.getZ(i) + (p.v.z + G.v * 0.12) * dt,
    );
    p.v.multiplyScalar(1 - dt * 2.5);
    P.aSize.setX(i, p.s * (0.5 + k * 3));
    P.aAlpha.setX(i, p.a * (1 - k) * Math.min(1, k * 9));
  });
  P.position.needsUpdate = P.aSize.needsUpdate = P.aAlpha.needsUpdate = true;
  $('rush').style.opacity = String(clamp(papar.nosP, 0, 1) * 0.85);
}
const STREAK = 46;
export const streak = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.018, 0.018, 9),
  new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
  STREAK,
);
export const streaks = Array.from({ length: STREAK }, () => {
  const a = Math.random() * Math.PI;
  return { x: Math.cos(a) * (5 + Math.random() * 5), y: Math.sin(a) * 6 + 0.4, z: -Math.random() * 90 };
});
streak.frustumCulled = false;
streak.visible = false;
scene.add(streak);
const SPARK = 160;
export const sparkPos = new Float32Array(SPARK * 3).fill(-99);
const sparkCol = new Float32Array(SPARK * 3);
export const sparks = Array.from({ length: SPARK }, () => ({ t: 0, v: V(0, 0, 0) }));
export const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
const sparkPts = new THREE.Points(
  sparkGeo,
  new THREE.PointsMaterial({
    size: 0.28,
    map: radial([
      [0, '#fff'],
      [1, 'rgba(255,255,255,0)'],
    ]),
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }),
);
sparkPts.frustumCulled = false;
scene.add(sparkPts);
let sparkAt = 0;
export const burst = (x: number, y: number, z: number, n: number, col: string, pow: number) => {
  const c = new THREE.Color(col);
  n = Math.ceil(n * papar.mutu.zarah);
  for (let i = 0; i < n; i++) {
    const k = sparkAt++ % SPARK;
    sparkPos.set([x, y, z], k * 3);
    sparkCol.set([c.r, c.g, c.b], k * 3);
    sparks[k].t = 0.35 + Math.random() * 0.4;
    sparks[k].v.set((Math.random() - 0.5) * pow, Math.random() * pow * 0.8, (Math.random() - 0.3) * pow);
  }
};
