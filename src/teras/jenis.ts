// Jenis data yang dikongsi oleh seluruh permainan.
import type { BufferGeometry, Group, Mesh, MeshPhysicalMaterial, Sprite } from 'three';

export type Geo = BufferGeometry;
/** Pasangan nombor: [x, y], [x, nilai] atau [z, y], bergantung pada tempatnya. */
export type Titik = [number, number];
/** Ekzos: [x, y, z, jejari] dalam ruang kereta. */
export type Paip = [number, number, number, number];

// ---------------------------------------------------------------- kereta pemain
/** Spesifikasi kereta dalam senarai CARS. */
export interface SpecKereta {
  name: string;
  cost: number;
  col: string;
  stripe?: string;
  /** Pendarab prestasi; 1 = Sprint GT. */
  speed: number;
  grip: number;
  nos: number;
  /** Kedudukan ekzos: [tinggi, sisi, saiz]. */
  pipes: [number, number, number][];
  /** Bentuk badan dalam rupa.ts. Pulse dibina oleh hyper.ts. */
  badan: NamaRupa | 'hyper';
  rim: Rim;
  /** Kebolehan khas dan ayat yang menerangkannya di garaj. */
  khas: [Kebolehan, string];
}
export type NamaRupa =
  'coupe' | 'otot' | 'enjinTengah' | 'sedanLumba' | 'gt' | 'elektrik' | 'trek' | 'baji' | 'naga' | 'retro' | 'hiper' | 'hatch';
export interface Rim {
  /** Bilangan jejari dan separuh lebarnya di hab dan di tepi. */
  n: number;
  hab: number;
  tepi: number;
  /** Setiap jejari bercabang dua. */
  kembar?: boolean;
  /** Putaran jejari dari hab ke tepi, dalam radian. */
  pusing?: number;
  col?: string;
  /** Warna bibir rim, jika berbeza. */
  bibir?: string;
}
/** Titik [x, nilai]; nilai ketiga 1 menjadikannya bucu tajam. */
export type Lengkung = [x: number, nilai: number, tajam?: 1][];
export type Arah = 'sisi' | 'atas' | 'muka' | 'buntut';
/** Kerangka badan poligon. Hadapan ialah +x, unit dalam meter. */
export interface Rupa {
  ekor: number;
  muncung: number;
  /** Tinggi lantai dari jalan. */
  lantai: number;
  /** Roda: kedudukan x, jejari dan lebar tayar. */
  depan: [number, number, number];
  belakang: [number, number, number];
  /** Separuh lebar badan pada bahu. */
  lebar: Lengkung;
  /** Tinggi bahu, iaitu garis paling lebar. */
  bahu: Lengkung;
  /** Tinggi bawah tingkap dan puncak spatbor. */
  birai: Lengkung;
  /** Jarak birai ke dalam dari bahu. */
  masuk: Lengkung;
  /** Rel: tepi bonet, tiang A, tepi bumbung, tepi but. */
  relY: Lengkung;
  relZ: Lengkung;
  /** Garis tengah dari muncung ke ekor. */
  atas: Lengkung;
  /** Dalam cekungan pintu. */
  cekung: number;
  /** Sapuan bucu bampar hadapan dan belakang. */
  sapuD: number;
  sapuB: number;
  /** Profil muka: [tinggi, undur]. */
  mukaD: Lengkung;
  mukaB: Lengkung;
  /** Warna bibir gerbang roda; kosong bermakna warna cat. */
  bibir?: string;
  /** Cermin depan: kaki di tengah, kaki di tepi, tepi atas. */
  cerminD: [number, number, number];
  /** Cermin belakang: tepi atas, kaki. */
  cerminB?: [number, number];
  /** Tiada paip ekzos dilukis. */
  elektrik?: boolean;
  /** Tingkap sisi dari belakang ke hadapan: [x0, x1]. */
  tingkap: Titik[];
}
export interface RodaData {
  spin: Mesh;
  side: number;
  front: boolean;
}
/** Kereta yang siap dibina. */
export interface Kereta {
  car: Group;
  wheels: Group[];
  paint: MeshPhysicalMaterial;
  pipes: Paip[];
}
export type CahayaPaip = Sprite & { userData: { on: boolean; r: number } };

// ---------------------------------------------------------------- jalan
export type JenisKenderaan = 'sedan' | 'van' | 'lori' | 'bas';
export type JenisHalangan = 'kon' | 'lubang' | 'pagar' | 'tong';
/** Bentuk kenderaan atau halangan: geometri dan saiz perlanggaran. */
export interface Bentuk {
  geo: Geo;
  len: number;
  w: number;
  kind: JenisKenderaan | JenisHalangan;
  /** Langgar tidak menamatkan pusingan. */
  soft?: boolean;
  /** Rata di atas jalan, tidak boleh dilontar. */
  flat?: boolean;
}
/** Satu tempat dalam kolam trafik. Dikitar semula, tidak pernah dicipta semasa bermain. */
export interface Unit {
  on: boolean;
  f: Bentuk;
  /** Pegun di atas jalan (halangan), bukan memandu bersama trafik. */
  still: boolean;
  lane: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Putaran semasa dilukis. */
  rx: number;
  ry: number;
  /** Lebar dan panjang bayang. */
  bw: number;
  bl: number;
  /** Lebih daripada 0 apabila sedang tercampak. */
  fly: number;
  hit: boolean;
  id: number;
  turn: { to: number; at: number; t: number } | null;
  toss: { t: number; x0: number } | null;
}
export interface Syiling {
  on: boolean;
  x: number;
  y: number;
  z: number;
  got: number;
}
/** Kebolehan khas kereta. Kesannya ada di tempat khas() dipanggil. */
export type Kebolehan =
  | 'mula'
  | 'padu'
  | 'magnet'
  | 'tahan'
  | 'perisai'
  | 'cas'
  | 'nyaris'
  | 'combo'
  | 'api'
  | 'hadiah'
  | 'hantu'
  | 'syiling'
  | 'pulih';
export type JenisKuasa = 'magnet' | 'shield' | 'dbl' | 'slow';

// ---------------------------------------------------------------- keadaan
export type Mod = 'menu' | 'play' | 'dead' | 'over' | 'pause' | 'count';
/** biasa = tanpa had, harian = cabaran harian, masa = Time Attack, drift = 60 saat, touge = drift tanpa had masa. */
export type JenisPusingan = 'biasa' | 'harian' | 'masa' | 'drift' | 'touge';
export type KeadaanPolis = 'off' | 'call' | 'enter' | 'hunt' | 'ram';
export type KeadaanBos = 'off' | 'call' | 'enter' | 'fight' | 'mati';

// ---------------------------------------------------------------- simpanan
export type JenisMisi = 'near' | 'smash' | 'coin' | 'dist' | 'nitro' | 'gift' | 'cop';
export interface Misi {
  k: JenisMisi;
  had: number;
  n: number;
  siap: boolean;
}
export type NaikTaraf = 'nitro' | 'magnet' | 'bonus';
export type NamaMutu = 'auto' | 'low' | 'medium' | 'high';
export interface Mutu {
  nisbah: number;
  zarah: number;
  asap: boolean;
  hujan: number;
  kilat: boolean;
  cahaya: boolean;
  /** Cahaya neon di sekeliling lampu, nitro dan garis bercahaya. */
  neon: boolean;
}
export interface Tetapan {
  q: NamaMutu;
  music: number;
  fx: number;
  big: boolean;
  left: boolean;
  shake: boolean;
  getar: boolean;
}
export type JenisAlat = 'rim' | 'sayap' | 'jalur';
export interface Simpanan {
  coins: number;
  best: number;
  paint: number;
  own: number[];
  car: number;
  cars: number[];
  up: Record<NaikTaraf, number>;
  mute: boolean;
  set: Tetapan;
  nama?: string;
  misi?: { hari: string; senarai: Misi[] } | null;
  masuk?: { hari: string; kali: number };
  /** Rekod Time Attack, dan skor terbaik cabaran harian pada hari itu. */
  bestMasa: number;
  bestDrift: number;
  bestTouge: number;
  cabaran?: { hari: string; skor: number };
  /** Alat ganti yang dipasang dan yang sudah dibeli. */
  alat: Record<JenisAlat, number>;
  milik: Record<JenisAlat, number[]>;
  /** Tutorial sudah selesai. */
  tutor?: boolean;
}
