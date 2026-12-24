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

Papan skor dimatikan sehingga `src/teras/config.ts` diisi. Untuk menghidupkannya:

1. Buat projek baharu di [Firebase Console](https://console.firebase.google.com). Jangan kongsi dengan projek lain, kerana peraturan di bawah menggantikan peraturan pangkalan data projek itu.
2. **Authentication > Sign-in method**: hidupkan **Anonymous**.
3. **Realtime Database**: cipta pangkalan data, kemudian tampal isi `firebase-rules.json` dalam tab **Rules** dan terbitkan.
4. **Project settings**: daftar aplikasi web, kemudian salin `databaseURL` dan `apiKey` ke dalam `src/teras/config.ts`.

Setiap pemain hanya boleh menulis skor sendiri. Skor masih dikira dalam pelayar, jadi pemain yang mahir boleh menghantar skor palsu; padam rekod sebegitu melalui Firebase Console.

## Struktur

- `src/main.ts`: titik mula dan gelung bingkai
- `src/teras/`: keadaan, simpanan, misi, ganjaran harian, jenis data dan tetapan papan skor
- `src/jalan/`: peraturan, trafik, polis, bos, syiling dan aliran pusingan
- `src/kereta/`: senarai kereta (`senarai.ts`) dan pembina modelnya
- `src/paparan/`: pemapar Three.js, kawasan, kesan dan lukisan setiap bingkai. `neon.ts` hanya berjalan pada grafik High; `ramai.ts` mengumpulkan salinan bentuk yang sama supaya telefon kurang bekerja
- `src/ui/`: garaj, HUD, panel, tetapan, kawalan dan papan skor
- `src/bunyi.ts`: bunyi dan muzik yang disintesis
- `laman/`: HTML, ikon, fon dan fail pemasangan. Disalin terus ke `dist/`
- `alat/bina.ts`: skrip binaan
- `ujian/`: ujian logik dan bot

### Menambah kereta

1. Tambah satu baris di **hujung** `MODEL` dalam `src/kereta/senarai.ts`. Simpanan pemain merujuk nombor kereta, jadi jangan ubah susunannya.
2. Tambah gambar 200 x 130 ke `laman/icons/cars/`, dinamakan mengikut nombor kereta.
3. Jalankan `npm run semak`.
