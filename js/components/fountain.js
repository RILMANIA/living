/* Air mancur batu: aliran air bergerak, percikan, dan riak di permukaan basin.
   Koordinat dalam piksel gambar referensi (1672x941). */
(function () {
  const L = window.LIVING, THREE = window.THREE;
  const IMPACT = { x: 673, y: 699 };

  const NOISE = `
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }`;
  const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

  L.makeFountain = function (home) {
    const ps = home.pxScale();
    const group = new THREE.Group(); home.scene.add(group);

    /* --- aliran air --- */
    const sBox = { x0: 622, y0: 612, w: 70, h: 98 };
    const streamMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: VERT,
      uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
      fragmentShader: NOISE + `
        varying vec2 vUv; uniform float uTime, uFade;
        void main(){
          float x=${sBox.x0}.+vUv.x*${sBox.w}., y=${sBox.y0 + sBox.h}.-vUv.y*${sBox.h}.;
          float t=clamp((y-620.)/80.,0.,1.);
          float cx=638.+36.*(1.-pow(1.-t,1.7));
          float hw=6.6-2.4*t;
          float dx=(x-cx);
          float edge=smoothstep(hw,hw*0.35,abs(dx));
          float n=vn(vec2(dx*0.8+t*3., y*0.13-uTime*7.5));
          float n2=vn(vec2(dx*1.9, y*0.31-uTime*11.));
          float streak=n*0.65+n2*0.5;
          float a=edge*(0.12+0.5*streak)*smoothstep(0.,.06,t)*(1.-smoothstep(.94,1.,t));
          vec3 c=mix(vec3(.72,.86,.94),vec3(1.),streak);
          // kabut percikan di titik jatuh
          vec2 q=(vec2(x,y)-vec2(${IMPACT.x}.,${IMPACT.y - 2}.))/vec2(15.,7.);
          float mist=exp(-dot(q,q))*(0.28+0.18*vn(vec2(x*.3,uTime*3.)));
          gl_FragColor=vec4(mix(c,vec3(1.),0.5*step(.0,mist)), clamp(a+mist,0.,1.)*uFade);
        }`
    });
    const stream = new THREE.Mesh(new THREE.PlaneGeometry(sBox.w * ps, sBox.h * ps), streamMat);
    stream.renderOrder = 3; group.add(stream);
    home.place(stream, sBox.x0 + sBox.w / 2, sBox.y0 + sBox.h / 2, 0.58);

    /* --- riak di permukaan air (cincin elips yang melebar) --- */
    const rBox = { x0: 585, y0: 668, w: 232, h: 52 };
    const ripples = []; for (let i = 0; i < 7; i++) ripples.push(new THREE.Vector3(0, 0, -99));
    const rippleMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: VERT,
      uniforms: { uTime: { value: 0 }, uR: { value: ripples }, uFade: { value: 1 } },
      fragmentShader: `
        varying vec2 vUv; uniform float uTime, uFade; uniform vec3 uR[7];
        void main(){
          vec2 p=vec2(${rBox.x0}.+vUv.x*${rBox.w}., ${rBox.y0 + rBox.h}.-vUv.y*${rBox.h}.);
          vec2 e=(p-vec2(702.,696.))/vec2(98.,12.5); float inside=1.-smoothstep(.82,1.,length(e));
          float acc=0.;
          for(int i=0;i<7;i++){
            vec3 r=uR[i]; float age=uTime-r.z; if(age<0.||age>3.2) continue;
            vec2 d=(p-r.xy)/vec2(1.,0.2);
            float rad=age*17.+2.; float dist=abs(length(d)-rad);
            float ring=smoothstep(1.7,0.,dist)*(1.-age/3.2); acc+=ring*(1.-smoothstep(10.,48.,rad)*0.4);
            acc+=smoothstep(rad*0.55,0.,abs(length(d)-rad*0.55))*0.25*(1.-age/2.2)*step(age,2.2)*0.5;
          }
          gl_FragColor=vec4(vec3(1.,.97,.9),clamp(acc,0.,1.)*0.5*inside*uFade);
        }`
    });
    const rip = new THREE.Mesh(new THREE.PlaneGeometry(rBox.w * ps, rBox.h * ps), rippleMat);
    rip.renderOrder = 2; group.add(rip);
    home.place(rip, rBox.x0 + rBox.w / 2, rBox.y0 + rBox.h / 2, 0.58);

    /* --- percikan --- */
    const N = 46;
    const pos = new Float32Array(N * 3), life = new Float32Array(N), sz = new Float32Array(N);
    const vel = [], birth = new Float32Array(N);
    for (let i = 0; i < N; i++) { vel.push({ x: 0, y: 0 }); life[i] = 0; birth[i] = -99; }
    const g = new THREE.BufferGeometry();
    const aPos = new THREE.BufferAttribute(pos, 3), aLife = new THREE.BufferAttribute(life, 1), aSz = new THREE.BufferAttribute(sz, 1);
    g.setAttribute('position', aPos); g.setAttribute('aLife', aLife); g.setAttribute('aSz', aSz);
    const dropMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: 1 } },
      vertexShader: 'attribute float aLife, aSz; uniform float uScale; varying float vL; void main(){ vL=aLife; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=aSz*uScale; }',
      fragmentShader: 'varying float vL; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,d)*vL; gl_FragColor=vec4(.85,.95,1.,a*.75); }'
    });
    const drops = new THREE.Points(g, dropMat); drops.frustumCulled = false; drops.renderOrder = 4;
    group.add(drops);
    const dropBase = { px: new Float32Array(N), py: new Float32Array(N) };
    let nextDrop = 0, nextRip = 0.2, ripIdx = 0, lastT = 0;

    function spawnDrop(t) {
      const i = Math.floor(Math.random() * N);
      if (life[i] > 0.02) return;
      dropBase.px[i] = IMPACT.x + (Math.random() - 0.5) * 14; dropBase.py[i] = IMPACT.y - 1;
      vel[i].x = (Math.random() - 0.5) * 46; vel[i].y = -(28 + Math.random() * 70);
      birth[i] = t; life[i] = 1; sz[i] = (1.4 + Math.random() * 2.6);
    }
    function addRipple(t, x, y) { ripples[ripIdx % 7].set(x, y, t); ripIdx++; }

    const out = {
      setScale(s) { dropMat.uniforms.uScale.value = s; },
      update(t, dt) {
        dt = Math.min(dt, 0.05);
        streamMat.uniforms.uTime.value = t; rippleMat.uniforms.uTime.value = t;
        const fade = 1 - home.grade; streamMat.uniforms.uFade.value = fade; rippleMat.uniforms.uFade.value = fade;
        if (t > nextRip) { addRipple(t, IMPACT.x + (Math.random() - 0.5) * 6, IMPACT.y + (Math.random() - 0.5) * 2); nextRip = t + 0.42 + Math.random() * 0.35; }
        if (t > nextDrop) { spawnDrop(t); nextDrop = t + 0.03 + Math.random() * 0.06; }
        const b = home.px(0, 0);
        for (let i = 0; i < N; i++) {
          if (life[i] <= 0) { life[i] = 0; continue; }
          vel[i].y += 230 * dt;                                    // gravitasi (+y = ke bawah di piksel)
          dropBase.px[i] += vel[i].x * dt; dropBase.py[i] += vel[i].y * dt;
          life[i] -= dt * 1.5;
          const wp = home.px(dropBase.px[i], dropBase.py[i]);
          pos[i * 3] = wp.x - (0.58 - 0.4) * home.par.x * home.PW; pos[i * 3 + 1] = wp.y - (0.58 - 0.4) * home.par.y * home.PH; pos[i * 3 + 2] = 0.02;
          if (dropBase.py[i] > IMPACT.y + 4 && vel[i].y > 0) life[i] -= dt * 4;
        }
        aPos.needsUpdate = true; aLife.needsUpdate = true; aSz.needsUpdate = true;
      }
    };
    return out;
  };
})();
