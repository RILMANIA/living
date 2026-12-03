/* PAGE ONE — Home Sweet Home
   Satu bidang gambar (referensi) yang dihidupkan lewat shader:
   - parallax kedalaman (peta kedalaman)   - daun/sulur bergoyang (peta goyang)
   - kursi rotan berayun pelan             - sinar matahari lembut
   ditambah objek 3D di depan gambar: air mancur, riak, percikan, burung, debu cahaya. */
(function () {
  const L = window.LIVING, THREE = window.THREE;

  const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  /* Satu shader untuk semua layer: goyang daun (peta bobot), ayunan kursi (poros di ujung tali),
     parallax kedalaman, dan transisi warna ke kosmos. Alpha = potongan layer. */
  const FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tC, tM;
  uniform float uTime, uSway, uAngle, uGrade, uDepth, uUseMap, uOpaque, uSpeed;
  uniform vec2 uPar, uImg, uPivot;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 uv=vUv; vec2 uv0=uv;
    vec3 m=texture2D(tM,uv0).rgb;
    float depth=mix(uDepth,m.r,uUseMap);
    if(abs(uAngle)>0.){
      vec2 d=(uv-uPivot)*uImg; float c=cos(uAngle), s=sin(uAngle);
      d=vec2(c*d.x-s*d.y, s*d.x+c*d.y); uv=uPivot+d/uImg;
    }
    float T=uTime*uSpeed;
    vec2 p=uv0*uImg;
    float w=m.g*uSway*uUseMap;
    float z=smoothstep(.3,.7,vn(p*0.0045+3.1));
    float ph=p.x*0.0062+p.y*0.0041;
    float a1=sin(T*0.82+ph)*0.8+sin(T*1.63+ph*2.3+1.3)*0.34;
    float a2=sin(T*1.31+ph*1.4+2.0)*0.8+sin(T*2.37+ph*3.1)*0.3;
    float sway=mix(a1,a2,z);
    float fl=(vn(p*0.05+T*0.6)-.5)*0.9;
    vec2 off=vec2(sway+fl, 0.45*cos(T*1.07+ph*1.7+z*3.)+fl*0.5)*w;
    uv+=off/uImg;
    uv+=(depth-0.4)*uPar;
    vec4 c;
    if(uOpaque>0.5){ c=texture2D(tC,clamp(uv,0.001,0.999)); c.a=1.; }
    else { c=texture2D(tC,clamp(uv,0.0005,0.9995)); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) c.a=0.; }
    vec3 col=c.rgb;
    float lum=dot(col,vec3(.3,.59,.11));
    col=mix(col,vec3(lum)*vec3(.55,.55,.78)*0.35,uGrade);
    gl_FragColor=vec4(col,c.a);
  }`;
  /* sinar matahari lembut dari kanan-atas (menimpa semua layer, aditif) */
  const RAYS = `
  precision highp float; varying vec2 vUv; uniform float uTime, uRays; uniform vec2 uImg;
  void main(){
    vec2 q=(vUv-vec2(0.935,0.84))*vec2(uImg.x/uImg.y,1.);
    float ang=atan(q.y,q.x), r=length(q);
    float rays=pow(max(0.,sin(ang*13.+uTime*0.07+sin(ang*4.-uTime*0.05)*2.2)*.5+.5),3.)*exp(-r*1.7);
    rays*=smoothstep(.0,.25,vUv.y-0.2);
    vec3 col=vec3(1.,.82,.5)*rays*0.17*uRays*(0.75+0.25*sin(uTime*0.35));
    gl_FragColor=vec4(col,1.);
  }`;

  L.createHome = function (canvas, onReady) {
    const T = L.TEX, IW = T.size[0], IH = T.size[1];
    const mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
    const reduce = L.reduceMotion;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    const PW = 2 * IW / IH, PH = 2;
    const home = { renderer, scene, camera, PW, PH, IW, IH, time: 0, mx: 0, my: 0, par: new THREE.Vector2(), dolly: 0, grade: 0, visible: true, objs: [] };

    /* --- textur dari data URI --- */
    let pending = 7;
    const loader = new THREE.TextureLoader();
    function tex(uri, linear) {
      const t = loader.load(uri, () => { if (--pending === 0 && onReady) onReady(); });
      t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
    }
    home.tBird = tex(T.bird);
    const tBg = tex(T.bg), tBgM = tex(T.bgMap), tPl = tex(T.plants), tPlM = tex(T.plantsMap), tCh = tex(T.chair), tFo = tex(T.fountain);
    const tNone = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat); tNone.needsUpdate = true;

    home.layerMats = [];
    function layer(o) {
      const r = o.rect || [0, 0, IW, IH];
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, depthWrite: false, depthTest: false, transparent: !o.opaque,
        uniforms: {
          tC: { value: o.tex }, tM: { value: o.map || tNone }, uTime: { value: 0 }, uSway: { value: o.sway || 0 }, uAngle: { value: 0 },
          uGrade: { value: 0 }, uDepth: { value: o.depth == null ? 0.4 : o.depth }, uUseMap: { value: o.map ? 1 : 0 }, uOpaque: { value: o.opaque ? 1 : 0 },
          uSpeed: { value: o.speed || 1 }, uPar: { value: home.par }, uImg: { value: new THREE.Vector2(r[2], r[3]) }, uPivot: { value: new THREE.Vector2(o.pivot ? o.pivot[0] : 0, o.pivot ? o.pivot[1] : 0) }
        }
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r[2] * PH / IH, r[3] * PH / IH), mat);
      mesh.position.set(((r[0] + r[2] / 2) / IW - 0.5) * PW, (0.5 - (r[1] + r[3] / 2) / IH) * PH, 0);
      mesh.renderOrder = o.order; scene.add(mesh); home.layerMats.push(mat); mat.userData = o; return mat;
    }
    const sw = reduce ? 0.3 : 1;
    home.bgMat = layer({ tex: tBg, map: tBgM, opaque: true, sway: 3.6 * sw, order: 0 });
    home.plantsMat = layer({ tex: tPl, map: tPlM, sway: 7.5 * sw, speed: 0.9, order: 1 });
    home.fountainMat = layer({ tex: tFo, rect: T.fountainRect, depth: 0.58, order: 2 });
    home.chairMat = layer({ tex: tCh, depth: 0.82, pivot: [279 / IW, 1.0], order: 5 });
    const rays = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: RAYS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uRays: { value: 1 }, uImg: { value: new THREE.Vector2(IW, IH) } }
    }));
    rays.renderOrder = 8; scene.add(rays); home.raysMat = rays.material;

    /* --- bantu: koordinat piksel gambar -> dunia, dengan offset parallax sesuai kedalaman --- */
    home.px = function (x, y) { return new THREE.Vector2((x / IW - 0.5) * PW, (0.5 - y / IH) * PH); };
    home.pxScale = function () { return PH / IH; };               // unit dunia per piksel gambar
    home.place = function (obj, x, y, depth, z) {
      const p = home.px(x, y);
      obj.userData.base = { x: p.x, y: p.y, d: depth };
      obj.position.set(p.x, p.y, z == null ? 0.01 : z);
      home.objs.push(obj);
    };
    function applyParallax() {
      for (const o of home.objs) {
        const b = o.userData.base; if (!b) continue;
        o.position.x = b.x - (b.d - 0.4) * home.par.x * PW + (o.userData.dx || 0);
        o.position.y = b.y - (b.d - 0.4) * home.par.y * PH + (o.userData.dy || 0);
      }
    }
    /* skala layar: piksel layar per piksel gambar (untuk ukuran titik) */
    home.screenPerPx = 1;

    /* --- komponen --- */
    home.dust = makeDust(home, mobile);
    if (L.makeFountain) home.fountain = L.makeFountain(home);
    if (L.makeBird && !reduce) home.bird = L.makeBird(home);

    /* --- ukuran / kamera --- */
    const fov = camera.fov * Math.PI / 180, tanH = Math.tan(fov / 2);
    home.layout = { s: 1, x0: 0, y0: 0, portrait: false };
    home.resize = function (w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      const av = w / h, margin = 1.045;
      let visH = Math.min(PH, PW / av) / margin;
      home.baseD = visH / (2 * tanH);
      home.visH = visH; home.visW = visH * av;
      const spp = h / (visH * (IH / PH));                       // layar-px per gambar-px
      home.screenPerPx = spp * (renderer.getPixelRatio());
      // posisi (layar) titik gambar pada kondisi diam
      home.layout = {
        s: spp, portrait: av < 1.15,
        sx: x => w / 2 + ((x / IW - 0.5) * PW) / visH * h,
        sy: y => h / 2 + ((y / IH - 0.5) * PH) / visH * h
      };
      home.dust.setScale(home.screenPerPx);
      if (home.fountain) home.fountain.setScale(home.screenPerPx);
    };

    /* --- per-frame --- */
    home.update = function (t, dt) {
      home.time = t;
      const k = 1 - Math.pow(0.001, dt);                      // pelembut pointer
      home.mx += (home.tx - home.mx) * Math.min(1, k * 1.2);
      home.my += (home.ty - home.my) * Math.min(1, k * 1.2);
      let ax = home.mx, ay = home.my;
      if (!reduce && home.autoDrift) { ax += Math.sin(t * 0.13) * 0.55; ay += Math.sin(t * 0.09 + 1) * 0.25; }
      if (reduce) { ax *= 0.2; ay *= 0.2; }
      home.par.set(ax * 0.0115, ay * 0.0075);
      const d = home.baseD * (1 - 0.2 * home.dolly);
      camera.position.set(ax * 0.035, ay * 0.022, d);
      camera.lookAt(ax * 0.012, ay * 0.008, 0);
      for (const m of home.layerMats) { m.uniforms.uTime.value = t; m.uniforms.uGrade.value = home.grade; }
      home.chairMat.uniforms.uAngle.value = reduce ? 0 : (0.021 * Math.sin(t * 0.52) + 0.007 * Math.sin(t * 1.07 + 1.0));
      home.raysMat.uniforms.uTime.value = t; home.raysMat.uniforms.uRays.value = 1 - home.grade;
      applyParallax();
      home.dust.update(t, dt);
      if (home.fountain) home.fountain.update(t, dt);
      if (home.bird) home.bird.update(t, dt);
    };
    home.tx = 0; home.ty = 0; home.autoDrift = false;
    home.render = function () { renderer.render(scene, camera); };
    return home;
  };

  /* ---------- debu cahaya melayang di depan gambar (3D sungguhan) ---------- */
  function makeDust(home, mobile) {
    const N = mobile ? 70 : 150;
    const pos = new Float32Array(N * 3), seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * home.PW * 1.1;
      pos[i * 3 + 1] = (Math.random() - 0.5) * home.PH * 1.1;
      pos[i * 3 + 2] = -0.1 + Math.random() * 1.5;
      seed[i * 4] = Math.random(); seed[i * 4 + 1] = Math.random(); seed[i * 4 + 2] = Math.random(); seed[i * 4 + 3] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uPW: { value: home.PW }, uPH: { value: home.PH }, uFade: { value: 1 } },
      vertexShader: `
        attribute vec4 aSeed; uniform float uTime, uScale, uPW, uPH; varying float vA;
        void main(){
          vec3 p=position;
          float t=uTime*(0.03+aSeed.x*0.05);
          p.x+= sin(t*3.1+aSeed.y*6.28)*0.12 + t*0.4;
          p.y+= cos(t*2.3+aSeed.z*6.28)*0.09 - t*0.15;
          p.x=mod(p.x+uPW*0.55,uPW*1.1)-uPW*0.55; p.y=mod(p.y+uPH*0.55,uPH*1.1)-uPH*0.55;
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          float sz=(1.2+aSeed.w*2.6)*uScale*(0.9+p.z*0.5);
          gl_PointSize=sz;
          float sun=smoothstep(0.2,1.7,p.x*0.55+p.y*0.5+0.7);
          vA=(0.25+0.75*sun)*(0.35+0.65*(0.5+0.5*sin(uTime*(0.6+aSeed.x)+aSeed.y*20.)))*(0.35+0.65*aSeed.w);
        }`,
      fragmentShader: `
        varying float vA; uniform float uFade;
        void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); a*=a; gl_FragColor=vec4(vec3(1.,.9,.68),a*vA*0.8*uFade); }`
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5;
    home.scene.add(pts);
    return {
      setScale(s) { m.uniforms.uScale.value = s * 0.9; },
      update(t) { m.uniforms.uTime.value = t; m.uniforms.uFade.value = 1 - home.grade; }
    };
  }
})();
