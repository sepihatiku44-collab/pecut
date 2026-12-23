# Pecut: lumba tanpa henti

Permainan lumba kereta 3D tanpa henti dalam Bahasa Melayu untuk telefon, dibina dengan [Three.js](https://threejs.org).

Leret kiri dan kanan untuk mengelak trafik, kutip syiling, guna nitro untuk merempuh kereta, dan ambil magnet serta perisai. Syiling boleh membeli kereta, cat dan naik taraf di garaj.

## Cara jalankan

Permainan perlu dibuka melalui pelayan web, bukan dengan klik dua kali pada `index.html`, dan perlukan internet untuk memuatkan Three.js dan fon.

```sh
python3 -m http.server 8000
```

Kemudian buka <http://localhost:8000>. Tiada langkah pemasangan atau binaan.

## Struktur

- `index.html`: skrin, gaya dan menu
- `src/main.js`: jalan, trafik, kesan, bunyi, peraturan dan kawalan
- `src/cars.js`: bentuk dan senarai kereta
- `src/util.js`: fungsi bantuan
