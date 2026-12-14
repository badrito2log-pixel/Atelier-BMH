/* Formes comme Excel : rectangles, formes de base, flèches pleines, formes d'équation,
   organigramme, étoiles et bannières, bulles et légendes.
   Chaque forme est décrite dans un carré unité (0 à 1), puis posée à la taille voulue. */
(function (AL) {
  'use strict';
  const C = AL.C;
  const f4 = function (v) { return String(Math.round(v * 10000) / 10000); };
  const r1 = function (v) { return Math.round(v * 10) / 10; };

  /* ---------- Outils de tracé (coordonnées unité) ---------- */
  function P(pts) { return 'M' + pts.map(function (p) { return f4(p[0]) + ' ' + f4(p[1]); }).join(' L') + ' Z '; }
  function E(cx, cy, rx, ry, cw) { const s = cw === false ? 0 : 1; return 'M' + f4(cx - rx) + ' ' + f4(cy) + ' A' + f4(rx) + ' ' + f4(ry) + ' 0 1 ' + s + ' ' + f4(cx + rx) + ' ' + f4(cy) + ' A' + f4(rx) + ' ' + f4(ry) + ' 0 1 ' + s + ' ' + f4(cx - rx) + ' ' + f4(cy) + ' Z '; }
  function mx(pts) { return pts.map(function (p) { return [1 - p[0], p[1]]; }); }
  function my(pts) { return pts.map(function (p) { return [p[0], 1 - p[1]]; }); }
  function sw(pts) { return pts.map(function (p) { return [p[1], p[0]]; }); }
  function fit(pts) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); });
    return pts.map(function (p) { return [(p[0] - a) / (c - a), (p[1] - b) / (d - b)]; });
  }
  function ngon(n) {
    const a0 = n % 2 ? -90 : -90 + 180 / n, out = [];
    for (let i = 0; i < n; i++) { const a = (a0 + i * 360 / n) * Math.PI / 180; out.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]); }
    return fit(out);
  }
  function star(n, ri) {
    const out = [];
    for (let i = 0; i < 2 * n; i++) { const a = (-90 + i * 180 / n) * Math.PI / 180, r = i % 2 ? ri * 0.5 : 0.5; out.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]); }
    return fit(out);
  }
  function burst(outer, inner, jit) {
    const n = outer.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = (-90 + i * 360 / n + (jit ? jit[i] : 0)) * Math.PI / 180, b = (-90 + (i + 0.5) * 360 / n) * Math.PI / 180;
      out.push([0.5 + outer[i] * Math.cos(a), 0.5 + outer[i] * Math.sin(a)]);
      out.push([0.5 + inner[i] * Math.cos(b), 0.5 + inner[i] * Math.sin(b)]);
    }
    return fit(out);
  }
  /* rotation de points autour du centre */
  function rot(pts, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return pts.map(function (p) { const x = p[0] - 0.5, y = p[1] - 0.5; return [0.5 + x * c - y * s, 0.5 + x * s + y * c]; });
  }
  const mf = function (w, h) { const m = Math.min(w, h); return { x: function (v) { return v * m / w; }, y: function (v) { return v * m / h; } }; };
  /* Rectangle à coins : t = type par coin (haut-gauche, haut-droit, bas-droit, bas-gauche) : 0 droit, 'r' arrondi, 's' coupé */
  function corners(w, h, k, tl, tr, br, bl) {
    const m = mf(w, h), rx = m.x(k), ry = m.y(k);
    let d = '';
    d += tl === 'r' ? 'M' + f4(rx) + ' 0' : tl === 's' ? 'M' + f4(rx) + ' 0' : 'M0 0';
    d += ' L' + f4(tr ? 1 - rx : 1) + ' 0';
    if (tr === 'r') d += ' A' + f4(rx) + ' ' + f4(ry) + ' 0 0 1 1 ' + f4(ry); else if (tr === 's') d += ' L1 ' + f4(ry);
    d += ' L1 ' + f4(br ? 1 - ry : 1);
    if (br === 'r') d += ' A' + f4(rx) + ' ' + f4(ry) + ' 0 0 1 ' + f4(1 - rx) + ' 1'; else if (br === 's') d += ' L' + f4(1 - rx) + ' 1';
    d += ' L' + f4(bl ? rx : 0) + ' 1';
    if (bl === 'r') d += ' A' + f4(rx) + ' ' + f4(ry) + ' 0 0 1 0 ' + f4(1 - ry); else if (bl === 's') d += ' L0 ' + f4(1 - ry);
    d += ' L0 ' + f4(tl ? ry : 0);
    if (tl === 'r') d += ' A' + f4(rx) + ' ' + f4(ry) + ' 0 0 1 ' + f4(rx) + ' 0';
    return d + ' Z';
  }

  /* ---------- Catalogue ---------- */
  const X = {};
  function add(key, n, d, o) { X[key] = Object.assign({ n: n, d: d, t: [0.08, 0.08, 0.08, 0.08], w: 160, h: 110 }, o || {}); }
  const SQ = { w: 120, h: 120 };

  /* Rectangles */
  add('x-rrect', 'Rectangle à coins arrondis', function (w, h) { return corners(w, h, 0.16, 'r', 'r', 'r', 'r'); });
  add('x-snip1', 'Rectangle à un coin coupé', function (w, h) { return corners(w, h, 0.18, 0, 's', 0, 0); });
  add('x-snip2s', 'Rectangle à deux coins coupés du même côté', function (w, h) { return corners(w, h, 0.18, 's', 's', 0, 0); });
  add('x-snip2d', 'Rectangle à deux coins coupés en diagonale', function (w, h) { return corners(w, h, 0.18, 's', 0, 's', 0); });
  add('x-sniprnd', 'Rectangle à un coin coupé et arrondi', function (w, h) { return corners(w, h, 0.18, 'r', 's', 0, 0); });
  add('x-round1', 'Rectangle à un coin arrondi', function (w, h) { return corners(w, h, 0.2, 0, 'r', 0, 0); });
  add('x-round2s', 'Rectangle à deux coins arrondis du même côté', function (w, h) { return corners(w, h, 0.2, 'r', 'r', 0, 0); });
  add('x-round2d', 'Rectangle à deux coins arrondis en diagonale', function (w, h) { return corners(w, h, 0.2, 'r', 0, 'r', 0); });

  /* Formes de base */
  add('x-rtri', 'Triangle rectangle', P([[0, 0], [1, 1], [0, 1]]), { t: [0.06, 0.5, 0.5, 0.04], w: 140, h: 120 });
  add('x-trap', 'Trapèze', P([[0.2, 0], [0.8, 0], [1, 1], [0, 1]]), { t: [0.2, 0.08, 0.2, 0.06] });
  add('x-penta', 'Pentagone régulier', P(ngon(5)), Object.assign({ t: [0.2, 0.25, 0.2, 0.1] }, SQ));
  add('x-hepta', 'Heptagone', P(ngon(7)), Object.assign({ t: [0.16, 0.18, 0.16, 0.12] }, SQ));
  add('x-octa', 'Octogone', P(ngon(8)), Object.assign({ t: [0.14, 0.14, 0.14, 0.14] }, SQ));
  add('x-deca', 'Décagone', P(ngon(10)), Object.assign({ t: [0.12, 0.12, 0.12, 0.12] }, SQ));
  add('x-dodeca', 'Dodécagone', P(ngon(12)), Object.assign({ t: [0.1, 0.1, 0.1, 0.1] }, SQ));
  add('x-pie', 'Secteur', 'M0.5 0.5 L1 0.5 A0.5 0.5 0 1 1 0.5 0 Z', Object.assign({ t: [0.18, 0.45, 0.2, 0.15] }, SQ));
  add('x-chord', 'Corde', 'M0.962 0.691 A0.5 0.5 0 1 1 0.309 0.038 Z', Object.assign({ t: [0.15, 0.3, 0.25, 0.15] }, SQ));
  add('x-tear', 'Larme', 'M0.5 0 L1 0 L1 0.5 A0.5 0.5 0 1 1 0.5 0 Z', Object.assign({ t: [0.15, 0.15, 0.15, 0.15] }, SQ));
  add('x-frame', 'Cadre', function (w, h) { const m = mf(w, h), a = m.x(0.12), b = m.y(0.12); return P([[0, 0], [1, 0], [1, 1], [0, 1]]) + P([[a, b], [a, 1 - b], [1 - a, 1 - b], [1 - a, b]]); }, { t: [0.14, 0.14, 0.14, 0.14] });
  add('x-halfframe', 'Demi-cadre', function (w, h) { const m = mf(w, h), a = m.x(0.2), b = m.y(0.2); return P([[0, 0], [1, 0], [1 - a * 0.6, b], [a, b], [a, 1 - b * 0.6], [0, 1]]); }, Object.assign({ t: [0.25, 0.25, 0.05, 0.05] }, SQ));
  add('x-corner', 'Forme en L', function (w, h) { const m = mf(w, h), a = m.x(0.42), b = m.y(0.42); return P([[0, 0], [a, 0], [a, 1 - b], [1, 1 - b], [1, 1], [0, 1]]); }, Object.assign({ t: [0.02, 0.6, 0.02, 0.02] }, SQ));
  add('x-diagstripe', 'Bande diagonale', P([[0, 1], [0, 0.5], [0.5, 0], [1, 0]]), Object.assign({ t: [0.05, 0.1, 0.5, 0.5] }, SQ));
  add('x-cross', 'Croix', function (w, h) { const m = mf(w, h), a = m.x(0.27), b = m.y(0.27); return P([[a, 0], [1 - a, 0], [1 - a, b], [1, b], [1, 1 - b], [1 - a, 1 - b], [1 - a, 1], [a, 1], [a, 1 - b], [0, 1 - b], [0, b], [a, b]]); }, Object.assign({ t: [0.27, 0.27, 0.27, 0.27] }, SQ));
  add('x-plaque', 'Plaque', function (w, h) { const m = mf(w, h), a = m.x(0.16), b = m.y(0.16); return 'M0 ' + f4(b) + ' A' + f4(a) + ' ' + f4(b) + ' 0 0 0 ' + f4(a) + ' 0 L' + f4(1 - a) + ' 0 A' + f4(a) + ' ' + f4(b) + ' 0 0 0 1 ' + f4(b) + ' L1 ' + f4(1 - b) + ' A' + f4(a) + ' ' + f4(b) + ' 0 0 0 ' + f4(1 - a) + ' 1 L' + f4(a) + ' 1 A' + f4(a) + ' ' + f4(b) + ' 0 0 0 0 ' + f4(1 - b) + ' Z'; }, { t: [0.12, 0.12, 0.12, 0.12] });
  add('x-can', 'Cylindre', function (w, h) { const e = Math.min(0.2, 0.25 * w / h); return 'M0 ' + f4(e) + ' A0.5 ' + f4(e) + ' 0 0 1 1 ' + f4(e) + ' L1 ' + f4(1 - e) + ' A0.5 ' + f4(e) + ' 0 0 1 0 ' + f4(1 - e) + ' Z M1 ' + f4(e) + ' A0.5 ' + f4(e) + ' 0 0 1 0 ' + f4(e); }, { t: function (w, h) { const e = Math.min(0.2, 0.25 * w / h); return [0.04, 2 * e, 0.04, e]; }, w: 120, h: 150 });
  add('x-cube', 'Cube', function (w, h) { const m = mf(w, h), a = m.x(0.25), b = m.y(0.25); return P([[0, b], [a, 0], [1, 0], [1, 1 - b], [1 - a, 1], [0, 1]]) + 'M0 ' + f4(b) + ' L' + f4(1 - a) + ' ' + f4(b) + ' M' + f4(1 - a) + ' ' + f4(b) + ' L1 0 M' + f4(1 - a) + ' ' + f4(b) + ' L' + f4(1 - a) + ' 1'; }, { t: function (w, h) { const m = mf(w, h); return [0.02, m.y(0.25), m.x(0.25), 0.02]; }, w: 140, h: 130 });
  add('x-bevel', 'Biseau', function (w, h) { const m = mf(w, h), a = m.x(0.12), b = m.y(0.12); return P([[0, 0], [1, 0], [1, 1], [0, 1]]) + P([[a, b], [1 - a, b], [1 - a, 1 - b], [a, 1 - b]]) + 'M0 0 L' + f4(a) + ' ' + f4(b) + ' M1 0 L' + f4(1 - a) + ' ' + f4(b) + ' M1 1 L' + f4(1 - a) + ' ' + f4(1 - b) + ' M0 1 L' + f4(a) + ' ' + f4(1 - b); }, { t: [0.13, 0.13, 0.13, 0.13] });
  add('x-donut', 'Anneau', E(0.5, 0.5, 0.5, 0.5) + E(0.5, 0.5, 0.26, 0.26, false), Object.assign({ t: [0.3, 0.3, 0.3, 0.3] }, SQ));
  add('x-noentry', 'Interdiction', function () {
    const t = 0.15, ri = 0.5 - t, hw = t / 2, u = [Math.SQRT1_2, Math.SQRT1_2], n = [-Math.SQRT1_2, Math.SQRT1_2], L = Math.sqrt(ri * ri - hw * hw) + 0.02;
    const q = function (a, b) { return [0.5 + a * L * u[0] + b * hw * n[0], 0.5 + a * L * u[1] + b * hw * n[1]]; };
    return E(0.5, 0.5, 0.5, 0.5) + E(0.5, 0.5, ri, ri, false) + P([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)]);
  }, Object.assign({ t: [0.3, 0.3, 0.3, 0.3] }, SQ));
  add('x-blockarc', 'Arc plein', 'M0 0.5 A0.5 0.5 0 0 1 1 0.5 L0.75 0.5 A0.25 0.25 0 0 0 0.25 0.5 Z', Object.assign({ t: [0.2, 0.05, 0.2, 0.55] }, SQ));
  add('x-folded', 'Coin plié', function (w, h) { const m = mf(w, h), a = m.x(0.18), b = m.y(0.18); return P([[0, 0], [1, 0], [1, 1 - b], [1 - a, 1], [0, 1]]) + 'M1 ' + f4(1 - b) + ' L' + f4(1 - a * 0.8) + ' ' + f4(1 - b * 0.8) + ' M' + f4(1 - a * 0.8) + ' ' + f4(1 - b * 0.8) + ' L' + f4(1 - a) + ' 1'; }, { t: [0.06, 0.06, 0.06, 0.18] });
  add('x-smiley', 'Visage souriant', E(0.5, 0.5, 0.5, 0.5) + E(0.33, 0.37, 0.06, 0.06) + E(0.67, 0.37, 0.06, 0.06) + 'M0.27 0.64 Q0.5 0.86 0.73 0.64', Object.assign({ t: [0.2, 0.2, 0.2, 0.2] }, SQ));
  add('x-heart', 'Cœur', 'M0.5 0.27 C0.5 0.02 0 0.02 0 0.33 C0 0.62 0.3 0.78 0.5 1 C0.7 0.78 1 0.62 1 0.33 C1 0.02 0.5 0.02 0.5 0.27 Z', Object.assign({ t: [0.2, 0.22, 0.2, 0.3] }, SQ));
  add('x-lightning', 'Éclair', P([[0.39, 0], [0.62, 0.3], [0.53, 0.34], [0.78, 0.58], [0.69, 0.62], [1, 1], [0.42, 0.69], [0.52, 0.64], [0.2, 0.46], [0.3, 0.41], [0, 0.22]]), Object.assign({ t: [0.3, 0.35, 0.3, 0.35] }, SQ));
  add('x-sun', 'Soleil', function () {
    let d = E(0.5, 0.5, 0.25, 0.25);
    for (let i = 0; i < 8; i++) {
      const a = i * 45 * Math.PI / 180, b = 10 * Math.PI / 180, p = function (r, t) { return [0.5 + r * Math.cos(t), 0.5 + r * Math.sin(t)]; };
      d += P([p(0.5, a), p(0.32, a + b), p(0.32, a - b)]);
    }
    return d;
  }, Object.assign({ t: [0.32, 0.32, 0.32, 0.32] }, SQ));
  add('x-moon', 'Lune', 'M1 0 A1 0.5 0 0 0 1 1 A0.5 0.5 0 0 1 1 0 Z', { t: [0.06, 0.3, 0.55, 0.3], w: 90, h: 140 });
  add('x-cloud', 'Nuage', 'M0.1904 0.8024 A0.1646 0.2014 0 0 1 0.142 0.3996 A0.2033 0.2488 0 0 1 0.4228 0.0916 A0.1936 0.2369 0 0 1 0.752 0.139 A0.1743 0.2132 0 0 1 0.8972 0.5299 A0.1646 0.2014 0 0 1 0.7713 0.8853 A0.1936 0.2369 0 0 1 0.4809 0.9446 A0.1839 0.2251 0 0 1 0.1904 0.8024 Z', { t: [0.18, 0.25, 0.15, 0.2] });
  add('x-arc', 'Arc', 'M0 0.5 A0.5 0.5 0 0 1 1 0.5', Object.assign({ line: 1 }, SQ));
  add('x-dbracket', 'Double crochet', function (w, h) { const m = mf(w, h), a = m.x(0.15), b = m.y(0.15); return 'M' + f4(a) + ' 0 A' + f4(a) + ' ' + f4(b) + ' 0 0 0 0 ' + f4(b) + ' L0 ' + f4(1 - b) + ' A' + f4(a) + ' ' + f4(b) + ' 0 0 0 ' + f4(a) + ' 1 M' + f4(1 - a) + ' 0 A' + f4(a) + ' ' + f4(b) + ' 0 0 1 1 ' + f4(b) + ' L1 ' + f4(1 - b) + ' A' + f4(a) + ' ' + f4(b) + ' 0 0 1 ' + f4(1 - a) + ' 1'; }, { line: 1, t: [0.1, 0.06, 0.1, 0.06], w: 180, h: 90 });
  add('x-dbrace', 'Double accolade', 'M0.12 0 Q0.06 0 0.06 0.1 L0.06 0.4 Q0.06 0.5 0 0.5 Q0.06 0.5 0.06 0.6 L0.06 0.9 Q0.06 1 0.12 1 M0.88 0 Q0.94 0 0.94 0.1 L0.94 0.4 Q0.94 0.5 1 0.5 Q0.94 0.5 0.94 0.6 L0.94 0.9 Q0.94 1 0.88 1', { line: 1, t: [0.1, 0.06, 0.1, 0.06], w: 180, h: 90 });
  add('x-lbracket', 'Crochet ouvrant', 'M1 0 Q0 0 0 0.1 L0 0.9 Q0 1 1 1', { line: 1, w: 30, h: 140 });
  add('x-rbracket', 'Crochet fermant', 'M0 0 Q1 0 1 0.1 L1 0.9 Q1 1 0 1', { line: 1, w: 30, h: 140 });
  add('x-lbrace', 'Accolade ouvrante', 'M1 0 Q0.5 0 0.5 0.08 L0.5 0.42 Q0.5 0.5 0 0.5 Q0.5 0.5 0.5 0.58 L0.5 0.92 Q0.5 1 1 1', { line: 1, w: 40, h: 140 });
  add('x-rbrace', 'Accolade fermante', 'M0 0 Q0.5 0 0.5 0.08 L0.5 0.42 Q0.5 0.5 1 0.5 Q0.5 0.5 0.5 0.58 L0.5 0.92 Q0.5 1 0 1', { line: 1, w: 40, h: 140 });

  /* Flèches pleines */
  const H = function (w, h, k) { return Math.min(k || 0.5, 0.5 * h / w); };
  const V = function (w, h, k) { return Math.min(k || 0.5, 0.5 * w / h); };
  const LR = { t: [0.05, 0.25, 0.05, 0.25], w: 180, h: 80 }, UD = { t: [0.25, 0.05, 0.25, 0.05], w: 80, h: 180 };
  add('x-arrowL', 'Flèche gauche', function (w, h) { const k = H(w, h); return P([[1, 0.25], [k, 0.25], [k, 0], [0, 0.5], [k, 1], [k, 0.75], [1, 0.75]]); }, { t: [0.25, 0.25, 0.02, 0.25], w: 160, h: 80 });
  add('x-arrowU', 'Flèche haut', function (w, h) { const k = V(w, h); return P([[0.25, 1], [0.25, k], [0, k], [0.5, 0], [1, k], [0.75, k], [0.75, 1]]); }, { t: [0.25, 0.3, 0.25, 0.02], w: 80, h: 160 });
  add('x-arrowD', 'Flèche bas', function (w, h) { const k = V(w, h); return P(my([[0.25, 1], [0.25, k], [0, k], [0.5, 0], [1, k], [0.75, k], [0.75, 1]])); }, { t: [0.25, 0.02, 0.25, 0.3], w: 80, h: 160 });
  add('x-arrowLR', 'Flèche gauche-droite', function (w, h) { const k = H(w, h, 0.35); return P([[0, 0.5], [k, 0], [k, 0.25], [1 - k, 0.25], [1 - k, 0], [1, 0.5], [1 - k, 1], [1 - k, 0.75], [k, 0.75], [k, 1]]); }, LR);
  add('x-arrowUD', 'Flèche haut-bas', function (w, h) { const k = V(w, h, 0.35); return P(sw([[0, 0.5], [k, 0], [k, 0.25], [1 - k, 0.25], [1 - k, 0], [1, 0.5], [1 - k, 1], [1 - k, 0.75], [k, 0.75], [k, 1]])); }, UD);
  const Q4 = function (q, hw, s) {
    return [[0.5, 0], [0.5 + hw, q], [0.5 + s, q], [0.5 + s, 0.5 - s], [1 - q, 0.5 - s], [1 - q, 0.5 - hw], [1, 0.5], [1 - q, 0.5 + hw], [1 - q, 0.5 + s], [0.5 + s, 0.5 + s], [0.5 + s, 1 - q], [0.5 + hw, 1 - q], [0.5, 1],
      [0.5 - hw, 1 - q], [0.5 - s, 1 - q], [0.5 - s, 0.5 + s], [q, 0.5 + s], [q, 0.5 + hw], [0, 0.5], [q, 0.5 - hw], [q, 0.5 - s], [0.5 - s, 0.5 - s], [0.5 - s, q], [0.5 - hw, q]];
  };
  add('x-arrow4', 'Flèche à quatre pointes', P(Q4(0.22, 0.17, 0.08)), Object.assign({ t: [0.4, 0.4, 0.4, 0.4] }, { w: 140, h: 140 }));
  add('x-arrowLRU', 'Flèche gauche-droite-haut', P([[0.5, 0], [0.67, 0.22], [0.58, 0.22], [0.58, 0.64], [0.78, 0.64], [0.78, 0.55], [1, 0.72], [0.78, 0.89], [0.78, 0.8], [0.22, 0.8], [0.22, 0.89], [0, 0.72], [0.22, 0.55], [0.22, 0.64], [0.42, 0.64], [0.42, 0.22], [0.33, 0.22]]), { t: [0.25, 0.62, 0.25, 0.18], w: 150, h: 130 });
  add('x-bent', 'Flèche en angle', P([[0, 1], [0, 0.125], [0.75, 0.125], [0.75, 0], [1, 0.25], [0.75, 0.5], [0.75, 0.375], [0.25, 0.375], [0.25, 1]]), Object.assign({ t: [0.02, 0.12, 0.25, 0.62] }, SQ));
  add('x-uturn', 'Flèche demi-tour', 'M0 1 L0 0.4 A0.4 0.4 0 0 1 0.8 0.4 L0.8 0.6 L1 0.6 L0.7 1 L0.4 0.6 L0.6 0.6 L0.6 0.4 A0.2 0.2 0 0 0 0.2 0.4 L0.2 1 Z', Object.assign({ t: [0.2, 0.05, 0.2, 0.6] }, SQ));
  add('x-leftup', 'Flèche gauche-haut', P([[0.8, 0], [1, 0.25], [0.9, 0.25], [0.9, 0.9], [0.25, 0.9], [0.25, 1], [0, 0.8], [0.25, 0.6], [0.25, 0.7], [0.7, 0.7], [0.7, 0.25], [0.6, 0.25]]), Object.assign({ t: [0.1, 0.1, 0.35, 0.35] }, SQ));
  add('x-bentup', 'Flèche angle droit vers le haut', P([[0, 0.75], [0.7, 0.75], [0.7, 0.3], [0.6, 0.3], [0.8, 0], [1, 0.3], [0.9, 0.3], [0.9, 1], [0, 1]]), Object.assign({ t: [0.02, 0.75, 0.3, 0.02] }, SQ));
  add('x-striped', 'Flèche rayée vers la droite', function (w, h) { const k = H(w, h); return P([[0, 0.25], [0.05, 0.25], [0.05, 0.75], [0, 0.75]]) + P([[0.09, 0.25], [0.16, 0.25], [0.16, 0.75], [0.09, 0.75]]) + P([[0.2, 0.25], [1 - k, 0.25], [1 - k, 0], [1, 0.5], [1 - k, 1], [1 - k, 0.75], [0.2, 0.75]]); }, { t: [0.2, 0.25, 0.25, 0.25], w: 180, h: 80 });
  add('x-notched', 'Flèche à encoche vers la droite', function (w, h) { const k = H(w, h), n = Math.min(0.2, 0.25 * h / w); return P([[0, 0.25], [1 - k, 0.25], [1 - k, 0], [1, 0.5], [1 - k, 1], [1 - k, 0.75], [0, 0.75], [n, 0.5]]); }, { t: [0.12, 0.25, 0.25, 0.25], w: 180, h: 80 });
  add('x-pentarrow', 'Pentagone (flèche)', function (w, h) { const k = H(w, h); return P([[0, 0], [1 - k, 0], [1, 0.5], [1 - k, 1], [0, 1]]); }, { t: function (w, h) { return [0.03, 0.05, H(w, h), 0.05]; }, w: 180, h: 80 });
  add('x-chevron', 'Chevron', function (w, h) { const k = H(w, h); return P([[0, 0], [1 - k, 0], [1, 0.5], [1 - k, 1], [0, 1], [k, 0.5]]); }, { t: function (w, h) { const k = H(w, h); return [k, 0.05, k, 0.05]; }, w: 180, h: 80 });
  const CR = [[0, 0], [0.65, 0], [0.65, 0.3], [0.85, 0.3], [0.85, 0.15], [1, 0.5], [0.85, 0.85], [0.85, 0.7], [0.65, 0.7], [0.65, 1], [0, 1]];
  add('x-callR', 'Légende : flèche droite', P(CR), { t: [0.03, 0.05, 0.37, 0.05], w: 200, h: 110 });
  add('x-callL', 'Légende : flèche gauche', P(mx(CR)), { t: [0.37, 0.05, 0.03, 0.05], w: 200, h: 110 });
  add('x-callD', 'Légende : flèche bas', P(sw(CR)), { t: [0.05, 0.03, 0.05, 0.37], w: 130, h: 170 });
  add('x-callU', 'Légende : flèche haut', P(my(sw(CR))), { t: [0.05, 0.37, 0.05, 0.03], w: 130, h: 170 });
  add('x-callLR', 'Légende : flèche gauche-droite', P([[0.25, 0], [0.75, 0], [0.75, 0.3], [0.87, 0.3], [0.87, 0.15], [1, 0.5], [0.87, 0.85], [0.87, 0.7], [0.75, 0.7], [0.75, 1], [0.25, 1], [0.25, 0.7], [0.13, 0.7], [0.13, 0.85], [0, 0.5], [0.13, 0.15], [0.13, 0.3], [0.25, 0.3]]), { t: [0.26, 0.05, 0.26, 0.05], w: 240, h: 110 });
  add('x-call4', 'Légende : flèche à quatre pointes', P((function () {
    const B = 0.2, s = 0.06, hw = 0.12, q = 0.12, c = 0.5;
    return [[c, 0], [c + hw, q], [c + s, q], [c + s, c - B], [c + B, c - B], [c + B, c - s], [1 - q, c - s], [1 - q, c - hw], [1, c], [1 - q, c + hw], [1 - q, c + s], [c + B, c + s], [c + B, c + B], [c + s, c + B], [c + s, 1 - q], [c + hw, 1 - q], [c, 1],
      [c - hw, 1 - q], [c - s, 1 - q], [c - s, c + B], [c - B, c + B], [c - B, c + s], [q, c + s], [q, c + hw], [0, c], [q, c - hw], [q, c - s], [c - B, c - s], [c - B, c - B], [c - s, c - B], [c - s, q], [c - hw, q]];
  })()), { t: [0.3, 0.3, 0.3, 0.3], w: 170, h: 170 });
  add('x-circ', 'Flèche circulaire', 'M0.05 0.62 A0.45 0.62 0 0 1 0.95 0.62 L1 0.62 L0.85 1 L0.7 0.62 L0.75 0.62 A0.25 0.344 0 0 0 0.25 0.62 Z', Object.assign({ t: [0.28, 0.4, 0.28, 0.1] }, SQ));

  /* Formes d'équation */
  const MP = (function () { const s = 0.12, g = 0.1; return [[0.5 - s, g], [0.5 + s, g], [0.5 + s, 0.5 - s], [1 - g, 0.5 - s], [1 - g, 0.5 + s], [0.5 + s, 0.5 + s], [0.5 + s, 1 - g], [0.5 - s, 1 - g], [0.5 - s, 0.5 + s], [g, 0.5 + s], [g, 0.5 - s], [0.5 - s, 0.5 - s]]; })();
  add('x-mplus', 'Plus', P(MP), Object.assign({ t: [0.35, 0.35, 0.35, 0.35] }, SQ));
  add('x-mminus', 'Moins', P([[0.1, 0.38], [0.9, 0.38], [0.9, 0.62], [0.1, 0.62]]), { t: [0.1, 0.38, 0.1, 0.38], w: 140, h: 100 });
  add('x-mmult', 'Multiplier', P(rot(MP, 45)), Object.assign({ t: [0.35, 0.35, 0.35, 0.35] }, SQ));
  add('x-mdiv', 'Diviser', P([[0.1, 0.4], [0.9, 0.4], [0.9, 0.6], [0.1, 0.6]]) + E(0.5, 0.2, 0.1, 0.1) + E(0.5, 0.8, 0.1, 0.1), Object.assign({ t: [0.1, 0.4, 0.1, 0.4] }, SQ));
  add('x-mequal', 'Égal', P([[0.1, 0.22], [0.9, 0.22], [0.9, 0.42], [0.1, 0.42]]) + P([[0.1, 0.58], [0.9, 0.58], [0.9, 0.78], [0.1, 0.78]]), { t: [0.1, 0.3, 0.1, 0.3], w: 140, h: 100 });
  add('x-mnoteq', 'Différent', P([[0.1, 0.22], [0.9, 0.22], [0.9, 0.42], [0.1, 0.42]]) + P([[0.1, 0.58], [0.9, 0.58], [0.9, 0.78], [0.1, 0.78]]) + P([[0.6, 0.02], [0.72, 0.02], [0.4, 0.98], [0.28, 0.98]]), { t: [0.1, 0.3, 0.1, 0.3], w: 140, h: 100 });

  /* Organigramme */
  add('x-fproc', 'Organigramme : processus', P([[0, 0], [1, 0], [1, 1], [0, 1]]), { t: [0.04, 0.04, 0.04, 0.04], w: 160, h: 90 });
  add('x-fpredef', 'Organigramme : processus prédéfini', P([[0, 0], [1, 0], [1, 1], [0, 1]]) + 'M0.1 0 L0.1 1 M0.9 0 L0.9 1', { t: [0.12, 0.04, 0.12, 0.04], w: 160, h: 90 });
  add('x-fintern', 'Organigramme : stockage interne', P([[0, 0], [1, 0], [1, 1], [0, 1]]) + 'M0.15 0 L0.15 1 M0 0.2 L1 0.2', { t: [0.17, 0.22, 0.03, 0.03], w: 140, h: 110 });
  add('x-fdoc', 'Organigramme : document', 'M0 0 L1 0 L1 0.8 C0.8 0.68 0.6 0.72 0.5 0.82 C0.4 0.92 0.2 0.96 0 0.86 Z', { t: [0.04, 0.04, 0.04, 0.2], w: 160, h: 100 });
  add('x-fmdoc', 'Organigramme : multidocument', 'M0 0.2 L0.8 0.2 L0.8 0.84 C0.64 0.75 0.48 0.78 0.4 0.86 C0.32 0.94 0.16 0.97 0 0.89 Z M0.1 0.2 L0.1 0.1 L0.9 0.1 L0.9 0.76 L0.8 0.76 M0.2 0.1 L0.2 0 L1 0 L1 0.66 L0.9 0.66', { t: [0.03, 0.24, 0.22, 0.18], w: 170, h: 110 });
  add('x-fmanin', 'Organigramme : entrée manuelle', P([[0, 0.25], [1, 0], [1, 1], [0, 1]]), { t: [0.04, 0.27, 0.04, 0.04], w: 160, h: 90 });
  add('x-fmanop', 'Organigramme : opération manuelle', P([[0, 0], [1, 0], [0.8, 1], [0.2, 1]]), { t: [0.2, 0.04, 0.2, 0.04], w: 160, h: 90 });
  add('x-fconn', 'Organigramme : connecteur', E(0.5, 0.5, 0.5, 0.5), { t: [0.15, 0.15, 0.15, 0.15], w: 60, h: 60 });
  add('x-foffpage', 'Organigramme : connecteur page suivante', P([[0, 0], [1, 0], [1, 0.8], [0.5, 1], [0, 0.8]]), { t: [0.06, 0.06, 0.06, 0.22], w: 80, h: 80 });
  add('x-fcard', 'Organigramme : carte', P([[0.2, 0], [1, 0], [1, 1], [0, 1], [0, 0.2]]), { t: [0.1, 0.1, 0.04, 0.04], w: 160, h: 90 });
  add('x-ftape', 'Organigramme : bande perforée', 'M0 0.1 Q0.25 0.3 0.5 0.1 T1 0.1 L1 0.9 Q0.75 0.7 0.5 0.9 T0 0.9 Z', { t: [0.04, 0.22, 0.04, 0.22], w: 160, h: 100 });
  add('x-fsum', 'Organigramme : jonction de sommaire', E(0.5, 0.5, 0.5, 0.5) + 'M0.146 0.146 L0.854 0.854 M0.854 0.146 L0.146 0.854', { t: [0.2, 0.2, 0.2, 0.2], w: 70, h: 70 });
  add('x-for', 'Organigramme : ou', E(0.5, 0.5, 0.5, 0.5) + 'M0.5 0 L0.5 1 M0 0.5 L1 0.5', { t: [0.2, 0.2, 0.2, 0.2], w: 70, h: 70 });
  add('x-fcollate', 'Organigramme : classement', 'M0 0 L1 0 L0 1 L1 1 Z', { t: [0.3, 0.05, 0.3, 0.55], w: 80, h: 100 });
  add('x-fsort', 'Organigramme : tri', P([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]]) + 'M0 0.5 L1 0.5', { t: [0.25, 0.25, 0.25, 0.25], w: 80, h: 100 });
  add('x-fextract', 'Organigramme : extraire', P([[0.5, 0], [1, 1], [0, 1]]), { t: [0.25, 0.45, 0.25, 0.04], w: 100, h: 90 });
  add('x-fmerge', 'Organigramme : fusionner', P([[0, 0], [1, 0], [0.5, 1]]), { t: [0.25, 0.04, 0.25, 0.45], w: 100, h: 90 });
  add('x-fstored', 'Organigramme : données stockées', 'M0.17 0 L1 0 A0.17 0.5 0 0 0 1 1 L0.17 1 A0.17 0.5 0 0 1 0.17 0 Z', { t: [0.17, 0.04, 0.17, 0.04], w: 160, h: 90 });
  add('x-fdelay', 'Organigramme : délai', 'M0 0 L0.5 0 A0.5 0.5 0 0 1 0.5 1 L0 1 Z', { t: [0.04, 0.08, 0.15, 0.08], w: 140, h: 90 });
  add('x-fseq', 'Organigramme : stockage à accès séquentiel', E(0.5, 0.5, 0.5, 0.5) + 'M0.5 1 L1 1', { t: [0.15, 0.15, 0.15, 0.15], w: 100, h: 100 });
  add('x-fdirect', 'Organigramme : stockage à accès direct', function (w, h) { const e = Math.min(0.2, 0.25 * h / w); return 'M' + f4(e) + ' 0 L' + f4(1 - e) + ' 0 A' + f4(e) + ' 0.5 0 0 1 ' + f4(1 - e) + ' 1 L' + f4(e) + ' 1 A' + f4(e) + ' 0.5 0 0 1 ' + f4(e) + ' 0 Z M' + f4(1 - e) + ' 1 A' + f4(e) + ' 0.5 0 0 1 ' + f4(1 - e) + ' 0'; }, { t: function (w, h) { const e = Math.min(0.2, 0.25 * h / w); return [e, 0.04, 2 * e, 0.04]; }, w: 170, h: 90 });
  add('x-fdisplay', 'Organigramme : affichage', 'M0.17 0 L0.83 0 A0.17 0.5 0 0 1 0.83 1 L0.17 1 L0 0.5 Z', { t: [0.17, 0.04, 0.17, 0.04], w: 160, h: 90 });

  /* Étoiles et bannières */
  [[4, 0.38], [5, 0.42], [6, 0.55], [7, 0.6], [8, 0.66], [10, 0.7], [12, 0.74], [16, 0.78], [24, 0.8], [32, 0.82]].forEach(function (s) {
    const ins = Math.max(0.12, (1 - s[1] * 0.72) / 2);
    add('x-star' + s[0], 'Étoile à ' + s[0] + ' branches', P(star(s[0], s[1])), Object.assign({ t: [ins, ins, ins, ins] }, SQ));
  });
  add('x-expl1', 'Explosion 1', P(burst([0.5, 0.42, 0.48, 0.38, 0.5, 0.44, 0.47, 0.4, 0.5, 0.43, 0.46, 0.39, 0.49, 0.41, 0.45, 0.4], [0.3, 0.28, 0.31, 0.27, 0.3, 0.29, 0.3, 0.27, 0.31, 0.28, 0.3, 0.27, 0.3, 0.29, 0.31, 0.28])), { t: [0.27, 0.27, 0.27, 0.27], w: 150, h: 130 });
  add('x-expl2', 'Explosion 2', P(burst([0.5, 0.36, 0.47, 0.4, 0.5, 0.33, 0.45, 0.42, 0.49, 0.35, 0.46, 0.38], [0.27, 0.22, 0.28, 0.24, 0.26, 0.21, 0.29, 0.23, 0.27, 0.22, 0.28, 0.24], [0, 6, -5, 8, 3, -7, 5, -4, 7, -6, 4, -3])), { t: [0.3, 0.3, 0.3, 0.3], w: 150, h: 130 });
  const RB = [[0.15, 0], [0.85, 0], [0.85, 0.75], [0.15, 0.75]], RL = [[0.15, 0.25], [0, 0.25], [0.08, 0.625], [0, 1], [0.25, 1], [0.25, 0.75], [0.15, 0.75]];
  add('x-ribbonU', 'Ruban vers le haut', P(RB) + P(RL) + P(mx(RL)), { t: [0.17, 0.05, 0.17, 0.3], w: 220, h: 90 });
  add('x-ribbonD', 'Ruban vers le bas', P(my(RB)) + P(my(RL)) + P(my(mx(RL))), { t: [0.17, 0.3, 0.17, 0.05], w: 220, h: 90 });
  add('x-wave', 'Vague', 'M0 0.12 C0.33 -0.12 0.67 0.36 1 0.12 L1 0.88 C0.67 1.12 0.33 0.64 0 0.88 Z', { t: [0.03, 0.22, 0.03, 0.22], w: 180, h: 100 });
  add('x-dwave', 'Double vague', 'M0 0.12 C0.17 -0.08 0.33 0.32 0.5 0.12 S0.83 0.32 1 0.12 L1 0.88 C0.83 1.08 0.67 0.68 0.5 0.88 S0.17 0.68 0 0.88 Z', { t: [0.03, 0.22, 0.03, 0.22], w: 180, h: 100 });

  /* Bulles et légendes */
  add('x-crect', 'Bulle rectangulaire', P([[0, 0], [1, 0], [1, 0.75], [0.3, 0.75], [0.1, 1], [0.15, 0.75], [0, 0.75]]), { t: [0.04, 0.05, 0.04, 0.28], w: 200, h: 130 });
  add('x-crrect', 'Bulle rectangle arrondi', function (w, h) { const m = mf(w, h), a = m.x(0.12), b = m.y(0.12) * 0.75; return 'M' + f4(a) + ' 0 L' + f4(1 - a) + ' 0 A' + f4(a) + ' ' + f4(b) + ' 0 0 1 1 ' + f4(b) + ' L1 ' + f4(0.75 - b) + ' A' + f4(a) + ' ' + f4(b) + ' 0 0 1 ' + f4(1 - a) + ' 0.75 L0.3 0.75 L0.1 1 L0.15 0.75 L' + f4(a) + ' 0.75 A' + f4(a) + ' ' + f4(b) + ' 0 0 1 0 ' + f4(0.75 - b) + ' L0 ' + f4(b) + ' A' + f4(a) + ' ' + f4(b) + ' 0 0 1 ' + f4(a) + ' 0 Z'; }, { t: [0.05, 0.05, 0.05, 0.28], w: 200, h: 130 });
  add('x-coval', 'Bulle ovale', 'M0.371 0.786 A0.5 0.4 0 1 0 0.213 0.728 L0.12 1 Z', { t: [0.16, 0.12, 0.16, 0.3], w: 200, h: 140 });
  add('x-ccloud', 'Bulle pensées : nuage', 'M0.172 0.5923 A0.144 0.1304 0 0 1 0.1205 0.3314 A0.1748 0.1584 0 0 1 0.4188 0.1451 A0.1646 0.1491 0 0 1 0.7685 0.173 A0.144 0.1304 0 0 1 0.9228 0.4152 A0.1337 0.1211 0 0 1 0.7891 0.6389 A0.1646 0.1491 0 0 1 0.4805 0.6761 A0.1543 0.1398 0 0 1 0.172 0.5923 Z' + E(0.2, 0.84, 0.06, 0.05) + E(0.1, 0.95, 0.035, 0.03), { t: [0.18, 0.18, 0.15, 0.36], w: 200, h: 140 });
  add('x-cline1', 'Légende : trait', P([[0.25, 0], [1, 0], [1, 0.65], [0.25, 0.65]]) + 'M0.35 0.65 L0 1', { t: [0.27, 0.03, 0.02, 0.37], w: 200, h: 120 });
  add('x-cline2', 'Légende : trait coudé', P([[0.3, 0], [1, 0], [1, 0.6], [0.3, 0.6]]) + 'M0.3 0.3 L0.15 0.3 M0.15 0.3 L0 1', { t: [0.32, 0.03, 0.02, 0.42], w: 200, h: 120 });
  add('x-cline3', 'Légende : trait et barre d’accent', P([[0.3, 0], [1, 0], [1, 0.6], [0.3, 0.6]]) + 'M0.26 0 L0.26 0.6 M0.26 0.3 L0 1', { t: [0.32, 0.03, 0.02, 0.42], w: 200, h: 120 });

  AL.XSHAPES = X;

  /* ---------- Tracé à la taille de l'élément ---------- */
  const ARITY = { M: 'xy', L: 'xy', T: 'xy', H: 'x', V: 'y', C: 'xyxyxy', S: 'xyxy', Q: 'xyxy', A: 'xy...xy', Z: '' };
  function place(d, x, y, w, h) {
    const tk = d.match(/[MLHVCSQTAZ]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [];
    let out = '', i = 0, cmd = '';
    while (i < tk.length) {
      if (/[A-Z]/.test(tk[i])) { cmd = tk[i++]; out += cmd; if (cmd === 'Z') out += ' '; continue; }
      const take = function () { return parseFloat(tk[i++]); };
      if (cmd === 'A') {
        const rx = take(), ry = take(), ro = take(), la = take(), sf = take(), px = take(), py = take();
        out += r1(rx * w) + ' ' + r1(ry * h) + ' ' + ro + ' ' + la + ' ' + sf + ' ' + r1(x + px * w) + ' ' + r1(y + py * h) + ' ';
      } else if (cmd === 'H') out += r1(x + take() * w) + ' ';
      else if (cmd === 'V') out += r1(y + take() * h) + ' ';
      else { const n = ARITY[cmd].length / 2; for (let k = 0; k < n; k++) { const px = take(), py = take(); out += r1(x + px * w) + ' ' + r1(y + py * h) + ' '; } }
      if (cmd === 'M') cmd = 'L';
    }
    return out.trim();
  }
  AL.xshapeGeo = function (key, x, y, w, h) {
    const D = X[key]; if (!D) return null;
    const d = typeof D.d === 'function' ? D.d(Math.max(1, w), Math.max(1, h)) : D.d;
    const t = typeof D.t === 'function' ? D.t(Math.max(1, w), Math.max(1, h)) : D.t;
    return { d: place(d, x, y, w, h), box: [x + w * t[0], y + h * t[1], w * (1 - t[0] - t[2]), h * (1 - t[1] - t[3])], line: !!D.line };
  };
  AL.xshapeDefaults = function (key) {
    const D = X[key]; if (!D) return null;
    return D.line ? { w: D.w, h: D.h, fill: 'none', stroke: C.B, sw: 2.5 } : { w: D.w, h: D.h, fill: C.BL, stroke: C.B, sw: 2 };
  };

  /* ---------- Galerie du menu « Formes » (comme Excel) ---------- */
  /* Aperçus des formes déjà présentes sur le site (dessinées par render.js) */
  const BASE = {
    rect: ['Rectangle', 'M0 0 L1 0 L1 1 L0 1 Z', 160, 110],
    roundrect: ['Organigramme : terminaison', 'M0.25 0 L0.75 0 A0.25 0.5 0 0 1 0.75 1 L0.25 1 A0.25 0.5 0 0 1 0.25 0 Z', 180, 80],
    ellipse: ['Ovale', E(0.5, 0.5, 0.5, 0.5), 160, 110],
    diamond: ['Losange', P([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]]), 150, 120],
    triangle: ['Triangle isocèle', P([[0.5, 0], [1, 1], [0, 1]]), 130, 115],
    hexagon: ['Hexagone', P([[0.22, 0], [0.78, 0], [1, 0.5], [0.78, 1], [0.22, 1], [0, 0.5]]), 170, 100],
    parallelogram: ['Parallélogramme', P([[0.2, 0], [1, 0], [0.8, 1], [0, 1]]), 180, 90],
    blockarrow: ['Flèche droite', P([[0, 0.28], [0.6, 0.28], [0.6, 0], [1, 0.5], [0.6, 1], [0.6, 0.72], [0, 0.72]]), 120, 70],
    bubble: ['Bulle de commentaire', P([[0, 0], [1, 0], [1, 0.8], [0.36, 0.8], [0.14, 1], [0.2, 0.8], [0, 0.8]]), 200, 110]
  };
  const NAMES = { 'x-rrect': 'Rectangle à coins arrondis', diamond: 'Losange', parallelogram: 'Parallélogramme', hexagon: 'Hexagone', roundrect: 'Rectangle arrondi', 'x-can': 'Cylindre' };
  const FLOW_NAMES = { 'x-rrect': 'Organigramme : alternative', diamond: 'Organigramme : décision', parallelogram: 'Organigramme : données', roundrect: 'Organigramme : terminaison', hexagon: 'Organigramme : préparation', 'x-can': 'Organigramme : disque magnétique' };
  AL.XGALLERY = [
    ['Lignes', ['lk:line', 'lk:straight', 'lk:double', 'lk:elbow', 'lk:curve']],
    ['Rectangles', ['rect', 'x-rrect', 'x-snip1', 'x-snip2s', 'x-snip2d', 'x-sniprnd', 'x-round1', 'x-round2s', 'x-round2d']],
    ['Formes de base', ['ellipse', 'triangle', 'x-rtri', 'parallelogram', 'x-trap', 'diamond', 'x-penta', 'hexagon', 'x-hepta', 'x-octa', 'x-deca', 'x-dodeca', 'x-pie', 'x-chord', 'x-tear', 'x-frame', 'x-halfframe', 'x-corner', 'x-diagstripe', 'x-cross', 'x-plaque', 'x-can', 'x-cube', 'x-bevel', 'x-donut', 'x-noentry', 'x-blockarc', 'x-folded', 'x-smiley', 'x-heart', 'x-lightning', 'x-sun', 'x-moon', 'x-cloud', 'x-arc', 'x-dbracket', 'x-dbrace', 'x-lbracket', 'x-rbracket', 'x-lbrace', 'x-rbrace']],
    ['Flèches pleines', ['blockarrow', 'x-arrowL', 'x-arrowU', 'x-arrowD', 'x-arrowLR', 'x-arrowUD', 'x-arrow4', 'x-arrowLRU', 'x-bent', 'x-uturn', 'x-leftup', 'x-bentup', 'x-striped', 'x-notched', 'x-pentarrow', 'x-chevron', 'x-callR', 'x-callL', 'x-callU', 'x-callD', 'x-callLR', 'x-call4', 'x-circ']],
    ['Formes d’équation', ['x-mplus', 'x-mminus', 'x-mmult', 'x-mdiv', 'x-mequal', 'x-mnoteq']],
    ['Organigramme', ['x-fproc', 'x-rrect', 'diamond', 'parallelogram', 'x-fpredef', 'x-fintern', 'x-fdoc', 'x-fmdoc', 'roundrect', 'hexagon', 'x-fmanin', 'x-fmanop', 'x-fconn', 'x-foffpage', 'x-fcard', 'x-ftape', 'x-fsum', 'x-for', 'x-fcollate', 'x-fsort', 'x-fextract', 'x-fmerge', 'x-fstored', 'x-fdelay', 'x-fseq', 'x-can', 'x-fdirect', 'x-fdisplay']],
    ['Étoiles et bannières', ['x-star4', 'x-star5', 'x-star6', 'x-star7', 'x-star8', 'x-star10', 'x-star12', 'x-star16', 'x-star24', 'x-star32', 'x-expl1', 'x-expl2', 'x-ribbonU', 'x-ribbonD', 'x-wave', 'x-dwave']],
    ['Bulles et légendes', ['x-crect', 'x-crrect', 'x-coval', 'x-ccloud', 'x-cline1', 'x-cline2', 'x-cline3', 'bubble']]
  ];
  const LINKS = { line: 'Ligne', straight: 'Flèche', double: 'Double flèche', elbow: 'Connecteur en angle', curve: 'Connecteur en arc' };
  const OTHER = { card: ['Carte', 'card'], list: ['Liste à puces', 'list'], badge: ['Pastille', 'badge'], databox: ['Boîte de données', 'databox'] };
  /* Éléments de la galerie : { kind, key, name, sec } */
  AL.xshapeItems = function () {
    const out = [];
    AL.XGALLERY.forEach(function (g) {
      g[1].forEach(function (k) {
        if (k.indexOf('lk:') === 0) out.push({ kind: 'lk', key: k.slice(3), name: LINKS[k.slice(3)], sec: g[0] });
        else if (OTHER[k]) out.push({ kind: 'xs', key: k, name: OTHER[k][0], sec: g[0] });
        else out.push({ kind: 'xs', key: k, name: (g[0] === 'Organigramme' ? FLOW_NAMES[k] : NAMES[k]) || (X[k] ? X[k].n : BASE[k] ? BASE[k][0] : k), sec: g[0] });
      });
    });
    return out;
  };
  AL.xshapeName = function (key) { return X[key] ? X[key].n : null; };
  /* Vignette de la galerie */
  const TH = new Map();
  AL.xshapeThumb = function (key, kind) {
    const id = (kind || 'xs') + ':' + key;
    if (TH.has(id)) return TH.get(id);
    let v;
    if (kind === 'lk') {
      const b = 'fill="none" stroke="#0F4C81" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"', head = function (x, y, a) { const c = Math.cos(a), s = Math.sin(a); return '<path d="M' + r1(x - 6 * c + 3.5 * s) + ' ' + r1(y - 6 * s - 3.5 * c) + 'L' + x + ' ' + y + 'L' + r1(x - 6 * c - 3.5 * s) + ' ' + r1(y - 6 * s + 3.5 * c) + '" ' + b + '/>'; };
      const body = key === 'line' ? '<path d="M5 25L27 5" ' + b + '/>' : key === 'straight' ? '<path d="M5 25L27 5" ' + b + '/>' + head(27, 5, -Math.PI / 4) :
        key === 'double' ? '<path d="M5 25L27 5" ' + b + '/>' + head(27, 5, -Math.PI / 4) + head(5, 25, 3 * Math.PI / 4) : key === 'elbow' ? '<path d="M4 24H16V8H28" ' + b + '/>' + head(28, 8, 0) : '<path d="M4 25C4 8 26 24 28 6" ' + b + '/>' + head(28, 6, -1.35);
      v = '<svg viewBox="0 0 32 30" width="30" height="28" aria-hidden="true">' + body + '</svg>';
    } else if (OTHER[key]) v = AL.ui(OTHER[key][1], 24);
    else {
      const D = X[key], B = BASE[key];
      const w0 = D ? D.w : B ? B[2] : 160, h0 = D ? D.h : B ? B[3] : 110, k = Math.min(28 / w0, 24 / h0), w = w0 * k, h = h0 * k, x = (32 - w) / 2, y = (28 - h) / 2;
      const d = D ? AL.xshapeGeo(key, x, y, w, h).d : place(B ? B[1] : '', x, y, w, h);
      const line = D && D.line;
      v = '<svg viewBox="0 0 32 28" width="32" height="28" aria-hidden="true"><path d="' + d + '" fill="' + (line ? 'none' : '#DBE4EC') + '" stroke="#0F4C81" stroke-width="' + (line ? 1.8 : 1.3) + '" stroke-linejoin="round"/></svg>';
    }
    TH.set(id, v);
    return v;
  };
})(window.AL);
