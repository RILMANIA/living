/* Audio LIVING
   - Musik gamelan (file kamu) di-loop tanpa putus dengan crossfade dua elemen audio.
   - Suara air, angin, gesekan daun, kicau burung, dan pad kosmos dibuat langsung
     lewat Web Audio (tanpa file tambahan).
   - Baru menyala setelah ada interaksi pertama (klik/sentuh/tombol) atau tombol suara. */
(function () {
  const L = window.LIVING;
  const cfg = L.config.audio;
  const A = L.Audio = { started: false, muted: false, mix: 0, ctx: null };
  let btn, musicEls = [], active = 0, master = 0, masterTarget = 1, tickId = 0;
  let amb, ambHome, ambPad, noiseW, noiseP;

  const rand = (a, b) => a + Math.random() * (b - a);

  function noiseBuf(ctx, sec, pink) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (pink) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  function loopSrc(ctx, buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }

  /* ---------- sintesis lingkungan ---------- */
  function buildAmbient(ctx) {
    amb = ctx.createGain(); amb.gain.value = 0; amb.connect(ctx.destination);
    ambHome = ctx.createGain(); ambHome.gain.value = 1; ambHome.connect(amb);
    ambPad = ctx.createGain(); ambPad.gain.value = 0; ambPad.connect(amb);
    
    // pad kosmos
    const lpf = ctx.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 520; lpf.connect(ambPad);
    [[65.41, 'triangle', 0.5], [98.0, 'sine', 0.4], [130.9, 'sine', 0.25], [196.3, 'sine', 0.12]].forEach((p, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = p[1]; o.frequency.value = p[0] * (1 + (i % 2 ? 0.0014 : -0.001));
      g.gain.value = p[2] * 0.5; o.connect(g); g.connect(lpf); o.start();
      const lfo = ctx.createOscillator(), lg2 = ctx.createGain(); lfo.frequency.value = 0.05 + i * 0.027; lg2.gain.value = p[2] * 0.25;
      lfo.connect(lg2); lg2.connect(g.gain); lfo.start();
    });
  }

  A.chirp = function (n, vol) {
    return;   // kicau dimatikan
    if (!A.started || A.muted || !A.ctx) return;
    const ctx = A.ctx; n = n || 3; vol = (vol == null ? 0.07 : vol) * (1 - A.mix);
    let t = ctx.currentTime + 0.02;
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = rand(3300, 4800), d = rand(0.05, 0.1);
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rand(0.78, 1.28), t + d);
      o.frequency.exponentialRampToValueAtTime(f * rand(0.9, 1.15), t + d * 1.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 1.7);
      o.connect(g); g.connect(ambHome); o.start(t); o.stop(t + d * 1.8);
      t += d * 1.7 + rand(0.05, 0.16);
    }
  };

  /* ---------- musik loop tanpa putus ---------- */
  function buildMusic() {
    for (let i = 0; i < 2; i++) {
      const a = new Audio(cfg.music); a.preload = 'auto'; a.volume = 0; a.loop = false; musicEls.push(a);
    }
    musicEls[0].play().catch(() => {});
    musicEls[0]._born = performance.now();
  }
  function gain(el, X) {
    if (!el.duration || isNaN(el.duration)) return 0;
    const t = el.currentTime, d = el.duration;
    const fin = el._first ? 3 : X;
    const f = Math.max(0, Math.min(1, t / fin, (d - t) / X));
    return Math.sin(f * Math.PI / 2);
  }
  function tick() {
    const X = cfg.crossfade;
    master += (masterTarget - master) * 0.06;
    const cur = musicEls[active], other = musicEls[1 - active];
    if (cur && cur.duration && cur.currentTime >= cur.duration - X && other.paused) {
      other.currentTime = 0; other._first = false; other.play().catch(() => {});
      active = 1 - active;
    }
    musicEls.forEach(el => {
      if (el.paused) return;
      if (el.duration && el.currentTime >= el.duration - 0.05) { el.pause(); el.currentTime = 0; el.volume = 0; return; }
      const mixVol = 1 - A.mix * 0.4;
      try { el.volume = Math.max(0, Math.min(1, cfg.musicVolume * gain(el, X) * master * mixVol)); } catch (e) {}
    });
    if (A.ctx && amb) amb.gain.setTargetAtTime(master * cfg.ambientVolume * 0.9, A.ctx.currentTime, 0.1);
    if (ambHome) ambHome.gain.setTargetAtTime(1 - Math.min(1, A.mix * 1.4), A.ctx.currentTime, 0.2);
    if (ambPad) ambPad.gain.setTargetAtTime(Math.min(1, A.mix * 1.3) * 0.55, A.ctx.currentTime, 0.3);
  }

  /* ---------- kontrol ---------- */
  function paint() {
    if (!btn) return;
    const on = A.started && !A.muted;
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.querySelector('.lbl').textContent = on ? 'SOUND ON' : (A.started ? 'SOUND OFF' : 'ENABLE SOUND');
    btn.classList.toggle('pulse', !A.started);
  }
  A.start = function () {
    if (A.started) return;
    A.started = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      A.ctx = null;
      /* hanya musik gamelan: tidak ada suara sintetis lain */
    } catch (e) { console.warn('Web Audio tidak tersedia', e); }
    buildMusic(); musicEls[0]._first = true;
    masterTarget = A.muted ? 0 : 1; master = 0;
    tickId = setInterval(tick, 80);
    paint();
  };
  A.toggle = function () {
    if (!A.started) { A.muted = false; A.start(); }
    else { A.muted = !A.muted; masterTarget = A.muted ? 0 : 1; if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); }
    try { localStorage.setItem('living.muted', A.muted ? '1' : '0'); } catch (e) {}
    paint();
  };
  A.setMix = function (m) { A.mix = m; };

  A.init = function (button) {
    btn = button;
    try { A.muted = localStorage.getItem('living.muted') === '1'; } catch (e) {}
    btn.addEventListener('click', function (e) { e.stopPropagation(); A.toggle(); });
    // interaksi pertama di halaman = izin untuk menyalakan suara (kecuali pengguna pernah membisukan)
    const first = function (e) {
      if (btn.contains(e.target)) return;
      if (!A.muted) A.start();
      ['pointerdown', 'keydown', 'touchend'].forEach(n => window.removeEventListener(n, first, true));
    };
    ['pointerdown', 'keydown', 'touchend'].forEach(n => window.addEventListener(n, first, true));
    document.addEventListener('visibilitychange', function () {
      if (!A.ctx) return;
      if (document.hidden) { A.ctx.suspend(); musicEls.forEach(e => e.pause()); }
      else { A.ctx.resume(); musicEls.forEach(e => { if (e.currentTime > 0 && e.currentTime < e.duration - 0.1) e.play().catch(() => {}); }); }
    });
    paint();
  };
})();
