/* Asap kosmos: sprite besar, sangat lembut, tembus pandang.
   Satu "sapuan" = masuk dari kiri-belakang -> maju ke depan -> berputar seperti
   twister lembut -> menyapu layar -> keluar ke kanan. Berulang pelan.
   Warna: perak-putih dan abu, sedikit nuansa indigo/violet.                       */
(function () {
  const L = window.LIVING, THREE = window.THREE;

  /* tekstur asap prosedural (fbm) 256x256 */
  function smokeTexture() {
    const N = 256, data = new Uint8Array(N * N * 4), rnd = L.rng(777), B = [];
    for (let i = 0; i < 14; i++) {
      const r = 0.12 + rnd() * 0.3, ang = rnd() * 6.283, d = rnd() * 0.5;
      B.push({ x: Math.cos(ang) * d, y: Math.sin(ang) * d, sx: r * (0.7 + rnd() * 0.9), sy: r * (0.7 + rnd() * 0.9), a: 0.35 + rnd() * 0.65, th: rnd() * 3.14 });
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * 2 - 1, v = y / N * 2 - 1, r2 = u * u + v * v;
      let sum = 0;
      for (const b of B) {
        const dx = u - b.x, dy = v - b.y, c = Math.cos(b.th), s = Math.sin(b.th), ex = (dx * c + dy * s) / b.sx, ey = (-dx * s + dy * c) / b.sy;
        sum += b.a * Math.exp(-(ex * ex + ey * ey) * 1.6);
      }
      const win = Math.max(0, 1 - r2), w = win * win * win;
      const val = Math.round(255 * Math.min(1, sum * 0.55) * w);
      const i = (y * N + x) * 4; data[i] = data[i + 1] = data[i + 2] = val; data[i + 3] = 255;
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.generateMipmaps = false;
    return t;
  }

  const VERT = `
    attribute vec2 aCorner; attribute vec4 aSeed;
    uniform float uTime, uPhase, uIntensity; uniform vec3 uPath[8];
    varying vec2 vUv; varying float vA, vSoft; varying vec3 vCol;
    vec3 cr(vec3 a, vec3 b, vec3 c, vec3 d, float t){
      float t2=t*t, t3=t2*t;
      return 0.5*((2.*b)+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t2+(-a+3.*b-3.*c+d)*t3);
    }
    void main(){
      float delay=aSeed.x*0.5;
      float q=(uPhase-delay)/0.5;
      float alive=step(0.,q)*step(q,1.);
      q=clamp(q,0.,1.);
      float f=q*5.; float seg=floor(min(f,4.999)); float lt=f-seg; vec3 c=uPath[0];
      for(int k=0;k<5;k++){ if(float(k)==seg){ c=cr(uPath[k],uPath[k+1],uPath[k+2],uPath[k+3],lt); } }
      float bump=exp(-pow((q-0.52)/0.17,2.));
      float R=0.45+2.4*bump*(0.35+aSeed.y);
      float th=aSeed.z*6.2831+q*(9.+aSeed.w*7.)*(0.4+0.6*bump)+uTime*0.12;
      c+=vec3(cos(th)*R,(aSeed.y-0.5)*(1.1+3.4*bump)+sin(th*0.7)*0.3,sin(th)*R*0.75);
      vec4 mv=viewMatrix*vec4(c,1.);
      float size=(1.5+aSeed.w*2.3)*(0.8+0.5*bump);
      float ca=cos(aSeed.z*6.28+uTime*0.05), sa=sin(aSeed.z*6.28+uTime*0.05);
      vec2 cn=vec2(ca*aCorner.x-sa*aCorner.y, sa*aCorner.x+ca*aCorner.y);
      mv.xy+=aCorner*size;
      gl_Position=projectionMatrix*mv;
      vUv=cn*0.5+0.5;
      float env=pow(sin(q*3.14159),0.9);
      vA=alive*env*uIntensity*(0.4+0.6*aSeed.y);
      float dist=-mv.z; vSoft=clamp(abs(dist-7.5)/6.,0.,1.);
      vCol=mix(vec3(.82,.84,.88),vec3(.56,.54,.86),clamp(aSeed.x*0.25+bump*0.3+aSeed.y*0.12,0.,0.6));
    }`;
  const FRAG = `
    precision highp float; uniform sampler2D tTex; varying vec2 vUv; varying float vA, vSoft; varying vec3 vCol;
    void main(){
      vec2 p=vUv*2.-1.;
      float t=texture2D(tTex,vUv).r;
      float g=exp(-dot(p,p)*3.4);
      float win=1.-smoothstep(.55,1.,length(p));
      float a=mix(t,g,0.25+vSoft*0.6)*win;
      gl_FragColor=vec4(vCol,a*vA*0.011);
    }`;

  L.makeSmoke = function (count) {
    const N = count, rnd = L.rng(4242);
    const corner = new Float32Array(N * 8), seed = new Float32Array(N * 16), pos = new Float32Array(N * 12), idx = new Uint16Array(N * 6);
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < N; i++) {
      const s = [rnd(), rnd(), rnd(), rnd()];
      for (let k = 0; k < 4; k++) {
        corner[i * 8 + k * 2] = cs[k][0]; corner[i * 8 + k * 2 + 1] = cs[k][1];
        for (let j = 0; j < 4; j++) seed[i * 16 + k * 4 + j] = s[j];
      }
      const b = i * 4; idx.set([b, b + 1, b + 2, b, b + 2, b + 3], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const path = [[-10, 1.4, -10], [-10, 1.4, -10], [-5.5, 0.8, -4.5], [-1.8, -0.2, 1.6], [1.4, -0.3, 2.8], [5.2, 0.5, 1.2], [11, 1.2, -2.5], [11, 1.2, -2.5]]
      .map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { tTex: { value: smokeTexture() }, uTime: { value: 0 }, uPhase: { value: 0 }, uIntensity: { value: 1 }, uPath: { value: path } }
    });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1;
    const PERIOD = 26;
    return {
      mesh,
      update(t, intensity, scroll) {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uPhase.value = ((t / PERIOD) + (scroll || 0) * 0.0012) % 1;
        mat.uniforms.uIntensity.value = intensity;
      }
    };
  };
})();
