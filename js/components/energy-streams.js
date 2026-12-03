/* Tiga aliran energi tipis yang menghubungkan Cosmic Sphere dengan tiga kartu.
   Pita (ribbon) menghadap kamera, kurva Bezier dihitung di shader dari 4 titik kontrol. */
(function () {
  const L = window.LIVING, THREE = window.THREE;
  const V = `
    attribute float aT; attribute float aSide;
    uniform vec3 p0,p1,p2,p3; uniform float uWidth, uTime;
    varying float vT, vS;
    vec3 bz(float t){ float u=1.-t; return u*u*u*p0+3.*u*u*t*p1+3.*u*t*t*p2+t*t*t*p3; }
    void main(){
      vec3 a=bz(aT), b=bz(min(aT+0.01,1.));
      vec4 ma=modelViewMatrix*vec4(a,1.), mb=modelViewMatrix*vec4(b,1.);
      vec2 d=normalize(mb.xy-ma.xy+1e-5); vec2 n=vec2(-d.y,d.x);
      float taper=sin(3.14159*clamp(aT,0.,1.))*0.55+0.45;
      ma.xy+=n*aSide*uWidth*taper;
      gl_Position=projectionMatrix*ma; vT=aT; vS=aSide;
    }`;
  const F = `
    precision highp float; varying float vT, vS; uniform float uTime, uOpacity, uPhase, uCore;
    void main(){
      float prof=exp(-vS*vS*(uCore>0.5?7.:2.6));
      float pulse=0.5+0.5*sin(vT*16.-uTime*1.5+uPhase); pulse=pow(pulse,2.);
      float slow=0.65+0.35*sin(vT*5.+uTime*0.7+uPhase*2.);
      vec3 c=mix(vec3(.42,.52,1.),vec3(.72,.46,1.),smoothstep(0.,.6,vT));
      c=mix(c,vec3(1.,.8,.45),smoothstep(.55,1.,vT));
      float edge=smoothstep(0.,.08,vT)*(1.-smoothstep(.92,1.,vT)*0.4);
      float a=prof*(0.25+0.75*pulse)*slow*edge*uOpacity*(uCore>0.5?1.0:0.6);
      gl_FragColor=vec4(c*(uCore>0.5?1.25:1.),a);
    }`;
  L.makeStreams = function () {
    const SEG = 64, pos = new Float32Array((SEG + 1) * 2 * 3), t = new Float32Array((SEG + 1) * 2), s = new Float32Array((SEG + 1) * 2), idx = [];
    for (let i = 0; i <= SEG; i++) { t[i * 2] = t[i * 2 + 1] = i / SEG; s[i * 2] = -1; s[i * 2 + 1] = 1; if (i < SEG) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const group = new THREE.Group(), items = [];
    for (let k = 0; k < 3; k++) for (const core of [0, 1]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.BufferAttribute(t, 1)); g.setAttribute('aSide', new THREE.BufferAttribute(s, 1)); g.setIndex(idx);
      const m = new THREE.ShaderMaterial({
        vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { p0: { value: new THREE.Vector3() }, p1: { value: new THREE.Vector3() }, p2: { value: new THREE.Vector3() }, p3: { value: new THREE.Vector3() },
          uWidth: { value: 0.02 }, uTime: { value: 0 }, uOpacity: { value: 0 }, uPhase: { value: k * 2.1 }, uCore: { value: core } }
      });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7; group.add(mesh); items.push({ k, core, m });
    }
    group.visible = false;
    return {
      group,
      /* ends[k] = {a:Vector3 (pada bola), b:Vector3 (puncak kartu)}; wBase = lebar dunia */
      update(t, vis, ends, wBase) {
        group.visible = vis > 0.003;
        for (const it of items) {
          const e = ends[it.k], u = it.m.uniforms; if (!e) continue;
          u.p0.value.copy(e.a); u.p3.value.copy(e.b);
          const dir = new THREE.Vector3().subVectors(e.b, e.a), len = dir.length();
          const side = (it.k - 1) * 0.35 * len;
          u.p1.value.set(e.a.x + side * 0.25, e.a.y - len * 0.1, e.a.z);
          u.p2.value.set(e.b.x - side * 0.55 + Math.sin(t * 0.4 + it.k) * len * 0.05, e.b.y + len * 0.38, e.b.z);
          u.uTime.value = t; u.uOpacity.value = vis; u.uWidth.value = wBase * (it.core ? 0.35 : 1.6);
        }
      }
    };
  };
})();
