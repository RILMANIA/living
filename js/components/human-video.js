/* Video manusia cahaya (human.mp4) — ditempatkan di tengah layar (tidak penuh).
   Diputar mengikuti scroll (scrub): terbentuk di Babak II, menyelam ke dalam tubuh,
   lalu di Babak III benar-benar larut menjadi titik-titik yang menyatu dengan debu bintang. */
(function () {
  const L = window.LIVING, sm = L.smooth;
  const V = L.video = { ready: false, failed: false, el: null, cur: 0, dur: 6.08 };
  const T_HOLD = 3.0;
  V.heart = { x: 0.50, y: 0.234 };           // posisi jantung di dalam bingkai video (0..1)                       // detik: figur utuh bercahaya (puncak "Becoming")

  V.init = function (el) {
    V.el = el; V.heartEl = document.getElementById('heart-glow'); if (!el) { V.failed = true; return; }
    const ok = function () { V.dur = el.duration || V.dur; V.ready = true; };
    el.addEventListener('loadedmetadata', ok);
    el.addEventListener('loadeddata', ok);
    el.addEventListener('error', function () { V.failed = true; V.ready = false; el.style.display = 'none'; });
    el.querySelectorAll('source').forEach(function (s) { s.addEventListener('error', function () {
      if (el.networkState === 3) { V.failed = true; el.style.display = 'none'; } }); });
    try { el.load(); } catch (e) {}
    if (el.readyState >= 1) ok();
  };
  V.active = function () { return V.ready && !V.failed; };

  /* Mode putar:
     A  titik -> manusia  : otomatis (waktu), mulai saat Babak II dimulai, berhenti di T_HOLD
     -- menyelam (tubuh -> sel -> ... -> medan) : mengikuti scroll (video memudar / membesar)
     B  manusia -> titik  : otomatis, mulai setelah kamera keluar dari materi (Babak III)      */
  let mode = 'idle', tPlay = 0, pending = false;
  function seek(t) { const el = V.el; try { el.currentTime = Math.max(0, Math.min(V.dur - 0.02, t)); } catch (e) {} V.cur = t; }
  function play(from, to) {
    const el = V.el; V.to = to; seek(from); V.manual = false;
    const p = el.play(); if (p && p.catch) p.catch(function () { V.manual = true; });
  }
  V.update = function (tl, dt) {
    const el = V.el; if (!el || !V.active()) return;
    dt = Math.min(dt || 0.016, 0.1);
    const D = V.dur, dive = Math.min(tl.dive, 1);
    const inA3 = tl.a3 > 0;
    // pindah mode berdasarkan posisi scroll
    if (tl.a2 < 0.004 && !inA3) { if (mode !== 'idle') { mode = 'idle'; el.pause(); seek(0); } }
    else if (mode === 'idle' && !inA3) { mode = 'playA'; play(0, T_HOLD); }
    else if (mode === 'idle' && inA3) { mode = 'holdA'; el.pause(); seek(T_HOLD); }   // lompat langsung ke Babak III
    if (!inA3 && (mode === 'playB' || mode === 'doneB')) { mode = 'holdA'; el.pause(); seek(T_HOLD); }
    if (inA3 && dive > 0.04 && (mode === 'playB' || mode === 'doneB')) { mode = 'holdA'; el.pause(); seek(T_HOLD); }
    if (mode === 'holdA' && inA3 && dive < 0.04) { mode = 'playB'; play(T_HOLD, D); }
    // kemajuan waktu
    if (mode === 'playA' || mode === 'playB') {
      if (V.manual) { V.cur += dt; seek(V.cur); } else V.cur = el.currentTime;
      const end = mode === 'playA' ? T_HOLD : D - 0.03;
      if (V.cur >= end || el.ended) {
        el.pause(); seek(mode === 'playA' ? T_HOLD : D - 0.03);
        mode = mode === 'playA' ? 'holdA' : 'doneB';
      }
    }
    // opasitas & skala
    let op = 1;
    if (mode === 'idle') op = 0;
    else if (mode === 'playA') op = sm(0.0, 0.6, V.cur);
    else if (mode === 'playB') op = 1 - sm(D - 1.5, D - 0.1, V.cur);
    else if (mode === 'doneB') op = 0;
    op *= (1 - sm(0.5, 0.98, dive)) * tl.cosmosIn;
    const f = sm(0, 0.85, dive), boxH = el.offsetHeight || 600, boxW = el.offsetWidth || 1000, H = V.heart;
    const k = (1 - f) / (1 - 0.42 * f);                              // sama dengan gerak kamera menuju titik fokus
    const ty = (0.5 - H.y) * boxH * (1 - k), tx = (H.x - 0.5) * boxW * (k - 1);
    const sc = Math.exp(2.2 * dive) * (mode === 'playB' ? 1 + 0.08 * sm(T_HOLD, D, V.cur) : 1);
    el.style.transformOrigin = (H.x * 100).toFixed(1) + '% ' + (H.y * 100).toFixed(1) + '%';
    el.style.opacity = op.toFixed(3);
    el.style.visibility = op > 0.004 ? 'visible' : 'hidden';
    el.style.transform = 'translate(-50%,-50%) translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
    // jantung yang berdetak (lub-dub): cahaya hangat tepat di posisi jantung, ikut zoom video
    const hg = V.heartEl;
    if (hg) {
      const cx = innerWidth / 2 + (H.x - 0.5) * boxW * k, cy = innerHeight / 2 + (H.y - 0.5) * boxH * k;
      const t = performance.now() / 1000, P = 0.92, ph = (t % P) / P;
      const b = Math.exp(-Math.pow((ph - 0.06) / 0.05, 2)) + 0.65 * Math.exp(-Math.pow((ph - 0.27) / 0.06, 2));
      const show = (mode === 'playA' ? sm(1.9, 2.8, V.cur) : mode === 'playB' ? 1 - sm(T_HOLD + 0.2, T_HOLD + 1.6, V.cur) : mode === 'holdA' ? 1 : 0);
      const hop = op * show * (1 - sm(0.55, 0.97, dive));
      const size = boxH * 0.2 * sc * (0.8 + 0.42 * b);
      hg.style.opacity = (hop * (0.55 + 0.45 * b)).toFixed(3);
      hg.style.visibility = hop > 0.004 ? 'visible' : 'hidden';
      hg.style.width = hg.style.height = size.toFixed(1) + 'px';
      hg.style.transform = 'translate(' + (cx - size / 2).toFixed(1) + 'px,' + (cy - size / 2).toFixed(1) + 'px)';
    }
  };
})();
