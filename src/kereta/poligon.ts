// Kit badan poligon: kulit bersegi daripada keratan rentas, tampalan yang mengikut setiap segi, dan bongkah.
// Hadapan ialah +x. Hanya separuh kanan (z >= 0) dibina, kemudian dicerminkan.
import * as THREE from 'three';
import type { Arah, Geo, Lengkung, Rupa, Titik } from '../teras/jenis.ts';
import { V, clamp, lerp } from '../teras/util.ts';
import type { Zon } from './bina.ts';

type P3 = THREE.Vector3;
/** Lengkung licin melalui [x, nilai]; titik ketiga yang bernilai 1 menjadi bucu tajam. */
export function lengkung(p: Lengkung) {
  const n = p.length - 1,
    curam = (i: number, j: number) => (p[j][1] - p[i][1]) / (p[j][0] - p[i][0]);
  return (x: number) => {
    if (x <= p[0][0]) return p[0][1];
    if (x >= p[n][0]) return p[n][1];
    let i = 0;
    while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0],
      t = (x - p[i][0]) / h,
      m = curam(i, i + 1),
      // cerun dihadkan supaya lengkung tidak melampaui titiknya
      had = (a: number) => (a * m <= 0 ? 0 : Math.sign(m) * Math.min(Math.abs(a), Math.abs(m) * 2.6)),
      a = i === 0 || p[i][2] ? m : had(curam(i - 1, i + 1)),
      b = i + 1 === n || p[i + 1][2] ? m : had(curam(i, i + 2));
    return (
      (2 * t ** 3 - 3 * t ** 2 + 1) * p[i][1] +
      (t ** 3 - 2 * t ** 2 + t) * h * a +
      (3 * t ** 2 - 2 * t ** 3) * p[i + 1][1] +
      (t ** 3 - t ** 2) * h * b
    );
  };
}

/** Segi tiga rata berwarna, dikumpulkan mengikut zon bahan. */
export class Kepingan {
  private pos: Record<Zon, number[]> = { paint: [], glass: [], mix: [], glow: [] };
  private nor: Record<Zon, number[]> = { paint: [], glass: [], mix: [], glow: [] };
  private col: Record<Zon, number[]> = { paint: [], glass: [], mix: [], glow: [] };
  /** Poligon cembung rata; n ialah arah luar. */
  poli(zon: Zon, warna: string, p: P3[], n: P3) {
    const c = new THREE.Color(warna),
      balik = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).dot(n) < 0;
    for (let i = 1; i < p.length - 1; i++)
      for (const q of balik ? [p[0], p[i + 1], p[i]] : [p[0], p[i], p[i + 1]]) {
        this.pos[zon].push(q.x, q.y, q.z);
        this.nor[zon].push(n.x, n.y, n.z);
        this.col[zon].push(c.r, c.g, c.b);
      }
  }
  /** Tambah salinan cermin bagi semua segi tiga setakat ini. */
  cermin() {
    for (const k of Object.keys(this.pos) as Zon[]) {
      const p = this.pos[k],
        n = this.nor[k],
        c = this.col[k],
        had = p.length;
      for (let i = 0; i < had; i += 9)
        for (const j of [0, 6, 3]) {
          p.push(p[i + j], p[i + j + 1], -p[i + j + 2]);
          n.push(n[i + j], n[i + j + 1], -n[i + j + 2]);
          c.push(c[i + j], c[i + j + 1], c[i + j + 2]);
        }
    }
  }
  /** Semua zon dalam satu geometri, dengan warna cat dan kaca yang diberi. */
  satu(cat: string, kaca: string): Geo {
    const g = this.geo('paint', 'glass', 'mix', 'glow'),
      a = g.attributes.color;
    let o = 0;
    for (const [zon, warna] of [
      ['paint', cat],
      ['glass', kaca],
    ] as const) {
      const c = new THREE.Color(warna),
        n = this.col[zon].length / 3;
      for (let i = 0; i < n; i++, o++) a.setXYZ(o, a.getX(o) * c.r, a.getY(o) * c.g, a.getZ(o) * c.b);
    }
    return g;
  }
  geo(...zon: Zon[]): Geo {
    const g = new THREE.BufferGeometry(),
      gabung = (d: Record<Zon, number[]>) =>
        new THREE.Float32BufferAttribute(
          zon.flatMap((k) => d[k]),
          3,
        );
    g.setAttribute('position', gabung(this.pos));
    g.setAttribute('normal', gabung(this.nor));
    g.setAttribute('color', gabung(this.col));
    return g;
  }
}

const ARAH: Record<Arah, { n: P3; u: 'x' | 'z'; v: 'y' | 'z' }> = {
  sisi: { n: V(0, 0, 1), u: 'x', v: 'y' },
  atas: { n: V(0, 1, 0), u: 'x', v: 'z' },
  muka: { n: V(1, 0, 0), u: 'z', v: 'y' },
  buntut: { n: V(-1, 0, 0), u: 'z', v: 'y' },
};
/** Bilangan segi pada setiap gerbang roda. */
const SEGI = 8,
  /** Stesen dalaman gerbang: jatuh tepat pada bucu ketiga dan kelima. */
  PINTAS = Math.cos((3 / SEGI) * Math.PI),
  BAWAH = '#141619';

/** Bongkah dan keping lepas: asas bagi badan kereta, lori dan bas. */
export class Bongkah {
  readonly k = new Kepingan();
  /** Bongkah enam muka: empat bucu satu hujung, empat bucu hujung lain. */
  bongkah(zon: Zon, warna: string, a: P3[], b: P3[]) {
    const c = [...a, ...b].reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / 8);
    for (const m of [a, b, ...[0, 1, 2, 3].map((i) => [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]])]) {
      const n = m[2].clone().sub(m[0]).cross(m[3].clone().sub(m[1]));
      if (n.length() < 1e-9) continue;
      if (n.dot(m[0].clone().add(m[2]).multiplyScalar(0.5).sub(c)) < 0) n.negate();
      this.k.poli(zon, warna, m, n.normalize());
    }
  }
  kotak(zon: Zon, warna: string, [x0, x1]: Titik, [y0, y1]: Titik, [z0, z1]: Titik) {
    const m = (z: number) => [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)];
    this.bongkah(zon, warna, m(z0), m(z1));
  }
  /** Keping [x, y] yang ditebalkan sepanjang z. */
  keping(zon: Zon, warna: string, p: Titik[], z0: number, z1: number) {
    const m = (z: number) => p.map(([x, y]) => V(x, y, z)),
      [a, b] = [m(z0), m(z1)],
      t = THREE.ShapeUtils.triangulateShape(
        p.map(([x, y]) => new THREE.Vector2(x, y)),
        [],
      ),
      putar = THREE.ShapeUtils.isClockWise(p.map(([x, y]) => new THREE.Vector2(x, y))) ? -1 : 1;
    for (const q of t) {
      this.k.poli(
        zon,
        warna,
        q.map((i) => a[i]),
        V(0, 0, Math.sign(z0 - z1)),
      );
      this.k.poli(
        zon,
        warna,
        q.map((i) => b[i]),
        V(0, 0, Math.sign(z1 - z0)),
      );
    }
    p.forEach((_, i) => {
      const j = (i + 1) % p.length,
        n = V(p[j][1] - p[i][1], p[i][0] - p[j][0], 0).multiplyScalar(putar);
      if (n.length() > 1e-6) this.k.poli(zon, warna, [a[i], a[j], b[j], b[i]], n.normalize());
    });
  }
}

export class Badan extends Bongkah {
  /** Permukaan badan: tampalan dipotong mengikut segi tiga ini. */
  private muka: { p: [P3, P3, P3]; /** satah sebenar */ s: P3; /** arah cahaya */ n: P3 }[] = [];
  readonly f: Record<'lebar' | 'bahu' | 'birai' | 'masuk' | 'relY' | 'relZ' | 'atas', (x: number) => number>;
  readonly r: Rupa;
  /** Bahagian asal yang ditinggalkan kerana pemain memasang alat ganti. */
  readonly tanpa = { sayap: false, jalur: false };
  private readonly stesen: number[];
  private readonly rentas: Titik[][];
  constructor(r: Rupa) {
    super();
    this.r = r;
    // stesen utama: hujung, bucu tajam dan empat titik pada setiap gerbang roda; di antaranya semua garis lurus
    const st = [r.ekor, r.muncung];
    for (const [x, q] of [r.depan, r.belakang]) for (const k of [-1, -PINTAS, PINTAS, 1]) st.push(x + k * (q + 0.05));
    for (const [x, , tajam] of [...r.atas, ...r.relY, ...r.relZ])
      if (tajam && st.every((q) => Math.abs(q - x) > 0.07)) st.push(x);
    st.sort((a, b) => a - b);
    this.stesen = st.flatMap((x, i) => {
      const a = st[i - 1],
        n = i ? Math.ceil((x - a) / 0.3) : 1;
      return i ? Array.from({ length: n }, (_, j) => lerp(a, x, (j + 1) / n)) : [x];
    });
    const c = (p: Lengkung) => {
      const y = this.stesen.map(lengkung(p));
      return (x: number) => this.antara(x, (i, t) => lerp(y[i], y[i + 1], t));
    };
    this.f = {
      lebar: c(r.lebar),
      bahu: c(r.bahu),
      birai: c(r.birai),
      masuk: c(r.masuk),
      relY: c(r.relY),
      relZ: c(r.relZ),
      atas: c(r.atas),
    };
    this.rentas = this.stesen.map((x) => this.keratanPada(x));
    this.kulit();
  }
  private antara<T>(x: number, f: (i: number, t: number) => T): T {
    const q = this.stesen;
    let i = 0;
    while (i < q.length - 2 && x > q[i + 1]) i++;
    return f(i, clamp((x - q[i]) / (q[i + 1] - q[i]), 0, 1));
  }
  private keratan(x: number): Titik[] {
    return this.antara(x, (i, t) =>
      this.rentas[i].map((p, k): Titik => [lerp(p[0], this.rentas[i + 1][k][0], t), lerp(p[1], this.rentas[i + 1][k][1], t)]),
    );
  }
  /** Sembilan titik keratan rentas, dari lantai ke tengah atas: [z, y]. */
  private keratanPada(x: number): Titik[] {
    const { f, r } = this,
      w = f.lebar(x),
      s = f.bahu(x),
      b = f.birai(x),
      ry = f.relY(x),
      rz = f.relZ(x),
      a = f.atas(x),
      jauh = Math.min(...[r.depan[0], r.belakang[0]].map((q) => Math.abs(x - q))),
      cekung = r.cekung * clamp((jauh - 0.42) / 0.3, 0, 1) * (x < r.depan[0] && x > r.belakang[0] ? 1 : 0),
      lo = r.lantai;
    return [
      [w * 0.8, lo],
      [w - 0.045, lo + 0.02],
      [w - 0.012, lo + 0.13],
      [w - 0.02 - cekung, lerp(lo + 0.13, s, 0.55)],
      [w, s],
      [w - f.masuk(x), b],
      [rz, ry],
      [rz * 0.52, lerp(ry, a, 0.8)],
      [0, a],
    ];
  }
  /** Titik keratan di bawah gerbang roda diangkat ke tepi gerbang. */
  private potong(q: Titik[], y: number): Titik[] {
    if (y <= q[0][1]) return q;
    const i = q.findIndex((p) => p[1] > y),
      t = (y - q[i - 1][1]) / (q[i][1] - q[i - 1][1]),
      e: Titik = [lerp(q[i - 1][0], q[i][0], t), y];
    return q.map((p, j) => (j < i ? e : p));
  }
  private letak(x: number, [z, y]: Titik): P3 {
    const { r } = this,
      w = this.f.lebar(x),
      hujung = (tepi: number, akhir: number, sapu: number, profil: Lengkung) => {
        const t = clamp((x - tepi) / (akhir - tepi), 0, 1);
        return t ? t ** 1.4 * sapu * Math.min(1, z / w) ** 2.3 + t ** 4 * lengkung(profil)(y) : 0;
      };
    return V(
      x -
        hujung(r.depan[0] + r.depan[1] + 0.07, r.muncung, r.sapuD, r.mukaD) +
        hujung(r.belakang[0] - r.belakang[1] - 0.07, r.ekor, r.sapuB, r.mukaB),
      y,
      z,
    );
  }
  private segi(zon: Zon, warna: string, a: P3, b: P3, c: P3, d: P3, kulit = false, arah?: P3) {
    const n = c.clone().sub(a).cross(d.clone().sub(b));
    if (n.length() < 1e-7) return;
    n.normalize();
    if (arah && arah.lengthSq() > 0.5) n.copy(arah);
    for (const t of [
      [a, b, c],
      [a, c, d],
    ] as [P3, P3, P3][]) {
      const s = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));
      if (s.length() < 1e-7) continue;
      this.k.poli(zon, warna, t, n);
      if (kulit) this.muka.push({ p: t, s: s.normalize(), n });
    }
  }
  private kulit() {
    const { r, stesen } = this,
      roda = [r.depan, r.belakang],
      gerbang = roda.flatMap(([x, q]) =>
        Array.from({ length: SEGI + 1 }, (_, i) => x + Math.cos((i / SEGI) * Math.PI) * (q + 0.05)),
      ),
      xs = [...stesen, ...gerbang.filter((x) => stesen.every((q) => Math.abs(q - x) > 1e-4))].sort((a, b) => a - b),
      // arah cahaya setiap petak diambil daripada petak penuh antara dua stesen, jadi satu petak nampak sebagai satu segi rata
      penuh = stesen.slice(1).map((x, i) => {
        const [A, B] = [stesen[i], x].map((q, n) => this.rentas[i + n].map((p) => this.letak(q, p)));
        return Array.from({ length: 8 }, (_, k) =>
          B[k + 1]
            .clone()
            .sub(A[k])
            .cross(A[k + 1].clone().sub(B[k]))
            .normalize(),
        );
      });
    for (let i = 0; i < xs.length - 1; i++) {
      const [a, b] = [xs[i], xs[i + 1]],
        w = roda.find(([x, q]) => Math.abs((a + b) / 2 - x) < q + 0.05),
        tepi = (x: number) => (w ? w[1] + Math.sqrt(Math.max(0, (w[1] + 0.05) ** 2 - (x - w[0]) ** 2)) : 0),
        [A, B] = [a, b].map((x) => this.potong(this.keratan(x), tepi(x)).map((p) => this.letak(x, p)));
      const arah = this.antara((a + b) / 2, (i) => penuh[i]);
      for (let k = 0; k < 8; k++)
        this.segi(k ? 'paint' : 'mix', k ? '#ffffff' : BAWAH, A[k], B[k], B[k + 1], A[k + 1], true, arah[k]);
      if (w) {
        const dalam = (p: P3) => V(p.x, p.y, 0.42),
          luar = (p: P3, naik: number, z: number) => {
            const q = V(p.x - w[0], p.y - w[1], 0).normalize();
            return V(p.x + q.x * naik, p.y + q.y * naik, p.z + z);
          };
        this.segi('mix', '#0b0c0e', B[0], A[0], dalam(A[0]), dalam(B[0]));
        this.segi('mix', '#0b0c0e', dalam(A[0]), dalam(B[0]), V(b, 0.12, 0.42), V(a, 0.12, 0.42));
        const [z, c] = r.bibir ? (['mix', r.bibir] as const) : (['paint', '#ffffff'] as const);
        this.segi(z, c, luar(A[0], 0, 0.022), luar(B[0], 0, 0.022), luar(B[0], 0.045, 0.012), luar(A[0], 0.045, 0.012));
        this.segi(z, c, luar(A[0], 0.045, 0.012), luar(B[0], 0.045, 0.012), luar(B[0], 0.06, -0.012), luar(A[0], 0.06, -0.012));
        this.segi(z, c, luar(B[0], 0, 0.022), luar(A[0], 0, 0.022), luar(A[0], 0, -0.05), luar(B[0], 0, -0.05));
      } else this.segi('mix', '#0b0c0e', B[0], A[0], V(a, r.lantai, 0), V(b, r.lantai, 0));
    }
    // muka hadapan dan belakang ditutup dengan jalur mendatar
    const lajur = [0, 0.28, 0.52, 0.72, 0.88, 1];
    for (const x of [r.muncung, r.ekor]) {
      const q = this.keratan(x),
        t = (k: number, j: number) => this.letak(x, [q[k][0] * lajur[j], q[k][1]]);
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 8; k++) {
          const s = [t(k, j), t(k, j + 1), t(k + 1, j + 1), t(k + 1, j)],
            [a, b, c, d] = x > 0 ? [s[1], s[0], s[3], s[2]] : s,
            // jalur nipis di bawah bonet ikut cahaya jalur di bawahnya, supaya tidak menjadi garis putus-putus
            arah =
              k > 4
                ? t(4, j + 1)
                    .sub(t(4, j))
                    .cross(t(5, j).sub(t(4, j)))
                    .normalize()
                : undefined;
          if (arah && arah.x * x < 0) arah.negate();
          this.segi(k ? 'paint' : 'mix', k ? '#ffffff' : BAWAH, a, b, c, d, true, arah);
        }
    }
  }
  /** Jalur di antara dua lengkung lo dan hi. Dipecahkan pada stesen badan, jadi setiap petak menutup sedikit segi sahaja. */
  jalur(
    arah: Arah,
    zon: Zon,
    warna: string,
    x0: number,
    x1: number,
    lo: (x: number) => number,
    hi: (x: number) => number,
    naik: number,
  ) {
    const [a, b] = x0 < x1 ? [x0, x1] : [x1, x0],
      xs = [a, ...this.stesen.filter((x) => x > a + 0.01 && x < b - 0.01), b];
    for (let i = 1; i < xs.length; i++) {
      const [p, q] = [xs[i - 1], xs[i]],
        [u, v] = [hi(p) - lo(p), hi(q) - lo(q)];
      if (u <= 0 && v <= 0) continue;
      // jalur yang mengecil habis berakhir tepat di titik temunya
      const t = u * v < 0 ? u / (u - v) : 0,
        m = lerp(p, q, t),
        [c, d] = t ? (u > 0 ? [p, m] : [m, q]) : [p, q],
        bucu: Titik[] = [
          [c, lo(c)],
          [d, lo(d)],
          [d, Math.max(lo(d), hi(d))],
          [c, Math.max(lo(c), hi(c))],
        ];
      this.tampal(
        arah,
        zon,
        warna,
        bucu.filter((e, j) => Math.hypot(e[0] - bucu[(j + 3) % 4][0], e[1] - bucu[(j + 3) % 4][1]) > 1e-4),
        naik,
        0.05,
      );
    }
  }
  /** Tampal bentuk 2D pada badan dari satu arah. Setiap keping terletak tepat pada segi di bawahnya. */
  tampal(arah: Arah, zon: Zon, warna: string, bentuk: Titik[], naik = 0.006, condong = arah === 'sisi' ? 0.15 : 0.3) {
    const A = ARAH[arah],
      kontur = bentuk.map(([a, b]) => new THREE.Vector2(a, b));
    if (THREE.ShapeUtils.isClockWise(kontur)) kontur.reverse();
    // bentuk cembung dipotong terus; yang lain dipecahkan kepada segi tiga dahulu
    const cembung = kontur.every((p, i) => {
      const q = kontur[(i + 1) % kontur.length],
        r = kontur[(i + 2) % kontur.length];
      return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x) > -1e-6;
    });
    for (const t of cembung ? [kontur.map((_, i) => i)] : THREE.ShapeUtils.triangulateShape(kontur, [])) {
      const asal = t.map((i) => kontur[i]),
        kotak = new THREE.Box2().setFromPoints(asal);
      for (const { p, s: satah, n } of this.muka) {
        const d = satah.dot(A.n);
        if (d < condong || (arah === 'muka' && p[0].x < this.r.depan[0]) || (arah === 'buntut' && p[0].x > this.r.belakang[0]))
          continue;
        // buang awal segi tiga yang langsung tidak bertindih
        if (
          p.every((v) => v[A.u] < kotak.min.x) ||
          p.every((v) => v[A.u] > kotak.max.x) ||
          p.every((v) => v[A.v] < kotak.min.y) ||
          p.every((v) => v[A.v] > kotak.max.y)
        )
          continue;
        const q = p.map((v) => new THREE.Vector2(v[A.u], v[A.v])),
          luas = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));
        if (Math.abs(luas) < 1e-9) continue;
        if (luas < 0) q.reverse();
        let s = asal;
        for (let i = 0; i < 3 && s.length > 2; i++) {
          const a = q[i],
            e = q[(i + 1) % 3].clone().sub(a),
            sisi = (v: THREE.Vector2) => e.x * (v.y - a.y) - e.y * (v.x - a.x);
          s = s.flatMap((v, j) => {
            const w = s[(j + 1) % s.length],
              dv = sisi(v),
              dw = sisi(w),
              o = dv >= 0 ? [v] : [];
            if (dv * dw < 0) o.push(v.clone().lerp(w, dv / (dv - dw)));
            return o;
          });
        }
        if (s.length < 3) continue;
        const titik = s.map((v) => {
          const o = V(0, 0, 0);
          o[A.u] = v.x;
          o[A.v] = v.y;
          // paksi ketiga daripada persamaan satah segi tiga itu
          const m = p[0].clone().sub(o).dot(satah) / d;
          return o.addScaledVector(A.n, m + naik * 1.4); // naik searah tampalan, supaya kepingan bersebelahan tidak renggang
        });
        this.k.poli(zon, warna, titik, n);
      }
    }
  }
  /** Garis nipis pada badan. */
  garis(arah: Arah, warna: string, titik: Titik[], tebal = 0.009, zon: Zon = 'mix', naik = 0.005) {
    for (let i = 1; i < titik.length; i++) {
      const [a, b] = [titik[i - 1], titik[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        u = [((b[1] - a[1]) / l) * tebal * 0.5, (-(b[0] - a[0]) / l) * tebal * 0.5];
      this.tampal(
        arah,
        zon,
        warna,
        [
          [a[0] + u[0], a[1] + u[1]],
          [b[0] + u[0], b[1] + u[1]],
          [b[0] - u[0], b[1] - u[1]],
          [a[0] - u[0], a[1] - u[1]],
        ],
        naik,
        0.12,
      );
    }
  }
  /** Titik pada muka hadapan atau belakang badan, untuk meletakkan bibir dan pemecah angin. */
  hujung(x: number, z: number, y: number) {
    return this.letak(x, [z, y]);
  }
}
