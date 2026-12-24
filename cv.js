/* Atelier BMH — tableau CV : galerie de modèles à gauche, pages A4 à droite, exports PDF, PNG et SVG
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  const CV = AL.CV, R = AL.R, W = CV.W, H = CV.H, ECART = 84;
  const E = function () { return AL.E; };
  const copie = function (v) { return JSON.parse(JSON.stringify(v)); };
  const estPage = function (e) { return e.type === 'shape' && e.shape === 'frame' && e.fstyle === 'page'; };
  CV.estPage = estPage;

  /* ---------- Outil ---------- */
  AL.NAV.navCv = '<rect x="9" y="2" width="46" height="60" rx="6" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/><path d="M10.5 8a4.5 4.5 0 0 1 4.5-4.5H26V60.5H15A4.5 4.5 0 0 1 10.5 56z" fill="#1F6FE5"/><circle cx="18.3" cy="15" r="4.6" fill="#FFFFFF"/><path d="M12.8 27.5c.4-4.4 2.4-6.3 5.5-6.3s5.1 1.9 5.5 6.3z" fill="#FFFFFF"/><path d="M13.5 36h9M13.5 42h9M13.5 48h6" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/><path d="M31 13h17" stroke="#1E2A4A" stroke-width="4.2" stroke-linecap="round"/><path d="M31 21h11" stroke="#F28C1A" stroke-width="3" stroke-linecap="round"/><path d="M31 31h18M31 37h18M31 46h18M31 52h12" stroke="#94A3B8" stroke-width="2.8" stroke-linecap="round"/>';
  function page(x, y, num, fond) { return AL.mk.shape('frame', x, y, W, H, { fstyle: 'page', num: num, title: '', text: '', fill: fond || '#FFFFFF', stroke: 'none', sw: 0, locked: true }); }
  const DEPART = 'qua-marine';
  /* polices et photo d'exemple d'un modèle, chargées avant de le dessiner */
  const prets = function (m, ph) { return Promise.all([AL.FONTS.pretes(CV.polices(m)), CV.photo1(m.cats.indexOf('sans') >= 0 ? '' : m.qui), CV.photo1(ph)]); };
  AL.TOOLS.cv = {
    name: 'CV', full: 'CV', icon: 'navCv', example: 'CV', seul: true, flows: null, libWidgets: [],
    desc: 'Modèles de CV à glisser sur une page A4, texte et photo à remplacer, export en PDF.',
    libCats: ['picto', 'acteurs'],
    side: [{ act: 'cv:gal', ui: 'cv', tip: 'Modèles de CV' }, { act: 'cv:photo', ui: 'user', tip: 'Photo' }, { act: 'cv:titre', ui: 'tag', tip: 'Titre de rubrique' }, { act: 'cv:exp', ui: 'mallette', tip: 'Expérience' },
      { act: 'cv:form', ui: 'diplome', tip: 'Formation' }, { act: 'cv:comp', ui: 'sliders', tip: 'Compétence' }, { act: 'cv:contact', ui: 'phone', tip: 'Coordonnée' }],
    vierge: function () { return [page(0, 0, 1)]; },
    /* exemple : dessiné dès que ses polices sont chargées */
    template: function () { const m = CV.modele(DEPART), p = page(0, 0, 1); if (AL.FONTS.sontPretes(CV.polices(m)) && CV.photoPrete(m.qui)) return pose(p, m, CV.personne(m.qui), m.qui); p.data = { auto: DEPART }; return [p]; }
  };
  AL.TOOL_ORDER.push('cv');

  /* ---------- Contenu d'une page ---------- */
  function dans(p, x, y) { return x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h; }
  function contenu(p, els) {
    const L = els || E().board.elements, map = new Map(L.map(function (e) { return [e.id, e]; }));
    /* le texte qui dépasse sous la feuille lui appartient encore, jusqu'à la page suivante */
    const fin = L.reduce(function (m, e) { return estPage(e) && e.y > p.y + 1 && Math.abs(e.x - p.x) < p.w ? Math.min(m, e.y) : m; }, Infinity);
    return L.filter(function (e) { if (e === p || estPage(e)) return false; const b = R.elBounds(e, map); return dans(p, b.x + b.w / 2, b.y + b.h / 2) || (e.cv && b.y + b.h / 2 > p.y + p.h && b.y < fin && b.x + b.w / 2 > p.x && b.x + b.w / 2 < p.x + p.w) || (e.cv === 'fond' && b.x < p.x + p.w && b.x + b.w > p.x && b.y < p.y + p.h && b.y + b.h > p.y && Math.abs(b.y + b.h / 2 - p.y - p.h / 2) < p.h * 0.62); });
  }
  function pages(board) { return ((board || E().board).elements || []).filter(estPage).sort(function (a, b) { return a.y - b.y || a.x - b.x; }); }
  CV.pages = pages; CV.contenu = contenu;
  /* page la plus proche du milieu de l'écran (ou du point donné) */
  function courante(pt) {
    const l = pages(); if (!l.length) return null;
    const c = pt || E().centre(), d = function (p) { const dx = Math.max(p.x - c.x, 0, c.x - p.x - p.w), dy = Math.max(p.y - c.y, 0, c.y - p.y - p.h); return dx * dx + dy * dy; };
    return l.reduce(function (a, b) { return d(b) < d(a) ? b : a; });
  }
  const signature = function (els) { let h = 5381; const t = els.filter(function (e) { return e.cv && !/^(deco|fond|frise|ini)$/.test(e.cv); }).map(function (e) { return e.cv + '=' + (e.type === 'image' ? (e.ph ? 'ph' : 'photo') : e.text || Math.round(e.w)); }).sort().join('|'); for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return String(h); };

  /* Lecture du texte saisi, pour le replacer dans un autre modèle */
  const SIMPLES = ['prenom', 'nom', 'titre', 'profil', 'tel', 'mail', 'ville', 'web', 'permis', 'autre', 'autre2'];
  function lit(p) {
    const els = contenu(p).filter(function (e) { return e.cv; }), dt = p.data || {}, vu = {}; if (!els.length && !dt.D) return null;
    const D = dt.D ? copie(dt.D) : CV.personne('ines'), vis = dt.vis || [], sur = function (r) { return !!vu[r] || vis.indexOf(r) >= 0; };
    const pos = function (a, b) { return (Math.abs(a.y - b.y) > 6 ? a.y - b.y : a.x - b.x); };
    els.forEach(function (e) { (vu[e.cv] = vu[e.cv] || []).push(e); }); Object.keys(vu).forEach(function (k) { vu[k].sort(pos); });
    if (!D.ti) D.ti = Object.assign({}, CV.TITRES);
    const un = function (r) { return vu[r] ? String(vu[r][0].text || '').trim() : ''; };
    SIMPLES.forEach(function (r) { if (sur(r)) D[r] = un(r); });
    if (sur('nomc')) { const t = un('nomc'); if (t !== (D.prenom + ' ' + D.nom).trim()) { const q = t.split(/\s+/); D.prenom = q.shift() || ''; D.nom = q.join(' '); } }
    Object.keys(CV.TITRES).forEach(function (k) { if (vu['t.' + k]) D.ti[k] = un('t.' + k) || CV.TITRES[k]; });
    /* éléments d'un même bloc : le plus proche, encore libre */
    const pris = new Set(), proche = function (r, t) { let m = null, md = Infinity; (vu[r] || []).forEach(function (e) { if (pris.has(e)) return; const d = Math.hypot((e.x - t.x) * 0.3, e.y - t.y) + (e.cvi === t.cvi ? 0 : 60); if (d < md) { md = d; m = e; } }); if (m && md < 260) { pris.add(m); return m; } return null; };
    const lignes = function (e) { return e ? String(e.text || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean) : []; }, tx = function (e) { return e ? String(e.text || '').trim() : ''; };
    if (sur('exp.poste')) D.exp = (vu['exp.poste'] || []).map(function (t) { return { poste: tx(t), ent: tx(proche('exp.ent', t)), dates: tx(proche('exp.dates', t)), pts: lignes(proche('exp.pts', t)) }; });
    if (sur('form.dip')) D.form = (vu['form.dip'] || []).map(function (t) { return { dip: tx(t), ecole: tx(proche('form.ecole', t)), dates: tx(proche('form.dates', t)) }; });
    const suite = function (r) {
      if (sur(r + '.all')) return [].concat.apply([], (vu[r + '.all'] || []).slice().sort(function (a, b) { return (a.cvi || 0) - (b.cvi || 0) || pos(a, b); }).map(lignes));
      if (sur(r + '.txt')) return un(r + '.txt').split(/\s*(?:,|•|\n)\s*/).filter(Boolean);
      if (sur(r)) return (vu[r] || []).slice().sort(function (a, b) { const n = function (e) { return parseInt(String(e.cvi || '').slice(1), 10) || 0; }; return n(a) - n(b) || pos(a, b); }).map(function (e) { return { e: e, t: tx(e) }; }).filter(function (q) { return q.t; });
      return null;
    };
    const niv = function (r, q, i) { const g = q.e && proche(r + '.v', q.e), t = q.e ? q.t : q, av = (D[r] || []).find(function (x) { return x.t === t; }); if (g && g.shape === 'anneau') return Number(g.val) || 0.8; if (g && g.cvw) return Math.max(0.05, Math.min(1, g.w / g.cvw)); return av ? av.v : (D[r] && D[r][i] && D[r][i].v) || 0.8; };
    let s = suite('comp'); if (s) D.comp = s.map(function (q, i) { return { t: q.e ? q.t : q, v: niv('comp', q, i) }; });
    s = suite('lang'); if (s) D.lang = s.map(function (q, i) { const t = q.e ? q.t : q, n = q.e && proche('lang.n', q.e), av = (D.lang || []).find(function (x) { return x.t === t; }) || (D.lang || [])[i] || {}; return { t: t, n: n ? tx(n) : sur('lang.n') ? '' : av.n || '', v: niv('lang', q, i) }; });
    ['soft', 'int'].forEach(function (r) { const l = suite(r); if (l) D[r] = l.map(function (q) { return q.e ? q.t : q; }); });
    if (sur('photo')) { const f = (vu.photo || [])[0]; D.photo = f && !f.ph ? { href: f.href, nw: f.nw, nh: f.nh, px: f.px, py: f.py, pz: f.pz } : null; }
    return D;
  }
  CV.lit = lit;

  /* Page remplie avec un modèle : rend la page suivie de ses éléments */
  function pose(p, m, D, ex) {
    D = copie(D); if (m.cats.indexOf('sans') >= 0) D.sansPhoto = true; else delete D.sansPhoto;
    const r = CV.dessine(m, D), vis = {};
    r.els.forEach(function (e) { e.x = Math.round((e.x + p.x) * 10) / 10; e.y = Math.round((e.y + p.y) * 10) / 10; if (!/^(deco|fond|frise|ini)$/.test(e.cv)) vis[e.cv] = 1; });
    delete D.sansPhoto; if (vis.photo) D.photo = null; /* la photo est déjà sur la page */
    p.fill = r.fond; p.data = { k: m.k, D: D, vis: Object.keys(vis), sg: signature(r.els) }; if (r.bas > H) p.data.mini = 1; if (ex) p.data.ex = ex;
    return [p].concat(r.els);
  }
  function remplace(p, m, garde) {
    const B = E().board, d = p.data || {}, dedans = contenu(p);
    const vierge = !dedans.some(function (e) { return e.cv; }) && !d.D, intact = !!d.ex && signature(dedans) === d.sg;
    const D = vierge || intact ? CV.personne(m.qui) : lit(p), ot = new Set(dedans.filter(function (e) { return !garde || (e.cv && e.cv !== 't.libre'); }));
    const nv = pose(p, m, D, vierge || intact ? m.qui : '');
    /* même modèle : les couleurs et les styles changés à la main restent */
    if (d.k === m.k && !intact) {
      const cle = function (e) { return e.cv + '|' + (e.cvi || ''); }, av = {}; dedans.forEach(function (e) { if (e.cv && !e.rot && e.type === 'shape') (av[cle(e)] = av[cle(e)] || []).push(e); });
      nv.slice(1).forEach(function (e) { const a = e.type === 'shape' && !e.rot && (av[cle(e)] || []).shift(); if (a && a.shape === e.shape) ['color', 'bold', 'italic', 'align', 'fill', 'stroke', 'sw', 'opacity'].forEach(function (q) { if (a[q] === undefined) delete e[q]; else e[q] = a[q]; }); });
      dedans.forEach(function (e) { if (garde && e.cv === 't.libre' && e.y + e.h > p.y + p.h - 12) e.y = p.y + p.h - 12 - e.h; });
    }
    B.elements = B.elements.filter(function (e) { return !ot.has(e); });
    /* les pages restent dessous, les objets ajoutés à la main dessus */
    B.elements = B.elements.filter(estPage).concat(nv.slice(1), B.elements.filter(function (e) { return !estPage(e); }));
  }
  let enCours = 0;
  /* vol : vignette en mouvement (glisser ou clic), posée sur la page au moment où le modèle s'y écrit */
  CV.applique = function (k, pt, vol) {
    const X = E(), m = CV.modele(k); if (!m || !X.board || X.board.tool !== 'cv') return Promise.resolve(false);
    if (X.guest || X.readonly) { if (vol) vol.fin(); X.demande(); return Promise.resolve(false); }
    X.commitText(); const n = ++enCours, B = X.board, p0 = courante(pt), libre = p0 && !contenu(p0).some(function (e) { return !e.cv || e.cv === 't.libre'; });
    if (vol && !libre) { vol.fin(); vol = null; }
    if (vol) X.voirPage(p0);
    return Promise.all([prets(m, p0 && p0.data && p0.data.D && p0.data.D.ph), vol ? vol.pose(cadre(p0)) : 0]).then(function () {
      if (n !== enCours || X.board !== B) { if (vol) vol.fin(); return false; }
      R.clearCache();
      let p = courante(pt); if (!p) { p = page(0, 0, 1); X.pushHist(); B.elements.unshift(p); }
      const miens = contenu(p).filter(function (e) { return !e.cv || e.cv === 't.libre'; });
      const go = function (mode) {
        X.pushHist();
        if (mode === 'page') { p = nouvelle(p); remplace(p, m); } else remplace(p, m, mode === 'garde');
        X.sel = new Set(); X.changed(); X.renderProps(); if (mode === 'page') X.zoomPage(p); else X.voirPage(p);
        if (petit()) plie(true);
        if (vol) requestAnimationFrame(function () { vol.fin(); }); onde(cadre(p));
        return true;
      };
      if (!miens.length) return go('');
      /* des objets ajoutés à la main sont sur la page : on demande avant de les retirer */
      return AL.modal({ title: 'Appliquer ce modèle', body: '<p>Vous avez ajouté des éléments sur cette page.</p>', buttons: [{ label: 'Annuler', value: null }, { label: 'Ajouter une page', value: 'page' }, { label: 'Les garder par-dessus', value: 'garde', cls: 'primary', submit: true }, { label: 'Remplacer la page', value: 'tout', cls: 'danger' }] })
        .then(function (r) { return r && r.value ? go(r.value === 'tout' ? '' : r.value) : false; });
    });
  };

  /* ---------- Pages ---------- */
  function bouge(e, dx, dy) { if (e.type === 'link') { ['from', 'to'].forEach(function (k) { if (e[k] && e[k].id == null) e[k] = { x: e[k].x + dx, y: e[k].y + dy }; }); if (e.via) e.via = e.via.map(function (q) { return { x: q.x + dx, y: q.y + dy }; }); } else { e.x += dx; e.y += dy; } }
  /* place libérée sous la page p : les suivantes descendent (avec leur contenu, lu avant de bouger) */
  function nouvelle(p) {
    const B = E().board, l = pages(), i = p ? l.indexOf(p) : l.length - 1, suiv = l.slice(i + 1).map(function (q) { return [q, contenu(q)]; }), y = p ? p.y + H + ECART : 0;
    suiv.forEach(function (s) { s[0].y += H + ECART; s[1].forEach(function (e) { bouge(e, 0, H + ECART); }); });
    const n = page(0, y, 0); B.elements.splice(B.elements.filter(estPage).length, 0, n); pages().forEach(function (q, j) { q.num = j + 1; }); return n;
  }
  function double(p) {
    const B = E().board, c = contenu(p), n = nouvelle(p), dy = n.y - p.y, ids = {}; n.fill = p.fill; if (p.data) n.data = copie(p.data);
    const cl = c.map(function (e) { const q = copie(e); q.id = AL.uid(); ids[e.id] = q.id; if (q.group) q.group = q.group + 'b'; return q; });
    cl.forEach(function (q) { if (q.type === 'link') ['from', 'to'].forEach(function (k) { if (q[k] && q[k].id != null && ids[q[k].id]) q[k].id = ids[q[k].id]; }); bouge(q, 0, dy); });
    B.elements = B.elements.concat(cl); return n;
  }
  function ote(p) {
    const B = E().board, l = pages(), i = l.indexOf(p), suiv = l.slice(i + 1).map(function (q) { return [q, contenu(q)]; }), ot = new Set(contenu(p).concat([p]));
    B.elements = B.elements.filter(function (e) { return !ot.has(e); });
    suiv.forEach(function (s) { s[0].y -= H + ECART; s[1].forEach(function (e) { bouge(e, 0, -(H + ECART)); }); }); pages().forEach(function (q, j) { q.num = j + 1; });
  }

  /* ---------- Le texte grandit ou rétrécit : ce qui est dessous suit ---------- */
  function decale(p, x0, x1, seuil, dh, sauf) {
    if (!dh) return;
    const els = contenu(p).filter(function (e) { return e.cv && e.type !== 'link' && !sauf.has(e); });
    /* cartes et tuiles qui entourent le texte : elles s'étirent */
    const tour = els.filter(function (e) { return (e.cv === 'deco') && e.shape === 'rect' && !e.text && e.w > 40 && e.h > 24 && e.y < seuil - 4 && e.y + e.h >= seuil - 2 && e.x <= x0 + 2 && e.x + e.w >= x1 - 2 && e.h < H * 0.92; });
    let bas = seuil - 3;
    tour.forEach(function (e) { x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x + e.w); });
    const frises = els.filter(function (e) { return e.cv === 'frise' && e.y < seuil && e.y + e.h > seuil - 4 && e.x >= x0 - 30 && e.x <= x1; });
    els.forEach(function (e) {
      if (tour.indexOf(e) >= 0 || frises.indexOf(e) >= 0 || e.cv === 'fond' || e.cv === 'ini') return;
      const c = Math.min(e.x + e.w, x1) - Math.max(e.x, x0); if (e.y >= bas && (c > e.w * 0.5 || c > (x1 - x0) * 0.6)) e.y = Math.round((e.y + dh) * 10) / 10;
    });
    tour.concat(frises).forEach(function (e) { e.h = Math.max(4, e.h + dh); });
  }
  function bloc(els) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; els.forEach(function (e) { x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x + e.w); y0 = Math.min(y0, e.y); y1 = Math.max(y1, e.y + e.h); }); return { x0: x0, x1: x1, y0: y0, y1: y1 }; }
  const pageDe = function (e) { return pages().find(function (p) { return dans(p, e.x + e.w / 2, e.y + Math.min(e.h, 20) / 2); }) || null; };
  /* el vient de changer de hauteur ; bas : son bord bas d'avant */
  CV.pousse = function (el, bas) {
    if (!el.cv || el.rot || /^(deco|fond|frise|ini|photo)$/.test(el.cv)) return;
    const dh = el.y + el.h - bas, p = Math.abs(dh) >= 0.5 && pageDe(el); if (!p) return;
    const fr = el.cvi && /^[ef]/.test(el.cvi) ? contenu(p).filter(function (e) { return e.cvi === el.cvi && e.cv !== 'frise'; }) : [el], b = bloc(fr);
    /* un autre élément du même bloc descend plus bas (dates en marge) : rien ne bouge tant qu'il dépasse */
    decale(p, b.x0, b.x1, bas, dh, new Set([el]));
  };

  /* ---------- Ajouts du menu : bloc suivant dans la même mise en page ---------- */
  const NEUF = { 'exp.poste': 'Intitulé du poste', 'exp.ent': 'Entreprise, Ville', 'exp.dates': 'Dates', 'exp.pts': 'Mission principale\nRésultat obtenu', 'form.dip': 'Diplôme', 'form.ecole': 'École, Ville', 'form.dates': 'Dates', comp: 'Compétence' };
  function styleDe(p) {
    const c = p ? contenu(p) : [], f = function (r) { return c.find(function (e) { return e.cv === r; }) || {}; }, t = c.find(function (e) { return /^t\./.test(e.cv || ''); }) || {}, b = f('profil').font ? f('profil') : f('exp.ent');
    return { S: { f: b.font || 'Lato', h: t.font || 'Montserrat', a: /^#[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '#24476B', tx: /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#2B3440', mu: '#66717E', hfs: 15, hc: t.caps == null ? !t.font : !!t.caps, hls: t.ls || 0 } };
  }
  function ajoute(quoi) {
    const X = E(), p = courante(); if (X.guest || X.readonly) { X.demande(); return; } if (!p) return;
    X.commitText(); const c = contenu(p), cle = { exp: 'e', form: 'f', comp: 'c' }[quoi], tete = { exp: 'exp.poste', form: 'form.dip', comp: 'comp' }[quoi];
    if (quoi === 'comp') {
      const l = c.filter(function (e) { return e.cv === 'comp.all' || e.cv === 'comp.txt'; }).pop();
      if (l) { X.pushHist(); const bas = l.y + l.h; l.text = String(l.text || '').replace(/\s+$/, '') + (l.cv === 'comp.txt' ? (/•/.test(l.text) ? '  •  ' : ', ') : '\n') + NEUF.comp; X.ajuste(l); CV.pousse(l, bas); X.sel = new Set([l.id]); X.changed(); X.renderProps(); return; }
    }
    const t = cle ? c.filter(function (e) { return e.cv === tete && e.cvi; }).sort(function (a, b) { return a.y - b.y || a.x - b.x; }) : [];
    if (t.length) {
      const d = t[t.length - 1], grp = function (q) { return c.filter(function (e) { return e.cvi === q.cvi && e.cv !== 'frise'; }); }, G = grp(d), b = bloc(G), memeCol = t.filter(function (q) { return q !== d && Math.abs(q.x - d.x) < 8 && q.y < d.y; }).pop();
      const pilule = quoi === 'comp' && d.shape === 'rect', ec = memeCol ? Math.max(4, Math.min(40, b.y0 - bloc(grp(memeCol)).y1)) : 12; let num = 0; c.forEach(function (e) { if (e.cvi && e.cvi.charAt(0) === cle) num = Math.max(num, parseInt(e.cvi.slice(1), 10) || 0); });
      X.pushHist(); const nv = G.map(function (e) { const q = copie(e); q.id = AL.uid(); q.cvi = cle + (num + 1); q.y += b.y1 - b.y0 + ec; if (NEUF[q.cv]) { q.text = NEUF[q.cv]; } return q; });
      if (pilule) { const q = nv[0]; q.x = d.x; q.y = d.y + d.h + 6; X.ajuste(q); }
      nv.sort(function (a, z) { return a.y - z.y; }); let dy = 0; if (!pilule) nv.forEach(function (q) { q.y += dy; if (q.cv === tete || /\.(ent|pts|ecole)$/.test(q.cv)) { const h = q.h; X.ajuste(q); dy += q.h - h; } });
      const nb = bloc(nv.filter(function (q) { return q.cv !== 'deco' || q.w < 60; })); nv.forEach(function (q) { if (q.cv === 'deco' && q.shape === 'rect' && q.w > 60 && q.h > 24) q.h = Math.max(24, nb.y1 + 11 - q.y); }); const fb = bloc(nv);
      decale(p, b.x0, b.x1, b.y1, fb.y1 - b.y1, new Set(G)); const der = G.reduce(function (m, e) { return Math.max(m, X.board.elements.indexOf(e)); }, 0); X.board.elements.splice.apply(X.board.elements, [der + 1, 0].concat(nv));
      X.sel = new Set(nv.filter(function (q) { return q.cv === tete; }).map(function (q) { return q.id; })); X.changed(); X.renderProps(); return;
    }
    /* photo déjà là : on change son image */
    if (quoi === 'photo') { const f = c.find(function (e) { return e.cv === 'photo' && !e.locked; }); if (f) { X.sel = new Set([f.id]); X.setTool('select'); X.renderProps(); X.action('cvphoto'); return; } }
    /* coordonnée : une ligne de plus sous la dernière, la suite descend */
    const co = CV.COORD.map(function (q) { return q[0]; }), lc = c.filter(function (e) { return co.indexOf(e.cv) >= 0 && !e.rot; }).sort(function (a, b) { return a.y - b.y || a.x - b.x; }), libre = ['autre', 'autre2'].find(function (k) { return !lc.some(function (e) { return e.cv === k; }); }) || 'autre2';
    if (quoi === 'contact' && lc.length) {
      const d = lc[lc.length - 1], av = lc.filter(function (e) { return e !== d && Math.abs(e.x - d.x) < 8 && e.y < d.y; }).pop(), b = bloc(lc), dy = av ? d.y - av.y : d.h + 5;
      const ic = c.filter(function (e) { return e.cv === 'deco' && e.w < 40 && e.h < 40 && e.x < d.x && d.x - e.x < 46 && Math.abs(e.y + e.h / 2 - d.y - d.h / 2) < 12; });
      X.pushHist(); const nv = ic.concat([d]).map(function (e) { const q = copie(e); q.id = AL.uid(); q.y += dy; if (e === d) { q.cv = libre; q.text = 'Coordonnée'; } return q; }), t = nv[nv.length - 1];
      if (!av) { const mil = Math.abs(b.x0 + b.x1 - 2 * p.x - p.w) < 30, l = Math.ceil(R.tw(t.text, t.fs, t.bold)) + 30, dx = (mil ? p.x + p.w / 2 - l / 2 : b.x0) - t.x; t.w = l; nv.forEach(function (q) { q.x += dx; }); }
      decale(p, av ? Math.min.apply(null, nv.map(function (q) { return q.x; })) : b.x0, av ? d.x + d.w : b.x1, d.y + d.h, dy, new Set(lc.concat(ic)));
      X.board.elements = X.board.elements.concat(nv); X.sel = new Set([t.id]); X.setTool('select'); X.changed(); X.renderProps(); return;
    }
    /* rubrique absente de la page : à la suite de la colonne principale */
    const ref = ['t.exp', 't.form', 't.profil', 't.comp'].map(function (k) { return c.find(function (e) { return e.cv === k && !e.rot; }); }).find(Boolean), st = styleDe(p), D = CV.personne('ines'), pg = new CV.Page(D, st.S, 1.08, 1);
    let x = ref ? ref.x : p.x + 48, w = ref ? Math.max(200, ref.w) : p.w - 96, y = p.y + 24;
    c.forEach(function (e) { if (!e.cv || /^(fond|ini|frise)$/.test(e.cv) || (e.cv === 'deco' && e.h > H * 0.5)) return; if (Math.min(e.x + e.w, x + w) - Math.max(e.x, x) > e.w * 0.5) y = Math.max(y, e.y + e.h); });
    y += 24; if (quoi === 'titre') y = Math.min(y, p.y + p.h - 40);
    if (quoi === 'titre' && ref) {
      const pr = c.filter(function (e) { return e.cv === 'deco' && e.h < 30 && e.y >= ref.y - 14 && e.y <= ref.y + ref.h + 12 && e.x >= ref.x - 34 && e.x + e.w <= ref.x + ref.w + 8; });
      X.pushHist(); const nv = pr.concat([ref]).map(function (e) { const q = copie(e); q.id = AL.uid(); q.x += x - ref.x; q.y += y - ref.y; if (e === ref) { q.cv = 't.libre'; q.text = 'Titre de rubrique'; } return q; }), t = nv[nv.length - 1]; X.ajuste(t);
      X.board.elements = X.board.elements.concat(nv); X.sel = new Set([t.id]); X.setTool('select'); X.changed(); X.renderProps(); return;
    }
    Promise.all([AL.FONTS.pretes(CV.polices({ S: st.S })), quoi === 'photo' ? CV.photo1(D.ph) : 0]).then(function () {
      if (quoi === 'exp') { D.exp = [{ poste: NEUF['exp.poste'], ent: NEUF['exp.ent'], dates: NEUF['exp.dates'], pts: NEUF['exp.pts'].split('\n') }]; CV.rub.exp(pg, x, y, w, {}); }
      else if (quoi === 'form') { D.form = [{ dip: NEUF['form.dip'], ecole: NEUF['form.ecole'], dates: NEUF['form.dates'] }]; CV.rub.form(pg, x, y, w, {}); }
      else if (quoi === 'comp') { D.comp = [{ t: NEUF.comp, v: 0.8 }]; CV.rub.comp(pg, x, y, 200, { comp: 'barres' }); }
      else if (quoi === 'titre') { pg.t('t.libre', 'Titre de rubrique', x, y, w, { font: st.S.h, fs: st.S.hfs, bold: true, color: st.S.a, caps: st.S.hc, ls: st.S.hls }); }
      else if (quoi === 'contact') { pg.ic('link', x, y + 1, 16, st.S.a); pg.t(libre, 'Coordonnée', x + 26, y, 200, {}); }
      else if (quoi === 'photo') { const s = D.photo; D.photo = null; pg.photo(p.x + p.w - 178, p.y + 40, 130, 130, 'rond', {}); D.photo = s; }
      X.pushHist(); pg.els.forEach(function (e) { if (e.cvi) e.cvi = e.cvi.charAt(0) + '9' + String(Date.now()).slice(-4); }); X.board.elements = X.board.elements.concat(pg.els); X.sel = new Set(pg.els.map(function (e) { return e.id; })); X.setTool('select'); X.changed(); X.renderProps();
      if (quoi === 'photo') X.action('cvphoto');
    });
  }
  CV.act = function (a) {
    const X = E(), i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), p = i < 0 ? null : X.get(a.slice(i + 1));
    if (k === 'gal') { plie(pan && !pan.classList.contains('ferme')); return; }
    if (X.guest || X.readonly) { X.demande(); return; }
    if (k === 'page' || k === 'dup' || k === 'del' || k === 'adj') {
      X.commitText(); const l = pages();
      if (k === 'adj') { const m = p && p.data && CV.modele(p.data.k); if (!m) return; prets(m, p.data.D && p.data.D.ph).then(function () { X.pushHist(); remplace(p, m, true); X.sel = new Set(); X.changed(); X.renderProps(); }); return; }
      if (k === 'del') { if (l.length < 2 || !p) return; X.pushHist(); ote(p); X.sel = new Set(); X.changed(); X.renderProps(); const q = courante(); if (q) X.zoomPage(q); return; }
      X.pushHist(); const n = k === 'dup' ? double(p) : nouvelle(p || l[l.length - 1]); X.sel = new Set(); X.changed(); X.renderProps(); X.zoomPage(n); return;
    }
    ajoute(k);
  };
  /* Boutons des pages : dupliquer, ajouter, supprimer au-dessus ; ajouter une page en bas */
  CV.boutons = function (z) {
    const l = pages(), r = function (v) { return Math.round(v * 10) / 10; }, s = 30 / z; let h = '';
    const b = function (a, ui, t, x, y) { return '<g class="cv-pb" data-cv="' + a + '" role="button" aria-label="' + t + '"><title>' + t + '</title><rect x="' + r(x) + '" y="' + r(y) + '" width="' + r(s) + '" height="' + r(s) + '" rx="' + r(8 / z) + '"/>' + R.lineIcon(ui, x + s * 0.2, y + s * 0.2, s * 0.6, '#1F2937', 1.8) + '</g>'; };
    l.forEach(function (p) { let x = p.x + p.w - s; const y = p.y - s - 7 / z; if (l.length > 1) { h += b('del:' + p.id, 'trash', 'Supprimer la page', x, y); x -= s + 4 / z; } h += b('page:' + p.id, 'plus', 'Ajouter une page', x, y); x -= s + 4 / z; h += b('dup:' + p.id, 'copy', 'Dupliquer la page', x, y); });
    /* contenu plus long que la feuille : la mise en page est refaite pour tenir */
    l.forEach(function (p) {
      if (!p.data || !CV.modele(p.data.k) || p.data.mini || !contenu(p).some(function (e) { return e.cv && !/^(fond|ini|frise|deco)$/.test(e.cv) && !e.rot && e.y + e.h > p.y + p.h; })) return;
      const tw = 150 / z, y = p.y - s - 7 / z; h += '<g class="cv-pb cv-aj" data-cv="adj:' + p.id + '" role="button" aria-label="Ajuster à la page"><rect x="' + r(p.x) + '" y="' + r(y) + '" width="' + r(tw) + '" height="' + r(s) + '" rx="' + r(8 / z) + '"/><text x="' + r(p.x + tw / 2) + '" y="' + r(y + s / 2 + 4.6 / z) + '" font-size="' + r(13 / z) + '" text-anchor="middle">Ajuster à la page</text></g>';
    });
    const d = l[l.length - 1]; if (d) { const bh = 38 / z, y = d.y + d.h + 14 / z; h += '<g class="cv-pb cv-pa" data-cv="page:' + d.id + '" role="button" aria-label="Ajouter une page"><rect x="' + r(d.x) + '" y="' + r(y) + '" width="' + r(d.w) + '" height="' + r(bh) + '" rx="' + r(8 / z) + '" stroke-width="' + r(1.2 / z) + '"/><text x="' + r(d.x + d.w / 2) + '" y="' + r(y + bh / 2 + 5 / z) + '" font-size="' + r(14 / z) + '" text-anchor="middle">+ Ajouter une page</text></g>'; }
    return h;
  };

  /* ---------- Galerie ---------- */
  let pan = null, cat = 'tous', oeil = null; const VV = '65';
  const petit = function () { return window.innerWidth < 760; };
  /* Aperçus : images prêtes (cv-<clé>.webp), réduites avec soin à la taille exacte de l'écran pour que les lettres restent nettes */
  const VI = new Map();
  function image(k) {
    if (!VI.has(k)) VI.set(k, new Promise(function (ok) { const im = new Image(); im.decoding = 'async'; im.onload = function () { ok(im); }; im.onerror = function () { VI.delete(k); ok(null); }; im.src = (AL.ASSET || '') + 'cv-' + k + '.webp?v=' + VV; }));
    return VI.get(k);
  }
  function peint(c, k, w) {
    const d = Math.min(3, window.devicePixelRatio || 1), W1 = Math.round(w * d), H1 = Math.round(w * H / W * d);
    return image(k).then(function (b) {
      if (!b) return false; const met = function (im) { c.width = W1; c.height = H1; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W1, H1); if (im.close) im.close(); c.classList.add('la'); return true; };
      if (window.createImageBitmap) return createImageBitmap(b, { resizeWidth: W1, resizeHeight: H1, resizeQuality: 'high' }).catch(function () { return b; }).then(met);
      return met(b);
    });
  }
  function remplit(b) { const w = Math.round(b.clientWidth); if (!w || b.dataset.w === String(w)) return; b.dataset.w = w;
    peint(b.querySelector('canvas'), b.dataset.cvm, w).then(function (ok) { const n = +b.dataset.n || 0; if (ok || n > 3) return; b.dataset.n = n + 1; setTimeout(function () { b.dataset.w = ''; if (b.isConnected) remplit(b); }, 400 * (n + 1)); }); }
  function dessinePan() {
    const l = CV.MODELES.filter(function (m) { return cat === 'tous' || m.cats.indexOf(cat) >= 0; });
    pan.querySelector('.cv-cats').innerHTML = CV.CATS.map(function (c) { return '<button type="button" data-cat="' + c[0] + '"' + (c[0] === cat ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + c[1] + '</button>'; }).join('');
    const g = pan.querySelector('.cv-gr'); g.scrollTop = 0; g.classList.toggle('defile', false);
    g.innerHTML = l.map(function (m) { return '<button type="button" class="cv-tu" data-cvm="' + m.k + '" aria-label="Modèle ' + R.esc(m.nom) + '"><canvas></canvas></button>'; }).join('');
    if (oeil) oeil.disconnect();
    if ('IntersectionObserver' in window) { oeil = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) remplit(x.target); }); }, { root: g, rootMargin: '600px 0px' }); g.querySelectorAll('.cv-tu').forEach(function (b) { oeil.observe(b); }); }
    else g.querySelectorAll('.cv-tu').forEach(remplit);
  }

  /* ---------- Aperçu agrandi : le modèle survolé s'affiche en grand à côté de la galerie ---------- */
  let grand = null, tG = 0;
  function loupe(b) {
    clearTimeout(tG);
    if (!b) { if (grand) grand.classList.remove('on'); return; }
    if (petit() || (window.matchMedia && !matchMedia('(hover: hover)').matches)) return;
    const montre = function () {
      if (!b.isConnected || !pan || pan.hidden) return; const s = document.getElementById('al-stage');
      if (!grand) { grand = document.createElement('div'); grand.className = 'cv-gd'; grand.setAttribute('aria-hidden', 'true'); grand.innerHTML = '<canvas></canvas>'; s.appendChild(grand); }
      const h = Math.min(s.clientHeight - 24, 640), w = Math.round(Math.min(h * W / H, s.clientWidth - pan.offsetLeft - pan.offsetWidth - 40)), k = b.dataset.cvm; if (w < 260) return;
      const sr = s.getBoundingClientRect(), br = b.getBoundingClientRect(), hh = w * H / W, y = Math.max(12, Math.min(s.clientHeight - hh - 12, br.top - sr.top + br.height / 2 - hh / 2));
      grand.style.cssText = 'left:' + (pan.offsetLeft + pan.offsetWidth + 14) + 'px;top:' + Math.round(y) + 'px;width:' + w + 'px;height:' + Math.round(hh) + 'px';
      grand.dataset.k = k; const c = document.createElement('canvas'); peint(c, k, w).then(function () { if (grand.dataset.k === k) { grand.replaceChildren(c); grand.classList.add('on'); } });
    };
    if (grand && grand.classList.contains('on')) montre(); else tG = setTimeout(montre, 420);
  }

  /* ---------- Glisser : la vignette suit la souris, puis grandit jusqu'à recouvrir la page ---------- */
  const calme = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  /* page p en pixels d'écran */
  function cadre(p) { const v = E().view, q = document.getElementById('al-svg').getBoundingClientRect(); return { x: q.left + v.x + p.x * v.z, y: q.top + v.y + p.y * v.z, w: p.w * v.z, h: p.h * v.z }; }
  const point = function (x, y) { const v = E().view, q = document.getElementById('al-svg').getBoundingClientRect(); return { x: (x - q.left - v.x) / v.z, y: (y - q.top - v.y) / v.z }; };
  /* halo autour de la page au moment où le modèle se pose */
  function onde(c) {
    if (calme()) return; const o = document.createElement('div'); o.className = 'cv-onde'; o.style.cssText = 'left:' + c.x + 'px;top:' + c.y + 'px;width:' + c.w + 'px;height:' + c.h + 'px'; document.body.appendChild(o);
    const f = function () { o.remove(); }; o.animate([{ boxShadow: '0 0 0 2px rgba(15,76,129,.75), 0 0 14px 4px rgba(15,76,129,.45)' }, { boxShadow: '0 0 0 10px rgba(15,76,129,0), 0 0 70px 34px rgba(15,76,129,0)' }], { duration: 760, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.then(f, f);
  }
  function vol(b) {
    const q = b.getBoundingClientRect(), g = document.createElement('div'), w = q.width, h = q.height; g.className = 'cv-vol';
    g.style.width = w + 'px'; g.style.height = h + 'px'; const c = document.createElement('canvas'), src = b.querySelector('canvas'); c.width = src.width; c.height = src.height; if (src.width) c.getContext('2d').drawImage(src, 0, 0); g.appendChild(c); document.body.appendChild(g);
    peint(c, b.dataset.cvm, Math.max(w, 560)); b.classList.add('pris');
    const V = { x: q.left, y: q.top, r: 0, s: 1, tx: q.left, ty: q.top, ts: 1 }, met = function () { g.style.transform = 'translate3d(' + V.x + 'px,' + V.y + 'px,0) rotate(' + V.r + 'deg) scale(' + V.s + ')'; }; met();
    let raf = 0, vit = 0, fini = false;
    const pas = function () { const dx = V.tx - V.x; V.x += dx * 0.34; V.y += (V.ty - V.y) * 0.34; vit += (dx - vit) * 0.2; V.r = Math.max(-9, Math.min(9, vit * 0.16)); V.s += (V.ts - V.s) * 0.2; met(); raf = requestAnimationFrame(pas); };
    return {
      suit: function (x, y, dedans) { V.tx = x - w / 2; V.ty = y - h * 0.42; V.ts = dedans ? 1.08 : 1; if (calme()) { V.x = V.tx; V.y = V.ty; met(); } else if (!raf) raf = requestAnimationFrame(pas); },
      pose: function (t) {
        cancelAnimationFrame(raf); if (calme()) return Promise.resolve(); g.classList.add('va');
        const a = g.animate([{ transform: g.style.transform }, { transform: 'translate3d(' + (t.x + t.w / 2 - w / 2) + 'px,' + (t.y + t.h / 2 - h / 2) + 'px,0) rotate(0deg) scale(' + t.w / w + ')' }], { duration: 460, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' });
        return a.finished.catch(function () { /* interrompu */ });
      },
      retour: function () { cancelAnimationFrame(raf); const z = b.getBoundingClientRect(), f = this.fin; if (calme()) { f(); return; } g.animate([{ transform: g.style.transform }, { transform: 'translate3d(' + z.left + 'px,' + z.top + 'px,0) rotate(0deg) scale(1)' }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).finished.then(function () { g.remove(); }, function () { g.remove(); }); b.classList.remove('pris'); },
      fin: function () { if (fini) return; fini = true; cancelAnimationFrame(raf); b.classList.remove('pris'); const f = function () { g.remove(); }; if (calme()) { f(); return; } g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished.then(f, f); }
    };
  }
  let pris = null, clicMort = 0;
  function saisit(e) {
    const b = e.target.closest('.cv-tu'); if (!b || e.button || e.pointerType === 'touch') return;
    pris = { b: b, x: e.clientX, y: e.clientY, id: e.pointerId, v: null }; e.preventDefault(); b.focus({ preventScroll: true });
    document.addEventListener('pointermove', bougeVol); document.addEventListener('pointerup', lache); document.addEventListener('pointercancel', annule); document.addEventListener('keydown', echap, true);
  }
  function bougeVol(e) {
    if (!pris || e.pointerId !== pris.id) return;
    if (!pris.v) { if (Math.hypot(e.clientX - pris.x, e.clientY - pris.y) < 6) return; loupe(null); pris.v = vol(pris.b); document.body.classList.add('cv-tient'); }
    const s = document.getElementById('al-stage').getBoundingClientRect(), pr = pan.classList.contains('ferme') ? s.left : pan.getBoundingClientRect().right, d = e.clientX > pr && e.clientX < s.right && e.clientY > s.top && e.clientY < s.bottom;
    pris.d = d; pris.v.suit(e.clientX, e.clientY, d); CV.vise(d ? point(e.clientX, e.clientY) : null);
  }
  function relache() { document.removeEventListener('pointermove', bougeVol); document.removeEventListener('pointerup', lache); document.removeEventListener('pointercancel', annule); document.removeEventListener('keydown', echap, true); document.body.classList.remove('cv-tient'); CV.vise(null); const q = pris; pris = null; return q; }
  function lache(e) { if (!pris || e.pointerId !== pris.id) return; const q = relache(); if (!q.v) return; clicMort = performance.now(); if (q.d) CV.applique(q.b.dataset.cvm, point(e.clientX, e.clientY), q.v); else q.v.retour(); }
  function annule() { const q = relache(); if (q && q.v) q.v.retour(); }
  function echap(e) { if (e.key === 'Escape') { e.stopPropagation(); annule(); } }

  function plie(f) {
    if (!pan) return; pan.classList.toggle('ferme', !!f);
    const b = pan.querySelector('.cv-pli'); b.setAttribute('aria-label', f ? 'Afficher les modèles' : 'Masquer les modèles'); b.title = f ? 'Afficher les modèles' : 'Masquer les modèles';
    const t = document.querySelector('#al-toolbar [data-k="cv:gal"]'); if (t) t.classList.toggle('on', !f);
    if (!petit()) E().fit();
  }
  function creePan() {
    pan = document.createElement('aside'); pan.className = 'cv-pan'; pan.id = 'cv-pan'; pan.setAttribute('aria-label', 'Modèles de CV');
    pan.innerHTML = '<div class="cv-in"><header class="cv-h"><b>Modèles de CV</b><button type="button" class="cv-x" aria-label="Fermer">' + AL.ui('close', 16) + '</button></header><div class="cv-cats"></div><div class="cv-gr"></div></div><button type="button" class="cv-pli">' + AL.ui('chevronLeft', 16) + '</button>';
    document.getElementById('al-stage').appendChild(pan);
    pan.addEventListener('click', function (e) {
      if (e.target.closest('.cv-pli')) { plie(!pan.classList.contains('ferme')); return; }
      if (e.target.closest('.cv-x')) { plie(true); return; }
      const c = e.target.closest('[data-cat]'); if (c) { cat = c.dataset.cat; dessinePan(); return; }
      const m = e.target.closest('[data-cvm]'); if (m && performance.now() - clicMort > 250) { loupe(null); CV.applique(m.dataset.cvm, null, petit() || E().guest || E().readonly ? null : vol(m)); }
    });
    pan.addEventListener('pointerdown', saisit);
    pan.addEventListener('pointerover', function (e) { if (e.pointerType === 'touch' || pris) return; loupe(e.target.closest('.cv-tu')); });
    pan.addEventListener('pointerleave', function () { loupe(null); });
    pan.querySelector('.cv-gr').addEventListener('scroll', function () { loupe(null); }, { passive: true });
    if ('ResizeObserver' in window) { let t = 0; new ResizeObserver(function () { clearTimeout(t); t = setTimeout(function () { pan.querySelectorAll('.cv-tu[data-w]').forEach(remplit); }, 160); }).observe(pan); }
    pan.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });
    dessinePan();
  }
  /* page visée pendant le glisser */
  let cible = null;
  CV.vise = function (pt) { const p = pt && pages().length ? courante(pt) : null; if (p === cible) return; cible = p; E().queueRender(); };
  CV.cible = function () { return cible; };
  /* place prise par la galerie à gauche et les propriétés à droite : la page se centre entre les deux */
  CV.marge = function () { const s = document.getElementById('al-stage'), w = s ? s.clientWidth : 0, g = pan && !pan.hidden && !pan.classList.contains('ferme') && !petit() ? pan.offsetLeft + pan.offsetWidth + 14 : 74, d = w - g > 900 ? 308 : 0; return { g: g, d: d }; };

  /* Ouverture d'un tableau */
  CV.ouvre = function (board) {
    const on = board.tool === 'cv' && !E().readonlyVue;
    if (!on) { if (pan) pan.hidden = true; return; }
    if (!pan) creePan(); pan.hidden = false;
    const l = pages(board), a = l.length === 1 && l[0].data && l[0].data.auto;
    if (!l.length) board.elements.unshift(page(0, 0, 1));
    if (a) {
      const m = CV.modele(a); prets(m).then(function () { if (E().board !== board || !(l[0].data && l[0].data.auto)) return; R.clearCache(); delete l[0].data; const nv = pose(l[0], m, CV.personne(m.qui), m.qui); board.elements = nv; E().render(); });
    }
    if (CV.sansPhoto(board)) CV.repare(board).then(function (ok) { if (!ok) return; R.clearCache(); if (E().board === board) E().render(); AL.store.touch(true); });
    plie(petit() && board.elements.length > 1);
  };

  /* ---------- Exports : page exacte, sans marge ; le PDF garde un texte sélectionnable (lu par les logiciels de recrutement) ---------- */
  function svgPage(board, p, css, larg) {
    const els = contenu(p, board.elements), b = { tool: 'cv', elements: els };
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + (larg || W) + '" height="' + Math.round((larg || W) * H / W) + '" viewBox="' + p.x + ' ' + p.y + ' ' + W + ' ' + H + '"><defs>' + R.DEFS + (css ? '<style>' + css + '</style>' : '') + '</defs><rect x="' + p.x + '" y="' + p.y + '" width="' + W + '" height="' + H + '" fill="' + (/^#[0-9a-f]{3,8}$/i.test(p.fill || '') ? p.fill : '#FFFFFF') + '"/>' + R.renderBoard(b, {}) + '</svg>';
  }
  function toile(svg, w) {
    return new Promise(function (ok, ko) {
      const im = new Image(), h = Math.round(w * H / W); im.onerror = function () { ko(new Error('image')); };
      im.onload = function () { const f = function () { try { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); ok(c); } catch (e) { ko(e); } }; (im.decode ? im.decode().catch(function () { /* déjà lisible */ }) : Promise.resolve()).then(function () { setTimeout(f, 120); }); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  const blob = function (c, t, q) { return new Promise(function (ok, ko) { c.toBlob(function (b) { if (b) ok(b); else ko(new Error('image')); }, t, q); }); };
  /* lignes de texte d'une page : position, longueur et corps, lus sur le dessin lui-même */
  const CP = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
  function octets(t) { let o = ''; Array.from(t.normalize('NFC').replace(/[\u00A0\u202F\u2009]/g, ' ').replace(/[\u2010\u2011\u2212]/g, '-')).forEach(function (c) { const n = CP[c] || c.codePointAt(0); if ((n >= 32 && n < 127) || (n >= 128 && n < 256)) o += (n === 40 || n === 41 || n === 92 ? '\\' : '') + String.fromCharCode(n); }); return o; }
  function lignesTexte(svg) {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + W + 'px;height:' + H + 'px;visibility:hidden;pointer-events:none'; d.innerHTML = svg; document.body.appendChild(d);
    const out = [], s = d.querySelector('svg'), cx = document.createElement('canvas').getContext('2d'), base = s.getScreenCTM().inverse();
    s.querySelectorAll('text').forEach(function (t) {
      const m = base.multiply(t.getScreenCTM()), fs = parseFloat(t.getAttribute('font-size')) || 12, pal = parseFloat(t.getAttribute('fill-opacity')); if (pal && pal < 0.1) return;
      (t.children.length ? Array.from(t.children) : [t]).forEach(function (q) {
        const tx = (q.textContent || '').trim(); if (!tx) return; let a; try { a = q.getStartPositionOfChar(0); } catch (e) { return; }
        cx.font = fs + 'px Helvetica, Arial, "Liberation Sans", sans-serif'; const l = q.getComputedTextLength(), r = cx.measureText(tx).width || 1;
        out.push({ t: tx, x: m.a * a.x + m.c * a.y + m.e, y: m.b * a.x + m.d * a.y + m.f, a: Math.atan2(m.b, m.a), fs: fs * Math.hypot(m.a, m.b), z: Math.max(20, Math.min(300, 100 * l / r)) });
      });
    });
    d.remove(); return out;
  }
  function pdf(pgs, titre, auteur) {
    const parts = [], offs = [], hex = function (t) { let h = 'FEFF'; for (let i = 0; i < t.length; i++) h += ('000' + t.charCodeAt(i).toString(16)).slice(-4); return '<' + h.toUpperCase() + '>'; }; let len = 0;
    const add = function (p) { let u = p; if (typeof p === 'string') { u = new Uint8Array(p.length); for (let i = 0; i < p.length; i++) u[i] = p.charCodeAt(i) & 255; } parts.push(u); len += u.length; }, obj = function (n, b) { offs[n] = len; add(n + ' 0 obj\n'); b.forEach(add); add('\nendobj\n'); };
    const PW = 595.28, PH = 841.89, k = PW / W, n = pgs.length, f = function (v) { return v.toFixed(3); };
    add('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n'); obj(1, ['<< /Type /Catalog /Pages 2 0 R /Lang (fr-FR) /ViewerPreferences << /DisplayDocTitle true >> >>']); obj(2, ['<< /Type /Pages /Kids [' + pgs.map(function (x, i) { return (5 + i * 3) + ' 0 R'; }).join(' ') + '] /Count ' + n + ' >>']);
    obj(3, ['<< /Title ' + hex(titre) + (auteur ? ' /Author ' + hex(auteur) : '') + ' /Creator ' + hex('Atelier BMH') + ' >>']); obj(4, ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']);
    pgs.forEach(function (p, i) {
      const o = 5 + i * 3; let cs = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q\nBT 3 Tr\n';
      p.txt.forEach(function (l) { const t = octets(l.t); if (!t) return; const c = Math.cos(-l.a), s = Math.sin(-l.a); cs += '/F1 ' + f(l.fs * k) + ' Tf ' + f(l.z) + ' Tz ' + f(c) + ' ' + f(s) + ' ' + f(-s) + ' ' + f(c) + ' ' + f(l.x * k) + ' ' + f(PH - l.y * k) + ' Tm (' + t + ') Tj\n'; });
      cs += 'ET';
      obj(o, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (o + 1) + ' 0 R >> /Font << /F1 4 0 R >> >> /Contents ' + (o + 2) + ' 0 R >>']);
      obj(o + 1, ['<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n', p.jpg, '\nendstream']);
      obj(o + 2, ['<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream']);
    });
    const tot = 5 + n * 3, xr = len; let t = 'xref\n0 ' + tot + '\n0000000000 65535 f \n'; for (let q = 1; q < tot; q++) t += ('0000000000' + offs[q]).slice(-10) + ' 00000 n \n';
    add(t + 'trailer\n<< /Size ' + tot + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xr + '\n%%EOF\n'); return new Blob(parts, { type: 'application/pdf' });
  }
  const nomFichier = function (b) { return (b.name || 'CV').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'CV'; };
  function auteurDe(board, l) { const c = l.length ? contenu(l[0], board.elements) : [], t = function (r) { const e = c.find(function (q) { return q.cv === r; }); return e ? String(e.text || '').trim() : ''; }; return (t('nomc') || (t('prenom') + ' ' + t('nom'))).replace(/\s+/g, ' ').trim().slice(0, 120); }
  CV.exporte = function (type, board) {
    board = board || E().board; const l = pages(board); if (!l.length) return Promise.resolve();
    const noms = []; board.elements.forEach(function (e) { if (e.font && noms.indexOf(e.font) < 0) noms.push(e.font); });
    return AL.FONTS.pretes(noms).then(function () { R.clearCache(); return AL.FONTS.css(board.elements); }).then(function (css) {
      const nf = nomFichier(board), suf = function (i) { return l.length > 1 ? ' – page ' + (i + 1) : ''; };
      if (type === 'svg') { l.forEach(function (p, i) { AL.download(nf + suf(i) + '.svg', '<?xml version="1.0" encoding="UTF-8"?>\n' + svgPage(board, p, css), 'image/svg+xml'); }); return; }
      const out = [];
      return l.reduce(function (s, p, i) {
        return s.then(function () {
          if (type === 'png') return toile(svgPage(board, p, css, 1588), 1588).then(function (c) { return blob(c, 'image/png'); }).then(function (b) { AL.download(nf + suf(i) + '.png', b); });
          const w = 2480; return toile(svgPage(board, p, css, w), w).then(function (c) { return blob(c, 'image/jpeg', 0.93).then(function (b) { return b.arrayBuffer(); }).then(function (a) { out.push({ jpg: new Uint8Array(a), w: c.width, h: c.height, txt: lignesTexte(svgPage(board, p, '')) }); }); });
        });
      }, Promise.resolve()).then(function () { if (type === 'pdf') AL.download(nf + '.pdf', pdf(out, board.name || 'CV', auteurDe(board, l))); });
    }).catch(function () { AL.toast('Export impossible, réessayez', 'error'); });
  };
})(window.AL);
