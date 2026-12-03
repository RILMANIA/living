/* Util kecil yang dipakai semua modul */
(function () {
  const L = window.LIVING;
  L.TEX = window.LIVING_TEX;
  L.reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  L.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  L.lerp = (a, b, t) => a + (b - a) * t;
  L.smooth = (a, b, x) => { const t = L.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  L.range = (a, b, x) => L.clamp((x - a) / (b - a), 0, 1);          // 0..1 linear
  L.rand = (a, b) => a + Math.random() * (b - a);
  // pseudo-acak berbenih agar bentuk figur selalu sama
  L.rng = function (seed) { let s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; }; };
  L.webgl = function () {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  };
  L.isMobile = () => Math.min(window.innerWidth, window.innerHeight) < 700 || window.innerWidth < 760;
})();
