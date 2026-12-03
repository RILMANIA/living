/* LIVING — penghubung utama: kanvas, scroll, loop render, navigasi */
(function () {
  const L = window.LIVING, C = L.config.scroll;
  const $ = s => document.querySelector(s);
  const body = document.body;

  const hasGL = L.webgl();
  if (!hasGL) body.classList.add('no-webgl');

  /* --- tanggal dinamis (Gregorian + Saka) --- */
  const dt = L.Calendar.format(new Date());
  $('#d-greg').textContent = dt.gregorian; $('#d-saka').textContent = dt.saka;
  $('#mandala').innerHTML = L.mandalaSVG('mh');

  /* --- audio --- */
  L.Audio.init($('#sound'));

  /* --- scroll: tinggi dokumen + posisi (vh) yang dihaluskan --- */
  const spacer = $('#spacer');
  const S = { target: 0, cur: 0 };
  let VH = window.innerHeight, mobileLayout = false;
  function totalVh() { return C.cards[1] + C.tail + 100; }
  function layoutDoc() {
    VH = window.innerHeight;
    mobileLayout = window.innerWidth < 760;
    document.documentElement.style.setProperty('--vh', (VH / 100) + 'px');
    spacer.style.height = (totalVh() * VH / 100) + 'px';
    if (L.cards) L.cards.layout(mobileLayout, spacer);
  }
  function readScroll() { S.target = window.scrollY / VH * 100; }
  window.addEventListener('scroll', readScroll, { passive: true });

  /* --- scene --- */
  let home = null, cosmos = null;
  const homeCanvas = $('#home-canvas'), cosmosCanvas = $('#cosmos-canvas');
  function sizeAll() {
    const w = window.innerWidth, h = window.innerHeight;
    layoutDoc();
    if (home) home.resize(w, h);
    if (cosmos) cosmos.resize(w, h);
    placeHero(w, h);
  }

  function placeHero(w, h) {
    const blk = $('#hero-block');
    let s, x, y;
    if (home && !home.layout.portrait) {
      s = home.layout.s;
      x = home.layout.sx(880) - 350 * s; y = home.layout.sy(45);
    } else {
      s = Math.min(w / 640, h / 900); x = (w - 700 * s) / 2; y = Math.max(h * 0.085, 40);
    }
    blk.style.setProperty('--s', s.toFixed(4));
    blk.style.setProperty('--hx', x.toFixed(1) + 'px'); blk.style.setProperty('--hy', y.toFixed(1) + 'px');
  }

  function start() {
    body.classList.remove('is-loading');
    if (home) home.visible = true;
  }

  if (hasGL) {
    try {
      home = L.createHome(homeCanvas, start);
      if (L.createCosmos) cosmos = L.createCosmos(cosmosCanvas);
    } catch (err) {
      console.error('WebGL gagal diinisialisasi:', err);
      body.classList.add('no-webgl'); home = null; cosmos = null;
      homeCanvas.style.display = 'none'; cosmosCanvas.style.display = 'none';
    }
  }
  if (hasGL && cosmos && L.video) L.video.init(document.getElementById('human-video'));
  if (!hasGL || !home) setTimeout(start, 50);
  if (L.cards) L.cards.build($('#cards'), $('#stage'));
  if (L.chat) L.chat.init(L.cards);
  sizeAll();
  window.addEventListener('resize', () => { clearTimeout(sizeAll._t); sizeAll._t = setTimeout(sizeAll, 120); });

  /* --- pointer (parallax) --- */
  const coarse = window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
  if (home) {
    home.autoDrift = coarse;
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      home.tx = (e.clientX / window.innerWidth - 0.5) * 2; home.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
      if (cosmos) cosmos.pointer(home.tx, home.ty);
    }, { passive: true });
  }

  /* --- navigasi titik --- */
  const stops = [
    ['HOME SWEET HOME', 0], ['BEFORE EXISTENCE', C.actI[0] + 10], ['BECOMING', C.actII[0] + 10],
    ['RETURNING', C.actIII[0] + 10], ['THREE DOMAINS', C.cards[1]]
  ];
  const dots = $('#dots');
  stops.forEach((st, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', st[0]);
    b.innerHTML = '<span>' + st[0] + '</span>';
    b.addEventListener('click', () => window.scrollTo({ top: st[1] * VH / 100, behavior: L.reduceMotion ? 'auto' : 'smooth' }));
    dots.appendChild(b);
  });
  $('#scroll-hint').addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: (C.actI[0] + 10) * VH / 100, behavior: L.reduceMotion ? 'auto' : 'smooth' }); });
  const dotEls = dots.querySelectorAll('button');

  /* --- elemen UI yang digerakkan scroll --- */
  const el = {
    hero: $('#hero-ui'), caps: [...document.querySelectorAll('.cap')], scale: $('#scale-readout'),
    sName: $('#scale-name'), sSize: $('#scale-size'), q: $('#question'), title: $('#domains-title'),
    homeC: homeCanvas, cosC: cosmosCanvas
  };
  const SCALES = [
    ['THE BODY', '≈ 1 m'], ['CELLS', '≈ 10 µm'], ['MOLECULES · DNA', '≈ 2 nm'], ['THE ATOM', '≈ 0.1 nm'], ['NUCLEON · QUARKS', '≈ 1 fm'], ['QUANTUM FIELD', 'conceptual']
  ];
  let lastScale = -1, lastAct = -1;

  /* --- loop --- */
  let last = performance.now(), T = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dtm = Math.min(0.05, (now - last) / 1000); last = now; T += dtm;
    readScroll();
    S.cur += (S.target - S.cur) * (L.reduceMotion ? 1 : 1 - Math.pow(0.0006, dtm));
    if (Math.abs(S.target - S.cur) < 0.01) S.cur = S.target;
    const tl = L.timeline(S.cur);
    if (L.cards && L.cards.intro) L.cards.intro(tl, dtm);
    L.state = tl;

    /* UI */
    el.hero.style.opacity = tl.heroText.toFixed(3);
    el.hero.style.transform = 'translateY(' + (-tl.dolly * 5).toFixed(2) + 'vh)';
    el.hero.style.visibility = tl.heroText <= 0.001 ? 'hidden' : 'visible';
    el.caps.forEach((c, i) => {
      const v = tl['cap' + (i + 1)]; c.style.opacity = v.toFixed(3);
      c.style.transform = (window.innerWidth < 760 ? '' : 'translateY(-50%) ') + 'translateY(' + ((1 - v) * 14).toFixed(1) + 'px)';
    });
    el.scale.style.opacity = tl.scale.toFixed(3);
    const si = Math.round(tl.dive);
    if (si !== lastScale) { lastScale = si; el.sName.textContent = SCALES[si][0]; el.sSize.textContent = SCALES[si][1]; }
    el.q.style.opacity = tl.question.toFixed(3);
    el.title.style.opacity = tl.title.toFixed(3);
    const dn = tl.act === 4 ? 4 : Math.max(0, tl.act === 0 ? 0 : tl.act);
    if (dn !== lastAct) { lastAct = dn; dotEls.forEach((d, i) => d.classList.toggle('on', i === dn)); }

    /* Audio mengikuti scene */
    L.Audio.setMix(tl.cosmosIn);

    /* beranda */
    const showHome = tl.homeFade < 0.999;
    if (home) {
      home.visible = showHome;
      if (showHome) {
        home.dolly = tl.dolly; home.grade = tl.homeFade * 0.8;
        home.update(T, dtm); home.render();
      }
      const o = 1 - L.smooth(0.15, 1, tl.homeFade);
      el.homeC.style.opacity = o.toFixed(3);
      el.homeC.style.filter = tl.homeFade > 0.01 ? 'blur(' + (tl.homeFade * 7).toFixed(1) + 'px)' : 'none';
      el.homeC.style.transform = 'scale(' + (1 + tl.homeFade * 0.06).toFixed(4) + ')';
      el.homeC.style.visibility = showHome ? 'visible' : 'hidden';
    }
    /* kosmos */
    if (cosmos) {
      const showCos = tl.cosmosIn > 0.001;
      el.cosC.style.visibility = showCos ? 'visible' : 'hidden';
      if (showCos) { cosmos.update(T, dtm, tl); cosmos.render(); }
      if (L.video) L.video.update(tl, dtm);
    }
    if (L.cards) L.cards.update(T, tl, cosmos);
  }
  requestAnimationFrame(frame);
  L.app = { home: () => home, cosmos: () => cosmos, scrollVh: () => S.cur };
  /* untuk uji manual: LIVING.jump(vh) */
  L.jump = function (vh) { window.scrollTo(0, vh * VH / 100); S.cur = S.target = vh; };
})();
