// Ujian logik tulen, tanpa pelayar: node --test ujian/*.test.ts
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CARS } from '../src/kereta/senarai.ts';
import { acak, semai, semaiBaris } from '../src/teras/acak.ts';
import { bijiCabaran, hariCabaran, keretaCabaran } from '../src/teras/cabaran.ts';
import { gabung, pilih } from '../src/teras/gabung.ts';
import { HARIAN, kiraHarian } from '../src/teras/harian.ts';
import type { Simpanan } from '../src/teras/jenis.ts';
import { HADIAH, buatMisi, hariIni, kira, semak, teksMisi } from '../src/teras/misi.ts';
import { bersihNama } from '../src/ui/papan.ts';

const simpanan = (): Simpanan => ({
  coins: 0,
  best: 0,
  paint: 0,
  own: [0],
  car: 0,
  cars: [0],
  up: { nitro: 0, magnet: 0, bonus: 0 },
  mute: false,
  set: { q: 'auto', music: 100, fx: 100, big: false, left: false, shake: true, getar: true },
  bestMasa: 0,
  bestDrift: 0,
  bestTouge: 0,
  alat: { rim: 0, sayap: 0, jalur: 0 },
  milik: { rim: [0], sayap: [0, 1], jalur: [0, 1] },
});

test('misi: tiga jenis berbeza setiap hari, sama untuk semua pemain', () => {
  const teks = new Set<string>();
  for (let d = 0; d < 400; d++) {
    const hari = hariIni(new Date(2026, 0, 1 + d)),
      m = buatMisi(hari);
    assert.equal(m.length, HADIAH.length);
    assert.equal(new Set(m.map((q) => q.k)).size, 3, hari);
    assert.deepEqual(m, buatMisi(hari));
    for (const q of m) {
      assert.ok(q.had > 0 && q.n === 0 && !q.siap);
      teks.add(teksMisi(q));
    }
  }
  assert.equal(teks.size, 21, 'setiap jenis pada setiap tahap patut pernah muncul');
});

test('misi: hadiah dibayar sekali sahaja, dan kemajuan tidak melebihi had', () => {
  const s = simpanan(),
    [m] = semak(s);
  assert.equal(kira(s, m.k, m.had - 1), 0);
  assert.equal(kira(s, m.k, 50), HADIAH[0]);
  assert.equal(m.n, m.had);
  assert.equal(kira(s, m.k, 50), 0);
});

test('misi: diganti apabila hari bertukar', () => {
  const s = simpanan();
  s.misi = { hari: '2020-01-01', senarai: buatMisi('2020-01-01') };
  semak(s);
  assert.equal(s.misi.hari, hariIni());
});

test('ganjaran harian: berturut-turut, terlepas sehari, sudah dituntut, jam diundur', () => {
  const kini = new Date(2027, 0, 1, 9); // merentasi tahun baharu
  assert.deepEqual(kiraHarian(undefined, kini), { boleh: true, kali: 0 });
  assert.deepEqual(kiraHarian({ hari: '2026-12-31', kali: 3 }, kini), { boleh: true, kali: 3 });
  assert.deepEqual(kiraHarian({ hari: '2026-12-30', kali: 3 }, kini), { boleh: true, kali: 0 });
  assert.deepEqual(kiraHarian({ hari: '2027-01-01', kali: 4 }, kini), { boleh: false, kali: 4 });
  assert.equal(kiraHarian({ hari: '2027-01-05', kali: 4 }, kini).boleh, false);
  assert.ok(HARIAN.every((h, i) => i === 0 || h > HARIAN[i - 1]));
});

test('kereta: nama unik, harga munasabah, dan setiap satu ada gambar', () => {
  assert.equal(new Set(CARS.map((c) => c.name)).size, CARS.length);
  assert.equal(CARS[0].cost, 0, 'kereta pertama mesti percuma');
  for (const [i, c] of CARS.entries()) {
    assert.ok(i === 0 || c.cost > 0, c.name);
    assert.ok(c.speed >= 1 && c.grip >= 1 && c.nos >= 1, c.name);
    assert.ok(c.pipes.length >= 1 && c.pipes.length <= 4, `${c.name}: api nitro menyokong 1 hingga 4 ekzos`);
    assert.ok(existsSync(join(import.meta.dirname, `../laman/icons/cars/${i}.webp`)), `${c.name}: tiada gambar ${i}.webp`);
  }
  assert.equal(readdirSync(join(import.meta.dirname, '../laman/icons/cars')).length, CARS.length);
});

test('cabaran harian: hari Malaysia, giliran kereta penuh, dan nombor rawak yang sama', () => {
  assert.equal(hariCabaran(new Date('2026-12-24T15:59:59Z')), '2026-12-24');
  assert.equal(hariCabaran(new Date('2026-12-24T16:00:00Z')), '2026-12-25');
  const kereta = Array.from({ length: CARS.length }, (_, i) =>
    keretaCabaran(hariCabaran(new Date(Date.UTC(2027, 0, 1 + i))), CARS.length),
  );
  assert.equal(new Set(kereta).size, CARS.length);
  const urutan = (hari: string) => {
    semai(bijiCabaran(hari));
    const o = [acak(), acak()];
    semaiBaris();
    o.push(acak());
    semai(null);
    return o;
  };
  assert.deepEqual(urutan('2027-01-01'), urutan('2027-01-01'));
  assert.notDeepEqual(urutan('2027-01-01'), urutan('2027-01-02'));
});

test('akaun: menggabungkan dua telefon tanpa kehilangan atau penggandaan', () => {
  const a = simpanan(),
    b = simpanan();
  Object.assign(a, { coins: 500, best: 900, cars: [0, 3], masuk: { hari: '2027-01-02', kali: 2 } });
  Object.assign(b, { coins: 800, best: 700, cars: [0, 5], masuk: { hari: '2027-01-01', kali: 9 } });
  a.up.nitro = 2;
  b.up.magnet = 1;
  const g = gabung(a, b);
  assert.deepEqual([g.coins, g.best, g.cars, g.up.nitro, g.up.magnet], [800, 900, [0, 3, 5], 2, 1]);
  assert.equal(g.masuk?.hari, '2027-01-02');
  assert.deepEqual(gabung(g, b).coins, 800);
  assert.equal(pilih(a, b, 4, 4, true), a, 'versi sama: simpanan telefon terkini');
  assert.equal(pilih(a, b, 3, 4, false).coins, 800, 'telefon lain lebih baharu');
  a.coins = 100;
  assert.equal(pilih(b, a, 3, 4, false).coins, 100, 'syiling yang dibelanjakan di telefon lain tidak kembali');
});

test('papan skor: nama dibersihkan', () => {
  assert.equal(bersihNama('  Ali   Baba  '), 'Ali Baba');
  assert.equal(bersihNama('<b>x</b>'), 'bxb');
  assert.equal(bersihNama('a'.repeat(40)).length, 12);
  assert.equal(bersihNama(undefined), '');
});
