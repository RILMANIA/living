/* Perjalanan ke dalam materi: tubuh -> sel -> DNA -> atom -> nukleon/kuark -> medan.
   Kamera tidak benar-benar masuk; tiap skala diperbesar dari kecil ke ukuran "alami"-nya
   lalu melewati kamera, sehingga terasa seperti menyelam. Ini visualisasi KONSEPTUAL:
   - sel: ilustrasi membran + inti          - DNA: heliks ganda (konsep, bukan model atom)
   - atom: awan probabilitas orbital (1s, 2p), bukan orbit planet
   - nukleon: bola energi berputar pada poros miring + tiga node kuark (bola energi R-G-B, tanpa garis/listrik)   - medan: eksitasi pada kisi medan  */
(function () {
  const L = window.LIVING, THREE = window.THREE;
  const K = 3.0, BASE = [0, 0.55, 1, 0.7, 1.1, 1];                                    // laju pembesaran per skala (e^K)
  const rnd = L.rng(8128);
  const sumExp = (n, s) => { let r = 0; for (let i = 0; i < n; i++) r -= Math.log(1 - rnd() * 0.999999) * s; return r; };

  const PT_V = `
    attribute vec3 aCol; attribute float aSz; attribute float aPh;
    uniform float uTime,uPx,uOpacity,uGS; varying vec3 vCol; varying float vA;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float dist=-mv.z;
      gl_PointSize=clamp(aSz*uGS*uPx/dist,1.,44.);
      vCol=aCol; vA=uOpacity*(0.78+0.22*sin(uTime*1.3+aPh*40.))*smoothstep(0.25,1.4,dist);
    }`;
  const PT_F = 'precision highp float; varying vec3 vCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); a*=a; gl_FragColor=vec4(vCol,a*vA); }';
  function points(pos, col, sz, ph) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({ vertexShader: PT_V, fragmentShader: PT_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1000 }, uOpacity: { value: 1 }, uGS: { value: 1 } } });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }
  function lines(pos, col, op) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: op, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    m._base = op; const l = new THREE.LineSegments(g, m); l.frustumCulled = false; return l;
  }
  const BB_V = `
    attribute vec2 aCorner; attribute float aSize; attribute vec4 aSeed; attribute vec3 aCol;
    uniform float uGS; varying vec2 vC; varying vec4 vS; varying vec3 vCol; varying float vD;
    void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); mv.xy+=aCorner*aSize*uGS; gl_Position=projectionMatrix*mv; vC=aCorner; vS=aSeed; vCol=aCol; vD=-mv.z; }`;
  function billboards(centers, sizes, cols, frag, extraUniforms) {
    const n = centers.length / 3, pos = new Float32Array(n * 12), cor = new Float32Array(n * 8), sz = new Float32Array(n * 4), sd = new Float32Array(n * 16), cl = new Float32Array(n * 12), idx = new Uint16Array(n * 6);
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < n; i++) {
      const s = [rnd(), rnd(), rnd(), rnd()];
      for (let k = 0; k < 4; k++) {
        pos.set([centers[i * 3], centers[i * 3 + 1], centers[i * 3 + 2]], i * 12 + k * 3);
        cor.set(cs[k], i * 8 + k * 2); sz[i * 4 + k] = sizes[i]; sd.set(s, i * 16 + k * 4); cl.set([cols[i * 3], cols[i * 3 + 1], cols[i * 3 + 2]], i * 12 + k * 3);
      }
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(cor, 2));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4)); g.setAttribute('aCol', new THREE.BufferAttribute(cl, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.ShaderMaterial({ vertexShader: BB_V, fragmentShader: frag, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: Object.assign({ uTime: { value: 0 }, uOpacity: { value: 1 }, uGS: { value: 1 } }, extraUniforms || {}) });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
  }

  /* ---------- 1. SEL ---------- */
  function makeCells(mobile) {
    const g = new THREE.Group(), C = [], S = [], Col = [], want = mobile ? 70 : 120;
    let tries = 0;
    while (C.length / 3 < want && tries++ < 4000) {
      const r = 2.5 * Math.cbrt(rnd()), th = rnd() * 6.283, ph = Math.acos(rnd() * 2 - 1);
      const p = [r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.9, r * Math.cos(ph) * 0.9], s = 0.34 + rnd() * 0.3;
      let ok = true; for (let i = 0; i < C.length; i += 3) if (Math.hypot(C[i] - p[0], C[i + 1] - p[1], C[i + 2] - p[2]) < (S[i / 3] + s) * 0.62) { ok = false; break; }
      if (!ok) continue; C.push(...p); S.push(s);
      const v = rnd(); Col.push(...(v < 0.5 ? [0.36, 0.82, 0.86] : v < 0.8 ? [0.95, 0.58, 0.68] : [0.96, 0.82, 0.5]));
    }
    const frag = `precision highp float; varying vec2 vC; varying vec4 vS; varying vec3 vCol; varying float vD; uniform float uTime, uOpacity;
      void main(){
        vec2 p=vC; float r=length(p); if(r>1.) discard;
        float rim=smoothstep(.70,.93,r)*(1.-smoothstep(.93,1.,r));
        float body=(1.-r)*0.30;
        vec2 no=(vec2(vS.x-.5,vS.y-.5)*.6); vec2 np=(p-no)/0.36; float nuc=exp(-dot(np,np)*2.0);
        float gr=step(.86,fract(sin(dot(floor((p+vS.zw)*7.),vec2(12.9898,78.233)))*43758.5453))*0.22*body;
        float a=(rim*0.95+body+nuc*0.85+gr)*(0.85+0.15*sin(uTime*0.9+vS.z*30.));
        gl_FragColor=vec4(vCol*(0.7+nuc*0.4),a*uOpacity*0.22*smoothstep(.3,1.6,vD));
      }`;
    const mesh = billboards(C, S, Col, frag);
    g.add(mesh);
    return { group: g, mats: [mesh.material], spin: 0.04, update(t) { g.rotation.y = t * 0.045; g.rotation.x = Math.sin(t * 0.07) * 0.12; } };
  }

  /* ---------- 2. DNA ---------- */
  function makeDNA() {
    const g = new THREE.Group(), helix = new THREE.Group(); g.add(helix);
    const N = 120, turns = 6.2, len = 8.2, R = 0.66;
    const pos = [], col = [], sz = [], ph = [], lp = [], lc = [];
    const pairs = [[[1, .78, .4], [.4, .85, 1]], [[1, .55, .65], [.6, 1, .75]]];
    const A = [], B = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), y = (t - 0.5) * len, a = t * turns * 6.2832;
      A.push([R * Math.cos(a), y, R * Math.sin(a)]); B.push([R * Math.cos(a + 2.45), y, R * Math.sin(a + 2.45)]);
      pos.push(...A[i], ...B[i]); col.push(1, .86, .55, .55, .62, 1); sz.push(0.17, 0.17); ph.push(rnd(), rnd());
      if (i) { lp.push(...A[i - 1], ...A[i], ...B[i - 1], ...B[i]); lc.push(.85, .7, .4, .85, .7, .4, .4, .5, .9, .4, .5, .9); }
      if (i % 2 === 0) {
        const pr = pairs[rnd() < 0.5 ? 0 : 1], sw = rnd() < 0.5, c1 = sw ? pr[1] : pr[0], c2 = sw ? pr[0] : pr[1];
        const mid = [(A[i][0] + B[i][0]) / 2, y, (A[i][2] + B[i][2]) / 2];
        lp.push(...A[i], ...mid, ...mid, ...B[i]); lc.push(...c1, ...c1, ...c2, ...c2);
        pos.push(...mid); col.push(1, 1, 1); sz.push(0.07); ph.push(rnd());
        const q = 0.5; pos.push(A[i][0] * (1 - q) + mid[0] * q, y, A[i][2] * (1 - q) + mid[2] * q, B[i][0] * (1 - q) + mid[0] * q, y, B[i][2] * (1 - q) + mid[2] * q);
        col.push(...c1, ...c2); sz.push(0.11, 0.11); ph.push(rnd(), rnd());
      }
    }
    const p = points(new Float32Array(pos), new Float32Array(col), new Float32Array(sz), new Float32Array(ph));
    const l = lines(new Float32Array(lp), new Float32Array(lc), 0.5);
    helix.add(p, l); g.rotation.z = 0.5; g.rotation.x = 0.35;
    // partikel kecil di sekitar (larutan seluler)
    const n2 = 260, p2 = new Float32Array(n2 * 3), c2 = new Float32Array(n2 * 3), s2 = new Float32Array(n2), h2 = new Float32Array(n2);
    for (let i = 0; i < n2; i++) { const r = 1.1 + rnd() * 3, th = rnd() * 6.28; p2.set([Math.cos(th) * r, (rnd() - 0.5) * 8, Math.sin(th) * r], i * 3); c2.set([.5, .62, 1], i * 3); s2[i] = 0.04 + rnd() * 0.06; h2[i] = rnd(); }
    const dust = points(p2, c2, s2, h2); g.add(dust);
    return { group: g, mats: [p.material, l.material, dust.material], update(t) { helix.rotation.y = t * 0.28; g.rotation.y = Math.sin(t * 0.1) * 0.25; } };
  }

  /* ---------- 3. ATOM (awan orbital) ---------- */
  function makeAtom(mobile) {
    const g = new THREE.Group(), n1 = mobile ? 1000 : 1800, n2 = mobile ? 900 : 1700;
    const pos = [], col = [], sz = [], ph = [];
    const tint = [[.5, .65, 1], [.78, .55, 1], [.45, .88, .9]];
    for (let i = 0; i < n1; i++) { const r = sumExp(3, 0.5) * 0.62, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), f = rnd() * 6.283; pos.push(r * s * Math.cos(f), r * c, r * s * Math.sin(f)); col.push(1, .88, .6); sz.push(0.03 + rnd() * 0.035); ph.push(rnd()); }
    const lobes = [];
    for (let ax = 0; ax < 3; ax++) for (let i = 0; i < n2; i++) {
      const r = sumExp(5, 1) * 0.32, c = Math.cbrt(rnd()) * (rnd() < 0.5 ? -1 : 1), s = Math.sqrt(1 - c * c), f = rnd() * 6.283;
      let v = [r * s * Math.cos(f), r * s * Math.sin(f), r * c];                  // lobus sepanjang z
      if (ax === 1) v = [v[2], v[0], v[1]]; else if (ax === 2) v = [v[1], v[2], v[0]];
      pos.push(...v); col.push(...tint[ax]); sz.push(0.028 + rnd() * 0.035); ph.push(rnd());
      if (i % 12 === 0) lobes.push(v);
    }
    const cloud = points(new Float32Array(pos), new Float32Array(col), new Float32Array(sz), new Float32Array(ph));
    g.add(cloud);
    // inti + elektron (posisi acak dari distribusi probabilitas)
    const ep = new Float32Array(5 * 3), ec = new Float32Array(5 * 3), es = new Float32Array(5), eh = new Float32Array(5);
    for (let i = 0; i < 5; i++) { ec.set(i === 0 ? [1, .95, .8] : [.9, .95, 1], i * 3); es[i] = i === 0 ? 0.55 : 0.16; eh[i] = rnd(); }
    const el = points(ep, ec, es, eh); g.add(el);
    const targets = [], timers = [];
    for (let i = 0; i < 5; i++) { targets.push(new THREE.Vector3()); timers.push(0); }
    return {
      group: g, mats: [cloud.material, el.material],
      update(t, dt) {
        g.rotation.y = t * 0.07; g.rotation.x = Math.sin(t * 0.09) * 0.3;
        for (let i = 1; i < 5; i++) {
          if (t > timers[i]) { const k = 1800 + Math.floor(rnd() * (pos.length / 3 - 1800)); targets[i].set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); timers[i] = t + 0.35 + rnd() * 0.7; }
          const o = i * 3; ep[o] += (targets[i].x - ep[o]) * 0.18; ep[o + 1] += (targets[i].y - ep[o + 1]) * 0.18; ep[o + 2] += (targets[i].z - ep[o + 2]) * 0.18;
        }
        el.geometry.attributes.position.needsUpdate = true;
      }
    };
  }

  /* ---------- 4. NUKLEON & KUARK ----------
     Empat cakram nukleon tembus pandang yang saling bertumpuk (proton merah muda, neutron biru),
     tanpa garis apa pun, dan di dalam tiap nukleon tiga kuark merah-hijau-biru.
     Kuark = node energi (bola lembut yang padat), BUKAN listrik: tidak ada gluon bergerigi.
     Tiap tiga kuark berputar pada poros yang miring (kiri/kanan berbeda), seperti planet. */
  function makeNucleons() {
    const g = new THREE.Group(), ring = new THREE.Group(); g.add(ring);
    const tet = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(c => c * 0.42));
    const types = [0, 1, 0, 1];                                       // proton, neutron, proton, neutron
    const centers = [], sizes = [], cols = [];
    tet.forEach((p, i) => { centers.push(...p); sizes.push(0.95); cols.push(...(types[i] ? [.55, .62, 1] : [1, .6, .6])); });
    const frag = `precision highp float; varying vec2 vC; varying vec3 vCol; varying float vD; uniform float uOpacity;
      void main(){ float r=length(vC); if(r>1.) discard; float rim=smoothstep(.55,.95,r)*(1.-smoothstep(.95,1.,r)); float core=(1.-r)*(1.-r)*0.55;
        gl_FragColor=vec4(vCol,(rim*0.55+core)*uOpacity*0.34*smoothstep(.3,1.4,vD)); }`;
    const bb = billboards(centers, sizes, cols, frag); ring.add(bb);
    // garis tipis antar-nukleon (pertukaran pion, konseptual) — lurus dan redup, bukan listrik
    const dp = [], dc = [];
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { dp.push(...tet[a], ...tet[b]); dc.push(.5, .55, .9, .5, .55, .9); }
    // (garis antar-nukleon dihapus: tidak ada garis/listrik sama sekali)
    // tiga kuark per nukleon: bola energi lembut dan padat
    const QN = 12, qpos = new Float32Array(QN * 3), qcol = new Float32Array(QN * 3), qsz = new Float32Array(QN).fill(0.2), qph = new Float32Array(QN);
    const QC = [[1, .3, .3], [.32, 1, .42], [.36, .52, 1]];
    for (let i = 0; i < QN; i++) qcol.set(QC[i % 3], i * 3);
    const qg = new THREE.BufferGeometry();
    qg.setAttribute('position', new THREE.BufferAttribute(qpos, 3)); qg.setAttribute('aCol', new THREE.BufferAttribute(qcol, 3));
    qg.setAttribute('aSz', new THREE.BufferAttribute(qsz, 1)); qg.setAttribute('aPh', new THREE.BufferAttribute(qph, 1));
    const qm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1000 }, uOpacity: { value: 1 }, uGS: { value: 1 } },
      vertexShader: `attribute vec3 aCol; attribute float aSz; attribute float aPh; uniform float uPx,uGS; varying vec3 vCol;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float dist=-mv.z;
          gl_PointSize=clamp(aSz*uGS*uPx/dist,2.,170.); vCol=aCol; }`,
      fragmentShader: `precision highp float; varying vec3 vCol; uniform float uOpacity;
        void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
          float body=smoothstep(1.,.15,d); float core=pow(max(0.,1.-d),2.4);
          float a=(body*0.7+core*0.5)*uOpacity; vec3 c=mix(vCol,vec3(1.),core*0.18);
          gl_FragColor=vec4(c*a,a); }` });
    const qpts = new THREE.Points(qg, qm); qpts.frustumCulled = false; g.add(qpts);
    const tilt = [0.55, -0.42, -0.7, 0.34], tiltX = [0.25, -0.2, 0.3, -0.35], spin = [0.75, -0.6, 0.9, -0.8], ph0 = [0, 1.7, 3.1, 4.6];
    const rotY = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
    const rotZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
    const rotX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];
    return {
      group: g, mats: [bb.material, qm],
      update(t) {
        const gy = t * 0.12, gx = Math.sin(t * 0.1) * 0.3;
        ring.rotation.set(gx, gy, 0);
        for (let n = 0; n < 4; n++) {
          const c = rotX(rotY(tet[n], gy), gx), tz = tilt[n] + Math.sin(t * 0.5 + n * 1.9) * 0.08, tx = tiltX[n] + Math.sin(t * 0.37 + n) * 0.06;
          const rr = 0.17 * (0.88 + 0.12 * Math.sin(t * 0.9 + n));
          for (let q = 0; q < 3; q++) {
            const a = q / 3 * Math.PI * 2 + spin[n] * 1.7 * t + ph0[n];
            let v = [Math.cos(a), Math.sin(a * 0.5 + q) * 0.25, Math.sin(a)];
            v = rotX(rotZ(v, tz), tx); v = rotX(rotY(v, gy), gx);
            const i = n * 3 + q;
            qpos[i * 3] = c[0] + v[0] * rr; qpos[i * 3 + 1] = c[1] + v[1] * rr; qpos[i * 3 + 2] = c[2] + v[2] * rr;
          }
        }
        qg.attributes.position.needsUpdate = true;
      }
    };
  }

  /* ---------- 5. MEDAN KUANTUM (konseptual) ---------- */
  function makeField(mobile) {
    const g = new THREE.Group(), n = mobile ? 56 : 84, size = 9;
    const pts = new Float32Array(n * n * 3), li = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; pts[k * 3] = (i / (n - 1) - 0.5) * size; pts[k * 3 + 1] = 0; pts[k * 3 + 2] = (j / (n - 1) - 0.5) * size; }
    const lpos = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i; if (i < n - 1) lpos.push(k, k + 1); if (j < n - 1) lpos.push(k, k + n);
    }
    const vs = `
      uniform float uTime,uPx,uOpacity,uGS,uMode; varying vec3 vCol; varying float vA;
      float h(vec2 p,float t){
        float r=length(p);
        float w=0.30*sin(p.x*1.25+t*0.8)*cos(p.y*1.05-t*0.6);
        w+=0.16*sin(r*2.3-t*1.2)*exp(-r*r*0.045);
        vec2 c1=vec2(2.2*sin(t*0.23),1.8*cos(t*0.19)); w+=0.75*exp(-dot(p-c1,p-c1)*1.3)*sin(dot(p-c1,p-c1)*5.-t*3.);
        vec2 c2=vec2(-2.4*cos(t*0.17),-1.6*sin(t*0.21)); w+=0.6*exp(-dot(p-c2,p-c2)*1.6)*sin(length(p-c2)*8.-t*3.4);
        return w;
      }
      void main(){
        vec3 p=position; float hh=h(p.xz,uTime); p.y=hh;
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float dist=-mv.z;
        float k=clamp(hh*0.9+0.5,0.,1.);
        vCol=mix(mix(vec3(.3,.45,1.),vec3(.7,.42,1.),smoothstep(.2,.6,k)),vec3(1.,.82,.5),smoothstep(.65,1.,k));
        float r=length(position.xz); vA=uOpacity*(1.-smoothstep(3.0,4.5,r))*(0.35+0.65*k)*smoothstep(.3,1.5,dist);
        gl_PointSize=clamp(uGS*uPx*0.05/dist*(0.7+k),1.,10.);
      }`;
    const mkMat = (isPts) => new THREE.ShaderMaterial({
      vertexShader: vs, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      fragmentShader: isPts ? 'precision highp float; varying vec3 vCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vCol,smoothstep(1.,0.,d)*vA); }'
        : 'precision highp float; varying vec3 vCol; varying float vA; void main(){ gl_FragColor=vec4(vCol,vA*0.30); }',
      uniforms: { uTime: { value: 0 }, uPx: { value: 1000 }, uOpacity: { value: 1 }, uGS: { value: 1 }, uMode: { value: 0 } }
    });
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(pts, 3)); gl.setIndex(li.length ? li : lpos);
    const mp = mkMat(true), ml = mkMat(false);
    const P = new THREE.Points(gp, mp), Ls = new THREE.LineSegments(gl, ml); P.frustumCulled = Ls.frustumCulled = false;
    g.add(P, Ls); g.rotation.x = -0.95; g.position.y = -0.2;
    return { group: g, mats: [mp, ml], update(t) { g.rotation.z = Math.sin(t * 0.06) * 0.25; } };
  }

  L.makeJourney = function (mobile) {
    const root = new THREE.Group();
    const scales = [null, makeCells(mobile), makeDNA(), makeAtom(mobile), makeNucleons(), makeField(mobile)];
    scales.forEach((s, i) => { if (s) { root.add(s.group); s.group.visible = false; } });
    return {
      group: root,
      update(t, dt, dive, px) {
        for (let i = 1; i < scales.length; i++) {
          const s = scales[i], S = Math.exp(K * (dive - i)) * (BASE[i] || 1);
          const op = L.smooth(i - 0.92, i - 0.28, dive) * (1 - L.smooth(i + 0.28, i + 0.92, dive));
          s.group.visible = op > 0.004;
          if (!s.group.visible) continue;
          s.group.scale.setScalar(S);
          s.mats.forEach(m => {
            if (m.uniforms) { m.uniforms.uOpacity.value = op; m.uniforms.uGS.value = S; m.uniforms.uTime.value = t; if (m.uniforms.uPx) m.uniforms.uPx.value = px; }
            else m.opacity = (m._base || 1) * op;
          });
          s.update(t, dt);
        }
      }
    };
  };
})();
