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
  /** Dibina oleh hatch.ts atau hyper.ts, bukan buildCar. */
  hatch?: boolean;
  hyper?: boolean;
}
/** Bentuk yang hanya difahami oleh buildCar. */
export interface SpecSuper extends SpecKereta {
  sx: number;
  sy: number;
  sz: number;
  nose: number;
  tail: number;
  dip: number;
  ff: number;
  fr: number;
  hf: number;
  hr: number;
  tuck: number;
  cab: number;
  cabW: number;
  roof: number;
  lamp: 'tri' | 'blade' | 'stack' | 'claw' | 'ring' | 'slit';
  vent: 'pair' | 'duct' | 'louvre' | 'none';
  side: 'slash' | 'gill' | 'tunnel' | 'scoop';
  rear: 'bar' | 'edge' | 'claw' | 'dash' | 'rings';
  wing: 'gt' | 'lip' | 'low' | 'swan' | 'tail' | 'bi';
  rim: [bilangan: number, pusing: number, tebal: number, kembar: boolean];
  rimCol?: string;
  band?: Titik;
  dark?: number;
  two?: number;
  scoop?: number;
  fin?: number;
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
  shell: MeshPhysicalMaterial;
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
export type JenisKuasa = 'magnet' | 'shield' | 'dbl' | 'slow';

// ---------------------------------------------------------------- keadaan
export type Mod = 'menu' | 'play' | 'dead' | 'over' | 'pause' | 'count';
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
}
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
}
