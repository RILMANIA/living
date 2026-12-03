/* Figur manusia dari partikel.
   Lapisan: 0 kulit (siluet ethereal) · 1 tulang · 2 paru + bronkus · 3 jantung · 4 otak · 5 organ lain · 6 pembuluh.
   Tiap partikel punya posisi TUJUAN (bentuk tubuh) dan posisi AWAL (debu bintang di medan kosmos).
   Shader menggerakkan: berkumpul -> terbentuk -> anatomi terungkap -> bernapas -> larut kembali. */
(function () {
  const L = window.LIVING, THREE = window.THREE;
  const SC = 2.0, CY = 0.89;                       // skala model (meter -> unit dunia) dan titik tengah vertikal
  const HEART = [0.028, 1.265, 0.035];
  L.HUMAN_CHEST = new THREE.Vector3(HEART[0] * SC, (HEART[1] - CY) * SC, HEART[2] * SC);

  function build(mobile) {
    const k = mobile ? 0.5 : 1, rnd = L.rng(20261031);
    const P = [], LAY = [], BR = [];
    const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const chestW = y => smooth(1.12, 1.28, y) * (1 - smooth(1.42, 1.52, y));
    function add(x, y, z, layer, br) { P.push(x * SC, (y - CY) * SC, z * SC); LAY.push(layer); BR.push(br == null ? chestW(y) : br); }
    const ip = (y, ys, vs) => { if (y <= ys[0]) return vs[0]; for (let i = 1; i < ys.length; i++) if (y <= ys[i]) { const t = (y - ys[i - 1]) / (ys[i] - ys[i - 1]); return vs[i - 1] + (vs[i] - vs[i - 1]) * t; } return vs[vs.length - 1]; };
    const unit = () => { let x, y, z, l; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; l = x * x + y * y + z * z; } while (l > 1 || l < 0.0001); l = Math.sqrt(l); return [x / l, y / l, z / l]; };

    /* kapsul meruncing: a,b = [x,y,z], ra,rb radius */
    function capsule(a, b, ra, rb, n, layer, inner) {
      const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...ax) || 1;
      const w = [ax[0] / len, ax[1] / len, ax[2] / len];
      let u = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
      const vl = Math.hypot(...v); v = v.map(c => c / vl);
      u = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
      for (let i = 0; i < n; i++) {
        const t = rnd(), th = rnd() * 6.2832, r = (ra + (rb - ra) * t) * (rnd() < (inner || 0.2) ? Math.sqrt(rnd()) : 1);
        const c = Math.cos(th) * r, s = Math.sin(th) * r;
        add(a[0] + ax[0] * t + u[0] * c + v[0] * s, a[1] + ax[1] * t + u[1] * c + v[1] * s, a[2] + ax[2] * t + u[2] * c + v[2] * s, layer, null);
      }
    }
    function ellipsoid(c, r, n, layer, inner, br) {
      for (let i = 0; i < n; i++) { const d = unit(), s = rnd() < (inner || 0.2) ? Math.cbrt(rnd()) : 1; add(c[0] + d[0] * r[0] * s, c[1] + d[1] * r[1] * s, c[2] + d[2] * r[2] * s, layer, br); }
    }
    function line(a, b, n, th, layer, br) {
      for (let i = 0; i < n; i++) { const t = rnd(), d = unit(), s = th * Math.cbrt(rnd()); add(a[0] + (b[0] - a[0]) * t + d[0] * s, a[1] + (b[1] - a[1]) * t + d[1] * s, a[2] + (b[2] - a[2]) * t + d[2] * s, layer, br); }
    }
    function poly(pts, n, th, layer, br) {
      const seg = []; let tot = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(l); tot += l; }
      for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i], Math.max(2, Math.round(n * seg[i - 1] / tot)), th, layer, br);
    }

    /* ---------- KULIT (siluet) ---------- */
    const nSkin = Math.round(11500 * k), part = f => Math.round(nSkin * f);
    // batang tubuh
    const TY = [0.90, 1.00, 1.12, 1.25, 1.36, 1.45, 1.50], TX = [0.165, 0.168, 0.140, 0.157, 0.180, 0.198, 0.130], TZ = [0.095, 0.105, 0.088, 0.100, 0.108, 0.085, 0.058];
    for (let i = 0, n = part(0.30); i < n; i++) {
      const y = 0.90 + rnd() * 0.60, th = rnd() * 6.2832, s = rnd() < 0.82 ? 1 : Math.sqrt(rnd());
      add(ip(y, TY, TX) * Math.cos(th) * s, y, ip(y, TY, TZ) * Math.sin(th) * s, 0);
    }
    ellipsoid([0, 1.675, 0.008], [0.078, 0.104, 0.09], part(0.075), 0, 0.2, 0);          // kepala
    capsule([0, 1.49, 0], [0, 1.60, 0.005], 0.046, 0.042, part(0.02), 0);                 // leher
    for (const sd of [-1, 1]) {
      capsule([sd * 0.205, 1.45, 0], [sd * 0.31, 1.17, 0.005], 0.042, 0.034, part(0.045), 0);   // lengan atas
      capsule([sd * 0.31, 1.17, 0.005], [sd * 0.395, 0.925, 0.025], 0.034, 0.024, part(0.04), 0); // lengan bawah
      ellipsoid([sd * 0.41, 0.865, 0.03], [0.022, 0.052, 0.014], part(0.012), 0, 0.3, 0);        // telapak
      for (let f = 0; f < 4; f++) capsule([sd * (0.402 + f * 0.007), 0.83, 0.03], [sd * (0.418 + f * 0.012), 0.775 - (f === 1 || f === 2 ? 0.012 : 0), 0.03], 0.006, 0.004, part(0.0022), 0);
      capsule([sd * 0.092, 0.93, 0], [sd * 0.098, 0.50, 0.01], 0.078, 0.052, part(0.085), 0);  // paha
      capsule([sd * 0.098, 0.50, 0.01], [sd * 0.09, 0.085, 0.0], 0.052, 0.03, part(0.065), 0); // betis
      capsule([sd * 0.09, 0.07, -0.012], [sd * 0.095, 0.03, 0.12], 0.03, 0.02, part(0.014), 0); // kaki
    }
    // dada/bahu sedikit lebih rapat agar siluet jelas
    for (let i = 0, n = part(0.04); i < n; i++) { const th = rnd() * 6.2832, y = 1.38 + rnd() * 0.1; add(0.2 * Math.cos(th) * (0.7 + rnd() * 0.3), y, 0.075 * Math.sin(th), 0); }

    /* ---------- TULANG ---------- */
    const kb = x => Math.max(2, Math.round(x * k));
    // tengkorak
    for (let i = 0; i < kb(480); i++) {
      const d = unit(); const x = d[0] * 0.068, y = 1.685 + d[1] * 0.088 * (d[1] < -0.2 ? 0.78 : 1), z = 0.004 + d[2] * 0.08;
      if (d[2] > 0.5 && Math.abs(Math.abs(d[0]) * 0.068 - 0.03) < 0.015 && Math.abs(y - 1.69) < 0.016) continue;   // rongga mata
      add(x, y, z, 1, 0);
    }
    poly([[-0.052, 1.64, 0.02], [-0.045, 1.60, 0.055], [0, 1.585, 0.075], [0.045, 1.60, 0.055], [0.052, 1.64, 0.02]], kb(90), 0.003, 1, 0);   // rahang
    // tulang belakang: 24 ruas + prosesus
    for (let i = 0; i < 24; i++) {
      const t = i / 23, y = 1.52 - t * 0.57, z = -0.045 - 0.018 * Math.sin(t * Math.PI * 1.7 + 0.3) * 1.0 - (t > 0.45 && t < 0.8 ? 0.012 : 0);
      const r = 0.012 + 0.012 * t;
      for (let j = 0; j < kb(16); j++) { const th = rnd() * 6.2832; add(Math.cos(th) * r, y + (rnd() - 0.5) * 0.012, z + Math.sin(th) * r * 0.8, 1, chestW(y)); }
      add(0, y, z - 0.026, 1, chestW(y)); add(0, y - 0.004, z - 0.034, 1, chestW(y));
    }
    // tulang rusuk: 12 pasang
    for (let i = 0; i < 12; i++) {
      const y0 = 1.425 - i * 0.031, rx = 0.15 + 0.05 * Math.sin(Math.PI * (i + 1) / 13.5), pmax = i < 7 ? 0.97 : i < 10 ? 0.78 : 0.5;
      for (const sd of [-1, 1]) {
        const n = kb(30);
        for (let j = 0; j < n; j++) {
          const ph = (j / (n - 1)) * Math.PI * pmax;
          add(sd * rx * Math.sin(ph) + (rnd() - 0.5) * 0.004, y0 - 0.048 * ph / Math.PI + (rnd() - 0.5) * 0.004, -0.058 + 0.148 * (1 - Math.cos(ph)) / 2 + (rnd() - 0.5) * 0.004, 1, chestW(y0));
        }
      }
    }
    poly([[0, 1.45, 0.092], [0, 1.37, 0.098], [0, 1.28, 0.094]], kb(70), 0.006, 1, 1);        // tulang dada
    for (const sd of [-1, 1]) {
      poly([[sd * 0.012, 1.46, 0.07], [sd * 0.08, 1.472, 0.062], [sd * 0.15, 1.468, 0.03], [sd * 0.205, 1.462, -0.01]], kb(70), 0.004, 1, 0.3);   // klavikula
      poly([[sd * 0.19, 1.455, -0.035], [sd * 0.12, 1.40, -0.075], [sd * 0.12, 1.30, -0.08], [sd * 0.17, 1.40, -0.05]], kb(80), 0.004, 1, 0.5);       // skapula
      poly([[sd * 0.205, 1.45, 0], [sd * 0.31, 1.17, 0.005]], kb(90), 0.007, 1, 0);                                                                      // humerus
      poly([[sd * 0.31, 1.17, 0.005], [sd * 0.395, 0.925, 0.025]], kb(60), 0.005, 1, 0);
      poly([[sd * 0.318, 1.17, 0.012], [sd * 0.40, 0.93, 0.03]], kb(50), 0.004, 1, 0);
      for (let f = 0; f < 5; f++) poly([[sd * 0.40, 0.925, 0.028], [sd * (0.402 + f * 0.0105), 0.83, 0.03], [sd * (0.42 + f * 0.01), 0.785 - (f === 0 ? 0.02 : 0), 0.03]], kb(16), 0.0025, 1, 0);
      // panggul
      poly([[sd * 0.01, 1.00, -0.075], [sd * 0.10, 1.04, -0.065], [sd * 0.17, 1.02, -0.01], [sd * 0.15, 0.97, 0.05], [sd * 0.06, 0.915, 0.085]], kb(120), 0.005, 1, 0);
      poly([[sd * 0.05, 0.915, 0.085], [sd * 0.092, 0.92, 0.02]], kb(40), 0.005, 1, 0);
      // kaki
      ellipsoid([sd * 0.092, 0.925, 0], [0.018, 0.018, 0.018], kb(30), 1, 0.2, 0);
      poly([[sd * 0.092, 0.925, 0], [sd * 0.11, 0.9, 0], [sd * 0.098, 0.51, 0.01]], kb(190), 0.008, 1, 0);                              // femur
      ellipsoid([sd * 0.098, 0.5, 0.025], [0.017, 0.02, 0.01], kb(28), 1, 0.3, 0);                                                          // patela
      poly([[sd * 0.1, 0.49, 0.008], [sd * 0.09, 0.09, 0]], kb(170), 0.0065, 1, 0);                                                         // tibia
      poly([[sd * 0.115, 0.48, 0], [sd * 0.108, 0.1, -0.008]], kb(110), 0.004, 1, 0);                                                      // fibula
      for (let f = 0; f < 5; f++) poly([[sd * 0.09, 0.07, -0.01], [sd * (0.084 + f * 0.0075), 0.035, 0.07], [sd * (0.086 + f * 0.0085), 0.025, 0.12 - (f === 0 ? 0 : f * 0.004)]], kb(14), 0.003, 1, 0);
    }

    /* ---------- ORGAN ---------- */
    // paru-paru + bronkus
    poly([[0, 1.585, 0.004], [0, 1.50, -0.01], [0, 1.43, -0.01]], kb(120), 0.008, 2, 1);
    for (const sd of [-1, 1]) {
      const c = [sd * 0.088, 1.31, -0.008], rad = [0.066, 0.116, 0.07];
      for (let i = 0; i < kb(560); i++) { const d = unit(), s = rnd() < 0.55 ? 1 : Math.cbrt(rnd()); if (d[0] * sd < -0.45 && d[1] > -0.1) continue; add(c[0] + d[0] * rad[0] * s, c[1] + d[1] * rad[1] * s * (d[1] < 0 ? 0.92 : 1), c[2] + d[2] * rad[2] * s, 2, 1); }
      let stack = [{ a: [0, 1.43, -0.01], dir: [sd * 0.5, -0.8, 0.02], len: 0.07, lvl: 0 }];
      while (stack.length) {
        const s = stack.pop(), b = [s.a[0] + s.dir[0] * s.len, s.a[1] + s.dir[1] * s.len, s.a[2] + s.dir[2] * s.len];
        line(s.a, b, kb(30 - s.lvl * 4), 0.003, 2, 1);
        if (s.lvl < 4) for (let q = -1; q <= 1; q += 2) { const nd = [s.dir[0] + q * 0.6 * (0.6 + rnd() * 0.6), s.dir[1] + (rnd() - 0.5) * 0.5 - 0.1, s.dir[2] + (rnd() - 0.5) * 0.5]; const l = Math.hypot(...nd); stack.push({ a: b, dir: nd.map(x => x / l), len: s.len * 0.74, lvl: s.lvl + 1 }); }
      }
    }
    // jantung (miring, apeks ke kiri-bawah)
    for (let i = 0; i < kb(640); i++) {
      const d = unit(), s = rnd() < 0.7 ? 1 : Math.cbrt(rnd());
      let x = d[0] * 0.043 * s, y = d[1] * 0.058 * s, z = d[2] * 0.04 * s;
      const c = Math.cos(-0.5), sn = Math.sin(-0.5), xr = x * c - y * sn, yr = x * sn + y * c;
      add(HEART[0] + xr, HEART[1] + yr, HEART[2] + z, 3, 0);
    }
    // otak (dua belahan + lipatan)
    for (let i = 0; i < kb(950); i++) {
      const d = unit(); let r = 1 + 0.1 * Math.sin(d[0] * 55) * Math.sin(d[1] * 48 + 1) * Math.sin(d[2] * 52);
      if (Math.abs(d[0]) < 0.06 && d[1] > 0) continue;
      const s = rnd() < 0.8 ? 1 : Math.cbrt(rnd());
      add(d[0] * 0.062 * r * s, 1.702 + d[1] * 0.05 * r * s * (d[1] < -0.3 ? 0.7 : 1), -0.004 + d[2] * 0.078 * r * s, 4, 0);
    }
    poly([[0, 1.655, -0.03], [0, 1.60, -0.025]], kb(30), 0.007, 4, 0);       // batang otak
    // hati, lambung, usus, ginjal
    ellipsoid([-0.065, 1.14, 0.035], [0.088, 0.044, 0.056], kb(300), 5, 0.35, 0.3);
    ellipsoid([0.062, 1.14, 0.04], [0.048, 0.05, 0.04], kb(190), 5, 0.35, 0.3);
    for (const sd of [-1, 1]) ellipsoid([sd * 0.062, 1.10, -0.055], [0.02, 0.034, 0.016], kb(60), 5, 0.4, 0);
    const gut = []; for (let row = 0; row < 5; row++) { const y = 0.955 + row * 0.027, dir = row % 2 ? -1 : 1; gut.push([-0.09 * dir, y, 0.045], [0.09 * dir, y, 0.045 + 0.012 * Math.sin(row)]); }
    poly(gut, kb(560), 0.013, 5, 0.1);
    // pembuluh utama
    poly([[HEART[0] - 0.01, 1.31, 0.02], [0.0, 1.46, 0.0], [-0.025, 1.46, -0.03], [-0.03, 1.40, -0.05], [-0.03, 1.20, -0.052], [-0.03, 1.0, -0.05], [-0.07, 0.93, -0.02], [-0.09, 0.78, 0.0]], kb(300), 0.005, 6, 0.4);
    poly([[0.0, 1.46, 0.0], [0.0, 1.58, 0.02], [0, 1.64, 0.03]], kb(60), 0.004, 6, 0);

    const N = LAY.length;
    const target = new Float32Array(P), start = new Float32Array(N * 3), seed = new Float32Array(N * 4), meta = new Float32Array(N * 2);
    const r2 = L.rng(99);
    for (let i = 0; i < N; i++) {
      start[i * 3] = (r2() - 0.5) * 20; start[i * 3 + 1] = (r2() - 0.5) * 12; start[i * 3 + 2] = -9 + r2() * 12;
      seed[i * 4] = r2(); seed[i * 4 + 1] = r2(); seed[i * 4 + 2] = r2(); seed[i * 4 + 3] = r2();
      meta[i * 2] = LAY[i]; meta[i * 2 + 1] = BR[i];
    }
    return { N, target, start, seed, meta };
  }

  const VERT = `
    attribute vec3 aStart; attribute vec4 aSeed; attribute vec2 aMeta;
    uniform float uTime,uForm,uReveal,uDissolve,uGather,uBreath,uBeat,uPx,uOpacity;
    uniform vec3 uHeart;
    varying vec3 vCol; varying float vA;
    void main(){
      float layer=aMeta.x, bw=aMeta.y;
      float f=clamp((uForm-aSeed.x*0.55)/0.45,0.,1.); f=f*f*(3.-2.*f);
      vec3 st=aStart*(1.-uGather*0.5);
      vec3 pos=mix(st,position,f);
      float ang=(1.-f)*f*4.*(0.6+aSeed.z)*1.1;
      pos.xz=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*pos.xz;
      pos+=vec3(sin(uTime*0.31+aSeed.z*40.),cos(uTime*0.27+aSeed.y*40.),sin(uTime*0.23+aSeed.w*40.))*(0.10*(1.-f)+0.0035*f);
      if(layer>2.5&&layer<3.5) pos=uHeart+(pos-uHeart)*(1.+0.07*uBeat);
      pos.xz*=1.+bw*uBreath*0.02*f; pos.y+=bw*uBreath*0.013*f;
      float d=clamp((uDissolve-aSeed.w*0.55)/0.45,0.,1.); d=d*d*(3.-2.*d);
      vec3 away=normalize(vec3(aSeed.z-.5,aSeed.y-.35,aSeed.x-.5)+pos*0.12)*(1.8*sin(d*3.14159));
      pos=mix(pos,st,d)+away;
      vec4 mv=modelViewMatrix*vec4(pos,1.);
      gl_Position=projectionMatrix*mv;
      float dist=-mv.z;
      float revB=smoothstep(0.,0.6,uReveal), revO=smoothstep(0.35,1.,uReveal);
      float la = layer<0.5 ? 0.62*(1.-0.4*uReveal) : layer<1.5 ? 0.95*revB : layer<2.5 ? 0.85*revO : layer<3.5 ? 1.0*revO : layer<4.5 ? 0.9*revO : layer<5.5 ? 0.8*revO : 0.85*revO;
      float tw=0.5+0.5*sin(uTime*(0.5+aSeed.x)+aSeed.y*50.);
      float dust=0.22+0.38*tw;
      float a=mix(dust,la,f); a=mix(a,dust,d);
      vec3 cd=vec3(.78,.84,1.), cl;
      if(layer<0.5) cl=vec3(.62,.74,1.); else if(layer<1.5) cl=vec3(1.,.93,.78); else if(layer<2.5) cl=vec3(.6,.74,1.);
      else if(layer<3.5) cl=vec3(1.,.55,.5); else if(layer<4.5) cl=vec3(1.,.88,.6); else if(layer<5.5) cl=vec3(1.,.7,.56); else cl=vec3(.95,.42,.48);
      vCol=mix(cd,cl,f*(1.-d));
      float sz=(0.011+aSeed.y*0.013)*(layer<0.5?0.95:1.4)*(1.+0.3*uBeat*step(2.5,layer)*step(layer,3.5));
      gl_PointSize=clamp(sz*uPx/dist,1.,16.);
      vA=a*uOpacity*smoothstep(0.35,2.2,dist);
    }`;
  const FRAG = `
    precision highp float; varying vec3 vCol; varying float vA;
    void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); a*=a; gl_FragColor=vec4(vCol,a*vA); }`;

  const GLOW_FRAG = `
    precision highp float; varying vec2 vUv; uniform vec3 uColor; uniform float uA;
    void main(){ vec2 p=vUv*2.-1.; float d=dot(p,p); float a=exp(-d*3.2)*(1.-smoothstep(.7,1.,d)); gl_FragColor=vec4(uColor,a*uA); }`;
  function glow(color, size) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(color) }, uA: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: GLOW_FRAG
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); mesh.renderOrder = 4; mesh.frustumCulled = false; return mesh;
  }

  L.makeHuman = function (mobile) {
    const d = build(mobile);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(d.target, 3));
    g.setAttribute('aStart', new THREE.BufferAttribute(d.start, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(d.seed, 4));
    g.setAttribute('aMeta', new THREE.BufferAttribute(d.meta, 2));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uForm: { value: 0 }, uReveal: { value: 0 }, uDissolve: { value: 0 }, uGather: { value: 0 },
        uBreath: { value: 0 }, uBeat: { value: 0 }, uPx: { value: 1000 }, uOpacity: { value: 1 }, uHeart: { value: L.HUMAN_CHEST.clone() }
      }
    });
    const points = new THREE.Points(g, mat); points.frustumCulled = false; points.renderOrder = 3;
    const group = new THREE.Group(); group.add(points);
    const chest = glow('#ffd9a0', 1.7), head = glow('#e6f0ff', 1.25), aura = glow('#6f7dff', 7.5);
    chest.position.copy(L.HUMAN_CHEST).add(new THREE.Vector3(0, 0, 0.12));
    head.position.set(0, (1.69 - CY) * SC, 0.2);
    aura.position.set(0, 0, -0.6); aura.renderOrder = 2;
    group.add(aura, chest, head);
    return {
      group, mat, count: d.N,
      update(t, s) {
        const u = mat.uniforms;
        u.uTime.value = t; u.uForm.value = s.form; u.uReveal.value = s.reveal; u.uDissolve.value = s.dissolve; u.uGather.value = s.gather;
        const br = Math.sin(t * 0.85 - 1.2) * 0.5 + 0.5 + 0 * 1; u.uBreath.value = br * L.smooth(0.2, 1, s.form) * (1 - s.dissolve);
        const p = (t * 1.05) % 1; u.uBeat.value = (Math.exp(-Math.pow((p - 0.1) * 13, 2)) * 0.9 + Math.exp(-Math.pow((p - 0.3) * 15, 2)) * 0.5) * L.smooth(0.3, 1, s.reveal);
        u.uOpacity.value = s.opacity; u.uPx.value = s.px;
        const live = (1 - s.dissolve) * s.opacity;
        chest.material.uniforms.uA.value = 0.55 * s.reveal * live * (0.75 + 0.25 * u.uBeat.value + 0.25 * br);
        head.material.uniforms.uA.value = 0.4 * s.reveal * live;
        aura.material.uniforms.uA.value = 0.11 * s.form * live * (0.8 + 0.2 * br);
      }
    };
  };
})();
