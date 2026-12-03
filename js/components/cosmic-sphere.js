/* Cosmic Sphere: bola samar tembus pandang di belakang tiga kartu.
   Posisinya ditentukan dari koordinat LAYAR (px) agar selalu sejajar dengan kartu. */
(function () {
  const L = window.LIVING, THREE = window.THREE;
  const V = `varying vec3 vN, vP, vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`;
  const F = `
    precision highp float; varying vec3 vN, vP, vV; uniform float uTime, uOpacity;
    float h31(vec3 p){ p=fract(p*0.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n3(p); p*=2.03; a*=.5; } return s; }
    void main(){
      float fr=pow(1.-max(dot(normalize(vN),normalize(vV)),0.),2.4);
      vec3 q=normalize(vP)*1.8; q.y+=uTime*0.03; q.x+=sin(uTime*0.05)*0.5;
      float c=fbm(q+fbm(q*1.3+uTime*0.04)*1.2);
      vec3 deep=vec3(.07,.06,.24), violet=vec3(.42,.30,.88), blue=vec3(.30,.50,1.), gold=vec3(1.,.8,.42);
      vec3 col=mix(deep,violet,smoothstep(.3,.75,c));
      col=mix(col,blue,fr*0.8); col+=gold*pow(fr,3.)*0.35;
      float a=(0.10+0.28*c+0.8*fr)*uOpacity;
      gl_FragColor=vec4(col,a*0.7);
    }`;
  const HV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const HF = 'precision highp float; varying vec2 vUv; uniform float uA; void main(){ vec2 p=vUv*2.-1.; float d=length(p); float a=exp(-d*d*3.5)*(1.-smoothstep(.85,1.,d)); gl_FragColor=vec4(.42,.4,1.,a*uA); }';

  L.makeSphere = function (mobile) {
    const group = new THREE.Group();
    const mat = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } } });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 40), mat); ball.renderOrder = 5;
    const hm = new THREE.ShaderMaterial({ vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } } });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), hm); halo.renderOrder = 4;
    // cincin orbit samar + partikel mengorbit
    const ringMat = new THREE.LineBasicMaterial({ color: 0x9aa4ff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.2832; pts.push(new THREE.Vector3(Math.cos(a) * (1.28 + k * 0.1), 0, Math.sin(a) * (1.28 + k * 0.1))); }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat); l.rotation.set(0.9 + k * 0.5, k * 1.1, k * 0.7); l.renderOrder = 5; group.add(l); rings.push(l);
    }
    const N = mobile ? 90 : 200, p = new Float32Array(N * 3), r = L.rng(31);
    for (let i = 0; i < N; i++) { const a = r() * 6.28, b = Math.acos(r() * 2 - 1), R = 1.1 + r() * 0.5; p.set([R * Math.sin(b) * Math.cos(a), R * Math.cos(b), R * Math.sin(b) * Math.sin(a)], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pm = new THREE.PointsMaterial({ color: 0xcfd4ff, size: 0.028, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    const orbit = new THREE.Points(pg, pm); orbit.renderOrder = 6;
    group.add(halo, ball, orbit);
    group.visible = false;
    return {
      group, radiusAt(camera, h, px) { return px; },
      /* sx,sy,rad dalam piksel layar; z = kedalaman dunia */
      place(camera, w, h, sx, sy, radPx, z) {
        const dist = camera.position.z - z, vh = 2 * Math.tan(camera.fov * Math.PI / 360) * dist, ppu = h / vh;
        const wx = ((sx / w) - 0.5) * vh * camera.aspect + camera.position.x, wy = (0.5 - sy / h) * vh + camera.position.y;
        group.position.set(wx, wy, z); group.scale.setScalar(radPx / ppu);
        return { x: wx, y: wy, z, r: radPx / ppu, ppu };
      },
      update(t, vis) {
        group.visible = vis > 0.003; mat.uniforms.uTime.value = t; mat.uniforms.uOpacity.value = vis;
        hm.uniforms.uA.value = vis * 0.38; ringMat.opacity = vis * 0.16; pm.opacity = vis * 0.8;
        ball.rotation.y = t * 0.03; orbit.rotation.y = t * 0.05; orbit.rotation.x = Math.sin(t * 0.08) * 0.3;
        rings.forEach((l, i) => { l.rotation.y += 0.0008 * (i + 1); });
      }
    };
  };
})();
