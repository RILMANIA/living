/* Tiga kartu tarot: SUWUNG (teratai), TERRAIN (pohon suci + akar), LIVING (matahari).
   Seni kartu digambar sebagai SVG dari rumus (bingkai emas, ukiran botani).
   Desktop: tiga kartu sejajar horizontal, melayang. Mobile: tersusun vertikal dalam alur halaman. */
(function () {
  const L = window.LIVING;
  const sm = L.smooth;
  const f = n => (+n).toFixed(1);

  const DEF = [
    { id: 'suwung', name: 'SUWUNG', desc: 'Mindfulness and inner space.', stroke: '#f0d4a8', glow: '#f6c98a', sub: 'Mindfulness and inner space.' },
    { id: 'terrain', name: 'TERRAIN', desc: 'Health and the landscape of your body.', stroke: '#dcc279', glow: '#efd78f', sub: 'Health and the landscape of your body.' },
    { id: 'living', name: 'LIVING', desc: 'Philosophy and the art of living.', stroke: '#82521a', glow: '#b9822a', sub: 'Philosophy and the art of living.' }
  ];

  /* ---------- potongan seni ---------- */
  function leaf(x, y, ang, len, w) {
    return '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(ang) + ')"><path d="M0 0C' + f(w) + ' ' + f(-len * 0.3) + ' ' + f(w * 0.8) + ' ' + f(-len * 0.8) + ' 0 ' + f(-len) + 'C' + f(-w * 0.8) + ' ' + f(-len * 0.8) + ' ' + f(-w) + ' ' + f(-len * 0.3) + ' 0 0Z"/><path d="M0 -2L0 ' + f(-len * 0.8) + '" opacity=".6"/></g>';
  }
  function vine(x, y0, y1, amp, flip, seed) {
    const r = L.rng(seed); let d = 'M' + f(x) + ' ' + f(y0), lv = '';
    const n = 9, dy = (y1 - y0) / n;
    for (let i = 1; i <= n; i++) {
      const px = x + Math.sin(i * 1.3 + seed) * amp, py = y0 + dy * i;
      d += ' Q' + f(x + Math.sin((i - 0.5) * 1.3 + seed) * amp * 1.7) + ' ' + f(py - dy / 2) + ' ' + f(px) + ' ' + f(py);
      const side = i % 2 ? 1 : -1;
      lv += leaf(px, py, side * flip * (55 + r() * 25), 13 + r() * 8, 4.4 + r() * 2);
    }
    return '<path d="' + d + '" fill="none"/>' + lv;
  }
  function corner(tx, ty, sx, sy) {
    return '<g transform="translate(' + tx + ' ' + ty + ') scale(' + sx + ' ' + sy + ')" fill="none">' +
      '<path d="M3 46C3 20 20 3 46 3"/><path d="M3 32C3 17 17 3 32 3"/><path d="M12 12C20 12 22 20 16 24C10 28 6 20 12 12Z"/>' +
      '<circle cx="9.5" cy="9.5" r="1.7" class="fl"/><path d="M46 3C52 3 56 6 58 11"/><path d="M3 46C3 52 6 56 11 58"/>' + leaf(26, 26, 135, 14, 4) + '</g>';
  }
  /* bentuk kartu: sudut cekung (bukan persegi kaku). Dipakai untuk potongan kartu & bingkai dalam. */
  const W0 = 300, H0 = 469, R0 = 26;
  function shapePath(i) {
    const R = R0 + i, o = Math.sqrt(R * R - i * i), r = f(R);
    return 'M' + f(o) + ' ' + f(i) + 'H' + f(W0 - o) + 'A' + r + ' ' + r + ' 0 0 0 ' + f(W0 - i) + ' ' + f(o) +
      'V' + f(H0 - o) + 'A' + r + ' ' + r + ' 0 0 0 ' + f(W0 - o) + ' ' + f(H0 - i) +
      'H' + f(o) + 'A' + r + ' ' + r + ' 0 0 0 ' + f(i) + ' ' + f(H0 - o) +
      'V' + f(o) + 'A' + r + ' ' + r + ' 0 0 0 ' + f(o) + ' ' + f(i) + 'Z';
  }
  function frame() {
    let s = '<path d="' + shapePath(7) + '" stroke-width="1.9"/><path d="' + shapePath(15) + '" stroke-width=".7"/>';
    const pts = [[15, 15, 1, 1], [285, 15, -1, 1], [15, 454, 1, -1], [285, 454, -1, -1]];
    pts.forEach(p => { s += '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ' ' + p[3] + ')" fill="none"><path d="M30 3C34 3 38 5 40 9"/><path d="M3 30C3 34 5 38 9 40"/><circle cx="12" cy="12" r="2.2" class="fl"/>' + leaf(21, 21, 135, 11, 3.2) + '</g>'; });
    s += '<g class="fl"><path d="M150 4.5l4.5 4.5-4.5 4.5-4.5-4.5z"/><path d="M150 449.5l4.5 4.5-4.5 4.5-4.5-4.5z"/></g>';
    return s;
  }
  function arch() {
    return '<path d="M50 304V142A100 100 0 0 1 250 142V304Z" stroke-width="1.3" class="win"/><path d="M57 297V143A93 93 0 0 1 243 143V297Z" stroke-width=".6" fill="none"/>';
  }
  function divider(y) {
    return '<g fill="none"><path d="M40 ' + y + 'H134"/><path d="M166 ' + y + 'H260"/><path d="M150 ' + (y - 5) + 'l5 5-5 5-5-5z" class="fl"/><circle cx="141" cy="' + y + '" r="1.6" class="fl"/><circle cx="159" cy="' + y + '" r="1.6" class="fl"/></g>';
  }
  function dotsRing(cx, cy, r, n, size) {
    let s = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; s += '<circle class="fl" cx="' + f(cx + Math.sin(a) * r) + '" cy="' + f(cy - Math.cos(a) * r) + '" r="' + size + '"/>'; } return s;
  }

  function lotus() {
    const cx = 150, cy = 238;
    const petal = (a, len, w) => '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + a + ')"><path class="pf" d="M0 0C' + w + ' ' + (-len * 0.22) + ' ' + w * 0.95 + ' ' + (-len * 0.74) + ' 0 ' + (-len) + 'C' + (-w * 0.95) + ' ' + (-len * 0.74) + ' ' + (-w) + ' ' + (-len * 0.22) + ' 0 0Z"/><path d="M0 -6L0 ' + (-len * 0.78) + '" opacity=".55"/><path d="M' + (w * 0.45) + ' ' + (-len * 0.3) + 'Q' + (w * 0.4) + ' ' + (-len * 0.6) + ' 0 ' + (-len * 0.9) + '" opacity=".35"/><path d="M' + (-w * 0.45) + ' ' + (-len * 0.3) + 'Q' + (-w * 0.4) + ' ' + (-len * 0.6) + ' 0 ' + (-len * 0.9) + '" opacity=".35"/></g>';
    let s = '<circle cx="150" cy="170" r="80" stroke-width=".7" fill="none" opacity=".7"/><circle cx="150" cy="170" r="70" stroke-width=".5" fill="none" opacity=".5"/>' + dotsRing(150, 170, 86, 48, 0.9);
    s += '<g fill="none">';
    [-66, -33, 0, 33, 66].forEach(a => s += petal(a, 96, 25));
    [-50, -17, 17, 50].forEach(a => s += petal(a, 80, 22));
    [-26, 0, 26].forEach(a => s += petal(a, 62, 18));
    s += '</g>';
    for (let i = -3; i <= 3; i++) s += '<circle class="fl" cx="' + (150 + i * 5) + '" cy="' + (190 - Math.abs(i) * 2) + '" r="1.5"/>';
    s += '<g fill="none"><ellipse cx="150" cy="246" rx="62" ry="6.5"/><ellipse cx="150" cy="255" rx="46" ry="4.6" opacity=".7"/><ellipse cx="150" cy="263" rx="30" ry="3" opacity=".5"/></g>';
    s += '<g fill="none" opacity=".8">' + leaf(88, 262, -75, 26, 7) + leaf(212, 262, 75, 26, 7) + leaf(100, 270, -110, 20, 6) + leaf(200, 270, 110, 20, 6) + '</g>';
    return s;
  }
  function tree() {
    const r = L.rng(2718);
    let up = '', root = '', lv = '';
    function grow(x, y, ang, len, depth, dir, mode) {
      const x2 = x + Math.sin(ang) * len, y2 = y + dir * Math.cos(ang) * len;
      const mx = (x + x2) / 2 + (r() - 0.5) * len * 0.25, my = (y + y2) / 2;
      const seg = '<path stroke-width="' + f(0.45 + depth * 0.55) + '" d="M' + f(x) + ' ' + f(y) + 'Q' + f(mx) + ' ' + f(my) + ' ' + f(x2) + ' ' + f(y2) + '"/>';
      if (mode === 'up') up += seg; else root += seg;
      if (depth <= 0) { if (mode === 'up') lv += leaf(x2, y2, ang * 57.3 + (dir < 0 ? 0 : 180) + (r() - 0.5) * 60, 9 + r() * 5, 3.2); return; }
      const nb = depth > 2 ? 2 : (r() < 0.6 ? 3 : 2);
      for (let i = 0; i < nb; i++) {
        const spread = mode === 'up' ? 0.62 : 0.75, a2 = ang + (i - (nb - 1) / 2) * spread + (r() - 0.5) * 0.25;
        grow(x2, y2, a2, len * (mode === 'up' ? 0.74 : 0.72), depth - 1, dir, mode);
      }
    }
    grow(150, 210, 0, 40, 4, -1, 'up');
    grow(150, 226, 0, 36, 4, 1, 'root');
    let s = '<circle cx="150" cy="222" r="90" stroke-width=".7" fill="none" opacity=".6"/>' + dotsRing(150, 222, 96, 60, 0.8);
    s += '<g fill="none" stroke-linecap="round">' + up + root + '</g><g fill="none" opacity=".85">' + lv + '</g>';
    s += '<path d="M146 226L146 210M154 226L154 210" fill="none" stroke-width="1.4"/>';
    s += '<g fill="none"><path d="M62 218H238" stroke-width="1"/><path d="M80 223H220" opacity=".6"/>';
    for (let i = 0; i < 9; i++) s += '<path d="M' + (74 + i * 19) + ' 218l-4 5M' + (80 + i * 19) + ' 218l-4 5" opacity=".55"/>';
    s += '</g><g class="fl">' + [[110, 214], [190, 214], [150, 218]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.6"/>').join('') + '</g>';
    return s;
  }
  function sun() {
    const cx = 150, cy = 192;
    let s = '', long = '', short = '';
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.2832, c = Math.cos(a), sn = Math.sin(a), r0 = 50, r1 = 96, nx = -sn, ny = c;
      const p = (r, o) => f(cx + sn * r + nx * o) + ' ' + f(cy - c * r + ny * o);
      long += '<path d="M' + p(r0, 0) + 'C' + p(r0 + 14, 6) + ' ' + p(r0 + 28, -6) + ' ' + p(r0 + 40, 2) + 'S' + p(r1 - 6, -2) + ' ' + p(r1, 0) + '" />';
      const a2 = a + 6.2832 / 32, c2 = Math.cos(a2), s2 = Math.sin(a2);
      short += '<path d="M' + f(cx + s2 * 50) + ' ' + f(cy - c2 * 50) + 'L' + f(cx + s2 * 72) + ' ' + f(cy - c2 * 72) + '" />';
    }
    s += '<g fill="none">' + long + short + '</g>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="46" fill="none" stroke-width=".9"/><circle cx="' + cx + '" cy="' + cy + '" r="40" class="sunfill" stroke-width="1.2"/><circle cx="' + cx + '" cy="' + cy + '" r="30" fill="none" stroke-width=".7"/>';
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; s += leaf(cx + Math.sin(a) * 34, cy - Math.cos(a) * 34, a * 57.3, 8, 2.4).replace('<g ', '<g opacity=".8" '); }
    s += '<circle class="fl" cx="' + cx + '" cy="' + cy + '" r="5"/>' + dotsRing(cx, cy, 104, 64, 0.9);
    s += '<g fill="none"><path d="M70 282Q110 262 150 276T230 282" opacity=".7"/><path d="M84 292Q120 276 150 286T216 292" opacity=".5"/></g>';
    return s;
  }

  function cardSVG(d) {
    const living = d.id === 'living';
    const art = d.id === 'suwung' ? lotus() : d.id === 'terrain' ? tree() : sun();
    const defs = '<defs><radialGradient id="g_' + d.id + '" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="' + d.glow + '" stop-opacity="' + (living ? '.55' : '.28') + '"/><stop offset="1" stop-color="' + d.glow + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="s_' + d.id + '" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff2c4"/><stop offset=".6" stop-color="#e8b95a"/><stop offset="1" stop-color="#c58a2c"/></radialGradient></defs>';
    const vines = '<g fill="none" stroke-width=".9" opacity=".9">' + vine(33, 70, 300, 5, 1, 3) + vine(267, 70, 300, 5, -1, 8) + '</g>';
    const stars = '<g class="fl" opacity=".7">' + [[70, 80], [232, 66], [80, 120], [222, 110], [64, 200], [238, 196], [96, 62], [206, 78]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (living ? 0.9 : 1.1) + '"/>').join('') + '</g>';
    return '<svg class="art" viewBox="0 0 300 469" preserveAspectRatio="none" aria-hidden="true">' + defs +
      '<style>.art-' + d.id + ' *{vector-effect:non-scaling-stroke}</style>' +
      '<g class="art-' + d.id + '" stroke="' + d.stroke + '" stroke-width="1" stroke-linejoin="round" fill="none">' +
      '<rect x="50" y="42" width="200" height="262" rx="100" fill="none" stroke="none"/>' +
      '<path d="M50 304V142A100 100 0 0 1 250 142V304Z" fill="url(#g_' + d.id + ')" stroke="none"/>' +
      frame() + arch() + vines + stars + art + divider(322) + '</g></svg>';
  }
  function symbolSVG(id, size) {
    const d = DEF.find(x => x.id === id), a = id === 'suwung' ? lotus() : id === 'terrain' ? tree() : sun();
    return '<svg viewBox="40 80 220 230" width="' + size + '" height="' + size + '" aria-hidden="true"><g stroke="' + (id === 'living' ? '#8a5a1c' : '#e6cb7e') + '" stroke-width="2.2" fill="none">' + a + '</g></svg>';
  }

  /* ---------- manajer kartu ---------- */
  const C = L.cards = { els: [], mobile: false, ready: false };
  let host, stage;
  const st = DEF.map((d, i) => ({ hx: 0, hy: 0, tx: 0, ty: 0, lift: 0, hover: false, ph: i * 2.1 }));

  C.build = function (el, stg) {
    host = el; stage = stg;
    if (!document.getElementById('card-clip')) {
      const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<svg width="0" height="0"><defs><clipPath id="card-clip" clipPathUnits="objectBoundingBox"><path transform="scale(' + (1 / W0).toFixed(6) + ' ' + (1 / H0).toFixed(6) + ')" d="' + shapePath(0) + '"/></clipPath></defs></svg>';
      document.body.appendChild(d);
    }
    DEF.forEach((d, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'card'; b.dataset.bot = d.id; b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', 'Open ' + d.name + ' — ' + d.desc);
      b.innerHTML = '<div class="face">' + cardSVG(d) + '<div class="shine"></div><div class="txt"><div class="nm">' + d.name + '</div><div class="ds">' + d.desc + '</div></div></div>';
      const face = b.querySelector('.face');
      b.addEventListener('pointerenter', () => { st[i].hover = true; });
      b.addEventListener('pointerleave', () => { st[i].hover = false; st[i].tx = st[i].ty = 0; face.style.setProperty('--mx', '50%'); face.querySelector('.shine').style.setProperty('--mx', '50%'); });
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        st[i].tx = (nx - 0.5) * 2; st[i].ty = (ny - 0.5) * 2;
        const sh = face.querySelector('.shine'); sh.style.setProperty('--mx', (nx * 100).toFixed(0) + '%'); sh.style.setProperty('--my', (ny * 100).toFixed(0) + '%');
      });
      b.addEventListener('click', () => {
        const r = b.getBoundingClientRect();
        if (L.chat) L.chat.open(d.id, r.left + r.width / 2, r.top + r.height / 2);
      });
      host.appendChild(b); C.els.push(b);
    });
    C.ready = true;
  };

  C.layout = function (mobile, spacer) {
    C.mobile = mobile;
    if (!C.ready) return;
    const VH = window.innerHeight;
    if (mobile) {
      if (host.parentNode !== document.body) document.body.appendChild(host);
      host.style.cssText = 'position:absolute;left:0;right:0;top:' + (L.config.scroll.cards[0] * VH / 100) + 'px;z-index:20;display:flex;flex-direction:column;align-items:center;gap:26px;padding:0 0 12vh;pointer-events:none';
      C.els.forEach(c => { c.style.position = 'relative'; c.style.left = c.style.top = 'auto'; c.style.pointerEvents = 'auto'; });
      const top = L.config.scroll.cards[0] * VH / 100;
      spacer.style.height = Math.max(host.offsetHeight + top + VH * 0.12, (L.config.scroll.cards[1] + 100) * VH / 100 * 0.5) + 'px';
    } else {
      if (host.parentNode !== stage) stage.appendChild(host);
      host.style.cssText = 'position:absolute;inset:0';
      C.els.forEach(c => { c.style.position = 'absolute'; c.style.left = c.style.top = '0'; });
    }
  };

  const anchors = [{ x: 0, y: 0, vis: 0 }, { x: 0, y: 0, vis: 0 }, { x: 0, y: 0, vis: 0 }];
  C.anchors = () => anchors;

  /* Kemunculan kartu berjalan sendiri (waktu), bukan mengikuti scroll: begitu halaman "Three Domains"
     tercapai, kartu naik bergantian lalu memantul halus di ketinggian puncak (2/3 layar dari atas). */
  const INTRO = 3.4;
  C.t = 0;
  C.intro = function (tl, dt) {
    if (C.mobile) return;
    const want = tl.act >= 4;
    if (L.reduceMotion) C.t = want ? INTRO : 0; else C.t = Math.max(0, Math.min(INTRO, C.t + (want ? dt : -dt * 1.8)));
    const p = C.t / INTRO;
    tl.cards = p; tl.question *= 1 - sm(0, 0.1, p); tl.sphere = sm(0.04, 0.55, p); tl.title = sm(0.1, 0.45, p);
  };

  C.update = function (T, tl) {
    if (!C.ready) return;
    const W = window.innerWidth, H = window.innerHeight;
    const reduce = L.reduceMotion;
    C.els.forEach((el, i) => {
      const s = st[i], face = el.firstChild;
      s.hx += (s.tx - s.hx) * 0.12; s.hy += (s.ty - s.hy) * 0.12;
      s.lift += ((s.hover ? 1 : 0) - s.lift) * 0.12;
      const sway = reduce ? 0 : 1;
      const swx = Math.sin(T * 0.33 + s.ph) * 5 * sway, swy = Math.sin(T * 0.47 + s.ph * 1.3) * 7 * sway, rot = Math.sin(T * 0.29 + s.ph) * 0.012 * sway;
      face.style.transform = 'rotateY(' + (s.hx * 9).toFixed(2) + 'deg) rotateX(' + (-s.hy * 8).toFixed(2) + 'deg) translateZ(' + (s.lift * 18).toFixed(1) + 'px)';
      if (C.mobile) {
        const r = el.getBoundingClientRect();
        const e = sm(H * 1.02, H * 0.62, r.top);
        el.style.opacity = e.toFixed(3);
        el.style.transform = 'translate(' + swx.toFixed(1) + 'px,' + (swy + (1 - e) * 50 - s.lift * 10).toFixed(1) + 'px) rotate(' + rot.toFixed(4) + 'rad)';
        el.style.pointerEvents = e > 0.4 ? 'auto' : 'none';
        anchors[i].x = r.left + r.width / 2; anchors[i].y = Math.min(r.top, H * 1.4); anchors[i].vis = e;
        return;
      }
      const cw = el.offsetWidth, ch = cw / 0.64;
      const gap = Math.max(16, Math.min(44, W * 0.022));
      const cx = W / 2 + (i - 1) * (cw + gap);
      const off = [0.026, -0.016, 0.044][i] * H;
      const cy = H * 0.667 + off;
      const u = Math.max(0, Math.min(1, (C.t - 0.12 - i * 0.22) / 1.7));
      const e = Math.min(1, u * 4);
      const v = 1 - Math.exp(-4.5 * u) * Math.cos(8 * u);          // pegas teredam: naik, melewati puncak sedikit, lalu mengendap
      const y = cy + (1 - v) * H * 0.62 + swy * e - s.lift * 14;
      el.style.opacity = e.toFixed(3);
      el.style.transform = 'translate3d(' + (cx - cw / 2 + swx).toFixed(1) + 'px,' + (y - ch / 2).toFixed(1) + 'px,0) rotate(' + rot.toFixed(4) + 'rad)';
      el.style.pointerEvents = u > 0.6 ? 'auto' : 'none';
      anchors[i].x = cx + swx; anchors[i].y = y - ch / 2; anchors[i].vis = e;
    });
  };
  C.symbol = symbolSVG;
  C.def = DEF;
})();
