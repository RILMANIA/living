/* ============================================================
   LIVING — konfigurasi pusat
   Ubah angka di sini untuk menyetel panjang scroll, audio, dan bot.
   ============================================================ */
window.LIVING = window.LIVING || {};

LIVING.config = {
  /* Titik-titik scroll, dalam satuan "vh" (1 vh = tinggi layar).
     Semua animasi 3D dihubungkan ke posisi scroll ini. */
  scroll: {
    heroEnd: 70,            // beranda mulai bergeser ke kosmos
    transitionEnd: 150,     // beranda sudah hilang sepenuhnya
    actI:   [150, 290],     // BABAK I  — Before Existence
    actII:  [290, 690],     // BABAK II — Becoming (termasuk perjalanan ke dalam materi)
    actIII: [690, 860],     // BABAK III — Returning
    cards:  [860, 1040],    // tiga kartu muncul + Cosmic Sphere
    tail: 60                // ruang kosong di akhir
  },

  /* Audio */
  audio: {
    music: 'assets/audio/gamelan.mp3',
    musicVolume: 0.55,      // 0..1
    crossfade: 7,           // detik tumpang-tindih agar loop tidak terasa putus
    ambientVolume: 1.0
  },

  /* Bot untuk tiap kartu.
     type "ndjson"  = bot lokal buatan Ibu (Suwung/Terrain): POST {pesan, riwayat} -> aliran baris JSON.
     type "simple"  = API lain: POST {message, history} -> {reply}.
     endpoint kosong (null) = balasan contoh.
     "status" = alamat pemeriksa (opsional) untuk tahu bot sudah menyala.
     "code"   = kode akses (hanya bila bot dibuka lewat tunnel/internet dan memakai kode_akses).
     Saat situs dipublikasikan, ganti 127.0.0.1 dengan alamat publik bot (mis. alamat cloudflared). */
  bots: {
    suwung:  { type: 'ndjson', endpoint: 'http://127.0.0.1:8765/api/chat', status: 'http://127.0.0.1:8765/api/status', code: '' },
    terrain: { type: 'ndjson', endpoint: 'http://127.0.0.1:8766/api/chat', status: 'http://127.0.0.1:8766/api/status', code: '' },
    living:  { endpoint: null }
  },
  /* true = pesan kendala menyertakan petunjuk teknis untuk pemilik situs; ubah ke false saat publik */
  debug: true
};
