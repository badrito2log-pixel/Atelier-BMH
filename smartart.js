/* Menu SmartArt (comme PowerPoint) : listes, processus, cycles, hiérarchies, relations, matrices, pyramides.
   Le texte s'écrit une ligne par élément ; une tabulation ou un tiret en début de ligne crée un sous-élément
   (dans l'organigramme, chaque tabulation descend d'un niveau). */
(function (AL) {
  'use strict';
  const C = AL.C;
  const n1 = function (v) { return Math.round(v * 10) / 10; };

  /* ---------- Couleurs (comme « Modifier les couleurs ») ---------- */
  function mix(hex, k) {
    const h = String(hex).replace('#', ''), v = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
    return '#' + v.map(function (c) { return ('0' + Math.round(c + (255 - c) * k).toString(16)).slice(-2); }).join('');
  }
  const PALS = {
    couleurs: { n: 'Couleurs variées', c: ['#0F4C81', '#15803D', '#FBBF24', '#DC2626', '#360617', '#1F2937'] },
    degrade: { n: 'Dégradé de bleu', g: '#0F4C81' },
    bleu: { n: 'Bleu', c: ['#0F4C81'] },
    vert: { n: 'Vert', c: ['#15803D'] },
    rouge: { n: 'Rouge', c: ['#DC2626'] },
    jaune: { n: 'Jaune', c: ['#FBBF24'] },
    bordeaux: { n: 'Bordeaux', c: ['#360617'] },
    contour: { n: 'Contour', o: '#0F4C81' }
  };
  function palette(key) {
    const p = PALS[key] || PALS.couleurs;
    return function (i, n) {
      if (p.o) return { f: '#FFFFFF', s: p.o, t: C.K, l: mix(p.o, 0.88), a: p.o, sw: 2 };
      const c = p.g ? mix(p.g, n > 1 ? Math.min(0.62, i / (n - 1) * 0.62) : 0) : p.c[i % p.c.length];
      return { f: c, s: '#FFFFFF', t: AL.fgOn(c), l: mix(c, 0.86), a: c, sw: 1.5 };
    };
  }

  /* ---------- Texte : une ligne par élément ---------- */
  function parse(text) {
    const out = [];
    String(text || '').split('\n').forEach(function (line) {
      if (!line.trim()) return;
      const m = line.match(/^([ \t]*)([-•*]\s+)?(.*)$/);
      let lv = Math.floor(m[1].replace(/\t/g, '  ').length / 2);
      if (m[2]) lv = Math.max(lv, 1);
      out.push({ t: m[3].trim(), lv: Math.min(lv, 5) });
    });
    return out;
  }
  function groups(nodes) {
    const out = [];
    nodes.forEach(function (n) {
      if (n.lv === 0 || !out.length) out.push({ t: n.t, sub: [] });
      else out[out.length - 1].sub.push(n.t);
    });
    return out;
  }
  function full(o) { return o.t + (o.sub.length ? '\n' + o.sub.map(function (s) { return '• ' + s; }).join('\n') : ''); }
  function subs(o) { return o.sub.map(function (s) { return '• ' + s; }).join('\n'); }

  /* ---------- Dessin ---------- */
  function box(x, y, w, h, r, f, s, sw, op) { return '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(Math.max(0, w)) + '" height="' + n1(Math.max(0, h)) + '" rx="' + n1(r) + '" fill="' + f + '"' + (op ? ' fill-opacity="' + op + '"' : '') + ' stroke="' + s + '" stroke-width="' + sw + '"/>'; }
  function circ(cx, cy, r, f, s, sw, op) { return '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(Math.max(0, r)) + '" fill="' + f + '"' + (op ? ' fill-opacity="' + op + '"' : '') + ' stroke="' + s + '" stroke-width="' + sw + '"/>'; }
  function poly(pts, f, s, sw) { return '<path d="M' + pts.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join('L') + 'Z" fill="' + f + '" stroke="' + s + '" stroke-width="' + sw + '" stroke-linejoin="round"/>'; }
  function line(d, s, sw) { return '<path d="' + d + '" fill="none" stroke="' + s + '" stroke-width="' + n1(sw) + '" stroke-linejoin="round"/>'; }
  function maxWord(s, f, b) { let m = 0; String(s).split(/\s+/).forEach(function (w) { m = Math.max(m, AL.R.tw(w, f, b)); }); return m; }
  /* Taille de texte : d'abord sans couper les lignes (comme PowerPoint), sinon avec retour à la ligne */
  function fitFs(s, w, h, b, max, pad) {
    const lines = String(s).split('\n'), lw = function (f) { let m = 0; lines.forEach(function (l) { m = Math.max(m, AL.R.tw(l, f, b)); }); return m; };
    let g = Math.max(8, Math.floor(max));
    while (g > 8 && (lw(g) > w - 2 * pad || lines.length * g * 1.25 + 2 * pad > h)) g--;
    if (g >= Math.min(14, max * 0.7)) return g;
    let f = Math.max(8, Math.floor(max));
    while (f > 8 && (AL.R.textHeight(s, w, f, b, pad) > h || maxWord(s, f, b) > w - 2 * pad)) f--;
    return Math.max(f, g);
  }
  /* Formes puis textes, à taille de texte commune par famille (titres « m », sous-éléments « s ») */
  function finish(S, sh, tx) {
    let out = sh.join('');
    if (S.noText) return out;
    const auto = Math.max(12, Math.min(30, Math.min(S.w, S.h) / 9)), fs = {};
    tx.forEach(function (t) {
      if (!t.s) return;
      const g = t.g || 'm', pad = t.pad == null ? 6 : t.pad, max = (S.fs || auto) * (g === 's' ? 0.8 : 1);
      fs[g] = Math.min(fs[g] || 1e9, fitFs(t.s, t.w, t.h, t.b, max, pad));
    });
    tx.forEach(function (t) {
      if (!t.s) return;
      out += AL.R.textBlock(t.s, t.x, t.y, t.w, t.h, { fs: fs[t.g || 'm'], color: t.c, bold: !!t.b, align: t.al || 'center', valign: t.va || 'middle', pad: t.pad == null ? 6 : t.pad });
    });
    return out;
  }
  function arrowR(x, y, w, h, f) { const hl = Math.min(w * 0.55, h * 0.6); return poly([[x, y + h * 0.3], [x + w - hl, y + h * 0.3], [x + w - hl, y], [x + w, y + h / 2], [x + w - hl, y + h], [x + w - hl, y + h * 0.7], [x, y + h * 0.7]], f, 'none', 0); }
  function arrowD(x, y, w, h, f) { const hl = Math.min(h * 0.55, w * 0.6); return poly([[x + w * 0.3, y], [x + w * 0.7, y], [x + w * 0.7, y + h - hl], [x + w, y + h - hl], [x + w / 2, y + h], [x, y + h - hl], [x + w * 0.3, y + h - hl]], f, 'none', 0); }

  /* ---------- Dispositions ---------- */
  const LAY = {};
  function add(key, cat, n, w, h, sample, draw) { LAY[key] = { cat: cat, n: n, w: w, h: h, sample: sample, draw: draw }; }
  const S4 = function (w) { return [w + ' 1', w + ' 2', w + ' 3', w + ' 4'].join('\n'); };

  /* Liste */
  add('liste-blocs', 'Liste', 'Liste de blocs de base', 520, 300, 'Élément 1\nÉlément 2\nÉlément 3\nÉlément 4\nÉlément 5', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [];
    let cols = 1, best = 1e9;
    for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), sc = Math.abs(Math.log((S.w / c) / (S.h / r) / 1.6)); if (sc < best) { best = sc; cols = c; } }
    const rows = Math.ceil(n / cols), g = Math.min(S.w, S.h) * 0.04, bw = (S.w - g * (cols - 1)) / cols, bh = (S.h - g * (rows - 1)) / rows;
    it.forEach(function (o, i) {
      const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols, off = (cols - inRow) * (bw + g) / 2, x = S.x + off + (i % cols) * (bw + g), y = S.y + r * (bh + g), p = S.P(i, n);
      sh.push(box(x, y, bw, bh, Math.min(bw, bh) * 0.06, p.f, p.s, p.sw));
      tx.push({ s: full(o), x: x, y: y, w: bw, h: bh, c: p.t });
    });
    return finish(S, sh, tx);
  });
  add('liste-verticale', 'Liste', 'Liste à puces verticale', 420, 360, 'Élément 1\n\tDétail\nÉlément 2\n\tDétail\nÉlément 3\n\tDétail', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [];
    let U = (n - 1) * 0.25; it.forEach(function (o) { U += 1 + (o.sub.length ? o.sub.length * 0.62 + 0.3 : 0); });
    const u = S.h / U; let y = S.y;
    it.forEach(function (o, i) {
      const p = S.P(i, n);
      if (o.sub.length) { const bh = o.sub.length * 0.62 * u + 0.3 * u + u * 0.4; sh.push(box(S.x + S.w * 0.03, y + u * 0.6, S.w * 0.94, bh, 4, p.l, 'none', 0)); tx.push({ s: subs(o), x: S.x + S.w * 0.06, y: y + u * 1.05, w: S.w * 0.9, h: bh - u * 0.45, c: C.K, g: 's', al: 'left', va: 'top' }); }
      sh.push(box(S.x, y, S.w, u, u * 0.18, p.f, p.s, p.sw));
      tx.push({ s: o.t, x: S.x + S.w * 0.03, y: y, w: S.w * 0.94, h: u, c: p.t, al: 'left' });
      y += u + (o.sub.length ? o.sub.length * 0.62 * u + 0.3 * u : 0) + 0.25 * u;
    });
    return finish(S, sh, tx);
  });
  add('liste-horizontale', 'Liste', 'Liste à puces horizontale', 600, 320, 'Élément 1\n\tDétail A\n\tDétail B\nÉlément 2\n\tDétail A\n\tDétail B\nÉlément 3\n\tDétail A\n\tDétail B', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], g = S.w * 0.025, cw = (S.w - g * (n - 1)) / n, any = it.some(function (o) { return o.sub.length; }), hh = any ? S.h * 0.26 : S.h;
    it.forEach(function (o, i) {
      const x = S.x + i * (cw + g), p = S.P(i, n);
      if (any) { sh.push(box(x, S.y + hh, cw, S.h - hh, 4, p.l, p.a, 1)); tx.push({ s: subs(o), x: x + 4, y: S.y + hh + 6, w: cw - 8, h: S.h - hh - 12, c: C.K, g: 's', al: 'left', va: 'top' }); }
      sh.push(box(x, S.y, cw, hh, Math.min(cw, hh) * 0.08, p.f, p.s, p.sw));
      tx.push({ s: o.t, x: x, y: S.y, w: cw, h: hh, c: p.t });
    });
    return finish(S, sh, tx);
  });
  add('liste-numerotee', 'Liste', 'Liste numérotée en cercles', 460, 320, 'Élément 1\nÉlément 2\nÉlément 3\nÉlément 4', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], g = S.h * 0.04, rh = (S.h - g * (n - 1)) / n, d = Math.min(rh, S.w * 0.22);
    it.forEach(function (o, i) {
      const y = S.y + i * (rh + g), p = S.P(i, n), cy = y + rh / 2;
      sh.push(box(S.x + d / 2, cy - rh * 0.4, S.w - d / 2, rh * 0.8, rh * 0.12, p.l, p.a, 1));
      sh.push(circ(S.x + d / 2, cy, d / 2, p.f, '#FFFFFF', 2));
      tx.push({ s: String(i + 1), x: S.x, y: cy - d / 2, w: d, h: d, c: p.t, b: 1, g: 'n', pad: 2 });
      tx.push({ s: full(o), x: S.x + d + 6, y: cy - rh * 0.4, w: S.w - d - 10, h: rh * 0.8, c: C.K, al: 'left' });
    });
    return finish(S, sh, tx);
  });

  /* Processus */
  add('processus', 'Processus', 'Processus de base', 640, 170, S4('Étape'), function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], k = 0.36, bw = S.w / (n + k * (n - 1)), aw = bw * k, bh = Math.min(S.h, bw * 0.75), y = S.y + (S.h - bh) / 2;
    it.forEach(function (o, i) {
      const x = S.x + i * (bw + aw), p = S.P(i, n);
      sh.push(box(x, y, bw, bh, Math.min(bw, bh) * 0.08, p.f, p.s, p.sw));
      tx.push({ s: full(o), x: x, y: y, w: bw, h: bh, c: p.t });
      if (i < n - 1) { const ah = Math.min(bh * 0.42, aw * 0.9); sh.push(arrowR(x + bw + aw * 0.18, y + bh / 2 - ah / 2, aw * 0.64, ah, mix(p.a, 0.55))); }
    });
    return finish(S, sh, tx);
  });
  add('chevrons', 'Processus', 'Processus en chevrons', 680, 150, 'Définir\nMesurer\nAnalyser\nAméliorer\nContrôler', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], any = it.some(function (o) { return o.sub.length; });
    const Hc = Math.min(any ? S.h * 0.42 : S.h, S.w / n * 0.6), p = Hc * 0.35, g = Hc * 0.06, cw = (S.w + (n - 1) * (p - g)) / n, y = any ? S.y : S.y + (S.h - Hc) / 2;
    it.forEach(function (o, i) {
      const x = S.x + i * (cw - p + g), c = S.P(i, n), l = i ? p : p * 0.3;
      sh.push(poly(i ? [[x, y], [x + cw - p, y], [x + cw, y + Hc / 2], [x + cw - p, y + Hc], [x, y + Hc], [x + p, y + Hc / 2]] : [[x, y], [x + cw - p, y], [x + cw, y + Hc / 2], [x + cw - p, y + Hc], [x, y + Hc]], c.f, c.s, c.sw));
      tx.push({ s: o.t, x: x + l, y: y, w: cw - p - l, h: Hc, c: c.t, pad: 3 });
      if (o.sub.length) tx.push({ s: subs(o), x: x + p * 0.3, y: y + Hc + g, w: cw - p * 1.3, h: S.y + S.h - y - Hc - g, c: C.K, g: 's', al: 'left', va: 'top', pad: 3 });
    });
    return finish(S, sh, tx);
  });
  add('processus-vertical', 'Processus', 'Processus vertical', 320, 440, S4('Étape'), function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], k = 0.4, bh = S.h / (n + k * (n - 1)), ah = bh * k, bw = Math.min(S.w, bh * 4.5), x = S.x + (S.w - bw) / 2;
    it.forEach(function (o, i) {
      const y = S.y + i * (bh + ah), p = S.P(i, n);
      sh.push(box(x, y, bw, bh, Math.min(bw, bh) * 0.1, p.f, p.s, p.sw));
      tx.push({ s: full(o), x: x, y: y, w: bw, h: bh, c: p.t });
      if (i < n - 1) { const aw = Math.min(bw * 0.3, ah * 1.1); sh.push(arrowD(x + bw / 2 - aw / 2, y + bh + ah * 0.15, aw, ah * 0.7, mix(p.a, 0.55))); }
    });
    return finish(S, sh, tx);
  });
  add('escalier', 'Processus', 'Processus en escalier', 600, 300, S4('Étape'), function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], g = S.w * 0.015, sw = (S.w - g * (n - 1)) / n, th = S.h * 0.34;
    it.forEach(function (o, i) {
      const x = S.x + i * (sw + g), hh = S.h * (0.4 + 0.6 * (i + 1) / n), y = S.y + S.h - hh, p = S.P(i, n);
      sh.push(box(x, y, sw, hh, 3, p.f, p.s, p.sw));
      tx.push({ s: full(o), x: x, y: y, w: sw, h: Math.min(th, hh), c: p.t });
    });
    return finish(S, sh, tx);
  });
  add('chronologie', 'Processus', 'Chronologie de base', 720, 260, 'Janvier\nMars\nJuin\nSeptembre\nDécembre', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], cy = S.y + S.h / 2, a = S.P(0, 1).a, lw = Math.max(3, S.h * 0.035);
    sh.push(line('M' + n1(S.x) + ' ' + n1(cy) + 'H' + n1(S.x + S.w - lw * 3), mix(a, 0.45), lw));
    sh.push(poly([[S.x + S.w - lw * 3.5, cy - lw * 2], [S.x + S.w, cy], [S.x + S.w - lw * 3.5, cy + lw * 2]], mix(a, 0.45), 'none', 0));
    const r = Math.max(5, Math.min(S.h * 0.05, S.w / n * 0.1)), bw = Math.min(S.w / n * 1.7, S.w * 0.45);
    it.forEach(function (o, i) {
      const x = S.x + S.w * (i + 0.5) / n, p = S.P(i, n), up = i % 2 === 0, y0 = up ? S.y : cy + r * 3, y1 = up ? cy - r * 3 : S.y + S.h;
      sh.push(line('M' + n1(x) + ' ' + n1(cy) + 'V' + n1(up ? cy - r * 2.6 : cy + r * 2.6), p.a, 1.5));
      sh.push(circ(x, cy, r, p.f, '#FFFFFF', 2));
      tx.push({ s: full(o), x: x - bw / 2, y: y0, w: bw, h: y1 - y0, c: C.K, va: up ? 'bottom' : 'top' });
    });
    return finish(S, sh, tx);
  });

  /* Cycle */
  function center(S) { return { cx: S.x + S.w / 2, cy: S.y + S.h / 2, M: Math.min(S.w, S.h) / 2 }; }
  add('cycle', 'Cycle', 'Cycle de base', 420, 420, 'Planifier\nRéaliser\nVérifier\nAgir', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], c = center(S);
    if (n === 1) { const p = S.P(0, 1); sh.push(circ(c.cx, c.cy, c.M, p.f, p.s, p.sw)); tx.push({ s: full(it[0]), x: c.cx - c.M * 0.7, y: c.cy - c.M * 0.6, w: c.M * 1.4, h: c.M * 1.2, c: p.t }); return finish(S, sh, tx); }
    const s = Math.sin(Math.PI / n), R = c.M / (1 + 0.6 * s) * 0.98, r = Math.min(R * s * 0.6, c.M * 0.4), P = function (a, rr) { return [c.cx + rr * Math.cos(a), c.cy + rr * Math.sin(a)]; };
    for (let i = 0; i < n; i++) {
      const a0 = (-90 + i * 360 / n) * Math.PI / 180, a1 = (-90 + (i + 1) * 360 / n) * Math.PI / 180, d = Math.asin(Math.min(0.95, r * 1.15 / R)), b0 = a0 + d, b1 = a1 - d * 1.15;
      if (b1 <= b0) continue;
      const p0 = P(b0, R), p1 = P(b1, R), col = mix(S.P(i, n).a, 0.5), aw = Math.max(4, r * 0.18);
      sh.push(line('M' + n1(p0[0]) + ' ' + n1(p0[1]) + 'A' + n1(R) + ' ' + n1(R) + ' 0 ' + (b1 - b0 > Math.PI ? 1 : 0) + ' 1 ' + n1(p1[0]) + ' ' + n1(p1[1]), col, aw));
      const tg = [-Math.sin(b1), Math.cos(b1)], nn = [Math.cos(b1), Math.sin(b1)], hs = aw * 2.2;
      sh.push(poly([[p1[0] + tg[0] * hs * 1.3, p1[1] + tg[1] * hs * 1.3], [p1[0] + nn[0] * hs, p1[1] + nn[1] * hs], [p1[0] - nn[0] * hs, p1[1] - nn[1] * hs]], col, 'none', 0));
    }
    it.forEach(function (o, i) {
      const a = (-90 + i * 360 / n) * Math.PI / 180, q = P(a, R), p = S.P(i, n);
      sh.push(circ(q[0], q[1], r, p.f, p.s, p.sw));
      tx.push({ s: full(o), x: q[0] - r * 0.75, y: q[1] - r * 0.62, w: r * 1.5, h: r * 1.24, c: p.t, pad: 2 });
    });
    return finish(S, sh, tx);
  });
  add('cycle-segmente', 'Cycle', 'Cycle segmenté', 420, 420, 'Élément 1\nÉlément 2\nÉlément 3\nÉlément 4', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], c = center(S), ro = c.M * 0.98, ri = ro * 0.36, P = function (a, rr) { return n1(c.cx + rr * Math.cos(a)) + ' ' + n1(c.cy + rr * Math.sin(a)); };
    if (n === 1) {
      const p = S.P(0, 1);
      sh.push('<path d="M' + n1(c.cx - ro) + ' ' + n1(c.cy) + 'A' + n1(ro) + ' ' + n1(ro) + ' 0 1 1 ' + n1(c.cx + ro) + ' ' + n1(c.cy) + 'A' + n1(ro) + ' ' + n1(ro) + ' 0 1 1 ' + n1(c.cx - ro) + ' ' + n1(c.cy) + 'ZM' + n1(c.cx - ri) + ' ' + n1(c.cy) + 'A' + n1(ri) + ' ' + n1(ri) + ' 0 1 0 ' + n1(c.cx + ri) + ' ' + n1(c.cy) + 'A' + n1(ri) + ' ' + n1(ri) + ' 0 1 0 ' + n1(c.cx - ri) + ' ' + n1(c.cy) + 'Z" fill="' + p.f + '" stroke="' + p.s + '" stroke-width="' + p.sw + '"/>');
      tx.push({ s: full(it[0]), x: c.cx - (ro + ri) / 2 * 0.7, y: c.cy - ro + 4, w: (ro + ri) * 0.7, h: ro - ri - 8, c: p.t });
      return finish(S, sh, tx);
    }
    const gap = Math.min(4, 180 / n * 0.1) * Math.PI / 180, rm = (ro + ri) / 2, chord = 2 * rm * Math.sin(Math.PI / n) * 0.9;
    it.forEach(function (o, i) {
      const a0 = (-90 + i * 360 / n) * Math.PI / 180 + gap / 2, a1 = a0 + 2 * Math.PI / n - gap, lg = a1 - a0 > Math.PI ? 1 : 0, p = S.P(i, n), am = (a0 + a1) / 2;
      sh.push('<path d="M' + P(a0, ro) + 'A' + n1(ro) + ' ' + n1(ro) + ' 0 ' + lg + ' 1 ' + P(a1, ro) + 'L' + P(a1, ri) + 'A' + n1(ri) + ' ' + n1(ri) + ' 0 ' + lg + ' 0 ' + P(a0, ri) + 'Z" fill="' + p.f + '" stroke="' + p.s + '" stroke-width="' + p.sw + '" stroke-linejoin="round"/>');
      const w = Math.min(chord * 0.85, (ro - ri) * 1.3), h = (ro - ri) * 0.7, x = c.cx + rm * Math.cos(am), y = c.cy + rm * Math.sin(am);
      tx.push({ s: full(o), x: x - w / 2, y: y - h / 2, w: w, h: h, c: p.t, pad: 2 });
    });
    return finish(S, sh, tx);
  });
  add('radial', 'Cycle', 'Radial de base', 460, 420, 'Centre\nÉlément 1\nÉlément 2\nÉlément 3\nÉlément 4', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], c = center(S), m = n - 1;
    const R = c.M * 0.66, ro = m ? Math.min(c.M * 0.3, R * (m > 1 ? Math.sin(Math.PI / m) : 0.6) * 0.92) : 0, rc = m ? Math.min(c.M * 0.32, R - ro - c.M * 0.04) : c.M;
    for (let i = 1; i < n; i++) {
      const a = (-90 + (i - 1) * 360 / m) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
      sh.push(line('M' + n1(c.cx + cs * rc) + ' ' + n1(c.cy + sn * rc) + 'L' + n1(c.cx + cs * (R - ro)) + ' ' + n1(c.cy + sn * (R - ro)), mix(S.P(0, n).a, 0.45), Math.max(2, c.M * 0.012)));
    }
    const p0 = S.P(0, n);
    sh.push(circ(c.cx, c.cy, rc, p0.f, p0.s, p0.sw));
    tx.push({ s: full(it[0]), x: c.cx - rc * 0.75, y: c.cy - rc * 0.6, w: rc * 1.5, h: rc * 1.2, c: p0.t, b: 1, g: 'c', pad: 2 });
    for (let i = 1; i < n; i++) {
      const a = (-90 + (i - 1) * 360 / m) * Math.PI / 180, x = c.cx + R * Math.cos(a), y = c.cy + R * Math.sin(a), p = S.P(i, n);
      sh.push(circ(x, y, ro, p.f, p.s, p.sw));
      tx.push({ s: full(it[i]), x: x - ro * 0.75, y: y - ro * 0.6, w: ro * 1.5, h: ro * 1.2, c: p.t, pad: 2 });
    }
    return finish(S, sh, tx);
  });

  /* Hiérarchie */
  function tree(nodes) {
    const root = { kids: [], lv: -1 }, st = [root];
    nodes.forEach(function (n) {
      while (st.length > 1 && st[st.length - 1].lv >= n.lv) st.pop();
      const o = { t: n.t, lv: st.length - 1, kids: [] };
      st[st.length - 1].kids.push(o); st.push(o); o.lv = n.lv;
    });
    let D = 0;
    (function leaves(o, d) { D = Math.max(D, d); o.leaves = 0; o.d = d; o.kids.forEach(function (k) { leaves(k, d + 1); o.leaves += k.leaves; }); if (!o.leaves) o.leaves = 1; })(root, 0);
    return { root: root, D: Math.max(1, D) };
  }
  function hier(S, horiz) {
    const T = tree(S.nodes.length ? S.nodes : [{ t: '', lv: 0 }]), sh = [], tx = [], D = T.D, Lt = T.root.leaves;
    const span = horiz ? S.h : S.w, deep = horiz ? S.w : S.h, slot = span / Lt, nd = deep / (D + (D - 1) * 0.55), ns = Math.min(slot * 0.86, horiz ? nd * 0.9 : nd * 2.6), stp = nd * 1.55;
    const col = mix(S.P(0, 1).a, 0.4);
    (function place(o, a0) {
      let a = a0;
      o.kids.forEach(function (k) {
        const c = a + k.leaves * slot / 2, dpos = (k.d - 1) * stp;
        if (o.d > 0) {
          const pc = o.c, pd = (o.d - 1) * stp + nd, md = pd + (stp - nd) / 2;
          sh.push(line(horiz ? 'M' + n1(S.x + pd) + ' ' + n1(S.y + pc) + 'H' + n1(S.x + md) + 'V' + n1(S.y + c) + 'H' + n1(S.x + dpos) : 'M' + n1(S.x + pc) + ' ' + n1(S.y + pd) + 'V' + n1(S.y + md) + 'H' + n1(S.x + c) + 'V' + n1(S.y + dpos), col, 1.6));
        }
        k.c = c;
        place(k, a);
        a += k.leaves * slot;
      });
    })(T.root, 0);
    (function draw(o) {
      o.kids.forEach(function (k) {
        const p = S.P(k.d - 1, D), dpos = (k.d - 1) * stp;
        const x = horiz ? S.x + dpos : S.x + k.c - ns / 2, y = horiz ? S.y + k.c - ns / 2 : S.y + dpos, w = horiz ? nd : ns, h = horiz ? ns : nd;
        sh.push(box(x, y, w, h, Math.min(w, h) * 0.1, p.f, p.s, p.sw));
        tx.push({ s: k.t, x: x, y: y, w: w, h: h, c: p.t, pad: 3 });
        draw(k);
      });
    })(T.root);
    return finish(S, sh, tx);
  }
  add('organigramme', 'Hiérarchie', 'Organigramme', 640, 360, 'Direction\n\tService 1\n\t\tÉquipe A\n\t\tÉquipe B\n\tService 2\n\tService 3', function (S) { return hier(S, false); });
  add('hierarchie-h', 'Hiérarchie', 'Hiérarchie horizontale', 640, 360, 'Direction\n\tService 1\n\t\tÉquipe A\n\t\tÉquipe B\n\tService 2\n\tService 3', function (S) { return hier(S, true); });

  /* Relation */
  add('venn', 'Relation', 'Venn de base', 460, 380, 'Qualité\nCoût\nDélai', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], c = center(S);
    let r, d;
    if (n === 1) { r = c.M; d = 0; } else if (n === 2) { r = Math.min(S.w / 3.2, S.h / 2); d = r * 0.6; } else { r = c.M / 1.62; d = r * 0.62; }
    it.forEach(function (o, i) {
      const a = (n === 2 ? (i ? 0 : 180) : -90 + i * 360 / n) * Math.PI / 180, x = c.cx + d * Math.cos(a), y = c.cy + d * Math.sin(a), p = S.P(i, n);
      sh.push(circ(x, y, r, p.f, '#FFFFFF', 2, 0.55));
      const tx0 = c.cx + (n > 1 ? (d + r * 0.38) : 0) * Math.cos(a), ty0 = c.cy + (n > 1 ? (d + r * 0.38) : 0) * Math.sin(a), w = r * 0.95, h = r * 0.6;
      tx.push({ s: full(o), x: tx0 - w / 2, y: ty0 - h / 2, w: w, h: h, c: AL.fgOn(mix(p.f, 0.42)), b: 1, pad: 2 });
    });
    return finish(S, sh, tx);
  });
  add('cible', 'Relation', 'Cible', 420, 420, 'Extérieur\nMilieu\nCentre', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], c = center(S), R = c.M * 0.98;
    it.forEach(function (o, i) {
      const ri = R * (n - i) / n, rn = R * (n - i - 1) / n, p = S.P(i, n);
      sh.push(circ(c.cx, c.cy, ri, p.f, p.s, p.sw));
      if (i < n - 1) { const w = Math.max(rn * 1.3, ri * 0.8); tx.push({ s: full(o), x: c.cx - w / 2, y: c.cy - ri, w: w, h: ri - rn, c: p.t, pad: 2 }); }
      else tx.push({ s: full(o), x: c.cx - ri * 0.72, y: c.cy - ri * 0.6, w: ri * 1.44, h: ri * 1.2, c: p.t, pad: 2 });
    });
    return finish(S, sh, tx);
  });
  add('equation', 'Relation', 'Équation', 640, 200, 'Élément 1\nÉlément 2\nRésultat', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], D = Math.min(S.h, S.w / (n + 0.45 * (n - 1))), tot = n * D + (n - 1) * D * 0.45, cy = S.y + S.h / 2;
    let x = S.x + (S.w - tot) / 2;
    it.forEach(function (o, i) {
      const p = S.P(i, n);
      sh.push(circ(x + D / 2, cy, D / 2, p.f, p.s, p.sw));
      tx.push({ s: full(o), x: x + D * 0.14, y: cy - D * 0.32, w: D * 0.72, h: D * 0.64, c: p.t, pad: 2 });
      x += D;
      if (i < n - 1) {
        const sx = x + D * 0.225, s = D * 0.13, t = D * 0.045, col = mix(p.a, 0.5);
        if (i < n - 2) sh.push(poly([[sx - t, cy - s], [sx + t, cy - s], [sx + t, cy - t], [sx + s, cy - t], [sx + s, cy + t], [sx + t, cy + t], [sx + t, cy + s], [sx - t, cy + s], [sx - t, cy + t], [sx - s, cy + t], [sx - s, cy - t], [sx - t, cy - t]], col, 'none', 0));
        else { sh.push(box(sx - s, cy - t * 2.6, s * 2, t * 1.8, 1, col, 'none', 0)); sh.push(box(sx - s, cy + t * 0.8, s * 2, t * 1.8, 1, col, 'none', 0)); }
        x += D * 0.45;
      }
    });
    return finish(S, sh, tx);
  });

  /* Matrice */
  add('matrice', 'Matrice', 'Matrice de base', 420, 420, 'Élément 1\nÉlément 2\nÉlément 3\nÉlément 4', function (S) {
    const sh = [], tx = [], side = Math.min(S.w, S.h), g = side * 0.03, q = (side - g) / 2, x0 = S.x + (S.w - side) / 2, y0 = S.y + (S.h - side) / 2;
    for (let i = 0; i < 4; i++) {
      const o = S.items[i], x = x0 + (i % 2) * (q + g), y = y0 + Math.floor(i / 2) * (q + g), p = S.P(i, 4);
      sh.push(box(x, y, q, q, q * 0.06, o ? p.f : p.l, o ? p.s : p.a, o ? p.sw : 1));
      if (o) tx.push({ s: full(o), x: x, y: y, w: q, h: q, c: p.t });
    }
    return finish(S, sh, tx);
  });
  add('matrice-titre', 'Matrice', 'Matrice avec titre', 420, 420, 'Titre\nÉlément 1\nÉlément 2\nÉlément 3\nÉlément 4', function (S) {
    const sh = [], tx = [], side = Math.min(S.w, S.h), g = side * 0.03, q = (side - g) / 2, x0 = S.x + (S.w - side) / 2, y0 = S.y + (S.h - side) / 2, rc = side * 0.17;
    for (let i = 0; i < 4; i++) {
      const o = S.items[i + 1], cx = i % 2, cy = Math.floor(i / 2), x = x0 + cx * (q + g), y = y0 + cy * (q + g), p = S.P(i, 4);
      sh.push(box(x, y, q, q, q * 0.06, o ? p.f : p.l, o ? p.s : p.a, o ? p.sw : 1));
      if (o) tx.push({ s: full(o), x: x + (cx ? q * 0.3 : 0), y: y + (cy ? q * 0.3 : 0), w: q * 0.7, h: q * 0.7, c: p.t });
    }
    const pa = S.P(0, 1);
    sh.push(circ(x0 + side / 2, y0 + side / 2, rc, '#FFFFFF', pa.a, 3));
    if (S.items[0]) tx.push({ s: S.items[0].t, x: x0 + side / 2 - rc * 0.75, y: y0 + side / 2 - rc * 0.6, w: rc * 1.5, h: rc * 1.2, c: C.K, b: 1, g: 'c', pad: 2 });
    return finish(S, sh, tx);
  });

  /* Pyramide */
  function pyr(S, inv) {
    const it = S.items, n = it.length, sh = [], tx = [], W = Math.min(S.w, S.h * 1.3), cx = S.x + S.w / 2, g = S.h * 0.02, bh = (S.h - g * (n - 1)) / n;
    const hw = function (y) { const t = (y - S.y) / S.h; return W / 2 * (inv ? 1 - t : t); };
    it.forEach(function (o, i) {
      const y0 = S.y + i * (bh + g), y1 = y0 + bh, p = S.P(i, n), a = hw(y0), b = hw(y1);
      sh.push(poly(a < 0.5 ? [[cx, y0], [cx + b, y1], [cx - b, y1]] : b < 0.5 ? [[cx - a, y0], [cx + a, y0], [cx, y1]] : [[cx - a, y0], [cx + a, y0], [cx + b, y1], [cx - b, y1]], p.f, p.s, p.sw));
      const narrow = inv ? i === n - 1 : i === 0, wide = Math.max(a, b), tw = narrow ? wide * 1.1 : (a + b) * 0.85, ty = narrow && !inv ? y0 + bh * 0.4 : y0, th = narrow ? bh * 0.6 : bh;
      tx.push({ s: full(o), x: cx - tw / 2, y: ty, w: tw, h: th, c: p.t, pad: 2 });
    });
    return finish(S, sh, tx);
  }
  add('pyramide', 'Pyramide', 'Pyramide de base', 480, 360, 'Sommet\nMilieu\nBase', function (S) { return pyr(S, false); });
  add('pyramide-inv', 'Pyramide', 'Pyramide inversée', 480, 360, 'Haut\nMilieu\nBas', function (S) { return pyr(S, true); });
  add('pyramide-liste', 'Pyramide', 'Liste pyramidale', 520, 360, 'Élément 1\nÉlément 2\nÉlément 3', function (S) {
    const it = S.items, n = it.length, sh = [], tx = [], W = Math.min(S.w * 0.75, S.h * 1.2), cx = S.x + S.w / 2, pa = S.P(0, 1);
    sh.push(poly([[cx, S.y], [cx + W / 2, S.y + S.h], [cx - W / 2, S.y + S.h]], mix(pa.a, 0.3), 'none', 0));
    const top = S.y + S.h * 0.28, span = S.y + S.h - top, rh = span / n, bw = Math.min(S.w * 0.62, W * 0.85);
    it.forEach(function (o, i) {
      const y = top + i * rh + rh * 0.1, h = rh * 0.8, p = S.P(i, n);
      sh.push(box(cx - bw / 2, y, bw, h, h * 0.18, '#FFFFFF', p.a, 2));
      tx.push({ s: full(o), x: cx - bw / 2, y: y, w: bw, h: h, c: C.K });
    });
    return finish(S, sh, tx);
  });

  AL.SMARTART = LAY;
  AL.SMARTART_PALS = PALS;
  AL.SMARTART_CATS = ['Liste', 'Processus', 'Cycle', 'Hiérarchie', 'Relation', 'Matrice', 'Pyramide'];

  /* ---------- Rendu de l'élément ---------- */
  AL.smartArtSVG = function (el, noText) {
    const L = LAY[el.sa] || LAY.processus, nodes = parse(el.text), items = groups(nodes);
    const S = { x: el.x, y: el.y, w: Math.max(20, el.w), h: Math.max(20, el.h), nodes: nodes, items: items.length ? items : [{ t: '', sub: [] }], P: palette(el.pal), fs: +el.fs > 0 ? +el.fs : 0, noText: !!noText };
    let body = '';
    try { body = L.draw(S); } catch (err) { body = ''; }
    return '<rect x="' + n1(el.x) + '" y="' + n1(el.y) + '" width="' + n1(el.w) + '" height="' + n1(el.h) + '" fill="transparent"/>' + body;
  };
  /* Vignette de la galerie et du panneau */
  const TH = new Map();
  AL.smartThumb = function (key, pal) {
    const id = key + '|' + (pal || '');
    if (TH.has(id)) return TH.get(id);
    const L = LAY[key]; if (!L) return '';
    const k = Math.min(80 / L.w, 56 / L.h), w = L.w * k, h = L.h * k;
    const v = '<svg viewBox="0 0 84 60" width="84" height="60" aria-hidden="true">' + AL.smartArtSVG({ x: (84 - w) / 2, y: (60 - h) / 2, w: w, h: h, sa: key, pal: pal || 'degrade', text: L.sample }, true) + '</svg>';
    TH.set(id, v);
    return v;
  };
  AL.smartItems = function () {
    const out = [];
    AL.SMARTART_CATS.forEach(function (c) { Object.keys(LAY).forEach(function (k) { if (LAY[k].cat === c) out.push({ kind: 'sa', key: k, name: LAY[k].n, sec: c }); }); });
    return out;
  };
  AL.W.smartart = function (key) {
    const L = LAY[key] || LAY.processus;
    return AL.mk.widget('smartart', 0, 0, L.w, L.h, { sa: LAY[key] ? key : 'processus', pal: 'couleurs', text: L.sample, name: '' });
  };
})(window.AL);
