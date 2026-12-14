/* Collage depuis d'autres outils (Ctrl + V sur le tableau)
   - Miro : post-it, formes, textes, cadres, connecteurs, groupes (format « miro-data-v1 » des copies Miro)
   - Tableaux : Excel, Google Sheets, Word, pages web, tableaux Miro (HTML ou texte séparé par des tabulations)
   - Listes de texte : un post-it par ligne ; une seule ligne : zone de texte
   - Code SVG copié (Figma, Illustrator…) : image
   Toutes les valeurs reçues sont relues et nettoyées : aucun code n'est repris. */
(function (AL) {
  'use strict';
  const MK = AL.mk;
  const MAX = 1500;

  function hex(n, d) { n = Number(n); if (!isFinite(n) || n < 0 || n > 0xFFFFFF) return d; return '#' + ('00000' + Math.round(n).toString(16).toUpperCase()).slice(-6); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function style(s) { if (!s) return {}; if (typeof s === 'object') return s; try { const o = JSON.parse(s); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  /* Texte HTML → texte brut (DOMParser n'exécute aucun script) */
  function plain(h) {
    const s = String(h == null ? '' : h).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div|h[1-6]|tr)>/gi, '\n').replace(/<\/t[dh]>/gi, '\t');
    const d = new DOMParser().parseFromString(s, 'text/html');
    return String(d.body ? d.body.textContent : '').replace(/ /g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 5000);
  }
  function dark(c) { const m = /^#([0-9A-F]{6})$/i.exec(c || ''); if (!m) return false; const n = parseInt(m[1], 16); return (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 128; }
  function autoFs(t, w, h) { const n = Math.max(1, String(t || '').length); return Math.round(clamp(Math.sqrt((w * h) / n) * 0.62, 11, 28)); }

  /* ---------- Miro ---------- */
  function miroDoc(html) {
    const m = /\(miro-data-v1\)([A-Za-z0-9+/=\s]+)\(\/miro-data-v1\)/.exec(html || '');
    if (!m) return null;
    try {
      const bin = atob(m[1].replace(/\s+/g, '')), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = (bin.charCodeAt(i) - 59 + 256) % 256;
      return JSON.parse(new TextDecoder('utf-8').decode(u));
    } catch (e) { return null; }
  }
  const SHAPES = { 3: 'rect', 4: 'ellipse', 5: 'triangle', 8: 'diamond' };
  const ALIGN = { l: 'left', c: 'center', r: 'right' }, VALIGN = { t: 'top', m: 'middle', b: 'bottom' };
  function fromMiro(doc) {
    const objs = doc && doc.data && Array.isArray(doc.data.objects) ? doc.data.objects.slice(0, MAX) : [];
    const geo = {}, ids = {}, out = [], lines = [], groups = [];
    objs.forEach(function (o, i) {
      if (!o || typeof o !== 'object') return;
      if (o.type === 10 && Array.isArray(o.items)) { groups.push(o.items); return; }
      const wd = o.widgetData || {}, j = wd.json || {}, t = String(wd.type || '');
      if (t === 'line') { lines.push([j, i]); return; }
      const pos = j._position || {}, off = pos.offsetPx || {};
      const sc = num(j.scale && j.scale.scale, 1) || 1;
      let w = num(j.size && j.size.width, num(j.width, 0)) * sc, h = num(j.size && j.size.height, num(j.height, 0)) * sc;
      let cx = num(off.x, NaN), cy = num(off.y, NaN);
      if (isNaN(cx) || isNaN(cy)) return;
      if (pos.schema === 'parentOffsetPx' && j._parent && geo[j._parent.index]) { const g = geo[j._parent.index]; cx += g.x; cy += g.y; }
      if (!(w > 0 && h > 0)) { w = 160; h = 90; }
      w = clamp(w, 8, 20000); h = clamp(h, 8, 20000);
      const x = cx - w / 2, y = cy - h / 2, rot = num(j.rotation && j.rotation.rotation, 0) % 360, s = style(j.style);
      geo[i] = { x: x, y: y, w: w, h: h };
      let el = null;
      if (t === 'sticker') {
        const fill = hex(s.sbc, '#FFF79E'), txt = plain(j.text);
        el = MK.shape('note', x, y, w, h, { text: txt, fill: fill, color: dark(fill) ? '#FFFFFF' : '#1F2937', fs: s.fsa === 0 && s.fs ? clamp(num(s.fs, 16), 8, 72) : autoFs(txt, w, h), align: ALIGN[s.ta] || 'center', valign: VALIGN[s.tav] || 'middle' });
      } else if (t === 'shape') {
        const code = String(j.shape || s.st || '3'), fill = hex(s.bc, 'none'), bw = num(s.brw, 2);
        el = MK.shape(SHAPES[code] || 'rect', x, y, w, h, {
          text: plain(j.text), fill: fill, stroke: s.brc === -1 ? 'none' : hex(s.brc, '#1A1A1A'), sw: clamp(bw, 0, 24), radius: SHAPES[code] === 'rect' || !SHAPES[code] ? clamp(num(s.brr, 0), 0, 60) : 0,
          color: hex(s.tc, '#1A1A1A'), fs: clamp(num(s.fs, 14), 8, 96), bold: !!s.b, align: ALIGN[s.ta] || 'center', valign: VALIGN[s.tav] || 'middle', dash: s.brs === 1 ? 'dash' : 'solid'
        });
      } else if (t === 'text') {
        el = MK.shape('text', x, y, w, h, { text: plain(j.text), color: hex(s.tc, '#1A1A1A'), fs: clamp(num(s.fs, 16), 8, 120), align: ALIGN[s.ta] || 'left', bold: num(s.fw, 0) > 0 || !!s.b });
      } else if (t === 'frame') {
        el = MK.shape('frame', x, y, w, h, { title: plain(j.text || j.title) || 'Cadre', fill: hex(s.bc, '#FFFFFF'), accent: '#6B7280' });
      } else if (t === 'image') {
        el = MK.shape('rect', x, y, w, h, { text: 'Image Miro' + (j.title ? '\n' + plain(j.title) : ''), fill: '#F3F4F6', stroke: '#9CA3AF', sw: 1.5, dash: 'dash', color: '#4B5563', fs: 14, radius: 6 });
      } else if (t === 'grid_text') {
        el = MK.shape('rect', x, y, w, h, { text: plain(j.html || j.text), fill: '#FFFFFF', stroke: '#CBD5E1', sw: 1, radius: 0, color: '#1F2937', fs: 13 });
      } else if (t !== 'grid' && t !== 'paint' && (j.text || j.title)) {
        el = MK.shape('note', x, y, w, h, { text: plain(j.title || j.text), fill: '#FFF79E', color: '#1F2937', fs: autoFs(plain(j.title || j.text), w, h) });
      }
      if (!el) return;
      if (rot) el.rot = rot;
      ids[i] = el.id;
      out.push(el);
    });
    lines.forEach(function (li) {
      const j = li[0];
      const end = function (p) {
        if (!p) return null;
        const pt = p.point || {}, k = p.widgetIndex;
        if (k != null && k >= 0 && ids[k]) return { id: ids[k], ax: clamp(num(pt.x, 0.5), 0, 1), ay: clamp(num(pt.y, 0.5), 0, 1) };
        if (k != null && k >= 0) return null;
        const x = num(pt.x, NaN), y = num(pt.y, NaN);
        return isNaN(x) || isNaN(y) ? null : { x: x, y: y };
      };
      const a = end(j.primary), b = end(j.secondary); if (!a || !b) return;
      const s = style(j.style), cap = j.line && Array.isArray(j.line.captions) && j.line.captions[0];
      const lt = num(s.lt, 0);
      const ln = MK.link(a, b, { color: hex(s.lc, '#333333'), width: clamp(num(s.t, 2), 1, 16), arrowEnd: num(s.a_end, 0) > 0, arrowStart: num(s.a_start, 0) > 0, route: lt === 2 ? 'curve' : lt === 1 ? 'elbow' : 'straight', label: cap ? plain(cap.text) : '' });
      ids[li[1]] = ln.id;
      out.push(ln);
    });
    groups.forEach(function (items) {
      const g = AL.uid(), mem = items.map(function (k) { return ids[k]; }).filter(Boolean);
      if (mem.length > 1) out.forEach(function (e) { if (mem.indexOf(e.id) >= 0) e.group = g; });
    });
    return out;
  }

  /* ---------- Tableaux ---------- */
  function fromMatrix(rows) {
    rows = rows.slice(0, 80).map(function (r) { return r.slice(0, 24).map(function (c) { return String(c == null ? '' : c).trim().slice(0, 800); }); });
    while (rows.length && rows[rows.length - 1].every(function (c) { return !c; })) rows.pop();
    const nc = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    if (!rows.length || !nc) return [];
    const cw = [], rh = [], out = [], g = AL.uid();
    for (let c = 0; c < nc; c++) cw[c] = clamp(rows.reduce(function (m, r) { return Math.max(m, String(r[c] || '').split('\n').reduce(function (a, l) { return Math.max(a, l.length); }, 0)); }, 0) * 8 + 28, 90, 340);
    rows.forEach(function (r, i) { rh[i] = clamp(r.reduce(function (m, c, k) { return Math.max(m, String(c || '').split('\n').reduce(function (a, l) { return a + Math.max(1, Math.ceil(l.length * 8 / (cw[k] - 20))); }, 0)); }, 1) * 20 + 18, 40, 400); });
    let y = 0;
    rows.forEach(function (r, i) {
      let x = 0;
      for (let c = 0; c < nc; c++) {
        const head = i === 0 && rows.length > 1;
        out.push(MK.shape('rect', x, y, cw[c], rh[i], { text: r[c] || '', fill: head ? '#0F4C81' : (i % 2 ? '#FFFFFF' : '#F4F7FA'), stroke: '#B8C4D0', sw: 1, radius: 0, color: head ? '#FFFFFF' : '#1F2937', bold: head, fs: 14, align: head ? 'center' : 'left', group: g }));
        x += cw[c];
      }
      y += rh[i];
    });
    return out;
  }
  function tableRows(t) {
    return Array.from(t.rows).slice(0, 80).map(function (tr) {
      const r = [];
      Array.from(tr.cells).forEach(function (td) { r.push(plain(td.innerHTML)); for (let k = 1; k < Math.min(td.colSpan || 1, 24); k++) r.push(''); });
      return r;
    });
  }

  /* ---------- Texte ---------- */
  function fromLines(txt) {
    const lines = txt.split(/\r?\n/).map(function (l) { return l.replace(/^\s*([-*•·▪◦]|\d+[.)])\s+/, '').trim(); }).filter(Boolean).slice(0, 100);
    if (!lines.length) return [];
    if (lines.length === 1) { const t = lines[0].slice(0, 2000); return [MK.shape('text', 0, 0, clamp(t.length * 9 + 20, 120, 640), Math.max(32, Math.ceil(t.length * 9 / 620) * 26 + 10), { text: t })]; }
    const per = lines.length <= 4 ? lines.length : lines.length <= 9 ? 3 : 5, S = 170, G = 20, out = [];
    lines.forEach(function (l, i) {
      const t = l.slice(0, 600);
      out.push(MK.shape('note', (i % per) * (S + G), Math.floor(i / per) * (S + G), S, S, { text: t, fs: autoFs(t, S, S) }));
    });
    return out;
  }
  function fromSvgText(t) {
    if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(t) || !/<\/svg>\s*$/i.test(t) || t.length > 3000000) return [];
    const vb = /viewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(t);
    let w = vb ? +vb[1] : num((/\swidth=["']([\d.]+)/i.exec(t) || [])[1], 300), h = vb ? +vb[2] : num((/\sheight=["']([\d.]+)/i.exec(t) || [])[1], 200);
    const k = Math.min(1, 800 / Math.max(w, h, 1)); w = Math.max(16, w * k); h = Math.max(16, h * k);
    return [MK.image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t), 0, 0, Math.round(w), Math.round(h))];
  }

  /* Point d'entrée : { els, label } ou null si rien de reconnu (l'éditeur essaie alors l'image) */
  AL.coller = function (cd) {
    if (!cd) return null;
    const html = cd.getData('text/html') || '', txt = cd.getData('text/plain') || '';
    const safe = function (els, label) { els = AL.safeEls ? AL.safeEls(els) : els; return els.length ? { els: els, label: label } : null; };
    if (html.indexOf('miro-data-v1') >= 0) {
      const r = safe(fromMiro(miroDoc(html)), 'Miro');
      if (r) return r;
    }
    if (/<table[\s>]/i.test(html)) {
      const d = new DOMParser().parseFromString(html, 'text/html'), t = d.querySelector('table');
      if (t) { const r = safe(fromMatrix(tableRows(t)), 'tableau'); if (r) return r; }
    }
    if (/<img[\s>]/i.test(html) && !txt.trim()) return null;
    const t = txt.replace(/\r/g, '');
    if (!t.trim()) return null;
    const svgR = safe(fromSvgText(t), 'SVG'); if (svgR) return svgR;
    if (/^https?:\/\/\S+$/i.test(t.trim())) return null;
    if (/\t/.test(t)) { const r = safe(fromMatrix(t.replace(/\n+$/, '').split('\n').map(function (l) { return l.split('\t'); })), 'tableau'); if (r) return r; }
    return safe(fromLines(t), 'texte');
  };
  AL.coller.decodeMiro = miroDoc;
  AL.coller.matrice = fromMatrix;
})(window.AL);
