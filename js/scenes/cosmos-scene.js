/* PAGE TWO — lingkungan kosmos
   Menggabungkan: nebula + bintang + debu bintang, asap, figur manusia, perjalanan materi,
   Cosmic Sphere, dan aliran energi ke tiga kartu. Semuanya hanya MEMBACA linimasa (timeline.js). */
(function () {
  const L = window.LIVING, THREE = window.THREE;
  const sm = L.smooth;

  const NEB_F = `
    precision highp float; varying vec2 vUv; uniform float uTime, uA;
    void main(){
      vec2 p=vUv;
      vec3 c=mix(vec3(.004,.004,.018),vec3(.035,.05,.19),smoothstep(0.,.62,p.y));
      c=mix(c,vec3(.012,.016,.07),smoothstep(.62,1.,p.y));
      c+=vec3(.012,.025,.09)*max(0.,1.-length((p-vec2(.5,.5))*vec2(1.0,1.5))*1.6);
      float dth=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
      c+=dth/255.;
      gl_FragColor=vec4(c,uA);
    }`;
  const DUST_V = `
    attribute vec4 aSeed; uniform float uTime,uWarp,uPx,uA; varying float vA; varying vec3 vC;
    void main(){
      vec3 p=position; p.z=mod(p.z+uWarp+16.,22.)-16.;
      p.x+=sin(uTime*0.07+aSeed.x*30.)*0.3; p.y+=cos(uTime*0.06+aSeed.y*30.)*0.25;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float dist=-mv.z;
      gl_PointSize=clamp((0.012+aSeed.w*0.02)*uPx/dist,1.,7.);
      vA=uA*(0.3+0.7*(0.5+0.5*sin(uTime*(0.4+aSeed.z)+aSeed.x*40.)))*smoothstep(0.5,3.,dist)*smoothstep(26.,10.,dist);
      vC=mix(vec3(.75,.82,1.),vec3(1.,.9,.75),aSeed.z);
    }`;
  const DUST_F = 'precision highp float; varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); gl_FragColor=vec4(vC,a*a*vA); }';

  L.createCosmos = function (canvas) {
    const mobile = L.isMobile();
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.25));
    renderer.setClearColor(0x04040b, 1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    const tanH = Math.tan(camera.fov * Math.PI / 360);
    const C = L.HUMAN_CHEST;
    const S = { w: 1, h: 1, D: 7, px: 1000, ptx: 0, pty: 0, ax: 0, ay: 0 };

    /* nebula + bintang */
    const neb = new THREE.Mesh(new THREE.PlaneGeometry(190, 110), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: NEB_F, uniforms: { uTime: { value: 0 }, uA: { value: 1 } } }));
    neb.position.z = -60; neb.renderOrder = 0; scene.add(neb);

    const NS = mobile ? 700 : 1300, sp = new Float32Array(NS * 3), ss = new Float32Array(NS * 4), rr = L.rng(5150);
    for (let i = 0; i < NS; i++) { sp[i * 3] = (rr() - 0.5) * 34; sp[i * 3 + 1] = (rr() - 0.5) * 20; sp[i * 3 + 2] = -16 + rr() * 22; ss.set([rr(), rr(), rr(), rr()], i * 4); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); dg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 4));
    const dm = new THREE.ShaderMaterial({ vertexShader: DUST_V, fragmentShader: DUST_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uWarp: { value: 0 }, uPx: { value: 1000 }, uA: { value: 1 } } });
    const dust = new THREE.Points(dg, dm); dust.frustumCulled = false; dust.renderOrder = 2; scene.add(dust);

    /* komponen */
    const smoke = L.makeSmoke(mobile ? 70 : 130); scene.add(smoke.mesh);
    const human = L.makeHuman(mobile); human.group.renderOrder = 3; scene.add(human.group);
    const journey = L.makeJourney(mobile); journey.group.position.copy(C); scene.add(journey.group);
    const sphere = L.makeSphere(mobile); scene.add(sphere.group);
    const streams = L.makeStreams(); scene.add(streams.group);

    const out = { renderer, scene, camera };
    out.resize = function (w, h) {
      S.w = w; S.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      const visH = Math.max(3.56 / 0.64, (2.6 / camera.aspect));               // figur ~64% tinggi layar; lebar lengan tetap muat
      S.D = visH / (2 * tanH);
      S.px = renderer.domElement.height / (2 * tanH);
    };
    out.pointer = function (x, y) { S.ptx = x; S.pty = y; };

    const v3 = new THREE.Vector3();
    function screenToWorld(sx, sy, z, target) {
      const dist = camera.position.z - z, vh = 2 * tanH * dist;
      return target.set((sx / S.w - 0.5) * vh * camera.aspect + camera.position.x, (0.5 - sy / S.h) * vh + camera.position.y, z);
    }

    out.update = function (t, dt, tl) {
      S.ax += (S.ptx - S.ax) * Math.min(1, dt * 1.5); S.ay += (S.pty - S.ay) * Math.min(1, dt * 1.5);
      const dive = Math.min(tl.dive, 5.6), dv1 = Math.min(dive, 1);
      const focus = sm(0, 0.85, dv1);
      // saat video manusia aktif: sel pertama lahir di JANTUNG tubuh video (titik fokus = jantung yang berdetak)
      const vm0 = L.video && L.video.active();
      let Cf = C;
      if (vm0 && L.video.el) {
        const boxH = L.video.el.offsetHeight || S.h * 0.85, visH = 2 * tanH * S.D;
        const Hh = L.video.heart, boxW = L.video.el.offsetWidth || S.w * 0.64;
        Cf = v3.set((Hh.x - 0.5) * boxW / S.h * visH, (0.5 - Hh.y) * boxH / S.h * visH, 0);
      }
      journey.group.position.set(Cf.x, Cf.y, Cf.z);
      // kamera: berputar halus; menyelam = mendekat ke dada
      const D = S.D * (1 - 0.42 * focus);
      const cam = camera.position;
      cam.set(Cf.x * focus + S.ax * 0.35 * (1 - focus * 0.5), Cf.y * focus + S.ay * 0.2, D);
      camera.lookAt(Cf.x * focus, Cf.y * focus, 0);
      camera.rotation.z = Math.sin(t * 0.05) * 0.02 * (1 - focus) + focus * Math.sin(t * 0.11) * 0.06;
      camera.updateMatrixWorld();

      neb.material.uniforms.uTime.value = t; neb.material.uniforms.uA.value = tl.cosmosIn;
      dm.uniforms.uTime.value = t; dm.uniforms.uPx.value = S.px; dm.uniforms.uWarp.value = dive * 3.2; dm.uniforms.uA.value = tl.cosmosIn;

      // asap
      const si = tl.cosmosIn * (0.95 - 0.45 * sm(0, 0.2, tl.a2)) * (1 - 0.55 * sm(0.2, 0.8, dv1) * (dive < 1.5 ? 1 : 0.9));
      smoke.update(t, si, tl.s);

      // figur
      const Z = Math.exp(3.0 * Math.min(dive, 1.25));
      human.group.scale.setScalar(Z); human.group.position.set(C.x * (1 - Z), C.y * (1 - Z), C.z * (1 - Z));
      const bodyOp = 1 - sm(0.55, 1.0, dive);
      human.group.visible = bodyOp > 0.004;
      const vm = L.video && L.video.active();
      human.update(t, { form: vm ? 0 : tl.form, reveal: vm ? 0 : tl.reveal, dissolve: vm ? 0 : tl.dissolve, gather: tl.gather, opacity: bodyOp * tl.cosmosIn, px: S.px });

      // perjalanan materi
      journey.group.visible = dive > 0.05;
      if (journey.group.visible) journey.update(t, dt, dive, S.px);

      // sphere + aliran
      const vis = tl.sphere;
      const cards = L.cards;
      const sx = S.w / 2, rad = L.isMobile() ? Math.min(S.w * 0.3, S.h * 0.15) : Math.min(S.h * 0.17, S.w * 0.2), sy = L.isMobile() ? S.h * 0.27 : S.h * 0.31;
      const zS = -1.5;
      const sp0 = sphere.place(camera, S.w, S.h, sx, sy, rad, zS);
      sphere.update(t, vis);
      if (false && vis > 0.003 && cards && cards.anchors) {
        const an = cards.anchors(), ends = [];
        const ppu = sp0.ppu;
        for (let i = 0; i < 3; i++) {
          const a = an[i]; if (!a) continue;
          const dx = a.x - sx, dy = a.y - sy, dl = Math.hypot(dx, dy) || 1;
          const A = screenToWorld(sx + dx / dl * rad * 0.94, sy + dy / dl * rad * 0.94, zS + 0.02, new THREE.Vector3());
          const B = screenToWorld(a.x, a.y - 3, zS + 0.02, new THREE.Vector3());
          ends.push({ a: A, b: B });
        }
        streams.update(t, vis * (an[0] ? an[0].vis : 1), ends, 4.6 / ppu);
      } else streams.update(t, 0, [], 0.01);
    };
    out.render = function () { renderer.render(scene, camera); };
    return out;
  };
})();
