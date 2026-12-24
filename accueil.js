/* Atelier BMH — page d'accueil (visiteurs sans compte, et après la déconnexion)
   Carrousel 3D des exemples, défilé des méthodes, tableaux animés, vitrine par famille.
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function () {
  'use strict';
  const AL = window.AL;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = { J: '#FBBF24', R: '#DC2626', V: '#15803D', B: '#0F4C81', K: '#1F2937', W: '#FFFFFF', M: '#360617' };

  /* Familles et accroches de chaque outil */
  const FAM = [
    { k: 'flux', t: 'Cartographie des flux', c: C.B, tools: ['vsm', 'flux', 'spaghetti', 'deroulement', 'plan'] },
    { k: 'ana', t: 'Analyse et causes', c: C.V, tools: ['sipoc', 'ishikawa', 'cinqp', 'qqoqccp', 'pareto', 'amdec', 'swot', 'voc', 'mindmap'] },
    { k: 'pil', t: 'Pilotage et amélioration', c: C.M, tools: ['pdca', 'a3', 'gaineffort', 'risques', 'qse', 'gemba', 'visuel'] },
    { k: 'perf', t: 'Performance industrielle', c: C.R, tools: ['trs', 'yamazumi', 'smed', 'polyvalence', 'troism'] },
    { k: 'sc', t: 'Supply chain et transport', c: C.K, tools: ['ddmrp', 'abc', 'kraljic', 'chargement', 'tournee'] },
    { k: 'proj', t: 'Projet et terrain', c: C.J, tools: ['gantt', 'raci', 'kanban', 'cinqs', 'cv'] }
  ];
  const TAG = {
    vsm: 'Voir la valeur, chasser l’attente.', flux: 'Matière, information, argent.', sipoc: 'Le processus d’un seul regard.',
    swot: 'Forces, faiblesses, cap.', pdca: 'Planifier, faire, vérifier, agir.', ishikawa: 'Remonter aux vraies causes.',
    cinqp: 'Creuser jusqu’à la racine.', qqoqccp: 'Poser le problème, sans oubli.', kanban: 'Le travail qui avance, en vrai.',
    cinqs: 'Un poste net, un poste sûr.', deroulement: 'Chaque étape, chaque minute.', troism: 'Muda, Mura, Muri sous contrôle.',
    yamazumi: 'Équilibrer la charge au takt.', trs: 'La performance réelle de la ligne.', ddmrp: 'Des tampons qui suivent la demande.',
    gemba: 'Voir le terrain tel qu’il est.', visuel: 'Le point SQCDP, chaque matin.', qse: 'Qualité, sécurité, environnement.',
    risques: 'Anticiper avant d’agir.', voc: 'La voix du client, mesurée.', spaghetti: 'Les déplacements mis à nu.',
    plan: 'Implanter, puis visiter.', mindmap: 'Toutes les idées, reliées.',
    a3: 'Tout le problème sur une page.', pareto: 'Les causes qui pèsent le plus.', smed: 'Changer de série en minutes.',
    gaineffort: 'D’abord les gains rapides.', gantt: 'Chaque tâche à sa date.', raci: 'Un rôle clair pour chacun.',
    amdec: 'Prévenir la panne avant qu’elle arrive.', polyvalence: 'Les compétences de l’équipe, d’un coup d’œil.', chargement: 'Chaque palette à sa place.',
    tournee: 'Moins de kilomètres, plus de livraisons.', abc: 'Gérer chaque article selon son poids.', kraljic: 'Une stratégie par famille d’achat.',
    cv: 'Un modèle, vos mots, un PDF.'
  };
  const famOf = function (t) { for (let i = 0; i < FAM.length; i++) if (FAM[i].tools.indexOf(t) >= 0) return FAM[i]; return FAM[0]; };
  function list() { return (AL.TOOL_ORDER || []).filter(function (t) { return t !== 'libre' && AL.TOOLS[t]; }); }
  /* Aperçus des exemples : images prêtes (vignette-<outil>.webp), chargées seulement quand elles
     approchent de l'écran ; si une image manque, l'aperçu est dessiné sur place. */
  const VIGN_V = '20';
  /* sizes : largeur affichée ; le navigateur prend alors l'image de 360, 540 ou 720 pixels la plus proche
     (une image trop grande réduite pendant le mouvement du carrousel paraît floue) */
  function thumbHTML(t, sizes) {
    const u = AL.ASSET + 'vignette-' + t, v = '.webp?v=' + VIGN_V;
    return '<img class="thumb" src="' + u + v + '"' + (sizes ? ' srcset="' + u + '-360' + v + ' 360w, ' + u + '-540' + v + ' 540w, ' + u + v + ' 720w" sizes="' + sizes + '"' : '') +
      ' alt="" loading="lazy" decoding="async" draggable="false" data-vt="' + t + '">';
  }
  function dessine(t) {
    try { const b = AL.demoBoard && AL.demoBoard(t); if (b && AL.thumbOf) return AL.thumbOf(b); } catch (e) { /* aperçu indisponible */ }
    return '<span class="lp-ph">' + AL.icon(AL.TOOLS[t].icon, 64) + '</span>';
  }
  document.addEventListener('error', function (e) {
    const im = e.target;
    if (!im || im.tagName !== 'IMG' || !im.dataset || !im.dataset.vt || im.dataset.repli) return;
    im.dataset.repli = '1';
    const t = im.dataset.vt;
    setTimeout(function () { if (im.isConnected) im.outerHTML = dessine(t); }, 0);
  }, true);

  let built = false, alive = false, main = null;
  const timers = [];
  const every = function (fn, ms) { const id = setInterval(function () { if (alive && !document.hidden) fn(); }, ms); timers.push(id); return id; };

  /* ---------- Apparition au défilement ---------- */
  let io = null;
  function reveal(root) {
    const els = root.querySelectorAll('[data-rv]');
    if (REDUCED || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); if (e.dataset.anim && ANIM[e.dataset.anim]) ANIM[e.dataset.anim](e); }); return; }
    io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        const el = x.target, sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
        el.style.setProperty('--d', Math.min(6, Math.max(0, sib)) * 70 + 'ms');
        el.classList.add('in'); io.unobserve(el);
        if (el.dataset.anim && ANIM[el.dataset.anim]) ANIM[el.dataset.anim](el);
      });
    }, { root: null, threshold: 0.18 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- Titre : le mot suit l'outil au centre du carrousel ---------- */
  const ROTW = { vsm: 'la VSM', flux: 'la carte des flux', sipoc: 'le SIPOC', swot: 'le SWOT', pdca: 'le PDCA', a3: 'le rapport A3', ishikawa: 'l’Ishikawa', cinqp: 'les 5 Pourquoi',
    qqoqccp: 'le QQOQCCP', pareto: 'le Pareto', amdec: 'l’AMDEC', kanban: 'le Kanban', gantt: 'le Gantt', raci: 'le RACI', gaineffort: 'le tri des idées', cinqs: 'les 5S',
    deroulement: 'le déroulement', troism: 'les 3M', yamazumi: 'le Yamazumi', trs: 'le TRS', smed: 'le SMED', polyvalence: 'la polyvalence', ddmrp: 'le DDMRP', abc: 'l’ABC / XYZ',
    kraljic: 'la matrice Kraljic', chargement: 'le plan de chargement', tournee: 'la tournée', gemba: 'le Gemba', visuel: 'le SQCDP', qse: 'le QSE', risques: 'l’analyse des risques', voc: 'la voix du client',
    spaghetti: 'le spaghetti', plan: 'le plan 2D / 3D', mindmap: 'la carte mentale', cv: 'le CV' };
  function setRot(txt) {
    const box = $('#lp-rot'); if (!box) return;
    const old = box.querySelector('.lp-rot-i:not(.leave)');
    if (old && old.textContent === txt) return;
    if (REDUCED || !old) { box.innerHTML = '<span class="lp-rot-i">' + esc(txt) + '</span>'; return; }
    const nw = document.createElement('span');
    nw.className = 'lp-rot-i enter'; nw.textContent = txt;
    box.style.width = box.offsetWidth + 'px';
    box.appendChild(nw);
    const w = nw.offsetWidth;
    old.classList.add('leave');
    requestAnimationFrame(function () { requestAnimationFrame(function () { nw.classList.remove('enter'); box.style.width = w + 'px'; }); });
    clearTimeout(box._t);
    box._t = setTimeout(function () { box.querySelectorAll('.lp-rot-i.leave').forEach(function (x) { x.remove(); }); box.style.width = ''; }, 560);
  }

  /* ---------- Photos en fondu derrière le haut de page ---------- */
  function photos() {
    if (REDUCED) return;
    /* Diapositives relues à chaque tour : l'administrateur peut changer la série */
    every(function () {
      const sl = document.querySelectorAll('#lp-photo i'); if (sl.length < 2) return;
      let i = Array.prototype.findIndex.call(sl, function (x) { return x.classList.contains('on'); });
      if (i >= 0) sl[i].classList.remove('on');
      sl[(i + 1) % sl.length].classList.add('on');
    }, 6500);
  }

  /* ================= Carrousel cylindrique des exemples ================= */
  const ring = { pos: 0, target: 0, vel: 0, drag: null, raf: 0, auto: !REDUCED, last: 0, cards: [], n: 0, idx: -1 };
  function buildRing() {
    const el = $('#lp-ring'), T = list(); ring.n = T.length;
    el.innerHTML = T.map(function (t, i) {
      const f = famOf(t);
      return '<button type="button" class="lp-rc" data-i="' + i + '" data-tool="' + t + '" style="--fc:' + f.c + '"><span class="lp-rc-img" data-thumb="' + t + '">' + thumbHTML(t, '(max-width: 760px) 176px, 230px') + '</span>' +
        '<span class="lp-rc-cap"><b>' + esc(AL.TOOLS[t].name) + '</b><small>' + esc(AL.TOOLS[t].example || '') + '</small></span></button>';
    }).join('');
    ring.cards = Array.prototype.slice.call(el.children);
    if ($('#lp-ticks')) $('#lp-ticks').innerHTML = T.map(function (t, i) { return '<i data-i="' + i + '"></i>'; }).join('');
    bindRing(el);
    ringFrame();
  }
  function geom() {
    const el = $('#lp-ring'), w = el.clientWidth || 1200, small = w < 760;
    const g = { cw: small ? 200 : 280, ch: small ? 150 : 196, R: small ? 620 : 1050, step: small ? 21 : 16.5, lift: small ? 0.5 : 0.58 };
    /* Cartes dessinées à la taille où la carte du centre s'affiche : celle-ci est montrée à l'échelle 1, sans
       agrandissement ni réduction, donc nette ; les autres gardent exactement leur taille apparente */
    if (!ring.P) ring.P = parseFloat(getComputedStyle(el).perspective) || 1150;
    const zf = -g.R + g.R * g.lift + 140, k = 1.12 * ring.P / (ring.P - zf);
    g.bw = 2 * Math.round(g.cw * k / 2); g.bh = 2 * Math.round(g.ch * k / 2);
    return g;
  }
  function ringFrame() {
    const g = geom(), n = ring.n, el = $('#lp-ring'), s0 = g.cw / g.bw;
    el.style.setProperty('--k', s0.toFixed(4));
    el.classList.toggle('moving', !!(ring.drag || ring.raf));
    ring.cards.forEach(function (c, i) {
      let d = i - ring.pos; d = ((d % n) + n + n / 2) % n - n / 2;
      const a = d * g.step, rad = a * Math.PI / 180, ad = Math.abs(d);
      if (Math.abs(a) > 84) { c.style.opacity = '0'; c.style.pointerEvents = 'none'; c.style.visibility = 'hidden'; return; }
      const x = Math.sin(rad) * g.R, z = -Math.cos(rad) * g.R + g.R * g.lift, f = Math.max(0, 1 - ad);
      c.style.visibility = 'visible'; c.style.pointerEvents = 'auto';
      c.style.width = g.bw + 'px'; c.style.height = g.bh + 'px'; c.style.marginLeft = (-g.bw / 2) + 'px'; c.style.marginTop = (-g.bh / 2) + 'px';
      c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + (z + f * 140).toFixed(1) + 'px) rotateY(' + (-a).toFixed(2) + 'deg) scale(' + ((1 + f * 0.12) * s0).toFixed(4) + ')';
      c.style.opacity = String(Math.min(1, (84 - Math.abs(a)) / 18));
      c.style.zIndex = String(1000 - Math.round(ad * 10));
      c.classList.toggle('on', ad < 0.5);
    });
    const idx = ((Math.round(ring.pos) % n) + n) % n;
    if (idx !== ring.idx) { ring.idx = idx; ringInfo(idx); }
    if (!ring.drag && !ring.raf) settle();
  }
  /* À l'arrêt : la carte du centre passe en position plane, calée sur les pixels de l'écran, et les cartes
     sont redessinées tout de suite à leur taille (pendant le mouvement, le navigateur garde un dessin figé) */
  function settle() {
    const c = ring.cards.filter(function (x) { return x.classList.contains('on'); })[0];
    if (!c || Math.abs(ring.pos - Math.round(ring.pos)) > 0.001) return;
    const r3 = c.getBoundingClientRect();
    c.style.transform = 'none';
    const r2 = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const snap = function (v) { return Math.round(v * dpr) / dpr; };
    c.style.transform = 'translate(' + (snap(r3.left + (r3.width - r2.width) / 2) - r2.left).toFixed(3) + 'px,' + (snap(r3.top + (r3.height - r2.height) / 2) - r2.top).toFixed(3) + 'px)';
  }
  function ringInfo(i) {
    const t = list()[i], T = AL.TOOLS[t];
    const ti = $('#lp-gal-title');
    ti.style.setProperty('--fc', famOf(t).c);
    ti.innerHTML = '<span class="lp-gt-ic">' + AL.icon(T.icon, 30) + '</span><span class="lp-gt-t"><b>' + esc(T.name) + '</b><span>' + esc(TAG[t] || '') + '</span></span>';
    setRot(ROTW[t] || T.name);
    document.querySelectorAll('#lp-ticks i').forEach(function (k, j) { k.classList.toggle('on', j === i); });
  }
  function ringGo(target) {
    ring.target = target; cancelAnimationFrame(ring.raf);
    const from = ring.pos, t0 = performance.now(), D = REDUCED ? 1 : 700;
    const step = function (now) {
      const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 4);
      ring.pos = from + (target - from) * e;
      ring.raf = k < 1 ? requestAnimationFrame(step) : 0;
      ringFrame();
    };
    ring.raf = requestAnimationFrame(step);
  }
  function ringNext(dir) { ringGo(Math.round(ring.target) + dir); ring.last = performance.now(); }
  function bindRing(el) {
    let moved = 0;
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      cancelAnimationFrame(ring.raf); ring.raf = 0;
      ring.drag = { x: e.clientX, p: ring.pos, t: performance.now(), lx: e.clientX, lt: performance.now(), card: e.target.closest('.lp-rc') }; moved = 0;
      ring.vel = 0; el.setPointerCapture(e.pointerId); el.classList.add('grab');
    });
    el.addEventListener('pointermove', function (e) {
      const d = ring.drag; if (!d) return;
      const g = geom(), px = g.cw * 0.78, now = performance.now();
      moved = Math.max(moved, Math.abs(e.clientX - d.x));
      ring.vel = (d.lx - e.clientX) / px / Math.max(8, now - d.lt) * 16; d.lx = e.clientX; d.lt = now;
      ring.pos = d.p - (e.clientX - d.x) / px; ringFrame();
    });
    const up = function (e) {
      const d = ring.drag; if (!d) return;
      ring.drag = null; el.classList.remove('grab'); ring.last = performance.now();
      if (moved < 6) {
        const c = d.card;
        if (c) { const i = +c.dataset.i, n = ring.n; let dd = i - ring.pos; dd = ((dd % n) + n + n / 2) % n - n / 2; if (Math.abs(dd) < 0.5) openTool(c.dataset.tool); else ringGo(Math.round(ring.pos + dd)); }
        else ringGo(Math.round(ring.pos));
        return;
      }
      ringGo(Math.round(ring.pos + ring.vel * 6));
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { ringNext(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { ringNext(-1); e.preventDefault(); }
    });
    if ($('#lp-ticks')) $('#lp-ticks').addEventListener('click', function (e) { const k = e.target.closest('i'); if (!k) return; const n = ring.n; let dd = +k.dataset.i - ring.pos; dd = ((dd % n) + n + n / 2) % n - n / 2; ringGo(Math.round(ring.pos + dd)); ring.last = performance.now(); });
    window.addEventListener('resize', function () { if (alive) ringFrame(); });
    every(function () { if (ring.auto && !ring.drag && performance.now() - ring.last > 4000) ringNext(1); }, 3200);
  }
  function setPlay(on) { ring.auto = on; const b = $('#lp-play'); if (!b) return; b.classList.toggle('off', !on); b.setAttribute('aria-label', on ? 'Pause' : 'Lecture'); }

  /* ---------- Défilé des méthodes ---------- */
  function marquee() {
    const T = list(), half = Math.ceil(T.length / 2);
    const chip = function (t) { return '<span class="lp-chip" style="--fc:' + famOf(t).c + '">' + AL.icon(AL.TOOLS[t].icon, 26) + '<b>' + esc(AL.TOOLS[t].full) + '</b></span>'; };
    [[T.slice(0, half), '#lp-m1'], [T.slice(half), '#lp-m2']].forEach(function (q) { const h = q[0].map(chip).join(''); $(q[1]).innerHTML = h + h; });
  }

  /* ================= Tableaux animés ================= */
  const ANIM = {};
  /* Petites icônes des têtes de colonnes et des indicateurs, comme sur les vrais tableaux */
  const SVGI = {
    list: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="3.2"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="10" fill="#fff"/><path d="M10 7.8l6 4.2-6 4.2z" fill="#2563EB"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="10" fill="#fff"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#22A04B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    done: '<svg viewBox="0 0 24 24" width="15" height="15"><circle cx="12" cy="12" r="10" fill="#22A04B"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cal: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="#6B7280" stroke-width="2.2"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    blue: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 4.5l13 7.5-13 7.5z" fill="#2563EB"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="10" fill="#F5A524"/><path d="M12 6.5V12l3.5 2" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="10" fill="#22A04B"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    hclock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };
  /* Pictogrammes en couleur des cartes Planning et Pareto */
  const PICT = {
    gantt: '<svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true"><rect x="5" y="8" width="54" height="50" rx="8" fill="#fff" stroke="#1F2937" stroke-width="3.5"/><path d="M5 16a8 8 0 0 1 8-8h38a8 8 0 0 1 8 8v4H5z" fill="#DC2626"/><path d="M18 4v9M46 4v9" stroke="#1F2937" stroke-width="4" stroke-linecap="round"/><rect x="11" y="26" width="24" height="7" rx="3.5" fill="#0F4C81"/><rect x="22" y="37" width="24" height="7" rx="3.5" fill="#FBBF24"/><rect x="31" y="48" width="20" height="6" rx="3" fill="#15803D"/><path d="M40 23v32" stroke="#DC2626" stroke-width="2.2" stroke-dasharray="3 2.5"/></svg>',
    pareto: '<svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="10" fill="#fff" stroke="#1F2937" stroke-width="3.5"/><path d="M10 51h44" stroke="#1F2937" stroke-width="2.5" stroke-linecap="round"/><rect x="12" y="19" width="8" height="32" rx="1.5" fill="#DC2626"/><rect x="22" y="29" width="8" height="22" rx="1.5" fill="#F28C28"/><rect x="32" y="37" width="8" height="14" rx="1.5" fill="#FBBF24"/><rect x="42" y="43" width="8" height="8" rx="1.5" fill="#9CA3AF"/><path d="M16 27L26 18L36 13.5L46 11" fill="none" stroke="#0F4C81" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><g fill="#0F4C81" stroke="#fff" stroke-width="1.4"><circle cx="16" cy="27" r="3"/><circle cx="26" cy="18" r="3"/><circle cx="36" cy="13.5" r="3"/><circle cx="46" cy="11" r="3"/></g></svg>'
  };

  /* Kanban : quatre colonnes comme le vrai tableau, une carte avance toutes les 2 secondes */
  ANIM.kanban = function () {
    const box = $('#lp-kb');
    const cols = [['À faire', '#64748B', 'list'], ['En cours', '#2563EB', 'play'], ['En revue', '#F28C28', 'search'], ['Terminé', '#22A04B', 'check']];
    const TG = { Production: '#2563EB', Qualité: '#16A34A', Maintenance: '#EA580C', Logistique: '#7C3AED', Sécurité: '#0D9488', Formation: '#0284C7' };
    const cards = [
      ['Mettre à jour la procédure de sécurité', 'Sécurité', '28/11', 'ML', '#0F4C81'],
      ['Commander les pièces du convoyeur', 'Maintenance', '29/11', 'SA', '#DC2626'],
      ['Réduire le changement de série', 'Production', '27/11', 'BH', '#360617'],
      ['Améliorer le flux logistique', 'Logistique', '28/11', 'JP', '#15803D'],
      ['Réaliser un audit 5S atelier', 'Qualité', '27/11', 'AK', '#7C3AED'],
      ['Nettoyer la zone de stockage', 'Formation', '24/11', 'CM', '#EA580C']
    ];
    box.innerHTML = cols.map(function (c, i) { return '<div class="lp-kcol" data-c="' + i + '" style="--kc:' + c[1] + '"><h4>' + SVGI[c[2]] + '<span>' + c[0] + '</span><em>0</em></h4><div class="lp-klist"></div></div>'; }).join('');
    const lists = box.querySelectorAll('.lp-klist');
    const place = [0, 0, 1, 1, 2, 3];
    cards.forEach(function (c, i) {
      const d = document.createElement('div'); d.className = 'lp-kcard';
      d.innerHTML = '<p>' + SVGI.done + '<span>' + esc(c[0]) + '</span></p><span class="lp-ktag" style="--tc:' + TG[c[1]] + '">' + c[1] + '</span><footer>' + SVGI.cal + '<small>' + c[2] + '/2026</small><span class="lp-av" style="background:' + c[4] + '">' + c[3] + '</span></footer>';
      lists[place[i]].appendChild(d);
    });
    const count = function () { box.querySelectorAll('.lp-kcol').forEach(function (k) { k.querySelector('em').textContent = k.querySelectorAll('.lp-kcard').length; }); };
    count();
    if (REDUCED) return;
    let turn = 0;
    every(function () {
      /* FLIP : on mesure, on déplace, on anime le décalage */
      const all = Array.prototype.slice.call(box.querySelectorAll('.lp-kcard'));
      const first = new Map(); all.forEach(function (c) { first.set(c, c.getBoundingClientRect()); });
      let card = null;
      for (let k = 0; k < 3 && !card; k++) {
        const s = 2 - ((turn + k) % 3), src = lists[s], dst = lists[s + 1], c = src.querySelector('.lp-kcard');
        if (!c) continue;
        if (s === 2 && dst.children.length >= 2 && lists[0].children.length < 3) lists[0].appendChild(dst.lastElementChild);
        if (dst.children.length >= 3) continue;
        dst.insertBefore(c, dst.firstChild); card = c;
      }
      if (!card && lists[3].children.length) lists[0].appendChild(lists[3].lastElementChild);
      if (card) { card.classList.add('moved'); setTimeout(function () { card.classList.remove('moved'); }, 900); }
      all.forEach(function (c) {
        const a = first.get(c), b = c.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        c.style.transition = 'none'; c.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.transition = 'transform .62s cubic-bezier(.22,1,.36,1)'; c.style.transform = ''; }); });
      });
      turn++; count();
    }, 2100);
  };
  /* PDCA : la roue monte la pente, la cale empêche de redescendre */
  ANIM.pdca = function () {
    const q = [['P', C.B, 'Plan'], ['D', C.V, 'Do'], ['C', C.J, 'Check'], ['A', C.R, 'Act']];
    let seg = '';
    q.forEach(function (x, i) {
      const a0 = (i * 90 - 90) * Math.PI / 180, a1 = ((i + 1) * 90 - 90) * Math.PI / 180, r = 46;
      seg += '<path d="M0 0L' + (r * Math.cos(a0)).toFixed(2) + ' ' + (r * Math.sin(a0)).toFixed(2) + 'A' + r + ' ' + r + ' 0 0 1 ' + (r * Math.cos(a1)).toFixed(2) + ' ' + (r * Math.sin(a1)).toFixed(2) + 'Z" fill="' + x[1] + '"/>';
      const am = ((i + 0.5) * 90 - 90) * Math.PI / 180;
      seg += '<text x="' + (28 * Math.cos(am)).toFixed(1) + '" y="' + (28 * Math.sin(am) + 6).toFixed(1) + '" text-anchor="middle" font-size="17" font-weight="700" fill="' + (x[0] === 'C' ? C.K : C.W) + '">' + x[0] + '</text>';
    });
    $('#lp-pdca').innerHTML = '<svg viewBox="0 0 320 200"><defs><linearGradient id="lpSl" x1="0" x2="1"><stop offset="0" stop-color="#E7E3DD"/><stop offset="1" stop-color="#D6D0C7"/></linearGradient></defs>' +
      '<path d="M10 188L310 60L310 188Z" fill="url(#lpSl)"/><text x="292" y="176" text-anchor="end" font-size="11" font-weight="700" fill="#8A8178">AMÉLIORATION</text>' +
      '<g class="lp-roll"><g class="lp-spin">' + seg + '<circle r="9" fill="#fff"/><circle r="4" fill="' + C.K + '"/></g></g>' +
      '<g class="lp-wedge"><path d="M-14 0L14 0L0 -22Z" fill="' + C.M + '"/><text y="14" text-anchor="middle" font-size="9" font-weight="700" fill="' + C.M + '">STANDARD</text></g></svg>';
  };
  /* TRS : indicateurs et décomposition des temps, comme le vrai tableau */
  ANIM.trs = function () {
    const box = $('#lp-trs');
    const k = [['TRS', 63.3, AL.icon(AL.TOOLS.trs.icon, 20)], ['Disponibilité', 84.4, SVGI.blue], ['Performance', 78.9, SVGI.clock], ['Qualité', 95.0, SVGI.ok]];
    const rows = [['Ouverture', 480, 0, '#1E2A4A', ''], ['Temps requis', 450, 30, '#2563EB', '#9CA3AF'], ['Fonctionnement', 380, 70, '#22A04B', '#DC2626'], ['Temps net', 300, 80, '#0EA5E9', '#F28C28'], ['Temps utile', 285, 15, '#15803D', '#8B5CF6']];
    box.innerHTML = '<div class="lp-tk">' + k.map(function (x, i) { return '<div' + (i ? '' : ' class="main"') + '>' + x[2] + '<b data-n="' + x[1] + '">0</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>' +
      '<div class="lp-tsec"><h5>' + SVGI.hclock + 'Décomposition des temps</h5><div class="lp-tbars">' + rows.map(function (r, i) {
        return '<div class="lp-tr" style="--i:' + i + '"><span>' + r[0] + '</span><div class="lp-tt"><i style="width:' + (r[1] / 4.8).toFixed(2) + '%;background:' + r[3] + '">' + r[1] + ' min</i>' +
          (r[2] ? '<i style="width:' + (r[2] / 4.8).toFixed(2) + '%;background:' + r[4] + '"></i>' : '') + '</div></div>';
      }).join('') + '</div></div>';
    box.querySelectorAll('b[data-n]').forEach(function (b) { ticker(b, +b.dataset.n, 1, ' %'); });
  };
  function ticker(el, to, dec, suf) {
    if (REDUCED) { el.textContent = to.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; return; }
    const t0 = performance.now(), D = 1600;
    const step = function (now) {
      const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (to * e).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /* Planning : barres qui s'allongent, ligne « aujourd'hui » */
  ANIM.gantt = function () {
    const rows = [['Diagnostic VSM', 0, 3, C.B, 100], ['Atelier 5S', 2, 3, C.J, 100], ['Chantier SMED', 4, 4, C.R, 70], ['Standard au poste', 7, 3, C.V, 35], ['Audit et bilan', 9, 3, C.M, 0]];
    const box = $('#lp-gantt');
    box.innerHTML = '<div class="lp-gh"><span></span>' + ['S45', 'S46', 'S47', 'S48', 'S49', 'S50', 'S51', 'S52', 'S1', 'S2', 'S3', 'S4'].map(function (w) { return '<i>' + w + '</i>'; }).join('') + '</div>' +
      rows.map(function (r, i) {
        return '<div class="lp-gr"><span>' + esc(r[0]) + '</span><div class="lp-gt"><div class="lp-gb" style="--l:' + (r[1] / 12 * 100) + '%;--w:' + (r[2] / 12 * 100) + '%;--c:' + r[3] + ';--i:' + i + '"><i style="width:' + r[4] + '%"></i><em>' + r[4] + ' %</em></div>' +
          (i === 2 ? '<b class="lp-ms" style="left:' + (8 / 12 * 100) + '%"></b>' : '') + '</div></div>';
      }).join('') + '<div class="lp-today" style="--x:' + (6.4 / 12 * 100) + '%"><span>Aujourd’hui</span></div>';
  };
  /* Pareto : barres, courbe cumulée, seuil 80 % */
  ANIM.pareto = function () {
    const v = [42, 23, 14, 9, 6, 4, 2], lab = ['Pannes', 'Réglages', 'Attente', 'Pièces', 'Qualité', 'Énergie', 'Autres'], tot = v.reduce(function (a, b) { return a + b; }, 0);
    const W = 300, H = 170, bw = 30, gap = 10, x0 = 22;
    let bars = '', pts = [], cum = 0;
    v.forEach(function (n, i) {
      const h = n / v[0] * 120, x = x0 + i * (bw + gap);
      bars += '<rect class="lp-pb" x="' + x + '" y="' + (150 - h) + '" width="' + bw + '" height="' + h + '" rx="4" fill="' + (i < 3 ? C.R : '#C9C2B8') + '" style="--i:' + i + '"/><text x="' + (x + bw / 2) + '" y="164" font-size="8.5" text-anchor="middle" fill="#6B645C">' + lab[i] + '</text>';
      cum += n; pts.push((x + bw / 2) + ',' + (150 - cum / tot * 130).toFixed(1));
    });
    $('#lp-pareto').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '"><line x1="16" x2="296" y1="' + (150 - 0.8 * 130) + '" y2="' + (150 - 0.8 * 130) + '" stroke="' + C.K + '" stroke-dasharray="4 4" stroke-width="1" opacity=".45"/><text x="296" y="' + (150 - 0.8 * 130 - 5) + '" font-size="9" text-anchor="end" fill="' + C.K + '">80 %</text>' +
      bars + '<polyline class="lp-pl" points="' + pts.join(' ') + '" fill="none" stroke="' + C.B + '" stroke-width="2.5" stroke-linejoin="round" pathLength="1"/>' +
      pts.map(function (p, i) { const q = p.split(','); return '<circle class="lp-pd" cx="' + q[0] + '" cy="' + q[1] + '" r="3.5" fill="#fff" stroke="' + C.B + '" stroke-width="2" style="--i:' + i + '"/>'; }).join('') + '</svg>';
  };
  /* VSM : délai total contre valeur ajoutée, point qui parcourt la ligne de temps */
  ANIM.vsm = function () {
    const st = [['Fournisseur', ''], ['Découpe', '2 j'], ['Pliage', '4 j'], ['Soudure', '1,5 j'], ['Expédition', '5 j']];
    let h = '<div class="lp-vflow">';
    st.forEach(function (s, i) {
      h += '<div class="lp-vbox' + (i === 0 || i === 4 ? ' ext' : '') + '" style="--i:' + i + '"><b>' + s[0] + '</b>' + (i && i < 4 ? '<small>TC ' + [0, 48, 62, 95][i] + ' s</small>' : '') + '</div>';
      if (i < st.length - 1) h += '<div class="lp-vstk" style="--i:' + i + '"><i></i><small>' + (st[i + 1][1] || '') + '</small></div>';
    });
    h += '</div><svg class="lp-vline" viewBox="0 0 600 60" preserveAspectRatio="none"><path class="lp-vp" pathLength="1" d="M0 12H90V44H150V12H270V44H330V12H430V44H490V12H600" fill="none" stroke="' + C.K + '" stroke-width="2"/><circle class="lp-vdot" r="6" fill="' + C.R + '"/></svg>' +
      '<div class="lp-vkpi"><span>Délai total <b data-n="12.5">0</b></span><span>Valeur ajoutée <b data-n="205" data-s=" s">0</b></span><span class="lp-vr">Ratio <b>0,02 %</b></span></div>';
    $('#lp-vsm').innerHTML = h;
    ticker($('#lp-vsm b[data-n="12.5"]'), 12.5, 1, ' j');
    ticker($('#lp-vsm b[data-n="205"]'), 205, 0, ' s');
  };
  /* À plusieurs : curseurs nommés qui se promènent sur un tableau */
  ANIM.collab = function () {
    const notes = [['Takt 58 s', C.J, 14, 18], ['Goulot : soudure', C.R, 54, 14], ['5S zone B', C.V, 22, 58], ['Kit poste 3', C.B, 60, 56]];
    const who = [['Lina', C.B, 'a'], ['Marc', C.V, 'b'], ['Sofia', C.R, 'c']];
    $('#lp-collab').innerHTML = '<div class="lp-cboard">' + notes.map(function (n, i) { return '<span class="lp-note" style="left:' + n[2] + '%;top:' + n[3] + '%;--nc:' + n[1] + ';--i:' + i + '">' + esc(n[0]) + '</span>'; }).join('') +
      who.map(function (w) { return '<span class="lp-cur ' + w[2] + '" style="--cc:' + w[1] + '"><svg viewBox="0 0 16 16"><path d="M1 1l5 14 2.2-5.8L14 7z" fill="' + w[1] + '" stroke="#fff" stroke-width="1.2"/></svg><em>' + w[0] + '</em></span>'; }).join('') + '</div>' +
      '<div class="lp-avs">' + who.map(function (w) { return '<span style="background:' + w[1] + '">' + w[0][0] + '</span>'; }).join('') + '<i>en ligne</i></div>';
  };
  /* Présentation : cadres qui défilent en plein écran */
  ANIM.pres = function () {
    const sl = [['SIPOC', 'sipoc'], ['Ishikawa', 'ishikawa'], ['Plan d’action', 'pdca']];
    $('#lp-pres').innerHTML = '<div class="lp-screen">' + sl.map(function (s, i) { return '<div class="lp-slide" style="--i:' + i + '" data-thumb="' + s[1] + '">' + thumbHTML(s[1]) + '</div>'; }).join('') +
      '<div class="lp-pbar"><i>‹</i><span class="lp-pn"></span><i>›</i></div></div>';
    const n = $('#lp-pres .lp-pn'), sls = document.querySelectorAll('#lp-pres .lp-slide');
    let i = 0;
    const show = function () { sls.forEach(function (s, j) { s.classList.toggle('on', j === i); }); n.textContent = (i + 1) + ' / ' + sls.length + ' · ' + sl[i][0]; };
    show();
    if (!REDUCED) every(function () { i = (i + 1) % sls.length; show(); }, 2600);
  };
  /* Plan : petit entrepôt isométrique, chariot qui circule */
  ANIM.plan = function () {
    let racks = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) racks += '<span class="lp-rk" style="--r:' + r + ';--c:' + c + ';--i:' + (r * 4 + c) + '"><i></i></span>';
    $('#lp-iso').innerHTML = '<div class="lp-isof">' + racks + '<span class="lp-fork"></span><span class="lp-aisle"></span></div>';
  };

  /* ---------- Défilement 3D : le tableau se redresse ---------- */
  function frameScroll() {
    const body = $('#lp-frame-body');
    /* Tableaux qu'aucun autre visuel de la page ne montre (les cartes « en action » et la présentation ont déjà VSM, Kanban, Plan, Ishikawa, SIPOC, PDCA, TRS, Gantt, Pareto) */
    const FR = ['flux', 'a3', 'yamazumi', 'ddmrp', 'raci', 'swot'];
    body.innerHTML = '<div class="lp-fgrid">' + FR.filter(function (t) { return AL.TOOLS[t]; }).map(function (t) {
      return '<div data-thumb="' + t + '">' + thumbHTML(t, '(max-width: 760px) 45vw, 32vw') + '</div>';
    }).join('') + '</div>';
    const fr = $('#lp-frame'), wrap = $('.lp-frame-wrap');
    let tick = false;
    const upd = function () {
      tick = false; if (!alive) return;
      const r = wrap.getBoundingClientRect(), vh = window.innerHeight;
      const p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.85)));
      fr.style.transform = 'perspective(1200px) rotateX(' + ((1 - p) * 24).toFixed(2) + 'deg) scale(' + (0.9 + p * 0.1).toFixed(3) + ')';
    };
    main.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- Barre du haut fixe : devient opaque dès qu'on descend ---------- */
  function navScroll() {
    const nav = $('#lp-nav');
    main.addEventListener('scroll', function () { if (alive) nav.classList.toggle('solid', main.scrollTop > 12); }, { passive: true });
  }

  /* ---------- Vitrine par famille : grand aperçu et liste des outils ---------- */
  let famI = 0, pickT = '';
  const tile = function (t, n) { return '<span class="ph-tile sm">' + AL.icon(AL.TOOLS[t].icon, n || 26) + '</span>'; };
  /* Grand aperçu dessiné en vectoriel à partir du tableau d'exemple : net quelle que soit la taille de l'écran,
     cadré au plus près du contenu (l'image légère sert si le dessin n'est pas possible) */
  const VEC = {};
  function vecteur(t) {
    if (VEC[t]) return VEC[t];
    try {
      const b = AL.demoBoard && AL.demoBoard(t);
      if (!b || !b.elements || !b.elements.length || !AL.R || !AL.R.renderBoard || !AL.R.boardBounds) return '';
      const bb = AL.R.boardBounds(b), p = 14, x = Math.round(bb.x - p), y = Math.round(bb.y - p), w = Math.round(bb.w + 2 * p), h = Math.round(bb.h + 2 * p);
      VEC[t] = '<svg class="thumb lp-vec" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="' + x + ' ' + y + ' ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#ffffff"/>' + AL.R.renderBoard(b, {}) + '</svg>';
      return VEC[t];
    } catch (e) { return ''; }
  }
  function pick(t) {
    pickT = t; const T = AL.TOOLS[t], f = FAM[famI];
    $('#lp-feat').innerHTML = '<header class="panel-head">' + tile(t) + '<div class="ph-t"><h3>' + esc(T.full) + '</h3></div></header>' +
      '<button type="button" class="lp-feat-img" data-tool="' + t + '" aria-label="Ouvrir l’exemple ' + esc(T.full) + '">' + (vecteur(t) || thumbHTML(t)) + '</button>' +
      '<footer><span class="lp-feat-tag" style="--fc:' + f.c + '">' + esc(T.name) + '</span><button type="button" class="lp-btn primary" data-tool="' + t + '">Voir l’exemple <span class="lp-arrow">→</span></button></footer>';
    document.querySelectorAll('#lp-vlist [data-pick]').forEach(function (b) { b.classList.toggle('on', b.dataset.pick === t); });
  }
  function listHTML(i) {
    return FAM[i].tools.map(function (t, j) {
      return '<button type="button" data-pick="' + t + '" style="--i:' + j + '">' + tile(t, 24) + '<b>' + esc(AL.TOOLS[t].full) + '</b><i>→</i></button>';
    }).join('');
  }
  /* Hauteur de la liste fixée sur la famille la plus longue : le bloc ne bouge plus quand on change d'onglet */
  function vlistFixe() {
    const vl = $('#lp-vlist'); if (!vl || !vl.offsetParent) return;
    const cur = vl.innerHTML; let m = 0;
    vl.style.minHeight = '';
    FAM.forEach(function (f, i) { vl.innerHTML = listHTML(i); m = Math.max(m, vl.offsetHeight); });
    vl.innerHTML = cur; vl.style.minHeight = m + 'px';
  }
  function showroom(i) {
    famI = i; const f = FAM[i];
    $('#lp-vlist').innerHTML = listHTML(i);
    document.querySelectorAll('#lp-fams button').forEach(function (b, j) { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
    pick(f.tools[0]);
  }
  function fams() {
    $('#lp-fams').innerHTML = FAM.map(function (f, i) { return '<button type="button" role="tab" data-fam="' + i + '" style="--fc:' + f.c + '">' + AL.icon(AL.TOOLS[f.tools[0]].icon, 24) + '<b>' + esc(f.t) + '</b></button>'; }).join('');
    showroom(0);
    vlistFixe();
    let rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (alive) vlistFixe(); }, 200); });
  }

  function footer() {
    $('#lp-foot-cols').innerHTML = FAM.map(function (f) {
      return '<div><h4>' + esc(f.t) + '</h4>' + f.tools.map(function (t) { return '<span>' + esc(AL.TOOLS[t].full) + '</span>'; }).join('') + '</div>';
    }).join('');
  }

  function openTool(t) { if (AL.TOOLS[t]) location.hash = '#/b/demo-' + t; }
  function onClick(e) {
    const tb = e.target.closest('[data-tool]');
    if (tb && !tb.classList.contains('lp-rc')) { openTool(tb.dataset.tool); return; }
    const fb = e.target.closest('[data-fam]'); if (fb) { showroom(+fb.dataset.fam); return; }
    if (e.target.closest('[data-contact]')) { if (AL.contact) AL.contact(); return; }
    const pb = e.target.closest('[data-pick]'); if (pb) { if (pb.dataset.pick === pickT) openTool(pickT); else pick(pb.dataset.pick); return; }
    const b = e.target.closest('[data-lp]'); if (!b) return;
    const k = b.dataset.lp;
    if (k === 'signup' || k === 'login') { if (AL.goAccount) AL.goAccount(k); else location.hash = k === 'login' ? '#/connexion' : '#/inscription'; }
    else if (k === 'top') main.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    else if (k.indexOf('to:') === 0) { const s = document.getElementById(k.slice(3)); if (s) main.scrollTo({ top: s.offsetTop - 70, behavior: REDUCED ? 'auto' : 'smooth' }); }
    else if (k === 'prev') ringNext(-1);
    else if (k === 'next') ringNext(1);
    else if (k === 'play') setPlay(!ring.auto);
  }

  function build() {
    built = true; main = document.querySelector('main');
    const lp = $('#lp');
    $('#lp-logo').innerHTML = AL.icon('logo', 46);
    lp.querySelectorAll('[data-ti]').forEach(function (e) { e.innerHTML = AL.icon(AL.TOOLS[e.dataset.ti].icon, 26); });
    lp.querySelectorAll('[data-uic]').forEach(function (e) { e.innerHTML = AL.ui(e.dataset.uic, 22); });
    lp.querySelectorAll('[data-pic]').forEach(function (e) { e.innerHTML = PICT[e.dataset.pic]; });
    lp.querySelectorAll('.lp-w').forEach(function (w, i) { w.style.setProperty('--i', i); });
    photos(); buildRing(); marquee(); fams(); footer(); frameScroll(); navScroll();
    document.querySelectorAll('#lp-steps li[data-ic]').forEach(function (li) { li.insertAdjacentHTML('beforeend', '<i class="lp-sic">' + AL.ui(li.dataset.ic, 30) + '</i>'); });
    lp.addEventListener('click', onClick);
    reveal(lp);
  }
  AL.Landing = {
    show: function () {
      alive = true;
      if (!built) build(); else { ring.idx = -1; ringFrame(); vlistFixe(); }
      document.querySelector('main').scrollTop = 0;
      $('#lp-nav').classList.remove('solid');
    },
    hide: function () { alive = false; }
  };
})();
