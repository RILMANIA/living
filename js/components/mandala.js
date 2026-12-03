/* Mandala emas penuh (lingkaran lengkap, simetris, garis halus).
   Dibuat dari rumus -> selalu tajam di ukuran berapa pun.              */
(function () {
  const L = window.LIVING;

  function petal(r0, r1, w, rot, extra) {
    const m = r1 - r0;
    const d = 'M0 ' + (-r0) +
      ' C ' + w + ' ' + (-r0 - m * 0.25) + ' ' + (w * 0.8) + ' ' + (-r1 + m * 0.28) + ' 0 ' + (-r1) +
      ' C ' + (-w * 0.8) + ' ' + (-r1 + m * 0.28) + ' ' + (-w) + ' ' + (-r0 - m * 0.25) + ' 0 ' + (-r0) + 'Z';
    let s = '<g transform="rotate(' + rot + ')"><path d="' + d + '" pathLength="1"/>';
    if (extra === 'vein') s += '<path d="M0 ' + (-r0 - m * 0.12) + ' L0 ' + (-r1 + m * 0.2) + '" pathLength="1"/>';
    if (extra === 'inner') {
      const m2 = m * 0.66, w2 = w * 0.55, a = r0 + m * 0.1;
      s += '<path d="M0 ' + (-a) + ' C ' + w2 + ' ' + (-a - m2 * 0.25) + ' ' + (w2 * 0.8) + ' ' + (-a - m2 * 0.75) + ' 0 ' + (-a - m2) +
           ' C ' + (-w2 * 0.8) + ' ' + (-a - m2 * 0.75) + ' ' + (-w2) + ' ' + (-a - m2 * 0.25) + ' 0 ' + (-a) + 'Z" pathLength="1"/>';
    }
    return s + '</g>';
  }
  function ring(r, dash) { return '<circle r="' + r + '" pathLength="1"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
  function dots(r, n, size, off) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (off || 0);
      s += '<circle class="fill" cx="' + (Math.sin(a) * r).toFixed(2) + '" cy="' + (-Math.cos(a) * r).toFixed(2) + '" r="' + size + '"/>';
    }
    return s;
  }

  L.mandalaSVG = function (id) {
    id = id || 'm';
    let g = '';
    g += ring(116) + ring(113.2) + dots(110, 72, 0.55);
    for (let i = 0; i < 24; i++) g += petal(98, 111, 4.6, i * 15, 'vein');
    for (let i = 0; i < 12; i++) g += petal(66, 97, 11, i * 30 + 15, 'inner');
    g += ring(97) + ring(94.5, '0.006 0.012');
    for (let i = 0; i < 8; i++) g += petal(30, 70, 17, i * 45, 'inner');
    for (let i = 0; i < 8; i++) g += petal(40, 66, 7.5, i * 45 + 22.5, 'vein');
    g += ring(30) + ring(27.5);
    for (let i = 0; i < 16; i++) g += petal(10, 26, 4.8, i * 22.5 + 11.25, 'vein');
    g += ring(10) + dots(18.5, 16, 0.9, 0) + '<circle class="fill" r="3.2"/>';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g += '<circle class="fill" cx="' + (Math.sin(a) * 78).toFixed(2) + '" cy="' + (-Math.cos(a) * 78).toFixed(2) + '" r="1.5"/>';
    }
    return '<svg class="mandala" viewBox="-120 -120 240 240" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#e2b866"/><stop offset=".5" stop-color="#b98536"/><stop offset="1" stop-color="#d9ab55"/></linearGradient></defs>' +
      '<g class="mandala-g" fill="none" stroke="url(#' + id + 'g)" stroke-width="0.85" stroke-linecap="round" stroke-linejoin="round">' + g + '</g></svg>';
  };
})();
