/* Atelier BMH — modèles de CV : 30 mises en page originales, 82 modèles
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  const CV = AL.CV, W = CV.W, H = CV.H, teinte = CV.teinte;
  const BL = '#FFFFFF', NO = '#1F2937';
  /* texte clair sur une colonne foncée */
  const NUIT = function (a, fond) { return { tx: '#F3F5F8', mu: '#C3CBD6', a: a, tr: fond, hd: '#FFFFFF', pf: '#FFFFFF', pc: NO, rd: a, pt: '#FFFFFF', en: a, sa: CV.clair(a) ? NO : BL }; };
  function nom(b, x, y, w, o, sep) {
    const D = b.D;
    if (sep) { y = b.t('prenom', D.prenom, x, y, w, Object.assign({ font: b.S.h, bold: true, lh: 1.05 }, o, o.p1)); return b.t('nom', D.nom, x, y, w, Object.assign({ font: b.S.h, bold: true, lh: 1.05 }, o, o.p2)); }
    return b.t('nomc', b.nomc(), x, y, w, Object.assign({ font: b.S.h, bold: true, lh: 1.08 }, o));
  }
  const PAGES = {
    /* 1. Colonne pleine hauteur, portrait rond */
    colonne: function (b, D, S, o) {
      const sw = o.sw || 256, sx = o.d ? W - sw : 0, mx = o.d ? 44 : sw + 36, mw = W - sw - 80;
      b.fond(sx, 0, sw, H, S.s);
      if (o.halo) b.push(AL.mk.shape('ellipse', sx + sw / 2 - 118, -52, 236, 236, { fill: o.halo, stroke: 'none', sw: 0 }), 'fond');
      let y = 46;
      if (!o.sp) { b.photo(sx + (sw - 148) / 2, y, 148, 148, o.m || 'rond', { sw: 5, stroke: o.cad || BL, fond: teinte(S.a, 0.35) }); y += 148 + 30; }
      b.sur(S.sc, function () { b.col(sx + 28, y, sw - 56, o.g || ['contact', 'comp', 'lang', 'int'], { hd: o.hg || 'ligne', contact: o.contact, comp: o.comp || 'barres', lang: o.lang || 'texte', int: o.int, soft: o.soft, gs: 26 }); });
      y = nom(b, mx, 48, mw, { fs: S.nfs || 38, color: S.nc || S.a, caps: S.ncaps });
      y = b.t('titre', D.titre, mx, y + 5, mw, { fs: 17, color: S.mu, ls: o.tls }); b.r(mx, y + 13, 54, 3, S.a2 || S.a);
      b.col(mx, y + 34, mw, o.c || ['profil', 'exp', 'form', 'soft'], { exp: o.exp, form: o.form, soft: o.soft2 || 'pastilles' });
    },
    /* 2. Bandeau en haut, portrait qui déborde */
    bandeau: function (b, D, S, o) {
      b.fond(0, 0, W, 176, S.a); if (S.a2) b.fond(0, 176, W, 7, S.a2);
      const px = o.d ? W - 48 - 138 : 48, tx = o.d ? 48 : 212, tw = W - 48 - 212;
      b.photo(px, 62, 138, 150, 'arrondi', { sw: 5, stroke: S.pap || BL, fond: teinte(S.a, 0.3) });
      let y = nom(b, tx, 48, tw, { fs: S.nfs || 40, color: S.on || BL, caps: S.ncaps });
      b.t('titre', D.titre, tx, y + 6, tw, { fs: 18, color: S.ont || S.a2 || BL });
      const lx = o.d ? 48 + 460 + 34 : 48, cx = o.d ? 48 : 48 + 204 + 34;
      if (o.d) { b.col(48, 214, 460, ['profil', 'exp', 'form'], { exp: o.exp }); b.col(lx, 246, 204, ['contact', 'comp', 'lang', 'int'], { contact: o.contact, comp: o.comp || 'barres', lang: o.lang, int: o.int, gs: 24 }); }
      else { b.col(lx, 246, 204, ['contact', 'comp', 'lang', 'int'], { contact: o.contact, comp: o.comp || 'barres', lang: o.lang, int: o.int, gs: 24 }); b.col(cx, 214, 460, ['profil', 'exp', 'form'], { exp: o.exp }); }
    },
    /* 3. Une colonne, sans photo ni dessin : lisible par les logiciels de recrutement (ATS) */
    ats: function (b, D, S, o) {
      const x = o.x || 60, w = W - 2 * x, al = o.al || 'left';
      let y = nom(b, x, 46, w, { fs: S.nfs || 32, color: S.nc || S.a, align: al, caps: S.ncaps, ls: S.nls });
      y = b.t('titre', D.titre, x, y + 3, w, { fs: 15.5, color: S.mu, align: al }); y = b.ligneContact(x, y + 9, w, { align: al === 'center' ? 'center' : 'left', sansIcone: true, sep: o.sep !== false, gap: 22 });
      if (o.filet) b.r(x, y + 12, w, o.filet, S.a);
      b.col(x, y + (o.filet ? 28 : 24), w, o.c || ['profil', 'exp', 'form', 'comp', 'lang', 'int'], { exp: o.exp, form: o.form, dw: 118, comp: o.comp || 'virgules', lang: o.lang || 'ligne', int: o.int || 'virgules', soft: 'virgules', gs: 19 });
    },
    /* 4. En-tête en biais */
    biais: function (b, D, S, o) {
      b.p('M0 0L1 0L1 0.62L0 1Z', 0, 0, W, 262, S.a); b.p('M0 0L0.34 0L0 1Z', 0, 0, W, 190, S.a2 || teinte(S.a, 0.6), { opacity: 0.55 });
      b.photo(W - 48 - 152, 56, 152, 152, 'rond', { sw: 6, stroke: S.pap || BL, fond: teinte(S.a, 0.28) });
      let y = nom(b, 48, 52, 480, { fs: S.nfs || 42, color: S.on || BL, caps: S.ncaps }, true); b.t('titre', D.titre, 48, y + 7, 480, { fs: 18, color: S.on || BL });
      const y1 = b.col(48, 278, 440, ['profil', 'exp', 'form'], { exp: o.exp });
      b.col(530, 246, 216, ['contact', 'comp', 'lang', 'soft'], { contact: o.contact || 'rond', comp: o.comp || 'points', lang: o.lang, soft: 'puces' }); return y1;
    },
    /* 5. Affiche : nom géant et filets épais */
    affiche: function (b, D, S, o) {
      let fs = S.nfs || 118; const L = W - 96; const f = function () { return Math.max(b.larg(D.prenom, { font: S.h, fs: b.n(fs), caps: 1, bold: S.nb !== false }), b.larg(D.nom, { font: S.h, fs: b.n(fs), caps: 1, bold: S.nb !== false })); };
      while (f() > (o.photo ? L - 170 : L) && fs > 40) fs -= 3;
      let y = nom(b, 48, 34, o.photo ? L - 170 : L, { fs: fs, color: S.nc || S.a, caps: 1, bold: S.nb !== false, lh: 0.95, p2: { color: S.a2 || S.a } }, true);
      if (o.photo) b.photo(W - 48 - 150, 46, 150, Math.max(150, y - 58), 'carre', { fond: S.a2 ? teinte(S.a2, 0.7) : teinte(S.a, 0.3) });
      b.r(48, y + 6, L, 7, S.a); y = b.t('titre', D.titre, 48, y + 24, L, { font: S.h2 || S.f, fs: 20, bold: true, color: S.tx }) + 16;
      const c = (L - 48) / 3; const h1 = b.col(48, y, c, ['contact'], { hd: 'simple', contact: 'texte' }), h2 = b.col(48 + c + 24, y, c * 2 + 24, ['profil'], { hd: 'simple' });
      y = Math.max(h1, h2) + 18; b.r(48, y, L, 2, S.a); y += 18;
      b.col(48 + c + 24, y, c * 2 + 24, ['exp', 'form'], { hd: 'simple', exp: o.exp || 'std' }); b.col(48, y, c, ['comp', 'lang', 'int'], { hd: 'simple', comp: o.comp || 'lignes', lang: 'texte', int: 'lignes' });
    },
    /* 6. Cartes blanches sur fond teinté */
    cartes: function (b, D, S, o) {
      const rad = o.rad == null ? 16 : o.rad, C = S.carte || BL, x = 34, gap = 16, lw = 236, rw = W - 68 - lw - gap; b.fond(0, 0, W, H, S.pap2 || teinte(S.a, 0.12));
      const carte = function (cx, y, w, ids, op, pre) { const at = b.els.length; let yy = y + 20; if (pre) yy = pre(yy); yy = b.col(cx + 20, yy, w - 40, ids, op); b.sous(at, cx, y, w, yy + 20 - y, C, rad); return yy + 20 + gap; };
      const h = 158; b.r(x, 34, W - 68, h, S.a, { radius: rad }); b.photo(x + 24, 34 + 19, 120, 120, o.m || 'rond', { sw: 4, stroke: BL, fond: teinte(S.a, 0.25) });
      let y = nom(b, x + 172, 34 + 34, W - 68 - 200, { fs: S.nfs || 36, color: S.on || BL }); b.t('titre', D.titre, x + 172, y + 4, W - 68 - 200, { fs: 17, color: S.on || BL });
      const y0 = 34 + h + gap; let a = y0, d = y0; const gx = o.d ? x + rw + gap : x, dx = o.d ? x : x + lw + gap;
      a = carte(gx, a, lw, ['contact'], { contact: o.contact }); a = carte(gx, a, lw, ['comp'], { comp: o.comp || 'barres' }); if (D.lang && D.lang.length) a = carte(gx, a, lw, ['lang'], { lang: o.lang || 'deux' }); if (D.int && D.int.length) a = carte(gx, a, lw, ['int'], { int: 'pastilles' });
      if (D.profil) d = carte(dx, d, rw, ['profil'], {}); d = carte(dx, d, rw, ['exp'], { exp: o.exp }); if (D.form && D.form.length) d = carte(dx, d, rw, ['form'], { form: o.form });
    },
    /* 7. Aplats de couleur, portrait carré dans l'angle */
    aplats: function (b, D, S, o) {
      const c = 262; b.fond(c, 0, W - c, 206, S.a); b.fond(0, 206, c, H - 206, S.s); b.fond(0, 0, c, 206, S.a2);
      b.photo(0, 0, c, c, 'carre', { fond: S.a2 }); b.fond(c, 206, W - c, 6, S.a2);
      let y = nom(b, c + 36, 46, W - c - 72, { fs: S.nfs || 40, color: S.on || BL, caps: S.ncaps }, true); b.t('titre', D.titre, c + 36, y + 8, W - c - 72, { fs: 17, color: S.on || BL });
      b.sur(S.sc, function () { b.col(28, c + 28, c - 56, ['contact', 'comp', 'lang', 'int'], { contact: o.contact, comp: o.comp || 'pastilles', lang: o.lang, int: 'virgules', hd: o.hg || 'court', gs: 24 }); });
      b.col(c + 36, 240, W - c - 72, ['profil', 'exp', 'form'], { exp: o.exp });
    },
    /* 8. Élégant : initiales dans un cercle, tout est centré */
    initiales: function (b, D, S, o) {
      const m = W / 2, ini = (D.prenom.charAt(0) + D.nom.charAt(0)).toUpperCase(); if (S.s) b.fond(0, 0, W, 246, S.s);
      if (o.photo) b.photo(m - 48, 36, 96, 96, 'rond', { sw: 2, stroke: S.a }); else { b.o(m - 42, 36, 84, 'none', { stroke: S.a, sw: 1.6 }); b.o(m - 37, 41, 74, 'none', { stroke: S.a, sw: 0.7 }); b.t('ini', ini, m - 42, 36 + 42 - b.n(27) * 0.66, 84, { font: S.h, fs: 27, color: S.a, align: 'center', ls: 2 }); }
      let y = nom(b, 60, o.photo ? 146 : 138, W - 120, { fs: S.nfs || 40, color: S.nc || S.tx, align: 'center', bold: false, ls: S.nls == null ? 3 : S.nls, caps: S.ncaps }); y = b.t('titre', D.titre, 60, y + 2, W - 120, { fs: 15, color: S.a, align: 'center', ls: 2, caps: 1 });
      y = b.ligneContact(48, Math.max(y + 20, S.s ? 262 : 0), W - 96, { sansIcone: o.si, sep: true }) + 20; b.r(60, y, W - 120, 0.9, b.c.tr); y += 20;
      if (D.profil) y = b.t('profil', D.profil, 96, y, W - 192, { align: 'center', italic: true, fs: 13.2 }) + 24;
      const yg = b.col(60, y, 214, ['form', 'comp', 'lang', 'int'], { hd: 'milieu', form: 'bas', comp: 'lignes', lang: 'texte', int: 'lignes', align: 'center' }); b.els.forEach(function (e) { if (e.x === 60 && e.w === 214 && /^(form|comp|lang|int)/.test(e.cv)) e.align = 'center'; });
      const yd = b.col(318, y, W - 60 - 318, ['exp', 'soft'], { hd: 'milieu', exp: o.exp || 'std', soft: 'points-milieu' }); b.r(296, y, 0.9, Math.max(yg, yd) - y, b.c.tr);
    },
    /* 9. Vagues */
    vague: function (b, D, S, o) {
      b.p('M0 0L1 0L1 0.72C0.82 1.02 0.66 0.92 0.48 0.78C0.3 0.64 0.14 0.7 0 0.94Z', 0, 0, W, 268, teinte(S.a, 0.32)); b.p('M0 0L1 0L1 0.62C0.8 0.98 0.62 0.86 0.46 0.7C0.3 0.55 0.12 0.62 0 0.86Z', 0, 0, W, 252, S.a);
      b.p('M0 1L1 1L1 0.35C0.86 0.05 0.7 0.1 0.52 0.42C0.34 0.74 0.16 0.7 0 0.4Z', 0, H - 66, W, 66, teinte(S.a, 0.4));
      const px = o.d ? 52 : W - 52 - 156, tx = o.d ? 240 : 52; b.photo(px, 42, 156, 156, 'rond', { sw: 6, stroke: BL, fond: teinte(S.a, 0.3) });
      let y = nom(b, tx, 46, 480, { fs: S.nfs || 40, color: S.on || BL }); b.t('titre', D.titre, tx, y + 5, 480, { fs: 18, color: S.on || BL });
      b.col(52, 278, 216, ['contact', 'comp', 'lang', 'int'], { contact: o.contact || 'rond', comp: o.comp || 'barres', lang: o.lang || 'deux', int: 'pastilles', gs: 24 }); b.col(304, 278, W - 52 - 304, ['profil', 'exp', 'form'], { exp: o.exp });
      b.mb = 62;
    },
    /* 10. Deux moitiés */
    duo: function (b, D, S, o) {
      const c = 372; b.fond(0, 0, c, H, S.s);
      b.sur(S.sc, function () {
        let y = 48; if (!o.sp) { b.photo(44, 48, 148, 148, o.m || 'arrondi', {}); y = 218; }
        y = nom(b, 44, y, c - 88, { fs: S.nfs || 40, color: S.nc || b.c.hd, caps: S.ncaps }, true); y = b.t('titre', D.titre, 44, y + 7, c - 88, { fs: 17, color: b.c.a }) + 26;
        b.col(44, y, c - 88, ['profil', 'contact', 'comp', 'lang'], { hd: o.hg || 'court', contact: o.contact || 'icone', comp: o.comp || 'barres', nc: o.comp === 'points' ? 1 : 2, lang: o.lang || 'ligne', gs: 26 });
      });
      b.col(c + 40, 52, W - c - 84, ['exp', 'form', 'soft', 'int'], { hd: o.hg || 'court', exp: o.exp || 'bas', soft: 'pastilles', int: 'virgules', gs: 26 });
    },
    /* 11. Dates à gauche, esprit universitaire */
    academique: function (b, D, S, o) {
      const x = 62, w = W - 124; let y = nom(b, x, 48, w, { fs: S.nfs || 36, color: S.nc || S.a, bold: S.nb !== false, align: o.al }); y = b.t('titre', D.titre, x, y + 2, w, { fs: 16.5, italic: true, color: S.mu, align: o.al });
      y = b.ligneContact(x, y + 10, w, { align: o.al === 'center' ? 'center' : 'left', sansIcone: true, sep: true, gap: 22 }); b.r(x, y + 12, w, 2.2, S.a); b.r(x, y + 16.4, w, 0.8, S.a);
      b.col(x, y + 34, w, ['profil', 'form', 'exp', 'comp', 'lang', 'int'], { exp: 'dates', form: 'dates', dw: 134, comp: 'deux', lang: 'ligne', int: 'virgules', gs: 20 });
    },
    /* 12. Page encadrée */
    cadre: function (b, D, S, o) {
      const g = 24; b.r(g, g, W - 2 * g, H - 2 * g, 'none', { stroke: S.a, sw: 1.4 }, 'fond'); if (o.dbl) b.r(g + 6, g + 6, W - 2 * g - 12, H - 2 * g - 12, 'none', { stroke: S.a, sw: 0.7 }, 'fond');
      const f = { font: S.h, fs: b.n(S.nfs || 40), bold: S.nb !== false, caps: S.ncaps, ls: S.nls || 0 }, lw = Math.min(W - 140, b.larg(b.nomc(), f) + 56); b.r(W / 2 - lw / 2, g - 14, lw, b.n(S.nfs || 40) * 1.2, S.pap || BL, null, 'fond');
      let y = nom(b, W / 2 - lw / 2, 20, lw, { fs: S.nfs || 40, color: S.nc || S.a, align: 'center', caps: S.ncaps, bold: S.nb !== false, ls: S.nls }); y = b.t('titre', D.titre, 80, y + 6, W - 160, { fs: 16, color: S.mu, align: 'center' }); y = b.ligneContact(60, y + 12, W - 120, {}) + 24;
      if (o.photo) { b.photo(60, y, 128, 128, 'carre', { sw: 1.4, stroke: S.a }); const yp = b.col(214, y, W - 274, ['profil'], { hd: o.hg || 'trait' }); y = Math.max(y + 128, yp) + 24; } else if (D.profil) y = b.t('profil', D.profil, 92, y, W - 184, { align: 'center' }) + 24;
      b.col(60, y, 200, ['form', 'comp', 'lang', 'int'], { hd: o.hg || 'trait', form: 'bas', comp: o.comp || 'puces', lang: 'texte', int: 'puces' }); b.col(294, y, W - 60 - 294, ['exp', 'soft'], { hd: o.hg || 'trait', exp: o.exp || 'std', soft: 'pastilles' }); b.mb = 46;
    },
    /* 13. Page foncée */
    nuit: function (b, D, S, o) {
      b.fond(0, 0, W, H, S.pap2); b.fond(0, 0, 10, H, S.a); const x = 50; b.photo(x, 48, 134, 134, o.m || 'arrondi', { fond: teinte(S.a, 0.5) });
      let y = nom(b, x + 162, 54, W - x - 162 - 48, { fs: S.nfs || 44, color: BL, caps: S.ncaps }); y = b.t('titre', D.titre, x + 162, y + 4, W - x - 210, { fs: 18, color: S.a }); b.ligneContact(x + 162, Math.max(y + 14, 142), W - x - 210, { align: 'left', cles: ['tel', 'mail', 'ville'], gap: 16 });
      b.fond(x - 14, 206, 248, H - 206 - 36, S.s, { radius: 14 }); b.c.pf = CV.melange(S.s, '#FFFFFF', 0.14); b.c.pc = '#FFFFFF'; b.col(x + 8, 230, 204, ['profil', 'comp', 'lang', 'int'], { comp: o.comp || 'barres', lang: o.lang || 'texte', int: 'pastilles', hd: o.hg || 'court' }); b.col(x + 264, 214, W - x - 264 - 48, ['exp', 'form', 'soft'], { exp: o.exp || 'frise', soft: 'virgules', hd: o.hg || 'court' });
      b.mb = 48;
    },
    /* 14. Étudiant : formes rondes et pastilles */
    bulles: function (b, D, S, o) {
      const f = [S.a, S.a2, S.a3]; [[-70, -80, 250, 0, 1], [150, -46, 96, 1, 1], [W - 118, -58, 190, 2, 1], [W - 60, 132, 84, 0, 0.85], [-46, H - 116, 150, 2, 1], [W - 92, H - 92, 150, 1, 1]].forEach(function (q) { b.push(AL.mk.shape('ellipse', q[0], q[1], q[2], q[2], { fill: f[q[3]], stroke: 'none', sw: 0, opacity: q[4] }), 'fond'); });
      b.photo(56, 58, 142, 142, 'rond', { sw: 6, stroke: BL, fond: teinte(S.a, 0.35) }); let y = nom(b, 226, 66, 420, { fs: S.nfs || 40, color: S.nc || S.tx }); y = b.t('titre', D.titre, 226, y + 3, 420, { fs: 18, bold: true, color: S.a }); if (D.profil) y = b.t('profil', D.profil, 226, y + 10, W - 226 - 84, {});
      y = Math.max(224, y + 26); b.col(56, y, 222, ['contact', 'comp', 'lang', 'int'], { contact: 'rond', comp: 'pastilles', lang: o.lang || 'points', int: 'puces', hd: 'pilule', gs: 24 }); b.col(318, y, W - 56 - 318, o.c || ['form', 'exp', 'soft'], { exp: o.exp || 'carte', form: o.form || 'bas', soft: 'pastilles', hd: 'pilule' }); b.mb = 50;
    },
    /* 15. Portrait dans une arche */
    arche: function (b, D, S, o) {
      const c = 288; b.fond(0, 0, W, H, S.pap2 || BL); b.p('M0 1L0 0.24C0 0.08 0.22 0 0.5 0C0.78 0 1 0.08 1 0.24L1 1Z', 40, 40, c - 40, H - 40, S.s); b.photo(74, 76, c - 108, 234, 'arche', { fond: teinte(S.a, 0.35) });
      b.sur(S.sc || {}, function () { b.col(68, 336, c - 96, ['contact', 'comp', 'lang', 'int'], { contact: o.contact || 'icone', comp: o.comp || 'lignes', lang: 'texte', int: 'lignes', hd: 'simple', gs: 24 }); });
      const x = c + 38, w = W - x - 46; let y = nom(b, x, 58, w, { fs: S.nfs || 52, color: S.nc || S.tx, bold: !!S.nb, lh: 0.98 }, true); y = b.t('titre', D.titre, x, y + 10, w, { fs: 14.5, color: S.a, caps: 1, ls: 2.4 }); b.r(x, y + 14, w, 1, b.c.tr); b.col(x, y + 34, w, ['profil', 'exp', 'form'], { exp: o.exp });
    },
    /* 16. Infographie : pictogrammes, anneaux et jauges */
    infographie: function (b, D, S, o) {
      b.fond(0, 0, W, 150, S.a); b.push(AL.mk.shape('ellipse', 38, 34, 184, 184, { fill: S.pap || BL, stroke: 'none', sw: 0 }), 'fond'); b.photo(48, 44, 164, 164, 'rond', { fond: teinte(S.a, 0.3), sw: 5, stroke: S.a2 });
      let y = nom(b, 244, 36, W - 292, { fs: S.nfs || 38, color: S.on || BL }); b.t('titre', D.titre, 244, y + 3, W - 292, { fs: 18, color: S.on || BL }); b.ligneContact(244, 168, W - 292, { align: 'left', gap: 16 });
      if (D.profil) y = b.t('profil', D.profil, 48, 236, W - 96, {}); y += 26; const g = 250; b.col(48, y, g, ['comp', 'lang', 'soft', 'int'], { comp: 'barres', bh: 9, lang: 'anneaux', soft: 'coches', int: 'pastilles', hd: 'icone', gs: 26 }); b.col(48 + g + 38, y, W - 96 - g - 38, ['exp', 'form'], { exp: 'frise', form: 'frise', hd: 'icone', gs: 26 });
    },
    /* 17. Nom à la verticale */
    vertical: function (b, D, S, o) {
      const c = 104, x0 = o.d ? W - c : 0; b.fond(x0, 0, c, H, S.a); const f = { font: S.h, fs: S.nfs || 58, caps: 1, bold: S.nb !== false, ls: 3 }; let fs = f.fs; while (b.larg(b.nomc(), Object.assign({}, f, { fs: b.n(fs) })) > H - 130 && fs > 24) fs -= 2;
      const L = H - 90, h = b.n(fs) * 1.1; b.t('nomc', b.nomc(), x0 + c / 2 - L / 2, H / 2 - h / 2, L, Object.assign({}, f, { fs: fs, color: S.on || BL, align: 'center', lh: 1.1, rot: o.d ? 90 : 270 })); b.bas = 0;
      const x = o.d ? 48 : c + 40, w = W - c - 88; let y = 48; const pw = 122; b.photo(x, y, pw, pw, o.m || 'carre', { fond: teinte(S.a, 0.3) });
      y = b.t('titre', D.titre, x + pw + 24, y, w - pw - 24, { font: S.h2 || S.h, fs: 25, bold: true, color: S.hdc || S.a, lh: 1.1 }); if (D.profil) y = b.t('profil', D.profil, x + pw + 24, y + 9, w - pw - 24, {}); y = Math.max(y, 48 + pw) + 24;
      const g = 196; b.col(x, y, g, ['contact', 'comp', 'lang', 'int'], { contact: o.contact || 'gras', comp: o.comp || 'points', lang: 'texte', int: 'puces', gs: 24 }); b.col(x + g + 34, y, w - g - 34, ['exp', 'form', 'soft'], { exp: o.exp, soft: 'virgules' });
    },
    /* 18. Magazine : grande initiale en filigrane */
    magazine: function (b, D, S, o) {
      const c = D.prenom.charAt(0).toUpperCase(); if (S.pap2) b.fond(0, 0, W, H, S.pap2); b.t('ini', c, W - 270, -34, 250, { font: S.h, fs: 230, bold: true, color: teinte(S.a, 0.16), align: 'right', lh: 1.1 }); b.els[b.els.length - 1].cv = 'ini'; b.bas = 0;
      let y = nom(b, 56, 60, 560, { fs: S.nfs || 58, color: S.nc || S.tx, bold: S.nb !== false, lh: 1 }, true); y = b.t('titre', D.titre, 58, y + 10, 520, { fs: 19, italic: true, color: S.a, font: S.h }) + 16; b.r(56, y, 90, 4, S.a); y += 26;
      const g = 210; let yg = y; if (o.photo) { b.photo(56, y, g, 200, 'carre', { fond: teinte(S.a, 0.3) }); yg = y + 200 + 24; } b.col(56, yg, g, ['contact', 'comp', 'lang', 'int'], { contact: 'texte', comp: o.comp || 'lignes', lang: 'texte', int: 'lignes', hd: o.hg || 'simple', gs: 24 });
      if (D.profil) y = b.t('profil', D.profil, 56 + g + 40, y - 4, W - 112 - g - 40, { font: S.nb === false ? S.f : S.h, fs: S.nb === false ? 14 : 16, lh: 1.4, color: S.nc || S.tx }) + 26; b.col(56 + g + 40, y, W - 112 - g - 40, ['exp', 'form'], { exp: o.exp, hd: o.hg || 'simple' });
    },
    /* 19. Signature : prénom en écriture, filets fins */
    signature: function (b, D, S, o) {
      if (S.s) b.fond(0, 0, 268, H, S.s); const x = 40, sw = 196; b.photo(x + 8, 50, 180, 214, 'goutte', { fond: teinte(S.a, 0.35) }); b.col(x, 296, sw, ['contact', 'comp', 'lang', 'int'], { contact: 'icone', comp: o.comp || 'puces', lang: 'texte', int: 'puces', hd: 'milieu', gs: 24 });
      const mx = 304, mw = W - mx - 46; let y = b.t('prenom', D.prenom, mx, 42, mw, { font: S.h2, fs: S.nfs || 66, color: S.a, bold: true, lh: 1 }); y = b.t('nom', D.nom, mx + 4, y - 4, mw - 4, { font: S.h, fs: 30, color: S.nc || S.tx, caps: 1, ls: 5, lh: 1.1 }); y = b.t('titre', D.titre, mx + 4, y + 5, mw - 4, { fs: 16, color: S.mu }); b.r(mx + 4, y + 14, mw - 4, 1, b.c.tr); b.col(mx + 4, y + 34, mw - 4, ['profil', 'exp', 'form', 'soft'], { exp: o.exp, soft: 'pastilles' });
    },
    /* 20. Tuiles de couleurs */
    tuiles: function (b, D, S, o) {
      const g = 12, x = 30, rad = 20, T = W - 60, a = 206, mw = T - a - g; b.fond(0, 0, W, H, S.pap2 || BL);
      const tuile = function (cx, y, w, coul, tx, ids, op, hmin) { const at = b.els.length; let yy = y; b.sur(tx, function () { yy = b.col(cx + 18, y + 18, w - 36, ids, op) + 18; }); yy = Math.max(yy, y + (hmin || 0)); b.sous(at, cx, y, w, yy - y, coul, rad); return yy + g; };
      const F1 = { tx: S.on1 || BL, mu: S.on1 || BL, a: S.on1 || BL, hd: S.on1 || BL, tr: S.a, pt: S.on1 || BL, en: S.on1 || BL, rd: S.on1 || BL, sa: S.a, br: S.on1 || BL }, F2 = { tx: NO, mu: '#4B5563', a: S.a, hd: NO };
      b.photo(x, 30, a, 196, 'arrondi', { fond: S.a3 }); b.r(x + a + g, 30, mw, 196, S.a, { radius: rad }); let y = nom(b, x + a + g + 26, 62, mw - 52, { fs: S.nfs || 46, color: S.on1 || BL }, true); b.t('titre', D.titre, x + a + g + 26, y + 8, mw - 52, { fs: 18, color: S.on1 || BL });
      const y0 = 30 + 196 + g; let l = y0, d = y0; const Fc = Object.assign({}, F2, { tr: '#FFFFFF' });
      l = tuile(x, l, a, S.a2, Fc, ['contact'], { hd: 'simple', contact: 'texte' }); l = tuile(x, l, a, S.a3, Fc, ['comp'], { hd: 'simple', comp: 'barres' }); if (D.lang && D.lang.length) l = tuile(x, l, a, S.a, F1, ['lang'], { hd: 'simple', lang: 'texte' }); if (D.int && D.int.length) l = tuile(x, l, a, S.a2, Fc, ['int'], { hd: 'simple', int: 'lignes' });
      if (D.profil) d = tuile(x + a + g, d, mw, S.a3, Fc, ['profil'], { hd: 'simple' }); d = tuile(x + a + g, d, mw, S.carte || BL, F2, ['exp'], { hd: 'simple', exp: o.exp || 'std' }); if (D.form && D.form.length) tuile(x + a + g, d, mw, S.a2, Fc, ['form'], { hd: 'simple', form: 'std' }); b.mb = 26;
    },
    /* 21. Grande photo dans l'angle, colonne teintée dessous */
    portrait: function (b, D, S, o) {
      const c = o.c || 286, hp = o.hp || 346, xl = o.d ? W - c : 0, mx = o.d ? 48 : c + 42, mw = W - c - 42 - 48;
      b.fond(xl, 0, c, H, S.s); b.photo(xl, 0, c, hp, 'carre', {}); if (S.a2) b.fond(xl, hp, c, 6, S.a2);
      b.sur(S.sc || {}, function () { b.col(xl + 32, hp + 36, c - 60, o.g || ['contact', 'comp', 'lang', 'int'], { hd: o.hg || 'simple', contact: o.contact || 'icone', comp: o.comp || 'lignes', lang: o.lang || 'deux', int: 'virgules', gs: 28 }); });
      let y = nom(b, mx, 58, mw, { fs: S.nfs || 58, color: S.nc || S.tx, bold: S.nb !== false, caps: S.ncaps, ls: S.nls, lh: 1.02 }, true);
      y = b.t('titre', D.titre, mx, y + 12, mw, { fs: S.tfs || 16, color: S.en || S.a, caps: S.tcaps === 0 ? 0 : 1, ls: S.tcaps === 0 ? 0 : 2 }); b.r(mx, y + 16, 46, 3, S.a);
      b.col(mx, y + 42, mw, o.m2 || ['profil', 'exp', 'form'], { exp: o.exp, form: o.form });
    },
    /* 22. Quart de cercle dans l'angle, la photo au milieu */
    quart: function (b, D, S, o) {
      const R1 = 348, R2 = 392; b.o(W - R2, -R2, R2 * 2, S.a2 || teinte(S.a, 0.24), null, 'fond'); b.o(W - R1, -R1, R1 * 2, S.a, null, 'fond'); b.bas = 0;
      b.photo(W - 44 - 214, 40, 214, 214, 'rond', { sw: 7, stroke: S.pap || BL });
      let y = nom(b, 52, 62, 380, { fs: S.nfs || 56, color: S.nc || S.tx, lh: 1.02, bold: S.nb !== false }, true); y = b.t('titre', D.titre, 52, y + 10, 350, { fs: 19, bold: true, color: S.en || S.a });
      if (D.profil) y = b.t('profil', D.profil, 52, y + 16, 366, {}); y = Math.max(y + 34, 300);
      const yg = Math.max(y, 316); b.col(52, y, 420, ['exp', 'form'], { exp: o.exp, form: o.form }); b.col(520, 428, W - 520 - 48, ['contact', 'comp', 'lang', 'int'], { contact: o.contact || 'icone', comp: o.comp || 'pastilles', lang: 'deux', int: 'virgules' }); return yg;
    },
    /* 23. Éditorial : nom sur toute la largeur, photo haute */
    editorial: function (b, D, S, o) {
      const x = 50, L = W - 100, f = { font: S.h, caps: S.ncaps, bold: S.nb !== false, ls: S.nls || 0 }; let fs = 120; if (S.pap2) b.fond(0, 0, W, H, S.pap2);
      while (b.larg(b.nomc(), Object.assign({}, f, { fs: b.n(fs) })) > L - 4 && fs > 34) fs -= 1; const kk = b.k / Math.min(b.k, 1.05);
      let y = nom(b, x, 34, L + 6, { fs: fs * kk, color: S.nc || S.tx, bold: f.bold, caps: S.ncaps, ls: S.nls, lh: 1.08 }); b.r(x, y + 6, L, 2, S.tx); y = b.t('titre', D.titre, x, y + 18, L, { fs: 15.5, color: S.en || S.a, caps: 1, ls: 3 }) + 24;
      const g = 214, gx = x + g + 38, mw = W - gx - 50; b.photo(x, y, g, 262, o.m || 'carre', {}); let yp = y;
      if (D.profil) yp = b.t('profil', D.profil, gx, y - 5, mw, { font: S.pf || S.h, fs: S.pfs || 19, lh: 1.42, color: S.tx, italic: !!S.pi }) + 20;
      b.r(gx, yp, mw, 1, b.c.tr); yp = b.col(gx, yp + 16, mw, ['contact'], { sansTitre: ['contact'], contact: 'icone' }); y = Math.max(y + 262, yp) + 32;
      b.r(x, y, L, 1, b.c.tr); y += 24; b.col(x, y, g, ['comp', 'lang', 'int'], { hd: 'simple', comp: o.comp || 'lignes', lang: 'deux', int: 'lignes', gs: 26 }); b.col(gx, y, mw, ['exp', 'form'], { hd: 'simple', exp: o.exp, form: o.form, gs: 26 });
    },
    /* 24. Carte de couleur en tête, feuille arrondie dessous */
    carte: function (b, D, S, o) {
      const m = 28, rad = 28; b.fond(0, 0, W, H, S.pap2); b.r(m, m, W - 2 * m, 226, S.a, { radius: rad }, 'fond'); b.r(m, 270, W - 2 * m, H - 270 - m, S.carte || BL, { radius: rad }, 'fond');
      const px = o.d ? W - m - 28 - 170 : m + 28, tx = o.d ? m + 34 : m + 28 + 170 + 32, tw = W - 2 * m - 170 - 98; b.photo(px, m + 28, 170, 170, 'arrondi', { sw: 0 });
      let y = nom(b, tx, m + 42, tw, { fs: S.nfs || 50, color: S.on || BL, lh: 1.04, bold: S.nb !== false }, !o.un); b.t('titre', D.titre, tx, y + 10, tw, { fs: 18, color: S.ont || S.on || BL });
      const g = 214, gx = o.d ? W - m - 32 - g : m + 32, mx = o.d ? m + 34 : m + 32 + g + 38, mw = W - 2 * m - g - 38 - 66; b.col(gx, 304, g, ['contact', 'comp', 'lang', 'int'], { contact: o.contact || 'rond', comp: o.comp || 'pastilles', lang: 'deux', int: 'virgules', gs: 26 }); b.col(mx, 304, mw, ['profil', 'exp', 'form'], { exp: o.exp, form: o.form, gs: 26 }); b.mb = 56;
    },
    /* 25. Galet : forme souple derrière la photo */
    galet: function (b, D, S, o) {
      if (S.pap2) b.fond(0, 0, W, H, S.pap2);
      b.p('M0.12 0C0.02 0.22 0.1 0.4 0.24 0.55C0.34 0.68 0.3 0.86 0.5 0.96C0.7 1.05 0.86 0.9 1 0.8L1 0Z', W - 392, 0, 392, 372, S.s); b.p('M0 0.3C0.2 0.02 0.5 0.1 0.62 0.32C0.74 0.54 1 0.6 0.96 1L0 1Z', 0, H - 170, 250, 170, S.s);
      b.photo(W - 58 - 226, 50, 226, 256, 'goutte', {});
      let y = nom(b, 54, 66, 390, { fs: S.nfs || 62, color: S.nc || S.tx, bold: S.nb !== false, lh: 1 }, true); y = b.t('titre', D.titre, 54, y + 12, 380, { fs: 18.5, color: S.en || S.a, italic: !!S.ti }); if (D.profil) y = b.t('profil', D.profil, 54, y + 16, 372, {}); y = Math.max(y + 32, 318);
      b.col(54, y, 412, ['exp', 'form'], { exp: o.exp, form: o.form, gs: 26 }); b.col(520, 404, W - 520 - 52, ['contact', 'comp', 'lang', 'int'], { contact: o.contact || 'icone', comp: o.comp || 'lignes', lang: 'deux', int: 'virgules', gs: 26 });
    },
    /* 26. Minimal : titres en marge, filets fins, une seule couleur */
    minimal: function (b, D, S, o) {
      const x = 54, L = W - 108, lw = 152, cx = x + lw + 26, cw = L - lw - 26; if (S.pap2) b.fond(0, 0, W, H, S.pap2);
      const pw = o.sp ? 0 : 132; if (pw) b.photo(W - 54 - pw, 46, pw, pw, o.m || 'rond', {});
      let y = nom(b, x, 54, L - pw - 24, { fs: S.nfs || 46, color: S.nc || S.tx, bold: S.nb !== false, caps: S.ncaps, ls: S.nls, lh: 1.06 }, o.deux); y = b.t('titre', D.titre, x, y + 6, L - pw - 24, { fs: 17, color: S.en || S.a }); y = b.ligneContact(x, y + 14, L - (pw ? pw + 24 : 0), { align: 'left', gap: 18, sansIcone: o.si }); y = Math.max(y, pw ? 46 + pw : 0) + 30;
      ['profil', 'exp', 'form', 'comp', 'lang', 'int'].forEach(function (id) {
        if (id === 'profil' ? !D.profil : !(D[id] && D[id].length)) return;
        b.r(x, y, L, 1, b.c.tr); y += b.e(17); b.t('t.' + id, D.ti[id], x, y, lw, { font: S.h, fs: S.hfs || 14.5, bold: S.hb !== false, color: b.c.hd, caps: S.hc === false ? 0 : 1, ls: S.hls == null ? 1.2 : S.hls });
        y = CV.rub[id](b, cx, y, cw, { exp: o.exp, form: o.form, comp: o.comp || 'deux', lang: 'ligne', int: 'virgules' }) + b.e(19);
      });
    },
    /* 27. Bloc de couleur et photo côte à côte, grandes lettres */
    suisse: function (b, D, S, o) {
      const h = 306, pw = 292, px = o.d ? 0 : W - pw, tx = o.d ? pw + 40 : 48, tw = W - pw - 84; b.fond(0, 0, W, h, S.a); b.photo(px, 0, pw, h, 'carre', {}); if (S.a2) b.fond(o.d ? pw : 0, h - 10, W - pw, 10, S.a2);
      let fs = S.nfs || 84; const f = function () { return Math.max(b.larg(D.prenom, { font: S.h, fs: fs * 1.05, bold: S.nb !== false, caps: S.ncaps }), b.larg(D.nom, { font: S.h, fs: fs * 1.05, bold: S.nb !== false, caps: S.ncaps })); }; while (f() > tw && fs > 36) fs -= 2;
      let y = nom(b, tx, 52, tw, { fs: fs, color: S.on || BL, lh: 0.98, bold: S.nb !== false, caps: S.ncaps }, true); b.t('titre', D.titre, tx + 2, Math.max(y + 14, h - 78), tw, { fs: 19, color: S.ont || S.on || BL });
      const g = 206, gx = o.d ? W - 48 - g : 48, mx = o.d ? 48 : 48 + g + 40, mw = W - 96 - g - 40; b.col(gx, h + 38, g, ['contact', 'comp', 'lang', 'int'], { contact: o.contact || 'texte', comp: o.comp || 'lignes', lang: 'deux', int: 'virgules', gs: 28 }); b.col(mx, h + 38, mw, ['profil', 'exp', 'form'], { exp: o.exp, form: o.form, gs: 28 });
    },
    /* 28. Médaillon : photo ronde à cheval sur le bandeau, tout est centré */
    medaillon: function (b, D, S, o) {
      const m = W / 2; b.fond(0, 0, W, 158, S.s); if (S.a2) b.fond(0, 158, W, 4, S.a2); b.photo(m - 98, 44, 196, 196, 'rond', { sw: 8, stroke: S.pap || BL });
      let y = nom(b, 50, 256, W - 100, { fs: S.nfs || 50, color: S.nc || S.tx, align: 'center', bold: S.nb !== false, caps: S.ncaps, ls: S.nls, lh: 1.06 }); y = b.t('titre', D.titre, 60, y + 4, W - 120, { fs: 15.5, color: S.en || S.a, align: 'center', caps: 1, ls: 2.4 }); y = b.ligneContact(50, y + 16, W - 100, { gap: 20 }) + 22;
      if (D.profil) y = b.t('profil', D.profil, 110, y, W - 220, { align: 'center', fs: 13.4, italic: !!S.pi }) + 28;
      const g = 206; b.r(54 + g + 24, y, 1, 10, b.c.tr, null, 'deco'); const f = b.els[b.els.length - 1], a = b.col(54, y, g, ['form', 'comp', 'lang', 'int'], { form: 'bas', comp: o.comp || 'lignes', lang: 'deux', int: 'virgules' }), d = b.col(54 + g + 48, y, W - 108 - g - 48, ['exp', 'soft'], { exp: o.exp, soft: 'pastilles' }); f.h = Math.max(a, d) - y;
    },
    /* 29. Photo décalée sur un aplat, dates en grand */
    decale: function (b, D, S, o) {
      if (S.pap2) b.fond(0, 0, W, H, S.pap2); const pw = 196, ph = 236, px = W - 52 - pw; b.r(px + 18, 28, pw + 34 + 16, ph + 6, S.s, null, 'fond'); b.photo(px, 48, pw, ph, 'carre', {});
      b.r(52, 60, 58, 6, S.a); let y = nom(b, 52, 82, px - 80, { fs: S.nfs || 58, color: S.nc || S.tx, bold: S.nb !== false, lh: 1.02 }, true); y = b.t('titre', D.titre, 52, y + 10, px - 90, { fs: 19, color: S.en || S.a, bold: true }); y = Math.max(y, 48 + ph) + 26;
      y = b.ligneContact(52, y, W - 104, { align: 'left', gap: 22 }) + 18; b.r(52, y, W - 104, 1, b.c.tr); y += 24; if (D.profil) y = b.t('profil', D.profil, 52, y, W - 104, { fs: 13.6 }) + 28;
      y = b.col(52, y, W - 104, ['exp', 'form'], { exp: 'dates', form: 'dates', dw: 176 }) + b.e(24); const g = (W - 104 - 44) / 2; b.col(52, y, g, ['comp'], { comp: o.comp || 'pastilles' }); b.col(52 + g + 44, y, g, ['lang'], { lang: 'ligne' });
    },
    /* 30. Affiche étudiante : arcs, photo ronde, surligneur */
    pop: function (b, D, S, o) {
      if (S.pap2) b.fond(0, 0, W, H, S.pap2); b.o(-96, -96, 420, S.a2, null, 'fond'); b.o(W - 90, H - 260, 190, S.a3, null, 'fond'); b.bas = 0;
      b.photo(46, 46, 212, 212, 'rond', { sw: 0 }); b.o(226, 206, 46, S.a, null, 'fond'); b.bas = 0;
      let y = nom(b, 344, 62, W - 344 - 44, { fs: S.nfs || 62, color: S.nc || S.tx, lh: 1, bold: S.nb !== false }, true); y = b.t('titre', D.titre, 344, y + 12, W - 388, { fs: 19, bold: true, color: S.en || S.a }); if (D.profil) y = b.t('profil', D.profil, 344, y + 12, W - 344 - 50, {});
      y = Math.max(y + 34, 344); b.col(52, y, 238, ['contact', 'comp', 'lang', 'int'], { contact: 'rond', comp: o.comp || 'pastilles', lang: o.lang || 'points', int: 'virgules', gs: 26 }); b.col(344, y, W - 344 - 56, o.c || ['form', 'exp'], { exp: o.exp || 'bas', form: 'bas', gs: 26 });
    }
  };

  /* ---------- Catalogue : clé, nom, mise en page, contenu, rubriques de la galerie, style, réglages ---------- */
  const C = CV.CATS = [['tous', 'Tous'], ['photo', 'Avec photo'], ['sans', 'Sans photo'], ['ats', 'ATS'], ['simple', 'Simple'], ['moderne', 'Moderne'], ['pro', 'Professionnel'], ['creatif', 'Créatif'], ['elegant', 'Élégant'], ['etudiant', 'Étudiant']];
  const M = [
    ['por-sable', 'Portrait sable', 'portrait', 'clara', 'photo elegant', { a: '#A9825A', en: '#8C6640', s: '#F1E8DD', tx: '#2F2A26', sc: { a: '#9A7350', tr: '#DCCBB8', hd: '#4A3A2D' }, h: 'Playfair Display', f: 'Lato', nb: false, hc: false, hls: 0, hfs: 20, hd: 'ligne' }, {}],
    ['qua-marine', 'Quart de cercle marine', 'quart', 'ines', 'photo pro moderne', { a: '#1F3A5F', a2: '#F0B45A', en: '#B27414', hdc: '#1F3A5F', tx: '#1E2A38', h: 'Poppins', f: 'DM Sans', hc: false, hls: 0, hfs: 18, hd: 'court' }, {}],
    ['edi-noir', 'Éditorial noir', 'editorial', 'sofia', 'photo elegant creatif', { a: '#B4552F', tx: '#1C1A19', h: 'Playfair Display', f: 'Lato', nb: false, hc: false, hls: 0, hfs: 19 }, {}],
    ['car-sauge', 'Carte sauge', 'carte', 'mathieu', 'photo moderne', { a: '#3F5D4C', pap2: '#E7EDE6', tx: '#25312B', ont: '#D5E3D3', h: 'DM Sans', f: 'DM Sans', hc: false, hls: 0, hfs: 18, hd: 'simple' }, {}],
    ['por-nuit', 'Portrait nuit', 'portrait', 'yann', 'photo pro', { a: '#D9A441', en: '#8F6413', s: '#1E2B3C', sc: NUIT('#E9BC62', '#3C4C62'), hdc: '#1E2B3C', tx: '#1F2A37', h: 'Montserrat', f: 'Lato', nfs: 52, hc: false, hls: 0, hfs: 17.5, hd: 'court' }, { d: 1, comp: 'points' }],
    ['gal-rose', 'Galet rosé', 'galet', 'helene', 'photo elegant', { a: '#B0665A', s: '#F3DFD8', tx: '#33272A', h: 'Cormorant Garamond', f: 'Lato', nfs: 70, hc: false, hls: 0, hfs: 24, hd: 'simple' }, {}],
    ['sui-rouge', 'Grandes lettres rouge', 'suisse', 'hugo', 'photo creatif moderne', { a: '#D6432F', tx: '#1E1E1E', h: 'DM Sans', f: 'DM Sans', hc: false, hls: 0, hfs: 19, hd: 'simple', hdc: '#1E1E1E', en: '#B8321F' }, {}],
    ['med-vert', 'Médaillon olivier', 'medaillon', 'amina', 'photo elegant simple', { a: '#7C8A5B', en: '#5E6B40', s: '#E6EADB', tx: '#2C3126', h: 'Cormorant Garamond', f: 'Lato', nfs: 58, nb: false, hfs: 17, hls: 2.4, hd: 'ligne' }, {}],
    ['qua-terre', 'Quart de cercle terre', 'quart', 'sofia', 'photo creatif', { a: '#B5573C', a2: '#EBC7A8', en: '#A3492F', hdc: '#7C3521', tx: '#33251F', pf: '#F3DDD0', h: 'Playfair Display', f: 'Lato', hc: false, hls: 0, hfs: 20, hd: 'simple' }, {}],
    ['dec-ocre', 'Décalé ocre', 'decale', 'yann', 'photo pro moderne', { a: '#C98A2B', en: '#946012', s: '#F6E7C8', tx: '#24292F', h: 'Montserrat', f: 'Lato', hc: false, hls: 0, hfs: 18, hd: 'simple' }, {}],
    ['min-encre', 'Minimal encre', 'minimal', 'thomas', 'photo simple pro', { a: '#2F5D8A', tx: '#1F2933', tr: '#D5DBE1', h: 'DM Sans', f: 'DM Sans', hc: false, hls: 0, hfs: 15.5 }, {}],
    ['pop-corail', 'Pop corail', 'pop', 'lea', 'photo etudiant creatif', { a: '#F0694F', a2: '#FFD166', a3: '#8ED1C6', en: '#C8452C', hdc: '#2B2B33', tx: '#2B2B33', su: '#FFE3A3', pf: '#FFE9BD', h: 'Poppins', f: 'Nunito', hc: false, hls: 0, hfs: 18, hd: 'surligne' }, {}],
    ['til-menthe', 'Tuiles menthe', 'tuiles', 'mathieu', 'photo creatif moderne', { a: '#17594A', a2: '#F6D98B', a3: '#CDE8DC', pap2: '#F6F4EE', h: 'Poppins', f: 'DM Sans', hc: false, hls: 0, hfs: 16 }, {}],
    ['por-sauge', 'Portrait sauge', 'portrait', 'amina', 'photo simple', { a: '#5F8069', en: '#4C6C56', s: '#DFE8DF', sc: { a: '#4C6C56', tr: '#BCCDBE', hd: '#2F4437' }, tx: '#26332B', h: 'Poppins', f: 'DM Sans', nfs: 50, hc: false, hls: 0, hfs: 17, hd: 'simple' }, { exp: 'frise' }],
    ['car-nuit', 'Carte bleu nuit', 'carte', 'julien', 'photo pro', { a: '#1C2B45', pap2: '#E3E9F2', ont: '#F0C36A', tx: '#1E2938', en: '#34609A', hdc: '#1C2B45', h: 'Poppins', f: 'Lato', nfs: 46, hc: false, hls: 0, hfs: 17, hd: 'court' }, { d: 1, contact: 'icone', comp: 'points' }],
    ['edi-creme', 'Éditorial crème', 'editorial', 'clara', 'photo elegant', { a: '#A06A4B', en: '#8A5638', pap2: '#FBF6EE', pap: '#FBF6EE', tx: '#34281F', h: 'Cormorant Garamond', f: 'Raleway', nb: false, pfs: 21, hc: false, hls: 0, hfs: 23 }, { m: 'arche' }],
    ['ats-encre', 'ATS encre', 'ats', 'karim', 'sans ats simple', { a: '#1D2733', h: 'Work Sans', f: 'Work Sans', hd: 'ligne', hfs: 14 }, {}],
    ['gal-bleu', 'Galet bleu', 'galet', 'ines', 'photo moderne', { a: '#2F6FA3', s: '#D6E6F3', tx: '#1F2D3A', h: 'Poppins', f: 'DM Sans', nfs: 54, hc: false, hls: 0, hfs: 18, hd: 'simple' }, { comp: 'pastilles' }],
    ['col-ardoise', 'Colonne ardoise', 'colonne', 'yann', 'photo pro', { a: '#24476B', a2: '#E0A030', s: '#24476B', sc: NUIT('#F2C063', '#53708D'), h: 'Montserrat', f: 'Lato', hd: 'cote' }, { exp: 'frise' }],
    ['sui-bleu', 'Grandes lettres bleu', 'suisse', 'karim', 'photo moderne', { a: '#1F4FD8', tx: '#17202E', h: 'Work Sans', f: 'Work Sans', hc: false, hls: 0, hfs: 18.5, hd: 'simple', hdc: '#17202E' }, { d: 1, contact: 'icone' }],
    ['arc-sable', 'Arche sable', 'arche', 'clara', 'photo elegant', { a: '#A5744B', s: '#EFE4D8', tx: '#3A2E27', h: 'Cormorant Garamond', f: 'Raleway', hc: false, hfs: 21, hls: 0, hd: 'ligne' }, {}],
    ['med-sable', 'Médaillon sable', 'medaillon', 'helene', 'photo elegant pro', { a: '#B08A5E', en: '#8D683D', s: '#EFE4D4', tx: '#30281F', h: 'Playfair Display', f: 'Lato', nfs: 46, nb: false, hc: false, hfs: 19, hls: 0, hd: 'ligne' }, {}],
    ['pop-bleu', 'Pop bleu', 'pop', 'hugo', 'photo etudiant creatif', { a: '#3557D6', a2: '#BFD7FF', a3: '#FFC66B', tx: '#1E2540', su: '#CFE0FF', hdc: '#1E2540', h: 'DM Sans', f: 'DM Sans', hc: false, hls: 0, hfs: 18, hd: 'surligne' }, { comp: 'points', c: ['exp', 'form'] }],
    ['ban-petrole', 'Bandeau pétrole', 'bandeau', 'thomas', 'photo pro', { a: '#1F5C63', a2: '#E9B872', h: 'Poppins', f: 'Lato', hd: 'court' }, {}],
    ['min-noir', 'Minimal majuscules', 'minimal', 'sofia', 'photo elegant simple', { a: '#9A7B52', en: '#80623B', tx: '#222222', tr: '#D9D4CC', h: 'Josefin Sans', f: 'Lato', nb: false, ncaps: 1, nls: 5, nfs: 38, hb: false, hfs: 15, hls: 2.4 }, { m: 'carre', comp: 'virgules' }],
    ['nui-ambre', 'Nuit ambre', 'nuit', 'mathieu', 'photo moderne creatif', { a: '#FFB547', pap2: '#151A23', s: '#1F2632', tx: '#E8EBF0', mu: '#A6B0BE', tr: '#3A4454', hdc: '#FFFFFF', h: 'Montserrat', f: 'Work Sans', pt: '#FFFFFF' }, {}],
    ['aff-rouge', 'Affiche rouge', 'affiche', 'julien', 'sans creatif', { a: '#1B1B1B', a2: '#D6402B', tx: '#1B1B1B', h: 'Bebas Neue', f: 'Work Sans', nb: false, hb: false, hfs: 23, hls: 1 }, {}],
    ['dec-bleu', 'Décalé bleu', 'decale', 'ines', 'photo pro', { a: '#2C5E8E', s: '#D5E3F0', tx: '#1E2A36', h: 'Poppins', f: 'DM Sans', nfs: 54, hc: false, hls: 0, hfs: 17.5, hd: 'simple' }, { comp: 'points' }],
    ['sig-rose', 'Signature poudrée', 'signature', 'clara', 'photo elegant', { a: '#B9726C', s: '#F8ECE8', tx: '#40322F', h: 'Josefin Sans', h2: 'Dancing Script', f: 'Raleway', hb: false, hfs: 16, hls: 3, hd: 'simple' }, {}],
    ['qua-foret', 'Quart de cercle forêt', 'quart', 'mathieu', 'photo moderne', { a: '#1F4B3F', a2: '#CFE3C8', en: '#2E6B58', tx: '#1D2A26', h: 'DM Sans', f: 'DM Sans', hc: false, hls: 0, hfs: 18, hd: 'simple' }, { comp: 'puces', contact: 'rond' }],
    ['por-brique', 'Portrait brique', 'portrait', 'sofia', 'photo creatif', { a: '#B4553C', s: '#A34A33', sc: { tx: '#FFF3EC', mu: '#F6D2C3', a: '#FFD6B0', tr: '#C9775F', hd: '#FFFFFF', pf: '#FFFFFF', pc: '#7A2F1C' }, tx: '#33241E', h: 'Playfair Display', f: 'Lato', hc: false, hls: 0, hfs: 20, hd: 'simple' }, { d: 1 }],
    ['bul-marine', 'Bulles marine', 'bulles', 'mathieu', 'photo etudiant moderne', { a: '#2D4B8E', a2: '#F28F6B', a3: '#BFD3F2', tx: '#26324A', h: 'Poppins', f: 'Nunito', hc: false, hls: 0, hfs: 15 }, { c: ['exp', 'form', 'soft'], lang: 'deux' }],
    ['ini-or', 'Initiales dorées', 'initiales', 'helene', 'sans elegant', { a: '#A98444', tx: '#33302B', h: 'Cormorant Garamond', f: 'Lato', hfs: 16, hb: true, ncaps: 1, hls: 3 }, {}],
    ['car-prune', 'Carte prune', 'carte', 'clara', 'photo creatif elegant', { a: '#5B2C4A', pap2: '#F6E9EE', ont: '#F3C9D6', tx: '#33202B', en: '#8C3F68', h: 'Playfair Display', f: 'Lato', nb: false, hc: false, hls: 0, hfs: 20, hd: 'simple' }, { contact: 'icone' }],
    ['duo-foret', 'Duo forêt', 'duo', 'karim', 'photo moderne', { a: '#2F6B4F', s: '#1F3D31', sc: NUIT('#A8D5A2', '#4C6A5D'), h: 'DM Sans', f: 'DM Sans', hfs: 15 }, {}],
    ['med-bleu', 'Médaillon bleu', 'medaillon', 'julien', 'photo pro simple', { a: '#2F557F', s: '#DFE8F2', tx: '#1F2B38', h: 'Montserrat', f: 'Lato', nfs: 40, hfs: 14, hls: 1.4, hd: 'ligne' }, { comp: 'points' }],
    ['til-peche', 'Tuiles pêche', 'tuiles', 'clara', 'photo creatif', { a: '#C2543D', a2: '#FBD9C4', a3: '#F2C6B4', pap2: '#FFF9F4', h: 'DM Sans', f: 'DM Sans', hc: false, hls: 0, hfs: 16.5 }, {}],
    ['ats-garamond', 'ATS classique', 'ats', 'thomas', 'sans ats simple', { a: '#111827', h: 'EB Garamond', f: 'EB Garamond', nfs: 36, hfs: 17, hls: 1.5, hd: 'ligne' }, { al: 'center', comp: 'virgules' }],
    ['sui-noir', 'Grandes lettres noir', 'suisse', 'yann', 'photo creatif pro', { a: '#17191D', a2: '#F2B52C', ont: '#F2B52C', en: '#8A6100', tx: '#1B1D21', h: 'Montserrat', f: 'Lato', nfs: 76, hc: false, hls: 0, hfs: 18, hd: 'simple', hdc: '#17191D' }, { exp: 'frise' }],
    ['gal-sauge', 'Galet sauge', 'galet', 'amina', 'photo simple elegant', { a: '#5B7B63', s: '#DCE7DA', tx: '#27332B', h: 'Playfair Display', f: 'Lato', nfs: 56, nb: false, hc: false, hls: 0, hfs: 20, hd: 'court' }, { comp: 'pastilles' }],
    ['col-terre', 'Colonne terre cuite', 'colonne', 'helene', 'photo elegant', { a: '#B4533A', s: '#B4533A', sc: { tx: '#FFF4EE', mu: '#FBD9CB', a: '#FFD9A8', tr: '#D48A74', hd: '#FFFFFF', pf: '#FFFFFF', pc: '#7A2F1C', br: '#FFD9A8' }, tx: '#382924', h: 'Playfair Display', f: 'Lato', hc: false, hls: 0, hfs: 19, hd: 'ligne' }, { halo: '#C96A50', lang: 'deux', int: 'virgules', comp: 'puces' }],
    ['edi-moderne', 'Éditorial moderne', 'editorial', 'mathieu', 'photo moderne creatif', { a: '#E0562D', en: '#B93F1A', tx: '#17181C', h: 'DM Sans', f: 'DM Sans', pfs: 17.5, hc: false, hls: 0, hfs: 18 }, { m: 'arrondi', comp: 'pastilles' }],
    ['nui-cyan', 'Nuit cyan', 'nuit', 'karim', 'photo moderne creatif', { a: '#4CC9E0', pap2: '#0F1B2D', s: '#182840', tx: '#E4EBF5', mu: '#9FB2CB', tr: '#2F4566', hdc: '#FFFFFF', h: 'Oswald', f: 'Work Sans', hfs: 17, ncaps: 1, pt: '#FFFFFF' }, { m: 'rond', comp: 'points' }],
    ['arc-sauge', 'Arche sauge', 'arche', 'amina', 'photo elegant', { a: '#5F7A61', s: '#E4EBE0', tx: '#2D372E', h: 'Playfair Display', f: 'Lato', hc: false, hfs: 19, hls: 0, nfs: 46, hd: 'court' }, {}],
    ['min-sans', 'Minimal sans photo', 'minimal', 'karim', 'sans simple pro', { a: '#0F6B66', tx: '#1D2B2A', tr: '#CFDAD8', h: 'Work Sans', f: 'Work Sans', nfs: 50, hc: false, hls: 0, hfs: 15 }, { sp: 1, comp: 'virgules' }],
    ['ver-brique', 'Vertical brique', 'vertical', 'karim', 'photo creatif', { a: '#A3452C', tx: '#2E2724', h: 'Oswald', f: 'Work Sans', hd: 'ligne', hfs: 16, hls: 1 }, {}],
    ['pop-menthe', 'Pop menthe', 'pop', 'lea', 'photo etudiant', { a: '#168C7A', a2: '#BFE9DD', a3: '#FFD5C2', tx: '#1C3531', su: '#BFE9DD', hdc: '#1C3531', h: 'Nunito', f: 'Nunito', nfs: 60, hc: false, hls: 0, hfs: 18.5, hd: 'pilule' }, {}],
    ['ban-grenat', 'Bandeau grenat', 'bandeau', 'julien', 'photo pro', { a: '#7B1E33', a2: '#E8C9A0', h: 'Playfair Display', f: 'Lato', hc: false, hls: 0, hfs: 20, hd: 'ligne' }, { d: 1, comp: 'puces' }],
    ['aff-bleu', 'Affiche cobalt', 'affiche', 'hugo', 'photo creatif', { a: '#1D3FBB', a2: '#1D3FBB', tx: '#1A2238', h: 'Oswald', f: 'DM Sans', hfs: 18, hls: 0.6 }, { photo: 1, comp: 'puces' }],
    ['dec-rose', 'Décalé rose', 'decale', 'clara', 'photo elegant', { a: '#B65A6E', en: '#9A4358', s: '#F6DDE2', tx: '#33232A', h: 'Playfair Display', f: 'Lato', nfs: 56, nb: false, hc: false, hls: 0, hfs: 20, hd: 'ligne' }, {}],
    ['vag-ocean', 'Vague océan', 'vague', 'amina', 'photo moderne', { a: '#2A7F9E', h: 'Nunito', f: 'Nunito', hd: 'court', hfs: 16, hls: 0.4, hc: false }, {}],
    ['til-ardoise', 'Tuiles ardoise', 'tuiles', 'julien', 'photo moderne pro', { a: '#27364A', a2: '#D7E0EA', a3: '#F0E2C4', pap2: '#F4F6F8', h: 'Montserrat', f: 'Lato', hc: false, hls: 0, hfs: 15.5 }, { exp: 'frise' }],
    ['por-gris', 'Portrait gris', 'portrait', 'thomas', 'photo simple pro', { a: '#33475B', s: '#E9EDF1', sc: { a: '#33475B', tr: '#CBD3DB', hd: '#22303E' }, tx: '#22303E', h: 'Josefin Sans', f: 'Lato', nb: false, ncaps: 1, nls: 2, nfs: 48, hfs: 15.5, hls: 2, hd: 'ligne' }, {}],
    ['sig-bleu', 'Signature bleue', 'signature', 'amina', 'photo elegant', { a: '#4E6E91', s: '#E8EEF5', tx: '#2B3643', h: 'Cormorant Garamond', h2: 'Dancing Script', f: 'Lato', hfs: 19, hls: 0.6, hc: false, hd: 'ligne' }, { comp: 'barres' }],
    ['mag-foret', 'Magazine forêt', 'magazine', 'ines', 'sans elegant', { a: '#2F5D50', tx: '#22302B', h: 'Abril Fatface', nb: false, f: 'Work Sans', hb: false, hc: false, hfs: 21, hls: 0 }, { exp: 'std' }],
    ['qua-violet', 'Quart de cercle violet', 'quart', 'lea', 'photo etudiant moderne', { a: '#5B45B0', a2: '#FFC9B9', tx: '#262042', h: 'Poppins', f: 'Nunito', hc: false, hls: 0, hfs: 17.5, hd: 'pilule' }, {}],
    ['duo-rose', 'Duo terracotta', 'duo', 'sofia', 'photo creatif', { a: '#B85C44', s: '#F9E9E2', sc: { a: '#B85C44', tr: '#EBC8BB', hd: '#5B2C20', tx: '#4A332B', mu: '#7C6158' }, h: 'Raleway', f: 'Nunito', hfs: 15 }, { m: 'rond', exp: 'bas' }],
    ['ats-droit', 'ATS dates en marge', 'ats', 'ines', 'sans ats pro', { a: '#17406D', h: 'Lato', f: 'Lato', hd: 'double', hfs: 14, nfs: 34 }, { exp: 'dates', form: 'dates', filet: 0 }],
    ['med-noir', 'Médaillon noir', 'medaillon', 'thomas', 'photo elegant', { a: '#1E1E1E', s: '#1E1E1E', a2: '#C9A45C', en: '#7D6129', tx: '#232323', h: 'Josefin Sans', f: 'Lato', nb: false, ncaps: 1, nls: 5, nfs: 40, hfs: 15.5, hb: false, hls: 2.6, hd: 'ligne' }, {}],
    ['apl-violet', 'Aplats aubergine', 'aplats', 'hugo', 'photo creatif', { a: '#4B2E54', a2: '#E58F65', s: '#34203B', sc: NUIT('#E58F65', '#614B68'), h: 'Raleway', f: 'Lato', hd: 'court' }, { comp: 'barres' }],
    ['arc-nuit', 'Arche nuit', 'arche', 'yann', 'photo elegant', { a: '#B08D57', s: '#1F2A38', sc: { tx: '#F0F2F5', mu: '#B9C2CE', a: '#D9B77E', hd: '#D9B77E', tr: '#3D4B5E' }, h: 'Cormorant Garamond', f: 'Lato', hfs: 19, hls: 1, nfs: 54, hd: 'ligne' }, { comp: 'barres' }],
    ['car-ciel', 'Carte ciel', 'carte', 'amina', 'photo simple', { a: '#BFDCEB', ca: '#2B6E8F', pap2: '#F1F7FA', on: '#17384A', ont: '#2B6480', en: '#2B6E8F', hdc: '#17384A', tx: '#1F3440', rd: '#2B6E8F', h: 'Raleway', f: 'Lato', nfs: 48, hc: false, hls: 0, hfs: 17.5, hd: 'simple' }, { contact: 'icone' }],
    ['aff-noir', 'Affiche noir et jaune', 'affiche', 'mathieu', 'photo creatif moderne', { a: '#111111', a2: '#C79A00', h: 'Montserrat', f: 'Work Sans', nfs: 78, hfs: 15, hls: 0.6 }, { photo: 1, exp: 'dates', comp: 'puces' }],
    ['gal-miel', 'Galet miel', 'galet', 'hugo', 'photo etudiant creatif', { a: '#C27A12', en: '#93590A', hdc: '#2A2418', s: '#FCE6B4', tx: '#2A2418', h: 'DM Sans', f: 'DM Sans', nfs: 62, hc: false, hls: 0, hfs: 18.5, hd: 'surligne', su: '#FCE0A0' }, { comp: 'pastilles' }],
    ['col-perle', 'Colonne perle', 'colonne', 'karim', 'photo simple pro', { a: '#3F4A56', a2: '#C8553D', s: '#ECEFF2', sc: { a: '#C8553D', tr: '#CDD4DB', hd: '#3F4A56' }, h: 'Raleway', f: 'Lato', hd: 'ligne', nfs: 40 }, { d: 1, contact: 'icone', comp: 'points', exp: 'std' }],
    ['min-creme', 'Minimal crème', 'minimal', 'helene', 'photo elegant simple', { a: '#A2513E', pap2: '#FBF7F1', pap: '#FBF7F1', tr: '#E3D8CB', tx: '#2F2622', h: 'Cormorant Garamond', f: 'Lato', nfs: 60, hc: false, hls: 0, hfs: 21 }, { comp: 'virgules' }],
    ['nui-rose', 'Nuit corail', 'nuit', 'sofia', 'photo creatif', { a: '#FF8A7A', pap2: '#241A2B', s: '#32253B', tx: '#F1EAF4', mu: '#BBAAC5', tr: '#4A3A55', hdc: '#FFFFFF', h: 'Playfair Display', f: 'Lato', hc: false, hls: 0, hfs: 19, pt: '#FFFFFF' }, { m: 'rond', comp: 'puces', exp: 'std' }],
    ['sui-vert', 'Grandes lettres vert', 'suisse', 'sofia', 'photo creatif', { a: '#CFE0C3', ca: '#3C6B4D', on: '#1F3A2B', ont: '#3C6249', en: '#3C6B4D', tx: '#1F2E25', h: 'Abril Fatface', f: 'Work Sans', nb: false, hb: false, hc: false, hls: 0, hfs: 20, hd: 'simple', hdc: '#1F3A2B' }, {}],
    ['bia-indigo', 'Biais indigo', 'biais', 'karim', 'photo moderne', { a: '#37409B', a2: '#6F7BE0', h: 'Poppins', f: 'DM Sans', hd: 'cote' }, {}],
    ['mag-encre', 'Magazine encre', 'magazine', 'thomas', 'photo elegant pro', { a: '#B8860B', en: '#8A6508', hdc: '#8A6508', tx: '#1E1E1E', pap2: '#FBF8F1', h: 'Libre Baskerville', f: 'Lato', nfs: 46, hc: false, hls: 0, hfs: 15.5 }, { photo: 1, hg: 'ligne' }],
    ['ats-etudiant', 'ATS étudiant', 'ats', 'lea', 'sans ats etudiant simple', { a: '#0F5E57', tx: '#23302E', h: 'Work Sans', f: 'Work Sans', hd: 'trait', hfs: 14 }, { c: ['profil', 'form', 'exp', 'comp', 'lang', 'int'], filet: 2 }],
    ['inf-turquoise', 'Infographie turquoise', 'infographie', 'ines', 'photo moderne creatif', { a: '#0E7C86', a2: '#F4A261', h: 'Montserrat', f: 'Lato', hfs: 14.5, hls: 0.8 }, {}],
    ['edi-marine', 'Éditorial marine', 'editorial', 'julien', 'photo pro elegant', { a: '#27476E', tx: '#1B2838', h: 'Libre Baskerville', f: 'Lato', nb: false, pfs: 16, hc: false, hls: 0, hfs: 16 }, {}],
    ['cad-olive', 'Cadre olive', 'cadre', 'ines', 'photo elegant', { a: '#6B7340', tx: '#33351F', pap: '#FBFAF4', h: 'Libre Baskerville', f: 'Lato', nfs: 30, hc: false, hls: 0, hfs: 15 }, { photo: 1 }],
    ['apl-ciel', 'Aplats ciel', 'aplats', 'ines', 'photo moderne', { a: '#4A7FB5', a2: '#CFE3F5', s: '#EFF5FB', sc: { a: '#2F659B', tr: '#C7DBEF', pf: '#CFE3F5' }, h: 'Poppins', f: 'DM Sans', hd: 'ligne', hc: false, hls: 0, hfs: 16 }, { hg: 'ligne', comp: 'barres' }],
    ['duo-gris', 'Duo perle', 'duo', 'ines', 'sans simple pro', { a: '#3B6E8F', s: '#F1F3F5', sc: { a: '#3B6E8F', tr: '#D3DAE0', hd: '#25313B' }, h: 'Work Sans', f: 'Work Sans', hfs: 14.5, nfs: 42 }, { sp: 1, exp: 'bas', comp: 'points' }],
    ['ini-rose', 'Initiales roses', 'initiales', 'clara', 'sans elegant', { a: '#B76E8A', s: '#FBEFF3', tx: '#3B2D33', h: 'Josefin Sans', f: 'Nunito', hb: false, hfs: 16, hls: 3, ncaps: 1, nfs: 36 }, { exp: 'bas' }],
    ['ver-gris', 'Vertical graphite', 'vertical', 'thomas', 'photo pro', { a: '#2E3338', h: 'Montserrat', f: 'Lato', nfs: 50, hd: 'court' }, { d: 1, m: 'arrondi', comp: 'barres' }],
    ['ats-bandes', 'ATS à bandes grises', 'ats', 'amina', 'sans ats simple', { a: '#374151', nc: '#111827', h: 'DM Sans', f: 'DM Sans', hd: 'bandeau', hfs: 13.4, hls: 1 }, { comp: 'deux' }],
    ['car-lilas', 'Cartes lilas', 'cartes', 'lea', 'photo etudiant moderne', { a: '#6C5CB8', pap2: '#EFECF8', h: 'Poppins', f: 'Nunito', hc: false, hls: 0, hfs: 15.5, hd: 'simple' }, {}],
    ['aca-bordeaux', 'Université bordeaux', 'academique', 'thomas', 'sans simple', { a: '#6D1F30', tx: '#2A2526', h: 'EB Garamond', f: 'EB Garamond', hfs: 18, hls: 1, hd: 'simple' }, {}],
    ['cad-noir', 'Cadre noir', 'cadre', 'julien', 'sans simple elegant', { a: '#222222', tx: '#2B2B2B', h: 'Josefin Sans', f: 'Lato', ncaps: 1, nls: 5, nb: false, nfs: 36, hfs: 15 }, { dbl: 1 }]
  ];
  CV.MODELES = M.map(function (m) { return { k: m[0], nom: m[1], page: m[2], qui: m[3], cats: m[4].split(' '), S: Object.assign({ tx: '#2B3440', mu: '#66717E' }, m[5]), o: m[6] || {} }; });
  CV.modele = function (k) { return CV.MODELES.find(function (m) { return m.k === k; }) || null; };
  CV.polices = function (m) { const s = {}; [m.S.f, m.S.h, m.S.h2, m.S.fb].forEach(function (f) { if (f) s[f] = 1; }); return Object.keys(s); };

  /* Page dessinée : les plus grandes lettres qui tiennent dans la hauteur, puis des espaces élargis pour remplir la feuille */
  const KS = [[1.3, 1], [1.27, 1], [1.24, 1], [1.21, 1], [1.18, 1], [1.15, 1], [1.12, 0.95], [1.09, 0.95], [1.06, 0.9], [1.03, 0.9], [1, 0.9], [0.97, 0.85], [0.94, 0.8], [0.91, 0.75], [0.88, 0.7], [0.85, 0.65], [0.82, 0.6], [0.78, 0.55], [0.74, 0.5]], GS = [2.1, 1.9, 1.7, 1.55, 1.4, 1.25, 1.12, 1];
  function essai(m, D, k, g) { const b = new CV.Page(D, m.S, k, g); if (m.S.pt) b.c.pt = m.S.pt; PAGES[m.page](b, D, m.S, m.o); b.ok = b.bas <= H - (b.mb || 40); return b; }
  CV.dessine = function (m, D) {
    let b = null, i = 0;
    for (; i < KS.length; i++) { b = essai(m, D, KS[i][0], KS[i][1]); if (b.ok) break; }
    if (b.ok) for (let j = 0; j < GS.length && GS[j] > KS[i][1]; j++) { const q = essai(m, D, KS[i][0], GS[j]); if (q.ok) { b = q; break; } }
    return { els: b.els, fond: m.S.pap || BL, bas: b.bas, essai: b.k };
  };
})(window.AL);
