/* Atelier BMH — Bibliothèque d'objets du plan 2D / 3D
   Chaque objet est décrit une seule fois en pièces (boîtes, cylindres, cônes, sphères, prismes),
   à ses dimensions réelles : la vue 3D, la vue de dessus du plan et la vignette en perspective
   viennent de cette même description. Repère : x = largeur, z = profondeur (avant = +z), y = hauteur, en mètres. */
(function () {
  'use strict';
  const AL = window.AL;
  const PI = Math.PI;

  /* ---------- Matières : couleur, rugosité, métal, opacité ---------- */
  const MAT = {
    acier: ['#8B95A1', 0.45, 0.55], inox: ['#C7CED6', 0.28, 0.75], alu: ['#B9C1C9', 0.35, 0.6], chrome: ['#E2E8F0', 0.18, 0.9], fonte: ['#4B5563', 0.6, 0.35],
    noir: ['#1F2937', 0.7, 0.05], anthra: ['#374151', 0.62, 0.15], gris: ['#6B7280', 0.7, 0.05], grisC: ['#CBD5E1', 0.6, 0.05], blanc: ['#F8FAFC', 0.55, 0], creme: ['#F5F0E6', 0.7, 0],
    bleu: ['#1F4E79', 0.5, 0.3], bleuC: ['#2563EB', 0.5, 0.1], orange: ['#F28C1A', 0.5, 0.2], jaune: ['#F5B30F', 0.5, 0.1], rouge: ['#DC2626', 0.5, 0.1], vert: ['#15803D', 0.6, 0], vertM: ['#3F7D5C', 0.5, 0.2],
    bois: ['#B07D4F', 0.75, 0], boisC: ['#D9B48A', 0.7, 0], boisF: ['#5B3A1E', 0.7, 0], palette: ['#C9A26B', 0.88, 0], carton: ['#C8A27A', 0.9, 0], kraft: ['#B98E5E', 0.9, 0],
    pneu: ['#151A21', 0.9, 0], verre: ['#9ACDEB', 0.08, 0.1, 0.35], vitreF: ['#1E293B', 0.15, 0.3, 0.8], ecran: ['#0F172A', 0.2, 0.3], led: ['#FEF3C7', 0.3, 0], feuV: ['#22C55E', 0.3, 0], feuO: ['#F59E0B', 0.3, 0], feuR: ['#EF4444', 0.3, 0],
    drap: ['#DCE3EC', 0.95, 0], coussin: ['#F1F5F9', 0.95, 0], matelas: ['#F8FAFC', 0.9, 0], cuir: ['#5B3A29', 0.55, 0],
    plante: ['#2F7D32', 0.85, 0], planteC: ['#4CA350', 0.85, 0], terre: ['#5B4636', 0.95, 0], tronc: ['#6B4F2A', 0.9, 0], herbe: ['#6DAA4F', 0.95, 0],
    ceram: ['#F8FAFC', 0.2, 0], eau: ['#60A5FA', 0.1, 0, 0.55], beton: ['#A8A29E', 0.95, 0], ballast: ['#8C8580', 1, 0], pierre: ['#D6D3D1', 0.85, 0], plan: ['#E7E5E4', 0.4, 0], granit: ['#3F3F46', 0.3, 0.1],
    peau: ['#E9BE9B', 0.8, 0], cheveux: ['#3B2A1E', 0.9, 0], jean: ['#1E3A8A', 0.9, 0], gilet: ['#F97316', 0.7, 0], film: ['#E0F2FE', 0.2, 0, 0.5], tuile: ['#9A3412', 0.85, 0], cable: ['#111827', 0.6, 0.1]
  };
  /* Revêtements (matières Poly Haven, CC0) : nom affiché, couleur en 2D */
  const REV = {
    beton: ['Béton', '#C9C5BE'], resine: ['Résine', '#9FB2BD'], parquet: ['Parquet', '#C9A27A'], carrelage: ['Carrelage', '#E4E0D8'], enrobe: ['Enrobé', '#5C5F63'], paves: ['Pavés', '#A9A39A'], herbe: ['Herbe', '#7FA65A'], gravier: ['Gravier', '#B9B1A6'],
    enduit: ['Enduit', '#ECE8E1'], banche: ['Béton banché', '#B4B2AC'], brique: ['Brique', '#A9543E'], pierre: ['Pierre', '#BFB4A0'], bardage: ['Bardage acier', '#8E9BA6'], bardbois: ['Bardage bois', '#A97C50'],
    tuiles: ['Tuiles', '#A4472F'], ardoise: ['Ardoise', '#4B5563'], bacacier: ['Bac acier', '#8D98A3'], bois: ['Bois', '#B88B5A']
  };
  AL.REV = REV;
  const SRCM = (document.currentScript && document.currentScript.src) || '';
  AL.ASSET = /\/js\/[^/]*$/.test(SRCM) ? SRCM.replace(/js\/[^/]*$/, 'assets/') : SRCM.replace(/[^/]*$/, '');
  /* Fichiers 3D (GLB, matières, ciel) livrés dans de petits scripts : lisibles en ligne comme depuis le disque */
  const A3 = {};
  AL.a3d = function (n, d) { const q = A3[n]; if (q && q.ok) q.ok(d); };
  AL.asset3d = function (n) {
    if (A3[n]) return A3[n].p;
    const q = A3[n] = {};
    q.p = new Promise(function (ok, ko) {
      q.ok = function (d) { const b = atob(d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); q.ok = null; ok(u.buffer); };
      const s = document.createElement('script'); s.src = AL.ASSET + n + '.js'; s.async = true;
      s.onload = function () { s.remove(); if (q.ok) { delete A3[n]; ko(new Error(n)); } };
      s.onerror = function () { s.remove(); delete A3[n]; ko(new Error(n)); };
      document.head.appendChild(s);
    });
    return q.p;
  };
  AL.REV_SOL = ['beton', 'resine', 'parquet', 'carrelage', 'enrobe', 'paves', 'herbe', 'gravier'];
  AL.REV_MUR = ['enduit', 'banche', 'brique', 'pierre', 'bardage', 'bardbois'];
  AL.REV_TOIT = ['tuiles', 'ardoise', 'bacacier'];
  function rgb(h) { const n = parseInt(String(h).slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  /* f < 1 assombrit, f > 1 éclaircit vers le blanc */
  function shade(h, f) { const c = rgb(h); return hex(f <= 1 ? c.map(function (v) { return v * f; }) : c.map(function (v) { return v + (255 - v) * (f - 1); })); }
  function matOf(n, col) {
    if (Array.isArray(n)) return n;
    col = /^#[0-9a-f]{6}$/i.test(col || '') ? col : '#94A3B8';
    if (n === 'main') return [col, 0.6, 0.08];
    if (n === 'mainD') return [shade(col, 0.76), 0.65, 0.08];
    if (n === 'mainL') return [shade(col, 1.25), 0.65, 0.04];
    if (n && n[0] === '#') return [n, 0.6, 0.05];
    if (n && n.slice(0, 3) === 'tx:') return [REV[n.slice(3)] ? REV[n.slice(3)][1] : '#B8B8B8', 0.85, n.slice(3) === 'bardage' || n.slice(3) === 'bacacier' ? 0.4 : 0];
    return MAT[n] || MAT.gris;
  }
  AL.modelMat = matOf; AL.shade = shade;

  /* ---------- Enregistreur de pièces ---------- */
  /* pièce : [forme, matière, x, y (centre), z, sx, sy, sz, rx, ry, rz, extra] ; rotations dans l'ordre Y, X, Z */
  function Rec() { this.p = []; this.T = [0, 0, 0, 0]; }
  Rec.prototype.add = function (g, m, x, y, z, sx, sy, sz, rx, ry, rz, k) {
    if (!(sx > 0 && sy > 0 && sz > 0)) return this;
    const T = this.T, c = Math.cos(T[3]), s = Math.sin(T[3]);
    this.p.push([g, m, T[0] + x * c + z * s, T[1] + y, T[2] - x * s + z * c, sx, sy, sz, rx || 0, (ry || 0) + T[3], rz || 0, k]);
    return this;
  };
  /* boîte : centre x / z, bas y */
  Rec.prototype.box = function (x, y, z, w, h, d, m, ry, rx, rz) { return this.add('b', m, x, y + h / 2, z, w, h, d, rx, ry, rz); };
  Rec.prototype.B = function (x0, y0, z0, x1, y1, z1, m) { return this.box((x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), m); };
  /* cylindre : debout (bas y) ou couché selon x / z (centré en y) */
  Rec.prototype.cyl = function (x, y, z, r, h, m, ax) {
    if (ax === 'x') return this.add('c', m, x, y, z, r * 2, h, r * 2, 0, 0, PI / 2);
    if (ax === 'z') return this.add('c', m, x, y, z, r * 2, h, r * 2, PI / 2, 0, 0);
    return this.add('c', m, x, y + h / 2, z, r * 2, h, r * 2);
  };
  Rec.prototype.sph = function (x, y, z, r, m, sy) { return this.add('s', m, x, y, z, r * 2, r * 2 * (sy || 1), r * 2); };
  /* cône tronqué debout : rayon du bas r0, du haut r1 */
  Rec.prototype.cone = function (x, y, z, r0, r1, h, m) { const R = Math.max(r0, r1, 0.001); return this.add('k', m, x, y + h / 2, z, R * 2, h, R * 2, 0, 0, 0, [r1 / R, r0 / R]); };
  /* prisme triangulaire : base en bas (profondeur d), arête en haut, allongé selon x */
  Rec.prototype.wedge = function (x, y, z, w, h, d, m, ry) { return this.add('w', m, x, y + h / 2, z, w, h, d, 0, ry); };
  /* forme libre (toiture 4 pans « hip:r », monopente « mono ») */
  Rec.prototype.shp = function (n, x, y, z, w, h, d, m, ry) { return this.add('x', m, x, y + h / 2, z, w, h, d, 0, ry, 0, n); };
  /* poutre d'un point à un autre ; section t (largeur) × t2 (hauteur) */
  Rec.prototype.seg = function (x0, y0, z0, x1, y1, z1, t, m, t2) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return this;
    return this.add('b', m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, L, t2 || t, t, 0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)));
  };
  /* sous-ensemble placé en (x, z), tourné de yaw (radians), décalé de y */
  Rec.prototype.at = function (x, z, yaw, fn, y) {
    const T = this.T, old = T.slice(), c = Math.cos(T[3]), s = Math.sin(T[3]);
    this.T = [T[0] + x * c + z * s, T[1] + (y || 0), T[2] - x * s + z * c, T[3] + (yaw || 0)];
    fn(); this.T = old; return this;
  };
  /* Emplacements de stockage : état choisi (o.slots : c chargé, v palette vide, 0 libre) ou tiré au hasard ;
     noté avec sa position pour la grille « Emplacements » et le double-clic en 3D */
  const SLOT_OK = { c: 1, v: 1, '0': 1 };
  function slotRec(b, key, st, x, y, z) {
    if (!b || !b.sl) return;
    const T = b.T, c = Math.cos(T[3]), s = Math.sin(T[3]);
    b.sl.push({ k: key, st: st, x: T[0] + x * c + z * s, y: T[1] + y, z: T[2] - x * s + z * c });
  }
  /* charges dessinées en 3D avec les vrais modèles (palette chargée, carton) : notées ici, posées par la vue 3D */
  const PAL_GLB = 'r-palette-rk.glb', CARTON_GLB = 'ph-carton.glb';
  function instRec(b, f, x, y, z, w, d, h, tilt) {
    if (!b || !b.gl) return;
    const T = b.T, c = Math.cos(T[3]), s = Math.sin(T[3]);
    b.gl.push({ f: f, x: T[0] + x * c + z * s, y: T[1] + y, z: T[2] - x * s + z * c, yaw: T[3], w: w, d: d, h: h, tilt: tilt || 0 });
  }
  function slotSt(b, o, key, def, x, y, z) {
    const st = o.slots ? (SLOT_OK[o.slots[key]] ? o.slots[key] : 'c') : def;
    slotRec(b, key, st, x, y, z);
    return st;
  }
  function rng(seed) { let s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- Éléments réutilisables ---------- */
  function legs(b, W, D, y, h, t, m, ins) { ins = ins == null ? 0.03 : ins; const x = W / 2 - ins - t / 2, z = D / 2 - ins - t / 2; b.box(-x, y, -z, t, h, t, m).box(x, y, -z, t, h, t, m).box(-x, y, z, t, h, t, m).box(x, y, z, t, h, t, m); }
  function table(b, W, D, H, top, leg, th, t) { th = th || 0.035; t = t || 0.05; b.box(0, H - th, 0, W, th, D, top); legs(b, W, D, 0, H - th, t, leg, 0.04); }
  function chair(b, x, z, yaw, seat, leg) { b.at(x, z, yaw, function () { legs(b, 0.42, 0.42, 0, 0.45, 0.03, leg || 'acier', 0.01); b.box(0, 0.45, 0, 0.44, 0.04, 0.44, seat); b.box(0, 0.5, -0.2, 0.42, 0.4, 0.035, seat, 0, -0.1); }); }
  /* façades de portes ou de tiroirs sur la face avant (z = zf), avec poignées */
  function fronts(b, x, y, zf, w, h, c, r, m, hm, drw) {
    const g = 0.005, cw = w / c, rh = h / r;
    for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) {
      const cx = x - w / 2 + cw * (i + 0.5), y0 = y + rh * j;
      b.box(cx, y0 + g, zf + 0.009, cw - g * 2, rh - g * 2, 0.018, m);
      if (!hm) continue;
      if (drw || r > 1) b.box(cx, y0 + rh * 0.7, zf + 0.026, Math.min(0.18, cw * 0.45), 0.018, 0.018, hm);
      else b.box(cx + (c > 1 ? (i % 2 ? -1 : 1) * (cw / 2 - 0.05) : cw / 2 - 0.05), y0 + rh * 0.42, zf + 0.026, 0.018, Math.min(0.24, rh * 0.3), 0.018, hm);
    }
  }
  function wheel(b, x, z, r, t, ax) { b.cyl(x, r, z, r, t, 'pneu', ax || 'z').cyl(x, r, z, r * 0.55, t + 0.012, 'grisC', ax || 'z'); }
  function castor(b, x, z, h) { h = h || 0.12; b.box(x, h * 0.55, z, 0.05, h * 0.45, 0.05, 'acier').cyl(x, h * 0.3, z, h * 0.3, 0.035, 'pneu', 'x'); }
  function pallet(b, x, y, z, w, d) {
    for (let i = 0; i < 3; i++) {
      const zz = z - d / 2 + 0.05 + i * (d - 0.1) / 2;
      b.box(x, y, zz, w, 0.022, 0.1, 'palette').box(x, y + 0.122, zz, w, 0.022, 0.14, 'palette');
      for (let j = 0; j < 3; j++) b.box(x - w / 2 + 0.05 + j * (w - 0.1) / 2, y + 0.022, zz, 0.1, 0.1, 0.1, 'palette');
    }
    b.box(x, y + 0.122, z - d / 4, w, 0.022, 0.1, 'palette').box(x, y + 0.122, z + d / 4, w, 0.022, 0.1, 'palette');
  }
  /* charge de cartons : colis sur palette */
  function goods(b, x, y, z, w, d, h) {
    if (h < 0.05) return;
    const nx = w > 0.9 ? 2 : 1, nz = d > 0.9 ? 2 : 1, nl = Math.max(1, Math.round(h / 0.45)), cw = w / nx, cd = d / nz, ch = h / nl;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let k = 0; k < nl; k++) b.box(x - w / 2 + cw * (i + 0.5), y + k * ch, z - d / 2 + cd * (j + 0.5), cw - 0.012, ch - 0.008, cd - 0.012, 'carton');
    b.box(x, y + h - 0.002, z, Math.min(0.06, w * 0.08), 0.004, d - 0.01, 'kraft');
  }
  /* rangée de montants reliés par des diagonales (échelle de rack) */
  function frameRow(b, x, zs, H, m) {
    m = m || 'bleu';
    zs.forEach(function (z) { b.box(x, 0, z, 0.09, H, 0.07, m); });
    for (let i = 0; i < zs.length - 1; i++) {
      const a = zs[i] + 0.04, c = zs[i + 1] - 0.04, n = Math.max(1, Math.round((H - 0.3) / 1.1)), st = (H - 0.3) / n;
      for (let k = 0; k < n; k++) b.seg(x, 0.15 + k * st, k % 2 ? c : a, x, 0.15 + (k + 1) * st, k % 2 ? a : c, 0.03, m);
      b.box(x, 0.12, (a + c) / 2, 0.03, 0.04, c - a, m).box(x, H - 0.16, (a + c) / 2, 0.03, 0.04, c - a, m);
    }
  }
  /* étagères : 4 montants et L tablettes ; renvoie les hauteurs */
  function shelves(b, W, D, H, L, post, deck) {
    const t = 0.04, ys = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * (W / 2 - t / 2), 0, s[1] * (D / 2 - t / 2), t, H, t, post); });
    for (let i = 0; i < L; i++) { const y = 0.1 + i * (H - 0.14) / Math.max(1, L - 1); ys.push(y); b.box(0, y, 0, W, 0.025, D, deck); }
    return ys;
  }
  /* grillage : montants fins tous les « step » mètres */
  function mesh(b, x0, z0, x1, z1, y0, h, step, m, fm) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step)), nh = Math.max(1, Math.round(h / (step * 2)));
    for (let i = 1; i < n; i++) { const t = i / n; b.box(x0 + (x1 - x0) * t, y0, z0 + (z1 - z0) * t, 0.008, h, 0.008, m); }
    for (let k = 0; k <= nh; k++) b.seg(x0, y0 + k * h / nh, z0, x1, y0 + k * h / nh, z1, k === 0 || k === nh ? 0.025 : 0.008, k === 0 || k === nh ? (fm || m) : m);
    b.box(x0, y0, z0, 0.03, h, 0.03, fm || m).box(x1, y0, z1, 0.03, h, 0.03, fm || m);
  }
  /* garde-corps : poteaux, lisse, sous-lisse, plinthe */
  function rail(b, x0, z0, x1, z1, y, m) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.3));
    for (let i = 0; i <= n; i++) { const t = i / n; b.box(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, 0.045, 1.1, 0.045, m); }
    b.seg(x0, y + 1.08, z0, x1, y + 1.08, z1, 0.045, m).seg(x0, y + 0.55, z0, x1, y + 0.55, z1, 0.035, m).seg(x0, y + 0.07, z0, x1, y + 0.07, z1, 0.02, m, 0.14);
  }
  function stack(b, x, y, z) { b.cyl(x, y, z, 0.035, 0.08, 'feuV').cyl(x, y + 0.08, z, 0.035, 0.08, 'feuO').cyl(x, y + 0.16, z, 0.035, 0.08, 'feuR').cyl(x, y + 0.24, z, 0.02, 0.02, 'noir'); }
  function screen(b, x, y, z, w, h, yaw) { b.at(x, z, yaw || 0, function () { b.box(0, y, 0, 0.12, 0.02, 0.12, 'noir').box(0, y, -0.02, 0.03, h * 0.45, 0.03, 'noir').box(0, y + h * 0.35, 0, w, h, 0.03, 'noir').box(0, y + h * 0.35 + 0.015, 0.016, w - 0.03, h - 0.03, 0.004, 'ecran'); }); }
  function person(b, top, low, vest, helmet) {
    b.box(-0.09, 0, 0.03, 0.12, 0.08, 0.26, 'noir').box(0.09, 0, 0.03, 0.12, 0.08, 0.26, 'noir');
    b.box(-0.09, 0.08, 0, 0.14, 0.8, 0.17, low).box(0.09, 0.08, 0, 0.14, 0.8, 0.17, low);
    b.box(0, 0.86, 0, 0.42, 0.62, 0.24, top);
    if (vest) b.box(0, 0.9, 0, 0.44, 0.5, 0.26, 'gilet').box(0, 1.05, 0.135, 0.44, 0.04, 0.005, 'grisC');
    b.box(-0.27, 0.84, 0, 0.1, 0.62, 0.12, top).box(0.27, 0.84, 0, 0.1, 0.62, 0.12, top);
    b.sph(-0.27, 0.8, 0, 0.055, 'peau').sph(0.27, 0.8, 0, 0.055, 'peau');
    b.cyl(0, 1.48, 0, 0.05, 0.06, 'peau').sph(0, 1.63, 0, 0.115, 'peau', 1.12);
    if (helmet) b.sph(0, 1.7, 0, 0.13, helmet, 0.7).cyl(0, 1.66, 0.02, 0.14, 0.015, helmet);
    else b.sph(0, 1.69, -0.02, 0.118, 'cheveux', 0.78);
  }
  /* bras de robot 6 axes, à l'échelle s (1 ≈ 2,1 m de haut), tourné de yaw */
  function arm(b, x, y, z, s, yaw, c, j) {
    b.at(x, z, yaw || 0, function () {
      b.cyl(0, y, 0, 0.34 * s, 0.07 * s, 'anthra').cyl(0, y + 0.07 * s, 0, 0.27 * s, 0.3 * s, c);
      b.cyl(0.04 * s, y + 0.37 * s, 0, 0.25 * s, 0.24 * s, c);
      const sh = [0.14 * s, y + 0.68 * s], el = [0.44 * s, y + 1.6 * s], wr = [1.22 * s, y + 1.44 * s];
      b.cyl(sh[0], sh[1], 0, 0.17 * s, 0.5 * s, j, 'z');
      b.seg(sh[0], sh[1], 0.05 * s, el[0], el[1], 0.05 * s, 0.2 * s, c, 0.26 * s);
      b.cyl(el[0], el[1], 0, 0.15 * s, 0.4 * s, j, 'z');
      b.seg(el[0] - 0.3 * s, el[1] + 0.06 * s, 0, wr[0], wr[1], 0, 0.17 * s, c, 0.2 * s);
      b.sph(wr[0], wr[1], 0, 0.1 * s, j);
      b.seg(wr[0], wr[1], 0, wr[0] + 0.1 * s, wr[1] - 0.24 * s, 0, 0.1 * s, j);
      b.box(wr[0] + 0.12 * s, wr[1] - 0.4 * s, 0, 0.18 * s, 0.14 * s, 0.22 * s, 'anthra');
      b.box(wr[0] + 0.12 * s, wr[1] - 0.52 * s, -0.07 * s, 0.05 * s, 0.13 * s, 0.03 * s, 'acier').box(wr[0] + 0.12 * s, wr[1] - 0.52 * s, 0.07 * s, 0.05 * s, 0.13 * s, 0.03 * s, 'acier');
    });
  }
  /* chariot élévateur, fourches vers -x */
  function forklift(b, W, D, H, pallet1) {
    const fl = Math.min(1.15, W * 0.36), mx = -W / 2 + fl + 0.1, x1 = W / 2, hg = Math.min(H, 2.2);
    [-1, 1].forEach(function (s) {
      b.box(-W / 2 + fl / 2 + 0.03, 0.05, s * D * 0.2, fl, 0.045, 0.11, 'noir').box(mx - 0.1, 0.05, s * D * 0.2, 0.045, 0.72, 0.11, 'noir');
      b.box(mx, 0.12, s * D * 0.32, 0.1, H - 0.12, 0.08, 'anthra').box(mx + 0.05, 0.12, s * D * 0.24, 0.06, H * 0.9, 0.06, 'anthra');
    });
    b.box(mx - 0.06, 0.12, 0, 0.05, 0.64, D * 0.74, 'anthra').box(mx, H - 0.1, 0, 0.1, 0.08, D * 0.7, 'anthra').box(mx, 1.0, 0, 0.08, 0.06, D * 0.62, 'anthra');
    b.cyl(mx + 0.08, 0.2, 0, 0.045, H * 0.55, 'chrome');
    if (pallet1) { pallet(b, -W / 2 + fl / 2 + 0.03, 0.1, 0, 1.2, 0.8); goods(b, -W / 2 + fl / 2 + 0.03, 0.244, 0, 1.15, 0.78, 0.9); }
    const x0 = mx + 0.07;
    b.box((x0 + x1) / 2, 0.16, 0, x1 - x0, 0.72, D * 0.9, 'main').box(x1 - 0.3, 0.16, 0, 0.6, 0.98, D * 0.94, 'anthra');
    const g0 = x0 + 0.14, g1 = x1 - 0.55;
    [[g0, -1], [g0, 1], [g1, -1], [g1, 1]].forEach(function (p) { b.box(p[0], 0.88, p[1] * D * 0.41, 0.06, hg - 0.88, 0.06, 'noir'); });
    b.box((g0 + g1) / 2, hg - 0.05, 0, g1 - g0 + 0.08, 0.05, D * 0.88, 'noir');
    b.box(g1 - 0.18, 0.88, 0, 0.44, 0.1, 0.48, 'noir').box(g1 + 0.03, 0.92, 0, 0.08, 0.52, 0.46, 'noir', 0, 0, -0.15);
    b.seg(g0 + 0.08, 0.88, 0, g0 + 0.24, 1.18, 0, 0.04, 'noir').cyl(g0 + 0.26, 1.18, 0, 0.16, 0.03, 'noir');
    wheel(b, x0 + 0.2, D / 2 - 0.13, 0.3, 0.24); wheel(b, x0 + 0.2, -D / 2 + 0.13, 0.3, 0.24);
    wheel(b, x1 - 0.42, D / 2 - 0.12, 0.24, 0.2); wheel(b, x1 - 0.42, -D / 2 + 0.12, 0.24, 0.2);
    b.cyl((g0 + g1) / 2 + 0.15, hg, D * 0.3, 0.05, 0.08, 'orange');
  }
  /* tracteur de manutention et remorque */
  function tractor(b, L, D) {
    b.box(0, 0.18, 0, L, 0.5, D, 'main').box(-L / 2 + 0.3, 0.68, 0, 0.6, 0.22, D * 0.9, 'mainD');
    b.box(L * 0.1, 0.68, 0, 0.42, 0.1, 0.5, 'noir').box(L * 0.1 + 0.2, 0.75, 0, 0.08, 0.45, 0.48, 'noir');
    b.seg(-L / 2 + 0.62, 0.86, 0, -L / 2 + 0.75, 1.1, 0, 0.04, 'noir').cyl(-L / 2 + 0.77, 1.1, 0, 0.15, 0.03, 'noir');
    [-1, 1].forEach(function (s) { wheel(b, -L / 2 + 0.32, s * (D / 2 - 0.1), 0.2, 0.16); wheel(b, L / 2 - 0.32, s * (D / 2 - 0.1), 0.2, 0.16); });
    b.box(L / 2 + 0.06, 0.25, 0, 0.12, 0.06, 0.1, 'noir');
  }
  function cart(b, L, D, load) {
    b.box(0, 0.32, 0, L, 0.05, D, 'acier').box(-L / 2 + 0.03, 0.37, 0, 0.04, 0.7, D, 'acier').box(L / 2 - 0.03, 0.37, 0, 0.04, 0.7, D, 'acier');
    [-1, 1].forEach(function (s) { [-1, 1].forEach(function (t) { castor(b, s * (L / 2 - 0.15), t * (D / 2 - 0.1), 0.32); }); });
    b.box(L / 2 + 0.25, 0.3, 0, 0.5, 0.04, 0.05, 'acier');
    if (load) { goods(b, -L / 4, 0.37, 0, L / 2 - 0.08, D - 0.1, 0.5); b.box(L / 4, 0.37, 0, L / 2 - 0.1, 0.3, D - 0.12, 'bleuC'); }
  }
  /* segment de canapé : dossier en -z, accoudoirs à gauche et / ou à droite */
  function sofaSeg(b, cx, cz, w, d, H, aL, aR, back) {
    const am = 0.16, bk = back ? 0.2 : 0, x0 = cx - w / 2 + (aL ? am : 0), x1 = cx + w / 2 - (aR ? am : 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(cx + s[0] * (w / 2 - 0.06), 0, cz + s[1] * (d / 2 - 0.06), 0.05, 0.07, 0.05, 'boisF'); });
    b.box(cx, 0.07, cz, w, 0.28, d, 'mainD');
    if (back) b.box(cx, 0.07, cz - d / 2 + bk / 2, w, H - 0.07, bk, 'mainD');
    if (aL) b.box(cx - w / 2 + am / 2, 0.07, cz, am, 0.56, d, 'mainD');
    if (aR) b.box(cx + w / 2 - am / 2, 0.07, cz, am, 0.56, d, 'mainD');
    const sw = x1 - x0, n = Math.max(1, Math.round(sw / 0.68)), cw = sw / n;
    for (let i = 0; i < n; i++) {
      const x = x0 + cw * (i + 0.5);
      b.box(x, 0.35, cz + bk / 2, cw - 0.012, 0.13, d - bk - 0.01, 'main');
      if (back) b.box(x, 0.46, cz - d / 2 + bk + 0.08, cw - 0.03, Math.max(0.2, H - 0.52), 0.16, 'main', 0, -0.14);
    }
  }
  function bed(b, W, D, H, np) {
    const hb = 0.07;
    legs(b, W, D - hb, 0, 0.1, 0.06, 'boisF', 0.04);
    b.box(0, 0.08, hb / 2, W, 0.24, D - hb, 'main').box(0, 0, -D / 2 + hb / 2, W + 0.04, H, hb, 'mainD');
    b.box(0, 0.32, hb / 2, W - 0.04, 0.2, D - hb - 0.04, 'matelas');
    b.box(0, 0.5, hb / 2 + D * 0.16, W + 0.02, 0.06, D * 0.66, 'drap').box(-W / 2 - 0.005, 0.26, hb / 2 + D * 0.16, 0.012, 0.3, D * 0.66, 'drap').box(W / 2 + 0.005, 0.26, hb / 2 + D * 0.16, 0.012, 0.3, D * 0.66, 'drap');
    const pw = Math.min(0.7, (W - 0.12) / np);
    for (let i = 0; i < np; i++) b.box(-((np - 1) * (pw + 0.04)) / 2 + i * (pw + 0.04), 0.52, -D / 2 + hb + 0.26, pw, 0.12, 0.38, 'coussin');
  }
  /* meuble bas de cuisine : socle, caisson, façades, plan de travail */
  function kbase(b, x, w, D, H, kind) {
    b.box(x, 0, -0.03, w, 0.1, D - 0.1, 'anthra').box(x, 0.1, -0.015, w - 0.004, H - 0.14, D - 0.05, 'blanc');
    const zf = D / 2 - 0.04;
    if (kind === 'lv') { b.box(x, 0.1, zf + 0.009, w - 0.01, H - 0.15, 0.018, 'inox'); b.box(x, H - 0.16, zf + 0.02, w - 0.06, 0.04, 0.01, 'noir'); }
    else if (kind === 'four') { fronts(b, x, H - 0.3, zf, w - 0.004, 0.16, 1, 1, 'main', 'inox', true); b.box(x, 0.12, zf + 0.009, w - 0.02, 0.58, 0.02, 'vitreF'); b.box(x, 0.62, zf + 0.025, w * 0.6, 0.018, 0.018, 'inox'); }
    else if (kind === 'tir') fronts(b, x, 0.1, zf, w - 0.004, H - 0.14, 1, 3, 'main', 'inox', true);
    else fronts(b, x, 0.1, zf, w - 0.004, H - 0.14, w > 0.65 ? 2 : 1, 1, 'main', 'inox');
    b.box(x, H - 0.04, 0, w, 0.04, D, 'plan');
    if (kind === 'evier') { b.box(x, H - 0.035, 0.02, Math.min(0.5, w - 0.2), 0.04, 0.4, 'inox'); b.box(x - 0.1, H - 0.03, 0.03, Math.min(0.38, w - 0.3), 0.032, 0.32, 'noir'); b.cyl(x + w * 0.22, H, -0.2, 0.02, 0.28, 'chrome'); b.seg(x + w * 0.22, H + 0.27, -0.2, x + w * 0.22, H + 0.27, -0.02, 0.025, 'chrome'); }
    if (kind === 'four') { b.box(x, H, 0, w - 0.06, 0.008, D - 0.1, 'ecran'); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.cyl(x + s[0] * w * 0.2, H + 0.006, s[1] * D * 0.18, 0.08, 0.004, 'anthra'); }); }
  }
  function kwall(b, x, w, D, y, h, hood) {
    if (hood) { b.box(x, y + 0.1, 0, w, 0.12, D + 0.1, 'inox', 0, 0, 0).box(x, y + 0.22, -D / 2 + 0.15, 0.3, h - 0.22, 0.25, 'inox'); return; }
    b.box(x, y, 0, w - 0.004, h, D, 'blanc'); fronts(b, x, y, D / 2, w - 0.004, h, w > 0.65 ? 2 : 1, 1, 'main', 'inox');
  }
  function plant(b, x, z, s, pot) {
    b.cone(x, 0, z, 0.15 * s, 0.2 * s, 0.35 * s, pot || 'anthra').cyl(x, 0.33 * s, z, 0.18 * s, 0.02, 'terre');
    b.cyl(x, 0.33 * s, z, 0.02 * s, 0.4 * s, 'tronc');
    [[0, 0.95, 0, 0.32], [0.16, 0.78, 0.08, 0.24], [-0.15, 0.82, -0.06, 0.24], [0.02, 0.7, -0.15, 0.22], [-0.05, 1.15, 0.04, 0.22]].forEach(function (q, i) { b.sph(x + q[0] * s, q[1] * s, z + q[2] * s, q[3] * s, i % 2 ? 'planteC' : 'plante'); });
  }

  /* ---------- Catalogue ---------- */
  const MODELS = {};
  function def(k, t, c, w, h, z, f, x) { MODELS[k] = Object.assign({ t: t, c: c, w: w, h: h, z: z, f: f }, x || {}); }

  /* Bâtiment */
  def('toit', 'Toiture deux pans', 'bat', 1000, 800, 250, function (b, W, D, H, o) {
    const ov = 0.35;
    [-1, 1].forEach(function (s) { b.seg(0, -ov * H / (D / 2), s * (D / 2 + ov), 0, H, 0, W + ov * 2, 'tx:' + o.rev, 0.08); });
    b.box(0, H - 0.02, 0, W + ov * 2, 0.08, 0.16, 'mainD');
    [-1, 1].forEach(function (s) { b.wedge(s * (W / 2 - 0.1), 0, 0, 0.2, H - 0.06, D, 'creme'); });
  }, { a: 300, col: '#9A3412', n: 'Toiture', xr: 1, nd: 1, rev: 'tuiles', revs: 'toit' });
  const OV = 0.35;
  def('toit4', 'Toiture quatre pans', 'bat', 1000, 800, 250, function (b, W, D, H, o) {
    const w = W + OV * 2, d = D + OV * 2, r = Math.min(0.5, (d / 2) / w);
    b.shp('hip:' + r.toFixed(3), 0, -OV * H / (d / 2), 0, w, H + OV * H / (d / 2), d, 'tx:' + o.rev);
  }, { a: 300, col: '#FFFFFF', n: 'Toiture', xr: 1, nd: 1, rev: 'tuiles', revs: 'toit' });
  def('toit1', 'Toiture monopente', 'bat', 800, 600, 150, function (b, W, D, H, o) {
    b.shp('mono', 0, 0, 0, W + OV * 2, H, D + OV * 2, 'tx:' + o.rev);
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.1), -0.3, -D / 2 + 0.1, 0.2, 0.3, 0.2, 'creme'); });
  }, { a: 300, col: '#FFFFFF', n: 'Toiture', xr: 1, nd: 1, rev: 'bacacier', revs: 'toit' });
  def('toitplat', 'Toit plat avec acrotère', 'bat', 1000, 800, 90, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.3, D, 'tx:banche').box(0, 0.3, 0, W - 0.4, 0.06, D - 0.4, 'tx:gravier');
    const t = 0.2, h = H - 0.3;
    b.box(0, 0.3, -D / 2 + t / 2, W, h, t, 'tx:enduit').box(0, 0.3, D / 2 - t / 2, W, h, t, 'tx:enduit').box(-W / 2 + t / 2, 0.3, 0, t, h, D - t * 2, 'tx:enduit').box(W / 2 - t / 2, 0.3, 0, t, h, D - t * 2, 'tx:enduit');
    b.box(0, H, -D / 2 + t / 2, W + 0.04, 0.04, t + 0.04, 'alu').box(0, H, D / 2 - t / 2, W + 0.04, 0.04, t + 0.04, 'alu').box(-W / 2 + t / 2, H, 0, t + 0.04, 0.04, D, 'alu').box(W / 2 - t / 2, H, 0, t + 0.04, 0.04, D, 'alu');
  }, { a: 300, n: 'Toiture', xr: 1, nd: 1 });
  def('toitshed', 'Toiture industrielle en sheds', 'bat', 2400, 1600, 300, function (b, W, D, H, o) {
    const n = Math.max(1, Math.round(W / 6)), wi = W / n;
    for (let i = 0; i < n; i++) b.at(-W / 2 + wi * (i + 0.5), 0, PI / 2, function () { b.shp('mono', 0, 0, 0, D, H, wi, 'tx:' + o.rev); b.box(0, 0.05, -wi / 2 - 0.02, D, H - 0.1, 0.04, 'verre'); for (let k = 1; k < D / 1.5; k++) b.box(-D / 2 + k * 1.5, 0, -wi / 2 - 0.03, 0.06, H, 0.06, 'acier'); });
  }, { a: 700, col: '#FFFFFF', n: 'Toiture', xr: 1, nd: 1, rev: 'bacacier', revs: 'toit' });
  def('dalle', 'Dalle d’étage (plancher)', 'bat', 600, 400, 22, function (b, W, D, H, o) { b.box(0, 0, 0, W, H - 0.02, D, 'tx:banche').box(0, H - 0.02, 0, W, 0.02, D, 'tx:' + o.rev); }, { a: 280, n: 'Étage', nd: 1, rev: 'parquet', revs: 'sol' });
  def('escquart', 'Escalier quart tournant', 'bat', 330, 330, 270, function (b, W, D, H) {
    const n = Math.max(6, Math.ceil(H / 0.18)), rise = H / n, sw = Math.min(1.0, Math.min(W, D) * 0.33), n1 = Math.max(2, Math.min(n - 3, Math.floor((W - sw) / 0.27))), run1 = (W - sw) / n1, n2 = n - n1 - 1, run2 = (D - sw) / Math.max(1, n2), zf = D / 2 - sw / 2, xr = W / 2 - sw / 2;
    for (let i = 0; i < n1; i++) b.box(-W / 2 + run1 * (i + 0.5), (i + 1) * rise - 0.05, zf, run1 + 0.03, 0.05, sw, 'tx:bois');
    b.box(xr, (n1 + 1) * rise - 0.05, zf, sw, 0.05, sw, 'tx:bois');
    for (let i = 0; i < n2; i++) b.box(xr, (n1 + 2 + i) * rise - 0.05, D / 2 - sw - run2 * (i + 0.5), sw, 0.05, run2 + 0.03, 'tx:bois');
    b.seg(-W / 2, 0, D / 2 - 0.02, W / 2 - sw, (n1 + 1) * rise, D / 2 - 0.02, 0.05, 'blanc', 0.25).seg(W / 2 - 0.02, (n1 + 1) * rise, D / 2 - sw, W / 2 - 0.02, H, -D / 2, 0.05, 'blanc', 0.25);
    b.seg(-W / 2, 0.95, D / 2 - 0.02, W / 2 - sw, (n1 + 1) * rise + 0.95, D / 2 - 0.02, 0.045, 'boisF').seg(W / 2 - 0.02, (n1 + 1) * rise + 0.95, D / 2 - sw, W / 2 - 0.02, H + 0.95, -D / 2, 0.045, 'boisF');
    b.box(W / 2 - 0.03, 0, D / 2 - 0.03, 0.06, (n1 + 1) * rise + 1.0, 0.06, 'boisF');
  }, { n: 'Escalier', nd: 1 });
  def('eschel', 'Escalier hélicoïdal', 'bat', 180, 180, 270, function (b, W, D, H) {
    const r = Math.min(W, D) / 2, n = Math.max(8, Math.ceil(H / 0.19)), rise = H / n, da = PI * 2 * 0.95 / n * 1.2;
    b.cyl(0, 0, 0, 0.06, H + 1.0, 'acier');
    for (let i = 0; i < n; i++) { const a = i * da; b.at(0, 0, -a, function () { b.box(r / 2, (i + 1) * rise - 0.04, 0, r - 0.05, 0.04, Math.max(0.2, 2 * r * Math.sin(da / 2) + 0.04), 'tx:bois'); b.box(r - 0.03, (i + 1) * rise, 0, 0.02, 0.95, 0.02, 'acier'); }); }
    for (let i = 0; i < n; i++) { const a0 = i * da, a1 = (i + 1) * da; b.seg(Math.cos(a0) * (r - 0.03), (i + 1) * rise + 0.95, Math.sin(a0) * (r - 0.03), Math.cos(a1) * (r - 0.03), (i + 2) * rise + 0.95, Math.sin(a1) * (r - 0.03), 0.04, 'boisF'); }
  }, { n: 'Escalier', nd: 1 });
  def('rampe', 'Rampe d’accès (plan incliné)', 'bat', 600, 150, 50, function (b, W, D, H, o) {
    b.at(0, 0, -PI / 2, function () { b.shp('mono', 0, 0, 0, D, H, W, 'tx:' + o.rev); });
    [-1, 1].forEach(function (s) { const z = s * (D / 2 - 0.04); b.seg(-W / 2, 0.9, z, W / 2, H + 0.9, z, 0.045, 'inox'); for (let i = 0; i <= Math.round(W / 1.5); i++) { const x = -W / 2 + i * W / Math.round(W / 1.5); b.box(x, H * (x + W / 2) / W, z, 0.045, 0.9, 0.045, 'inox'); } });
  }, { n: 'Rampe', nd: 1, rev: 'beton', revs: 'sol' });
  def('poutre', 'Poutre métallique (IPE)', 'bat', 600, 20, 40, function (b, W, D, H) { b.box(0, 0, 0, W, 0.02, D, 'main').box(0, 0.02, 0, W, H - 0.04, 0.012, 'main').box(0, H - 0.02, 0, W, 0.02, D, 'main'); }, { a: 400, col: '#6B7A89' });
  def('poteaum', 'Poteau métallique (HEA)', 'bat', 30, 30, 600, function (b, W, D, H) { b.box(0, 0, 0, W + 0.1, 0.03, D + 0.1, 'acier').box(0, 0.03, -D / 2 + 0.01, W, H - 0.03, 0.02, 'main').box(0, 0.03, D / 2 - 0.01, W, H - 0.03, 0.02, 'main').box(0, 0.03, 0, 0.012, H - 0.03, D - 0.04, 'main'); }, { col: '#6B7A89' });
  def('auvent', 'Auvent (casquette)', 'bat', 300, 120, 30, function (b, W, D, H) {
    b.seg(0, H, -D / 2, 0, H - 0.12, D / 2, W, 'acier', 0.06); b.seg(0, H + 0.035, -D / 2 + 0.05, 0, H - 0.085, D / 2 - 0.05, W - 0.1, 'verre', 0.02);
    [-1, 1].forEach(function (s) { b.seg(s * (W / 2 - 0.2), H + 0.9, -D / 2, s * (W / 2 - 0.2), H - 0.1, D / 2 - 0.1, 0.02, 'inox'); });
  }, { a: 230, nd: 1 });
  def('marquise', 'Marquise de quai', 'bat', 1200, 400, 60, function (b, W, D, H) {
    b.seg(0, H, -D / 2, 0, H - 0.25, D / 2, W, 'tx:bacacier', 0.08);
    const n = Math.max(2, Math.round(W / 4) + 1);
    for (let i = 0; i < n; i++) { const x = -W / 2 + 0.1 + i * (W - 0.2) / (n - 1); b.seg(x, H - 0.05, -D / 2, x, H - 0.3, D / 2, 0.12, 'main', 0.25); b.seg(x, H - 1.3, -D / 2, x, H - 0.25, D / 3, 0.08, 'main'); }
    b.box(0, H - 0.45, D / 2 - 0.05, W, 0.22, 0.08, 'main');
  }, { a: 420, col: '#475569', nd: 1 });
  def('sasquai', 'Sas d’étanchéité de quai', 'bat', 360, 60, 360, function (b, W, D, H) {
    const t = 0.55;
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - t / 2), 0.9, 0, t, H - 0.9, D, 'noir'); b.box(s * (W / 2 - t / 2), 0.9, D / 2 + 0.003, t - 0.05, H - 1.0, 0.006, 'jaune'); });
    b.box(0, H - 0.7, 0, W - t * 2, 0.7, D, 'noir').box(0, H - 0.4, D / 2 + 0.003, W - t * 2 - 0.1, 0.1, 0.006, 'jaune');
    b.box(0, 0, -D / 2 + 0.1, W, 0.9, 0.2, 'tx:banche').box(-W / 2 + 0.15, 0.45, D / 2 - 0.05, 0.25, 0.25, 0.3, 'noir').box(W / 2 - 0.15, 0.45, D / 2 - 0.05, 0.25, 0.25, 0.3, 'noir');
  }, { nd: 1 });
  def('lanterneau', 'Lanterneau (exutoire)', 'bat', 120, 120, 55, function (b, W, D, H) { b.box(0, 0, 0, W, 0.3, D, 'grisC').box(0, 0.3, 0, W - 0.04, 0.04, D - 0.04, 'alu').sph(0, 0.32, 0, Math.min(W, D) / 2 - 0.05, 'verre', (H - 0.32) / (Math.min(W, D) / 2 - 0.05)); }, { a: 750, nd: 1 });
  /* parties d'une clôture, d'un muret ou d'une haie hors des portails coulissants insérés (trous en cm le long de l'axe, depuis le centre) */
  function morceaux(L, trous) {
    let seg = [[-L / 2, L / 2]];
    (trous || []).forEach(function (t) {
      const a = t[0] / 100, c = t[1] / 100, out = [];
      seg.forEach(function (s) { if (c <= s[0] || a >= s[1]) out.push(s); else { if (a > s[0]) out.push([s[0], a]); if (c < s[1]) out.push([c, s[1]]); } });
      seg = out;
    });
    return seg.filter(function (s) { return s[1] - s[0] > 0.02; });
  }
  def('murbas', 'Muret', 'bat', 300, 20, 100, function (b, W0, D0, H, o) {
    long(b, W0, D0, function (W, D) {
      morceaux(W, o.trous).forEach(function (s) { const l = s[1] - s[0], c = (s[0] + s[1]) / 2; b.box(c, 0, 0, l, H - 0.05, D, 'tx:' + o.rev).box(c, H - 0.05, 0, l + 0.04, 0.05, D + 0.06, 'pierre'); });
    });
  }, { nd: 1, rev: 'pierre', revs: 'mur' });
  def('portailcoul', 'Portail coulissant', 'ext', 400, 20, 180, function (b, W, D, H) {
    b.box(0, 0, 0, W + 1.2, 0.03, 0.08, 'acier');
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 + 0.12), 0, 0, 0.18, H + 0.15, 0.18, 'main'); });
    b.box(0, 0.08, 0, W, 0.06, 0.05, 'main').box(0, H - 0.06, 0, W, 0.06, 0.05, 'main').box(0, H * 0.5, 0, W, 0.04, 0.04, 'main');
    for (let x = -W / 2 + 0.06; x < W / 2; x += 0.12) b.box(x, 0.08, 0, 0.025, H - 0.1, 0.025, 'main');
    [-1, 1].forEach(function (s) { b.cyl(s * W / 3, 0.06, 0, 0.06, 0.04, 'pneu', 'z'); });
  }, { col: '#374151', nd: 1 });
  def('garde', 'Garde-corps', 'bat', 300, 10, 110, function (b, W, D) { rail(b, -W / 2 + 0.03, 0, W / 2 - 0.03, 0, 0, 'main'); }, { col: '#F5B30F' });

  /* Stockage */
  def('rackdyn', 'Rack dynamique (palettes)', 'sto', 280, 400, 450, function (b, W, D, H, o) {
    const nb = Math.max(1, Math.round(W / 2.8)), L = o.lev, lh = (H - 0.35) / L, nz = Math.max(1, Math.ceil((D - 0.1) / 1.3)), zs = [], up = o.galva ? GALVA : 'bleu', bm = o.galva ? GALVA_D : 'orange', xs = [], posts = [];
    for (let j = 0; j <= nz; j++) zs.push(-D / 2 + 0.035 + j * (D - 0.07) / nz);
    for (let i = 0; i <= nb; i++) { const x = -W / 2 + 0.045 + i * (W - 0.09) / nb; xs.push(x); frameRow(b, x, zs, H, up); zs.forEach(function (z) { posts.push([x, z, H]); }); }
    const bw = (W - 0.09) / nb, np = Math.max(1, Math.floor((D - 0.1) / 1.25)), ph = Math.min(lh - 0.3, 1.3);
    for (let i = 0; i < nb; i++) {
      const xc = -W / 2 + 0.045 + bw * (i + 0.5), nl = Math.max(1, Math.floor((bw - 0.1) / 0.95));
      for (let k = 0; k < L; k++) {
        const y = 0.25 + k * lh;
        if (k) [-1, 1].forEach(function (s) { b.box(xc, y - 0.14, s * (D / 2 - 0.035), bw - 0.09, 0.12, 0.05, bm); });
        for (let l = 0; l < nl; l++) {
          const xl = xc - bw / 2 + (bw / nl) * (l + 0.5);
          [-0.3, 0.3].forEach(function (d) { b.seg(xl + d, y + 0.09, -D / 2 + 0.05, xl + d, y, D / 2 - 0.05, 0.06, 'acier', 0.04); });
          if (o.load) for (let p = 0; p < np; p++) {
            const zc = D / 2 - 0.7 - p * 1.25, yy = y + 0.03 + (D / 2 - zc) * 0.09 / D;
            const st = slotSt(b, o, 's' + k + '_' + (i * nl + l) + '_' + p, p === np - 1 && o.rnd() < 0.4 ? '0' : 'c', xl, yy + 0.5, zc);
            if (st === '0') continue;
            if (st === 'c' && o.sansC) { instRec(b, PAL_GLB, xl, yy, zc, 0.8, 1.2, ph - 0.006); continue; }
            pallet(b, xl, yy, zc, 0.8, 1.2); if (st !== 'v') goods(b, xl, yy + 0.144, zc, 0.78, 1.15, ph - 0.15);
          }
        }
      }
    }
    if (o.prot) protG(b, xs, W - 0.09, [[D / 2, 1], [-D / 2, -1]], D);
    if (o.toit) toitG(b, W, -D / 2 - 0.6, D / 2 + 0.6, H + 0.3, true, posts);
  }, { lev: 3, load: true, n: 'Dynamique' });
  def('drivein', 'Rack par accumulation', 'sto', 420, 600, 600, function (b, W, D, H, o) {
    const nb = Math.max(1, Math.round(W / 1.45)), L = o.lev, lh = (H - 0.2) / L, nz = Math.max(1, Math.ceil(D / 1.4)), zs = [], bw = (W - 0.09) / nb, up = o.galva ? GALVA : 'bleu', bm = o.galva ? GALVA_D : 'orange', xs = [], posts = [];
    for (let j = 0; j <= nz; j++) zs.push(-D / 2 + 0.035 + j * (D - 0.07) / nz);
    for (let i = 0; i <= nb; i++) {
      const x = -W / 2 + 0.045 + i * bw; xs.push(x);
      zs.forEach(function (z) { b.box(x, 0, z, 0.09, H, 0.07, up); posts.push([x, z, H]); });
      for (let k = 1; k < L; k++) { if (i > 0) b.box(x - 0.08, k * lh - 0.06, 0, 0.08, 0.05, D - 0.07, bm); if (i < nb) b.box(x + 0.08, k * lh - 0.06, 0, 0.08, 0.05, D - 0.07, bm); }
    }
    b.box(0, H - 0.12, -D / 2 + 0.035, W - 0.09, 0.12, 0.05, bm).box(0, H - 0.12, D / 2 - 0.035, W - 0.09, 0.12, 0.05, bm);
    const np = Math.max(1, Math.floor((D - 0.1) / 1.05)), ph = Math.min(lh - 0.25, 1.3);
    if (o.load) for (let i = 0; i < nb; i++) {
      const xc = -W / 2 + 0.045 + bw * (i + 0.5);
      for (let k = 0; k < L; k++) {
        const y = k ? k * lh - 0.01 : 0.01, n = Math.max(1, np - Math.floor(o.rnd() * 3));
        for (let p = 0; p < np; p++) {
          const zc = -D / 2 + 0.6 + p * 1.05, st = slotSt(b, o, 's' + k + '_' + i + '_' + p, p < n ? 'c' : '0', xc, y + 0.6, zc);
          if (st === '0') continue;
          if (st === 'c' && o.sansC) { instRec(b, PAL_GLB, xc, y, zc, 1.2, 1.0, ph - 0.006); continue; }
          pallet(b, xc, y, zc, 1.2, 1.0); if (st !== 'v') goods(b, xc, y + 0.144, zc, 1.15, 0.98, ph - 0.15);
        }
      }
    }
    if (o.prot) protG(b, xs, W - 0.09, [[D / 2, 1], [-D / 2, -1]], D);
    if (o.toit) toitG(b, W, -D / 2 - 0.6, D / 2 + 0.6, H + 0.3, true, posts);
  }, { lev: 4, load: true, n: 'Accumulation' });
  function canti(b, W, D, H, o, dbl) {
    const n = Math.max(2, Math.round(W / 1.3) + 1), L = o.lev, cz = dbl ? 0 : -D / 2 + 0.09, arm = dbl ? D / 2 - 0.12 : D - 0.22, sides = dbl ? [-1, 1] : [1], step = (H - 0.3) / L;
    const mM = o.galva ? GALVA : 'main', mD = o.galva ? GALVA_D : 'mainD', posts = [];
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + 0.08 + i * (W - 0.16) / (n - 1);
      b.box(x, 0, cz, 0.16, H, 0.18, mM); posts.push([x, cz, H]);
      sides.forEach(function (s) {
        b.box(x, 0, cz + s * (arm / 2 + 0.09), 0.16, 0.16, arm, mD);
        for (let k = 1; k <= L; k++) { const y = 0.16 + k * step; b.seg(x, y + 0.06, cz + s * 0.09, x, y + 0.02, cz + s * (arm + 0.09), 0.08, mM, 0.1); b.box(x, y + 0.04, cz + s * (arm + 0.07), 0.08, 0.1, 0.03, mM); }
      });
      if (i < n - 1) { const x1 = -W / 2 + 0.08 + (i + 1) * (W - 0.16) / (n - 1); b.seg(x + 0.08, 0.3, cz, x1 - 0.08, H - 0.3, cz, 0.04, mD).seg(x + 0.08, H - 0.3, cz, x1 - 0.08, 0.3, cz, 0.04, mD); }
    }
    /* toiture : bras de toiture en tête de colonne, au-dessus des bras de charge, débord de 50 cm */
    if (o.toit) toitG(b, W - 0.16, dbl ? -(arm + 0.59) : cz - 0.3, cz + arm + 0.59, H + 0.2, dbl, posts, dbl ? [-1, 1] : [1]);
    /* protections d'extrémité sur toute la longueur des bras */
    if (o.prot) protG(b, [], W - 0.16, [], dbl ? 2 * arm + 0.18 : arm + 0.18, dbl ? 0 : cz + (arm + 0.09) / 2);
    if (!o.load) return;
    sides.forEach(function (s, si) {
      for (let k = 0; k <= L; k++) {
        const y = k ? 0.27 + k * step : 0.16, ty = o.rnd(), fill = 0.45 + o.rnd() * 0.45, z0 = cz + s * 0.12;
        const st = slotSt(b, o, (si ? 'b' : 's') + k + '_0_0', k === L && o.rnd() < 0.5 ? '0' : 'c', 0, y + 0.1, z0 + s * arm / 2);
        if (st === '0') continue;
        if (ty < 0.4) { const r = 0.045, m = Math.floor(arm * fill / (r * 2.1)); for (let j = 0; j < m; j++) b.cyl(0, y + r, z0 + s * (r + j * r * 2.1), r, W + 0.3, 'acier', 'x'); }
        else if (ty < 0.7) { const m = Math.floor(arm * fill / 0.13); for (let j = 0; j < m; j++) b.box(0, y, z0 + s * (0.06 + j * 0.13), W + 0.4, 0.1, 0.12, 'boisC'); }
        else { const m = Math.floor(arm * fill / 0.16); for (let j = 0; j < m; j++) b.box(0, y, z0 + s * (0.08 + j * 0.16), W + 0.2, 0.14, 0.12, j % 2 ? 'gris' : 'acier'); }
      }
    });
  }
  def('canti1', 'Cantilever simple face', 'sto', 520, 150, 400, function (b, W, D, H, o) { canti(b, W, D, H, o, false); }, { lev: 3, load: true, col: '#1F4E79', n: 'Cantilever' });
  def('canti2', 'Cantilever double face', 'sto', 520, 300, 400, function (b, W, D, H, o) { canti(b, W, D, H, o, true); }, { lev: 3, load: true, col: '#1F4E79', n: 'Cantilever' });
  def('rayonmi', 'Rayonnage mi-lourd (cartons)', 'sto', 250, 80, 250, function (b, W, D, H, o) {
    const ys = shelves(b, W, D, H, o.lev, o.galva ? GALVA : 'main', 'grisC');
    ys.forEach(function (y, i) {
      b.box(0, y - 0.07, D / 2 - 0.02, W - 0.08, 0.07, 0.04, o.galva ? GALVA_D : 'orange'); if (!o.load || i === ys.length - 1) return;
      const gap = ys[i + 1] - y - 0.08, n = Math.max(1, Math.floor((W - 0.12) / 0.45)), cw = (W - 0.12) / n;
      for (let j = 0; j < n; j++) {
        const h = Math.min(gap, 0.2 + o.rnd() * 0.3), x = -W / 2 + 0.06 + cw * (j + 0.5), st = slotSt(b, o, 's' + i + '_' + j + '_0', o.rnd() > 0.15 ? 'c' : '0', x, y + 0.1, 0);
        if (st !== '0') { if (o.sansC) instRec(b, CARTON_GLB, x, y + 0.025, 0.02, cw - 0.02, D - 0.12, h); else b.box(x, y + 0.025, 0.02, cw - 0.02, h, D - 0.12, 'carton'); }
      }
    });
    stoAcc(b, W, D, H, o);
  }, { lev: 4, load: true, col: '#1F4E79' });
  def('etagerebac', 'Étagère à bacs', 'sto', 120, 50, 200, function (b, W, D, H, o) {
    const ys = shelves(b, W, D, H, o.lev, o.galva ? GALVA : 'acier', 'grisC');
    ys.forEach(function (y, i) { if (i === ys.length - 1) return; const n = Math.max(1, Math.floor((W - 0.06) / 0.23)), cw = (W - 0.06) / n, h = Math.min(0.16, ys[i + 1] - y - 0.06); for (let j = 0; j < n; j++) { const x = -W / 2 + 0.03 + cw * (j + 0.5); if (slotSt(b, o, 's' + i + '_' + j + '_0', 'c', x, y + 0.1, 0) === '0') continue; b.box(x, y + 0.025, 0, cw - 0.02, h, D - 0.06, 'main').box(x, y + 0.025, D / 2 - 0.035, cw - 0.03, h * 0.55, 0.012, 'mainD').box(x, y + 0.03 + h * 0.6, D / 2 - 0.03, cw * 0.5, 0.04, 0.006, 'blanc'); } });
    stoAcc(b, W, D, H, o);
  }, { lev: 6, col: '#2563EB' });
  def('picking', 'Rack de picking dynamique', 'sto', 270, 120, 220, function (b, W, D, H, o) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * (W / 2 - 0.04), 0, s[1] * (D / 2 - 0.035), 0.08, H, 0.07, o.galva ? GALVA : 'main'); });
    const L = o.lev, sl = Math.atan2(0.14, D), nx = Math.max(1, Math.floor((W - 0.1) / 0.42)), cw = (W - 0.1) / nx, nz = Math.max(1, Math.floor((D - 0.06) / 0.42));
    for (let k = 0; k < L; k++) {
      const y = 0.3 + k * (H - 0.6) / Math.max(1, L - 1);
      b.seg(0, y + 0.14, -D / 2, 0, y, D / 2, W - 0.08, 'acier', 0.02);
      b.box(0, y - 0.06, D / 2 - 0.01, W - 0.08, 0.05, 0.02, 'jaune');
      if (o.load) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const z = D / 2 - 0.23 - j * 0.42, yy = y + 0.02 + (D / 2 - z) * 0.14 / D; if (slotSt(b, o, 's' + k + '_' + i + '_' + j, j === nz - 1 && o.rnd() < 0.3 ? '0' : 'c', -W / 2 + 0.05 + cw * (i + 0.5), yy + 0.1, z) === '0') continue; if (o.sansC) instRec(b, CARTON_GLB, -W / 2 + 0.05 + cw * (i + 0.5), yy, z, cw - 0.04, 0.38, 0.22, sl); else b.box(-W / 2 + 0.05 + cw * (i + 0.5), yy, z, cw - 0.04, 0.22, 0.38, 'carton', 0, sl); }
    }
    stoAcc(b, W, D, H, o);
  }, { lev: 4, load: true, col: '#1F4E79' });
  /* rayonnages et étagères (4 montants d'angle) : protections et toiture au choix */
  function stoAcc(b, W, D, H, o) {
    const xs = [-W / 2 + 0.04, W / 2 - 0.04];
    if (o.prot) protG(b, xs, W - 0.08, [[D / 2, 1], [-D / 2, -1]], D);
    if (o.toit) toitG(b, W, -D / 2 - 0.6, D / 2 + 0.6, H + 0.3, false, [[xs[0], -D / 2 + 0.04, H], [xs[1], -D / 2 + 0.04, H], [xs[0], D / 2 - 0.04, H], [xs[1], D / 2 - 0.04, H]]);
  }
  def('mezzanine', 'Mezzanine avec escalier', 'sto', 600, 400, 410, function (b, W, D, H) {
    const dy = Math.max(2.2, H - 1.1), sd = 1.15, dd = D - sd, dz = -D / 2 + dd / 2, nx = Math.max(1, Math.round(W / 3)), nz = Math.max(1, Math.round(dd / 3));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) b.box(-W / 2 + 0.08 + i * (W - 0.16) / nx, 0, -D / 2 + 0.08 + j * (dd - 0.16) / nz, 0.15, dy - 0.25, 0.15, 'main');
    for (let j = 0; j <= nz; j++) b.box(0, dy - 0.25, -D / 2 + 0.08 + j * (dd - 0.16) / nz, W, 0.25, 0.12, 'mainD');
    b.box(0, dy - 0.04, dz, W, 0.04, dd, 'boisC');
    rail(b, -W / 2, -D / 2 + 0.02, W / 2, -D / 2 + 0.02, dy, 'jaune'); rail(b, -W / 2 + 0.02, -D / 2, -W / 2 + 0.02, dz + dd / 2, dy, 'jaune'); rail(b, W / 2 - 0.02, -D / 2, W / 2 - 0.02, dz + dd / 2, dy, 'jaune');
    const n = Math.ceil(dy / 0.19), rise = dy / n, run = Math.min(0.26, (W - 1.6) / n), zs = D / 2 - sd / 2, xb = W / 2 - 0.25;
    rail(b, -W / 2 + 0.02, dz + dd / 2 - 0.02, xb - n * run - 0.05, dz + dd / 2 - 0.02, dy, 'jaune');
    for (let s = 0; s < n; s++) b.box(xb - (s + 0.5) * run, (s + 1) * rise - 0.04, zs, run + 0.02, 0.04, sd - 0.25, 'acier');
    [-1, 1].forEach(function (t) { b.seg(xb, 0, zs + t * (sd / 2 - 0.1), xb - n * run, dy, zs + t * (sd / 2 - 0.1), 0.04, 'main', 0.2); });
    b.seg(xb, 1.0, zs + sd / 2 - 0.1, xb - n * run, dy + 1.0, zs + sd / 2 - 0.1, 0.04, 'jaune');
  }, { col: '#475569', n: 'Mezzanine' });
  def('caissepal', 'Caisse-palette plastique', 'sto', 120, 100, 80, function (b, W, D, H) {
    [-1, 0, 1].forEach(function (s) { b.box(0, 0, s * (D / 2 - 0.08), W, 0.03, 0.12, 'mainD'); [-1, 0, 1].forEach(function (t) { b.box(t * (W / 2 - 0.08), 0.03, s * (D / 2 - 0.08), 0.12, 0.12, 0.12, 'mainD'); }); });
    const t = 0.04;
    b.box(0, 0.15, 0, W, 0.03, D, 'main').box(0, 0.15, -D / 2 + t / 2, W, H - 0.15, t, 'main').box(0, 0.15, D / 2 - t / 2, W, H - 0.15, t, 'main').box(-W / 2 + t / 2, 0.15, 0, t, H - 0.15, D - t * 2, 'main').box(W / 2 - t / 2, 0.15, 0, t, H - 0.15, D - t * 2, 'main');
    b.box(0, H - 0.04, D / 2 + 0.005, W, 0.04, 0.012, 'mainD').box(0, H - 0.04, -D / 2 - 0.005, W, 0.04, 0.012, 'mainD');
  }, { col: '#64748B' });
  def('grillage', 'Conteneur grillagé', 'sto', 120, 80, 100, function (b, W, D, H) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * (W / 2 - 0.05), 0, s[1] * (D / 2 - 0.05), 0.1, 0.12, 0.1, 'acier'); });
    b.box(0, 0.12, 0, W, 0.04, D, 'acier');
    mesh(b, -W / 2, -D / 2, W / 2, -D / 2, 0.16, H - 0.16, 0.05, 'acier'); mesh(b, -W / 2, D / 2, W / 2, D / 2, 0.16, H - 0.16, 0.05, 'acier');
    mesh(b, -W / 2, -D / 2, -W / 2, D / 2, 0.16, H - 0.16, 0.05, 'acier'); mesh(b, W / 2, -D / 2, W / 2, D / 2, 0.16, H - 0.16, 0.05, 'acier');
  });
  def('rollcont', 'Roll conteneur', 'sto', 72, 81, 170, function (b, W, D, H, o) {
    b.box(0, 0.14, 0, W, 0.04, D, 'acier'); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { castor(b, s[0] * (W / 2 - 0.06), s[1] * (D / 2 - 0.06), 0.14); });
    mesh(b, -W / 2, -D / 2, W / 2, -D / 2, 0.18, H - 0.18, 0.1, 'acier'); mesh(b, -W / 2, -D / 2, -W / 2, D / 2, 0.18, H - 0.18, 0.1, 'acier'); mesh(b, W / 2, -D / 2, W / 2, D / 2, 0.18, H - 0.18, 0.1, 'acier');
    b.box(0, 0.18 + (H - 0.18) / 2, 0, W - 0.04, 0.02, D - 0.04, 'acier');
    if (o.load) { goods(b, 0, 0.18, 0, W - 0.1, D - 0.1, (H - 0.2) / 2 - 0.06); goods(b, 0, 0.2 + (H - 0.18) / 2, 0, W - 0.1, D - 0.1, (H - 0.2) / 2 - 0.15); }
  }, { load: true });
  def('bacs', 'Pile de bacs plastiques', 'sto', 60, 40, 120, function (b, W, D, H) {
    const n = Math.max(1, Math.floor(H / 0.22)), h = H / n;
    for (let i = 0; i < n; i++) { const y = i * h; b.box(0, y, 0, W - 0.02, h - 0.015, D - 0.02, 'main').box(0, y + h - 0.03, 0, W, 0.025, D, 'mainD').box(0, y + h * 0.55, D / 2 - 0.006, W * 0.25, 0.04, 0.01, 'anthra'); }
  }, { col: '#2563EB' });
  def('ibc', 'Cuve IBC 1000 L', 'sto', 120, 100, 116, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.15, D, 'acier');
    b.box(0, 0.15, 0, W - 0.08, H - 0.2, D - 0.08, '#EEF2F5');
    for (let i = 0; i <= 6; i++) { const x = -W / 2 + 0.02 + i * (W - 0.04) / 6; b.box(x, 0.15, D / 2 - 0.02, 0.02, H - 0.15, 0.02, 'acier').box(x, 0.15, -D / 2 + 0.02, 0.02, H - 0.15, 0.02, 'acier'); }
    for (let i = 0; i <= 5; i++) { const z = -D / 2 + 0.02 + i * (D - 0.04) / 5; b.box(W / 2 - 0.02, 0.15, z, 0.02, H - 0.15, 0.02, 'acier').box(-W / 2 + 0.02, 0.15, z, 0.02, H - 0.15, 0.02, 'acier'); }
    [0.15 + (H - 0.15) / 2, H - 0.02].forEach(function (y) { b.box(0, y, D / 2 - 0.02, W, 0.02, 0.02, 'acier').box(0, y, -D / 2 + 0.02, W, 0.02, 0.02, 'acier').box(W / 2 - 0.02, y, 0, 0.02, 0.02, D, 'acier').box(-W / 2 + 0.02, y, 0, 0.02, 0.02, D, 'acier'); });
    b.cyl(0, H - 0.05, 0, 0.1, 0.06, 'main').cyl(0, 0.22, D / 2 + 0.04, 0.04, 0.1, 'anthra', 'z');
  }, { col: '#1F2937' });
  def('fut', 'Fût 200 L', 'sto', 60, 60, 90, function (b, W, D, H) {
    const r = Math.min(W, D) / 2;
    b.cyl(0, 0, 0, r * 0.97, H, 'main').cyl(0, H * 0.33, 0, r, 0.025, 'mainD').cyl(0, H * 0.66, 0, r, 0.025, 'mainD').cyl(0, H - 0.01, 0, r, 0.02, 'mainD').cyl(r * 0.5, H, 0, 0.04, 0.015, 'mainD');
  }, { col: '#1D4ED8' });
  def('futs', 'Palette de fûts', 'sto', 120, 120, 105, function (b, W, D, H) {
    pallet(b, 0, 0, 0, W, D);
    const r = Math.min(W, D) / 4 - 0.01;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { const x = s[0] * W / 4, z = s[1] * D / 4; b.cyl(x, 0.144, z, r * 0.97, H - 0.144, 'main').cyl(x, 0.144 + (H - 0.144) * 0.5, z, r, 0.025, 'mainD').cyl(x, H - 0.012, z, r, 0.02, 'mainD'); });
  }, { col: '#1D4ED8' });
  def('armsecu', 'Armoire produits inflammables', 'sto', 120, 60, 195, function (b, W, D, H) {
    b.box(0, 0.08, 0, W, H - 0.08, D, 'main').box(0, 0, 0, W - 0.06, 0.08, D - 0.06, 'anthra');
    fronts(b, 0, 0.1, D / 2, W - 0.02, H - 0.14, 2, 1, 'main', 'noir');
    b.wedge(-W / 4, H * 0.6, D / 2 + 0.03, 0.005, 0.2, 0.22, 'noir', PI / 2); b.wedge(W / 4, H * 0.6, D / 2 + 0.03, 0.005, 0.2, 0.22, 'noir', PI / 2);
  }, { col: '#F5B30F' });
  def('cagegaz', 'Cage à bouteilles de gaz', 'sto', 150, 80, 200, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.05, D, 'acier');
    mesh(b, -W / 2, -D / 2, W / 2, -D / 2, 0.05, H - 0.15, 0.1, 'acier', 'main'); mesh(b, -W / 2, -D / 2, -W / 2, D / 2, 0.05, H - 0.15, 0.1, 'acier', 'main'); mesh(b, W / 2, -D / 2, W / 2, D / 2, 0.05, H - 0.15, 0.1, 'acier', 'main'); mesh(b, -W / 2, D / 2, W / 2, D / 2, 0.05, H - 0.15, 0.1, 'acier', 'main');
    b.seg(0, H - 0.1, -D / 2 - 0.05, 0, H, D / 2 + 0.05, W + 0.1, 'main', 0.02);
    const n = Math.max(1, Math.floor((W - 0.1) / 0.26)), cols = ['anthra', 'gris', '#7C2D12', '#1E3A8A'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const x = -W / 2 + 0.13 + i * (W - 0.26) / Math.max(1, n - 1), z = r ? D / 4 : -D / 4, m = cols[(i + r) % 4]; b.cyl(x, 0.05, z, 0.11, 1.35, m).cone(x, 1.4, z, 0.11, 0.04, 0.12, m).cyl(x, 1.52, z, 0.03, 0.08, 'chrome'); }
    b.seg(-W / 2, 1.0, D / 2 - 0.12, W / 2, 1.0, D / 2 - 0.12, 0.015, 'acier');
  }, { col: '#475569' });
  def('bigbag', 'Big bag', 'sto', 100, 100, 120, function (b, W, D, H) {
    b.box(0, 0, 0, W * 0.95, H - 0.05, D * 0.95, 'main').box(0, H - 0.08, 0, W * 0.9, 0.06, D * 0.9, 'mainD');
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * W * 0.42, H - 0.1, s[1] * D * 0.42, 0.05, 0.22, 0.05, 'mainD'); });
    b.cyl(0, H - 0.05, 0, 0.18, 0.12, 'mainD');
  }, { col: '#ECE8DF' });
  def('touret', 'Touret de câble', 'sto', 120, 160, 160, function (b, W, D, H) {
    const r = Math.min(D, H) / 2;
    [-1, 1].forEach(function (s) { b.cyl(s * (W / 2 - 0.04), r, 0, r, 0.08, 'bois', 'x'); });
    b.cyl(0, r, 0, r * 0.8, W - 0.16, 'cable', 'x').cyl(0, r, 0, r * 0.12, W + 0.1, 'acier', 'x');
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; [-1, 1].forEach(function (s) { b.box(s * (W / 2 + 0.005), r + Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0.01, 0.06, r * 0.4, 'boisF', 0, a); }); }
  });
  def('pilepal', 'Pile de palettes vides', 'sto', 120, 80, 150, function (b, W, D, H) { const n = Math.max(1, Math.floor(H / 0.144)); for (let i = 0; i < n; i++) pallet(b, 0, i * 0.144, 0, W, D); });
  def('vlm', 'Magasin vertical automatique', 'sto', 300, 300, 600, function (b, W, D, H) {
    b.box(0, 0, 0, W, H, D, 'main');
    b.box(0, 0.85, D / 2 - 0.15, W * 0.62, 0.55, 0.32, 'anthra').box(0, 0.85, D / 2 + 0.02, W * 0.66, 0.05, 0.12, 'mainD');
    b.box(0, 0.9, D / 2 - 0.05, W * 0.58, 0.08, 0.2, 'acier');
    goods(b, -W * 0.15, 0.98, D / 2 - 0.1, 0.4, 0.25, 0.2); b.box(W * 0.15, 0.98, D / 2 - 0.1, 0.3, 0.15, 0.25, 'bleuC');
    b.box(W * 0.4, 1.3, D / 2 + 0.02, 0.34, 0.26, 0.05, 'noir').box(W * 0.4, 1.32, D / 2 + 0.045, 0.3, 0.22, 0.004, 'ecran');
    b.box(0, H - 0.3, D / 2 + 0.005, W, 0.08, 0.01, 'mainD'); b.box(-W / 2 - 0.005, 0, 0, 0.01, H, 0.08, 'mainD');
    stack(b, W / 2 - 0.15, H, D / 2 - 0.15);
  }, { col: '#E5E7EB', n: 'Magasin vertical' });
  def('conteneur20', 'Conteneur maritime 20 pieds', 'sto', 606, 244, 259, function (b, W, D, H) {
    b.box(0, 0, 0, W - 0.04, H, D - 0.04, 'main');
    const n = Math.round(W / 0.3);
    for (let i = 1; i < n; i++) { const x = -W / 2 + i * W / n; [-1, 1].forEach(function (s) { b.box(x, 0.15, s * (D / 2 - 0.005), 0.1, H - 0.3, 0.03, 'mainD'); }); }
    [-1, 1].forEach(function (s) { [0, H - 0.15].forEach(function (y) { b.box(0, y, s * (D / 2 - 0.01), W, 0.15, 0.04, 'mainD'); }); [-1, 1].forEach(function (t) { b.box(s * (W / 2 - 0.08), 0, t * (D / 2 - 0.08), 0.16, H, 0.16, 'mainD'); }); });
    [-1, 1].forEach(function (s) { b.box(W / 2 - 0.005, 0.12, s * D / 4, 0.02, H - 0.24, D / 2 - 0.06, 'mainD'); [0.18, 0.7].forEach(function (z) { b.cyl(W / 2 + 0.02, 0.1, s * z, 0.018, H - 0.2, 'acier'); }); });
  }, { col: '#1E6091', n: 'Conteneur' });

  /* Manutention et levage */
  def('chariot5', 'Chariot élévateur grande capacité', 'man', 380, 170, 300, function (b, W, D, H, o) { forklift(b, W, D, H, o.load); }, { col: '#DC2626', load: false });
  def('chariotp', 'Chariot élévateur avec palette', 'man', 300, 120, 220, function (b, W, D, H, o) { forklift(b, W, D, H, o.load); }, { col: '#F5B30F', load: true });
  def('retract', 'Chariot à mât rétractable', 'man', 260, 130, 260, function (b, W, D, H, o) {
    const bl = Math.min(1.4, W * 0.52), x0 = W / 2 - bl, leg = W - bl;
    [-1, 1].forEach(function (s) { b.box(-W / 2 + leg / 2, 0, s * (D / 2 - 0.08), leg, 0.2, 0.15, 'main'); wheel(b, -W / 2 + 0.12, s * (D / 2 - 0.08), 0.08, 0.1); b.box(x0 - 0.15, 0.2, s * D * 0.3, 0.09, H - 0.2, 0.08, 'anthra').box(x0 - 0.1, 0.2, s * D * 0.22, 0.06, H * 0.92, 0.06, 'anthra'); });
    b.box(x0 - 0.15, H - 0.1, 0, 0.1, 0.08, D * 0.68, 'anthra').box(x0 - 0.24, 0.25, 0, 0.05, 0.62, D * 0.6, 'anthra');
    [-1, 1].forEach(function (s) { b.box(x0 - 0.27 - 0.55, 0.25, s * 0.2, 1.1, 0.045, 0.1, 'noir'); });
    if (o.load) { pallet(b, x0 - 0.82, 0.3, 0, 1.2, 0.8); goods(b, x0 - 0.82, 0.444, 0, 1.15, 0.78, 0.8); }
    b.box(W / 2 - bl / 2, 0.08, 0, bl, 1.05, D * 0.9, 'main').box(W / 2 - 0.25, 1.13, 0, 0.5, 0.12, D * 0.9, 'mainD');
    b.box(x0 + 0.35, 0.9, 0, 0.36, 0.08, 0.4, 'noir');
    const hg = Math.min(H, 2.15);
    [[x0 + 0.05, -1], [x0 + 0.05, 1], [W / 2 - 0.08, -1], [W / 2 - 0.08, 1]].forEach(function (p) { b.box(p[0], 1.13, p[1] * D * 0.41, 0.05, hg - 1.13, 0.05, 'noir'); });
    b.box(x0 + bl / 2 + 0.0, hg - 0.05, 0, bl - 0.05, 0.05, D * 0.86, 'noir');
    wheel(b, W / 2 - 0.3, 0, 0.17, 0.15);
  }, { col: '#F5B30F', load: true });
  def('preparateur', 'Préparateur de commandes', 'man', 300, 100, 260, function (b, W, D, H, o) {
    const bl = 0.9, xb = W / 2 - bl / 2, fl = W - bl - 0.05;
    b.box(xb, 0.06, 0, bl, 0.9, D, 'main').box(xb + 0.15, 0.96, 0, bl - 0.3, 0.06, D * 0.9, 'mainD');
    [-1, 1].forEach(function (s) { b.box(W / 2 - bl - 0.04, 0.06, s * 0.3, 0.08, H - 0.06, 0.08, 'anthra'); b.box(-W / 2 + fl / 2 + 0.02, 0.06, s * 0.22, fl, 0.06, 0.16, 'noir'); wheel(b, -W / 2 + 0.12, s * 0.22, 0.05, 0.08); });
    const py = 1.05, px = W / 2 - bl / 2 - 0.1;
    b.box(px, py, 0, 0.8, 0.06, D * 0.9, 'acier'); rail(b, px - 0.4, -D * 0.45, px + 0.4, -D * 0.45, py, 'main'); rail(b, px - 0.4, D * 0.45, px + 0.4, D * 0.45, py, 'main');
    b.box(px - 0.32, py, 0, 0.1, 1.05, 0.5, 'mainD').box(px - 0.3, py + 1.05, 0, 0.16, 0.06, 0.6, 'noir');
    b.at(px + 0.05, 0, -PI / 2, function () { person(b, 'anthra', 'jean', true, null); }, py + 0.06);
    if (o.load) { pallet(b, -W / 2 + fl / 2 + 0.02, 0.12, 0, 1.2, 0.8); goods(b, -W / 2 + fl / 2 + 0.02, 0.264, 0, 1.15, 0.78, 0.7); }
    b.box(W / 2 - bl - 0.04, H - 0.06, 0, 0.12, 0.06, 0.7, 'anthra');
  }, { col: '#F5B30F', load: true });
  def('tpelec', 'Transpalette électrique', 'man', 190, 75, 140, function (b, W, D, H, o) {
    const bl = 0.55, fl = W - bl;
    [-1, 1].forEach(function (s) { b.box(-W / 2 + fl / 2, 0.035, s * 0.19, fl, 0.05, 0.17, 'noir'); wheel(b, -W / 2 + 0.1, s * 0.19, 0.04, 0.07); });
    b.box(W / 2 - bl / 2, 0.04, 0, bl, 0.75, D, 'main').box(W / 2 - bl / 2, 0.79, 0, bl - 0.05, 0.05, D - 0.05, 'noir');
    b.seg(W / 2 - 0.2, 0.84, 0, W / 2 + 0.15, H - 0.05, 0, 0.06, 'noir').box(W / 2 + 0.17, H - 0.07, 0, 0.12, 0.06, 0.42, 'noir');
    wheel(b, W / 2 - 0.25, 0, 0.12, 0.08);
    if (o.load) { pallet(b, -W / 2 + fl / 2, 0.085, 0, 1.2, 0.8); goods(b, -W / 2 + fl / 2, 0.23, 0, 1.15, 0.78, 0.9); }
  }, { col: '#F28C1A', load: false });
  def('tracteur', 'Tracteur de manutention', 'man', 200, 110, 140, function (b, W, D) { tractor(b, W, D); }, { col: '#1F4E79' });
  def('remorque', 'Chariot de train logistique', 'man', 200, 100, 110, function (b, W, D, H, o) { cart(b, W - 0.5, D, o.load); }, { load: true });
  def('train', 'Train logistique (tracteur + 3 chariots)', 'man', 850, 110, 140, function (b, W, D, H, o) {
    const tl = 1.9, cl = (W - tl - 0.3) / 3;
    b.at(W / 2 - tl / 2, 0, 0, function () { tractor(b, tl, D); });
    for (let i = 0; i < 3; i++) b.at(W / 2 - tl - 0.15 - cl * (i + 0.5), 0, 0, function () { cart(b, cl - 0.55, D - 0.05, o.load); });
  }, { col: '#1F4E79', load: true });
  def('diable', 'Diable', 'man', 50, 55, 130, function (b, W, D, H) {
    b.box(0, 0, D / 2 - 0.14, W - 0.08, 0.012, 0.26, 'acier');
    [-1, 1].forEach(function (s) { b.seg(s * (W / 2 - 0.08), 0.02, D / 2 - 0.27, s * (W / 2 - 0.08), H - 0.04, -D / 2 + 0.1, 0.03, 'main'); b.cyl(s * (W / 2 - 0.03), 0.12, -D / 2 + 0.14, 0.12, 0.06, 'pneu', 'x'); });
    for (let y = 0.35; y < H - 0.2; y += 0.3) b.box(0, y, D / 2 - 0.27 - (y / H) * (D - 0.37), W - 0.16, 0.02, 0.02, 'main');
    b.cyl(0, H - 0.04, -D / 2 + 0.1, 0.018, W - 0.12, 'noir', 'x');
  }, { col: '#DC2626' });
  def('plateau', 'Chariot à plateau', 'man', 100, 60, 95, function (b, W, D, H) {
    b.box(0, 0.16, 0, W, 0.04, D, 'main').box(0, 0.2, 0, W - 0.04, 0.006, D - 0.04, 'noir');
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { castor(b, s[0] * (W / 2 - 0.08), s[1] * (D / 2 - 0.08), 0.16); });
    [-1, 1].forEach(function (s) { b.box(W / 2 - 0.02, 0.2, s * (D / 2 - 0.05), 0.03, H - 0.2, 0.03, 'acier'); });
    b.cyl(W / 2 - 0.02, H - 0.02, 0, 0.016, D - 0.07, 'acier', 'z');
  }, { col: '#2563EB' });
  def('pontroulant', 'Pont roulant', 'man', 1200, 1000, 700, function (b, W, D, H) {
    const yr = H - 0.6, nz = Math.max(1, Math.round(D / 6));
    [-1, 1].forEach(function (s) {
      const x = s * (W / 2 - 0.2);
      for (let j = 0; j <= nz; j++) b.box(x, 0, -D / 2 + 0.2 + j * (D - 0.4) / nz, 0.3, yr, 0.3, 'anthra');
      b.box(x, yr, 0, 0.3, 0.45, D, 'anthra').box(x, yr + 0.45, 0, 0.08, 0.06, D, 'acier');
      b.box(x, yr + 0.5, 0, 0.5, 0.35, 0.9, 'main');
    });
    b.box(0, yr + 0.55, -0.25, W - 0.3, 0.55, 0.28, 'main').box(0, yr + 0.55, 0.25, W - 0.3, 0.55, 0.28, 'main');
    b.box(-W * 0.12, yr + 1.1, 0, 1.1, 0.4, 1.0, 'mainD');
    b.cyl(-W * 0.12 - 0.1, H * 0.42, 0, 0.012, yr + 1.1 - H * 0.42, 'acier').cyl(-W * 0.12 + 0.1, H * 0.42, 0, 0.012, yr + 1.1 - H * 0.42, 'acier');
    b.box(-W * 0.12, H * 0.42 - 0.3, 0, 0.32, 0.3, 0.2, 'jaune').cyl(-W * 0.12, H * 0.42 - 0.45, 0, 0.06, 0.15, 'anthra');
    b.box(W / 2 - 0.55, 1.1, -0.3, 0.12, 0.2, 0.08, 'jaune'); b.cyl(W / 2 - 0.55, 1.3, -0.3, 0.006, yr - 1.3 + 0.55, 'noir');
  }, { col: '#F5B30F', n: 'Pont roulant' });
  def('potence', 'Potence pivotante', 'man', 450, 60, 400, function (b, W, D, H) {
    const cx = -W / 2 + 0.2;
    b.box(cx, 0, 0, 0.6, 0.04, 0.6, 'anthra').cyl(cx, 0.04, 0, 0.13, H - 0.04, 'main');
    b.box(cx + (W - 0.25) / 2, H - 0.45, 0, W - 0.25, 0.3, 0.16, 'main').seg(cx + 0.1, H - 1.4, 0, cx + 1.4, H - 0.45, 0, 0.06, 'main');
    b.box(cx + W * 0.55, H - 0.75, 0, 0.3, 0.3, 0.22, 'mainD').cyl(cx + W * 0.55, H * 0.4, 0, 0.008, H - 0.75 - H * 0.4, 'acier');
    b.box(cx + W * 0.55, H * 0.4 - 0.2, 0, 0.18, 0.2, 0.12, 'jaune');
  }, { col: '#F5B30F' });
  def('portique', 'Portique de levage mobile', 'man', 500, 200, 450, function (b, W, D, H) {
    [-1, 1].forEach(function (s) {
      const x = s * (W / 2 - 0.15);
      b.box(x, 0.15, 0, 0.2, 0.15, D, 'main'); castor(b, x, D / 2 - 0.12, 0.15); castor(b, x, -D / 2 + 0.12, 0.15);
      b.seg(x, 0.3, -D / 2 + 0.1, x, H - 0.35, 0, 0.14, 'main').seg(x, 0.3, D / 2 - 0.1, x, H - 0.35, 0, 0.14, 'main');
    });
    b.box(0, H - 0.35, 0, W, 0.35, 0.2, 'main');
    b.box(W * 0.1, H - 0.7, 0, 0.35, 0.3, 0.3, 'mainD').cyl(W * 0.1, H * 0.35, 0, 0.008, H - 0.7 - H * 0.35, 'acier').box(W * 0.1, H * 0.35 - 0.18, 0, 0.16, 0.18, 0.1, 'jaune');
  }, { col: '#2563EB' });
  def('tableelev', 'Table élévatrice', 'man', 130, 80, 90, function (b, W, D, H) {
    b.box(0, 0, 0, W - 0.1, 0.08, D - 0.1, 'anthra');
    [-1, 1].forEach(function (s) { const z = s * (D / 2 - 0.12); b.seg(-W / 2 + 0.1, 0.08, z, W / 2 - 0.1, H - 0.08, z, 0.05, 'main', 0.07).seg(-W / 2 + 0.1, H - 0.08, z, W / 2 - 0.1, 0.08, z, 0.05, 'main', 0.07); });
    b.cyl(0, (H) / 2, 0, 0.025, D - 0.2, 'acier', 'z').seg(-W * 0.15, 0.12, 0, W * 0.15, H * 0.55, 0, 0.06, 'chrome');
    b.box(0, H - 0.08, 0, W, 0.08, D, 'main');
  }, { col: '#2563EB' });
  def('nacelle', 'Nacelle élévatrice', 'man', 250, 120, 330, function (b, W, D, H) {
    b.box(0, 0.12, 0, W, 0.3, D, 'mainD'); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { wheel(b, s[0] * (W / 2 - 0.25), s[1] * (D / 2 - 0.06), 0.16, 0.12); });
    const py = H - 1.15, n = Math.max(1, Math.round((py - 0.45) / 0.7)), st = (py - 0.45) / n;
    for (let i = 0; i < n; i++) [-1, 1].forEach(function (s) { const y = 0.42 + i * st, z = s * (D / 2 - 0.15); b.seg(-W * 0.4, y, z, W * 0.4, y + st, z, 0.05, 'acier', 0.1).seg(-W * 0.4, y + st, z, W * 0.4, y, z, 0.05, 'acier', 0.1); });
    b.box(0, py - 0.05, 0, W, 0.1, D, 'main'); rail(b, -W / 2, -D / 2, W / 2, -D / 2, py + 0.05, 'main'); rail(b, -W / 2, D / 2, W / 2, D / 2, py + 0.05, 'main'); rail(b, -W / 2, -D / 2, -W / 2, D / 2, py + 0.05, 'main'); rail(b, W / 2, -D / 2, W / 2, D / 2, py + 0.05, 'main');
  }, { col: '#F28C1A' });
  def('filmeuse', 'Banderoleuse (filmeuse)', 'man', 250, 170, 240, function (b, W, D, H, o) {
    const r = Math.min(W - 0.6, D) / 2, cx = -0.3;
    b.cyl(cx, 0, 0, r, 0.08, 'main').cyl(cx, 0.08, 0, r - 0.04, 0.01, 'anthra');
    b.box(W / 2 - 0.2, 0, 0, 0.3, H, 0.3, 'main').box(W / 2 - 0.42, H * 0.45, 0, 0.3, 0.4, 0.42, 'mainD').cyl(W / 2 - 0.6, H * 0.45 + 0.05, 0, 0.05, 0.3, 'film');
    b.box(W / 2 - 0.2, 0.9, D / 2 - 0.1, 0.32, 0.4, 0.15, 'anthra');
    if (o.load) { pallet(b, cx, 0.09, 0, 1.2, 0.8); goods(b, cx, 0.234, 0, 1.15, 0.78, 1.1); b.box(cx, 0.24, 0, 1.18, 1.12, 0.8, 'film'); }
  }, { col: '#E5E7EB', load: true });
  def('convbande', 'Convoyeur à bande', 'man', 600, 80, 90, function (b, W, D, H) {
    const n = Math.max(2, Math.round(W / 1.5) + 1);
    for (let i = 0; i < n; i++) { const x = -W / 2 + 0.1 + i * (W - 0.2) / (n - 1); [-1, 1].forEach(function (s) { b.box(x, 0, s * (D / 2 - 0.05), 0.05, H - 0.12, 0.05, 'alu'); }); b.box(x, 0.15, 0, 0.04, 0.04, D - 0.1, 'alu'); }
    [-1, 1].forEach(function (s) { b.box(0, H - 0.14, s * (D / 2 - 0.02), W, 0.16, 0.04, 'alu'); });
    b.box(0, H - 0.06, 0, W - 0.14, 0.02, D - 0.1, 'noir');
    [-1, 1].forEach(function (s) { b.cyl(s * (W / 2 - 0.07), H - 0.1, 0, 0.06, D - 0.08, 'acier', 'z'); });
    b.box(W / 2 - 0.25, H - 0.45, D / 2 + 0.12, 0.3, 0.22, 0.22, 'bleu').cyl(W / 2 - 0.25, H - 0.34, D / 2 + 0.28, 0.08, 0.12, 'bleu', 'z');
  });
  def('bascule', 'Bascule au sol', 'man', 150, 150, 8, function (b, W, D, H) {
    b.box(0, 0, 0, W, H, D, 'acier'); for (let i = 1; i < 6; i++) b.box(0, H, -D / 2 + i * D / 6, W - 0.04, 0.004, 0.01, 'anthra');
    b.box(W / 2 + 0.25, 0, -D / 2 + 0.1, 0.05, 1.1, 0.05, 'acier').box(W / 2 + 0.25, 1.1, -D / 2 + 0.1, 0.3, 0.2, 0.08, 'blanc').box(W / 2 + 0.25, 1.15, -D / 2 + 0.145, 0.22, 0.1, 0.005, 'ecran');
  }, { flat: 1 });
  def('niveleur', 'Niveleur de quai', 'man', 200, 300, 6, function (b, W, D, H) {
    b.box(0, 0, 0, W, H, D, 'acier'); for (let i = 1; i < 10; i++) b.box(0, H, -D / 2 + i * D / 10, W - 0.06, 0.004, 0.02, 'anthra');
    b.seg(0, H, D / 2, 0, 0, D / 2 + 0.4, W, 'acier', 0.02);
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 + 0.06), 0, 0, 0.1, 0.06, D, 'jaune'); });
  }, { flat: 1 });

  /* Transport et quais */
  def('semi', 'Semi-remorque', 'tra', 1650, 255, 400, function (b, W, D, H) {
    const cl = 2.3, x1 = W / 2;
    b.box(x1 - cl / 2, 0.55, 0, cl, 2.35, D - 0.05, 'main').box(x1 - 0.03, 1.55, 0, 0.06, 0.95, D - 0.25, 'vitreF').box(x1 - cl / 2 + 0.2, 2.9, 0, cl - 0.5, 0.45, D - 0.3, 'mainD');
    b.box(x1 - 0.04, 0.6, 0, 0.1, 0.5, D - 0.2, 'anthra').box(x1 + 0.02, 0.85, D / 2 - 0.25, 0.02, 0.12, 0.25, 'led').box(x1 + 0.02, 0.85, -D / 2 + 0.25, 0.02, 0.12, 0.25, 'led');
    [-1, 1].forEach(function (s) { b.box(x1 - 0.6, 1.6, s * (D / 2 + 0.1), 0.04, 0.35, 0.08, 'noir'); });
    b.box(-cl / 2, 1.15, 0, W - cl - 0.1, 0.12, D * 0.5, 'anthra');
    b.box(-cl / 2 + 0.05, 1.27, 0, W - cl, H - 1.27, D, 'blanc');
    for (let i = 1; i < 14; i++) b.box(-W / 2 + i * (W - cl) / 14, 1.27, D / 2 + 0.005, 0.04, H - 1.27, 0.01, 'grisC');
    [x1 - 0.75, x1 - 1.85, x1 - 2.9].forEach(function (x, i) { [-1, 1].forEach(function (s) { wheel(b, x, s * (D / 2 - 0.25), 0.52, i ? 0.45 : 0.32); }); });
    [-W / 2 + 1.2, -W / 2 + 2.5, -W / 2 + 3.8].forEach(function (x) { [-1, 1].forEach(function (s) { wheel(b, x, s * (D / 2 - 0.3), 0.5, 0.5); }); });
  }, { col: '#1F4E79', n: 'Semi-remorque' });
  def('fourgon', 'Fourgon utilitaire', 'tra', 600, 210, 260, function (b, W, D, H) {
    const x1 = W / 2;
    b.box(-0.35, 0.35, 0, W - 0.7, H - 0.35, D, 'main');
    b.box(x1 - 0.55, 0.35, 0, 1.1, 0.75, D - 0.04, 'main');
    b.seg(x1 - 1.1, H - 0.1, 0, x1 - 0.35, 1.15, 0, D - 0.06, 'vitreF', 0.06);
    b.wedge(x1 - 0.72, 1.1, 0, D - 0.04, H - 1.25, 0.75, 'main', PI / 2);
    [-1, 1].forEach(function (s) { b.box(x1 - 1.0, 1.3, s * (D / 2 + 0.002), 0.6, 0.55, 0.01, 'vitreF'); wheel(b, x1 - 0.9, s * (D / 2 - 0.15), 0.36, 0.25); wheel(b, -W / 2 + 0.9, s * (D / 2 - 0.15), 0.36, 0.25); });
    b.box(x1 + 0.01, 0.4, 0, 0.06, 0.25, D - 0.1, 'anthra').box(-W / 2 - 0.01, 0.4, 0, 0.06, 0.2, D - 0.1, 'anthra');
  }, { col: '#F8FAFC' });
  def('voiture', 'Voiture', 'tra', 450, 180, 150, function (b, W, D, H) {
    const x1 = W / 2;
    b.box(0, 0.25, 0, W, 0.55, D, 'main');
    b.box(-0.25, 0.8, 0, W * 0.48, H - 0.85, D - 0.16, 'main');
    b.seg(W * 0.24 - 0.25, H - 0.05, 0, W * 0.24 + 0.4, 0.82, 0, D - 0.2, 'vitreF', 0.04);
    b.seg(-W * 0.24 - 0.25, H - 0.05, 0, -W * 0.24 - 0.65, 0.84, 0, D - 0.2, 'vitreF', 0.04);
    [-1, 1].forEach(function (s) { b.box(-0.25, 0.86, s * (D / 2 - 0.075), W * 0.44, H - 0.96, 0.02, 'vitreF'); wheel(b, x1 - 0.8, s * (D / 2 - 0.1), 0.32, 0.22); wheel(b, -x1 + 0.75, s * (D / 2 - 0.1), 0.32, 0.22); b.box(x1 - 0.01, 0.55, s * (D / 2 - 0.22), 0.03, 0.1, 0.28, 'led'); b.box(-x1 + 0.01, 0.55, s * (D / 2 - 0.2), 0.03, 0.1, 0.25, 'feuR'); });
    b.box(x1 + 0.005, 0.3, 0, 0.04, 0.12, D - 0.2, 'anthra').box(-x1 - 0.005, 0.3, 0, 0.04, 0.12, D - 0.2, 'anthra');
  }, { col: '#475569' });
  def('wagon', 'Wagon plat', 'tra', 1950, 290, 140, function (b, W, D, H, o) {
    b.box(0, 0.95, 0, W - 0.4, 0.25, D, 'main').box(0, 0.75, 0, W - 1.2, 0.2, 0.5, 'mainD');
    [-1, 1].forEach(function (s) {
      const bx = s * (W / 2 - 2.6);
      b.box(bx, 0.5, 0, 2.6, 0.3, 2.0, 'anthra');
      [-0.9, 0.9].forEach(function (dx) { [-1, 1].forEach(function (t) { b.cyl(bx + dx, 0.46, t * 0.72, 0.46, 0.14, 'fonte', 'z'); }); b.cyl(bx + dx, 0.46, 0, 0.07, 1.6, 'acier', 'z'); });
      [-1, 1].forEach(function (t) { b.cyl(s * (W / 2 - 0.05), 1.05, t * 0.88, 0.18, 0.4, 'anthra', 'x'); });
      for (let i = 0; i < 8; i++) b.box(s * (W / 2 - 0.4 - i * 1.2), 1.2, D / 2 - 0.05, 0.06, 0.25, 0.06, 'mainD').box(s * (W / 2 - 0.4 - i * 1.2), 1.2, -D / 2 + 0.05, 0.06, 0.25, 0.06, 'mainD');
    });
    if (o.load) for (let i = 0; i < 6; i++) b.box(0, 1.2 + Math.floor(i / 3) * 0.17, -0.6 + (i % 3) * 0.6, W - 1.6, 0.17, 0.08, 'acier');
  }, { col: '#7C2D12', load: true, n: 'Wagon' });
  /* voie ferrée : traverses tous les 60 cm sur toute la longueur, une voie de plus tous les 4,50 m de largeur (entraxe) */
  def('voie', 'Voie ferrée', 'sec', 1000, 260, 20, function (b, W0, D0) {
    long(b, W0, D0, function (W, D) {
      const nv = Math.max(1, 1 + Math.floor((D - 2.6) / 4.5 + 1e-6)), ns = Math.max(1, Math.round(W / 0.6)), lt = Math.min(2.6, D - 0.1);
      b.box(0, 0, 0, W, 0.04, D, 'ballast');
      for (let v = 0; v < nv; v++) {
        const zc = (v - (nv - 1) / 2) * 4.5;
        b.box(0, 0.04, zc, W, 0.06, Math.min(D, 3.1), 'ballast');
        for (let i = 0; i < ns; i++) b.box(-W / 2 + (i + 0.5) * W / ns, 0.1, zc, 0.26, 0.06, lt, 'beton');
        [-0.7175, 0.7175].forEach(function (z) { b.box(0, 0.16, zc + z, W, 0.02, 0.15, 'acier').box(0, 0.18, zc + z, W, 0.12, 0.04, 'acier').box(0, 0.3, zc + z, W, 0.03, 0.07, 'chrome'); });
      }
    });
  }, { flat: 1, nd: 1 });

  /* Machines de production */
  def('cnc', 'Centre d’usinage CNC', 'pro', 300, 220, 260, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.15, D - 0.1, 'anthra').box(-0.2, 0.15, 0, W - 0.4, H - 0.15, D, 'main');
    b.box(-0.2, 0.5, D / 2 + 0.005, (W - 0.4) * 0.7, H - 0.95, 0.03, 'mainD').box(-0.2, 0.9, D / 2 + 0.025, (W - 0.4) * 0.5, H - 1.6, 0.01, 'vitreF');
    b.box(-0.2, H - 0.35, D / 2 + 0.01, W - 0.4, 0.12, 0.02, 'bleu');
    b.box(W / 2 - 0.2, 0.15, 0, 0.4, H * 0.7, D * 0.6, 'mainD');
    b.box(W / 2 - 0.05, 1.2, D / 2 - 0.05, 0.12, 0.55, 0.45, 'noir', -0.4).box(W / 2 + 0.01, 1.3, D / 2 + 0.06, 0.005, 0.32, 0.3, 'ecran', -0.4);
    b.box(-0.2, 0.1, -D / 2 - 0.35, W - 0.6, 0.6, 0.4, 'gris').seg(-W / 2 + 0.35, 0.7, -D / 2 - 0.35, -W / 2 - 0.15, 1.3, -D / 2 - 0.35, 0.4, 'gris', 0.1);
    stack(b, W / 2 - 0.55, H, D / 2 - 0.2);
  }, { col: '#E5E7EB', n: 'CNC' });
  def('fraiseuse', 'Fraiseuse', 'pro', 200, 180, 220, function (b, W, D, H) {
    b.box(0, 0, -D / 4, W * 0.5, 0.15, D / 2 + 0.2, 'mainD').box(0, 0.15, -D / 2 + 0.3, 0.6, H - 0.55, 0.55, 'main');
    b.box(0, H - 0.6, -D / 2 + 0.55, 0.45, 0.45, 0.9, 'main').cyl(0, H - 0.95, 0.1, 0.07, 0.35, 'acier').cyl(0, H - 1.1, 0.1, 0.025, 0.15, 'chrome');
    b.box(0, 0.15, 0.1, 0.55, 0.65, 0.5, 'main').box(0, 0.8, 0.1, 0.5, 0.2, 0.55, 'mainD').box(0, 1.0, 0.1, W, 0.1, 0.45, 'acier');
    [-1, 1].forEach(function (s) { b.cyl(s * (W / 2 + 0.03), 1.05, 0.1, 0.1, 0.04, 'chrome', 'x'); });
    b.box(W / 2 - 0.25, 1.1, -D / 2 + 0.55, 0.3, 0.4, 0.08, 'noir').box(W / 2 - 0.25, 1.15, -D / 2 + 0.6, 0.24, 0.3, 0.005, 'ecran');
  }, { col: '#3F7D5C' });
  def('perceuse', 'Perceuse à colonne', 'pro', 60, 80, 180, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.06, D, 'main').cyl(0, 0.06, -D / 2 + 0.15, 0.05, H - 0.06, 'acier');
    b.box(0, H - 0.45, -D / 2 + 0.25, 0.3, 0.32, 0.5, 'main').cyl(0, H - 0.35, -D / 2 + 0.05, 0.11, 0.25, 'mainD', 'z');
    b.cyl(0, H - 0.6, 0.0, 0.04, 0.16, 'chrome').cyl(0, 0.75, -0.02, 0.2, 0.04, 'acier').box(0, 0.7, -D / 2 + 0.17, 0.1, 0.06, 0.2, 'acier');
    b.seg(0.15, H - 0.3, 0, 0.32, H - 0.35, 0.1, 0.02, 'noir');
  }, { col: '#3F7D5C' });
  def('scie', 'Scie à ruban', 'pro', 260, 120, 170, function (b, W, D, H) {
    b.box(0, 0, 0, 1.2, 0.85, D * 0.7, 'main').box(0, 0.85, 0, 1.3, 0.06, D * 0.75, 'acier');
    b.seg(-0.6, 1.0, -0.15, 0.6, 1.35, -0.15, 0.3, 'main', 0.35).box(0, 0.91, -0.15, 1.1, 0.25, 0.02, 'acier');
    b.box(0.15, 0.91, 0.15, 0.4, 0.18, 0.2, 'anthra');
    [-1, 1].forEach(function (s) { const x = s * (W / 2 - (W - 1.3) / 4); b.box(x, 0, 0, (W - 1.3) / 2, 0.08, 0.5, 'acier'); for (let i = 0; i < 4; i++) b.cyl(x - (W - 1.3) / 4 + 0.1 + i * ((W - 1.3) / 2 - 0.2) / 3, 0.86, 0, 0.04, 0.42, 'chrome', 'z'); [-1, 1].forEach(function (t) { b.box(x, 0.08, t * 0.2, 0.05, 0.74, 0.05, 'acier'); }); });
  }, { col: '#F28C1A' });
  def('plieuse', 'Presse plieuse', 'pro', 350, 160, 270, function (b, W, D, H) {
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.12), 0, -0.1, 0.24, H, D - 0.3, 'main'); });
    b.box(0, H - 0.75, -0.05, W - 0.4, 0.6, 0.4, 'main').box(0, H - 1.05, 0.0, W - 0.5, 0.3, 0.06, 'acier');
    b.box(0, 0, -0.05, W - 0.4, 0.85, 0.45, 'mainD').box(0, 0.85, 0, W - 0.5, 0.08, 0.06, 'acier');
    [-1, 1].forEach(function (s) { b.box(s * W * 0.25, 0.75, 0.4, 0.06, 0.06, 0.55, 'acier'); });
    b.box(W / 2 + 0.25, 1.1, 0.2, 0.12, 0.55, 0.45, 'noir').box(W / 2 + 0.32, 1.2, 0.2, 0.005, 0.35, 0.35, 'ecran');
    b.box(0, 0, D / 2 - 0.2, 0.3, 0.1, 0.25, 'jaune');
  }, { col: '#2563EB' });
  def('cisaille', 'Cisaille guillotine', 'pro', 350, 200, 170, function (b, W, D, H) {
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.15), 0, -0.3, 0.3, H, 0.9, 'main'); });
    b.box(0, 0, -0.3, W - 0.6, 0.9, 0.7, 'mainD').box(0, 0.9, -0.15, W - 0.4, 0.05, 1.0, 'acier');
    b.box(0, 1.1, -0.45, W - 0.6, 0.45, 0.3, 'main');
    [-1, 0, 1].forEach(function (s) { b.box(s * W * 0.3, 0.88, D / 2 - 0.3, 0.06, 0.04, 0.6, 'acier'); });
  }, { col: '#3F7D5C' });
  def('tabsoud', 'Table de soudage', 'pro', 200, 100, 90, function (b, W, D, H) {
    b.box(0, H - 0.15, 0, W, 0.15, D, 'anthra');
    for (let i = 1; i < 10; i++) for (let j = 1; j < 5; j++) b.cyl(-W / 2 + i * W / 10, H, -D / 2 + j * D / 5, 0.014, 0.003, 'noir');
    legs(b, W, D, 0, H - 0.15, 0.1, 'anthra', 0.05);
    b.seg(W / 2 - 0.1, H, -D / 2, W / 2 - 0.1, 2.2, -D / 2, 0.08, 'jaune').seg(W / 2 - 0.1, 2.2, -D / 2, 0, 1.6, 0, 0.12, 'jaune').cone(0, 1.35, 0, 0.18, 0.1, 0.25, 'jaune');
  });
  def('postesoud', 'Poste à souder', 'pro', 60, 100, 100, function (b, W, D, H) {
    b.box(0, 0.12, 0, W, 0.08, D, 'acier'); castor(b, -W / 2 + 0.08, D / 2 - 0.1, 0.12); castor(b, W / 2 - 0.08, D / 2 - 0.1, 0.12); wheel(b, 0, -D / 2 + 0.1, 0.12, 0.05, 'x');
    b.box(0, 0.2, 0.15, W - 0.06, 0.55, 0.6, 'main').box(0, 0.35, 0.455, W * 0.6, 0.3, 0.01, 'anthra');
    b.cyl(0, 0.2, -0.3, 0.11, H + 0.35, 'vert').cyl(0, H + 0.55, -0.3, 0.03, 0.08, 'chrome');
  }, { col: '#2563EB' });
  def('peinture', 'Cabine de peinture', 'pro', 700, 450, 350, function (b, W, D, H) {
    const t = 0.08;
    b.box(0, 0, -D / 2 + t / 2, W, H, t, 'main').box(-W / 2 + t / 2, 0, 0, t, H, D, 'main').box(W / 2 - t / 2, 0, 0, t, H, D, 'main').box(0, H - 0.35, 0, W, 0.35, D, 'main');
    for (let i = 0; i < 4; i++) b.box(-W / 2 + (i + 0.5) * W / 4, 0.3, -D / 2 + t + 0.01, W / 4 - 0.15, H - 1.0, 0.03, 'grisC');
    for (let i = 0; i < 3; i++) b.box(-W / 2 + (i + 0.5) * W / 3, H - 0.38, 0, 0.3, 0.03, D - 0.6, 'led');
    b.box(0, 0, 0, W - 0.2, 0.03, D - 0.2, 'acier');
    b.box(W / 2 + 0.3, 0, -D / 2 + 0.6, 0.5, 1.8, 0.5, 'mainD');
  }, { col: '#E5E7EB', n: 'Cabine de peinture' });
  def('four', 'Four industriel', 'pro', 250, 200, 250, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.2, D - 0.1, 'anthra').box(0, 0.2, 0, W, H - 0.45, D, 'main');
    b.box(-0.2, 0.4, D / 2 + 0.01, W - 0.8, H - 0.9, 0.08, 'mainD').box(-0.2, 1.2, D / 2 + 0.06, 0.35, 0.06, 0.06, 'acier');
    b.box(W / 2 - 0.25, 0.9, D / 2 + 0.02, 0.35, 0.6, 0.06, 'noir').box(W / 2 - 0.25, 1.2, D / 2 + 0.055, 0.25, 0.2, 0.005, 'ecran');
    b.cyl(-W / 4, H - 0.25, -D / 4, 0.18, 0.6, 'acier');
  }, { col: '#475569' });
  def('compresseur', 'Compresseur d’air', 'pro', 160, 70, 140, function (b, W, D, H) {
    const r = Math.min(D / 2 - 0.02, 0.32);
    [-1, 1].forEach(function (s) { b.box(s * W * 0.35, 0, 0, 0.1, 0.12, D - 0.05, 'anthra'); });
    b.cyl(0, 0.12 + r, 0, r, W - 0.05, 'main', 'x');
    b.box(-W * 0.2, 0.12 + r * 2, 0, 0.5, 0.06, D * 0.8, 'anthra').cyl(-W * 0.25, 0.2 + r * 2, 0, 0.14, 0.4, 'bleu', 'x').box(W * 0.15, 0.18 + r * 2, 0, 0.35, H - 0.3 - r * 2, 0.3, 'anthra').box(W * 0.02, 0.18 + r * 2, D * 0.35, 0.5, 0.3, 0.04, 'main');
  }, { col: '#DC2626' });
  def('injection', 'Presse à injecter', 'pro', 650, 180, 220, function (b, W, D, H) {
    b.box(0, 0, 0, W, 1.0, D, 'main').box(0, 1.0, 0, W, 0.06, D - 0.1, 'anthra');
    const cx = -W * 0.18;
    b.box(cx - 1.1, 1.06, 0, 0.35, 1.05, D - 0.25, 'mainD').box(cx + 0.9, 1.06, 0, 0.35, 1.05, D - 0.25, 'mainD');
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.cyl(cx - 0.1, 1.3 + (s[0] + 1) * 0.3, s[1] * (D / 2 - 0.3), 0.05, 2.3, 'chrome', 'x'); });
    b.box(cx, 1.06, 0, 1.6, 1.05, D - 0.04, 'verre');
    b.cyl(W * 0.25, 1.55, 0, 0.12, W * 0.32, 'acier', 'x').box(W * 0.38, 1.2, 0, 0.8, 0.6, 0.6, 'mainD').cone(W * 0.22, 1.7, 0, 0.08, 0.28, 0.5, 'grisC');
    b.box(-W / 2 + 0.3, 1.1, D / 2 + 0.05, 0.4, 0.5, 0.1, 'noir').box(-W / 2 + 0.3, 1.2, D / 2 + 0.105, 0.32, 0.32, 0.005, 'ecran');
    stack(b, -W / 2 + 0.2, 2.15, -D / 2 + 0.2);
  }, { col: '#1F4E79', n: 'Presse à injecter' });
  def('laser', 'Machine de découpe laser', 'pro', 900, 320, 200, function (b, W, D, H) {
    const bl = W - 2.2;
    b.box(-1.1, 0, 0, bl, 0.9, D - 0.4, 'main').box(-1.1, 0.9, 0, bl - 0.2, 0.04, D - 0.6, 'anthra');
    for (let i = 0; i < 20; i++) b.box(-1.1 - bl / 2 + 0.2 + i * (bl - 0.4) / 19, 0.94, 0, 0.01, 0.06, D - 0.7, 'acier');
    b.box(-1.1, 0.94, 0, 0.3, H - 0.94, D - 0.1, 'main').box(-1.1, H - 0.35, 0, 0.36, 0.35, D, 'mainD').box(-1.0, 1.1, 0.4, 0.15, 0.45, 0.15, 'anthra');
    b.box(W / 2 - 1.0, 0, 0, 1.4, 0.9, D - 0.4, 'mainD').box(W / 2 - 1.0, 0.9, 0, 1.3, 0.04, D - 0.6, 'anthra');
    b.box(W / 2 - 0.05, 0.9, D / 2 - 0.3, 0.1, 0.9, 0.5, 'noir').box(W / 2 - 0.15, 1.0, D / 2 - 0.3, 0.005, 0.35, 0.4, 'ecran');
    [-1, 1].forEach(function (s) { b.box(-1.1, 0.9, s * (D / 2 - 0.05), bl, 0.9, 0.04, 'verre'); });
    stack(b, -W / 2 + 0.2, 0.9, -D / 2 + 0.3);
  }, { col: '#E5E7EB' });
  def('cuve', 'Cuve de stockage', 'pro', 200, 200, 350, function (b, W, D, H) {
    const r = Math.min(W, D) / 2 - 0.05, h = H - 0.6 - r * 0.4;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * r * 0.65, 0, s[1] * r * 0.65, 0.08, 0.7, 0.08, 'acier'); });
    b.cyl(0, 0.6, 0, r, h, 'main').sph(0, 0.6 + h, 0, r, 'main', 0.4).sph(0, 0.6, 0, r, 'main', 0.25);
    [-0.2, 0.2].forEach(function (dx) { b.box(r + 0.1, 0.4, dx, 0.03, H - 0.4, 0.03, 'acier'); });
    for (let y = 0.6; y < H - 0.2; y += 0.3) b.box(r + 0.1, y, 0, 0.025, 0.025, 0.4, 'acier');
    b.cyl(0, 0.3, r - 0.05, 0.06, 0.3, 'acier', 'z');
  }, { col: '#D1D5DB' });
  def('silo', 'Silo', 'pro', 300, 300, 800, function (b, W, D, H) {
    const r = Math.min(W, D) / 2 - 0.05, hc = r * 1.2, h = H - 1.5 - hc - r * 0.3;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * r * 0.7, 0, s[1] * r * 0.7, 0.15, 1.5 + hc, 0.15, 'acier'); });
    b.cone(0, 1.5, 0, 0.2, r, hc, 'main').cyl(0, 1.5 + hc, 0, r, h, 'main').cone(0, 1.5 + hc + h, 0, r, 0.3, r * 0.3, 'main');
    for (let i = 1; i < 5; i++) b.cyl(0, 1.5 + hc + i * h / 5, 0, r + 0.02, 0.04, 'mainD');
    b.cyl(0, 1.1, 0, 0.15, 0.4, 'anthra');
    [-0.2, 0.2].forEach(function (dz) { b.box(r + 0.15, 0.3, dz, 0.04, H - 0.3, 0.04, 'acier'); });
    rail(b, -r, -r, r, -r, H - 0.05, 'jaune');
  }, { col: '#D1D5DB', n: 'Silo' });
  def('armelec', 'Armoire électrique', 'pro', 120, 50, 200, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.1, D - 0.04, 'anthra').box(0, 0.1, 0, W, H - 0.1, D, 'main');
    fronts(b, 0, 0.12, D / 2, W - 0.02, H - 0.16, 2, 1, 'main', 'noir');
    b.wedge(-W / 4, H * 0.75, D / 2 + 0.025, 0.004, 0.14, 0.16, 'jaune', PI / 2);
  }, { col: '#D1D5DB' });

  /* Robots et automatisation */
  def('robot', 'Robot industriel 6 axes', 'rob', 120, 120, 250, function (b, W, D, H) { arm(b, -0.2, 0, 0, H / 2.15, 0, 'main', 'mainD'); }, { col: '#F28C1A', n: 'Robot' });
  def('cobot', 'Cobot sur table', 'rob', 120, 80, 170, function (b, W, D, H) {
    b.box(0, 0.86, 0, W, 0.04, D, 'alu'); legs(b, W, D, 0, 0.86, 0.045, 'alu', 0.02); b.box(0, 0.2, 0, W - 0.1, 0.03, D - 0.1, 'alu');
    arm(b, -W / 2 + 0.25, 0.9, 0, (H - 0.9) / 2.0, 0, 'main', 'bleuC');
    b.box(W / 2 - 0.25, 0.9, 0, 0.36, 0.08, 0.28, 'bleuC');
    for (let i = 0; i < 6; i++) b.cyl(W / 2 - 0.37 + (i % 3) * 0.12, 0.98, -0.06 + Math.floor(i / 3) * 0.12, 0.035, 0.04, 'acier');
  }, { col: '#F1F5F9' });
  def('cellule', 'Cellule robotisée', 'rob', 450, 400, 250, function (b, W, D, H) {
    const fh = Math.min(2.2, H);
    mesh(b, -W / 2, -D / 2, W / 2, -D / 2, 0.1, fh - 0.1, 0.06, 'anthra', 'jaune'); mesh(b, -W / 2, -D / 2, -W / 2, D / 2, 0.1, fh - 0.1, 0.06, 'anthra', 'jaune'); mesh(b, W / 2, -D / 2, W / 2, D / 2, 0.1, fh - 0.1, 0.06, 'anthra', 'jaune');
    mesh(b, -W / 2, D / 2, W * 0.1, D / 2, 0.1, fh - 0.1, 0.06, 'anthra', 'jaune'); mesh(b, W * 0.32, D / 2, W / 2, D / 2, 0.1, fh - 0.1, 0.06, 'anthra', 'jaune');
    b.seg(W * 0.1, 0.1, D / 2 + 0.5, W * 0.32, 0.1, D / 2 + 0.5, 0.01, 'anthra');
    b.box(0, 0, -0.3, 0.8, 0.5, 0.8, 'anthra'); arm(b, 0, 0.5, -0.3, 1.0, 0.5, 'main', 'mainD');
    b.box(-W / 2 + 0.6, 0, D * 0.1, 1.2, 0.9, 0.7, 'alu').box(-W / 2 + 0.6, 0.9, D * 0.1, 1.0, 0.25, 0.5, 'bleuC');
    b.box(W / 2 - 0.9, 0, -D / 4, 1.2, 0.8, 0.8, 'alu'); goods(b, W / 2 - 0.9, 0.8, -D / 4, 0.8, 0.6, 0.3);
    b.box(W / 2 - 0.25, 0, D / 2 - 0.3, 0.45, 1.8, 0.4, 'grisC'); stack(b, W / 2 - 0.05, fh, D / 2 - 0.05);
  }, { col: '#F28C1A', n: 'Cellule robot' });
  def('agv', 'AGV / robot mobile', 'rob', 120, 80, 40, function (b, W, D, H, o) {
    b.box(0, 0.06, 0, W, H - 0.1, D, 'main').box(0, 0.02, 0, W - 0.1, 0.06, D - 0.1, 'anthra');
    b.box(0, 0.12, D / 2 + 0.005, W - 0.1, 0.04, 0.01, 'bleuC').box(0, 0.12, -D / 2 - 0.005, W - 0.1, 0.04, 0.01, 'bleuC');
    b.cyl(W / 2 - 0.1, H - 0.04, D / 2 - 0.1, 0.05, 0.06, 'noir').box(0, H - 0.04, 0, W * 0.6, 0.03, D * 0.6, 'anthra');
    if (o.load) { pallet(b, 0, H - 0.01, 0, 1.2, 0.8); goods(b, 0, H + 0.134, 0, 1.15, 0.78, 0.6); }
  }, { col: '#E5E7EB', load: false });
  def('palettiseur', 'Robot de palettisation', 'rob', 400, 300, 300, function (b, W, D, H) {
    b.box(0, 0, 0, 0.9, 0.4, 0.9, 'anthra'); arm(b, 0, 0.4, 0, (H - 0.4) / 2.0, PI / 2, 'main', 'mainD');
    b.box(-W / 2 + 0.6, 0, 0, 1.2, 0.75, 0.7, 'alu'); for (let i = 0; i < 6; i++) b.cyl(-W / 2 + 0.1 + i * 0.2, 0.75, 0, 0.035, 0.66, 'chrome', 'z'); b.box(-W / 2 + 0.4, 0.78, 0, 0.4, 0.3, 0.4, 'carton');
    pallet(b, W / 2 - 0.7, 0, 0, 1.2, 0.8); goods(b, W / 2 - 0.7, 0.144, 0, 1.15, 0.78, 0.8);
    [-1, 1].forEach(function (s) { b.box(W / 2 - 0.05, 0, s * (D / 2 - 0.1), 0.06, 1.8, 0.06, 'jaune'); });
  }, { col: '#F28C1A' });
  def('portiquerob', 'Robot portique (cartésien)', 'rob', 400, 300, 300, function (b, W, D, H) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * (W / 2 - 0.08), 0, s[1] * (D / 2 - 0.08), 0.14, H - 0.2, 0.14, 'alu'); });
    [-1, 1].forEach(function (s) { b.box(0, H - 0.2, s * (D / 2 - 0.08), W, 0.2, 0.16, 'alu'); });
    b.box(W * 0.1, H - 0.1, 0, 0.3, 0.16, D - 0.1, 'main').box(W * 0.1, H * 0.35, 0, 0.12, H * 0.65 - 0.1, 0.12, 'main').box(W * 0.1, H * 0.35 - 0.12, 0, 0.3, 0.12, 0.3, 'anthra');
    b.box(-W * 0.15, 0, 0, 1.5, 0.85, 1.0, 'alu'); goods(b, -W * 0.15, 0.85, 0, 1.2, 0.8, 0.3);
  }, { col: '#2563EB' });

  /* Postes de travail */
  def('assemblage', 'Poste d’assemblage', 'pos', 180, 90, 200, function (b, W, D, H) {
    table(b, W, D, 0.9, '#9CA3AF', 'alu', 0.04, 0.045);
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.03), 0.9, -D / 2 + 0.03, 0.045, H - 0.9, 0.045, 'alu'); });
    b.box(0, H - 0.05, -D / 2 + 0.03, W, 0.045, 0.045, 'alu').box(0, H - 0.12, -D / 2 + 0.15, W - 0.2, 0.04, 0.2, 'led');
    b.box(0, 1.25, -D / 2 + 0.14, W - 0.1, 0.02, 0.26, 'alu');
    for (let i = 0; i < 6; i++) b.box(-W / 2 + 0.2 + i * (W - 0.4) / 5, 1.27, -D / 2 + 0.14, 0.2, 0.12, 0.24, i % 2 ? 'bleuC' : 'rouge');
    b.box(0, 0.94, -D / 2 + 0.1, W - 0.1, 0.004, 0.02, 'jaune');
  });
  def('controle', 'Poste de contrôle qualité', 'pos', 200, 100, 160, function (b, W, D, H) {
    table(b, W, D, 0.9, 'grisC', 'anthra');
    screen(b, W * 0.25, 0.9, -D / 4, 0.55, 0.34);
    b.box(-W * 0.2, 0.9, 0, 0.6, 0.1, 0.45, 'granit').box(-W * 0.2 - 0.22, 1.0, -0.18, 0.06, 0.5, 0.06, 'alu').box(-W * 0.2, 1.42, -0.18, 0.5, 0.06, 0.06, 'alu').box(-W * 0.2 + 0.1, 1.12, -0.18, 0.03, 0.3, 0.03, 'chrome');
    b.box(W * 0.25, 0.9, 0.18, 0.4, 0.02, 0.14, 'noir');
  });
  def('marbre', 'Marbre de contrôle', 'pos', 150, 100, 90, function (b, W, D, H) {
    b.box(0, H - 0.2, 0, W, 0.2, D, 'granit'); legs(b, W - 0.1, D - 0.1, 0, H - 0.2, 0.07, 'anthra', 0.02); b.box(0, 0.15, 0, W - 0.2, 0.04, D - 0.2, 'anthra');
  });
  def('emballage', 'Table d’emballage', 'pos', 200, 100, 170, function (b, W, D, H) {
    table(b, W, D, 0.85, 'boisC', 'alu');
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.03), 0.85, -D / 2 + 0.03, 0.04, H - 0.85, 0.04, 'alu'); });
    b.cyl(0, H - 0.15, -D / 2 + 0.12, 0.09, W - 0.12, 'kraft', 'x').cyl(0, H - 0.42, -D / 2 + 0.12, 0.07, W - 0.12, 'film', 'x');
    for (let i = 0; i < 3; i++) b.box(-W / 4 + i * 0.05, 0.1 + i * 0.05, 0.05, 0.6, 0.05, 0.5, 'carton');
    b.box(W * 0.3, 0.85, 0.1, 0.35, 0.2, 0.3, 'carton').cyl(W * 0.1, 0.85, 0.2, 0.06, 0.05, 'kraft');
  });
  def('servante', 'Servante d’atelier', 'pos', 70, 50, 100, function (b, W, D, H) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { castor(b, s[0] * (W / 2 - 0.06), s[1] * (D / 2 - 0.06), 0.12); });
    b.box(0, 0.12, 0, W, H - 0.2, D, 'main'); fronts(b, 0, 0.14, D / 2, W - 0.04, H - 0.26, 1, 6, 'main', 'acier', true);
    b.box(0, H - 0.08, 0, W, 0.08, D, 'anthra'); b.cyl(W / 2 + 0.05, H - 0.15, 0, 0.015, D - 0.1, 'chrome', 'z');
  }, { col: '#DC2626' });
  def('armoutils', 'Armoire à outils', 'pos', 100, 50, 200, function (b, W, D, H) {
    b.box(0, 0, 0, W, H, D, 'main'); fronts(b, 0, 0.6, D / 2, W - 0.02, H - 0.62, 2, 1, 'main', 'noir'); fronts(b, 0, 0.02, D / 2, W - 0.02, 0.56, 1, 3, 'mainD', 'acier', true);
  }, { col: '#1F4E79' });

  /* Bureau */
  def('fauteuilbur', 'Fauteuil de bureau', 'mob', 65, 65, 115, function (b, W, D, H) {
    for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5, x = Math.cos(a) * W * 0.42, z = Math.sin(a) * D * 0.42; b.seg(0, 0.08, 0, x, 0.06, z, 0.04, 'noir'); b.sph(x, 0.03, z, 0.03, 'noir'); }
    b.cyl(0, 0.08, 0, 0.03, 0.36, 'chrome').box(0, 0.44, 0.02, 0.5, 0.08, 0.48, 'main');
    b.box(0, 0.55, -D / 2 + 0.08, 0.46, H - 0.6, 0.06, 'main', 0, -0.12);
    [-1, 1].forEach(function (s) { b.box(s * 0.26, 0.5, 0.02, 0.03, 0.18, 0.03, 'noir').box(s * 0.26, 0.68, 0.02, 0.06, 0.03, 0.26, 'noir'); });
  }, { col: '#1F2937' });
  def('bureaul', 'Bureau d’angle', 'mob', 180, 160, 75, function (b, W, D, H) {
    b.box(0, H - 0.03, -D / 2 + 0.4, W, 0.03, 0.8, 'main').box(W / 2 - 0.4, H - 0.03, 0.4, 0.8, 0.03, D - 0.8, 'main');
    b.box(-W / 2 + 0.03, 0, -D / 2 + 0.4, 0.04, H - 0.03, 0.75, 'anthra').box(W / 2 - 0.4, 0, D / 2 - 0.03, 0.75, H - 0.03, 0.04, 'anthra').box(W / 2 - 0.03, 0, 0, 0.04, H - 0.03, 0.5, 'anthra');
    screen(b, W / 2 - 0.55, H, -D / 2 + 0.25, 0.6, 0.36, -PI / 4); b.box(W / 2 - 0.75, H, -D / 2 + 0.55, 0.44, 0.02, 0.15, 'noir', -PI / 4);
    b.box(-W / 2 + 0.35, 0, -D / 2 + 0.35, 0.42, 0.6, 0.55, 'grisC');
  }, { col: '#EAD9C2' });
  def('reunion', 'Table de réunion', 'mob', 400, 120, 75, function (b, W, D, H) {
    b.box(0, H - 0.035, 0, W, 0.035, D, 'main');
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.45), 0, 0, 0.08, H - 0.035, D - 0.4, 'anthra'); });
    const n = Math.max(1, Math.floor((W - 0.3) / 0.75));
    for (let i = 0; i < n; i++) { const x = -W / 2 + 0.15 + (i + 0.5) * (W - 0.3) / n; chair(b, x, -D / 2 - 0.25, 0, 'anthra'); chair(b, x, D / 2 + 0.25, PI, 'anthra'); }
    chair(b, -W / 2 - 0.3, 0, PI / 2, 'anthra'); chair(b, W / 2 + 0.3, 0, -PI / 2, 'anthra');
  }, { col: '#EAD9C2', n: 'Salle de réunion' });
  def('armbur', 'Armoire de bureau', 'mob', 100, 45, 200, function (b, W, D, H) { b.box(0, 0, 0, W, H, D, 'mainL'); fronts(b, 0, 0.02, D / 2, W - 0.02, H - 0.04, 2, 1, 'main', 'anthra'); }, { col: '#D1D5DB' });
  def('caisson', 'Caisson à tiroirs', 'mob', 45, 60, 60, function (b, W, D, H) { b.box(0, 0.04, 0, W, H - 0.04, D, 'mainL'); fronts(b, 0, 0.05, D / 2, W - 0.02, H - 0.06, 1, 3, 'main', 'anthra', true); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.sph(s[0] * (W / 2 - 0.05), 0.02, s[1] * (D / 2 - 0.05), 0.02, 'noir'); }); }, { col: '#D1D5DB' });
  def('copieur', 'Photocopieur', 'mob', 70, 65, 120, function (b, W, D, H) {
    b.box(0, 0, 0, W, H - 0.25, D, 'blanc'); fronts(b, 0, 0.05, D / 2, W - 0.04, 0.5, 1, 3, 'grisC', 'anthra', true);
    b.box(0, H - 0.25, -0.03, W - 0.05, 0.15, D - 0.1, 'anthra').box(-W * 0.1, H - 0.1, -0.03, W - 0.15, 0.1, D - 0.15, 'blanc').box(W / 2 - 0.12, H - 0.25, D / 2 - 0.08, 0.2, 0.06, 0.14, 'ecran', 0, 0.3);
  });
  def('tableaublanc', 'Tableau blanc mobile', 'mob', 180, 60, 190, function (b, W, D, H) {
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.03), 0.05, 0, 0.04, 0.03, D, 'alu'); castor(b, s * (W / 2 - 0.03), D / 2 - 0.05, 0.05); castor(b, s * (W / 2 - 0.03), -D / 2 + 0.05, 0.05); b.box(s * (W / 2 - 0.03), 0.08, 0, 0.04, H - 0.08, 0.04, 'alu'); });
    b.box(0, H * 0.4, 0, W - 0.1, H * 0.55, 0.03, 'alu').box(0, H * 0.4 + 0.02, 0.016, W - 0.14, H * 0.55 - 0.04, 0.003, 'blanc').box(0, H * 0.4 - 0.04, 0.04, W * 0.5, 0.02, 0.06, 'alu');
  });
  def('plante', 'Plante', 'mob', 50, 50, 150, function (b, W, D, H) { plant(b, 0, 0, H / 1.4); }, { nd: 1 });
  def('fontaine', 'Fontaine à eau', 'mob', 35, 35, 130, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.95, D, 'blanc').box(0, 0.5, D / 2 - 0.02, W * 0.7, 0.2, 0.04, 'anthra').cyl(-0.06, 0.62, D / 2 - 0.01, 0.015, 0.05, 'bleuC', 'z').cyl(0.06, 0.62, D / 2 - 0.01, 0.015, 0.05, 'rouge', 'z');
    b.cyl(0, 0.95, 0, 0.14, H - 0.97, 'eau').cyl(0, H - 0.04, 0, 0.05, 0.04, 'bleuC');
  }, { nd: 1 });

  /* Séjour */
  def('canape', 'Canapé 3 places', 'sal', 220, 95, 85, function (b, W, D, H) { sofaSeg(b, 0, 0, W, D, H, true, true, true); }, { col: '#7B8A9A', nd: 1 });
  def('canape2', 'Canapé 2 places', 'sal', 160, 90, 85, function (b, W, D, H) { sofaSeg(b, 0, 0, W, D, H, true, true, true); }, { col: '#7B8A9A', nd: 1 });
  def('canangle', 'Canapé d’angle', 'sal', 280, 210, 85, function (b, W, D, H) {
    const d = 0.95;
    sofaSeg(b, 0, -D / 2 + d / 2, W, d, H, false, true, true);
    b.box(-W / 2 + 0.1, 0.07, -D / 2 + d / 2 + 0.1, 0.2, H - 0.07, d - 0.2, 'mainD');
    b.at(-W / 2 + d / 2, (d) / 2, PI / 2, function () { sofaSeg(b, 0, 0, D - d, d, H, true, false, true); });
  }, { col: '#7B8A9A', nd: 1 });
  def('fauteuil', 'Fauteuil', 'sal', 85, 85, 90, function (b, W, D, H) { sofaSeg(b, 0, 0, W, D, H, true, true, true); }, { col: '#B45309', nd: 1 });
  def('tablebasse', 'Table basse', 'sal', 120, 60, 40, function (b, W, D, H) { b.box(0, H - 0.04, 0, W, 0.04, D, 'main'); legs(b, W, D, 0, H - 0.04, 0.05, 'boisF', 0.05); b.box(0, 0.1, 0, W - 0.12, 0.02, D - 0.12, 'main'); }, { col: '#B07D4F', nd: 1 });
  def('meubletv', 'Meuble TV et télévision', 'sal', 180, 45, 140, function (b, W, D, H) {
    b.box(0, 0.06, 0, W, 0.44, D, 'main'); fronts(b, 0, 0.08, D / 2, W - 0.02, 0.4, 3, 1, 'mainL', 'anthra');
    legs(b, W, D, 0, 0.06, 0.04, 'noir', 0.06);
    const tw = Math.min(W - 0.2, 1.45), th = tw * 0.57;
    b.box(0, 0.5, -0.05, 0.3, 0.02, 0.2, 'noir').box(0, 0.5, -0.06, 0.06, 0.12, 0.03, 'noir').box(0, 0.58, -0.06, tw, th, 0.04, 'noir').box(0, 0.6, -0.038, tw - 0.03, th - 0.04, 0.004, 'ecran');
  }, { col: '#5B3A1E', nd: 1 });
  def('biblio', 'Bibliothèque', 'sal', 120, 35, 200, function (b, W, D, H, o) {
    b.box(-W / 2 + 0.01, 0, 0, 0.02, H, D, 'main').box(W / 2 - 0.01, 0, 0, 0.02, H, D, 'main').box(0, 0, -D / 2 + 0.005, W, H, 0.01, 'mainD');
    const n = Math.max(2, Math.round(H / 0.38));
    for (let i = 0; i <= n; i++) { const y = i * (H - 0.02) / n; b.box(0, y, 0, W - 0.02, 0.02, D, 'main'); if (i === n) continue; let x = -W / 2 + 0.03; const cols = ['#7F1D1D', '#1E3A8A', '#14532D', '#78350F', '#F8FAFC', '#334155', '#B45309']; while (x < W / 2 - 0.06) { const t = 0.025 + o.rnd() * 0.035, hh = 0.2 + o.rnd() * 0.1; if (o.rnd() < 0.15) { x += 0.08; continue; } b.box(x + t / 2, y + 0.02, 0.02, t, hh, D - 0.08, cols[Math.floor(o.rnd() * cols.length)]); x += t + 0.002; } }
  }, { col: '#D9B48A', nd: 1 });
  def('tapis', 'Tapis', 'sal', 200, 140, 1, function (b, W, D) { b.box(0, 0, 0, W, 0.008, D, 'main'); b.box(0, 0.008, 0, W - 0.16, 0.002, D - 0.16, 'mainL'); }, { col: '#A16207', flat: 1, nd: 1 });
  def('lampadaire', 'Lampadaire', 'sal', 40, 40, 170, function (b, W, D, H) { b.cyl(0, 0, 0, 0.14, 0.03, 'noir').cyl(0, 0.03, 0, 0.012, H - 0.3, 'noir').cone(0, H - 0.32, 0, 0.2, 0.12, 0.3, 'creme'); }, { nd: 1 });
  def('cheminee', 'Cheminée', 'sal', 150, 50, 120, function (b, W, D, H) {
    b.box(0, 0, 0, W, H - 0.08, D, 'pierre').box(0, H - 0.08, 0.03, W + 0.1, 0.08, D + 0.06, 'pierre');
    b.box(0, 0.15, D / 2 - 0.12, W * 0.55, H * 0.5, 0.26, 'noir').box(0, 0.15, D / 2 - 0.05, W * 0.3, 0.08, 0.1, 'boisF').box(0, 0, D / 2 + 0.15, W * 0.8, 0.04, 0.35, 'pierre');
  }, { nd: 1 });
  def('tablemanger', 'Table à manger et 6 chaises', 'sal', 180, 90, 75, function (b, W, D, H) {
    table(b, W, D, H, 'main', 'mainD', 0.04, 0.07);
    [-W / 3, 0, W / 3].forEach(function (x) { chair(b, x, -D / 2 - 0.22, 0, 'mainD', 'mainD'); chair(b, x, D / 2 + 0.22, PI, 'mainD', 'mainD'); });
  }, { col: '#B07D4F', nd: 1 });
  def('buffet', 'Buffet', 'sal', 180, 45, 85, function (b, W, D, H) { b.box(0, 0.08, 0, W, H - 0.08, D, 'main'); legs(b, W, D, 0, 0.08, 0.04, 'noir', 0.05); fronts(b, 0, 0.1, D / 2, W - 0.02, H - 0.12, 3, 1, 'mainL', 'anthra'); }, { col: '#5B3A1E', nd: 1 });

  /* Chambre */
  def('lit2', 'Lit double', 'cha', 160, 200, 100, function (b, W, D, H) { bed(b, W, D, H, 2); }, { col: '#D9B48A', nd: 1 });
  def('lit1', 'Lit simple', 'cha', 90, 190, 90, function (b, W, D, H) { bed(b, W, D, H, 1); }, { col: '#D9B48A', nd: 1 });
  def('chevet', 'Table de chevet', 'cha', 45, 40, 50, function (b, W, D, H) { b.box(0, 0.06, 0, W, H - 0.06, D, 'main'); legs(b, W, D, 0, 0.06, 0.03, 'boisF', 0.03); fronts(b, 0, 0.08, D / 2, W - 0.02, H - 0.1, 1, 2, 'mainL', 'anthra', true); b.cyl(0.08, H, -0.05, 0.06, 0.02, 'noir').cyl(0.08, H, -0.05, 0.01, 0.25, 'noir').cone(0.08, H + 0.2, -0.05, 0.1, 0.07, 0.14, 'creme'); }, { col: '#D9B48A', nd: 1 });
  def('armoireh', 'Armoire penderie', 'cha', 150, 60, 220, function (b, W, D, H) { b.box(0, 0, 0, W, H, D, 'main'); fronts(b, 0, 0.08, D / 2, W - 0.02, H - 0.1, Math.max(2, Math.round(W / 0.55)), 1, 'mainL', 'anthra'); b.box(0, 0, D / 2 - 0.02, W - 0.02, 0.07, 0.03, 'mainD'); }, { col: '#F1F5F9', nd: 1 });
  def('commode', 'Commode', 'cha', 100, 50, 85, function (b, W, D, H) { b.box(0, 0.08, 0, W, H - 0.08, D, 'main'); legs(b, W, D, 0, 0.08, 0.04, 'boisF', 0.04); fronts(b, 0, 0.1, D / 2, W - 0.02, H - 0.12, 2, 3, 'mainL', 'anthra', true); }, { col: '#F1F5F9', nd: 1 });

  /* Cuisine */
  def('cuisbas', 'Meuble bas de cuisine', 'cui', 120, 60, 90, function (b, W, D, H) { kbase(b, 0, W, D, H); }, { col: '#E7E5E4', nd: 1 });
  def('cuishaut', 'Meuble haut de cuisine', 'cui', 120, 35, 70, function (b, W, D, H) { kwall(b, 0, W, D, 0, H); }, { col: '#E7E5E4', a: 145, nd: 1 });
  def('evier', 'Meuble évier', 'cui', 120, 60, 90, function (b, W, D, H) { kbase(b, 0, W, D, H, 'evier'); }, { col: '#E7E5E4', nd: 1 });
  def('plaque', 'Four et plaque de cuisson', 'cui', 60, 60, 90, function (b, W, D, H) { kbase(b, 0, W, D, H, 'four'); }, { col: '#E7E5E4', nd: 1 });
  def('frigo', 'Réfrigérateur', 'cui', 70, 70, 185, function (b, W, D, H) {
    b.box(0, 0, -0.02, W, H, D - 0.04, 'main'); b.box(0, 0.02, D / 2 - 0.03, W - 0.01, H * 0.36, 0.04, 'main').box(0, H * 0.37 + 0.01, D / 2 - 0.03, W - 0.01, H * 0.62, 0.04, 'main');
    b.box(-W / 2 + 0.06, H * 0.38 + 0.1, D / 2 + 0.01, 0.025, 0.4, 0.03, 'anthra').box(-W / 2 + 0.06, H * 0.2, D / 2 + 0.01, 0.025, 0.25, 0.03, 'anthra');
  }, { col: '#E5E7EB', nd: 1 });
  def('lavevaisselle', 'Lave-vaisselle', 'cui', 60, 60, 85, function (b, W, D, H) { b.box(0, 0, 0, W, H, D, 'main'); b.box(0, H - 0.12, D / 2 + 0.005, W - 0.02, 0.1, 0.01, 'anthra').box(0, H - 0.18, D / 2 + 0.015, W * 0.6, 0.02, 0.02, 'inox'); }, { col: '#F1F5F9', nd: 1 });
  def('ilot', 'Îlot central et tabourets', 'cui', 200, 100, 92, function (b, W, D, H) {
    kbase(b, 0, W, D - 0.35, H, 'tir'); b.box(0, H - 0.04, 0.0, W, 0.04, D, 'plan');
    for (let i = 0; i < 3; i++) { const x = -W / 3 + i * W / 3; b.cyl(x, 0, D / 2 + 0.25, 0.18, 0.02, 'noir').cyl(x, 0.02, D / 2 + 0.25, 0.025, 0.62, 'chrome').cyl(x, 0.64, D / 2 + 0.25, 0.19, 0.06, 'main'); }
  }, { col: '#1F4E79', nd: 1 });
  def('cuisine', 'Cuisine équipée (linéaire)', 'cui', 300, 60, 220, function (b, W, D, H) {
    const fw = 0.65, A = W - fw, n = Math.max(1, Math.round(A / 0.6)), mw = A / n, bh = 0.9;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + mw * (i + 0.5), kind = n >= 2 && i === 1 ? 'evier' : n >= 4 && i === n - 2 ? 'four' : n >= 5 && i === 2 ? 'lv' : i === 0 ? 'tir' : '';
      kbase(b, x, mw, D, bh, kind);
      if (H >= 2.1) b.at(0, -D / 2 + 0.175, 0, function () { kwall(b, x, mw, 0.35, H - 0.75, 0.72, kind === 'four'); });
    }
    const fx = W / 2 - fw / 2;
    b.box(fx, 0, -0.02, fw, H, D - 0.04, 'main').box(fx, 0.02, D / 2 - 0.03, fw - 0.01, H * 0.4, 0.04, 'main').box(fx, H * 0.41, D / 2 - 0.03, fw - 0.01, H * 0.58, 0.04, 'main');
    b.box(fx - fw / 2 + 0.06, H * 0.5, D / 2 + 0.01, 0.025, 0.4, 0.03, 'anthra');
    b.box(-W / 2 + A / 2, bh, -D / 2 + 0.01, A, 0.55, 0.02, 'ceram');
  }, { col: '#E7E5E4', n: 'Cuisine', nd: 1 });

  /* Salle de bain */
  def('baignoire', 'Baignoire', 'sdb', 170, 75, 58, function (b, W, D, H) {
    const t = 0.08;
    b.box(0, 0, 0, W, H - 0.04, D, 'ceram').box(0, H - 0.04, -D / 2 + t / 2, W, 0.04, t, 'ceram').box(0, H - 0.04, D / 2 - t / 2, W, 0.04, t, 'ceram').box(-W / 2 + t / 2, H - 0.04, 0, t, 0.04, D, 'ceram').box(W / 2 - t / 2, H - 0.04, 0, t, 0.04, D, 'ceram');
    b.box(0.03, H - 0.06, 0, W - 0.3, 0.02, D - 0.2, 'eau');
    b.cyl(-W / 2 + 0.06, H, 0, 0.02, 0.12, 'chrome').seg(-W / 2 + 0.06, H + 0.11, 0, -W / 2 + 0.18, H + 0.11, 0, 0.025, 'chrome');
  }, { nd: 1 });
  def('douchei', 'Douche', 'sdb', 90, 90, 200, function (b, W, D, H) {
    b.box(0, 0, 0, W, 0.06, D, 'ceram').cyl(0, 0.06, 0, 0.05, 0.003, 'chrome');
    b.box(W / 2 - 0.004, 0.06, 0, 0.008, H - 0.06, D, 'verre').box(0, 0.06, D / 2 - 0.004, W, H - 0.06, 0.008, 'verre');
    b.box(0, 0.06, D / 2 - 0.004, 0.02, H - 0.06, 0.012, 'chrome');
    b.box(-W / 2 + 0.03, 0.9, -D / 2 + 0.05, 0.025, 1.2, 0.025, 'chrome').cyl(-W / 2 + 0.2, H - 0.12, -D / 2 + 0.2, 0.11, 0.015, 'chrome').seg(-W / 2 + 0.03, H - 0.1, -D / 2 + 0.05, -W / 2 + 0.2, H - 0.1, -D / 2 + 0.2, 0.02, 'chrome');
  }, { nd: 1 });
  def('lavabo', 'Meuble vasque et miroir', 'sdb', 80, 50, 190, function (b, W, D, H) {
    b.box(0, 0.25, 0, W, 0.55, D, 'main'); fronts(b, 0, 0.27, D / 2, W - 0.02, 0.51, 1, 2, 'mainL', 'chrome', true);
    b.box(0, 0.8, 0.01, W, 0.06, D - 0.02, 'ceram').cyl(0, 0.83, 0.03, Math.min(W, D) * 0.33, 0.035, 'blanc');
    b.cyl(0, 0.86, -D / 2 + 0.06, 0.018, 0.18, 'chrome').seg(0, 1.03, -D / 2 + 0.06, 0, 1.03, -D / 2 + 0.18, 0.02, 'chrome');
    b.box(0, 1.15, -D / 2 + 0.01, W - 0.05, Math.max(0.3, H - 1.2), 0.02, 'verre').box(0, 1.15, -D / 2 + 0.002, W - 0.03, Math.max(0.3, H - 1.2) + 0.02, 0.004, 'chrome');
  }, { col: '#F1F5F9', nd: 1 });
  def('wc', 'WC', 'sdb', 40, 68, 80, function (b, W, D, H) {
    b.box(0, 0, -D / 2 + 0.12, W * 0.85, H, 0.18, 'ceram').box(0, H - 0.02, -D / 2 + 0.12, W * 0.9, 0.03, 0.2, 'ceram');
    b.cone(0, 0, 0.06, 0.13, 0.18, 0.38, 'ceram').cyl(0, 0.38, 0.06, 0.19, 0.03, 'blanc');
  }, { nd: 1 });
  def('lavelinge', 'Lave-linge', 'sdb', 60, 60, 85, function (b, W, D, H) {
    b.box(0, 0, 0, W, H, D, 'main'); b.box(0, H - 0.12, D / 2 + 0.005, W - 0.02, 0.1, 0.01, 'grisC');
    b.cyl(0, H * 0.45, D / 2 + 0.01, 0.2, 0.03, 'acier', 'z').cyl(0, H * 0.45, D / 2 + 0.02, 0.16, 0.03, 'vitreF', 'z');
  }, { col: '#F8FAFC', nd: 1 });
  def('radiateur', 'Radiateur', 'sdb', 80, 10, 60, function (b, W, D, H) { const n = Math.round(W / 0.05); for (let i = 0; i < n; i++) b.box(-W / 2 + (i + 0.5) * W / n, 0, 0, W / n - 0.008, H, D, 'main'); }, { col: '#F8FAFC', a: 15, nd: 1 });
  def('sechserv', 'Sèche-serviettes', 'sdb', 50, 10, 120, function (b, W, D, H) { [-1, 1].forEach(function (s) { b.cyl(s * (W / 2 - 0.02), 0, 0, 0.02, H, 'main'); }); for (let y = 0.05; y < H; y += 0.09) b.cyl(0, y, 0, 0.011, W - 0.04, 'main', 'x'); }, { col: '#F8FAFC', a: 30, nd: 1 });

  /* Extérieur */
  def('arbre', 'Arbre', 'ext', 400, 400, 700, function (b, W, D, H) {
    const r = Math.min(W, D) / 2, ht = H * 0.4;
    b.cyl(0, 0, 0, Math.max(0.12, r * 0.08), ht + r * 0.3, 'tronc');
    [[0, 0, 0, 0.72], [0.4, -0.15, 0.2, 0.5], [-0.38, -0.1, -0.15, 0.52], [0.05, 0.3, -0.35, 0.5], [-0.1, 0.2, 0.38, 0.48]].forEach(function (q, i) { b.sph(q[0] * r, ht + r * 0.8 + q[1] * r, q[2] * r, q[3] * r, i % 2 ? 'planteC' : 'plante', (H - ht) / (r * 2)); });
  }, { nd: 1 });
  def('arbuste', 'Arbuste', 'ext', 100, 100, 100, function (b, W, D, H) { const r = Math.min(W, D) / 2; [[0, 0.5, 0, 0.6], [0.3, 0.4, 0.2, 0.45], [-0.3, 0.38, -0.1, 0.45]].forEach(function (q, i) { b.sph(q[0] * r, q[1] * H, q[2] * r, q[3] * r, i % 2 ? 'planteC' : 'plante', H / (r * 1.5)); }); }, { nd: 1 });
  def('haie', 'Haie', 'ext', 300, 60, 150, function (b, W0, D0, H, o) {
    long(b, W0, D0, function (W, D) {
      morceaux(W, o.trous).forEach(function (s) {
        const l = s[1] - s[0], n = Math.max(1, Math.round(l / 0.5));
        for (let i = 0; i < n; i++) b.sph(s[0] + (i + 0.5) * l / n, H / 2, 0, Math.max(l / n, D) / 1.6, i % 2 ? 'planteC' : 'plante', H / (Math.max(l / n, D) * 1.25));
        b.box((s[0] + s[1]) / 2, 0, 0, l, H * 0.9, D * 0.8, 'plante');
      });
    });
  }, { nd: 1 });
  def('salonjardin', 'Table de jardin et 4 chaises', 'ext', 150, 150, 75, function (b, W, D, H) {
    b.cyl(0, H - 0.03, 0, 0.45, 0.03, 'main').cyl(0, 0, 0, 0.04, H - 0.03, 'anthra').cyl(0, 0, 0, 0.25, 0.02, 'anthra');
    [0, PI / 2, PI, -PI / 2].forEach(function (a) { chair(b, Math.sin(a) * -0.7, Math.cos(a) * -0.7, a, 'main', 'anthra'); });
  }, { col: '#475569', nd: 1 });
  def('parasol', 'Parasol', 'ext', 250, 250, 250, function (b, W, D, H) { const r = Math.min(W, D) / 2; b.box(0, 0, 0, 0.45, 0.06, 0.45, 'anthra').cyl(0, 0.06, 0, 0.025, H - 0.06, 'alu').cone(0, H - 0.45, 0, r, 0.05, 0.4, 'main'); }, { col: '#F5F0E6', nd: 1 });
  def('piscine', 'Piscine', 'ext', 800, 400, 10, function (b, W, D) {
    const t = 0.3; b.box(0, 0, -D / 2 + t / 2, W, 0.05, t, 'pierre').box(0, 0, D / 2 - t / 2, W, 0.05, t, 'pierre').box(-W / 2 + t / 2, 0, 0, t, 0.05, D - t * 2, 'pierre').box(W / 2 - t / 2, 0, 0, t, 0.05, D - t * 2, 'pierre');
    b.box(0, 0, 0, W - t * 2, 0.03, D - t * 2, 'eau');
    [-0.25, 0.25].forEach(function (dz) { b.seg(W / 2 - t - 0.05, 0.05, dz, W / 2 - t + 0.1, 0.9, dz, 0.03, 'chrome'); });
  }, { flat: 1, nd: 1 });
  def('cloture', 'Clôture', 'ext', 300, 5, 150, function (b, W0, D0, H, o) {
    long(b, W0, D0, function (W) {
      morceaux(W, o.trous).forEach(function (s) {
        const l = s[1] - s[0], n = Math.max(1, Math.round(l / 2.5));
        for (let i = 0; i <= n; i++) b.box(s[0] + i * l / n, 0, 0, 0.05, H, 0.05, 'main');
        mesh(b, s[0], 0, s[1], 0, 0.05, H - 0.1, 0.1, 'main');
      });
    });
  }, { col: '#166534', nd: 1 });
  def('banc', 'Banc', 'ext', 150, 50, 80, function (b, W, D, H) {
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.1), 0, 0, 0.06, 0.42, D - 0.06, 'anthra'); b.box(s * (W / 2 - 0.1), 0.42, -D / 2 + 0.05, 0.06, H - 0.42, 0.05, 'anthra'); });
    for (let i = 0; i < 4; i++) b.box(0, 0.42, -D / 2 + 0.08 + i * (D - 0.12) / 3, W, 0.03, 0.09, 'main');
    for (let i = 0; i < 2; i++) b.box(0, 0.55 + i * 0.13, -D / 2 + 0.06, W, 0.09, 0.03, 'main');
  }, { col: '#B07D4F', nd: 1 });

  /* Sécurité */
  def('secours', 'Armoire de premiers secours', 'sec2', 50, 20, 60, function (b, W, D, H) { b.box(0, 0, 0, W, H, D, 'main'); b.box(0, H / 2 - 0.03, D / 2 + 0.002, 0.18, 0.06, 0.004, 'blanc').box(0, H / 2 - 0.09, D / 2 + 0.002, 0.06, 0.18, 0.004, 'blanc'); }, { col: '#15803D', a: 120, nd: 1 });
  def('defib', 'Défibrillateur', 'sec2', 40, 20, 50, function (b, W, D, H) { b.box(0, 0, 0, W, H, D, 'main'); b.box(0, H * 0.25, D / 2 + 0.002, W * 0.7, H * 0.5, 0.004, 'blanc').box(0, H * 0.35, D / 2 + 0.005, 0.12, 0.12, 0.004, 'rouge'); }, { col: '#15803D', a: 120, nd: 1 });
  def('rinceoeil', 'Fontaine rince-œil', 'sec2', 40, 40, 110, function (b, W, D, H) { b.box(0, 0, 0, 0.25, 0.02, 0.25, 'acier').cyl(0, 0.02, 0, 0.03, H - 0.15, 'vert').cone(0, H - 0.15, 0, 0.05, 0.18, 0.12, 'jaune').cyl(-0.05, H - 0.04, 0, 0.02, 0.04, 'vert').cyl(0.05, H - 0.04, 0, 0.02, 0.04, 'vert'); }, { nd: 1 });
  def('cone', 'Cône de signalisation', 'sec2', 35, 35, 50, function (b, W, D, H) { b.box(0, 0, 0, W, 0.03, D, 'noir').cone(0, 0.03, 0, 0.13, 0.03, H - 0.03, 'orange').cone(0, H * 0.4, 0, 0.09, 0.07, 0.08, 'blanc').cone(0, H * 0.7, 0, 0.055, 0.043, 0.06, 'blanc'); }, { nd: 1 });
  def('potelet', 'Potelet de protection', 'sec2', 20, 20, 110, function (b, W, D, H) { const r = Math.min(W, D) / 2 - 0.01; b.box(0, 0, 0, W, 0.01, D, 'acier').cyl(0, 0.01, 0, r, H - 0.01, 'main'); for (let i = 1; i < 4; i++) b.cyl(0, i * H / 4, 0, r + 0.003, 0.08, 'noir'); }, { col: '#F5B30F', nd: 1 });
  def('panneau', 'Panneau de signalisation', 'sec2', 60, 10, 220, function (b, W, D, H) { b.cyl(0, 0, 0, 0.03, H - 0.3, 'acier').cyl(0, H - 0.3, 0.035, W / 2, 0.02, 'main', 'z').box(0, H - 0.34, 0.048, W * 0.62, 0.08, 0.004, 'blanc'); }, { col: '#DC2626', nd: 1 });

  /* Personnes */
  def('personne2', 'Personne (tenue de ville)', 'ope', 60, 60, 175, function (b) { person(b, 'main', 'jean'); }, { col: '#0E7490', nd: 1 });
  def('visiteur', 'Visiteur (casque et gilet)', 'ope', 60, 60, 175, function (b) { person(b, 'main', 'anthra', true, 'blanc'); }, { col: '#334155', nd: 1 });

  /* Vue de dessus de la toiture : contour et faîtage seulement, pour garder l'intérieur visible */
  function roofTop(kind) {
    return function (w, h) {
      const st = ' stroke="#9A3412" stroke-width="2" fill="none"', o = '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="none" stroke="#9A3412" stroke-width="3" stroke-dasharray="14 8"/>';
      if (kind === 2) return o + '<path d="M0 ' + h / 2 + 'H' + w + '"' + st + '/>';
      if (kind === 4) { const r = Math.min(w / 2, h / 2); return o + '<path d="M0 0L' + r + ' ' + h / 2 + 'L' + (w - r) + ' ' + h / 2 + 'L' + w + ' 0M0 ' + h + 'L' + r + ' ' + h / 2 + 'M' + (w - r) + ' ' + h / 2 + 'L' + w + ' ' + h + '"' + st + '/>'; }
      if (kind === 1) return o + '<path d="M' + w / 2 + ' ' + h * 0.8 + 'V' + h * 0.2 + 'M' + (w / 2 - 20) + ' ' + (h * 0.2 + 30) + 'L' + w / 2 + ' ' + h * 0.2 + 'L' + (w / 2 + 20) + ' ' + (h * 0.2 + 30) + '"' + st + '/>';
      if (kind === 's') { let p = ''; const n = Math.max(1, Math.round(w / 600)); for (let i = 1; i < n; i++) p += 'M' + (i * w / n) + ' 0V' + h; return o + (p ? '<path d="' + p + '"' + st + '/>' : ''); }
      return o + '<rect x="20" y="20" width="' + Math.max(0, w - 40) + '" height="' + Math.max(0, h - 40) + '"' + st + '/>';
    };
  }
  MODELS.toit.top = roofTop(2); MODELS.toit4.top = roofTop(4); MODELS.toit1.top = roofTop(1); MODELS.toitplat.top = roofTop(0); MODELS.toitshed.top = roofTop('s');


  /* ---------- Équipements historiques du plan (même rendu 3D qu'auparavant) ---------- */
  const LC = { dark: '#1F2937', black: '#111827', yel: '#F5B30F', ora: '#F28C1A', wood: '#C89B67', card: '#C8A27A', red: '#DC2626', green: '#16A34A', skin: '#E9BE9B' };
  function LM(c, o) { o = o || {}; return [c, o.r == null ? 0.78 : o.r, o.m || 0, o.op]; }
  /* Acier galvanisé (structure, lisses) et toiture galvanisée (charpente, tôles nervurées) */
  const GALVA = LM('#B8BCBF', { r: 0.34, m: 0.72 }), GALVA_D = LM('#A2A7AB', { r: 0.38, m: 0.7 }), TOIT_S = LM('#AFB4B8', { r: 0.36, m: 0.7 }), TOLE = LM('#CBCFD2', { r: 0.4, m: 0.62 });
  const ROOFM = new Set([TOIT_S, TOLE]);
  /* Toiture adaptée posée sur un rack ou un cantilever : simple pente (basse côté za) ou double pente (faîtage au milieu),
     pente de 10 %, poteaux prolongés jusqu'à la charpente, chevrons, pannes et tôles nervurées ; tout suit la taille de l'objet.
     posts : [x, z, haut du poteau existant] ; jf : jambes de force (cantilevers) */
  function toitG(b, L, za, zb, y0, dbl, posts, jf) {
    const P = 0.1, zm = (za + zb) / 2, yAt = dbl ? function (z) { return y0 + Math.min(z - za, zb - z) * P; } : function (z) { return y0 + (z - za) * P; };
    const xs = [];
    posts.forEach(function (p) {
      const yt = yAt(p[1]) - 0.1;
      if (yt > p[2] + 0.02) b.box(p[0], p[2], p[1], 0.08, yt - p[2], 0.08, TOIT_S);
      if (xs.every(function (x) { return Math.abs(x - p[0]) > 0.05; })) xs.push(p[0]);
      if (jf) jf.forEach(function (s) { const zt = p[1] + s * Math.min(1.2, Math.abs((s > 0 ? zb : za) - p[1]) * 0.45); b.seg(p[0], p[2] - 0.7, p[1], p[0], yAt(zt) - 0.1, zt, 0.06, TOIT_S); });
    });
    xs.forEach(function (x) {
      if (dbl) b.seg(x, yAt(za) - 0.05, za, x, yAt(zm) - 0.05, zm, 0.06, TOIT_S, 0.1).seg(x, yAt(zm) - 0.05, zm, x, yAt(zb) - 0.05, zb, 0.06, TOIT_S, 0.1);
      else b.seg(x, yAt(za) - 0.05, za, x, yAt(zb) - 0.05, zb, 0.06, TOIT_S, 0.1);
    });
    const np = Math.max(2, Math.round((zb - za) / 0.9));
    for (let i = 0; i <= np; i++) { const z = za + 0.06 + i * (zb - za - 0.12) / np; b.box(0, yAt(z) - 0.02, z, L + 0.4, 0.05, 0.05, TOIT_S); }
    const W = L + 0.5, nr = Math.max(4, Math.round(W / 0.25)), pans = dbl ? [[za, zm], [zm, zb]] : [[za, zb]];
    pans.forEach(function (q) {
      b.seg(0, yAt(q[0]) + 0.045, q[0], 0, yAt(q[1]) + 0.045, q[1], W, TOLE, 0.02);
      for (let i = 0; i <= nr; i++) { const x = -W / 2 + 0.02 + i * (W - 0.04) / nr; b.seg(x, yAt(q[0]) + 0.065, q[0], x, yAt(q[1]) + 0.065, q[1], 0.035, TOLE, 0.025); }
    });
    if (dbl) b.seg(0, yAt(zm) + 0.08, zm, 0, yAt(zm) + 0.08, zm + 0.001, W, TOLE, 0.05).box(0, yAt(zm) + 0.04, zm, W, 0.06, 0.22, TOLE);
  }
  function long(b, W, D, fn) { if (D > W) b.at(0, 0, -PI / 2, function () { fn(D, W); }); else fn(W, D); }
  const L0 = function (k, f, x) { const P0 = AL.PLAN_TYPES[k]; MODELS[k] = Object.assign({ t: P0.t, c: P0.c, w: P0.w, h: P0.h, z: P0.z, a: P0.a, n: P0.n, f: f }, x || {}); };
  /* Racks : un emplacement par palette (niveaux × travées × palettes par travée), dans le repère du rack (longueur en x) */
  /* f : face du rack (s, ou b pour la seconde rangée d'un rack double) ; les emplacements libres sont rendus aussi (st 0) */
  function rackLay(L, S, H, o, f) {
    const nb = Math.max(1, Math.round(L * 100 / (o.bay || 270))), bl = L / nb, n = o.lev || Math.max(2, Math.round(H / 1.5)), gp = H / n;
    const np = Math.max(1, Math.floor((bl - 0.1) / 0.85)), pd = Math.min(1.2, S - 0.05), lh = Math.max(0.3, Math.min(1.15, gp - 0.12 - 0.144 - 0.15)), out = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < nb; i++) for (let k = 0; k < np; k++) {
      const hs = Math.floor(o.rnd() * 1000), key = (f || 's') + j + '_' + i + '_' + k, st = o.slots ? (SLOT_OK[o.slots[key]] ? o.slots[key] : 'c') : (hs % 10 > 7 ? '0' : 'c');
      out.push({ k: key, st: st, hs: hs, x: -L / 2 + i * bl + (k + 0.5) * bl / np, y: j ? j * gp + 0.12 : 0, w: 0.8, d: pd, h: st === 'c' ? 0.144 + lh * (0.8 + (hs % 5) * 0.05) : 0.144 });
    }
    return out;
  }
  /* Rack double (dos à dos) : deux rangées séparées d'un vide de 20 cm, reliées par des entretoises */
  const RK2_VIDE = 0.2;
  function rack2Runs(S) { const s1 = Math.max(0.4, (S - RK2_VIDE) / 2); return { s1: s1, zc: (s1 + RK2_VIDE) / 2 }; }
  /* charges d'un stockage à poser avec les vrais modèles 3D (palettes chargées, cartons), dans le repère de l'objet */
  AL.STO_GLB = { rack: 1, rack2: 1, rackdyn: 1, drivein: 1, rayonmi: 1, picking: 1 };
  AL.stoInst = function (el) {
    const T = MODELS[el.ptype]; if (!T || !AL.STO_GLB[el.ptype]) return [];
    const b = new Rec(), o = opts(T, el, el.id || el.ptype); b.gl = []; o.riche = true; o.sansC = true;
    T.f(b, el.w / 100, el.h / 100, AL.planZ(el) / 100, o);
    return b.gl;
  };
  function rackBays(L, o) { const nb = Math.max(1, Math.round(L * 100 / (o.bay || 270))); return { nb: nb, bl: L / nb }; }
  /* une rangée centrée en zc, de profondeur S : échelles, lisses et diagonales */
  function rackRun(b, L, S, H, o, zc) {
    const y0 = rackBays(L, o), nb = y0.nb, bl = y0.bl, n = o.lev || Math.max(2, Math.round(H / 1.5)), gp = H / n, up = o.galva ? GALVA : LM(o.col, { r: 0.5, m: 0.35 }), bm = o.galva ? GALVA_D : LM(LC.ora, { r: 0.5, m: 0.3 });
    for (let i = 0; i <= nb; i++) { const x = Math.max(-L / 2 + 0.04, Math.min(L / 2 - 0.04, -L / 2 + i * bl)); [-1, 1].forEach(function (s) { b.box(x, 0, zc + s * (S / 2 - 0.04), 0.08, H, 0.08, up); }); for (let k = 1; k <= 3; k++) b.box(x, k * H / 3.4, zc, 0.03, 0.03, S - 0.1, up); }
    for (let j = 1; j < n; j++) for (let i = 0; i < nb; i++) [-1, 1].forEach(function (s) { b.box(-L / 2 + (i + 0.5) * bl, j * gp, zc + s * (S / 2 - 0.04), bl - 0.08, 0.12, 0.05, bm); });
  }
  /* protections posées d'office et recalculées avec le rack : protège-montant jaune au pied de chaque montant des faces côté allée,
     protection d'extrémité à chaque bout de la rangée, sur toute la profondeur De */
  function rackProt(b, L, o, faces, De) {
    const y0 = rackBays(L, o), xs = [];
    for (let i = 0; i <= y0.nb; i++) xs.push(Math.max(-L / 2 + 0.04, Math.min(L / 2 - 0.04, -L / 2 + i * y0.bl)));
    protG(b, xs, L, faces, De);
  }
  /* protections d'un stockage : xs, abscisses des montants ; faces, [z de la face, sens vers l'allée] ; bouts à ±(L/2 + 16 cm) sur la profondeur De */
  function protG(b, xs, L, faces, De, z0) {
    const pj = LM(LC.yel, { r: 0.55, m: 0.1 }), pn = LM(LC.black, { r: 0.6 }); z0 = z0 || 0;
    xs.forEach(function (x) {
      faces.forEach(function (f) {
        const e = f[0], s = f[1], zf = e + s * 0.02;
        b.box(x, 0, zf, 0.17, 0.4, 0.04, pj);
        [-1, 1].forEach(function (t) { b.box(x + t * 0.08, 0, e - s * 0.03, 0.012, 0.4, 0.1, pj); });
        [0.1, 0.25].forEach(function (y) { b.box(x, y, zf, 0.172, 0.05, 0.042, pn); });
      });
    });
    [-1, 1].forEach(function (s) {
      const xe = s * (L / 2 + 0.16), de = De + 0.1;
      [-1, 1].forEach(function (t) { b.box(xe, 0, z0 + t * (de / 2 - 0.05), 0.1, 0.42, 0.1, pj).box(xe, 0, z0 + t * (de / 2 - 0.05), 0.2, 0.012, 0.2, pj); });
      [0.12, 0.3].forEach(function (y) {
        b.box(xe, y, z0, 0.08, 0.1, de, pj);
        const nr = Math.max(2, Math.round(de / 0.2));
        for (let k = 1; k < nr; k += 2) b.box(xe, y, z0 - de / 2 + (k + 0.5) * de / nr, 0.082, 0.102, de / nr, pn);
      });
    });
  }
  /* emplacements : palette chargée (c), palette vide (v) ou libre (0) ; en 3D, vraies palettes en bois et cartons comme au sol */
  function rackPals(b, L, S, H, o, zc, f) {
    const wd = LM(LC.wood, { r: 0.9 }), cards = [LM('#C8A27A', { r: 0.9 }), LM('#B98E61', { r: 0.9 }), LM('#D7B993', { r: 0.9 })];
    rackLay(L, S, H, o, f).forEach(function (p) {
      slotRec(b, p.k, p.st, p.x, p.y + 0.5, zc);
      if (p.st === '0') return;
      if (!o.riche) { b.box(p.x, p.y, zc, 0.8, 0.144, p.d, wd); if (p.st === 'c') b.box(p.x, p.y + 0.144, zc, 0.76, p.h - 0.144, p.d - 0.04, cards[p.hs % 3]); return; }
      if (p.st === 'c' && o.sansC) { instRec(b, PAL_GLB, p.x, p.y, zc, p.w, p.d, p.h); return; }
      pallet(b, p.x, p.y, zc, p.w, p.d);
      if (p.st === 'c') goods(b, p.x, p.y + 0.144, zc, p.w - 0.02, p.d - 0.04, p.h - 0.144);
    });
  }
  /* poteaux d'une rangée de rack, pour la toiture */
  function rackPosts(L, S, H, o, zc) { const y0 = rackBays(L, o), out = []; for (let i = 0; i <= y0.nb; i++) { const x = Math.max(-L / 2 + 0.04, Math.min(L / 2 - 0.04, -L / 2 + i * y0.bl)); [-1, 1].forEach(function (s) { out.push([x, zc + s * (S / 2 - 0.04), H]); }); } return out; }
  L0('rack', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      rackRun(b, L, S, H, o, 0);
      if (o.prot) rackProt(b, L, o, [[S / 2, 1], [-S / 2, -1]], S);
      rackPals(b, L, S, H, o, 0);
      if (o.toit) toitG(b, L, -S / 2 - 0.6, S / 2 + 0.6, H + 0.3, false, rackPosts(L, S, H, o, 0));
    });
  }, { col: '#1F4E79', old: '#DCE6F2' });
  L0('rack2', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const r = rack2Runs(S), y0 = rackBays(L, o), up = o.galva ? GALVA : LM(o.col, { r: 0.5, m: 0.35 });
      [-1, 1].forEach(function (s) { rackRun(b, L, r.s1, H, o, s * r.zc); });
      /* entretoises dos à dos entre les montants des deux rangées */
      for (let i = 0; i <= y0.nb; i++) { const x = Math.max(-L / 2 + 0.04, Math.min(L / 2 - 0.04, -L / 2 + i * y0.bl)); [0.3, 0.6, 0.9].forEach(function (k) { b.box(x, k * H - 0.02, 0, 0.05, 0.04, RK2_VIDE + 0.08, up); }); }
      /* protège-montants seulement sur les deux faces extérieures (côtés allées) */
      if (o.prot) rackProt(b, L, o, [[r.zc + r.s1 / 2, 1], [-(r.zc + r.s1 / 2), -1]], S);
      [-1, 1].forEach(function (s, ix) { rackPals(b, L, r.s1, H, o, s * r.zc, ix ? 'b' : 's'); });
      if (o.toit) toitG(b, L, -S / 2 - 0.6, S / 2 + 0.6, H + 0.3, true, rackPosts(L, r.s1, H, o, -r.zc).concat(rackPosts(L, r.s1, H, o, r.zc)));
    });
  }, { col: '#1F4E79', old: '#DCE6F2' });
  L0('rayonnage', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const ns = Math.max(1, Math.round(L)), sl = L / ns, gm = o.galva ? GALVA : LM('#9CA3AF', { r: 0.5, m: 0.4 }), sh = LM('#CBD5E1', { r: 0.6, m: 0.2 }), bins = [LM('#2563EB', { r: 0.6 }), LM('#F28C1A', { r: 0.6 }), LM('#16A34A', { r: 0.6 })], xs = [], posts = [];
      for (let i = 0; i <= ns; i++) { const x = Math.max(-L / 2 + 0.02, Math.min(L / 2 - 0.02, -L / 2 + i * sl)); xs.push(x); posts.push([x, -S / 2 + 0.02, H], [x, S / 2 - 0.02, H]); b.box(x, 0, -S / 2 + 0.02, 0.04, H, 0.04, gm).box(x, 0, S / 2 - 0.02, 0.04, H, 0.04, gm); }
      const lv = Math.max(3, Math.round(H / 0.45));
      for (let j = 0; j < lv; j++) {
        const y = 0.1 + j * (H - 0.15) / (lv - 1); b.box(0, y, 0, L, 0.02, S, sh);
        if (j < lv - 1) for (let i = 0; i < ns; i++) for (let k = 0; k < 3; k++) { const hs = Math.floor(o.rnd() * 1000), xk = -L / 2 + i * sl + (k + 0.5) * sl / 3; if (slotSt(b, o, 's' + j + '_' + i + '_' + k, hs % 4 === 0 ? '0' : 'c', xk, y + 0.1, 0) === '0') continue; b.box(xk, y + 0.02, 0, sl / 3 - 0.06, Math.min(0.25, (H - 0.15) / (lv - 1) - 0.1), S * 0.8, bins[hs % 3]); }
      }
      if (o.prot) protG(b, xs, L - 0.04, [[S / 2, 1], [-S / 2, -1]], S);
      if (o.toit) toitG(b, L, -S / 2 - 0.6, S / 2 + 0.6, H + 0.3, false, posts);
    });
  }, { col: '#9CA3AF', old: '#E5E7EB' });
  L0('palette', function (b, W, D, H, o) {
    const wd = LM(LC.wood, { r: 0.9 }), dk = LM('#A97D4F', { r: 0.9 });
    [-1, 0, 1].forEach(function (s) { b.box(0, 0, s * (D / 2 - 0.05), W, 0.1, 0.1, dk); });
    for (let i = 0; i < 5; i++) b.box(-W / 2 + (i + 0.5) * W / 5, 0.1, 0, W / 5 - 0.03, 0.022, D, wd);
    if (o.load) { const lh = Math.max(0.2, Math.min(H - 0.144, 1.3)); b.box(0, 0.144, 0, W - 0.04, lh, D - 0.04, LM(o.col, { r: 0.85 })).box(0, 0.144, 0, 0.05, lh + 0.004, D - 0.035, LM('#1F2937')).box(-W * 0.25, 0.144 + lh, 0, W * 0.3, 0.004, D * 0.5, LM('#F8FAFC')); }
  }, { col: '#C8A27A', old: '#E8C9A0', load: true });
  L0('bac', function (b, W, D, H) {
    const ym = LM(LC.yel, { r: 0.6 }), wl = 0.04;
    b.box(0, 0, 0, W, 0.04, D, ym).box(0, 0, -D / 2 + wl / 2, W, H, wl, ym).box(0, 0, D / 2 - wl / 2, W, H, wl, ym).box(-W / 2 + wl / 2, 0, 0, wl, H, D, ym).box(W / 2 - wl / 2, 0, 0, wl, H, D, ym);
    b.box(0, H - 0.03, 0, W - 0.08, 0.03, D - 0.08, LM('#6B7280', { r: 0.6, m: 0.5 }));
    const r = Math.min(0.29, Math.min(W / 4, D / 2) - 0.02), bm = LM('#2563EB', { r: 0.45, m: 0.2 });
    b.cyl(-W / 4, H, 0, r, 0.88, bm).cyl(W / 4, H, 0, r, 0.88, bm);
  }, { col: '#F5B30F' });
  L0('armoire', function (b, W, D, H, o) {
    const cm = LM(o.col, { r: 0.5, m: 0.3 }), dk = LM(LC.dark);
    b.box(0, 0, 0, W, H, D, cm).box(0, 0.05, D / 2 + 0.002, 0.012, H - 0.1, 0.006, dk).box(-0.08, H * 0.5, D / 2 + 0.01, 0.03, 0.18, 0.02, dk).box(0.08, H * 0.5, D / 2 + 0.01, 0.03, 0.18, 0.02, dk);
  }, { col: '#A3ADB8', old: '#E5E7EB' });
  L0('casier', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const n = Math.max(1, Math.round(L / 0.3)), cm = LM(o.col, { r: 0.55, m: 0.3 }), dk = LM('#334155');
      b.box(0, 0, 0, L, H, S, cm);
      for (let i = 1; i < n; i++) b.box(-L / 2 + i * L / n, 0.05, S / 2 + 0.002, 0.012, H - 0.1, 0.006, dk);
      for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; b.box(x, H * 0.55, S / 2 + 0.008, 0.05, 0.02, 0.02, LM('#D1D5DB', { m: 0.8, r: 0.3 })); for (let k = 0; k < 3; k++) b.box(x, H - 0.25 - k * 0.04, S / 2 + 0.004, L / n * 0.5, 0.012, 0.006, dk); }
    });
  }, { col: '#7C8DA5', old: '#CBD5E1' });
  L0('chariot', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const fk = L * 0.34, x0 = -L / 2 + fk, body = LM(o.col, { r: 0.45, m: 0.15 }), dk = LM('#374151', { r: 0.5, m: 0.4 }), bk = LM(LC.black, { r: 0.8 });
      b.box((x0 + 0.1 + L / 2) / 2, 0.22, 0, L / 2 - x0 - 0.1, 0.85, S, body).box(L / 2 - 0.22, 0.22, 0, 0.44, 1.0, S, dk);
      b.box(L / 2 - 0.55, 1.07, 0, 0.42, 0.12, S * 0.5, bk).box(L / 2 - 0.75, 1.19, 0, 0.08, 0.45, S * 0.5, bk);
      b.box(x0 + 0.45, 1.07, 0, 0.05, 0.45, 0.05, bk, 0, 0, -0.4).cyl(x0 + 0.38, 1.45, 0, 0.13, 0.03, bk);
      [x0 + 0.2, L / 2 - 0.35].forEach(function (x) { [-1, 1].forEach(function (s) { b.box(x, 1.07, s * (S / 2 - 0.04), 0.06, 1.05, 0.06, dk); }); });
      b.box((x0 + 0.2 + L / 2 - 0.35) / 2, 2.1, 0, L / 2 - x0 - 0.45, 0.05, S, dk);
      [-1, 1].forEach(function (s) { b.box(x0 + 0.05, 0.08, s * S * 0.3, 0.1, Math.max(2.0, H - 0.08), 0.1, dk); });
      b.box(x0 - 0.02, 0.1, 0, 0.05, 0.7, S * 0.7, dk);
      [-1, 1].forEach(function (s) { b.box((x0 - 0.05 - L / 2) / 2, 0.06, s * S * 0.24, x0 - 0.05 + L / 2, 0.05, 0.12, dk); });
      [[x0 + 0.32, 0.25], [L / 2 - 0.4, 0.21]].forEach(function (q) { [-1, 1].forEach(function (s) { b.cyl(q[0], q[1], s * (S / 2 - 0.11), q[1], 0.2, bk, 'z'); }); });
      b.box(L / 2 - 0.05, 1.95, 0, 0.06, 0.08, 0.12, LM(LC.ora, { r: 0.3 }));
    });
  }, { col: '#F5B30F' });
  L0('chariotlat', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const cab = Math.min(1.1, L * 0.24), x1 = L / 2 - cab, xb = (-L / 2 + x1) / 2, body = LM(o.col, { r: 0.45, m: 0.15 }), dk = LM('#4B5563', { r: 0.55, m: 0.4 }), bk = LM(LC.black, { r: 0.8 }), gl = LM('#9CC3DA', { r: 0.1, op: 0.45 }), hc = Math.max(1.6, Math.min(H, 2.45));
      b.box(xb, 0.3, 0, x1 + L / 2, 0.32, S, body).box(xb, 0.62, 0, x1 + L / 2 - 0.12, 0.02, S - 0.12, dk);
      [-1, 1].forEach(function (s) { [-L / 2 + 0.4, x1 - 0.5].forEach(function (x) { b.box(x, 0.62, s * (S / 2 - 0.05), 0.06, 0.32, 0.06, dk); }); });
      b.box(L / 2 - cab / 2, 0.3, 0, cab, 0.75, S, body).box(L / 2 - cab / 2, 1.05, -S * 0.08, cab * 0.92, hc - 1.15, S * 0.8, gl).box(L / 2 - cab / 2, hc - 0.1, -S * 0.08, cab, 0.1, S * 0.84, body);
      b.box(L / 2 - cab / 2, hc, -S * 0.08, 0.14, 0.08, 0.14, LM(LC.ora, { r: 0.3 }));
      [-1, 1].forEach(function (s) { b.box(x1 - 0.3, 0.64, S * 0.18 + s * 0.22, 0.09, H - 0.64, 0.09, dk); });
      [x1 - 1.0, x1 - 0.62].forEach(function (x) { b.box(x, 0.66, 0, 0.12, 0.05, S - 0.1, dk); });
      [[-L / 2 + 0.6, 0.3], [L / 2 - 0.5, 0.3]].forEach(function (q) { [-1, 1].forEach(function (s) { b.cyl(q[0], q[1], s * (S / 2 - 0.12), q[1], 0.22, bk, 'z'); }); });
    });
  }, { col: '#F5B30F' });
  L0('gerbeur', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const fk = L * 0.45, x0 = -L / 2 + fk, body = LM(o.col, { r: 0.45 }), dk = LM('#374151', { r: 0.5, m: 0.4 }), bk = LM(LC.black);
      b.box((x0 + L / 2 - 0.3) / 2 + 0.05, 0.12, 0, L / 2 - 0.3 - x0, 1.1, S * 0.82, body);
      [-1, 1].forEach(function (s) { b.box(x0, 0.06, s * S * 0.3, 0.09, H, 0.09, dk); b.box((x0 - L / 2) / 2, 0.05, s * S * 0.27, fk, 0.05, 0.14, dk); });
      b.box(x0 + 0.06, 1.8, 0, 0.06, 0.06, S * 0.66, dk).box(L / 2 - 0.15, 0.9, 0, 0.05, 0.05, 0.05, bk);
      b.box(L / 2 - 0.12, 1.1, 0, 0.42, 0.04, 0.04, bk, 0, 0, 0.9).box(L / 2 + 0.03, 1.25, 0, 0.04, 0.04, 0.3, bk);
      b.cyl(L / 2 - 0.35, 0.12, 0, 0.12, 0.12, bk, 'z');
    });
  }, { col: '#F28C1A' });
  L0('transpalette', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const fl = L * 0.75, dk = LM('#4B5563', { r: 0.5, m: 0.4 }), om = LM(o.col, { r: 0.45 }), bk = LM(LC.black);
      [-1, 1].forEach(function (s) { b.box(-L / 2 + fl / 2, 0.02, s * S * 0.28, fl, 0.07, S * 0.3, dk); });
      b.box(-L / 2 + fl + (L - fl) / 2, 0.02, 0, L - fl, 0.45, S * 0.75, om);
      b.box(L / 2 - 0.05, 0.45, 0, 0.04, 0.85, 0.04, bk, 0, 0, -0.35).box(L / 2 + 0.12, 1.2, 0, 0.04, 0.04, 0.3, bk);
      b.cyl(-L / 2 + fl - 0.2, 0.08, 0, 0.08, S * 0.5, bk, 'z');
    });
  }, { col: '#F28C1A' });
  L0('convoyeur', function (b, W0, D0, H) {
    long(b, W0, D0, function (L, S) {
      const fr = LM('#94A3B8', { r: 0.45, m: 0.5 }), rl = LM('#D1D5DB', { r: 0.35, m: 0.6 });
      [-1, 1].forEach(function (s) { b.box(0, H - 0.14, s * (S / 2 - 0.025), L, 0.14, 0.05, fr); });
      const n = Math.min(160, Math.floor(L / 0.1)); for (let i = 0; i < n; i++) b.cyl(-L / 2 + (i + 0.5) * L / n, H - 0.05, 0, 0.03, S - 0.1, rl, 'z');
      const nl = Math.max(2, Math.ceil(L / 1.5) + 1); for (let i = 0; i < nl; i++) { const x = -L / 2 + 0.05 + i * (L - 0.1) / (nl - 1); [-1, 1].forEach(function (s) { b.box(x, 0, s * (S / 2 - 0.03), 0.05, H - 0.14, 0.05, fr); }); }
    });
  }, { col: '#94A3B8' });
  L0('camion', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const cab = L * 0.16, tl = L - cab - 0.2, x1 = -L / 2 + tl, bk = LM(LC.black, { r: 0.8 }), dk = LM('#374151');
      b.box(-L / 2 + tl / 2, 1.15, 0, tl, H - 1.15, S, LM(o.col, { r: 0.5 }));
      b.box(-L / 2 + tl / 2, 1.15 + (H - 1.15) * 0.45, S / 2 + 0.003, tl * 0.9, 0.3, 0.004, LM('#1F6FE5')).box(-L / 2 + tl / 2, 1.15 + (H - 1.15) * 0.45, -S / 2 - 0.003, tl * 0.9, 0.3, 0.004, LM('#1F6FE5'));
      b.box(0, 0.75, 0, L - 0.3, 0.3, S * 0.6, dk).box(L / 2 - cab / 2, 0.75, 0, cab, 2.4, S, LM('#1E3A8A', { r: 0.35, m: 0.2 })).box(L / 2 + 0.002, 1.95, 0, 0.02, 0.8, S * 0.86, LM('#0F172A', { r: 0.1, m: 0.4 }));
      [-L / 2 + 1.0, -L / 2 + 2.3, -L / 2 + 3.6, x1 + 0.8, L / 2 - cab / 2].forEach(function (x) { [-1, 1].forEach(function (s) { b.cyl(x, 0.5, s * (S / 2 - 0.2), 0.5, 0.35, bk, 'z'); }); });
    });
  }, { col: '#F1F5F9', old: '#DBEAFE' });
  L0('machine', function (b, W, D, H, o) {
    const bm = LM(o.col, { r: 0.55, m: 0.25 }), dk = LM('#334155', { r: 0.6 });
    b.box(0, 0, 0, W, 0.15, D, dk).box(0, 0.02, 0, W + 0.004, 0.06, D + 0.004, LM(LC.yel, { r: 0.5 })).box(0, 0.15, 0, W - 0.06, H - 0.15, D - 0.06, bm);
    b.box(-W * 0.1, H * 0.45, D / 2 - 0.02, W * 0.45, H * 0.32, 0.02, LM('#1E3A8A', { r: 0.1, op: 0.75 }));
    b.box(W / 2 - 0.25, 0.95, D / 2 - 0.01, 0.35, 0.5, 0.14, dk).box(W / 2 - 0.25, 1.25, D / 2 + 0.06, 0.08, 0.08, 0.02, LM(LC.red));
    b.cyl(W / 2 - 0.2, H, -D / 2 + 0.2, 0.05, 0.12, LM(LC.green, { r: 0.3 })).cyl(W / 2 - 0.2, H + 0.12, -D / 2 + 0.2, 0.05, 0.1, LM(LC.ora, { r: 0.3 }));
  }, { col: '#CBD5E1' });
  L0('presse', function (b, W, D, H, o) {
    const pm = LM(o.col, { r: 0.5, m: 0.35 }), dk = LM('#1E293B');
    b.box(0, 0, 0, W, 0.7, D, pm).box(0, H - 0.6, 0, W, 0.6, D, pm);
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - W * 0.12), 0.7, 0, W * 0.24, H - 1.3, D * 0.7, pm); });
    b.box(0, H - 1.2, 0, W * 0.5, 0.6, D * 0.6, dk).box(0, 0.7, 0, W * 0.5, 0.12, D * 0.6, LM('#94A3B8', { m: 0.7, r: 0.3 })).box(0, 0.75, D / 2, W * 0.52, 0.9, 0.02, LM(LC.yel, { r: 0.5, op: 0.55 }));
  }, { col: '#5B6B7F', old: '#94A3B8' });
  L0('tour', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const bm = LM(o.col, { r: 0.5, m: 0.3 }), dk = LM('#475569', { r: 0.5, m: 0.4 });
      b.box(0, 0, 0, L, 0.9, S * 0.75, dk).box(0, 0.9, 0, L, 0.1, S * 0.5, LM('#94A3B8', { m: 0.7, r: 0.3 }));
      b.box(-L / 2 + L * 0.13, 0.9, 0, L * 0.26, 0.6, S * 0.85, bm).box(L / 2 - L * 0.08, 0.9, 0, L * 0.16, 0.38, S * 0.45, bm).box(0, 0.95, 0, L * 0.12, 0.3, S * 0.7, bm);
      b.cyl(-L / 2 + L * 0.29, 1.25, 0, Math.min(0.18, S * 0.22), 0.16, LM('#1F2937', { m: 0.6, r: 0.3 }), 'x');
    });
  }, { col: '#B8C4D2', old: '#CBD5E1' });
  ['etabli', 'poste'].forEach(function (t) {
    L0(t, function (b, W, D, H) {
      const top = LM(t === 'etabli' ? LC.wood : '#E5E7EB', { r: 0.7 }), lg = LM('#4B5563', { r: 0.5, m: 0.4 }), ty = Math.min(H, 0.9) - 0.05;
      b.box(0, ty, 0, W, 0.05, D, top);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.box(q[0] * (W / 2 - 0.04), 0, q[1] * (D / 2 - 0.04), 0.05, ty, 0.05, lg); });
      b.box(0, 0.15, 0, W - 0.1, 0.02, D - 0.1, lg);
      if (t === 'etabli') b.box(0, ty + 0.05, -D / 2 + 0.02, W, 0.65, 0.03, LM('#9CA3AF', { r: 0.6 })).box(W / 2 - 0.18, ty + 0.05, D / 2 - 0.1, 0.16, 0.1, 0.12, LM('#1F4E79', { m: 0.5, r: 0.4 }));
      else b.box(0, ty + 0.05, -D / 2 + 0.12, 0.06, 0.25, 0.06, lg).box(0, ty + 0.28, -D / 2 + 0.12, 0.6, 0.36, 0.03, LM(LC.black, { r: 0.3 })).box(-W / 2 + 0.2, ty + 0.05, D / 2 - 0.15, 0.25, 0.12, 0.18, LM('#2563EB'));
    }, { col: t === 'etabli' ? '#C89B67' : '#E5E7EB' });
  });
  L0('bureau', function (b, W, D, H, o) {
    const top = LM(o.col, { r: 0.7 }), lg = LM('#9CA3AF', { r: 0.5, m: 0.3 }), ty = 0.72;
    b.box(0, ty, -D * 0.16, W, 0.03, D * 0.68, top);
    [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.02), 0, -D * 0.16, 0.03, ty, D * 0.6, lg); });
    b.box(0, ty + 0.03, -D * 0.4, 0.05, 0.2, 0.05, LM(LC.dark)).box(0, ty + 0.2, -D * 0.4, 0.55, 0.34, 0.03, LM(LC.black, { r: 0.3 })).box(0, ty + 0.03, -D * 0.1, 0.45, 0.02, 0.15, LM(LC.dark));
    b.box(0, 0.42, D * 0.32, 0.46, 0.08, 0.44, LM('#334155')).box(0, 0.5, D * 0.5, 0.44, 0.5, 0.06, LM('#334155')).cyl(0, 0, D * 0.32, 0.03, 0.42, LM(LC.dark));
  }, { col: '#EAD9C2' });
  L0('table', function (b, W, D, H, o) {
    const top = LM(o.col, { r: 0.7 }), lg = LM('#6B7280', { r: 0.5, m: 0.3 }), ty = H - 0.03;
    b.box(0, ty, 0, W, 0.03, D, top);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.box(q[0] * (W / 2 - 0.06), 0, q[1] * (D / 2 - 0.06), 0.04, ty, 0.04, lg); });
  }, { col: '#EAD9C2' });
  L0('chaise', function (b, W, D, H, o) {
    const cm = LM(o.col, { r: 0.7 }), lg = LM(LC.dark);
    b.box(0, 0.42, D * 0.08, W * 0.9, 0.07, D * 0.8, cm).box(0, 0.49, -D / 2 + 0.05, W * 0.9, 0.45, 0.06, cm).cyl(0, 0.05, D * 0.08, 0.03, 0.37, lg);
    [0, 1, 2, 3, 4].forEach(function (i) { const a = i * 2 * PI / 5; b.box(Math.cos(a) * 0.16, 0.02, D * 0.08 + Math.sin(a) * 0.16, 0.32, 0.03, 0.03, lg, -a); });
  }, { col: '#334155', old: '#475569' });
  L0('extincteur', function (b, W, D, H) {
    const r = Math.min(W, D) * 0.28, rm = LM(LC.red, { r: 0.35, m: 0.1 }), bk = LM(LC.black);
    b.cyl(0, 0, 0, r, Math.max(0.3, H - 0.1), rm).cyl(0, Math.max(0.3, H - 0.1), 0, r * 0.45, 0.08, bk).box(r * 0.6, H - 0.08, 0, r * 1.4, 0.03, 0.03, bk).cyl(r, H * 0.3, 0, 0.012, H * 0.55, bk);
  }, { col: '#DC2626' });
  L0('ria', function (b, W, D) {
    const rm = LM(LC.red, { r: 0.4 });
    b.box(0, 0, 0, W, 0.75, D, rm).cyl(0, 0.38, D / 2 + 0.01, Math.min(W, 0.75) * 0.34, 0.03, LM('#F8FAFC', { r: 0.4 }), 'z').cyl(0, 0.38, D / 2 + 0.03, Math.min(W, 0.75) * 0.12, 0.03, LM(LC.dark), 'z');
  }, { col: '#DC2626' });
  L0('sortie', function (b, W, D) { const w = Math.max(0.4, W), h = w / 3.6; b.box(0, 0, 0, w + 0.04, h + 0.04, 0.05, LM('#14532D')).box(0, 0.02, 0.026, w, h, 0.004, LM('#15803D')).box(0, 0.02 + h * 0.4, 0.03, w * 0.6, h * 0.2, 0.004, LM('#F8FAFC')); }, { col: '#16A34A', keep: 1 });
  L0('douche', function (b, W, D, H) {
    const gm = LM('#16A34A', { r: 0.4 }), ym = LM('#FACC15', { r: 0.4 });
    b.cyl(0, 0, 0, 0.3, 0.04, LM('#9CA3AF')).cyl(0, 0.04, 0, 0.035, H - 0.04, gm).box(0.2, H - 0.05, 0, 0.4, 0.04, 0.04, gm).cyl(0.4, H - 0.12, 0, 0.16, 0.06, ym);
    b.box(0.12, 1.0, 0, 0.24, 0.03, 0.03, gm).cyl(0.27, 1.0, 0, 0.13, 0.08, ym).box(0.04, 1.6, 0.12, 0.02, 0.5, 0.02, gm);
  }, { col: '#22C55E' });
  L0('barriere', function (b, W0, D0, H) {
    long(b, W0, D0, function (L) {
      const ym = LM(LC.yel, { r: 0.5 }), bk = LM(LC.dark, { r: 0.5 }), np = Math.max(2, Math.ceil(L / 1.2) + 1);
      for (let i = 0; i < np; i++) b.box(-L / 2 + 0.05 + i * (L - 0.1) / (np - 1), 0, 0, 0.1, H, 0.1, ym);
      [0.22, H - 0.12].forEach(function (y) { for (let x = -L / 2, i = 0; x < L / 2 - 0.01; x += 0.4, i++) { const w = Math.min(0.4, L / 2 - x); b.box(x + w / 2, y, 0.07, w, 0.12, 0.05, i % 2 ? bk : ym); } });
    });
  }, { col: '#F5B30F' });
  L0('benne', function (b, W0, D0, H, o) {
    long(b, W0, D0, function (L, S) {
      const gm = LM(o.col, { r: 0.6, m: 0.2 }), wl = 0.05;
      b.box(0, 0.1, 0, L * 0.9, 0.05, S, gm).box(0, 0.1, -S / 2 + wl / 2, L, H - 0.1, wl, gm).box(0, 0.1, S / 2 - wl / 2, L, H - 0.1, wl, gm).box(-L / 2 + wl / 2, 0.1, 0, wl, H - 0.1, S, gm).box(L / 2 - wl / 2, 0.1, 0, wl, H - 0.1, S, gm);
      for (let i = 1; i < 4; i++) [-1, 1].forEach(function (s) { b.box(-L / 2 + i * L / 4, 0.1, s * (S / 2 + 0.02), 0.06, H - 0.1, 0.04, gm); });
      b.box(0, 0, 0, L * 0.85, 0.1, S * 0.8, LM(LC.dark));
    });
  }, { col: '#15803D', old: '#BBF7D0' });
  L0('poubelle', function (b, W, D, H, o) { const r = Math.min(W, D) / 2 - 0.01; b.cyl(0, 0, 0, r * 0.92, H * 0.92, LM(o.col, { r: 0.6 })).cyl(0, H * 0.92, 0, r, H * 0.08, LM(LC.dark, { r: 0.6 })); }, { col: '#16A34A' });
  L0('personne', function (b, W, D, H, o) {
    const k = H / 1.75, pant = LM('#1E3A8A', { r: 0.8 }), vest = LM(o.col, { r: 0.6 }), refl = LM('#E5E7EB', { r: 0.3, m: 0.4 }), skin = LM(LC.skin, { r: 0.7 });
    [-1, 1].forEach(function (s) { b.box(s * 0.09 * k, 0, 0, 0.14 * k, 0.86 * k, 0.16 * k, pant).box(s * 0.09 * k, 0, 0.03 * k, 0.14 * k, 0.07 * k, 0.24 * k, LM(LC.black)); });
    b.box(0, 0.86 * k, 0, 0.42 * k, 0.62 * k, 0.24 * k, vest).box(0, 1.05 * k, 0, 0.425 * k, 0.04 * k, 0.245 * k, refl).box(0, 1.2 * k, 0, 0.425 * k, 0.04 * k, 0.245 * k, refl);
    [-1, 1].forEach(function (s) { b.box(s * 0.26 * k, 0.86 * k, 0, 0.1 * k, 0.6 * k, 0.12 * k, vest).box(s * 0.26 * k, 0.8 * k, 0, 0.09 * k, 0.08 * k, 0.1 * k, skin); });
    b.box(0, 1.48 * k, 0, 0.1 * k, 0.06 * k, 0.1 * k, skin).sph(0, 1.62 * k, 0, 0.11 * k, skin).sph(0, 1.69 * k, 0, 0.125 * k, LM('#F8FAFC', { r: 0.4 }), 0.62);
  }, { col: '#F97316', old: '#93C5FD' });

  AL.MODELS = MODELS;

  /* ---------- Pièces d'un objet du plan ---------- */
  const PCACHE = new Map();
  /* stockages : protections posées d'office (racks à palettes, cantilevers) ou au choix (rayonnages) */
  const STO_PROT = { rack: 1, rack2: 1, rackdyn: 1, drivein: 1, canti1: 1, canti2: 1, rayonnage: 0, rayonmi: 0, etagerebac: 0, picking: 0 };
  AL.STO_PROT = STO_PROT;
  /* Couleur : pièces repeintes pour les objets dont les matières sont fixes */
  const REPEINT = { rayonnage: ['#CBD5E1', '#9CA3AF'], convoyeur: ['#94A3B8'], etabli: ['#C89B67'], poste: ['#E5E7EB'], extincteur: ['#DC2626'], ria: ['#DC2626'], sortie: ['#15803D', '#14532D'], douche: ['#16A34A'], barriere: ['#F5B30F'],
    auvent: ['acier'], lanterneau: ['grisC', 'alu'], rackdyn: ['bleu'], drivein: ['bleu'], grillage: ['acier'], rollcont: ['acier'], touret: ['bois', 'boisF'], pilepal: ['palette'], convbande: ['alu', 'bleu'], bascule: ['acier'], niveleur: ['acier'], voie: ['ballast'],
    tabsoud: ['anthra'], assemblage: ['#9CA3AF'], controle: ['grisC'], marbre: ['anthra'], emballage: ['boisC'], copieur: ['blanc'], tableaublanc: ['alu'], plante: ['anthra'], fontaine: ['blanc'], lampadaire: ['creme'], cheminee: ['pierre'],
    baignoire: ['ceram'], douchei: ['ceram'], wc: ['ceram', 'blanc'], arbre: ['plante', 'planteC'], arbuste: ['plante', 'planteC'], haie: ['plante', 'planteC'], rinceoeil: ['jaune'], cone: ['orange'] };
  function repeint(el, p) {
    const L = REPEINT[el.ptype]; if (!L || !/^#[0-9a-f]{6}$/i.test(el.fill || '')) return p;
    const h0 = matOf(L[0])[0].toLowerCase(), l0 = (function (c) { return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; }), r0 = Math.max(20, l0(rgb(h0)));
    p.forEach(function (q) {
      const n = Array.isArray(q[1]) ? q[1][0] : q[1]; if (L.indexOf(n) < 0) return;
      const m = matOf(q[1]), k = Math.max(0.6, Math.min(1.35, l0(rgb(m[0])) / r0));   /* deux tons du même objet : même écart de clarté */
      q[1] = [Math.abs(k - 1) < 0.02 ? el.fill : shade(el.fill, k), m[1], m[2], m[3] == null ? null : m[3]];
    });
    return p;
  }
  function optSig(el) { return (el.toit ? 't' : '') + (el.galva ? 'g' : '') + (el.prot === false ? 'n' : el.prot ? 'p' : ''); }
  function opts(T, el, seed) { const f = /^#[0-9a-f]{6}$/i.test(el.fill || '') && el.fill !== T.old ? el.fill : ''; return { rev: REV[el.rev] ? el.rev : T.rev, lev: el.lev || T.lev, bay: el.bay, load: !!T.load && el.load !== false, col: f || T.col || '#94A3B8', rnd: rng(hash(seed)), slots: el.slots && typeof el.slots === 'object' ? el.slots : null, trous: Array.isArray(el.trous) ? el.trous : null, toit: !!el.toit, galva: !!el.galva, prot: el.prot === false ? false : el.prot ? true : !!STO_PROT[el.ptype] }; }
  /* mode : rien pour le plan 2D ; 'r' en 3D (détails) ; 'rs' en 3D sans les palettes chargées, remplacées par le modèle réel */
  AL.modelParts = function (el, mode) {
    const T = MODELS[el.ptype]; if (!T) return [];
    const H = AL.planZ(el) / 100, key = [el.ptype, el.w, el.h, H, el.lev || '', el.bay || '', el.load === false ? 0 : 1, el.fill || '', el.rev || '', el.id, el.slots ? JSON.stringify(el.slots) : '', el.trous ? JSON.stringify(el.trous) : '', optSig(el), mode || ''].join('|');
    let p = PCACHE.get(key);
    if (!p) {
      const b = new Rec(), o = opts(T, el, el.id || el.ptype); o.riche = !!mode; o.sansC = mode === 'rs'; T.f(b, el.w / 100, el.h / 100, H, o); p = repeint(el, b.p);
      if (PCACHE.size > 600) PCACHE.clear();
      PCACHE.set(key, p);
    }
    return p;
  };

  /* Racks : grille des emplacements (niveaux, travées, palettes par travée) et contenu de chacun */
  AL.rackGrid = function (el) {
    const L = Math.max(el.w, el.h) / 100, H = AL.planZ(el) / 100, nb = Math.max(1, Math.round(L * 100 / (el.bay || 270))), bl = L / nb;
    return { nb: nb, np: Math.max(1, Math.floor((bl - 0.1) / 0.85)), n: el.lev || Math.max(2, Math.round(H / 1.5)), bl: bl, L: L, H: H };
  };
  /* Emplacements d'un stockage : chaque emplacement (clé, état, position en m dans le repère de l'objet), tel que dessiné en 3D */
  AL.STO_SLOTS = { rack: 1, rack2: 1, rackdyn: 1, drivein: 1, canti1: 1, canti2: 1, rayonnage: 1, rayonmi: 1, etagerebac: 1, picking: 1 };
  AL.STO_PAL = { rack: 1, rack2: 1, rackdyn: 1, drivein: 1 };
  AL.stoSlots = function (el) {
    const T = MODELS[el.ptype]; if (!T || !AL.STO_SLOTS[el.ptype]) return null;
    const b = new Rec(), o = opts(T, el, el.id || el.ptype); b.sl = [];
    T.f(b, el.w / 100, el.h / 100, AL.planZ(el) / 100, o);
    const map = {}; b.sl.forEach(function (q) { map[q.k] = q.st; });
    return { list: b.sl, map: map, pal: !!AL.STO_PAL[el.ptype] };
  };
  AL.rackSlotMap = function (el) { const r = AL.stoSlots(el); return r ? r.map : {}; };

  /* ---------- Géométrie : sommets et faces de chaque forme, dans son repère ---------- */
  const NS = 14;
  const BOXV = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5], [-.5, .5, -.5], [.5, .5, -.5], [.5, .5, .5], [-.5, .5, .5]];
  const BOXF = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]];
  const WEDV = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5], [-.5, .5, 0], [.5, .5, 0]];
  const WEDF = [[0, 1, 2, 3], [0, 1, 5, 4], [3, 2, 5, 4], [0, 3, 4], [1, 2, 5]];
  function ring(rt, rb) {
    const v = [], f = [[], []];
    for (let i = 0; i < NS; i++) { const a = i / NS * PI * 2, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5; v.push([c * rb, -0.5, s * rb], [c * rt, 0.5, s * rt]); }
    for (let i = 0; i < NS; i++) { const j = (i + 1) % NS; f[0].push(i * 2); f[1].push(i * 2 + 1); f.push([i * 2, j * 2, j * 2 + 1, i * 2 + 1]); }
    return { v: v, f: f };
  }
  const CYLS = ring(1, 1), CONES = new Map(), SHP = new Map();
  /* toiture 4 pans (r = retrait du faîtage) et monopente : sommets dans un cube unité, faces convexes */
  AL.modelShape = function (n) {
    if (SHP.has(n)) return SHP.get(n);
    let sh = null;
    if (n.slice(0, 4) === 'hip:') { const r = Math.max(0, Math.min(0.5, +n.slice(4) || 0)); sh = { v: [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5], [-.5 + r, .5, 0], [.5 - r, .5, 0]], f: [[0, 1, 2, 3], [0, 1, 5, 4], [3, 2, 5, 4], [0, 3, 4], [1, 2, 5]] }; }
    else if (n === 'mono') sh = { v: [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5], [-.5, .5, -.5], [.5, .5, -.5]], f: [[0, 1, 2, 3], [0, 1, 5, 4], [3, 2, 5, 4], [0, 3, 4], [1, 2, 5]] };
    SHP.set(n, sh); return sh;
  };
  function shapeOf(q) {
    if (q[0] === 'b') return { v: BOXV, f: BOXF };
    if (q[0] === 'w') return { v: WEDV, f: WEDF };
    if (q[0] === 'c') return CYLS;
    if (q[0] === 'x') return AL.modelShape(q[11]);
    if (q[0] === 'k') { const k = q[11][0].toFixed(2) + ',' + q[11][1].toFixed(2); if (!CONES.has(k)) CONES.set(k, ring(q[11][0], q[11][1])); return CONES.get(k); }
    return null;
  }
  /* rotation Y · X · Z */
  function rot(rx, ry, rz) {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    const a = [[cz, -sz, 0], [cx * sz, cx * cz, -sx], [sx * sz, sx * cz, cx]];
    return [[cy * a[0][0] + sy * a[2][0], cy * a[0][1] + sy * a[2][1], cy * a[0][2] + sy * a[2][2]], a[1], [-sy * a[0][0] + cy * a[2][0], -sy * a[0][1] + cy * a[2][1], -sy * a[0][2] + cy * a[2][2]]];
  }
  function verts(q, sh) {
    const R = rot(q[8], q[9], q[10]);
    return sh.v.map(function (p) { const x = p[0] * q[5], y = p[1] * q[6], z = p[2] * q[7]; return [R[0][0] * x + R[0][1] * y + R[0][2] * z + q[2], R[1][0] * x + R[1][1] * y + R[1][2] * z + q[3], R[2][0] * x + R[2][1] * y + R[2][2] * z + q[4]]; });
  }
  function hull(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    const cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [];
    pts.forEach(function (p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  const f1 = function (v) { return Math.round(v * 10) / 10; };

  /* ---------- Vue de dessus (plan 2D), en cm, origine au coin de l'objet ---------- */
  const TCACHE = new Map();
  AL.modelTop = function (el) {
    const T = MODELS[el.ptype]; if (!T) return '';
    if (T.top) { const r = T.top(el.w, el.h, el); if (r != null) return r; }
    const parts = AL.modelParts(el), key = el.ptype + '|' + el.w + '|' + el.h + '|' + AL.planZ(el) + '|' + (el.lev || '') + '|' + (el.bay || '') + '|' + (el.load === false ? 0 : 1) + '|' + (el.fill || '') + '|' + (el.rev || '') + '|' + el.id + '|' + (el.slots ? JSON.stringify(el.slots) : '') + '|' + (el.trous ? JSON.stringify(el.trous) : '') + '|' + optSig(el);
    if (TCACHE.has(key)) return TCACHE.get(key);
    const col = el.fill && el.fill !== T.old ? el.fill : T.col, ox = el.w / 2, oz = el.h / 2, Hm = Math.max(0.1, AL.planZ(el) / 100), sw = f1(Math.max(0.6, Math.min(2, Math.max(el.w, el.h) * 0.006)));
    /* toiture d'un rack ou d'un cantilever : contour en tirets, pour voir la structure dessous */
    const roofV = [];
    const list = parts.filter(function (q) { if (!ROOFM.has(q[1])) return true; if (q[1] === TOLE) verts(q, shapeOf(q)).forEach(function (p) { roofV.push([p[0] * 100 + ox, p[2] * 100 + oz]); }); return false; }).map(function (q) {
      /* revêtement (bois, béton…) : sa couleur, ou celle choisie */
      const m = typeof q[1] === 'string' && q[1].slice(0, 3) === 'tx:' && /^#[0-9a-f]{6}$/i.test(el.fill || '') ? [el.fill, 0.85, 0] : matOf(q[1], col);
      if (q[0] === 's') return { top: q[3] + q[6] / 2, svg: function (fill, st) { return '<ellipse cx="' + f1(q[2] * 100 + ox) + '" cy="' + f1(q[4] * 100 + oz) + '" rx="' + f1(q[5] * 50) + '" ry="' + f1(q[7] * 50) + '"' + fill + st + '/>'; }, m: m };
      const sh = shapeOf(q), v = verts(q, sh);
      let top = -1e9; v.forEach(function (p) { if (p[1] > top) top = p[1]; });
      if (q[0] === 'c' && !q[8] && !q[10]) return { top: top, svg: function (fill, st) { return '<ellipse cx="' + f1(q[2] * 100 + ox) + '" cy="' + f1(q[4] * 100 + oz) + '" rx="' + f1(q[5] * 50) + '" ry="' + f1(q[7] * 50) + '"' + fill + st + '/>'; }, m: m };
      if (q[0] === 'k' && !q[8] && !q[10]) return { top: top, svg: function (fill, st) { return '<circle cx="' + f1(q[2] * 100 + ox) + '" cy="' + f1(q[4] * 100 + oz) + '" r="' + f1(q[5] * 50) + '"' + fill + st + '/>'; }, m: m };
      const h = hull(v.map(function (p) { return [p[0] * 100 + ox, p[2] * 100 + oz]; }));
      return { top: top, svg: function (fill, st) { return '<polygon points="' + h.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"' + fill + st + '/>'; }, m: m };
    });
    list.sort(function (a, b) { return a.top - b.top; });
    let out = list.map(function (it) {
      const k = 0.86 + 0.14 * Math.max(0, Math.min(1, it.top / Hm)), c = shade(it.m[0], k);
      return it.svg(' fill="' + c + '"' + (it.m[3] != null && it.m[3] < 1 ? ' fill-opacity="' + Math.max(0.25, it.m[3]) + '"' : ''), ' stroke="' + shade(it.m[0], 0.58) + '" stroke-width="' + sw + '" stroke-linejoin="round"');
    }).join('');
    if (roofV.length > 2) out += '<polygon points="' + hull(roofV).map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '" fill="none" stroke="#64748B" stroke-width="' + f1(sw * 1.6) + '" stroke-dasharray="' + f1(sw * 9) + ' ' + f1(sw * 6) + '" stroke-linejoin="round"/>';
    if (TCACHE.size > 400) TCACHE.clear();
    TCACHE.set(key, out);
    return out;
  };

  /* Vue de dessus au trait (style architecte) : faces vues d'en haut, blanches, contour sombre d'épaisseur constante */
  const MCACHE = new Map();
  AL.modelTopMono = function (el) {
    const T = MODELS[el.ptype]; if (!T) return '';
    if (T.topMono) return T.topMono(el.w, el.h);
    const key = el.ptype + '|' + el.w + '|' + el.h + '|' + AL.planZ(el) + '|' + (el.lev || '') + '|' + (el.bay || '') + '|' + (el.load === false ? 0 : 1) + '|' + el.id + '|' + (el.slots ? JSON.stringify(el.slots) : '') + '|' + (el.trous ? JSON.stringify(el.trous) : '') + '|' + optSig(el);
    if (MCACHE.has(key)) return MCACHE.get(key);
    const parts = AL.modelParts(el), ox = el.w / 2, oz = el.h / 2, Hm = Math.max(0.1, AL.planZ(el) / 100), area = el.w * el.h;
    const list = [], roofV = [];
    parts.forEach(function (q) {
      if (ROOFM.has(q[1])) { if (q[1] === TOLE) verts(q, shapeOf(q)).forEach(function (p) { roofV.push([p[0] * 100 + ox, p[2] * 100 + oz]); }); return; }
      const m = matOf(q[1], T.col), glass = m[3] != null && m[3] < 0.6;
      if (q[0] === 's') { list.push({ top: q[3] + q[6] / 2, d: '<ellipse cx="' + f1(q[2] * 100 + ox) + '" cy="' + f1(q[4] * 100 + oz) + '" rx="' + f1(q[5] * 50) + '" ry="' + f1(q[7] * 50) + '"', g: glass, a: q[5] * q[7] * 1e4 }); return; }
      const sh = shapeOf(q), v = verts(q, sh);
      let top = -1e9; v.forEach(function (p) { if (p[1] > top) top = p[1]; });
      if ((q[0] === 'c' || q[0] === 'k') && !q[8] && !q[10]) { list.push({ top: top, d: '<ellipse cx="' + f1(q[2] * 100 + ox) + '" cy="' + f1(q[4] * 100 + oz) + '" rx="' + f1(q[5] * 50) + '" ry="' + f1(q[7] * 50) + '"', g: glass, a: q[5] * q[7] * 1e4 }); return; }
      const h = hull(v.map(function (p) { return [p[0] * 100 + ox, p[2] * 100 + oz]; }));
      let a = 0; for (let i = 0; i < h.length; i++) { const p = h[i], r = h[(i + 1) % h.length]; a += p[0] * r[1] - r[0] * p[1]; }
      list.push({ top: top, d: '<polygon points="' + h.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"', g: glass, a: Math.abs(a) / 2 });
    });
    list.sort(function (a, b) { return a.top - b.top; });
    /* les très petites pièces (vis, pieds cachés) n'encombrent pas le dessin */
    let out = list.filter(function (it) { return it.a > area * 0.0015 || it.top > Hm * 0.6; }).map(function (it) {
      return it.d + ' fill="' + (it.g ? '#EAF4FB' : '#FFFFFF') + '" stroke="#1F2937" stroke-width="1.1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>';
    }).join('');
    if (roofV.length > 2) out += '<polygon points="' + hull(roofV).map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '" fill="none" stroke="#1F2937" stroke-width="1.1" stroke-dasharray="8 5" vector-effect="non-scaling-stroke"/>';
    if (MCACHE.size > 400) MCACHE.clear();
    MCACHE.set(key, out);
    return out;
  };

  /* vignette réaliste introuvable (fichier absent du serveur) : le dessin vectoriel du même objet la remplace */
  document.addEventListener('error', function (e) {
    const im = e.target;
    if (!im || im.tagName !== 'IMG' || !im.dataset || !im.dataset.mk) return;
    const T = MODELS[im.dataset.mk]; if (T) delete T.isoImg;
    ICACHE.forEach(function (v, key) { if (key.indexOf(im.dataset.mk + '|') === 0) ICACHE.delete(key); });
    const sv = AL.modelIso(im.dataset.mk, +im.getAttribute('width') || 44, true), t = document.createElement('span');
    t.innerHTML = sv;
    if (t.firstElementChild) im.replaceWith(t.firstElementChild); else im.removeAttribute('src');
  }, true);
  /* ---------- Vignette en perspective (isométrique) ---------- */
  const ICACHE = new Map(), LV = (function () { const l = [0.45, 1, 0.75], n = Math.hypot(l[0], l[1], l[2]); return l.map(function (v) { return v / n; }); })();
  AL.modelIso = function (k, size, vec) {
    size = size || 44;
    const ck = k + '|' + size + (vec ? '|v' : ''); if (ICACHE.has(ck)) return ICACHE.get(ck);
    const T = MODELS[k]; if (!T) return '';
    if (T.isoImg && !vec) { const im = '<img src="' + T.isoImg + '" width="' + size + '" height="' + size + '" alt="" draggable="false" data-mk="' + k + '">'; ICACHE.set(ck, im); return im; }
    const el = { ptype: k, w: T.w, h: T.h, id: 'th-' + k }, parts = AL.modelParts(el), C30 = 0.8660254, polys = [];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const P = function (p) { const X = (p[0] - p[2]) * C30, Y = (p[0] + p[2]) * 0.5 - p[1]; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; return [X, Y]; };
    const order = parts.map(function (q) { return { q: q, d: q[2] + q[3] + q[4] }; }).sort(function (a, b) { return a.d - b.d; });
    order.forEach(function (it) {
      const q = it.q, m = matOf(q[1], T.col), op = m[3] != null && m[3] < 1 ? m[3] : 1;
      if (q[0] === 's') { const c = P([q[2], q[3], q[4]]), r = (q[5] + q[6] + q[7]) / 6; x0 = Math.min(x0, c[0] - r); x1 = Math.max(x1, c[0] + r); y0 = Math.min(y0, c[1] - r); y1 = Math.max(y1, c[1] + r); polys.push({ s: 1, c: c, r: r, col: shade(m[0], 0.96), op: op }); return; }
      const sh = shapeOf(q), v = verts(q, sh), ctr = [q[2], q[3], q[4]];
      sh.f.forEach(function (f) {
        const a = v[f[0]], b2 = v[f[1]], c2 = v[f[2]];
        let n = [(b2[1] - a[1]) * (c2[2] - a[2]) - (b2[2] - a[2]) * (c2[1] - a[1]), (b2[2] - a[2]) * (c2[0] - a[0]) - (b2[0] - a[0]) * (c2[2] - a[2]), (b2[0] - a[0]) * (c2[1] - a[1]) - (b2[1] - a[1]) * (c2[0] - a[0])];
        const nl = Math.hypot(n[0], n[1], n[2]); if (nl < 1e-9) return; n = n.map(function (x) { return x / nl; });
        let cx = 0, cy = 0, cz = 0; f.forEach(function (i) { cx += v[i][0]; cy += v[i][1]; cz += v[i][2]; }); cx /= f.length; cy /= f.length; cz /= f.length;
        if (n[0] * (cx - ctr[0]) + n[1] * (cy - ctr[1]) + n[2] * (cz - ctr[2]) < 0) n = n.map(function (x) { return -x; });
        if (n[0] + n[1] + n[2] <= 1e-6) return;
        const br = (0.62 + 0.38 * Math.max(0, n[0] * LV[0] + n[1] * LV[1] + n[2] * LV[2])) / 0.92;
        polys.push({ p: f.map(function (i) { return P(v[i]); }), col: shade(m[0], br), op: op });
      });
    });
    const wv = Math.max(0.01, x1 - x0), hv = Math.max(0.01, y1 - y0), pad = Math.max(wv, hv) * 0.06, sc = 100 / (Math.max(wv, hv) + pad * 2);
    const tx = function (X) { return f1((X - x0 + pad + (Math.max(wv, hv) - wv) / 2) * sc); }, ty = function (Y) { return f1((Y - y0 + pad + (Math.max(wv, hv) - hv) / 2) * sc); };
    const body = polys.map(function (o) {
      const fo = o.op < 1 ? ' fill-opacity="' + Math.max(0.3, o.op) + '"' : '';
      if (o.s) return '<circle cx="' + tx(o.c[0]) + '" cy="' + ty(o.c[1]) + '" r="' + f1(o.r * sc) + '" fill="' + o.col + '"' + fo + ' stroke="' + shade(o.col, 0.7) + '" stroke-width="0.4"/>';
      return '<polygon points="' + o.p.map(function (p) { return tx(p[0]) + ',' + ty(p[1]); }).join(' ') + '" fill="' + o.col + '"' + fo + ' stroke="' + shade(o.col, 0.72) + '" stroke-width="0.35" stroke-linejoin="round"/>';
    }).join('');
    const svg = '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true">' + body + '</svg>';
    ICACHE.set(ck, svg);
    return svg;
  };

  /* Variantes réalistes (modèles détaillés ajoutés par modeles-reels.js), avec un modèle simplifié de secours */
  MODELS.suv = Object.assign({}, MODELS.voiture, { t: 'Voiture SUV' });
  MODELS.porteur = Object.assign({}, MODELS.fourgon, { t: 'Camion porteur' });
  MODELS.camion = Object.assign({}, MODELS.semi, { t: 'Camion', c: 'man' });
  MODELS.piscinebois = Object.assign({}, MODELS.piscine, { t: 'Piscine hors-sol en bois', flat: 0 });
  MODELS.spa = Object.assign({}, MODELS.piscine, { t: 'Spa (jacuzzi)', flat: 0 });
  MODELS.agvfourche = Object.assign({}, MODELS.gerbeur, { t: 'AGV à fourches (chariot autonome)', c: 'rob' });
  MODELS.portiqueroul = Object.assign({}, MODELS.pontroulant, { t: 'Portique roulant sur rails' });

  /* ---------- Inscription dans le catalogue du plan ---------- */
  const PT = AL.PLAN_TYPES, PS = AL.PLAN_STYLE || {};
  const HOUSE = { mob: 1, sal: 1, cha: 1, cui: 1, sdb: 1, ext: 1 };
  /* Modèles réalistes (fichiers GLB) : un modèle simplifié les remplace pendant le chargement */
  AL.addGLB = function (list) {
    list.forEach(function (d) {
      if (!/^[\w-]+\.glb$/.test(d.f || '') || !/^[\w-]+\.webp$/.test(d.iso || '') || !/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(d.top || '')) return;
      const F = MODELS[d.fb] || MODELS.machine;
      const T = MODELS[d.k] = { t: d.t, c: d.c, w: d.w, h: d.h, z: d.z, a: d.a, glb: d.f, fb: d.fb, isoImg: AL.ASSET + d.iso, real: 1, xr: d.xr, fit: d.fit === 'xz' ? 'xz' : '', col: F.col, lev: F.lev, load: F.load, nd: HOUSE[d.c] ? 1 : 0, f: F.f };
      if (AL.vueDessus) AL.vueDessus(d.f, d.top);
      T.top = function (w, h, el) { return '<image href="' + (el && el.fill && AL.dessusPeint ? AL.dessusPeint(d.f, d.top, el.fill) : d.top) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none"/>'; };
      PT[d.k] = { t: T.t, c: T.c, w: T.w, h: T.h, z: T.z, a: T.a, model: 1, nd: T.nd, glb: T.glb, real: 1, xr: T.xr };
      PS[d.k] = [T.col || '#CBD5E1', '#334155'];
    });
  };
  /* Variantes de couleur d'un modèle réaliste (voitures, bennes, gilets) : même forme et mêmes réglages que le modèle de base,
     rangées juste après lui dans le catalogue ; d.base = clé du modèle de base, d.rb = personne (liste des personnes) */
  AL.addTeintes = function (list) {
    const reels = [];
    list.forEach(function (d) {
      const B = MODELS[d.base], P = PT[d.base]; if (!B || !P || MODELS[d.k]) return;
      if (d.rb) AL.addGLB([{ k: d.k, t: d.t, c: B.c, w: B.w, h: B.h, z: B.z, a: B.a, f: d.f, fb: B.fb, iso: d.iso, fit: B.fit, xr: B.xr, top: d.top }]);
      else {
        MODELS[d.k] = Object.assign({}, B, { t: d.t });
        PT[d.k] = Object.assign({}, P, { t: d.t }); PS[d.k] = PS[d.base];
        reels.push({ k: d.k, f: d.f, iso: d.iso, top: d.top, fit: B.fit, w: P.w, h: P.h, z: P.z });
      }
      if (PT[d.k]) PT[d.k].teinte = d.base;
    });
    if (reels.length) AL.addReal(reels);
    /* ordre du catalogue : chaque variante juste après son modèle de base */
    const ks = Object.keys(PT), par = {}, ordre = [];
    ks.forEach(function (k) { const b = PT[k].teinte; if (b && PT[b]) (par[b] = par[b] || []).push(k); });
    ks.forEach(function (k) { const b = PT[k].teinte; if (b && PT[b]) return; ordre.push(k); (par[k] || []).forEach(function (v) { ordre.push(v); }); });
    const sv = ordre.map(function (k) { return [k, PT[k]]; });
    ks.forEach(function (k) { delete PT[k]; });
    sv.forEach(function (q) { PT[q[0]] = q[1]; });
  };
  /* Engins et objets réalistes : modèle 3D détaillé et vue de dessus réaliste ; le modèle simplifié sert pendant le chargement et pour la vue au trait */
  AL.addReal = function (list) {
    const by = {}, okF = function (f) { return /^[\w-]+\.glb$/.test(f || ''); }, okI = function (u) { return /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(u || ''); };
    const r1 = function (v) { return Math.round(v * 10) / 10; };
    list.forEach(function (d) { by[d.k] = d; });
    list.forEach(function (d0) {
      const d = d0.as && by[d0.as] ? Object.assign({}, by[d0.as], d0, { k: d0.k, top: by[d0.as].top, iso: by[d0.as].iso, f: by[d0.as].f }) : d0;
      const T = MODELS[d.k]; if (!T) return;
      /* ensemble de plusieurs engins (train logistique) : posés à la suite le long de l'axe long */
      const parts = d.multi ? d.multi.map(function (k) { const q = by[k]; return q && okF(q.f) && okI(q.top) && q.w ? { f: q.f, top: q.top, l: q.w, d: q.h } : null; }) : [{ f: d.f, top: d.top, l: 1, d: 1 }];
      if (parts.some(function (p) { return !p || !okF(p.f) || !okI(p.top); })) return;
      const pa = d.fit === 'xz' || d.fit === 'u' ? 'xMidYMid meet' : 'none', Lt = parts.reduce(function (a, p) { return a + p.l; }, 0), Dm = Math.max.apply(null, parts.map(function (p) { return p.d; }));
      if (AL.vueDessus) parts.forEach(function (p) { AL.vueDessus(p.f, p.top); });
      const body = function (w, h, col) {
        let x = 0;
        return parts.map(function (p) { const pw = w * p.l / Lt, ph = h * p.d / Dm, o = '<image href="' + (col && AL.dessusPeint ? AL.dessusPeint(p.f, p.top, col) : p.top) + '" x="' + r1(x) + '" y="' + r1((h - ph) / 2) + '" width="' + r1(pw) + '" height="' + r1(ph) + '" preserveAspectRatio="' + pa + '"/>'; x += pw; return o; }).join('');
      };
      T.glb = parts[0].f; T.multi = d.multi ? parts.map(function (p) { return p.f; }) : null; T.ax = 1; T.fit = d.fit || ''; T.charge = d.charge ? 1 : 0;
      if (/^[\w-]+\.webp$/.test(d.iso || '')) T.isoImg = AL.ASSET + d.iso;
      if (d.w > 0 && d.h > 0 && d.z > 0) { T.w = d.w; T.h = d.h; T.z = d.z; }
      T.top = function (w, h, el) {
        if (T.charge && el && el.load === false) return null;
        if (h > w) return '<g transform="translate(' + w + ' 0) rotate(90)">' + body(h, w, el && el.fill) + '</g>';
        return body(w, h, el && el.fill);
      };
      if (d.hide) T.hide = 1;
      const P = PT[d.k];
      if (P) { P.glb = T.glb; P.hide = T.hide; if (!T.charge) P.load = 0; if (d.w > 0 && d.h > 0 && d.z > 0) { P.w = d.w; P.h = d.h; P.z = d.z; } }
    });
  };
  Object.keys(MODELS).forEach(function (k) {
    const T = MODELS[k];
    PT[k] = { t: T.t, c: T.c, w: T.w, h: T.h, z: T.z, a: T.a, n: T.n, model: 1, lev: T.lev, load: T.load, nd: T.nd, flat: T.flat, xr: T.xr, keep: T.keep, rev: T.rev, revs: T.revs, glb: T.glb };
    PS[k] = [T.col || '#CBD5E1', '#334155'];
  });
})();
