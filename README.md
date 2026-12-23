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

Buka melalui pelayan web, bukan dengan klik dua kali pada `index.html`:

```sh
python3 -m http.server 8000
```

Kemudian buka <http://localhost:8000>. Tiada langkah pemasangan atau binaan.

## Papan skor

Papan skor dimatikan sehingga `src/config.js` diisi. Untuk menghidupkannya:

1. Buat projek baharu di [Firebase Console](https://console.firebase.google.com). Jangan kongsi dengan projek lain, kerana peraturan di bawah menggantikan peraturan pangkalan data projek itu.
2. **Authentication > Sign-in method**: hidupkan **Anonymous**.
3. **Realtime Database**: cipta pangkalan data, kemudian tampal isi `firebase-rules.json` dalam tab **Rules** dan terbitkan.
4. **Project settings**: daftar aplikasi web, kemudian salin `databaseURL` dan `apiKey` ke dalam `src/config.js`.

Setiap pemain hanya boleh menulis skor sendiri. Skor masih dikira dalam pelayar, jadi pemain yang mahir boleh menghantar skor palsu; padam rekod sebegitu melalui Firebase Console.

## Struktur

- `index.html`: skrin, gaya dan menu
- `src/main.js`: jalan, trafik, polis, kesan, bunyi, peraturan dan kawalan
- `src/cars.js`: bentuk dan senarai kereta
- `src/hatch.js`, `src/hyper.js`: kereta Chili dan Pulse
- `src/misi.js`: misi harian
- `src/papan.js`, `src/config.js`, `firebase-rules.json`: papan skor
- `sw.js`, `manifest.webmanifest`, `icons/`: pemasangan dan mod tanpa internet
- `vendor/`: Three.js (MIT) dan fon Saira (OFL)
