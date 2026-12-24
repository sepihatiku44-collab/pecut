// Neon (grafik High sahaja): lampu, nitro dan garis cahaya dilukis sekali lagi pada latar hitam, dikaburkan, kemudian ditambah ke skrin.
// Gambar asas tidak disentuh, jadi warna dunia sama dalam semua tahap grafik.
import * as THREE from 'three';
import { glowMat } from '../kereta/bina.ts';
import { papar } from '../teras/keadaan.ts';
import { lerp } from '../teras/util.ts';
import { carMat } from './bahan.ts';
import { lampMat, now } from './dunia.ts';
import { flame, flameU, pipeGlow } from './kesan.ts';
import { bend, camera, dilengkung, kabus, renderer, scene } from './pemapar.ts';

/** Bahan yang bercahaya. Yang lain dilukis hitam supaya tetap melindungi cahaya di belakangnya. */
const bercahaya = new Set<THREE.Material>([glowMat, flame.material, ...pipeGlow.map((s) => s.material)]);
export const tambahCahaya = (...m: THREE.Material[]) => m.forEach((q) => bercahaya.add(q));

const hitam = () => new THREE.MeshBasicMaterial({ color: '#000000', side: THREE.DoubleSide }),
  hitamLurus = hitam(),
  hitamLengkung = bend(hitam()),
  hitamRamai = bend(hitam());
/** Bahan warna verteks yang ditapis oleh satu ungkapan GLSL (0 = gelap, 1 = bercahaya penuh). */
const tapis = (nama: string, ungkapan: string) => {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>\n{ vec3 w = diffuseColor.rgb; diffuseColor.rgb *= ${ungkapan}; }`,
    );
  };
  m.customProgramCacheKey = () => nama;
  return bend(m);
};
// lampu belakang trafik ialah satu-satunya merah penuh dalam carMat
const MERAH = 'step(.98, w.r) * step(w.g, .035) * step(w.b, .1)',
  trafik = tapis('neon-trafik', MERAH),
  trafikRamai = tapis('neon-trafik', MERAH);
// lampMat juga digunakan untuk tulisan papan tanda dan buih ombak: putih, dan tidak patut menyilau
const BUKAN_PUTIH = '1. - .93 * step(.7, w.r) * step(.8, w.b)',
  lampu = tapis('neon-lampu', BUKAN_PUTIH),
  lampuRamai = tapis('neon-lampu', BUKAN_PUTIH);

// ---------------------------------------------------------------- sasaran dan pas kabur
const sasaran = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
const mentah = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }),
  aras = [4, 8, 16].map((bahagi) => ({ bahagi, a: sasaran(), b: sasaran() }));
const segi = new THREE.PlaneGeometry(2, 2),
  kameraSkrin = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const kabur = new THREE.ShaderMaterial({
  uniforms: { t: { value: null as THREE.Texture | null }, d: { value: new THREE.Vector2() } },
  vertexShader: VS,
  // Gaussian 9 sampel dengan 5 bacaan
  fragmentShader:
    'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.3846).rgb+texture2D(t,vUv-d*1.3846).rgb)*.3162;c+=(texture2D(t,vUv+d*3.2308).rgb+texture2D(t,vUv-d*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}',
  depthTest: false,
  depthWrite: false,
});
const campur = new THREE.ShaderMaterial({
  uniforms: {
    a: { value: aras[0].b.texture },
    b: { value: aras[1].b.texture },
    c: { value: aras[2].b.texture },
    kuat: { value: 1 },
  },
  vertexShader: VS,
  fragmentShader:
    'uniform sampler2D a,b,c;uniform float kuat;varying vec2 vUv;void main(){vec3 q=texture2D(a,vUv).rgb*.55+texture2D(b,vUv).rgb*.75+texture2D(c,vUv).rgb*.9;gl_FragColor=vec4(1.-exp(-q*kuat),1.);\n#include <colorspace_fragment>\n}',
  depthTest: false,
  depthWrite: false,
  transparent: true,
  blending: THREE.AdditiveBlending,
});
const skrin = new THREE.Mesh(segi, kabur),
  adeganSkrin = new THREE.Scene();
skrin.frustumCulled = false;
adeganSkrin.add(skrin);
const pas = (m: THREE.ShaderMaterial, ke: THREE.WebGLRenderTarget | null) => {
  skrin.material = m;
  renderer.setRenderTarget(ke);
  renderer.render(adeganSkrin, kameraSkrin);
};

const saiz = new THREE.Vector2(),
  warnaKabus = new THREE.Color();
type Boleh = THREE.Mesh | THREE.Points | THREE.Sprite | THREE.LineSegments;
const ditukar: [Boleh, THREE.Material][] = [],
  disorok: THREE.Object3D[] = [];

/** Tukar bahan setiap objek yang kelihatan, atau sorokkan jika ia tidak bercahaya dan tidak melindungi. */
function tukar(o: THREE.Object3D) {
  if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite || o instanceof THREE.LineSegments))
    return;
  const m = o.material as THREE.Material;
  if (bercahaya.has(m)) return;
  const ramai = o instanceof THREE.InstancedMesh;
  if (m === carMat) o.material = ramai ? trafikRamai : trafik;
  else if (m === lampMat) o.material = ramai ? lampuRamai : lampu;
  else if (m.transparent || !m.depthWrite || !(o instanceof THREE.Mesh)) {
    o.visible = false;
    disorok.push(o);
    return;
  } else o.material = !dilengkung.has(m) ? hitamLurus : ramai ? hitamRamai : hitamLengkung;
  ditukar.push([o, m]);
}

/** Lukis adegan ke skrin, dengan neon jika tahap grafik membenarkan. */
export function lukisAdegan() {
  renderer.render(scene, camera);
  if (!papar.mutu.neon) return;

  renderer.getDrawingBufferSize(saiz);
  const w = Math.max(1, Math.round(saiz.x / 2)),
    h = Math.max(1, Math.round(saiz.y / 2));
  if (mentah.width !== w || mentah.height !== h) {
    mentah.setSize(w, h);
    for (const { bahagi, a, b } of aras)
      for (const t of [a, b]) t.setSize(Math.ceil(saiz.x / bahagi), Math.ceil(saiz.y / bahagi));
  }

  // 1. hanya cahaya, pada separuh ketajaman
  scene.traverseVisible(tukar);
  warnaKabus.copy(kabus.color);
  kabus.color.set('#000000');
  const api = flameU.uK.value;
  flameU.uH.value /= 2;
  flameU.uK.value = api * 0.3; // teras api sudah terang; hanya perlukan lingkaran cahaya
  renderer.setRenderTarget(mentah);
  renderer.render(scene, camera);
  flameU.uH.value *= 2;
  flameU.uK.value = api;
  kabus.color.copy(warnaKabus);
  for (const [o, m] of ditukar) o.material = m;
  for (const o of disorok) o.visible = true;
  ditukar.length = disorok.length = 0;

  // 2. kaburkan berperingkat, setiap aras separuh saiz sebelumnya
  let dari = mentah.texture;
  for (const { a, b } of aras) {
    kabur.uniforms.t.value = dari;
    kabur.uniforms.d.value.set(1 / a.width, 0);
    pas(kabur, a);
    kabur.uniforms.t.value = a.texture;
    kabur.uniforms.d.value.set(0, 1 / a.height);
    pas(kabur, b);
    dari = b.texture;
  }

  // 3. tambah ke skrin; lebih lembut pada waktu siang
  campur.uniforms.kuat.value = lerp(0.4, 1.25, now.lamp);
  renderer.autoClear = false;
  pas(campur, null);
  renderer.autoClear = true;
}
/** Lepaskan memori apabila neon dimatikan. */
export function buangNeon() {
  mentah.dispose();
  for (const { a, b } of aras) {
    a.dispose();
    b.dispose();
  }
}
