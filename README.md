# LIVING — Ancient Wisdom · Modern Life  (front end 3D, v1)

HTML + CSS + JavaScript murni, Three.js untuk 3D. Tanpa framework, tanpa proses build.

## Cara menjalankan
1. **Paling mudah:** buka `index.html` dengan Chrome / Edge / Firefox (klik dua kali). Semua aset sudah disertakan, tidak perlu internet.
2. **Atau lewat server lokal** (disarankan bila dipasang di hosting): klik dua kali `jalankan.bat`, atau di terminal folder ini jalankan `python -m http.server 8080` lalu buka http://localhost:8080
3. Suara: hanya musik gamelan (loop tanpa putus). Menyala setelah klik/sentuh pertama atau lewat tombol ENABLE SOUND.

## Struktur
- `index.html` — kerangka halaman
- `css/style.css` — semua gaya (hero, kaptio babak, kartu, ruang bot, mobile)
- `js/config.js` — **pusat setelan**: titik scroll tiap babak, volume musik, alamat bot
- `js/scenes/home-scene.js` — Page One (bidang gambar 3D, parallax, daun, kursi)
- `js/scenes/cosmos-scene.js` — Page Two (menggabungkan semua komponen kosmos)
- `js/components/` — fountain, bird, audio, calendar (Saka), mandala, smoke, human, journey, cosmic-sphere, energy-streams, cards, chat
- `js/animations/timeline.js` — mengubah posisi scroll menjadi progres tiap babak
- `js/data/textures.js` — gambar beranda sebagai data (dibuat oleh `tools/build_assets.py`)
- `assets/` — musik gamelan, font, gambar referensi, peta kedalaman

## Yang bisa kamu setel
- **Panjang tiap babak**: `js/config.js` -> `scroll` (satuan vh).
- **Hubungkan bot**: `js/config.js` -> `bots.suwung.endpoint` dst. Permintaan: `POST {bot, message, history}` -> `{reply}`.
- **Musik**: ganti `assets/audio/gamelan.mp3` (loop tanpa putus dengan crossfade, `crossfade` di config).
- **Gambar beranda**: ganti `assets/img/reference-home.png`, lalu jalankan `python tools/build_assets.py` (perlu opencv-python, numpy, pillow).

## Catatan
- Tanggal Saka dihitung otomatis dari tanggal perangkat (kalender Saka sipil: 31 Okt 2026 = 9 Kartika 1948 Saka).
- Perjalanan sel-DNA-atom-kuark-medan adalah visualisasi konseptual (ditulis di layar), bukan foto.
- Tanpa WebGL: beranda tampil sebagai gambar diam dan kartu tetap berfungsi. `prefers-reduced-motion` dihormati.

## v4 — Video manusia cahaya
- `assets/video/human.webm` (VP9) dan `human.mp4` (H.264): tanpa suara, latar dihitamkan agar menyatu dengan kosmos.
- Video ada di tengah layar (bukan penuh), dicampur dengan mode `screen`, diputar mengikuti scroll:
  Babak II = tubuh terbentuk → saat menyelam video memudar dan masuk ke perjalanan materi → Babak III = video larut menjadi titik-titik dan menyatu dengan debu bintang.
- Pengaturan: `js/components/human-video.js` (T_HOLD = detik puncak), ukuran di `css/style.css` (`#human-video`).
- Bila video gagal dimuat, otomatis kembali ke figur partikel versi sebelumnya.

## v5
- Video diputar otomatis untuk titik → manusia (mulai saat Babak II) dan manusia → titik (setelah keluar dari perjalanan materi). Tubuh → sel → … → medan tetap mengikuti scroll.
- "Tangan" (aliran energi sphere → kartu) dihapus.
- Bentuk kartu baru (sudut cekung, bingkai ganda); SUWUNG merah bata, TERRAIN tetap hijau, LIVING emas.

## v6 — Beranda berlapis (layer)
Layer (dari file GPT Bu Menuk, dipotong otomatis jadi transparan oleh `tools/build_layers.py`):
- `layer-bg.jpg`  latar (sawah, gunung, sofa, meja) — hanya daun/ranting di latar yang bergoyang sangat halus
- `layer-plants.png` sulur melati, pakis, hibiscus — bergoyang sendiri (sulur menggantung dari atas, pakis dari pangkal)
- `layer-chair.png` kursi rotan — berayun seperti bandul dari ujung tali
- `layer-fountain.png` bak batu + pipa bambu (dipotong dari gambar lama); air masih efek kode (`js/components/fountain.js`)
- Peta goyang/kedalaman: `map-bg.png`, `map-plants.png`.
Ganti layer: taruh PNG baru di `assets/img/src/` (nama sama), jalankan `python3 tools/build_layers.py`.
Pengaturan kekuatan goyang: `js/scenes/home-scene.js` (parameter `sway`, `uAngle`).

## v7
- Kartu "Three Domains" muncul otomatis (berbasis waktu) begitu halaman tercapai: naik bergantian, memantul halus di puncak (2/3 layar dari atas). Di mobile tetap mengikuti scroll.
- Sel pertama lahir di perut tubuh (video manusia ikut membesar dan memudar saat menyelam).
- Nukleon: bola energi tanpa warna muatan/listrik; tiap bola berputar pada porosnya, poros miring kiri/kanan.

## v8
- Kuark kembali sebagai tiga node energi (bola energi merah-hijau-biru, padat dan lembut) yang berputar di dalam tiap nukleon. Tidak ada garis/listrik.

## v9
- Nukleon kembali ke bentuk v3 (cakram proton/neutron bertumpuk + garis tipis antar-nukleon); kuark = bola energi R-G-B, tanpa listrik/gluon; tiap tiga kuark berputar pada poros miring.
- Human (video) kini punya jantung berdetak (cahaya hangat lub-dub, `#heart-glow`); sel pertama ("THE CELLS") lahir di dalam jantung itu. Posisi jantung: `V.heart` di `js/components/human-video.js`.

## v10
- Video manusia diganti dengan video baru dari Bu Menuk (PixVerse, jantung bercahaya di dada). Suara videonya dibuang (hanya gamelan). Video lama ada di `assets/video/old/`.
- Garis tipis antar-nukleon dihapus juga: tidak ada garis/listrik sama sekali di nukleon & kuark.
- Judul tab menampilkan nomor versi (· v10) agar mudah memastikan versi mana yang sedang dibuka. Hapus di `index.html` (<title>) bila tidak perlu.

## v12 — satu klik
- Cukup SATU berkas: `jalankan.bat` di folder utama. Ia menyalakan Ollama (bila belum), bot Suwung (8765), bot Terrain (8766), lalu membuka situs di alamat http://localhost:80xx (tanpa cache, jadi selalu versi terbaru).
- `jalankan_bot.bat` dihapus. Di folder `bots/Suwung` dan `bots/Terrain`, `jalankan.bat` diganti nama menjadi `jalankan_sendiri.bat` (hanya untuk membuka bot sendirian, TIDAK untuk situs).
- Judul tab menampilkan versi (· v12).

## Bot Suwung & Terrain (sejak v11)
- `bots/Suwung` (port 8765) dan `bots/Terrain` (port 8766): salinan bot buatan Ibu. Perubahan di server hanya izin CORS dan opsi `--tanpa-browser`.
- Alamat bot diatur di `js/config.js`. Bila bot dibuka lewat internet, isi `endpoint`/`status` dengan alamat publik, `code` dengan kode akses, dan `debug` ke `false`.
