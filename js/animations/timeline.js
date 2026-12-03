/* Linimasa scroll: mengubah posisi scroll (vh) menjadi nilai-nilai animasi 0..1.
   Semua scene hanya MEMBACA nilai ini, jadi menggulir ke atas/bawah selalu konsisten. */
(function () {
  const L = window.LIVING, C = L.config.scroll, sm = L.smooth, rg = L.range;

  L.timeline = function (s) {
    const a1 = C.actI, a2 = C.actII, a3 = C.actIII, cd = C.cards;
    const t = {};
    t.s = s;
    // beranda -> kosmos
    t.homeFade = sm(C.heroEnd, C.transitionEnd, s);            // 0 beranda penuh, 1 hilang
    t.heroText = 1 - sm(0, C.heroEnd * 0.8, s);
    t.dolly = sm(0, C.transitionEnd, s);
    t.cosmosIn = sm(C.heroEnd - 20, C.transitionEnd, s);
    // babak (0..1 di dalam masing-masing)
    t.a1 = rg(a1[0], a1[1], s); t.a2 = rg(a2[0], a2[1], s); t.a3 = rg(a3[0], a3[1], s);
    t.act = s < a1[0] ? 0 : s < a2[0] ? 1 : s < a3[0] ? 2 : s < cd[0] ? 3 : 4;
    // Babak I: partikel mulai berkumpul pelan
    t.gather = sm(0, 1, t.a1) * 0.35;
    // Babak II
    t.form = sm(0.02, 0.30, t.a2);                              // siluet terbentuk
    t.reveal = sm(0.26, 0.42, t.a2);                            // anatomi tampak, napas, cahaya
    t.dive = 0;                                                  // 0..5 skala materi
    const d = rg(0.46, 0.96, t.a2);
    // tangga halus: tiap skala sempat "singgah" sebelum turun ke skala berikutnya
    const k = d * 5, i = Math.floor(Math.min(k, 4.9999)), f = k - i;
    t.dive = i + sm(0.35, 1.0, f);
    if (d >= 1) t.dive = 5;
    // Babak III: keluar dari materi -> larut jadi partikel
    const out = sm(0.0, 0.34, t.a3);
    t.dive = t.dive * (1 - out);
    t.dissolve = sm(0.28, 0.86, t.a3);
    t.after = sm(0.8, 1.0, t.a3);
    // kartu
    t.cards = rg(cd[0], cd[1], s);
    t.sphere = sm(0.02, 0.5, t.cards);
    // pembukaan kaptio
    const win = (v, a, b, c, e) => sm(a, b, v) * (1 - sm(c, e, v));
    t.cap1 = win(s, a1[0] + 8, a1[0] + 38, a1[1] - 34, a1[1] - 4);
    t.cap2 = win(s, a2[0] + 8, a2[0] + 40, a2[0] + 100, a2[0] + 130);
    t.cap3 = win(s, a3[0] + 4, a3[0] + 30, a3[0] + 90, a3[0] + 120);
    t.question = win(s, a3[0] + 100, a3[0] + 128, a3[1] - 4, a3[1] + 30);
    t.scale = win(t.a2, 0.46, 0.5, 0.95, 0.99) + win(t.a3, 0.0, 0.04, 0.2, 0.3);
    t.scale = L.clamp(t.scale, 0, 1);
    t.title = sm(cd[0] + 15, cd[0] + 60, s);
    return t;
  };
})();
