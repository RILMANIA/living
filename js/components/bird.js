/* Burung bondol/gereja kecil.
   Alur: masuk dari luar layar -> terbang ke ranting -> hinggap -> mengangguk 3x ->
   diam sebentar -> terbang pergi. Diulang dengan jeda acak.
   Saat terbang: sprite gambar prosedural (sayap mengepak). Saat hinggap: potongan
   burung asli dari gambar referensi, supaya menyatu sempurna dengan ranting. */
(function () {
  const L = window.LIVING, THREE = window.THREE;
  const PERCH = { x: 1429, y: 238 };              // pusat sprite hinggap (piksel gambar)
  const FEET = { x: 1416, y: 259 };               // titik pijakan kaki (poros anggukan)
  const SPR = { x0: 1384, y0: 190, w: 90, h: 78 };

  const ease = {
    out: t => 1 - Math.pow(1 - t, 3),
    in: t => t * t,
    io: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
  };
  const bez = (a, b, c, d, t) => {
    const u = 1 - t;
    return { x: u*u*u*a.x + 3*u*u*t*b.x + 3*u*t*t*c.x + t*t*t*d.x, y: u*u*u*a.y + 3*u*u*t*b.y + 3*u*t*t*c.y + t*t*t*d.y };
  };

  /* gambar burung terbang (menghadap kiri) di canvas 160x120 */
  function drawFlight(ctx, ph, pitch) {
    ctx.clearRect(0, 0, 160, 120);
    ctx.save(); ctx.translate(80, 62); ctx.rotate(pitch); ctx.translate(-80, -62);
    const flap = Math.sin(ph * Math.PI * 2);
    function wing(back) {
      const sx = 86, sy = 54;
      for (let k = (back ? 1 : 3); k >= 0; k--) {
        const th = (flap + (k * 0.12 - 0.12)) * 1.0 - 0.1;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(-th * (back ? 0.9 : 1));
        ctx.fillStyle = back ? 'rgba(92,56,30,' + (0.9) + ')' : 'rgba(' + (112 - k * 6) + ',' + (68 - k * 3) + ',34,' + (k === 0 ? 1 : 0.22) + ')';
        ctx.beginPath(); ctx.moveTo(-4, 2);
        ctx.quadraticCurveTo(-8, -26, 14, -44); ctx.quadraticCurveTo(26, -38, 30, -20);
        ctx.quadraticCurveTo(26, -8, 16, 4); ctx.closePath(); ctx.fill();
        if (k === 0 && !back) { ctx.strokeStyle = 'rgba(205,150,80,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(4, -6); ctx.quadraticCurveTo(10, -22, 16, -34); ctx.stroke(); }
        ctx.restore();
      }
    }
    wing(true);
    // ekor
    ctx.fillStyle = '#5a3d25'; ctx.beginPath(); ctx.moveTo(104, 60); ctx.lineTo(140, 70); ctx.lineTo(138, 77); ctx.lineTo(104, 70); ctx.closePath(); ctx.fill();
    // badan
    const g = ctx.createLinearGradient(0, 50, 0, 76); g.addColorStop(0, '#8b5428'); g.addColorStop(.5, '#b98d5e'); g.addColorStop(1, '#e4d3b8');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(86, 63, 27, 13, 0.08, 0, Math.PI * 2); ctx.fill();
    // kepala
    ctx.fillStyle = '#d9d2c6'; ctx.beginPath(); ctx.ellipse(60, 57, 11, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9a4f23'; ctx.beginPath(); ctx.ellipse(60, 52, 11, 6.5, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2017'; ctx.beginPath(); ctx.ellipse(55, 57, 4.2, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(49, 58); ctx.lineTo(41, 57.5); ctx.lineTo(49, 55.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2e9d6'; ctx.beginPath(); ctx.arc(58, 55, 1.1, 0, 7); ctx.fill();
    wing(false);
    // kaki dilipat
    ctx.strokeStyle = '#6b5a4a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(84, 74); ctx.lineTo(98, 79); ctx.stroke();
    ctx.restore();
  }

  L.makeBird = function (home) {
    const ps = home.pxScale();
    const root = new THREE.Group(); home.scene.add(root);

    /* sprite hinggap (pivot di kaki) */
    const perchGroup = new THREE.Group();
    const perchMat = new THREE.MeshBasicMaterial({ map: home.tBird, transparent: true, depthWrite: false, opacity: 0 });
    const perch = new THREE.Mesh(new THREE.PlaneGeometry(SPR.w * ps, SPR.h * ps), perchMat);
    perch.position.set((PERCH.x - FEET.x) * ps, -(PERCH.y - FEET.y) * ps, 0);
    perchGroup.add(perch); perchGroup.renderOrder = 6; perch.renderOrder = 6;
    root.add(perchGroup);
    home.place(perchGroup, FEET.x, FEET.y, 0.9, 0.03);

    /* sprite terbang */
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120;
    const cx = cv.getContext('2d'); const ft = new THREE.CanvasTexture(cv); ft.minFilter = THREE.LinearFilter; ft.generateMipmaps = false;
    const flyMat = new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, opacity: 0 });
    const FW = 74;                                   // lebar sprite terbang dalam piksel gambar
    const fly = new THREE.Mesh(new THREE.PlaneGeometry(FW * ps, FW * 0.75 * ps), flyMat);
    fly.renderOrder = 7; fly.position.z = 0.04; root.add(fly);

    const st = { phase: 'wait', t0: 4.0, nods: 0 };
    let nextAt = 5.5;                               // kemunculan pertama
    const IN = { a: { x: 2050, y: 360 }, b: { x: 1790, y: 110 }, c: { x: 1580, y: 300 }, d: { x: PERCH.x + 4, y: PERCH.y - 2 } };
    const OUT = { a: { x: PERCH.x, y: PERCH.y - 4 }, b: { x: 1500, y: 130 }, c: { x: 1640, y: 70 }, d: { x: 1960, y: -80 } };

    function setFly(p, dirLeft, ph, pitch, alpha) {
      fly.position.x = home.px(p.x, p.y).x - (0.9 - 0.4) * home.par.x * home.PW;
      fly.position.y = home.px(p.x, p.y).y - (0.9 - 0.4) * home.par.y * home.PH;
      fly.scale.x = dirLeft ? 1 : -1; flyMat.opacity = alpha;
      drawFlight(cx, ph, dirLeft ? pitch : -pitch); ft.needsUpdate = true;
    }

    return {
      update(t) {
        const e = t - st.t0;
        perchGroup.userData.dy = 0;
        const fade = 1 - home.grade;
        if (st.phase === 'wait') {
          perchMat.opacity = 0; flyMat.opacity = 0;
          if (t >= nextAt && home.grade < 0.2 && home.visible) { st.phase = 'in'; st.t0 = t; }
        } else if (st.phase === 'in') {
          const D = 3.9, u = Math.min(1, e / D), k = ease.out(u);
          const p = bez(IN.a, IN.b, IN.c, IN.d, k);
          const flapRate = 5.5 + (1 - u) * 6 + (u > 0.8 ? 6 : 0);
          setFly(p, true, (e * flapRate) % 1, -0.1 - (u > 0.78 ? (u - 0.78) * 2.2 : 0), fade);
          if (u > 0.55 && !st._c1) { st._c1 = true; if (L.Audio) L.Audio.chirp(3); }
          if (u >= 1) { st.phase = 'land'; st.t0 = t; st._c1 = false; }
        } else if (st.phase === 'land') {
          const u = Math.min(1, e / 0.22);
          setFly({ x: PERCH.x + 4, y: PERCH.y - 2 }, true, (e * 12) % 1, -0.3, (1 - u) * fade);
          perchMat.opacity = u * fade; perchGroup.rotation.z = 0;
          perchGroup.userData.dy = (1 - ease.out(u)) * -2.2 * ps * 6;
          if (u >= 1) { st.phase = 'perch'; st.t0 = t; st.nods = 0; st.pause = 0.7; }
        } else if (st.phase === 'perch') {
          perchMat.opacity = fade; flyMat.opacity = 0;
          // 3 anggukan: tiap siklus 0.9 dtk (turun cepat, naik pelan)
          const T = e - st.pause, cyc = 0.95;
          let n = 0;
          if (T > 0 && T < cyc * 3) { const q = (T % cyc) / cyc; n = q < 0.28 ? ease.io(q / 0.28) : 1 - ease.io((q - 0.28) / 0.72); }
          perchGroup.rotation.z = n * 0.13; perchGroup.scale.set(1, 1 - n * 0.025, 1);
          perchGroup.userData.dy = Math.sin(t * 1.3) * ps * 0.5;
          if (T > cyc * 3 + 0.4 && !st._c2) { st._c2 = true; if (L.Audio) L.Audio.chirp(2, 0.05); }
          if (e > 7.2) { st.phase = 'crouch'; st.t0 = t; st._c2 = false; }
        } else if (st.phase === 'crouch') {
          const u = Math.min(1, e / 0.3);
          perchMat.opacity = fade; perchGroup.rotation.z = -0.08 * Math.sin(u * Math.PI);
          perchGroup.scale.set(1, 1 - 0.05 * Math.sin(u * Math.PI), 1);
          if (u >= 1) { st.phase = 'out'; st.t0 = t; if (L.Audio) L.Audio.chirp(2, 0.06); }
        } else if (st.phase === 'out') {
          const D = 3.2, u = Math.min(1, e / D), k = ease.in(u) * 0.85 + u * 0.15;
          const p = bez(OUT.a, OUT.b, OUT.c, OUT.d, k);
          const a = Math.min(1, e / 0.18);
          perchMat.opacity = (1 - a) * fade; perchGroup.rotation.z = 0; perchGroup.scale.set(1, 1, 1);
          setFly(p, false, (e * 9) % 1, 0.28, a * fade);
          if (u >= 1) { st.phase = 'wait'; nextAt = t + 22 + Math.random() * 16; flyMat.opacity = 0; }
        }
      }
    };
  };
})();
