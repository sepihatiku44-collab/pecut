# Speed: endless racing

Permainan lumba kereta 3D tanpa henti untuk telefon (dahulunya Pecut, teks permainan dalam bahasa Inggeris), dibina dengan [Three.js](https://threejs.org).

**Main sekarang: <https://sepihatiku44-collab.github.io/pecut/>**

- Leret kiri dan kanan untuk mengelak, leret ke atas atau tekan butang untuk nitro.
- Kutip syiling untuk membeli kereta, cat dan naik taraf.
- Siapkan tiga misi setiap hari, elak kerja jalan dan lepaskan diri daripada polis.
- Tewaskan bos lori setiap 5 km: elak tong yang dilontar, atau rempuh dengan nitro.
- Tuntut ganjaran harian yang makin besar sehingga hari ke-7.
- Pilih grafik Auto, Low, Medium atau High dalam Settings.
- Boleh dipasang pada telefon dan dimainkan tanpa internet selepas dibuka sekali.

## Cara jalankan

Perlukan [Node.js](https://nodejs.org) 22.18 atau lebih baharu.

```sh
npm install
npm run main
```

Kemudian buka <http://localhost:8000>. Muat semula laman selepas menyimpan perubahan dalam `src/`.

| Arahan | Fungsi |
| --- | --- |
| `npm run main` | Pelayan pembangunan |
| `npm run bina` | Bina laman siap ke dalam `dist/` |
| `npm run semak` | Semua semakan: jenis, ujian logik, binaan dan bot |
| `npm run format` | Kemaskan susunan kod |

Untuk `npm run bot` buat kali pertama, jalankan `npx playwright install chromium` dahulu.

## Ujian dan penerbitan

Setiap push menjalankan `.github/workflows/semak.yml`. Bot memandu 24 pusingan, melawan bos dan polis, membeli kereta, dan bermain tanpa internet. Push ke `main` diterbitkan ke GitHub Pages hanya jika semuanya lulus. Branch lain diuji sahaja.

Ini memerlukan **Settings > Pages > Source: GitHub Actions**.

## Papan skor

Papan skor menggunakan [Supabase](https://supabase.com). Jadual dan fungsinya ada dalam `supabase/papan-skor.sql`, dan alamatnya dalam `src/teras/config.ts`. Kosongkan `url` di situ untuk mematikan papan skor.

- Pemain tidak perlu log masuk. Setiap pelayar menyimpan satu kunci rawak, dan hanya kunci itu boleh mengubah rekodnya.
- Jadual `speed_skor` tidak boleh dibaca atau ditulis terus. Game hanya boleh memanggil `speed_hantar` dan `speed_teratas`.
- Skor dikira dalam pelayar, jadi pemain yang mahir masih boleh menghantar skor palsu. Padam rekod sebegitu dalam **Table Editor > speed_skor**.

## Struktur

- `src/main.ts`: titik mula dan gelung bingkai
- `src/teras/`: keadaan, simpanan, misi, ganjaran harian, jenis data dan tetapan papan skor
- `src/jalan/`: peraturan, trafik, polis, bos, syiling dan aliran pusingan
- `src/kereta/`: senarai kereta (`senarai.ts`) dan modelnya. `rangka.ts` ialah garisan badan, `rupa.ts` butiran setiap kereta, `bahagian.ts` alat ganti yang dikongsi (sayap, lampu, pintu), `poligon.ts` kit yang menukar semuanya menjadi segi. `awam.ts` membina trafik dan polis, `hyper.ts` membina Pulse
- `src/paparan/`: pemapar Three.js, kawasan, kesan dan lukisan setiap bingkai. `neon.ts` hanya berjalan pada grafik High; `ramai.ts` mengumpulkan salinan bentuk yang sama supaya telefon kurang bekerja
- `src/ui/`: garaj, HUD, panel, tetapan, kawalan dan papan skor
- `src/bunyi.ts`: bunyi dan muzik yang disintesis
- `laman/`: HTML, ikon, fon dan fail pemasangan. Disalin terus ke `dist/`
- `alat/bina.ts`: skrip binaan
- `ujian/`: ujian logik dan bot

### Menambah kereta

1. Tambah kerangka badan dalam `src/kereta/rangka.ts` dan butirannya dalam `src/kereta/rupa.ts`, atau guna bentuk yang sudah ada.
2. Tambah kereta di **hujung** `CARS` dalam `src/kereta/senarai.ts`. Simpanan pemain merujuk nombor kereta, jadi jangan ubah susunannya.
3. Tambah gambar 200 x 130 ke `laman/icons/cars/`, dinamakan mengikut nombor kereta.
4. Jalankan `npm run semak`.
