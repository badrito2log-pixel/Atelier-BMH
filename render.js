/* Atelier BMH — rendu SVG des éléments du tableau blanc
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  const C = AL.C, fgOn = AL.fgOn, ink = AL.ink;
  const FONT = 'Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif';
  const CFONT = "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
  const cv = document.createElement('canvas').getContext('2d');
  const cache = new Map();
  /* Police propre à l'élément en cours de rendu ou de mesure */
  let CUR = { f: FONT, c: CFONT, k: '' };
  function useFont(el) {
    const n = el && el.font ? String(el.font).replace(/[^\w\s\-\u00C0-\u024F]/g, '').trim() : '';
    CUR = n ? { f: "'" + n + "', " + FONT, c: '"' + n + '", ' + CFONT, k: n } : { f: FONT, c: CFONT, k: '' };
  }

  /* ---------- Texte ---------- */
  function tw(t, fs, b) {
    const k = CUR.k + '|' + fs + '|' + (b ? 1 : 0) + '|' + t;
    let v = cache.get(k);
    if (v === undefined) {
      cv.font = (b ? '700 ' : '400 ') + fs + 'px ' + CUR.c;
      v = cv.measureText(t).width;
      if (cache.size > 12000) cache.clear();
      cache.set(k, v);
    }
    return v;
  }
  function wrap(text, maxW, fs, b, ls) {
    const out = [], L = ls || 0;
    String(text == null ? '' : text).split('\n').forEach(function (par) {
      if (!par.trim()) { out.push(''); return; }
      let line = '';
      par.split(/\s+/).filter(Boolean).forEach(function (w) {
        const test = line ? line + ' ' + w : w;
        if (!line || tw(test, fs, b) + L * test.length <= maxW) line = test;
        else { out.push(line); line = w; }
      });
      out.push(line);
    });
    return out;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function num(v) { if (v === '' || v == null) return null; const n = parseFloat(v); return isNaN(n) ? null : n; }
  function fmt(v, d) {
    if (v === '' || v == null || isNaN(v)) return '–';
    return Number(v).toLocaleString('fr-FR', { maximumFractionDigits: d == null ? 1 : d });
  }
  function textAt(lines, x, y, fs, o) {
    o = o || {};
    const lh = fs * (o.lh || 1.25);
    const sp = lines.map(function (l, i) { return '<tspan x="' + r1(x) + '"' + (i ? ' dy="' + r1(lh) + '"' : '') + '>' + (esc(l) || ' ') + '</tspan>'; }).join('');
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-family="' + CUR.f + '" font-size="' + r1(fs) + '" font-weight="' + (o.bold ? 700 : 400) + '" fill="' + (o.color || C.K) + '" text-anchor="' + (o.anchor || 'start') + '"' +
      (o.italic ? ' font-style="italic"' : '') + (o.ls ? ' letter-spacing="' + o.ls + '"' : '') + (o.op ? ' fill-opacity="' + o.op + '"' : '') + '>' + sp + '</text>';
  }
  function textBlock(text, x, y, w, h, o) {
    if (text == null || text === '') return '';
    o = o || {};
    if (o.caps) text = String(text).toUpperCase();
    const fs = o.fs || 16, pad = o.pad == null ? 8 : o.pad, lh = fs * (o.lh || 1.25);
    const lines = wrap(text, Math.max(8, w - 2 * pad), fs, o.bold, o.ls);
    const total = lines.length * lh;
    let ty;
    if (o.valign === 'top') ty = y + pad + fs * 0.92;
    else if (o.valign === 'bottom') ty = y + h - pad - total + fs * 0.92;
    else ty = y + (h - total) / 2 + fs * 0.92;
    let tx, anchor;
    if (o.align === 'left') { tx = x + pad; anchor = 'start'; }
    else if (o.align === 'right') { tx = x + w - pad; anchor = 'end'; }
    else { tx = x + w / 2; anchor = 'middle'; }
    return textAt(lines, tx, ty, fs, { bold: o.bold, color: o.color, anchor: anchor, italic: o.italic, ls: o.ls, lh: o.lh });
  }
  function textHeight(text, w, fs, b, pad, lh, ls, caps) {
    pad = pad == null ? 8 : pad; if (caps) text = String(text || '').toUpperCase();
    return wrap(text || ' ', Math.max(8, w - 2 * pad), fs, b, ls).length * fs * (lh || 1.25) + 2 * pad;
  }

  /* ---------- Styles et primitives ---------- */
  function dashArr(d, sw) {
    sw = Math.max(1, sw || 1);
    if (d === 'dashed') return r1(sw * 4) + ' ' + r1(sw * 2.5);
    if (d === 'dotted') return '0.1 ' + r1(sw * 2.4);
    if (d === 'dashdot') return r1(sw * 5) + ' ' + r1(sw * 2.2) + ' 0.1 ' + r1(sw * 2.2);
    return '';
  }
  function fill(c) { return ' fill="' + (c && c !== 'none' ? c : 'transparent') + '"'; }
  function stroke(el, defSw) {
    const s = el.stroke && el.stroke !== 'none' ? el.stroke : 'none';
    const sw = s === 'none' ? 0 : (el.sw == null ? (defSw == null ? 2 : defSw) : el.sw);
    const da = s === 'none' ? '' : dashArr(el.dash, sw);
    return ' stroke="' + s + '" stroke-width="' + sw + '"' + (da ? ' stroke-dasharray="' + da + '" stroke-linecap="round"' : '');
  }
  function poly(pts, attrs) { return '<polygon points="' + pts.map(function (p) { return r1(p[0]) + ',' + r1(p[1]); }).join(' ') + '"' + attrs + ' stroke-linejoin="round"/>'; }
  function rect(x, y, w, h, rx, attrs) { return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(Math.max(0, w)) + '" height="' + r1(Math.max(0, h)) + '"' + (rx ? ' rx="' + r1(rx) + '"' : '') + attrs + '/>'; }
  function circle(cx, cy, r, attrs) { return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '"' + attrs + '/>'; }
  function hline(x1, x2, y, col, w) { return '<path d="M' + r1(x1) + ' ' + r1(y) + 'H' + r1(x2) + '" stroke="' + col + '" stroke-width="' + (w || 1) + '"/>'; }
  function letterBadge(cx, cy, r, t, bg, fg, ring) {
    return circle(cx, cy, r, ' fill="' + bg + '"' + (ring ? ' stroke="' + ring + '" stroke-width="3"' : '')) +
      textAt([t], cx, cy + r * 0.4, r * 1.12, { bold: true, color: fg, anchor: 'middle' });
  }
  function numBadge(cx, cy, r, n, a, outline) {
    return circle(cx, cy, r, outline ? ' fill="' + C.W + '" stroke="' + a + '" stroke-width="2.5"' : ' fill="' + a + '"') +
      textAt([String(n)], cx, cy + r * 0.4, r * 1.1, { bold: true, color: outline ? ink(a) : fgOn(a), anchor: 'middle' });
  }
  function star(cx, cy, r) {
    const p = [];
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = Math.PI / 5 * i - Math.PI / 2; p.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
    return poly(p, ' fill="' + C.R + '" stroke="' + C.K + '" stroke-width="1"');
  }
  function lineIcon(name, x, y, s, col, sw) {
    const p = AL.UIP[name]; if (!p) return '';
    return '<svg x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(s) + '" height="' + r1(s) + '" viewBox="0 0 24 24" overflow="visible" fill="none" stroke="' + col + '" color="' + col + '" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }
  function colorIcon(key, x, y, s) {
    const i = AL.ICONS[key];
    if (!i) { if (AL.needIcon) AL.needIcon(key); return ''; }
    return '<svg x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(s) + '" height="' + r1(s) + '" viewBox="0 0 64 64" overflow="visible">' + i.svg + '</svg>';
  }
  function anyIcon(el, x, y, s, col) { return el.uicon ? lineIcon(el.uicon, x, y, s, el.icolor || col) : (el.icon ? colorIcon(el.icon, x, y, s) : ''); }

  /* ---------- Formes ---------- */
  function shapeSVG(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h;
    const st = fill(el.fill) + stroke(el);
    let body = '', bx = x, by = y, bw = w, bh = h, pad = el.pad == null ? 8 : el.pad;
    switch (el.shape) {
      case 'frame': return frameSVG(el);
      case 'list': return listLayout(el, true).svg;
      case 'card': return cardSVG(el);
      case 'badge': return badgeSVG(el);
      case 'databox': return databoxSVG(el);
      case 'roundrect': { const r = Math.min(w, h) / 2; body = rect(x, y, w, h, r, st); bx = x + r * 0.4; bw = w - r * 0.8; break; }
      case 'ellipse': body = '<ellipse cx="' + r1(x + w / 2) + '" cy="' + r1(y + h / 2) + '" rx="' + r1(w / 2) + '" ry="' + r1(h / 2) + '"' + st + '/>'; bx = x + w * 0.15; bw = w * 0.7; by = y + h * 0.15; bh = h * 0.7; break;
      case 'diamond': body = poly([[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]], st); bx = x + w / 4; bw = w / 2; by = y + h / 4; bh = h / 2; break;
      case 'triangle': body = poly([[x + w / 2, y], [x + w, y + h], [x, y + h]], st); bx = x + w / 4; bw = w / 2; by = y + h * 0.42; bh = h * 0.58; break;
      case 'hexagon': body = poly([[x + w * 0.22, y], [x + w * 0.78, y], [x + w, y + h / 2], [x + w * 0.78, y + h], [x + w * 0.22, y + h], [x, y + h / 2]], st); bx = x + w * 0.16; bw = w * 0.68; break;
      case 'parallelogram': body = poly([[x + w * 0.2, y], [x + w, y], [x + w * 0.8, y + h], [x, y + h]], st); bx = x + w * 0.16; bw = w * 0.68; break;
      case 'blockarrow': body = poly([[x, y + h * 0.28], [x + w * 0.6, y + h * 0.28], [x + w * 0.6, y], [x + w, y + h / 2], [x + w * 0.6, y + h], [x + w * 0.6, y + h * 0.72], [x, y + h * 0.72]], st); bw = w * 0.7; break;
      case 'bubble': {
        const bh2 = h * 0.8, r = Math.min(12, bh2 / 3, w / 4), P = function (a, b) { return r1(a) + ' ' + r1(b); };
        body = '<path d="M' + P(x + r, y) + 'H' + r1(x + w - r) + 'Q' + P(x + w, y) + ' ' + P(x + w, y + r) + 'V' + r1(y + bh2 - r) + 'Q' + P(x + w, y + bh2) + ' ' + P(x + w - r, y + bh2) +
          'H' + r1(x + w * 0.36) + 'L' + P(x + w * 0.14, y + h) + 'L' + P(x + w * 0.2, y + bh2) + 'H' + r1(x + r) + 'Q' + P(x, y + bh2) + ' ' + P(x, y + bh2 - r) + 'V' + r1(y + r) + 'Q' + P(x, y) + ' ' + P(x + r, y) + 'Z"' + st + ' filter="url(#al-shadow)"/>';
        bh = bh2; if (el.pad == null) pad = 10; break;
      }
      case 'note': body = rect(x, y, w, h, 3, fill(el.fill) + stroke(el) + ' filter="url(#al-shadow)"'); if (el.pad == null) pad = 14; break;
      case 'text': body = rect(x, y, w, h, 0, ' fill="transparent"'); if (el.pad == null) pad = 4; if (el.text2) return body + richText(el, pad); break;
      case 'trace': body = '<path d="' + traceD(el) + '"' + st + ' stroke-linejoin="round"/>'; break;
      case 'anneau': body = anneauSVG(el); break;
      default: {
        const G = AL.xshapeGeo ? AL.xshapeGeo(el.shape, x, y, w, h) : null;
        if (G) {
          /* Formes comme Excel (js/formes.js) */
          body = (G.line ? rect(x, y, w, h, 0, ' fill="transparent"') + '<path d="' + G.d + '" fill="none"' + stroke(el) + ' stroke-linejoin="round"/>'
            : '<path d="' + G.d + '"' + st + ' stroke-linejoin="round"' + (el.shadow ? ' filter="url(#al-shadow)"' : '') + '/>');
          bx = G.box[0]; by = G.box[1]; bw = G.box[2]; bh = G.box[3];
          break;
        }
        body = rect(x, y, w, h, el.radius == null ? 6 : el.radius, st + (el.shadow ? ' filter="url(#al-shadow)"' : ''));
      }
    }
    if (el.padL) { bx += el.padL; bw -= el.padL; }
    return body + textBlock(el.text, bx, by, bw, bh, { fs: el.fs, bold: el.bold, color: el.color, align: el.align, valign: el.valign, pad: pad, italic: el.italic, ls: el.ls, lh: el.lh, caps: el.caps });
  }
  /* Tracé libre : points de 0 à 1, étirés à la taille de la forme */
  function traceD(el) {
    let ax = 0;
    return String(el.pd || '').replace(/[^MLCQZ0-9 .,-]/g, '').slice(0, 1200).replace(/[MLCQZ]|-?\d*\.?\d+/g, function (q) {
      if (/[MLCQZ]/.test(q)) { ax = 0; return q; }
      const v = ax++ % 2 ? el.y + parseFloat(q) * el.h : el.x + parseFloat(q) * el.w; return String(r1(v));
    });
  }
  /* Anneau de niveau : part de cercle selon val (0 à 1) */
  function anneauSVG(el) {
    const v = Math.max(0.02, Math.min(1, Number(el.val) || 0)), r = Math.min(el.w, el.h) / 2, cx = el.x + el.w / 2, cy = el.y + el.h / 2, a = v * 2 * Math.PI - Math.PI / 2, hit = circle(cx, cy, r, ' fill="transparent"');
    if (v >= 0.995) return hit + circle(cx, cy, r, ' fill="none"' + stroke(el));
    return hit + '<path d="M' + r1(cx) + ' ' + r1(cy - r) + 'A' + r1(r) + ' ' + r1(r) + ' 0 ' + (v > 0.5 ? 1 : 0) + ' 1 ' + r1(cx + r * Math.cos(a)) + ' ' + r1(cy + r * Math.sin(a)) + '" fill="none"' + stroke(el) + ' stroke-linecap="round"/>';
  }
  function richText(el, pad) {
    const fs = el.fs || 16, b = el.bold, t1 = String(el.text || ''), t2 = String(el.text2 || '');
    const tot = tw(t1, fs, b) + tw(t2, fs, b);
    const sx = el.align === 'center' ? el.x + (el.w - tot) / 2 : el.align === 'right' ? el.x + el.w - pad - tot : el.x + pad;
    return '<text x="' + r1(sx) + '" y="' + r1(el.y + pad + fs * 0.92) + '" font-family="' + CUR.f + '" font-size="' + fs + '" font-weight="' + (b ? 700 : 400) + '"' + (el.italic ? ' font-style="italic"' : '') + '>' +
      '<tspan fill="' + (el.color || C.K) + '">' + esc(t1).replace(/ $/, ' ') + '</tspan><tspan fill="' + (el.color2 || C.B) + '">' + esc(t2) + '</tspan></text>';
  }

  /* Diapositive : page numérotée (1, 2, 3…) ; en présentation seule la page et son contenu restent */
  function slideSVG(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h, a = el.accent || '#360617', fs = Math.max(16, Math.min(44, Math.round(Math.min(w, h * 1.6) / 34)));
    const lab = String(el.num || '?'), ti = String(el.title || '').replace(/\s+/g, ' ').trim(), tw = Math.round(fs * (0.9 + lab.length * 0.62) + (ti ? fs * 0.6 + ti.length * fs * 0.52 : 0) + fs * 0.9), th = Math.round(fs * 1.7);
    let out = '<g class="sl-pg">' + rect(x, y, w, h, 0, fill(el.fill || C.W) + ' pointer-events="none"') + '</g>';
    out += '<g class="sl-bd">' + rect(x, y, w, h, 0, ' fill="none" stroke="' + a + '" stroke-width="' + Math.max(2, fs / 9).toFixed(1) + '" stroke-dasharray="' + (fs * 0.5).toFixed(0) + ' ' + (fs * 0.3).toFixed(0) + '" pointer-events="none"') +
      rect(x, y, w, h, 0, ' fill="none" stroke="transparent" stroke-width="' + Math.max(10, fs * 0.7).toFixed(0) + '" pointer-events="stroke"') + '</g>';
    out += '<g class="sl-tab">' + rect(x, y - th - fs * 0.3, tw, th, fs * 0.35, ' fill="' + a + '"') +
      textAt([lab], x + fs * 0.55, y - th / 2 - fs * 0.3 + fs * 0.36, fs, { bold: true, color: '#FFFFFF' }) +
      (ti ? textAt([ti], x + fs * (0.9 + lab.length * 0.62) + fs * 0.25, y - th / 2 - fs * 0.3 + fs * 0.33, fs * 0.82, { color: '#FFFFFF' }) : '') + '</g>';
    return out;
  }
  function frameSVG(el) {
    if (el.fstyle === 'slide') return slideSVG(el);
    /* page A4 (CV) : la feuille laisse passer les clics */
    if (el.fstyle === 'page') return rect(el.x, el.y, el.w, el.h, 0, fill(el.fill || C.W) + ' filter="url(#al-shadow)" pointer-events="none"');
    const x = el.x, y = el.y, w = el.w, h = el.h, a = el.accent || C.B, fs = el.fs || 18;
    const r = Math.min(el.radius == null ? 16 : el.radius, w / 2, h / 2), sw = el.sw == null ? 2.5 : el.sw, ttl = el.titleColor || ink(a);
    // le fond laisse passer les clics : on sélectionne une zone par son cadre ou son titre
    let out = rect(x, y, w, h, r, fill(el.fill || C.W) + ' stroke="' + a + '" stroke-width="' + sw + '"' + (el.dash && el.dash !== 'solid' ? ' stroke-dasharray="' + dashArr(el.dash, 2) + '"' : '') + ' pointer-events="none"');
    out += rect(x, y, w, h, r, ' fill="none" stroke="transparent" stroke-width="10" pointer-events="stroke"');
    if (el.wm) out += textAt([el.wm], x + w - 26, y + h - 16, Math.min(h * 0.62, w * 0.42), { bold: true, color: a, anchor: 'end', op: 0.06 });
    if (el.fstyle === 'band') {
      const bh = Math.max(44, fs * 2.5), fg = fgOn(a);
      out += '<path d="M' + x + ' ' + r1(y + bh) + 'V' + r1(y + r) + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(x + r) + ' ' + y + 'H' + r1(x + w - r) + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(x + w) + ' ' + r1(y + r) + 'V' + r1(y + bh) + 'Z" fill="' + a + '"/>';
      let tx = x;
      if (el.letter) { const cr = bh * 0.32; out += letterBadge(x + 14 + cr, y + bh / 2, cr, el.letter, fg, a); tx = x + 14 + 2 * cr; }
      let tw = x + w - tx;
      if (el.subtitle) { const sf = fs * 0.56; out += textAt([String(el.subtitle).toUpperCase()], x + w - 16, y + bh / 2 + sf * 0.36, sf, { bold: true, color: fg, anchor: 'end', op: 0.72, ls: 1.2 }); tw -= String(el.subtitle).length * sf * 0.78 + 16; }
      out += textBlock(el.title, tx, y, Math.max(40, tw), bh, { fs: fs, bold: true, color: fg, align: 'left', valign: 'middle', pad: 12 });
    } else if (el.fstyle === 'side') {
      const bw = el.bw || Math.min(92, w * 0.2), fg = fgOn(a);
      out += '<path d="M' + r1(x + bw) + ' ' + y + 'H' + r1(x + r) + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 0 ' + x + ' ' + r1(y + r) + 'V' + r1(y + h - r) + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 0 ' + r1(x + r) + ' ' + r1(y + h) + 'H' + r1(x + bw) + 'Z" fill="' + a + '"/>';
      let iy = y + 20;
      if (el.letter) { const cr = bw * 0.33; out += letterBadge(x + bw / 2, y + 18 + cr, cr, el.letter, 'none', fg, fg); iy = y + 18 + 2 * cr + 18; }
      if (el.bandIcons && el.bandIcons.length) {
        const s = Math.min(30, bw * 0.32), step = Math.min(s + 14, (y + h - 12 - iy) / el.bandIcons.length);
        el.bandIcons.forEach(function (k, i) { out += lineIcon(k, x + bw / 2 - s / 2, iy + i * step + (step - s) / 2, s, fg, 1.7); });
      }
      const tx = x + bw + 32, f1 = fs * 1.35, f2 = fs * 0.85;
      out += textAt([el.title || ''], tx, y + 22 + f1 * 0.9, f1, { bold: true, color: ttl });
      let ly = y + 22 + f1 + 12;
      if (el.subtitle) { out += textAt([el.subtitle], tx, ly + f2 * 0.9, f2, { bold: true, color: ttl }); ly += f2 + 10; }
      out += '<path d="M' + r1(tx) + ' ' + r1(ly) + 'H' + r1(x + w - 64) + '" stroke="' + a + '" stroke-width="2"/>' + circle(x + w - 64, ly, 4.5, ' fill="' + a + '"');
    } else {
      let hx0 = x + 16, hx1 = x + w - 16;
      const hy = y + 14, is = el.isz || 40, lr = el.lr || 22;
      if (el.letter) { out += letterBadge(hx0 + lr, hy + lr, lr, el.letter, a, fgOn(a)); hx0 += 2 * lr + 12; }
      if (el.icon || el.uicon) { out += anyIcon(el, hx0, hy - 2, is, a); hx0 += is + 10; }
      if (el.icon2) { out += colorIcon(el.icon2, hx1 - is, hy - 2, is); hx1 -= is + 10; }
      if (el.title) {
        const ls = wrap(el.title, Math.max(20, hx1 - hx0), fs, true), center = el.talign === 'center';
        const tH = ls.length * fs * 1.25 + (el.subtitle ? fs * 0.95 : 0);
        const blockH = Math.max(tH, el.letter ? 2 * lr : 0, (el.icon || el.uicon) ? is - 4 : 0);
        const ty = hy + (blockH - tH) / 2 + fs * 0.92, tx = center ? (hx0 + hx1) / 2 : hx0;
        out += textAt(ls, tx, ty, fs, { bold: true, color: ttl, anchor: center ? 'middle' : 'start' });
        if (el.subtitle) out += textAt([el.subtitle], tx, ty + ls.length * fs * 1.25 - fs * 0.25 + fs * 0.72, fs * 0.72, { color: C.K2, anchor: center ? 'middle' : 'start' });
      }
    }
    return out;
  }

  /* Liste riche : cadre, icône, titre, puces et lignes stylées
     # titre de section · * ligne mise en avant · ~ couleur 2 · ! couleur 3 · > ligne sans puce */
  function listLayout(el, draw) {
    const x = el.x, y = el.y, w = el.w, fs = el.fs || 15, a = el.accent || C.B;
    const boxed = (el.fill && el.fill !== 'none') || (el.stroke && el.stroke !== 'none');
    const pad = el.pad != null ? el.pad : (boxed ? 11 : 6), ind = el.bullet === 'none' ? 0 : fs * 1.35;
    let out = '';
    if (draw) out += rect(x, y, w, el.h, el.radius == null ? 10 : el.radius, fill(el.fill) + stroke(el, 0) + (el.shadow ? ' filter="url(#al-shadow)"' : ''));
    let cx0 = x + pad, cw = w - 2 * pad;
    const hasIcon = !!(el.uicon || el.icon);
    if (hasIcon && el.iconPos === 'left') {
      const s = el.isz || Math.min(50, w * 0.2), colW = s + 18;
      if (draw) {
        out += anyIcon(el, x + 9, y + (el.h - s) / 2, s, a);
        out += '<path d="M' + r1(x + colW) + ' ' + r1(y + 10) + 'V' + r1(y + el.h - 10) + '" stroke="' + (el.stroke && el.stroke !== 'none' ? el.stroke : C.KM) + '" stroke-width="1.2"/>';
      }
      cx0 = x + colW + 10; cw = x + w - pad - cx0;
    }
    let cy = y + pad;
    if (el.title) {
      const tf = el.tfs || fs * 1.15, tcol = el.titleColor || ink(a);
      let tx = cx0, tW = cw, iconS = 0;
      if (el.num && el.numPos === 'edge') {
        const r = Math.min(20, tf * 1.2);
        if (draw) out += numBadge(x, cy + tf * 0.62, r, el.num, el.numColor || a, true);
      } else if (el.num) {
        const r = tf * 0.78;
        if (draw) out += numBadge(tx + r, cy + tf * 0.62, r, el.num, el.numColor || a, false);
        tx += 2 * r + 7; tW -= 2 * r + 7;
      }
      if (hasIcon && el.iconPos !== 'left') {
        iconS = el.isz || tf * 1.7;
        if (draw) out += anyIcon(el, tx, cy + (tf * 1.25 - iconS) / 2, iconS, a);
        tx += iconS + 8; tW -= iconS + 8;
      }
      const tls = wrap(el.title, Math.max(10, tW), tf, true), center = el.talign === 'center';
      if (draw) out += textAt(tls, center ? tx + tW / 2 : tx, cy + tf * 0.92, tf, { bold: true, color: tcol, anchor: center ? 'middle' : 'start' });
      cy += Math.max(tls.length * tf * 1.25, iconS * 0.85) + fs * 0.5;
    }
    let n = 0;
    String(el.text || '').split('\n').forEach(function (p) {
      if (!p.trim()) { cy += fs * 0.6; return; }
      let kind = 'bullet', col = el.color || C.K, bold = false, size = fs;
      const c0 = p.charAt(0);
      if (c0 === '*') { bold = true; col = ink(a); p = p.slice(1).trim(); }
      else if (c0 === '#') { kind = 'plain'; bold = true; col = el.hcolor || ink(a); size = el.hfs || fs; p = p.slice(1).trim(); }
      else if (c0 === '~') { kind = 'plain'; col = el.color2 || C.G; p = p.slice(1).trim(); }
      else if (c0 === '!') { kind = 'plain'; col = el.color3 || C.R; p = p.slice(1).trim(); }
      else if (c0 === '>') { kind = 'plain'; p = p.slice(1).trim(); }
      if (el.bullet === 'none') kind = 'plain';
      const myInd = kind === 'plain' ? 0 : ind;
      const lls = wrap(p, Math.max(10, cw - myInd), size, bold);
      if (draw) {
        if (kind === 'bullet') {
          n++;
          const bxc = cx0 + ind * 0.36, mid = cy + size * 0.6, bc = el.bcolor || a;
          if (el.bullet === 'check') {
            out += circle(bxc, mid, size * 0.5, ' fill="' + bc + '"') + '<path d="M' + r1(bxc - size * 0.23) + ' ' + r1(mid) + 'l' + r1(size * 0.16) + ' ' + r1(size * 0.17) + ' ' + r1(size * 0.3) + ' ' + r1(-size * 0.32) + '" fill="none" stroke="' + fgOn(bc) + '" stroke-width="' + r1(Math.max(1.4, size * 0.12)) + '" stroke-linecap="round" stroke-linejoin="round"/>';
          } else if (el.bullet === 'num') out += textAt([n + '.'], bxc, cy + size * 0.92, size, { bold: true, color: ink(bc), anchor: 'middle' });
          else out += circle(bxc, mid, Math.max(1.8, size * 0.19), ' fill="' + bc + '"');
        }
        const center = el.align === 'center' && kind === 'plain';
        out += textAt(lls, center ? cx0 + cw / 2 : cx0 + myInd, cy + size * 0.92, size, { bold: bold, color: col, anchor: center ? 'middle' : 'start', lh: 1.3, italic: el.italic });
      }
      cy += lls.length * size * 1.3 + fs * (el.gap == null ? 0.25 : el.gap);
    });
    return { svg: out, h: cy - y + pad };
  }
  function listHeight(el) { return listLayout(el, false).h; }

  function cardSVG(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h, a = el.accent || C.B, r = el.radius == null ? 10 : el.radius;
    const sc = el.stroke === 'none' ? 'none' : (el.stroke || a);
    let out = rect(x, y, w, h, r, fill(el.fill || C.W) + ' stroke="' + sc + '" stroke-width="' + (sc === 'none' ? 0 : (el.sw == null ? 1.5 : el.sw)) + '"' + (el.shadow ? ' filter="url(#al-shadow)"' : ''));
    let tx = x, tW = w;
    if (el.num && el.numPos === 'edge') {
      const cr = Math.min(20, h * 0.4);
      out += numBadge(x, y + h / 2, cr, el.num, el.numColor || a, true);
      tx = x + cr + 4; tW = w - cr - 4;
    } else if (el.num) {
      const cr = Math.min(17, h * 0.32), cx = x + 10 + cr;
      out += numBadge(cx, y + h / 2, cr, el.num, el.numColor || a, true);
      tx = x + 14 + 2 * cr; tW = w - (tx - x);
    } else if (el.uicon || el.icon) {
      const s = el.isz || Math.min(54, h - 14);
      out += anyIcon(el, x + 12, y + (h - s) / 2, s, a);
      tx = x + 22 + s; tW = w - (tx - x);
    } else if (!el.nobar) {
      out += rect(x + 1.5, y + 9, 4, Math.max(0, h - 18), 2, ' fill="' + a + '"');
      tx = x + 6; tW = w - 6;
    }
    return out + textBlock(el.text, tx, y, tW, h, { fs: el.fs || 14, bold: el.bold, color: el.color || C.K, align: el.align || 'center', valign: 'middle', pad: el.pad == null ? 10 : el.pad, italic: el.italic, ls: el.ls });
  }

  function badgeSVG(el) {
    const cx = el.x + el.w / 2, cy = el.y + el.h / 2;
    const body = el.sq ? rect(el.x, el.y, el.w, el.h, Math.min(el.w, el.h) * 0.18, fill(el.fill || C.B) + stroke(el, 0))
      : circle(cx, cy, Math.max(1, Math.min(el.w, el.h) / 2 - 1.5), fill(el.fill || C.B) + stroke(el, 3));
    return body + textBlock(el.text, el.x, el.y, el.w, el.h, { fs: el.fs || 28, bold: el.bold !== false, color: el.color || fgOn(el.fill || C.B), pad: 2 });
  }

  function databoxSVG(el) {
    const rows = String(el.text || '').split('\n'), n = Math.max(1, rows.length), rh = el.h / n, sc = el.stroke && el.stroke !== 'none' ? el.stroke : C.K;
    let out = rect(el.x, el.y, el.w, el.h, 2, fill(el.fill || C.W) + stroke(el, 1.5));
    rows.forEach(function (t, i) {
      const ry = el.y + i * rh;
      if (i) out += hline(el.x, el.x + el.w, ry, sc, 1);
      let tt = t, st = false;
      if (/★\s*$/.test(tt)) { st = true; tt = tt.replace(/\s*★\s*$/, ''); }
      out += textBlock(tt, el.x, ry, el.w, rh, { fs: el.fs || 13, bold: el.bold, color: el.color, align: el.align || 'center', pad: 4 });
      if (st) out += star(el.x + el.w - 16, ry + rh / 2, Math.min(10, rh * 0.36));
    });
    return out;
  }

  /* ---------- Icônes et images ---------- */
  /* Contour réel du dessin d'une icône (sans les marges de sa grille 64 × 64 ou 24 × 24), mesuré une fois */
  const IBOX = {}; let MEAS = null;
  function iconBox(el) {
    const ui = !!el.ui, key = ui ? 'u:' + el.ui + ':' + (el.isw || 1.8) : 'c:' + el.icon;
    if (IBOX[key]) return IBOX[key];
    const vb = ui ? 24 : 64; let b = null;
    if (!ui && /^flag[A-Z]/.test(el.icon || '')) b = { x: 4, y: 11, w: 56, h: 42 };
    /* contour mesuré d'avance (dessins découpés, dont la boîte calculée par le navigateur est trop grande) */
    else if (!ui && AL.ICONS[el.icon] && AL.ICONS[el.icon].box) { const q = AL.ICONS[el.icon].box; b = { x: q[0] - 0.5, y: q[1] - 0.5, w: q[2] + 1, h: q[3] + 1 }; }
    else if (typeof document !== 'undefined' && document.body) {
      const i = ui ? null : AL.ICONS[el.icon], p = ui ? AL.UIP[el.ui] : null;
      const inner = ui ? (p ? '<g fill="none" stroke="#000" stroke-width="' + (el.isw || 1.8) + '">' + p + '</g>' : '') : (i ? i.svg : '');
      if (inner) {
        if (!MEAS) { MEAS = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); MEAS.setAttribute('width', '64'); MEAS.setAttribute('height', '64'); MEAS.setAttribute('aria-hidden', 'true'); MEAS.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none'; document.body.appendChild(MEAS); }
        MEAS.setAttribute('viewBox', '0 0 ' + vb + ' ' + vb); MEAS.innerHTML = '<g>' + inner + '</g>';
        try { const r = MEAS.firstChild.getBBox(), m = ui ? (el.isw || 1.8) / 2 + 0.2 : 1; if (r.width > 0 && r.height > 0) b = { x: r.x - m, y: r.y - m, w: r.width + 2 * m, h: r.height + 2 * m }; } catch (e) { b = null; }
        MEAS.innerHTML = '';
      }
    }
    if (!b) return { x: 0, y: 0, w: vb, h: vb, vb: vb, tmp: true };
    b.vb = vb; IBOX[key] = b; return b;
  }
  function iconLabelH(el, w) { const fs = el.fs || 13, ls = el.showLabel !== false && el.label ? wrap(el.label, w + 40, fs, el.bold) : []; return ls.length ? ls.length * fs * 1.25 + 6 : 0; }
  /* Icône d'avant : boîte carrée avec marges. Elle devient une boîte ajustée au dessin, sans rien déplacer à l'écran */
  function iconFit(el) {
    if (!el || el.type !== 'icon' || el.ifit) return el;
    if (el.bg) { el.ifit = 1; return el; }
    const b = iconBox(el); if (b.tmp) return el;
    const lh = iconLabelH(el, el.w), s = Math.max(6, Math.min(el.w, el.h - lh)), u = s / b.vb;
    const ix = el.x + (el.w - s) / 2, iy = el.y + (el.h - lh - s) / 2;
    el.x = Math.round(ix + b.x * u); el.y = Math.round(iy + b.y * u); el.w = Math.max(6, Math.round(b.w * u));
    el.h = Math.round(el.w * b.h / b.w + iconLabelH(el, el.w)); el.ifit = 1;
    return el;
  }
  function iconFitH(el) { const b = iconBox(el); return Math.max(6, Math.round(el.w * b.h / b.w + iconLabelH(el, el.w))); }
  function iconSVG(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h, fs = el.fs || 13;
    const ls = el.showLabel !== false && el.label ? wrap(el.label, w + 40, fs, el.bold) : [];
    const lh = ls.length ? ls.length * fs * 1.25 + 6 : 0;
    const s = Math.max(6, Math.min(w, h - lh)), ix = x + (w - s) / 2, iy = y + (h - lh - s) / 2;
    let out = rect(x, y, w, h, 0, ' fill="transparent"');
    if (el.ifit && !el.bg) {
      /* boîte ajustée : le dessin remplit la largeur, le libellé suit juste dessous */
      const bx = iconBox(el), ah = Math.max(4, h - lh), k = Math.min(w / bx.w, ah / bx.h), cw = bx.w * k, ch = bx.h * k, cx = x + (w - cw) / 2, cy = y + (ah - ch) / 2;
      const vbx = [bx.x, bx.y, bx.w, bx.h].map(function (v) { return Math.round(v * 100) / 100; }).join(' ');
      if (el.ui) { const p = AL.UIP[el.ui]; if (p) { const col = el.icolor || C.B; out += '<svg x="' + r1(cx) + '" y="' + r1(cy) + '" width="' + r1(cw) + '" height="' + r1(ch) + '" viewBox="' + vbx + '" overflow="visible" fill="none" stroke="' + col + '" color="' + col + '" stroke-width="' + (el.isw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; } }
      else { const i = AL.ICONS[el.icon]; if (!i) { if (AL.needIcon) AL.needIcon(el.icon); } else out += '<svg x="' + r1(cx) + '" y="' + r1(cy) + '" width="' + r1(cw) + '" height="' + r1(ch) + '" viewBox="' + vbx + '" overflow="visible">' + i.svg + '</svg>'; }
    } else if (el.bg) {
      const bc = el.bgColor || C.KL;
      out += el.bg === 'square' ? rect(ix, iy, s, s, s * 0.2, fill(bc)) : circle(ix + s / 2, iy + s / 2, s / 2, fill(bc));
    }
    if (!el.ifit || el.bg) {
      const k = el.bg ? 0.62 : 1, s2 = s * k, ix2 = ix + (s - s2) / 2, iy2 = iy + (s - s2) / 2;
      out += el.ui ? lineIcon(el.ui, ix2, iy2, s2, el.icolor || C.B, el.isw) : colorIcon(el.icon, ix2, iy2, s2);
    }
    if (ls.length) {
      const ty = y + h - lh + 4;
      if (el.lbg) {
        const lw = Math.max.apply(null, ls.map(function (l) { return tw(l, fs, el.bold); })) + 8;
        out += rect(x + w / 2 - lw / 2, ty - 1, lw, ls.length * fs * 1.25 + 3, 2, fill(el.lbg));
      }
      out += textAt(ls, x + w / 2, ty + fs * 0.92, fs, { bold: el.bold, color: el.color || C.K, anchor: 'middle' });
    }
    return out;
  }
  function emojiSVG(el) {
    return rect(el.x, el.y, el.w, el.h, 0, ' fill="transparent"') +
      '<text x="' + r1(el.x + el.w / 2) + '" y="' + r1(el.y + el.h / 2) + '" font-size="' + r1(Math.min(el.w, el.h) * 0.84) + '" text-anchor="middle" dominant-baseline="central" font-family="\'Segoe UI Emoji\',\'Apple Color Emoji\',\'Noto Color Emoji\',sans-serif">' + esc(el.ch || '') + '</text>';
  }
  /* Photo découpée (rond, arche, hexagone…) : zoom pz, cadrage px et py de 0 à 1 */
  const MASQUES = {
    arche: 'M0 1L0 0.42C0 0.16 0.2 0 0.5 0C0.8 0 1 0.16 1 0.42L1 1Z', hexa: 'M0.5 0L0.95 0.25L0.95 0.75L0.5 1L0.05 0.75L0.05 0.25Z',
    goutte: 'M0.52 0.01C0.76 -0.02 0.98 0.16 0.99 0.42C1 0.7 0.86 0.98 0.56 0.99C0.26 1 0.02 0.84 0.01 0.55C0 0.26 0.24 0.04 0.52 0.01Z'
  };
  function photoSVG(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h, nw = Number(el.nw) || w, nh = Number(el.nh) || h, z = Math.max(1, Math.min(4, Number(el.pz) || 1)), s = Math.max(w / nw, h / nh) * z, iw = nw * s, ih = nh * s;
    const k = function (v, d) { v = v == null ? d : Number(v); return Math.max(0, Math.min(1, isFinite(v) ? v : d)); }, id = 'ph-' + String(el.id).replace(/[^\w-]/g, '');
    const F = function (a) { return el.mask === 'rond' ? '<ellipse cx="' + r1(x + w / 2) + '" cy="' + r1(y + h / 2) + '" rx="' + r1(w / 2) + '" ry="' + r1(h / 2) + '"' + a + '/>' : MASQUES[el.mask] ? '<path d="' + traceD({ pd: MASQUES[el.mask], x: x, y: y, w: w, h: h }) + '"' + a + '/>' : rect(x, y, w, h, el.mask === 'arrondi' ? Math.min(w, h) * 0.12 : 0, a); };
    return '<clipPath id="' + id + '">' + F('') + '</clipPath><g clip-path="url(#' + id + ')"><image href="' + esc(el.href) + '" x="' + r1(x - (iw - w) * k(el.px, 0.5)) + '" y="' + r1(y - (ih - h) * k(el.py, 0.3)) + '" width="' + r1(iw) + '" height="' + r1(ih) + '" preserveAspectRatio="none"/></g>' +
      F(' fill="transparent"' + (el.stroke && el.stroke !== 'none' ? stroke(el) : ''));
  }
  function imageSVG(el) {
    if (el.mask) return photoSVG(el);
    return rect(el.x, el.y, el.w, el.h, 0, ' fill="transparent"') +
      '<image href="' + esc(el.href) + '" x="' + r1(el.x) + '" y="' + r1(el.y) + '" width="' + r1(el.w) + '" height="' + r1(el.h) + '" preserveAspectRatio="xMidYMid meet"/>';
  }

  /* ---------- Plan 2D : objets à l'échelle (1 unité = 1 cm), cotes automatiques ---------- */
  function m2(v) { return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function m1(v) { return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  AL.m2 = m2;
  const PLAN_STYLE = {
    mur: ['#4B5563', '#374151'], cloison: ['#9CA3AF', '#6B7280'], zone: ['#E4EEFC', '#1F6FE5'], allee: ['#FEF6D8', '#D9A40A'], porte: ['#FFFFFF', '#374151'], portail: ['#E5E7EB', '#374151'],
    fenetre: ['#E0F2FE', '#0369A1'], poteau: ['#374151', '#1F2937'], rack: ['#DCE6F2', '#1F4E79'], rack2: ['#DCE6F2', '#1F4E79'], palette: ['#E8C9A0', '#8A5A2B'], etabli: ['#E2C79F', '#7A5230'], machine: ['#CBD5E1', '#334155'],
    armoire: ['#E5E7EB', '#6B7280'], bureau: ['#EAD9C2', '#8A6A44'], table: ['#EAD9C2', '#8A6A44'], chariot: ['#F5B30F', '#1F2937'], transpalette: ['#F28C1A', '#1F2937'], convoyeur: ['#E5E7EB', '#475569'],
    escalier: ['#F3F4F6', '#4B5563'], quai: ['#E5E7EB', '#374151'], camion: ['#DBEAFE', '#1E3A8A'], benne: ['#BBF7D0', '#15803D'], extincteur: ['#DC2626', '#991B1B'], sortie: ['#16A34A', '#14532D'],
    poste: ['#DDF3E3', '#2E9E4B'], personne: ['#93C5FD', '#1E3A8A'], vide: ['#F8FAFC', '#94A3B8'],
    vitree: ['#DBEAFE', '#1D4ED8'], sol: ['#F3F4F6', '#9CA3AF'], porte2: ['#FFFFFF', '#374151'], coulissante: ['#FFFFFF', '#374151'], ouverture: ['#FFFFFF', '#374151'],
    pieton: ['#DCFCE7', '#15803D'], danger: ['#FEF3C7', '#B45309'], rayonnage: ['#E5E7EB', '#475569'], bac: ['#FDE68A', '#B45309'], casier: ['#CBD5E1', '#334155'],
    gerbeur: ['#F28C1A', '#1F2937'], presse: ['#94A3B8', '#1E293B'], tour: ['#CBD5E1', '#334155'], chaise: ['#475569', '#1F2937'], ria: ['#DC2626', '#7F1D1D'],
    douche: ['#22C55E', '#14532D'], barriere: ['#F5B30F', '#1F2937'], poubelle: ['#16A34A', '#14532D'], route: ['#5C5F63', '#FFFFFF'], parking: ['#5C5F63', '#FFFFFF'], rondpoint: ['#5C5F63', '#FFFFFF']
  };
  /* Surface d'un polygone (sol d'une pièce), en m² */
  function polyArea(el) {
    const p = el.pts || [[0, 0], [1, 0], [1, 1], [0, 1]]; let a = 0;
    for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }
    return Math.abs(a) / 2 * el.w * el.h / 10000;
  }
  AL.planArea = function (el) { return el.ptype === 'sol' ? polyArea(el) : el.w * el.h / 10000; };
  AL.PLAN_STYLE = PLAN_STYLE;
  /* Style « architecte » : murs pleins, menuiseries et mobilier au trait, noms et surfaces au centre des pièces */
  const INK = '#1F2937';
  const ARCHI_SOL = { parquet: '#F7F0E6', carrelage: '#EEF2F5', beton: '#F3F4F6', resine: '#F1F5F9', herbe: '#E7F1DE', paves: '#EFEBE6', gravier: '#F1EFEA', enrobe: '#E8E9EB' };
  /* couleur assombrie (bordure d'un passage piétons de couleur choisie) */
  AL.fonce = function (hex, k) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return '#15803D';
    const n = parseInt(m[1], 16), c = function (v) { return Math.max(0, Math.round(v * (1 - k))); };
    return '#' + [c(n >> 16 & 255), c(n >> 8 & 255), c(n & 255)].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  };
  const ARCHI_KEEP = { zone: 1, allee: 1, pieton: 1, danger: 1, quai: 1, sol: 1, route: 1, parking: 1, rondpoint: 1 };
  /* Point d'étiquette d'une pièce : centre de gravité, ou point intérieur le plus dégagé (pièce en L, en U…) */
  function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  function edgeDist(P, x, y) {
    let m = Infinity;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const ax = P[j][0], ay = P[j][1], dx = P[i][0] - ax, dy = P[i][1] - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
      m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    return m;
  }
  function labelPt(P, x, y, w, h) {
    let a = 0, gx = 0, gy = 0;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const c = P[j][0] * P[i][1] - P[i][0] * P[j][1]; a += c; gx += (P[j][0] + P[i][0]) * c; gy += (P[j][1] + P[i][1]) * c; }
    if (Math.abs(a) > 1e-6) { gx /= 3 * a; gy /= 3 * a; } else { gx = x + w / 2; gy = y + h / 2; }
    if (P.length <= 4 || (inPoly(P, gx, gy) && edgeDist(P, gx, gy) > Math.min(w, h) * 0.22)) return [gx, gy];
    let best = [gx, gy], bd = -1;
    for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const px = x + w * i / 16, py = y + h * j / 16; if (!inPoly(P, px, py)) continue; const d = edgeDist(P, px, py); if (d > bd) { bd = d; best = [px, py]; } }
    return best;
  }
  function planSVG(el) {
    const OA = { portefenetre: 'porte2', baie: 'coulissante', garage: 'portail', porterapide: 'portail' };
    const AR = !!AL.R.planArchi, HID = AL.R.planHide || {};
    const x = el.x, y = el.y, w = el.w, h = el.h, t = OA[el.ptype] || el.ptype || 'vide', st = PLAN_STYLE[el.ptype] || PLAN_STYLE[t] || PLAN_STYLE.vide;
    const f = AR && !ARCHI_KEEP[t] ? (t === 'poteau' ? INK : '#FFFFFF') : el.fill || st[0], s = AR && !ARCHI_KEEP[t] ? INK : el.stroke || st[1], L = Math.max(w, h), S = Math.min(w, h), hor = w >= h, vert = !hor, cx = x + w / 2, cy = y + h / 2;
    /* secteurs au sol de couleur choisie : bordure, marquages et nom assortis, plus foncés */
    const sF = el.fill && !el.stroke && !AR && AL.PLAN_FLOOR[t] ? AL.fonce(el.fill, 0.45) : s, tF = el.fill && !el.stroke && !AR ? AL.fonce(el.fill, 0.6) : null;
    const fs = el.fs || Math.max(11, Math.min(34, S * 0.22, L * 0.12)), dimOn = el.showDim !== false && !AR, nm = el.name || '';
    const dims = m2(w / 100) + ' × ' + m2(h / 100) + ' m';
    let o = '';
    const ln = function (x1, y1, x2, y2, c, sw, extra) { return '<path d="M' + r1(x1) + ' ' + r1(y1) + 'L' + r1(x2) + ' ' + r1(y2) + '" stroke="' + c + '" stroke-width="' + (sw || 1.5) + '"' + (extra || '') + '/>'; };
    /* texte centré en (px, py) ; dans la longueur de l'objet (pivoté si l'objet est vertical) */
    const lab = function (txt, px, py, size, col, bold) {
      if (!txt) return '';
      const ls = wrap(txt, Math.max(30, L - 10), size, bold);
      const body = textAt(ls, px, py - (ls.length - 1) * size * 0.62 + size * 0.34, size, { bold: bold, color: col || C.K, anchor: 'middle' });
      return vert ? '<g transform="rotate(-90 ' + r1(px) + ' ' + r1(py) + ')">' + body + '</g>' : body;
    };
    /* décalage « au-dessus / en dessous » du centre, converti à gauche / à droite pour un objet vertical */
    const at = function (d) { return vert ? [cx + d, cy] : [cx, cy + d]; };
    const nameDims = function (col) {
      if (!nm && !dimOn) return '';
      if (nm && dimOn && S >= fs * 2.7) { const a = at(-fs * 0.55), b = at(fs * 0.72); return lab(nm, a[0], a[1], fs, col || '#1F2937', true) + lab(dims, b[0], b[1], fs * 0.68, '#374151', false); }
      return lab(nm || dims, cx, cy, nm ? fs : fs * 0.72, col || '#1F2937', !!nm);
    };
    if (t === 'modele3d') {
      const hr = /^data:image\/(webp|png|jpe?g);base64,[A-Za-z0-9+/=]+$/.test(el.href || '') ? el.href : '';
      const hc = hr && el.mid && AL.dessusPeint && AL.couleurOk(el.fill) ? AL.dessusPeint('idb:' + el.mid, hr, el.fill) : hr;
      o += hr ? '<image href="' + hc + '" x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" preserveAspectRatio="none"/>' : rect(x, y, w, h, 4, ' fill="#E5E7EB" stroke="#6B7280" stroke-width="2" stroke-dasharray="10 6"');
      const lb = nameDims();
      return lb ? o + '<g stroke="#FFFFFF" stroke-width="' + r1(Math.max(2, fs * 0.22)) + '" stroke-linejoin="round" paint-order="stroke">' + lb + '</g>' : o;
    }
    if (t === 'batlog' && AL.batlogParts) {
      return AL.batlogParts(el, true).map(function (p) { const o2 = planSVG(p); return p.rot ? '<g transform="rotate(' + r1(p.rot) + ' ' + r1(p.x + p.w / 2) + ' ' + r1(p.y + p.h / 2) + ')">' + o2 + '</g>' : o2; }).join('');
    }
    if (AL.MODELS && AL.MODELS[t] && !AL.MODELS[t].keep) {
      /* portail coulissant inséré dans un mur : le mur est ouvert sous le portail, comme pour une porte */
      if (t === 'portailcoul' && el.mur > 0) o += rect(x, cy - el.mur / 2 - 1, w, el.mur + 2, 0, ' fill="#FFFFFF"');
      o += '<g transform="translate(' + r1(x) + ' ' + r1(y) + ')">' + (AR && AL.modelTopMono ? AL.modelTopMono(el) : AL.modelTop(el)) + '</g>';
      const lb = nameDims();
      return lb ? o + '<g stroke="#FFFFFF" stroke-width="' + r1(Math.max(2, fs * 0.22)) + '" stroke-linejoin="round" paint-order="stroke">' + lb + '</g>' : o;
    }
    switch (t) {
      case 'mur': case 'cloison': case 'vitree': {
        if (AR) return t === 'vitree' ? rect(x, y, w, h, 0, ' fill="#FFFFFF" stroke="' + INK + '" stroke-width="1.6"') + (hor ? ln(x, cy, x + w, cy, INK, 1.1) : ln(cx, y, cx, y + h, INK, 1.1)) : rect(x, y, w, h, 0, ' fill="' + INK + '"');
        o += rect(x, y, w, h, 0, ' fill="' + f + '" stroke="' + s + '" stroke-width="1"');
        if (t === 'vitree') o += hor ? ln(x, cy, x + w, cy, s, 1.2) : ln(cx, y, cx, y + h, s, 1.2);
        const ax = el.ax ? L - S : L;
        if (dimOn && ax >= 80) { const p = hor ? [cx, y - 18] : [x - 18, cy]; o += lab(m2(ax / 100) + ' m', p[0], p[1], Math.max(13, Math.min(26, ax * 0.03)), '#374151', true); }
        return o;
      }
      case 'sol': {
        const pt = (el.pts || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return [x + q[0] * w, y + q[1] * h]; });
        const rv = el.rev && AL.REV && AL.REV[el.rev], PAT = { parquet: [120, 40, 'M0 0H120M0 20H120M40 0V20M100 20V40'], carrelage: [60, 60, 'M0 0H60M0 0V60'], paves: [20, 10, 'M0 0H20M0 0V10'], resine: [200, 200, 'M0 0H200M0 0V200'], beton: [400, 400, 'M0 0H400M0 0V400'] };
        o += AR ? poly(pt, ' fill="' + (el.fill || (rv && ARCHI_SOL[el.rev]) || '#FFFFFF') + '" stroke="#CBD5E1" stroke-width="1.5"') : poly(pt, ' fill="' + (rv && !el.fill ? rv[1] : f) + '" stroke="' + sF + '" stroke-width="2"');
        if (rv && PAT[el.rev]) { const pd = 'sr' + String(el.id || '').replace(/[^a-z0-9]/gi, '') + el.rev, q = PAT[el.rev]; o += '<defs><pattern id="' + pd + '" patternUnits="userSpaceOnUse" x="' + r1(x) + '" y="' + r1(y) + '" width="' + q[0] + '" height="' + q[1] + '"><path d="' + q[2] + '" fill="none" stroke="#000000" stroke-opacity="' + (AR ? 0.07 : 0.16) + '" stroke-width="1.5"/></pattern></defs>' + poly(pt, ' fill="url(#' + pd + ')"'); }
        if (AL.R.floorGrid && !AR) o += poly(pt, ' fill="url(#al-flgrid)" pointer-events="none"');
        if (AR) return o;   /* noms et surfaces : dessinés au-dessus du mobilier (planLabels) */
        if (el.zs ? nm || el.showDim === true : nm || dimOn) {
          const lf = el.fs || Math.max(14, Math.min(40, S * 0.07));
          const et = !el.zs && (el.et | 0) > 0 ? 'R+' + Math.min(AL.ET_MAX || 9, el.et | 0) : '';
          o += textAt([(nm || (el.zs ? m1(polyArea(el)) + ' m²' : 'Pièce')) + (et && !dimOn ? ' (' + et + ')' : '')], x + 24, y + 24 + lf * 0.9, lf, { bold: !el.zs || !!nm, color: '#4B5563' });
          if (el.zs && !nm) return o;
          if (dimOn) o += textAt([m1(polyArea(el)) + ' m²' + (et ? ' · ' + et : '')], x + 24, y + 34 + lf * 1.85, lf * 0.72, { color: '#6B7280' });
        }
        return o;
      }
      case 'pieton': {
        o += rect(x, y, w, h, 0, ' fill="' + f + '" fill-opacity="0.85" stroke="' + sF + '" stroke-width="2"') + (AL.R.floorGrid ? rect(x, y, w, h, 0, ' fill="url(#al-flgrid)" pointer-events="none"') : '');
        const n = Math.max(2, Math.round(L / 50)), st = L / n;
        for (let i = 0; i < n; i++) o += hor ? rect(x + i * st + st * 0.2, y + 6, st * 0.5, h - 12, 0, ' fill="#FFFFFF"') : rect(x + 6, y + i * st + st * 0.2, w - 12, st * 0.5, 0, ' fill="#FFFFFF"');
        return o;
      }
      case 'danger': {
        const pid = 'pd-' + String(el.id).replace(/[^A-Za-z0-9_-]/g, '');
        o += '<defs><pattern id="' + pid + '" patternUnits="userSpaceOnUse" width="36" height="36" patternTransform="rotate(45)"><rect width="18" height="36" fill="#F5B30F"/><rect x="18" width="18" height="36" fill="#1F2937"/></pattern></defs>';
        o += rect(x, y, w, h, 0, ' fill="' + f + '" fill-opacity="0.7"') + (AL.R.floorGrid ? rect(x, y, w, h, 0, ' fill="url(#al-flgrid)" pointer-events="none"') : '') + rect(x + 7, y + 7, Math.max(1, w - 14), Math.max(1, h - 14), 0, ' fill="none" stroke="url(#' + pid + ')" stroke-width="14"');
        return o + nameDims(tF || '#92400E');
      }
      case 'zone': case 'vide':
        o += rect(x, y, w, h, 6, ' fill="' + f + '" fill-opacity="0.75" stroke="' + sF + '" stroke-width="3"' + (t === 'zone' ? ' stroke-dasharray="14 8"' : '')) + (AL.R.floorGrid ? rect(x, y, w, h, 0, ' fill="url(#al-flgrid)" pointer-events="none"') : '');
        o += textAt([nm || 'Zone'], x + 16, y + 14 + fs * 0.9, fs, { bold: true, color: tF || s });
        if (dimOn) o += textAt([dims + ' · ' + m1(w * h / 10000) + ' m²'], x + 16, y + 24 + fs * 1.85, fs * 0.7, { color: '#374151' });
        return o;
      case 'allee': {
        o += rect(x, y, w, h, 0, ' fill="' + f + '" fill-opacity="0.8"') + (AL.R.floorGrid ? rect(x, y, w, h, 0, ' fill="url(#al-flgrid)" pointer-events="none"') : '');
        const da = ' stroke-dasharray="24 14"';
        o += hor ? ln(x, y, x + w, y, sF, 4, da) + ln(x, y + h, x + w, y + h, sF, 4, da) : ln(x, y, x, y + h, sF, 4, da) + ln(x + w, y, x + w, y + h, sF, 4, da);
        o += lab((nm || 'Allée') + (dimOn ? ' · ' + m2(S / 100) + ' m' : ''), cx, cy, Math.min(fs, 30), tF || '#7A5A00', true);
        return o;
      }
      case 'route': case 'parking': {
        /* enrobé et marquages : voies, places et butées suivent la taille de l'objet */
        const COL = { m: '#FFFFFF', b: '#C9CDD2', s: '#D6D3D1' };
        o += rect(x, y, w, h, 0, ' fill="' + f + '"');
        AL.voirieParts(t, L, S).forEach(function (q) {
          const a = q.k === 's' ? ' stroke="#9CA3AF" stroke-width="1.5"' : '';
          o += hor ? rect(x + q.u, y + q.v, q.du, q.dv, q.k === 's' ? 3 : 0, ' fill="' + COL[q.k] + '"' + a) : rect(x + q.v, y + q.u, q.dv, q.du, q.k === 's' ? 3 : 0, ' fill="' + COL[q.k] + '"' + a);
        });
        return nm ? o + '<g stroke="#1F2937" stroke-width="' + r1(Math.max(2, fs * 0.22)) + '" stroke-linejoin="round" paint-order="stroke">' + lab(nm, cx, cy, Math.min(fs, 34), '#FFFFFF', true) + '</g>' : o;
      }
      case 'rondpoint': {
        /* anneau en enrobé, bande franchissable en pavés, bordure et îlot central : tout suit la taille de l'objet */
        const RP = AL.rondpoint(w, h), ell = function (dr, a) { return '<ellipse cx="' + r1(cx) + '" cy="' + r1(cy) + '" rx="' + r1(Math.max(1, w / 2 - dr)) + '" ry="' + r1(Math.max(1, h / 2 - dr)) + '"' + a + '/>'; };
        o += ell(0, ' fill="' + f + '"');
        if (RP.voies > 1) o += ell(RP.rw / 2, ' fill="none" stroke="#FFFFFF" stroke-width="12" stroke-dasharray="300 500"');
        o += ell(RP.rw, ' fill="#A9A39A"') + ell(RP.rw + RP.ap, ' fill="#E5E7EB"') + ell(RP.rw + RP.ap + RP.cb, ' fill="#7FB85E"');
        return nm ? o + '<g stroke="#14532D" stroke-width="' + r1(Math.max(2, fs * 0.22)) + '" stroke-linejoin="round" paint-order="stroke">' + lab(nm, cx, cy, Math.min(fs, 34), '#FFFFFF', true) + '</g>' : o;
      }
      case 'porte': case 'porte2': case 'coulissante': case 'ouverture': {
        if (t !== 'porte' || h <= w * 0.6) {
          const fl = el.flip || 0, hr = !!(fl & 1), dn = !!(fl & 2), fy = dn ? y + h : y, sg = dn ? 1 : -1;
          o += rect(x, y, w, h, 0, ' fill="#FFFFFF"') + (AR ? rect(x - 1.5, y, 3, h, 0, ' fill="' + INK + '"') + rect(x + w - 1.5, y, 3, h, 0, ' fill="' + INK + '"') : rect(x - 2, y, 4, h, 0, ' fill="' + s + '"') + rect(x + w - 2, y, 4, h, 0, ' fill="' + s + '"'));
          const leaf = function (hx, ox, len) {
            const sw = ((hx > ox) !== dn) ? 0 : 1;
            return ln(hx, fy, hx, fy + sg * len, s, AR ? 3 : 4) + '<path d="M' + r1(hx) + ' ' + r1(fy + sg * len) + 'A' + r1(len) + ' ' + r1(len) + ' 0 0 ' + sw + ' ' + r1(ox) + ' ' + r1(fy) + '" fill="none" stroke="' + s + '" stroke-width="' + (AR ? 1.3 : 1.8) + '"' + (AR ? '' : ' stroke-dasharray="6 5"') + '/>';
          };
          if (t === 'porte') o += hr ? leaf(x + w, x, w) : leaf(x, x + w, w);
          else if (t === 'porte2') o += leaf(x, cx, w / 2) + leaf(x + w, cx, w / 2);
          else if (t === 'coulissante') {
            const py = fy + sg * 9, x1 = hr ? x - w * 0.55 : x + w * 0.55;
            o += rect(x1, py - 3, w, 6, 1, ' fill="' + s + '"') + ln(cx - w * 0.22, py + sg * 14, cx + w * 0.22, py + sg * 14, s, 1.4, ' stroke-dasharray="5 4"');
          } else o += ln(x, y, x + w, y, s, 1.4, ' stroke-dasharray="8 6"') + ln(x, y + h, x + w, y + h, s, 1.4, ' stroke-dasharray="8 6"');
          if (dimOn && w >= 60) o += textAt([m2(w / 100) + ' m'], cx, (dn ? y - 8 : y + h + 8 + Math.max(11, Math.min(18, w * 0.12))), Math.max(11, Math.min(18, w * 0.12)), { color: '#374151', anchor: 'middle' });
          return o;
        }
        const r = S;
        o += rect(x, y, w, h, 0, ' fill="transparent"') + ln(x, y + h, x + r, y + h, '#9CA3AF', 3) + ln(x, y + h, x, y + h - r, s, 4);
        o += '<path d="M' + r1(x) + ' ' + r1(y + h - r) + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(x + r) + ' ' + r1(y + h) + '" fill="none" stroke="' + s + '" stroke-width="1.8" stroke-dasharray="6 5"/>';
        if (dimOn) o += textAt([m2(r / 100) + ' m'], x + r * 0.62, y + h - r * 0.22, Math.max(11, r * 0.15), { color: '#374151', anchor: 'middle' });
        return o;
      }
      case 'portail': {
        o += rect(x, y, w, h, 0, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"');
        for (let i = 1; i < 8; i++) o += hor ? ln(x + w * i / 8, y, x + w * i / 8, y + h, '#9CA3AF', 1.2) : ln(x, y + h * i / 8, x + w, y + h * i / 8, '#9CA3AF', 1.2);
        if (AR) return o;
        const p = hor ? [cx, y - 20] : [x - 20, cy];
        o += lab((nm || 'Porte') + (dimOn ? ' · ' + m2(L / 100) + ' m' : ''), p[0], p[1], Math.max(13, Math.min(24, L * 0.05)), '#374151', true);
        return o;
      }
      case 'fenetre':
        if (AR) return rect(x, y, w, h, 0, ' fill="#FFFFFF" stroke="' + INK + '" stroke-width="1.6"') + (hor ? ln(x, cy - h * 0.16, x + w, cy - h * 0.16, INK, 1) + ln(x, cy + h * 0.16, x + w, cy + h * 0.16, INK, 1) : ln(cx - w * 0.16, y, cx - w * 0.16, y + h, INK, 1) + ln(cx + w * 0.16, y, cx + w * 0.16, y + h, INK, 1));
        o += rect(x, y, w, h, 0, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + (hor ? ln(x, cy - h * 0.12, x + w, cy - h * 0.12, s, 1.2) + ln(x, cy + h * 0.12, x + w, cy + h * 0.12, s, 1.2) : ln(cx - w * 0.12, y, cx - w * 0.12, y + h, s, 1.2) + ln(cx + w * 0.12, y, cx + w * 0.12, y + h, s, 1.2));
        if (dimOn && L >= 60) { const p = hor ? [cx, y + h + 16] : [x + w + 16, cy]; o += lab(m2(L / 100) + ' m', p[0], p[1], Math.max(11, Math.min(18, L * 0.1)), '#0369A1', false); }
        return o;
      case 'rayonnage': {
        o += rect(x, y, w, h, 1, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"');
        const n = Math.max(1, Math.round(L / 100));
        for (let i = 1; i < n; i++) o += hor ? ln(x + i * L / n, y, x + i * L / n, y + h, s, 2) : ln(x, y + i * L / n, x + w, y + i * L / n, s, 2);
        o += hor ? ln(x, cy, x + w, cy, '#94A3B8', 1) : ln(cx, y, cx, y + h, '#94A3B8', 1);
        return o + (nm ? lab(nm, cx, cy, Math.min(fs, 20), '#1F2937', true) : '');
      }
      case 'bac':
        o += rect(x, y, w, h, 3, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"') + rect(x + 8, y + 8, Math.max(1, w - 16), Math.max(1, h - 16), 2, ' fill="none" stroke="' + s + '" stroke-width="1.2"');
        o += circle(x + w * 0.3, cy, S * 0.27, ' fill="#2563EB" stroke="#1E3A8A" stroke-width="1.5"') + circle(x + w * 0.7, cy, S * 0.27, ' fill="#2563EB" stroke="#1E3A8A" stroke-width="1.5"');
        return o;
      case 'casier': {
        o += rect(x, y, w, h, 2, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"');
        const n = Math.max(1, Math.round(L / 30));
        for (let i = 1; i < n; i++) o += hor ? ln(x + i * L / n, y, x + i * L / n, y + h, s, 1.2) : ln(x, y + i * L / n, x + w, y + i * L / n, s, 1.2);
        return o + (hor ? rect(x, y + h - 6, w, 6, 0, ' fill="' + s + '"') : rect(x + w - 6, y, 6, h, 0, ' fill="' + s + '"'));
      }
      case 'gerbeur': {
        const fk = L * 0.45, bd = L - fk;
        if (hor) o += rect(x + fk, y + h * 0.1, bd * 0.75, h * 0.8, 8, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + rect(x + fk - 6, y + h * 0.08, 8, h * 0.84, 2, ' fill="#374151"') + rect(x, y + h * 0.15, fk, h * 0.12, 1, ' fill="#6B7280"') + rect(x, y + h * 0.73, fk, h * 0.12, 1, ' fill="#6B7280"') + ln(x + fk + bd * 0.75, cy, x + L, cy, '#1F2937', 4);
        else o += rect(x + w * 0.1, y + fk, w * 0.8, bd * 0.75, 8, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + rect(x + w * 0.08, y + fk - 6, w * 0.84, 8, 2, ' fill="#374151"') + rect(x + w * 0.15, y, w * 0.12, fk, 1, ' fill="#6B7280"') + rect(x + w * 0.73, y, w * 0.12, fk, 1, ' fill="#6B7280"') + ln(cx, y + fk + bd * 0.75, cx, y + L, '#1F2937', 4);
        return o;
      }
      case 'tour':
        o += rect(x, y, w, h, 6, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"');
        o += hor ? rect(x + 6, y + 6, L * 0.22, h - 12, 4, ' fill="#64748B"') + circle(x + L * 0.22 + 22, cy, S * 0.22, ' fill="#1F2937"') + rect(x + w - L * 0.12 - 6, y + h * 0.3, L * 0.12, h * 0.4, 3, ' fill="#64748B"')
          : rect(x + 6, y + 6, w - 12, L * 0.22, 4, ' fill="#64748B"') + circle(cx, y + L * 0.22 + 22, S * 0.22, ' fill="#1F2937"') + rect(x + w * 0.3, y + h - L * 0.12 - 6, w * 0.4, L * 0.12, 3, ' fill="#64748B"');
        return o + nameDims();
      case 'presse':
        o += rect(x, y, w, h, 6, ' fill="' + f + '" stroke="' + s + '" stroke-width="3"') + rect(x + w * 0.25, y + h * 0.25, w * 0.5, h * 0.5, 4, ' fill="#1E293B" fill-opacity="0.75"');
        return o + nameDims('#FFFFFF');
      case 'chaise':
        return rect(x + w * 0.1, y + h * 0.25, w * 0.8, h * 0.7, 6, ' fill="' + f + '" stroke="' + s + '" stroke-width="1.5"') + rect(x + w * 0.1, y, w * 0.8, h * 0.2, 4, ' fill="' + s + '"');
      case 'ria':
        return rect(x, y, w, h, 4, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + circle(cx, cy, S * 0.32, ' fill="none" stroke="#FFFFFF" stroke-width="3"');
      case 'douche':
        return circle(cx, cy, S / 2, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + rect(cx - S * 0.08, cy - S * 0.3, S * 0.16, S * 0.6, 0, ' fill="#FFFFFF"') + rect(cx - S * 0.3, cy - S * 0.08, S * 0.6, S * 0.16, 0, ' fill="#FFFFFF"');
      case 'barriere':
        o += rect(x, y, w, h, 2, ' fill="' + f + '" stroke="' + s + '" stroke-width="1.5"');
        for (let i = 0; i < Math.floor(L / 40); i++) o += hor ? rect(x + i * 40 + 20, y, 20, h, 0, ' fill="#1F2937"') : rect(x, y + i * 40 + 20, w, 20, 0, ' fill="#1F2937"');
        return o;
      case 'poubelle':
        return circle(cx, cy, S / 2, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + circle(cx, cy, S * 0.3, ' fill="none" stroke="#FFFFFF" stroke-width="2"');
      case 'poteau':
        return rect(x, y, w, h, 2, ' fill="' + f + '" stroke="' + s + '" stroke-width="1"') + ln(x, y, x + w, y + h, '#9CA3AF', 1.2) + ln(x + w, y, x, y + h, '#9CA3AF', 1.2);
      case 'rack': {
        o += rect(x, y, w, h, 0, ' fill="' + f + '" stroke="' + s + '" stroke-width="3"');
        const n = Math.max(1, Math.round(L / (el.bay || 270))), step = L / n;
        for (let i = 0; i < n; i++) {
          const a = i * step;
          if (i) o += hor ? ln(x + a, y, x + a, y + h, s, 2.5) : ln(x, y + a, x + w, y + a, s, 2.5);
          o += hor ? ln(x + a, y, x + a + step, y + h, '#9DB6D3', 1) + ln(x + a + step, y, x + a, y + h, '#9DB6D3', 1) : ln(x, y + a, x + w, y + a + step, '#9DB6D3', 1) + ln(x + w, y + a, x, y + a + step, '#9DB6D3', 1);
        }
        const tx = (nm || 'Rack') + (dimOn ? ' · ' + dims : ''), tf = Math.min(fs, 24), tw2 = tw(tx, tf, true) + 20;
        o += vert ? rect(cx - tf * 0.75, cy - tw2 / 2, tf * 1.5, tw2, 4, ' fill="#FFFFFF" fill-opacity="0.9"') : rect(cx - tw2 / 2, cy - tf * 0.75, tw2, tf * 1.5, 4, ' fill="#FFFFFF" fill-opacity="0.9"');
        return o + lab(tx, cx, cy, tf, '#0F2A4A', true);
      }
      case 'palette':
        o += rect(x, y, w, h, 2, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"');
        for (let i = 0; i < 5; i++) { const p = (i + 0.5) / 5; o += hor ? rect(x + w * p - w * 0.05, y + 4, w * 0.1, h - 8, 1, ' fill="#C89B67"') : rect(x + 4, y + h * p - h * 0.05, w - 8, h * 0.1, 1, ' fill="#C89B67"'); }
        return o + (nm ? lab(nm, cx, cy, fs, '#4A2E12', true) : '');
      case 'chariot': {
        const bodyL = L * 0.66, forkL = L - bodyL;
        if (hor) o += rect(x + forkL, y, bodyL, h, 10, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"') + rect(x + forkL - 8, y + h * 0.08, 10, h * 0.84, 2, ' fill="#374151"') +
          rect(x, y + h * 0.18, forkL, h * 0.1, 1, ' fill="#6B7280"') + rect(x, y + h * 0.72, forkL, h * 0.1, 1, ' fill="#6B7280"') + circle(x + forkL + bodyL * 0.45, cy, S * 0.2, ' fill="#1F2937"');
        else o += rect(x, y + forkL, w, bodyL, 10, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"') + rect(x + w * 0.08, y + forkL - 8, w * 0.84, 10, 2, ' fill="#374151"') +
          rect(x + w * 0.18, y, w * 0.1, forkL, 1, ' fill="#6B7280"') + rect(x + w * 0.72, y, w * 0.1, forkL, 1, ' fill="#6B7280"') + circle(cx, y + forkL + bodyL * 0.45, S * 0.2, ' fill="#1F2937"');
        return o;
      }
      case 'transpalette': {
        const hl = L * 0.25;
        return hor ? o + rect(x + L - hl, y, hl, h, 6, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + rect(x, y + h * 0.12, L - hl, h * 0.28, 2, ' fill="#6B7280"') + rect(x, y + h * 0.6, L - hl, h * 0.28, 2, ' fill="#6B7280"')
          : o + rect(x, y + L - hl, w, hl, 6, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + rect(x + w * 0.12, y, w * 0.28, L - hl, 2, ' fill="#6B7280"') + rect(x + w * 0.6, y, w * 0.28, L - hl, 2, ' fill="#6B7280"');
      }
      case 'convoyeur': {
        o += rect(x, y, w, h, 3, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"');
        const n = Math.min(80, Math.floor(L / 15));
        for (let i = 1; i < n; i++) o += hor ? ln(x + i * L / n, y + 4, x + i * L / n, y + h - 4, '#94A3B8', 1.2) : ln(x + 4, y + i * L / n, x + w - 4, y + i * L / n, '#94A3B8', 1.2);
        return o + (nm ? lab(nm, cx, cy, Math.min(fs, 22), '#1F2937', true) : '');
      }
      case 'nord': {
        const r = Math.max(10, Math.min(w, h * 0.74) / 2), ccy = y + h - r, ink = AR ? INK : '#1F2937';
        return circle(cx, ccy, r, ' fill="#FFFFFF" stroke="' + ink + '" stroke-width="' + r1(Math.max(1.5, r * 0.05)) + '"') +
          poly([[cx, ccy - r * 0.86], [cx + r * 0.36, ccy + r * 0.56], [cx, ccy + r * 0.3]], ' fill="' + ink + '"') + poly([[cx, ccy - r * 0.86], [cx - r * 0.36, ccy + r * 0.56], [cx, ccy + r * 0.3]], ' fill="#FFFFFF" stroke="' + ink + '" stroke-width="' + r1(Math.max(1, r * 0.03)) + '"') +
          textAt(['N'], cx, y + Math.max(12, h - 2 * r) * 0.82, Math.max(12, Math.min(h - 2 * r, r * 0.9)), { bold: true, color: ink, anchor: 'middle' });
      }
      case 'echelle': {
        const n = Math.max(1, Math.min(20, Math.round(w / 100))), u = w / n, bh = Math.max(6, h * 0.28), fz = Math.max(10, Math.min(h * 0.42, u * 0.42));
        for (let i = 0; i < n; i++) o += rect(x + i * u, y, u, bh, 0, ' fill="' + (i % 2 ? '#FFFFFF' : INK) + '" stroke="' + INK + '" stroke-width="1.5"');
        for (let i = 0; i <= n; i++) o += textAt([String(Math.round(i * u) / 100).replace('.', ',') + (i === n ? ' m' : '')], x + i * u, y + bh + fz * 1.1, fz, { color: INK, anchor: 'middle' });
        return o;
      }
      case 'escalier': {
        o += rect(x, y, w, h, 0, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"');
        const n = Math.max(2, Math.round(L / 28));
        for (let i = 1; i < n; i++) o += hor ? ln(x + i * L / n, y, x + i * L / n, y + h, s, 1.4) : ln(x, y + i * L / n, x + w, y + i * L / n, s, 1.4);
        return o + (hor ? ln(x + 10, cy, x + w - 26, cy, '#1F2937', 2.5) + poly([[x + w - 10, cy], [x + w - 30, cy - 10], [x + w - 30, cy + 10]], ' fill="#1F2937"')
          : ln(cx, y + 10, cx, y + h - 26, '#1F2937', 2.5) + poly([[cx, y + h - 10], [cx - 10, y + h - 30], [cx + 10, y + h - 30]], ' fill="#1F2937"'));
      }
      case 'quai':
        o += rect(x, y, w, h, 0, ' fill="' + f + '" stroke="' + sF + '" stroke-width="2"');
        for (let i = 0; i < 6; i++) o += hor ? rect(x + i * w / 6, y + h - 14, w / 12, 14, 0, ' fill="#F5B30F"') : rect(x + w - 14, y + i * h / 6, 14, h / 12, 0, ' fill="#F5B30F"');
        return o + nameDims(tF || undefined);
      case 'camion': {
        const cab = L * 0.16;
        o += hor ? rect(x, y, L - cab - 20, h, 6, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"') + rect(x + L - cab, y + h * 0.06, cab, h * 0.88, 14, ' fill="#93C5FD" stroke="' + s + '" stroke-width="2.5"')
          : rect(x, y + cab + 20, w, L - cab - 20, 6, ' fill="' + f + '" stroke="' + s + '" stroke-width="2.5"') + rect(x + w * 0.06, y, w * 0.88, cab, 14, ' fill="#93C5FD" stroke="' + s + '" stroke-width="2.5"');
        return o + (nm ? lab(nm, cx, cy, fs, '#1E3A8A', true) : '');
      }
      case 'extincteur':
        return circle(cx, cy, S / 2, ' fill="' + f + '" stroke="#FFFFFF" stroke-width="2"') + textAt(['E'], cx, cy + S * 0.2, S * 0.55, { bold: true, color: '#FFFFFF', anchor: 'middle' });
      case 'sortie':
        return rect(x, y, w, h, 4, ' fill="' + f + '"') + lab('SORTIE', cx, cy, Math.max(10, S * 0.42), '#FFFFFF', true);
      case 'personne':
        return '<ellipse cx="' + r1(cx) + '" cy="' + r1(cy) + '" rx="' + r1(w / 2) + '" ry="' + r1(h * 0.32) + '" fill="' + f + '" stroke="' + s + '" stroke-width="2"/>' + circle(cx, cy, S * 0.24, ' fill="#F2C9A7" stroke="' + s + '" stroke-width="1.5"');
      case 'bureau':
        return rect(x, y, w, h * 0.68, 4, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + rect(x + w * 0.38, y + h * 0.74, w * 0.24, h * 0.26, 8, ' fill="#64748B"') + (nm ? textAt([nm], cx, y + h * 0.34 + 7, Math.min(fs, 20), { bold: true, color: '#4A3520', anchor: 'middle' }) : '');
      case 'armoire':
        o += rect(x, y, w, h, 2, ' fill="' + f + '" stroke="' + s + '" stroke-width="2"') + (hor ? ln(cx, y, cx, y + h, s, 1.5) : ln(x, cy, x + w, cy, s, 1.5));
        return o + (nm ? lab(nm, cx, cy, Math.min(fs, 18), '#1F2937', true) : '');
      default:
        o += rect(x, y, w, h, t === 'machine' ? 6 : t === 'table' ? 12 : 4, ' fill="' + f + '" stroke="' + s + '" stroke-width="' + (t === 'machine' ? 3 : 2) + '"');
        if (t === 'machine') o += rect(x + w - Math.min(40, w * 0.2) - 8, y + 8, Math.min(40, w * 0.2), Math.min(26, h * 0.2), 3, ' fill="#1F2937"');
        if (t === 'etabli') o += rect(x + 6, y + 6, w - 12, h - 12, 2, ' fill="none" stroke="#B08A5A" stroke-width="1.2"');
        return o + nameDims();
    }
  }

  /* ---------- Widgets (VSM, légendes, roues) ---------- */
  function takt(d) { const dem = num(d.demande), ouv = num(d.ouv); return dem && ouv ? ouv * 3600 / dem : null; }
  function stockDays(el, ctx) {
    const d = el.data || {};
    const j = num(d.jours); if (j != null) return j;
    const q = num(d.qte), c = num(d.conso) || (ctx && ctx.demand);
    return q != null && c ? q / c : null;
  }
  function processRows(d) {
    const r = [];
    if (num(d.ct) != null) r.push('CT = ' + fmt(d.ct) + ' s');
    if (num(d.co) != null && num(d.co) > 0) r.push('C/O = ' + fmt(d.co) + ' min');
    if (num(d.dispo) != null) r.push('Dispo = ' + fmt(d.dispo) + ' %');
    if (num(d.op) != null) r.push('Opérateurs = ' + fmt(d.op));
    if (num(d.eq) != null) r.push('Équipes = ' + fmt(d.eq));
    if (num(d.ouv) != null) r.push('Ouverture = ' + fmt(d.ouv) + ' h/j');
    if (num(d.qte) != null) r.push('Quantité = ' + fmt(d.qte, 0) + ' pcs/j');
    String(d.notes || '').split('\n').forEach(function (t) { if (t.trim()) r.push(t.trim()); });
    return r;
  }
  function processHeader(h) { return Math.max(30, Math.min(46, h * 0.28)); }

  function vsmProcess(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h, d = el.data || {}, a = el.accent || C.B, fs = el.fs || 13;
    const hb = processHeader(h);
    let out = rect(x, y, w, h, 4, ' fill="' + C.W + '" stroke="' + a + '" stroke-width="2"');
    out += '<path d="M' + x + ' ' + r1(y + hb) + 'V' + (y + 4) + 'a4 4 0 0 1 4 -4H' + r1(x + w - 4) + 'a4 4 0 0 1 4 4V' + r1(y + hb) + 'Z" fill="' + a + '"/>';
    out += textBlock(el.name || 'Processus', x, y, w, hb, { fs: fs + 2, bold: true, color: fgOn(a), pad: 6 });
    const rows = processRows(d);
    if (rows.length) {
      const rh = Math.min((h - hb) / rows.length, fs * 1.9);
      rows.forEach(function (t, i) {
        const ry = y + hb + i * rh;
        if (i) out += hline(x + 6, x + w - 6, ry, C.KM, 1);
        out += textAt([t], x + w / 2, ry + rh / 2 + fs * 0.35, fs, { anchor: 'middle' });
      });
    }
    if (el.qw) out += star(x + w - 2, y - 2, 13);
    return out;
  }
  function vsmStock(el, ctx) {
    const x = el.x, y = el.y, w = el.w, h = el.h, d = el.data || {}, fs = el.fs || 13, th = h * 0.6;
    let out = poly([[x + w / 2, y], [x + w, y + th], [x, y + th]], ' fill="' + C.Y + '" stroke="' + C.K + '" stroke-width="2"');
    out += textAt(['I'], x + w / 2, y + th * 0.88, th * 0.42, { bold: true, color: C.K, anchor: 'middle' });
    const rows = [];
    if (el.name) rows.push(el.name);
    if (num(d.qte) != null) rows.push(fmt(d.qte, 0) + ' ' + (d.unite || 'pcs'));
    const dd = stockDays(el, ctx);
    if (dd != null) rows.push(fmt(dd) + ' j');
    if (el.qw) out += star(x + w - 4, y + 6, 11);
    return out + textAt(rows, x + w / 2, y + th + 4 + fs * 0.92, fs, { anchor: 'middle' });
  }
  function actorRows(el) {
    const d = el.data || {}, r = [];
    if (num(d.demande) != null) r.push('Demande = ' + fmt(d.demande, 0) + ' pcs/j');
    if (num(d.ouv) != null) r.push('Ouverture = ' + fmt(d.ouv) + ' h/j');
    const tk = takt(d);
    if (tk != null && d.role !== 'fournisseur') r.push('Takt = ' + fmt(tk) + ' s');
    String(d.notes || '').split('\n').forEach(function (t) { if (t.trim()) r.push(t.trim()); });
    return r;
  }
  function vsmActor(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h, d = el.data || {}, fs = el.fs || 13;
    const rh = Math.min(34, h * 0.24), t = w / 3;
    let out = poly([[x, y + h], [x, y + rh], [x + t, y], [x + t, y + rh], [x + 2 * t, y], [x + 2 * t, y + rh], [x + w, y], [x + w, y + h]],
      fill(el.fill || (d.role === 'fournisseur' ? C.GL : C.BL)) + ' stroke="' + C.K + '" stroke-width="2"');
    const nf = fs + 3;
    out += textAt([el.name || ''], x + w / 2, y + rh + 8 + nf * 0.92, nf, { bold: true, anchor: 'middle', color: C.B });
    const rows = actorRows(el);
    if (rows.length) out += textAt(rows, x + w / 2, y + rh + 8 + nf * 1.35 + fs * 0.92, fs, { anchor: 'middle', lh: 1.35 });
    if (el.qw) out += star(x + w - 2, y + rh, 12);
    return out;
  }
  function vsmTimeline(el, ctx) {
    const x = el.x, y = el.y, w = el.w, h = el.h, fs = el.fs || 13, it = ctx.items;
    if (!it.length) {
      return rect(x, y, w, h, 8, ' fill="' + C.KL + '" stroke="' + C.KM + '" stroke-dasharray="6 4"') +
        textBlock('Ligne de temps : ajoutez des processus et des stocks, elle se calcule automatiquement.', x, y, w, h, { fs: fs, color: C.K2 });
    }
    const sw = Math.min(240, Math.max(180, w * 0.24)), tl = w - sw - 18, seg = tl / it.length;
    const yT = y + h * 0.3, yB = y + h * 0.7;
    let d = '', labels = '';
    it.forEach(function (o, i) {
      const x0 = x + i * seg, x1 = x0 + seg, yy = o.kind === 'stock' ? yT : yB;
      d += (i ? 'L' : 'M') + r1(x0) + ' ' + r1(yy) + 'L' + r1(x1) + ' ' + r1(yy);
      const t = o.kind === 'stock' ? (o.days == null ? '–' : fmt(o.days) + ' j') : (o.ct == null ? '–' : fmt(o.ct) + ' s');
      labels += textAt([t], (x0 + x1) / 2, o.kind === 'stock' ? yT - 9 : yB + fs + 5, fs, { anchor: 'middle', bold: true, color: o.kind === 'stock' ? C.R : C.G });
    });
    let out = rect(x, y, w, h, 0, ' fill="transparent"') + '<path d="' + d + '" fill="none" stroke="' + C.K + '" stroke-width="2.5" stroke-linejoin="round"/>' + labels;
    const sx = x + w - sw, s = ctx.summary, f2 = fs + 1;
    out += rect(sx, y, sw, h, 8, ' fill="' + C.KL + '" stroke="' + C.B + '" stroke-width="1.5"');
    out += textAt(['Lead time : ' + fmt(s.lt, 1) + ' j', 'Temps VA : ' + fmt(s.va, 0) + ' s', 'Ratio VA : ' + (s.ratio == null ? '–' : fmt(s.ratio, 2) + ' %')],
      sx + 14, y + (h - 3 * f2 * 1.6) / 2 + f2 * 1.05, f2, { bold: true, color: C.B, lh: 1.6 });
    return out;
  }
  function lineSample(x1, y1, x2, y2, st) {
    const g = { pts: [{ x: x1, y: y1 }, { x: x2, y: y2 }], endDir: norm(x2 - x1, y2 - y1), startDir: norm(x1 - x2, y1 - y2) };
    return drawStroke(g, { color: st.color, width: st.width, style: st.style, dashColor: st.dashColor, arrowEnd: true });
  }
  function legendSVG(el) {
    const x = el.x, y = el.y, w = el.w, h = el.h, fs = el.fs || 14, items = el.items || [], labels = el.labels || {};
    let out = el.bare ? rect(x, y, w, h, 0, ' fill="transparent"') : rect(x, y, w, h, 10, ' fill="' + C.W + '" stroke="' + C.KM + '" stroke-width="1.5"');
    const tf = fs * 1.15;
    let top = y + 10;
    if (el.name) { out += textAt([el.name], x + 16, y + 16 + tf * 0.92, tf, { bold: true, color: C.B }); top = y + 16 + tf * 1.4 + 6; }
    const rh = Math.max(fs * 1.9, (h - (top - y) - 10) / Math.max(1, items.length));
    items.forEach(function (k, i) {
      const cy = top + i * rh + rh / 2, f = AL.FLOWS[k];
      if (k === 'qw') out += star(x + 52, cy, 10);
      else if (f) out += lineSample(x + 16, cy, x + 90, cy, f);
      out += textAt([labels[k] || (k === 'qw' ? 'Quick win' : (f ? f.label : k))], x + 104, cy + fs * 0.35, fs, { bold: el.boldLabels, italic: el.italic });
    });
    return out;
  }
  function sectorWheel(el, Q, centerText) {
    const cx = el.x + el.w / 2, cy = el.y + el.h / 2, R = Math.max(10, Math.min(el.w, el.h) / 2 - 3);
    const P = function (a, r) { const t = a * Math.PI / 180; return r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t)); };
    let out = circle(cx, cy, R + 2, ' fill="' + C.W + '" stroke="' + C.KM + '" stroke-width="1.5"');
    Q.forEach(function (q) {
      const col = (el.cols && el.cols[q[0]]) || q[1];
      out += '<path d="M' + r1(cx) + ' ' + r1(cy) + 'L' + P(q[2], R) + 'A' + r1(R) + ' ' + r1(R) + ' 0 0 1 ' + P(q[3], R) + 'Z" fill="' + col + '" stroke="' + C.W + '" stroke-width="' + r1(Math.max(2, R * 0.03)) + '"/>';
      const m = (q[2] + q[3]) / 2 * Math.PI / 180, lx = cx + R * 0.6 * Math.cos(m), ly = cy + R * 0.6 * Math.sin(m), fg = fgOn(col);
      out += textAt([q[0]], lx, ly + R * (q[4] ? 0.06 : 0.11), R * 0.32, { bold: true, color: fg, anchor: 'middle' });
      if (q[4]) out += textAt([q[4]], lx, ly + R * 0.2, R * 0.095, { bold: true, color: fg, anchor: 'middle' });
    });
    if (centerText) out += circle(cx, cy, R * 0.27, ' fill="' + C.W + '" stroke="' + C.K + '" stroke-width="2"') + textAt([centerText], cx, cy + R * 0.055, R * 0.13, { bold: true, color: C.K, anchor: 'middle' });
    return out;
  }
  function widgetSVG(el, ctx) {
    switch (el.kind) {
      case 'vsm-process': return vsmProcess(el);
      case 'vsm-stock': return vsmStock(el, ctx);
      case 'vsm-actor': return vsmActor(el);
      case 'vsm-timeline': return vsmTimeline(el, ctx);
      case 'legend': return legendSVG(el);
      case 'pdca-wheel': return sectorWheel(el, [['A', C.R, 180, 270, 'Agir'], ['P', C.B, 270, 360, 'Planifier'], ['D', C.G, 0, 90, 'Réaliser'], ['C', C.Y, 90, 180, 'Vérifier']], 'PDCA');
      case 'swot-center': return sectorWheel(el, [['S', C.G, 180, 270], ['W', C.Y, 270, 360], ['T', C.R, 0, 90], ['O', C.B, 90, 180]], '');
      case 'plan': return planSVG(el);
      case 'smartart': return AL.smartArtSVG ? AL.smartArtSVG(el) : '';
      default: return '';
    }
  }

  /* ---------- Connecteurs (accroche et routage à la manière de Miro) ---------- */
  const SD = { t: { x: 0, y: -1 }, r: { x: 1, y: 0 }, b: { x: 0, y: 1 }, l: { x: -1, y: 0 } };
  function norm(x, y) { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }
  function center(e) { return { x: e.x + e.w / 2, y: e.y + e.h / 2 }; }
  function isRound(e) { return (e.type === 'shape' && (e.shape === 'ellipse' || (e.shape === 'badge' && !e.sq))) || (e.type === 'widget' && (e.kind === 'pdca-wheel' || e.kind === 'swot-center')); }
  /* formes tournées : passage du repère du tableau à celui de la forme, et retour */
  function versForme(e, p) { if (!e.rot) return p; const c = center(e), a = -e.rot * Math.PI / 180, x = p.x - c.x, y = p.y - c.y; return { x: c.x + x * Math.cos(a) - y * Math.sin(a), y: c.y + x * Math.sin(a) + y * Math.cos(a) }; }
  function versTableau(e, p) { if (!e.rot) return p; const c = center(e), a = e.rot * Math.PI / 180, x = p.x - c.x, y = p.y - c.y; return { x: c.x + x * Math.cos(a) - y * Math.sin(a), y: c.y + x * Math.sin(a) + y * Math.cos(a) }; }
  const TOUR = ['t', 'r', 'b', 'l'], quart = function (e) { return ((Math.round((e.rot || 0) / 90) % 4) + 4) % 4; };
  /* sens de sortie d'un côté de la forme, une fois tournée ; et côté de la forme tourné vers un côté du tableau */
  function sortie(e, s) { return SD[TOUR[(TOUR.indexOf(s) + quart(e)) % 4]]; }
  function coteVers(e, s) { return TOUR[(TOUR.indexOf(s) + 4 - quart(e)) % 4]; }
  function edgePoint(e, t, gap) {
    t = versForme(e, t);
    const c = center(e), dx = t.x - c.x, dy = t.y - c.y;
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return c;
    const rx = e.w / 2, ry = e.h / 2;
    let k;
    if (isRound(e)) k = 1 / Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
    else if (e.type === 'shape' && e.shape === 'diamond') k = 1 / (Math.abs(dx) / rx + Math.abs(dy) / ry);
    else k = Math.min(Math.abs(dx) > 0.01 ? rx / Math.abs(dx) : Infinity, Math.abs(dy) > 0.01 ? ry / Math.abs(dy) : Infinity);
    const g = (gap == null ? 2 : gap) / Math.hypot(dx, dy);
    return versTableau(e, { x: c.x + dx * (k + g), y: c.y + dy * (k + g) });
  }
  function sidePoint(e, s, gap) {
    const c = center(e), g = gap == null ? 2 : gap;
    return versTableau(e, s === 'r' ? { x: e.x + e.w + g, y: c.y } : s === 'l' ? { x: e.x - g, y: c.y } : s === 'b' ? { x: c.x, y: e.y + e.h + g } : { x: c.x, y: e.y - g });
  }
  function nearestSide(e, p) {
    const d = { t: Math.abs(p.y - e.y) / (e.h || 1), b: Math.abs(p.y - e.y - e.h) / (e.h || 1), l: Math.abs(p.x - e.x) / (e.w || 1), r: Math.abs(p.x - e.x - e.w) / (e.w || 1) };
    return Object.keys(d).reduce(function (a, k) { return d[k] < d[a] ? k : a; }, 't');
  }
  function boxOf(e) { return e.rot ? elBounds(e) : { x: e.x, y: e.y, w: e.w, h: e.h }; }
  function endInfo(v, map) {
    if (v && v.id != null) {
      const e = map.get(v.id);
      if (e) {
        if (v.s && SD[v.s]) return { el: e, p: sidePoint(e, v.s), d: sortie(e, v.s), s: v.s, fixed: true };
        if (v.ax != null && v.ay != null) { const p = { x: e.x + v.ax * e.w, y: e.y + v.ay * e.h }, s = nearestSide(e, p); return { el: e, p: versTableau(e, p), d: sortie(e, s), s: s, fixed: true }; }
        return { el: e, p: center(e), d: null, s: null, fixed: false };
      }
    }
    return { el: null, p: { x: (v && v.x) || 0, y: (v && v.y) || 0 }, d: null, s: null, fixed: true };
  }
  function refBox(I) { return I.el && !I.fixed ? boxOf(I.el) : { x: I.p.x, y: I.p.y, w: 0, h: 0 }; }
  function autoSide(a, b, dir) {
    const ca = center(a), cb = center(b);
    let horiz;
    if (dir === 'h') horiz = true;
    else if (dir === 'v') horiz = false;
    else { const gx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)), gy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h)); horiz = gx >= gy; }
    return horiz ? (cb.x >= ca.x ? 'r' : 'l') : (cb.y >= ca.y ? 'b' : 't');
  }
  function freeDir(p, q, dir) {
    const horiz = dir === 'h' ? true : dir === 'v' ? false : Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
    return horiz ? { x: Math.sign(q.x - p.x) || 1, y: 0 } : { x: 0, y: Math.sign(q.y - p.y) || 1 };
  }
  function resolveEnds(A, B, dir) {
    let S = A.p, ds = A.d, sa = A.s, T = B.p, dt = B.d, sb = B.s;
    if (A.el && !A.fixed) { sa = coteVers(A.el, autoSide(boxOf(A.el), refBox(B), dir)); S = sidePoint(A.el, sa); ds = sortie(A.el, sa); }
    if (B.el && !B.fixed) { sb = coteVers(B.el, autoSide(boxOf(B.el), refBox(A), dir)); T = sidePoint(B.el, sb); dt = sortie(B.el, sb); }
    if (!ds) ds = freeDir(S, T, dir);
    if (!dt) dt = freeDir(T, S, dir);
    return { S: S, ds: ds, T: T, dt: dt, sa: sa, sb: sb };
  }
  function simplify(pts) {
    const o = [];
    pts.forEach(function (p) { const l = o[o.length - 1]; if (!l || Math.abs(l.x - p.x) > 0.5 || Math.abs(l.y - p.y) > 0.5) o.push({ x: p.x, y: p.y }); });
    for (let i = o.length - 2; i > 0; i--) {
      const a = o[i - 1], b = o[i], c = o[i + 1];
      if ((Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5) || (Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5)) o.splice(i, 1);
    }
    return o;
  }
  function hitsBox(a, b, r) {
    if (!r) return false;
    const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x), y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
    return x2 > r.x && x1 < r.x + r.w && y2 > r.y && y1 < r.y + r.h;
  }
  /* Routage orthogonal : sortie perpendiculaire au côté, sans traverser les formes reliées */
  function orthoRoute(E2, ba, bb) {
    const S = E2.S, T = E2.T, ds = E2.ds, dt = E2.dt;
    /* formes proches face à face : départs raccourcis, sinon la flèche ferait une boucle */
    const face = (T.x - S.x) * ds.x + (T.y - S.y) * ds.y, st = ds.x === -dt.x && ds.y === -dt.y && face > 0 ? Math.min(20, face / 2) : 20;
    const S0 = { x: S.x + ds.x * st, y: S.y + ds.y * st }, T0 = { x: T.x + dt.x * st, y: T.y + dt.y * st };
    const mx = (S0.x + T0.x) / 2, my = (S0.y + T0.y) / 2;
    /* à longueur égale, le coude se place au milieu des deux formes */
    const cands = [[{ x: mx, y: S0.y }, { x: mx, y: T0.y }], [{ x: S0.x, y: my }, { x: T0.x, y: my }], [{ x: T0.x, y: S0.y }], [{ x: S0.x, y: T0.y }]];
    const bx = [ba, bb].filter(Boolean);
    if (bx.length) {
      const top = Math.min.apply(null, bx.map(function (b) { return b.y; })) - st, bot = Math.max.apply(null, bx.map(function (b) { return b.y + b.h; })) + st;
      const lef = Math.min.apply(null, bx.map(function (b) { return b.x; })) - st, rig = Math.max.apply(null, bx.map(function (b) { return b.x + b.w; })) + st;
      cands.push([{ x: S0.x, y: top }, { x: T0.x, y: top }], [{ x: S0.x, y: bot }, { x: T0.x, y: bot }], [{ x: lef, y: S0.y }, { x: lef, y: T0.y }], [{ x: rig, y: S0.y }, { x: rig, y: T0.y }]);
    }
    const inf = function (b) { return b ? { x: b.x - 3, y: b.y - 3, w: b.w + 6, h: b.h + 6 } : null; };
    const IA = inf(ba), IB = inf(bb);
    let best = null, bs = Infinity;
    cands.forEach(function (c) {
      const p = [S0].concat(c, [T0]);
      let sc = 0, bends = 0, prev = ds;
      for (let i = 1; i < p.length; i++) {
        const dx = p[i].x - p[i - 1].x, dy = p[i].y - p[i - 1].y;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
        const d = { x: Math.abs(dx) > 0.5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 0.5 ? Math.sign(dy) : 0 };
        if (d.x === -prev.x && d.y === -prev.y) sc += 5000;
        else if (d.x !== prev.x || d.y !== prev.y) bends++;
        if (hitsBox(p[i - 1], p[i], IA) || hitsBox(p[i - 1], p[i], IB)) sc += 2000;
        sc += Math.abs(dx) + Math.abs(dy); prev = d;
      }
      if (prev.x === dt.x && prev.y === dt.y) sc += 5000;
      else if (prev.x !== -dt.x || prev.y !== -dt.y) bends++;
      sc += bends * 30;
      if (sc < bs) { bs = sc; best = p; }
    });
    return simplify([S].concat(best, [T]));
  }
  function bez(p0, c1, c2, p1, t) {
    const u = 1 - t;
    return { x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x, y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y };
  }
  function along(pts, t) {
    let tot = 0; const seg = [];
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); seg.push(l); tot += l; }
    let d = tot * t;
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 0; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k }; }
      d -= seg[i];
    }
    return pts[0];
  }
  /* Garde le tracé personnalisé d'équerre quand une forme reliée bouge */
  function alignVia(v, S, T, sFixed, tFixed) {
    const n = v.length;
    if (!n) return v;
    if (n === 1) {
      if (sFixed && tFixed) {
        const a = { x: S.x, y: T.y }, b = { x: T.x, y: S.y }, o = v[0];
        const ortho = Math.abs(o.x - S.x) < 1 || Math.abs(o.y - S.y) < 1;
        if (ortho) v[0] = Math.hypot(a.x - o.x, a.y - o.y) <= Math.hypot(b.x - o.x, b.y - o.y) ? a : b;
      }
      return v;
    }
    if (sFixed) { if (Math.abs(v[0].y - v[1].y) < 0.5) v[0].x = S.x; else if (Math.abs(v[0].x - v[1].x) < 0.5) v[0].y = S.y; }
    if (tFixed) { const a = v[n - 1], b = v[n - 2]; if (Math.abs(a.y - b.y) < 0.5) a.x = T.x; else if (Math.abs(a.x - b.x) < 0.5) a.y = T.y; }
    return v;
  }
  /* Courbe régulière qui passe par tous les points choisis */
  const LISSE = 16;
  function lisse(K, d0, d1) {
    const n = K.length, m = K.map(function (p, i) {
      const a = K[Math.max(0, i - 1)], b = K[Math.min(n - 1, i + 1)];
      if (i === 0 && d0) { const l = Math.hypot(b.x - p.x, b.y - p.y); return { x: d0.x * l, y: d0.y * l }; }
      if (i === n - 1 && d1) { const l = Math.hypot(a.x - p.x, a.y - p.y); return { x: -d1.x * l, y: -d1.y * l }; }
      return i === 0 || i === n - 1 ? { x: b.x - a.x, y: b.y - a.y } : { x: (b.x - a.x) / 2, y: (b.y - a.y) / 2 };
    }), out = [K[0]];
    for (let i = 0; i < n - 1; i++) {
      const p = K[i], q = K[i + 1], c = { x: p.x + m[i].x / 3, y: p.y + m[i].y / 3 }, e = { x: q.x - m[i + 1].x / 3, y: q.y - m[i + 1].y / 3 };
      for (let k = 1; k <= LISSE; k++) out.push(bez(p, c, e, q, k / LISSE));
    }
    return out;
  }
  function linkGeom(el, map) {
    const A = endInfo(el.from, map), B = endInfo(el.to, map);
    const via = Array.isArray(el.via) && el.via.length ? el.via.map(function (p) { return { x: p.x, y: p.y }; }) : null;
    let pts, c1 = null, c2 = null, sa = A.s, sb = B.s, round = 0, knots = null;
    if (via) {
      const s = A.el && !A.fixed ? edgePoint(A.el, via[0]) : A.p, t = B.el && !B.fixed ? edgePoint(B.el, via[via.length - 1]) : B.p;
      if (el.route === 'elbow') {
        pts = [s].concat(alignVia(via, s, t, A.fixed, B.fixed), [t]); round = 10;
        /* tracé choisi gardé tel quel ; il redevient automatique seulement si la flèche devait rentrer dans la forme qu'elle quitte */
        const shrink = function (e) { if (!e) return null; const b = boxOf(e); return { x: b.x + 1, y: b.y + 1, w: b.w - 2, h: b.h - 2 }; }, n = pts.length;
        const dans = function (v) { return v && v.id != null && v.ax != null && v.ax > 0.001 && v.ax < 0.999 && v.ay > 0.001 && v.ay < 0.999; };   /* accroche à l'intérieur de la forme */
        if ((!dans(el.from) && hitsBox(pts[0], pts[1], shrink(A.el))) || (!dans(el.to) && hitsBox(pts[n - 2], pts[n - 1], shrink(B.el)))) pts = null;
      } else {
        knots = [s].concat(via, [t]);
        pts = el.route === 'curve' ? lisse(knots, A.fixed ? A.d : null, B.fixed ? B.d : null) : knots;
      }
    }
    if (pts) { /* tracé déjà calculé */ } else if (el.route === 'elbow') {
      const r = resolveEnds(A, B, el.dir);
      sa = r.sa; sb = r.sb;
      pts = orthoRoute(r, A.el ? boxOf(A.el) : null, B.el ? boxOf(B.el) : null);
      round = 10;
    } else if (el.route === 'curve') {
      const r = resolveEnds(A, B, el.dir);
      sa = r.sa; sb = r.sb;
      pts = [r.S, r.T];
      const L = Math.max(30, Math.hypot(r.T.x - r.S.x, r.T.y - r.S.y) * 0.42);
      c1 = { x: r.S.x + r.ds.x * L, y: r.S.y + r.ds.y * L }; c2 = { x: r.T.x + r.dt.x * L, y: r.T.y + r.dt.y * L };
    } else {
      const pa = A.fixed ? A.p : center(A.el), pb = B.fixed ? B.p : center(B.el);
      const s = A.el && !A.fixed ? edgePoint(A.el, pb) : A.p, t = B.el && !B.fixed ? edgePoint(B.el, pa) : B.p;
      pts = [s, t];
    }
    const n = pts.length;
    let endDir, startDir, mid;
    if (c1) {
      endDir = norm(pts[1].x - c2.x, pts[1].y - c2.y); startDir = norm(pts[0].x - c1.x, pts[0].y - c1.y);
      mid = bez(pts[0], c1, c2, pts[1], el.lt == null ? 0.5 : el.lt);
    } else {
      endDir = norm(pts[n - 1].x - pts[n - 2].x, pts[n - 1].y - pts[n - 2].y);
      startDir = norm(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      mid = along(pts, el.lt == null ? 0.5 : el.lt);
    }
    return { pts: pts, c1: c1, c2: c2, endDir: endDir, startDir: startDir, mid: mid, round: round, sa: sa, sb: sb, knots: knots };
  }
  function pathD(pts, c1, c2, rad) {
    const P = function (p) { return r1(p.x) + ' ' + r1(p.y); };
    if (c1) return 'M' + P(pts[0]) + 'C' + P(c1) + ' ' + P(c2) + ' ' + P(pts[1]);
    if (!rad || pts.length < 3) return pts.map(function (p, i) { return (i ? 'L' : 'M') + P(p); }).join('');
    let d = 'M' + P(pts[0]);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const l1 = Math.hypot(b.x - a.x, b.y - a.y) || 1, l2 = Math.hypot(c.x - b.x, c.y - b.y) || 1, r = Math.min(rad, l1 / 2, l2 / 2);
      d += 'L' + P({ x: b.x - (b.x - a.x) / l1 * r, y: b.y - (b.y - a.y) / l1 * r }) + 'Q' + P(b) + ' ' + P({ x: b.x + (c.x - b.x) / l2 * r, y: b.y + (c.y - b.y) / l2 * r });
    }
    return d + 'L' + P(pts[pts.length - 1]);
  }
  function headLen(st) { const w = st.width || 2; return st.style === 'push' ? 8 + w * 3.4 : 7 + w * 2.6; }
  function capOf(st, cap) { return st.style === 'push' ? 'triangle' : (cap || 'arrow'); }
  function capBack(st, cap) {
    const L = headLen(st), sw = st.width || 2;
    if (cap === 'triangle') return L * 0.7;
    if (cap === 'open') return sw * 0.4;
    if (cap === 'circle') return Math.max(3.5, sw * 1.9) * 1.5;
    return L * 0.6;
  }
  function arrowHead(tip, dir, st, cap) {
    const L = headLen(st), col = st.color || C.K, px = -dir.y, py = dir.x, sw = st.width || 2;
    const P = function (x, y) { return r1(x) + ',' + r1(y); };
    const bx = tip.x - dir.x * L, by = tip.y - dir.y * L;
    if (cap === 'triangle') {
      const W = L * (st.style === 'push' ? 0.78 : 0.55);
      return '<polygon points="' + P(tip.x, tip.y) + ' ' + P(bx + px * W, by + py * W) + ' ' + P(bx - px * W, by - py * W) + '" fill="' + col + '"/>';
    }
    if (cap === 'open') {
      const W = L * 0.55;
      return '<polyline points="' + P(bx + px * W, by + py * W) + ' ' + P(tip.x, tip.y) + ' ' + P(bx - px * W, by - py * W) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    if (cap === 'circle') { const R = Math.max(3.5, sw * 1.9); return '<circle cx="' + r1(tip.x - dir.x * R) + '" cy="' + r1(tip.y - dir.y * R) + '" r="' + r1(R) + '" fill="' + col + '"/>'; }
    const W = L * 0.5, nx = tip.x - dir.x * L * 0.72, ny = tip.y - dir.y * L * 0.72;
    return '<path d="M' + P(tip.x, tip.y) + 'L' + P(bx + px * W, by + py * W) + 'L' + P(nx, ny) + 'L' + P(bx - px * W, by - py * W) + 'Z" fill="' + col + '" stroke="' + col + '" stroke-width="1" stroke-linejoin="round"/>';
  }
  function drawStroke(g, st) {
    const pts = g.pts.map(function (p) { return { x: p.x, y: p.y }; }), n = pts.length;
    const ce = st.arrowEnd ? capOf(st, st.capEnd) : null, cs = st.arrowStart ? capOf(st, st.capStart) : null;
    if (ce) { const k = capBack(st, ce); pts[n - 1] = { x: pts[n - 1].x - g.endDir.x * k, y: pts[n - 1].y - g.endDir.y * k }; }
    if (cs) { const k = capBack(st, cs); pts[0] = { x: pts[0].x - g.startDir.x * k, y: pts[0].y - g.startDir.y * k }; }
    const sw = st.width || 2, col = st.color || C.K;
    let out = '';
    if (st.style === 'electronic' && !g.c1 && n === 2) {
      const a = pts[0], dx = pts[1].x - a.x, dy = pts[1].y - a.y, len = Math.hypot(dx, dy) || 1, px = -dy / len, py = dx / len, zz = Math.min(11, len * 0.12);
      const P = function (t, o) { return r1(a.x + dx * t + px * o) + ' ' + r1(a.y + dy * t + py * o); };
      out += '<path d="M' + P(0, 0) + 'L' + P(0.12, 0) + 'L' + P(0.17, zz) + 'L' + P(0.24, -zz) + 'L' + P(0.29, 0) + 'L' + P(1, 0) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linejoin="round" stroke-linecap="round"/>';
    } else {
      const d = pathD(pts, g.c1, g.c2, g.round);
      if (st.style === 'push') {
        out += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + r1(sw * 3.2) + '"/>';
        out += '<path d="' + d + '" fill="none" stroke="' + (st.dashColor || C.W) + '" stroke-width="' + r1(sw * 1.7) + '" stroke-dasharray="' + r1(sw * 2.6) + ' ' + r1(sw * 2.6) + '"/>';
      } else {
        const da = dashArr(st.style === 'electronic' ? 'dashed' : st.style, sw);
        out += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linejoin="round" stroke-linecap="round"' + (da ? ' stroke-dasharray="' + da + '"' : '') + '/>';
      }
    }
    if (ce) out += arrowHead(g.pts[n - 1], g.endDir, st, ce);
    if (cs) out += arrowHead(g.pts[0], g.startDir, st, cs);
    return out;
  }
  /* Cote d'architecte : trait fin, traits obliques aux extrémités, valeur au-dessus du trait */
  function tickSVG(el, g) {
    const a = g.pts[0], b = g.pts[g.pts.length - 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const col = el.color || '#1F2937', fs = el.fs || 20, k = Math.max(9, fs * 0.55), sw = el.width || 1.2;
    const tk = function (p) { const tx = (ux + uy) * 0.7071 * k, ty = (uy - ux) * 0.7071 * k; return '<path d="M' + r1(p.x - tx) + ' ' + r1(p.y - ty) + 'L' + r1(p.x + tx) + ' ' + r1(p.y + ty) + '" stroke="' + col + '" stroke-width="' + r1(sw * 1.8) + '" stroke-linecap="round"/>'; };
    let out = '<path d="M' + r1(a.x - ux * k * 0.8) + ' ' + r1(a.y - uy * k * 0.8) + 'L' + r1(b.x + ux * k * 0.8) + ' ' + r1(b.y + uy * k * 0.8) + '" stroke="' + col + '" stroke-width="' + sw + '"/>' + tk(a) + tk(b);
    if (len < fs * 1.2) return out;
    let ang = Math.atan2(dy, dx) * 180 / Math.PI;
    if (ang > 90.5) ang -= 180; else if (ang <= -89.5) ang += 180;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, txt = (el.label ? el.label + ' ' : '') + m2(len / 100);
    return out + '<g transform="rotate(' + r1(ang) + ' ' + r1(mx) + ' ' + r1(my) + ')">' + textAt([txt], mx, my - fs * 0.38, fs, { anchor: 'middle', color: col }) + '</g>';
  }
  function linkSVG(el, ctx) {
    const g = linkGeom(el, ctx.map);
    if (el.measure && el.tick && g.pts.length >= 2 && !g.c1) return '<path d="' + pathD(g.pts, null, null, false) + '" fill="none" stroke="transparent" stroke-width="' + Math.max(14, (el.fs || 20)) + '"/>' + tickSVG(el, g);
    let out = '<path d="' + pathD(g.pts, g.c1, g.c2, g.round) + '" fill="none" stroke="transparent" stroke-width="' + Math.max(14, (el.width || 2) * 4) + '"/>';
    out += drawStroke(g, { color: el.color, width: el.width, style: el.style, dashColor: el.dashColor, arrowEnd: el.arrowEnd !== false, arrowStart: !!el.arrowStart, capEnd: el.capEnd, capStart: el.capStart });
    let lbl = el.label;
    if (el.measure) {
      let len = 0;
      for (let i = 1; i < g.pts.length; i++) len += Math.hypot(g.pts[i].x - g.pts[i - 1].x, g.pts[i].y - g.pts[i - 1].y);
      lbl = (lbl ? lbl + ' : ' : '') + m2(len / 100) + ' m';
    }
    if (lbl) {
      const fs = el.fs || 13, ls = wrap(lbl, 260, fs, !!el.measure), lh = fs * 1.25;
      const wmax = Math.max.apply(null, ls.map(function (l) { return tw(l, fs, !!el.measure); }));
      const bw = wmax + 12, bh = ls.length * lh + 6;
      out += rect(g.mid.x - bw / 2, g.mid.y - bh / 2, bw, bh, 4, ' fill="' + C.W + '" fill-opacity="0.94"');
      out += textAt(ls, g.mid.x, g.mid.y - bh / 2 + 3 + fs * 0.92, fs, { anchor: 'middle', italic: el.italic, bold: !!el.measure, color: el.measure ? el.color : null });
    }
    return out;
  }

  /* ---------- Assemblage ---------- */
  function makeCtx(board, extra) {
    const els = board.elements || [], map = new Map();
    els.forEach(function (e) { map.set(e.id, e); });
    const client = els.find(function (e) { return e.type === 'widget' && e.kind === 'vsm-actor' && (e.data || {}).role !== 'fournisseur'; });
    const cd = client ? client.data || {} : {};
    const ctx = { pages: els.filter(function (e) { return e.shape === 'frame' && e.fstyle === 'page'; }), map: map, demand: num(cd.demande), ouv: num(cd.ouv) || 7, ghost: extra && extra.ghost };
    ctx.takt = ctx.demand ? ctx.ouv * 3600 / ctx.demand : null;
    ctx.items = els.filter(function (e) { return e.type === 'widget' && (e.kind === 'vsm-process' || e.kind === 'vsm-stock'); })
      .sort(function (a, b) { return (a.x + a.w / 2) - (b.x + b.w / 2); })
      .map(function (e) { return e.kind === 'vsm-stock' ? { kind: 'stock', days: stockDays(e, ctx) } : { kind: 'process', ct: num((e.data || {}).ct) }; });
    let lt = 0, va = 0;
    ctx.items.forEach(function (i) { if (i.kind === 'stock') lt += i.days || 0; else va += i.ct || 0; });
    lt += va / (ctx.ouv * 3600);
    ctx.summary = { lt: lt, va: va, ratio: lt > 0 ? va / (lt * ctx.ouv * 3600) * 100 : null };
    return ctx;
  }
  function renderEl(el, ctx) {
    useFont(el);
    let inner = '';
    try {
      if (el.type === 'shape') inner = shapeSVG(el);
      else if (el.type === 'icon') inner = iconSVG(el);
      else if (el.type === 'image') inner = imageSVG(el);
      else if (el.type === 'emoji') inner = emojiSVG(el);
      else if (el.type === 'widget') inner = widgetSVG(el, ctx);
      else if (el.type === 'link') inner = linkSVG(el, ctx);
    } catch (err) { inner = ''; }
    let attrs = ' data-id="' + el.id + '"';
    if (el.rot && el.type !== 'link') attrs += ' transform="rotate(' + r1(el.rot) + ' ' + r1(el.x + el.w / 2) + ' ' + r1(el.y + el.h / 2) + ')"';
    if (el.opacity != null && el.opacity < 1) attrs += ' opacity="' + el.opacity + '"';
    if (ctx.ghost && ctx.ghost === el.id) attrs += ' pointer-events="none"';
    /* CV : un décor plus grand que la feuille s'arrête à son bord */
    if ((el.cv === 'fond' || el.cv === 'ini') && ctx.pages && !el.rot) {
      const p = ctx.pages.find(function (q) { return el.x < q.x + q.w && el.x + el.w > q.x && el.y < q.y + q.h && el.y + el.h > q.y; });
      if (p && (el.x < p.x || el.y < p.y || el.x + el.w > p.x + p.w || el.y + el.h > p.y + p.h)) { inner = '<clipPath id="cvp-' + el.id + '"><rect x="' + r1(p.x) + '" y="' + r1(p.y) + '" width="' + r1(p.w) + '" height="' + r1(p.h) + '"/></clipPath>' + inner; attrs += ' clip-path="url(#cvp-' + el.id + ')"'; }
    }
    if (el.url && el.type !== 'link') {
      const bx = el.x + el.w - 4, by = el.y + 4, k = 0.75;
      inner += '<a href="' + esc(el.url) + '" target="_blank" rel="noopener" class="el-url" data-url="' + esc(el.url) + '"><circle cx="' + r1(bx) + '" cy="' + r1(by) + '" r="11" fill="' + C.B + '" stroke="' + C.W + '" stroke-width="2"/>' +
        '<g transform="translate(' + r1(bx - 9 * k) + ' ' + r1(by - 9 * k) + ') scale(' + k + ')" fill="none" stroke="' + C.W + '" stroke-width="2.4" stroke-linecap="round"><path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/></g></a>';
    }
    useFont(null);
    return '<g' + attrs + '>' + inner + '</g>';
  }
  /* Calque d'un élément du plan (affichage et exports) */
  const LAY_HOUSE = { mob: 1, sal: 1, cha: 1, cui: 1, sdb: 1, ext: 1, mod: 1 }, LAY_EQU = { sto: 1, man: 1, tra: 1, pro: 1, rob: 1, pos: 1, sec2: 1, ope: 1 };
  AL.planLayer = function (el) {
    if (el.type === 'link') return el.measure ? 'cotes' : el.flow ? 'flux' : '';
    if (el.type === 'image') return 'calque';
    if (el.type !== 'widget' || el.kind !== 'plan') return '';
    const t = el.ptype, c = ((AL.PLAN_TYPES || {})[t] || {}).c;
    if ((AL.PLAN_WALL || {})[t] || t === 'poteau') return 'murs';
    if ((AL.PLAN_OPEN || {})[t]) return 'ouv';
    if (t === 'sol') return el.zs ? 'secteurs' : 'pieces';
    if (c === 'ann') return 'annot';
    if (c === 'sec') return 'secteurs';
    return LAY_HOUSE[c] ? 'mobilier' : LAY_EQU[c] ? 'equip' : '';
  };
  /* Réglages d'affichage d'un plan : style et calques masqués (le tableau ouvert, ou celui qu'on exporte) */
  AL.planFlags = function (board) {
    const plan = !!(board && board.tool === 'plan');
    return { archi: plan && board.pst === 'archi', hide: plan && board.layers ? board.layers : {}, lv: AL.planLevels(board) ? AL.planCur(board) : -1 };
  };
  /* Étages d'un plan : liste des niveaux (nom, hauteur sous plafond en cm), niveau affiché, altitude du plancher */
  AL.LV_SLAB = 20;
  AL.planLevels = function (board) { return board && board.tool === 'plan' && Array.isArray(board.levels) && board.levels.length > 1 ? board.levels : null; };
  AL.planCur = function (board) { const L = AL.planLevels(board); return L ? Math.max(0, Math.min(L.length - 1, board.lvl | 0)) : 0; };
  AL.planLvH = function (board, i) { const L = AL.planLevels(board), q = L && L[i]; return Math.max(200, Math.min(1500, q && +q.h > 0 ? +q.h : 300)); };
  AL.planLvBase = function (board, lv) { let y = 0; if (AL.planLevels(board)) for (let i = 0; i < lv; i++) y += AL.planLvH(board, i) + AL.LV_SLAB; return y; };
  /* ---------- Étages d'une pièce ou d'une maison (el.et : 0 plain-pied, 1 pour R+1…), sur un seul plan ----------
     La 3D monte les murs de la pièce, répète ses fenêtres, pose un plancher par étage et relève sa toiture ;
     hauteur d'un étage : celle des murs de la pièce, plus la dalle. */
  AL.ET_MAX = 9;
  AL.planPoly = function (e) {
    const p = e.ptype === 'sol' && e.pts ? e.pts : [[0, 0], [1, 0], [1, 1], [0, 1]], a = (e.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    return p.map(function (q) { const dx = q[0] * e.w - e.w / 2, dy = q[1] * e.h - e.h / 2; return { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c }; });
  };
  AL.inPoly = function (pt, P) {
    let ins = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > pt.y) !== (P[j].y > pt.y) && pt.x < (P[j].x - P[i].x) * (pt.y - P[i].y) / (P[j].y - P[i].y) + P[i].x) ins = !ins;
    return ins;
  };
  function nearEdge(pt, P, tol) {
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[j], b = P[i], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / L2)) : 0;
      if (Math.hypot(pt.x - a.x - t * dx, pt.y - a.y - t * dy) <= tol) return true;
    }
    return false;
  }
  function covers(pt, P) { return AL.inPoly(pt, P) || nearEdge(pt, P, 40); }
  AL.surPoly = function (pt, P, tol) { return AL.inPoly(pt, P) || nearEdge(pt, P, tol || 0); };
  /* tête d'un escalier (dernières marches) : points autour de l'arrivée où chercher un plancher, en cm */
  AL.escTete = function (e, d) {
    const a = (e.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), cx = e.x + e.w / 2, cy = e.y + e.h / 2, W = e.w, D = e.h; d = d || 40;
    let q;
    if (e.ptype === 'escalier') q = W >= D ? [[W / 2 + d, 0], [W / 2 - 45, -D / 2 - d], [W / 2 - 45, D / 2 + d]] : [[0, D / 2 + d], [-W / 2 - d, D / 2 - 45], [W / 2 + d, D / 2 - 45]];
    else if (e.ptype === 'escquart') { const sw = Math.min(100, Math.min(W, D) * 0.33), x = W / 2 - sw / 2; q = [[x, -D / 2 - d], [W / 2 + d, -D / 2 + 45], [W / 2 - sw - d, -D / 2 + 45]]; }
    else { q = []; const r = Math.min(W, D) / 2 + d; for (let i = 0; i < 12; i++) q.push([Math.cos(i * Math.PI / 6) * r, Math.sin(i * Math.PI / 6) * r]); }
    return q.map(function (p) { return { x: cx + p[0] * c - p[1] * s, y: cy + p[0] * s + p[1] * c }; });
  };
  /* extrémités de l'axe d'un mur */
  AL.wallEnds = function (w) {
    const L = Math.max(w.w, w.h), S = Math.min(w.w, w.h), a = ((w.rot || 0) + (w.h > w.w ? 90 : 0)) * Math.PI / 180, cx = w.x + w.w / 2, cy = w.y + w.h / 2, hl = (L - S) / 2, ux = Math.cos(a), uy = Math.sin(a);
    return [{ x: cx - ux * hl, y: cy - uy * hl }, { x: cx + ux * hl, y: cy + uy * hl }];
  };
  /* Étages : chaque élément du plan porte son étage (niv : 0 rez-de-chaussée, 1 pour R+1…) ; une pièce réglée sur
     « Étages » monte ses murs et pose un plancher à chaque étage. Hauteurs en cm. */
  AL.etInfo = function (board) {
    const els = (board && board.elements) || [], isP = function (e) { return e.type === 'widget' && e.kind === 'plan'; }, SL = AL.LV_SLAB;
    const rooms = [], walls = els.filter(function (e) { return isP(e) && AL.PLAN_WALL[e.ptype]; });
    els.forEach(function (e) { if (isP(e) && e.ptype === 'sol' && !e.zs && (e.et | 0) > 0) rooms.push({ el: e, et: Math.min(AL.ET_MAX, e.et | 0), poly: AL.planPoly(e), lv: e.lv | 0, niv: e.niv | 0 }); });
    if (!rooms.length && !walls.some(function (w) { return (w.et | 0) > 0; }) && !els.some(function (e) { return isP(e) && (e.niv | 0) > 0; })) return null;
    const onRoom = function (w, r) { if ((w.lv | 0) !== r.lv || (w.niv | 0) !== r.niv) return false; const A = AL.wallEnds(w); return covers(A[0], r.poly) && covers(A[1], r.poly); };
    rooms.forEach(function (r) { let h = 0; walls.forEach(function (w) { if (onRoom(w, r)) h = Math.max(h, AL.planZ(w)); }); r.h = h || 300; r.P = r.h + SL; r.base = 0; });
    const Pdef = rooms.length ? Math.max.apply(null, rooms.map(function (r) { return r.P; })) : 320;
    /* pièce à étages qui porte l'étage niv au point (x, y) */
    const parent = function (x, y, lv, niv) {
      let best = null;
      rooms.forEach(function (r) { if (r.lv === (lv | 0) && r.niv < niv && r.niv + r.et >= niv && covers({ x: x, y: y }, r.poly) && (!best || r.et > best.et)) best = r; });
      return best;
    };
    const baseAt = function (x, y, lv, niv) { if (!niv) return 0; const r = parent(x, y, lv, niv); return r ? r.base + (niv - r.niv) * r.P : niv * Pdef; };
    rooms.slice().sort(function (a, b) { return a.niv - b.niv; }).forEach(function (r) { if (r.niv) r.base = baseAt(r.el.x + r.el.w / 2, r.el.y + r.el.h / 2, r.lv, r.niv); });
    const wallEt = function (w) { let et = Math.min(AL.ET_MAX, w.et | 0); rooms.forEach(function (r) { if (r.et > et && onRoom(w, r)) et = r.et; }); return et; };
    const wallBase = function (w) { return baseAt(w.x + w.w / 2, w.y + w.h / 2, w.lv, w.niv | 0); };
    /* hauteur courante du plancher de l'étage f */
    const nivBase = function (f) { let h = null; rooms.forEach(function (r) { if (r.niv < f && r.niv + r.et >= f) { const v = r.base + (f - r.niv) * r.P; if (h == null || v < h) h = v; } }); return h == null ? f * Pdef : h; };
    /* mur présent à l'étage f : mur de cet étage, mur qui monte jusqu'à lui, ou grand mur (bâtiment) assez haut pour y recevoir une fenêtre */
    const spans = function (w, f) { const n = w.niv | 0; return n === f || (n < f && (n + wallEt(w) >= f || wallBase(w) + AL.planZ(w) >= nivBase(f) + 120)); };
    const sols = els.filter(function (e) { return isP(e) && e.ptype === 'sol' && !e.zs && (e.niv | 0) > 0; }).map(function (e) { return { el: e, n: e.niv | 0, lv: e.lv | 0, poly: AL.planPoly(e) }; });
    /* plancher de l'étage f au point (à tol cm près), en cm ; null s'il n'y en a pas */
    const plancher = function (x, y, lv, f, tol) {
      let h = null; if (!f) return 0;
      rooms.forEach(function (r) { if (h == null && r.lv === (lv | 0) && r.niv < f && r.niv + r.et >= f && AL.surPoly({ x: x, y: y }, r.poly, tol)) h = r.base + (f - r.niv) * r.P; });
      sols.forEach(function (q) { if (h == null && q.lv === (lv | 0) && q.n === f && AL.surPoly({ x: x, y: y }, q.poly, tol)) h = baseAt(q.el.x + q.el.w / 2, q.el.y + q.el.h / 2, q.lv, f); });
      return h;
    };
    const roomUp = function (x, y, lv, niv) { niv = niv | 0; let best = null; rooms.forEach(function (r) { if (r.lv === (lv | 0) && r.niv <= niv && r.niv + r.et > niv && AL.inPoly({ x: x, y: y }, r.poly) && (!best || r.et > best.et)) best = r; }); return best; };
    /* escalier praticable : b = son plancher de départ, H = hauteur jusqu'au plancher de l'étage au-dessus (dans la pièce, ou à côté de lui) */
    const stair = function (e) {
      const cx = e.x + e.w / 2, cy = e.y + e.h / 2, f = e.niv | 0, b = baseAt(cx, cy, e.lv, f), r = roomUp(cx, cy, e.lv, f);
      if (r) return { b: b, H: r.P, n: f, room: r };
      let h = plancher(cx, cy, e.lv, f + 1, 0);
      if (h == null) AL.escTete(e, 40).forEach(function (p) { if (h == null) h = plancher(p.x, p.y, e.lv, f + 1, 20); });
      return h != null && h - b >= 100 && h - b <= 1200 ? { b: b, H: h - b, n: f, room: null } : null;
    };
    /* mur qui porte une porte ou une fenêtre à son étage */
    const host = function (o) {
      const f = o.niv | 0, cx = o.x + o.w / 2, cy = o.y + o.h / 2; let best = null, bd = 1e9;
      walls.forEach(function (w) {
        if ((w.lv | 0) !== (o.lv | 0) || !spans(w, f)) return;
        const A = AL.wallEnds(w), dx = A[1].x - A[0].x, dy = A[1].y - A[0].y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, px = cx - A[0].x, py = cy - A[0].y, al = px * ux + py * uy, pp = Math.abs(-px * uy + py * ux);
        if (al < -20 || al > L + 20 || pp > Math.max(30, Math.min(w.w, w.h)) || pp >= bd) return;
        bd = pp; best = w;
      });
      return best;
    };
    return {
      rooms: rooms, Pdef: Pdef,
      wall: wallEt, wallBase: wallBase, host: host, spans: spans, plancher: plancher, stair: stair, sols: sols,
      /* hauteur du plancher d'un élément (son étage), en cm */
      base: function (el) {
        const f = el.niv | 0;
        if (AL.PLAN_OPEN[el.ptype] && f) {
          const w = host(el);
          if (w && (w.niv | 0) + wallEt(w) >= f) return wallBase(w) + (f - (w.niv | 0)) * (AL.planZ(w) + SL);
          /* fenêtre d'un étage posée dans le grand mur du bâtiment : à la hauteur du plancher de cet étage */
          if (w) { const x = el.x + el.w / 2, y = el.y + el.h / 2, h = plancher(x, y, el.lv, f, 60); return h != null ? h : nivBase(f); }
        }
        return baseAt(el.x + el.w / 2, el.y + el.h / 2, el.lv, f);
      },
      /* pièce à étages au point, dont l'étage niv a un étage au-dessus (pour un escalier) */
      roomAt: roomUp,
      roomOf: function (el) { for (let i = 0; i < rooms.length; i++) if (rooms[i].el === el) return rooms[i]; return null; },
      /* toiture posée sur une pièce ou une maison à étages : relevée au-dessus du dernier étage */
      roofLift: function (el) {
        const b = elBounds(el), lv = el.lv | 0; let top = 0;
        rooms.forEach(function (r) { const c = { x: r.el.x + r.el.w / 2, y: r.el.y + r.el.h / 2 }; if (r.lv === lv && c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) top = Math.max(top, r.base + r.et * r.P); });
        return Math.max(0, top - baseAt(el.x + el.w / 2, el.y + el.h / 2, lv, el.niv | 0));
      },
      /* dernier étage du plan (pour le sélecteur RDC, R+1…) */
      maxNiv: function (lv) { let m = 0; rooms.forEach(function (r) { if (r.lv === (lv | 0)) m = Math.max(m, r.niv + r.et); }); els.forEach(function (e) { if (isP(e) && (e.lv | 0) === (lv | 0)) m = Math.max(m, e.niv | 0); }); return Math.min(AL.ET_MAX, m); },
      sig: JSON.stringify(rooms.map(function (r) { return [r.el.id, r.et, r.P, r.niv, r.el.x, r.el.y, r.el.w, r.el.h, r.el.rot || 0]; }).concat(sols.map(function (q) { return [q.el.id, q.n, q.el.x, q.el.y, q.el.w, q.el.h, q.el.rot || 0]; })))
    };
  };
  AL.planLvName = function (board, i) { const L = AL.planLevels(board), q = L && L[i], n = q && String(q.name || '').trim(); return n || (i ? 'Étage ' + i : 'Rez-de-chaussée'); };
  /* Noms et surfaces des pièces (style architecte), au-dessus de tout le reste du plan */
  function roomLabel(el) {
    const HID = AL.R.planHide || {}, nm = el.name || '', showN = !HID.noms && nm, showA = !HID.surfaces && el.showDim !== false;
    if (!showN && !showA) return '';
    const pt = (el.pts || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return [el.x + q[0] * el.w, el.y + q[1] * el.h]; });
    const lp = labelPt(pt, el.x, el.y, el.w, el.h), lf = el.fs || Math.max(16, Math.min(34, Math.min(el.w, el.h) * 0.075)), ar = m1(polyArea(el)) + ' m²' + (!el.zs && (el.et | 0) > 0 ? ' · R+' + Math.min(AL.ET_MAX || 9, el.et | 0) : '');
    if (showN && showA) return textAt([nm], lp[0], lp[1] - lf * 0.12, lf, { bold: true, color: INK, anchor: 'middle' }) + textAt([ar], lp[0], lp[1] + lf * 1.02, lf * 0.84, { color: '#374151', anchor: 'middle' });
    return textAt([showN ? nm : ar], lp[0], lp[1] + lf * 0.34, showN ? lf : lf * 0.8, { bold: !!showN, color: showN ? INK : '#374151', anchor: 'middle' });
  }
  function planLabels(els) {
    if (!AL.R.planArchi || (AL.R.planHide || {}).pieces) return '';
    let o = '';
    (els || []).forEach(function (el) { if (el.type === 'widget' && el.kind === 'plan' && el.ptype === 'sol' && (!el.zs || el.name)) o += roomLabel(el); });
    return '<g class="pl-labels" pointer-events="none" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" paint-order="stroke">' + o + '</g>';
  }
  function renderBoard(board, opts) {
    const ctx = makeCtx(board, opts), fg = AL.R.floorGrid, pa = AL.R.planArchi, ph = AL.R.planHide, pf = AL.planFlags(board);
    let a = '', b = '';
    AL.R.floorGrid = false;   /* exports et vignettes : sans le quadrillage d'écran */
    AL.R.planArchi = pf.archi; AL.R.planHide = pf.hide;
    try {
      (board.elements || []).forEach(function (el) {
        if (pf.lv >= 0 && (el.lv | 0) !== pf.lv) return;
        const ly = pf.hide && AL.planLayer(el); if (ly && pf.hide[ly]) return;
        if (el.type === 'link') b += renderEl(el, ctx); else a += renderEl(el, ctx);
      });
      if (pf.archi) a += planLabels(pf.lv >= 0 ? board.elements.filter(function (e) { return (e.lv | 0) === pf.lv; }) : board.elements);
    } finally { AL.R.floorGrid = fg; AL.R.planArchi = pa; AL.R.planHide = ph; }
    return a + b;
  }
  function elBounds(el, map) {
    if (el.type === 'link') {
      const g = linkGeom(el, map), P = g.pts.concat(g.c1 ? [g.c1, g.c2] : []);
      const xs = P.map(function (p) { return p.x; }), ys = P.map(function (p) { return p.y; });
      const x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
      return { x: x0, y: y0, w: Math.max.apply(null, xs) - x0, h: Math.max.apply(null, ys) - y0 };
    }
    if (el.rot) {
      const a = el.rot * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
      const nw = el.w * cs + el.h * sn, nh = el.w * sn + el.h * cs;
      return { x: el.x + el.w / 2 - nw / 2, y: el.y + el.h / 2 - nh / 2, w: nw, h: nh };
    }
    return { x: el.x, y: el.y, w: el.w, h: el.h };
  }
  function boardBounds(board) {
    const els = board.elements || [];
    if (!els.length) return { x: 0, y: 0, w: 800, h: 500 };
    const map = new Map(els.map(function (e) { return [e.id, e]; }));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    els.forEach(function (e) {
      const b = elBounds(e, map), m = e.type === 'icon' && e.showLabel !== false && e.label ? 20 : 0, tb = e.type === 'shape' && e.fstyle === 'slide' ? 90 : 0;
      x0 = Math.min(x0, b.x - m); y0 = Math.min(y0, b.y - tb); x1 = Math.max(x1, b.x + b.w + m); y1 = Math.max(y1, b.y + b.h);
    });
    return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
  }
  /* Cadre d'un aperçu (cartes et listes) : le schéma principal du tableau.
     Un objet oublié loin du schéma ne doit pas réduire l'aperçu à un timbre-poste : les éléments sont réunis par
     proximité, puis un groupe à part n'est montré que s'il compte vraiment ou s'il ne rétrécit presque pas le reste. */
  function previewBounds(board) {
    const els = board.elements || [], n = els.length, tout = boardBounds(board);
    if (n < 2 || n > 1500) return tout;
    const map = new Map(els.map(function (e) { return [e.id, e]; }));
    const B = els.map(function (e) { return elBounds(e, map); }), pere = B.map(function (_, i) { return i; });
    const tete = function (i) { while (pere[i] !== i) { pere[i] = pere[pere[i]]; i = pere[i]; } return i; };
    const gap = Math.max(140, 0.045 * Math.max(tout.w, tout.h)), ordre = B.map(function (_, i) { return i; }).sort(function (a, b) { return B[a].x - B[b].x; });
    for (let a = 0; a < n; a++) for (let c = a + 1; c < n; c++) {
      const p = B[ordre[a]], q = B[ordre[c]]; if (q.x > p.x + p.w + gap) break;
      if (q.y <= p.y + p.h + gap && p.y <= q.y + q.h + gap) pere[tete(ordre[c])] = tete(ordre[a]);
    }
    const G = new Map(); els.forEach(function (e, i) { const t = tete(i); if (!G.has(t)) G.set(t, []); G.get(t).push(e); });
    if (G.size < 2) return tout;
    const ech = function (b) { return Math.min(320 / (b.w + 48), 214 / (b.h + 48)); };
    const union = function (a, b) { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x: x, y: y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
    const L = Array.from(G.values()).map(function (l) { const b = boardBounds({ elements: l }); return { n: l.length, b: b, a: b.w * b.h }; });
    L.forEach(function (g) { g.p = g.a * Math.sqrt(g.n); }); L.sort(function (a, b) { return b.p - a.p; });
    const m = L[0], fort = L.filter(function (g) { return g === m || (g.a >= m.a * 0.25 && g.n >= m.n * 0.3); });
    let vue = fort.reduce(function (u, g) { return union(u, g.b); }, m.b);
    /* plusieurs grands schémas éloignés : le principal seul, sinon aucun ne serait lisible */
    if (fort.length > 1 && m.n >= 8 && fort.length <= 4 && ech(vue) < ech(m.b) * 0.6) vue = m.b;
    L.filter(function (g) { return fort.indexOf(g) < 0; }).forEach(function (g) { const u = union(vue, g.b); if (ech(u) >= ech(m.b) * 0.82) vue = u; });
    return vue;
  }

  AL.R = {
    FONT: FONT, useFont: useFont, tw: tw, wrap: wrap, esc: esc, fmt: fmt, num: num, textBlock: textBlock, textHeight: textHeight,
    renderEl: renderEl, renderBoard: renderBoard, planLabels: planLabels, makeCtx: makeCtx, linkGeom: linkGeom, simplify: simplify, versForme: versForme, versTableau: versTableau, edgePoint: edgePoint, isRound: isRound, LISSE: LISSE, pathD: pathD, drawStroke: drawStroke, sidePoint: sidePoint, nearestSide: nearestSide, SD: SD,
    lineSample: lineSample, lineIcon: lineIcon, iconFit: iconFit, iconFitH: iconFitH, elBounds: elBounds, boardBounds: boardBounds, previewBounds: previewBounds, listHeight: listHeight, processRows: processRows,
    processHeader: processHeader, actorRows: actorRows, takt: takt, stockDays: stockDays, center: center,
    epoch: 0,
    clearCache: function () { cache.clear(); AL.R.epoch++; },
    DEFS: '<filter id="al-shadow" x="-10%" y="-10%" width="130%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#1F2937" flood-opacity="0.18"/></filter>'
  };
})(window.AL);
