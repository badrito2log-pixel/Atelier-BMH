/* Atelier BMH — navigation, tableau de bord, projets et boîtes de dialogue
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const R = AL.R, S = AL.store;

  /* ---------- Utilitaires ---------- */
  AL.toast = function (msg, type) {
    const box = $('#al-toasts'), t = document.createElement('div');
    t.className = 'toast ' + (type || ''); t.textContent = msg;
    box.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('on'); });
    setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 250); }, type === 'error' ? 5200 : 2400);
  };
  AL.download = function (name, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  };
  AL.modal = function (o) {
    return new Promise(function (resolve) {
      const wrap = document.createElement('div');
      wrap.className = 'modal-wrap' + (o.cls ? ' ' + o.cls : '');
      const btns = o.buttons || [{ label: 'Annuler', value: null }, { label: 'Valider', value: 'ok', cls: 'primary', submit: true }];
      wrap.innerHTML = '<form class="modal" novalidate><div class="modal-head"><h3>' + R.esc(o.title) + '</h3><button type="button" class="icon-btn" data-v="__x" aria-label="Fermer">' + AL.ui('close', 16) + '</button></div>' +
        '<div class="modal-body">' + (o.body || '') + '</div><div class="modal-foot">' +
        btns.map(function (b) { return '<button type="' + (b.submit ? 'submit' : 'button') + '" class="btn ' + (b.cls || '') + '" data-v="' + (b.value == null ? '' : b.value) + '">' + R.esc(b.label) + '</button>'; }).join('') + '</div></form>';
      $('#al-modal-root').appendChild(wrap);
      const form = wrap.querySelector('form');
      let done = false;
      function close(v) {
        if (done) return; done = true;
        const data = {};
        new FormData(form).forEach(function (val, key) { data[key] = val; });
        form.querySelectorAll('input[type=checkbox]').forEach(function (c) { data[c.name] = c.checked; });
        wrap.classList.remove('on');
        document.removeEventListener('keydown', onEsc, true);
        setTimeout(function () { wrap.remove(); }, 200);
        resolve(v ? { value: v, data: data } : null);
      }
      function onEsc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(null); } }
      document.addEventListener('keydown', onEsc, true);
      form.addEventListener('submit', function (e) { e.preventDefault(); const sb = form.querySelector('button[type=submit]'); close(sb ? sb.dataset.v : 'ok'); });
      form.addEventListener('click', function (e) {
        const b = e.target.closest('button[data-v]'); if (!b || b.type === 'submit') return;
        close(b.dataset.v === '__x' ? null : (b.dataset.v || null));
      });
      wrap.addEventListener('pointerdown', function (e) { if (e.target === wrap) close(null); });
      requestAnimationFrame(function () {
        wrap.classList.add('on');
        const f = form.querySelector('.modal-body input, .modal-body select, .modal-body textarea');
        if (f) { f.focus(); if (f.select && f.type === 'text') f.select(); }
        else { const sb = form.querySelector('button[type=submit]'); if (sb) sb.focus(); }
      });
    });
  };
  function fld(label, input) { return '<label class="fld"><span>' + label + '</span>' + input + '</label>'; }
  function folderList() {
    const set = new Set(); S.list().forEach(function (b) { if (b.folder) set.add(b.folder); });
    return '<datalist id="al-folders">' + Array.from(set).sort().map(function (f) { return '<option value="' + R.esc(f) + '">'; }).join('') + '</datalist>';
  }
  function fmtDate(ts) { return new Date(ts).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function pad2(n) { return String(n).padStart(2, '0'); }

  /* ---------- Menu principal ---------- */
  const NAVS = [
    { go: 'home', icon: 'navHome', name: 'Tableau de bord' },
    { go: 'libre', icon: 'navLibre', name: 'Nouveau tableau' },
    { go: 'vsm', icon: 'navVsm', name: 'VSM' },
    { go: 'flux', icon: 'navFlux', name: 'Diagramme des flux' },
    { go: 'sipoc', icon: 'navSipoc', name: 'SIPOC' },
    { go: 'swot', icon: 'navSwot', name: 'SWOT' },
    { go: 'pdca', icon: 'navPdca', name: 'PDCA' },
    { go: 'a3', icon: 'navA3', name: 'Rapport A3' },
    { go: 'ishikawa', icon: 'navIshikawa', name: 'Ishikawa' },
    { go: 'cinqp', icon: 'nav5P', name: '5 Pourquoi' },
    { go: 'qqoqccp', icon: 'navQQOQCCP', name: 'QQOQCCP' },
    { go: 'pareto', icon: 'navPareto', name: 'Diagramme de Pareto' },
    { go: 'amdec', icon: 'navAMDEC', name: 'AMDEC' },
    { go: 'kanban', icon: 'navKanban', name: 'Kanban' },
    { go: 'gantt', icon: 'navGantt', name: 'Planning Gantt' },
    { go: 'raci', icon: 'navRACI', name: 'Matrice RACI' },
    { go: 'gaineffort', icon: 'navGainEffort', name: 'Matrice gain / effort' },
    { go: 'cinqs', icon: 'nav5S', name: '5S' },
    { go: 'deroulement', icon: 'navDeroulement', name: 'Analyse de déroulement' },
    { go: 'troism', icon: 'nav3M', name: '3M' },
    { go: 'yamazumi', icon: 'navYamazumi', name: 'Yamazumi' },
    { go: 'trs', icon: 'navTRS', name: 'TRS' },
    { go: 'smed', icon: 'navSMED', name: 'SMED' },
    { go: 'polyvalence', icon: 'navPoly', name: 'Matrice de polyvalence' },
    { go: 'ddmrp', icon: 'navDdmrp', name: 'DDMRP' },
    { go: 'abc', icon: 'navABC', name: 'Classification ABC / XYZ' },
    { go: 'kraljic', icon: 'navKraljic', name: 'Matrice de Kraljic' },
    { go: 'chargement', icon: 'navChargement', name: 'Plan de chargement' },
    { go: 'tournee', icon: 'navTournee', name: 'Tournée de livraison' },
    { go: 'gemba', icon: 'navGemba', name: 'Gemba Walk' },
    { go: 'visuel', icon: 'navVisuel', name: 'Management visuel' },
    { go: 'qse', icon: 'navQSE', name: 'Tableau QSE' },
    { go: 'risques', icon: 'navRisques', name: 'Évaluation des risques' },
    { go: 'voc', icon: 'navVOC', name: 'Voix du client' },
    { go: 'spaghetti', icon: 'navSpaghetti', name: 'Diagramme spaghetti' },
    { go: 'plan', icon: 'navPlan', name: 'Plan 2D / 3D' },
    { go: 'mindmap', icon: 'navMindmap', name: 'Mind map' },
    { go: 'cv', icon: 'navCv', name: 'CV' }
  ];
  function renderNav() {
    const nav = $('#al-nav'), on = nav.querySelector('.navbtn.on'), cur = on ? on.dataset.go : '';
    nav.innerHTML = NAVS.map(function (n) {
      return '<button class="navbtn' + (n.go === cur ? ' on' : '') + '" data-go="' + n.go + '" title="' + R.esc(n.name) + '"><span class="nb-tile">' + AL.icon(n.icon, 28) + '</span><span class="nb-txt"><b>' + n.name + '</b></span></button>';
    }).join('') + navModels();
  }
  /* Modèles de la communauté dans le menu : ceux du site (étoile) puis ceux que j'ai ajoutés */
  function navModels() {
    if (!AL.Feed || guest()) return '';
    const one = function (key, tool, name, star) {
      const T = AL.TOOLS[tool] || AL.TOOLS.libre;
      return '<button class="navbtn nb-model" data-go="' + key + '" title="' + R.esc(name) + '" translate="no"><span class="nb-tile">' + AL.icon(T.icon, 28) + '<i class="nb-star">' + AL.ui(star ? 'star' : 'menuAdd', 11) + '</i></span><span class="nb-txt"><b>' + R.esc(name) + '</b></span></button>';
    };
    return AL.Feed.site().map(function (m) { return one('o:' + m.id, m.outil, m.titre, true); }).join('') + AL.Feed.models().map(function (m) { return one('m:' + m.id, m.tool, m.name, false); }).join('');
  }
  function buildNav() {
    renderNav();
    $('#al-nav').addEventListener('click', function (e) { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
    $('.brand').addEventListener('click', function () { if (!document.body.classList.contains('on-login')) go('home'); });
    bindNavScroll();
  }
  /* Menu du haut : glisser à la souris ou au doigt, molette, flèches ; l'outil ouvert reste visible */
  let navEdges = null;
  function bindNavScroll() {
    const fr = $('#al-navframe'), nav = $('#al-nav');
    const edges = function () {
      const max = nav.scrollWidth - nav.clientWidth;
      fr.classList.toggle('fits', max <= 2);
      fr.classList.toggle('at-start', nav.scrollLeft <= 2);
      fr.classList.toggle('at-end', nav.scrollLeft >= max - 2);
    };
    navEdges = edges;
    nav.addEventListener('scroll', edges, { passive: true });
    window.addEventListener('resize', edges);
    if (window.ResizeObserver) new ResizeObserver(edges).observe(nav);
    fr.addEventListener('click', function (e) {
      const b = e.target.closest('[data-nav]'); if (!b) return;
      nav.scrollBy({ left: +b.dataset.nav * Math.max(160, nav.clientWidth * 0.7), behavior: 'smooth' });
    });
    nav.addEventListener('wheel', function (e) {
      if (nav.scrollWidth <= nav.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); nav.scrollLeft += e.deltaY;
    }, { passive: false });
    let drag = null;
    nav.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || nav.scrollWidth <= nav.clientWidth) return;
      drag = { x: e.clientX, left: nav.scrollLeft, moved: false, id: e.pointerId };
    });
    nav.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) { drag.moved = true; nav.classList.add('dragging'); try { nav.setPointerCapture(e.pointerId); } catch (err) { /* déjà relâché */ } }
      nav.scrollLeft = drag.left - dx;
    });
    const end = function (e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const moved = drag.moved; drag = null;
      if (!moved) return;
      nav.classList.remove('dragging');
      const stop = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
      nav.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(function () { nav.removeEventListener('click', stop, { capture: true }); }, 0);
    };
    nav.addEventListener('pointerup', end); nav.addEventListener('pointercancel', end); nav.addEventListener('lostpointercapture', end);
    nav.addEventListener('dragstart', function (e) { e.preventDefault(); });
    requestAnimationFrame(edges);
  }
  function navShowActive() {
    const nav = $('#al-nav'), b = nav && nav.querySelector('.navbtn.on'); if (!b) return;
    const l = b.offsetLeft, r = l + b.offsetWidth;
    if (l < nav.scrollLeft + 8) nav.scrollTo({ left: Math.max(0, l - 40), behavior: 'smooth' });
    else if (r > nav.scrollLeft + nav.clientWidth - 8) nav.scrollTo({ left: r - nav.clientWidth + 40, behavior: 'smooth' });
    if (navEdges) navEdges();
  }
  /* ---------- Visiteur sans compte ---------- */
  function guest() { return !!(AL.cloud && !AL.cloud.user()); }
  const DEMO = {};
  function demoGet(id) {
    const m = /^demo-([a-z0-9]+)$/.exec(id || ''), t = m && m[1], T = t && AL.TOOLS[t];
    if (!T) return null;
    if (!DEMO[t]) { const now = Date.now(); DEMO[t] = { id: 'demo-' + t, tool: t, name: T.full, folder: '', createdAt: now, updatedAt: now, elements: T.template ? T.template() : [], view: null, demo: true }; }
    return DEMO[t];
  }
  AL.goAccount = function (mode, tool) {
    if (AL.cloud) AL.cloud.intent(tool || null);
    location.hash = mode === 'login' ? '#/connexion' : '#/inscription';
  };
  /* Nouveau tableau à partir d'un exemple (plans prêts) */
  AL.newFromExample = function (tool, ex) {
    if (guest()) { AL.askAccount(tool); return; }
    const b = S.create(tool, String(ex.t).replace(/ \(.*\)$/, ''), ex.f(), '');
    if (ex.pst) { b.pst = ex.pst; S.touch(); }
    location.hash = '#/b/' + b.id;
  };
  /* Visiteur qui veut modifier : création du compte (gratuite) ou connexion */
  AL.askAccount = function (tool) {
    if (!guest() || document.querySelector('.modal-wrap')) return;
    AL.modal({
      title: 'Créez un compte pour continuer',
      body: '<p class="guest-ask">' + AL.icon('logo', 56) + '<span>Gratuit, tous les outils inclus.</span></p>',
      buttons: [{ label: 'Plus tard', value: null }, { label: 'Se connecter', value: 'login' }, { label: 'Créer un compte', value: 'signup', cls: 'primary', submit: true }]
    }).then(function (r) {
      if (!r) return;
      AL.goAccount(r.value === 'login' ? 'login' : 'signup', tool);
    });
  };
  function go(t) {
    if (/^[mo]:/.test(t)) { AL.Feed.depuis(t); return; }
    if (t === 'home') { if (location.hash === '#/' || location.hash === '') route(); else location.hash = '#/'; }
    else if (t === 'projects') { if (location.hash === '#/projets') route(); else location.hash = '#/projets'; }
    else if (t === 'libre') newBoardDialog('libre');
    else openTool(t);
  }
  function openTool(tool) {
    if (guest()) { location.hash = '#/b/demo-' + tool; return; }
    const list = S.list(tool);
    if (list.length) { location.hash = '#/b/' + list[0].id; return; }
    const T = AL.TOOLS[tool], b = S.create(tool, T.full + ' 1', T.vierge ? T.vierge() : T.template());
    location.hash = '#/b/' + b.id;
  }
  function newBoardDialog(tool) {
    if (guest()) { AL.askAccount(tool === 'libre' ? null : tool); return; }
    const T = AL.TOOLS[tool];
    AL.modal({
      title: tool === 'libre' ? 'Nouveau tableau' : 'Nouveau tableau ' + T.name,
      body: fld('Nom du tableau', '<input type="text" name="name" value="' + R.esc(T.full + ' ' + (S.list(tool).length + 1)) + '">') +
        fld('Dossier (facultatif)', '<input type="text" name="folder" list="al-folders" placeholder="ex. Ligne A, Projet ferrailles">') + folderList() +
        (tool === 'libre' || T.vierge ? '' : T.examples ? fld('Point de départ', '<select name="ex"><option value="">Plan vierge</option>' + T.examples.map(function (x, i) { return '<option value="' + x.k + '"' + (i ? '' : ' selected') + '>' + R.esc(x.t) + '</option>'; }).join('') + '</select>') :
          '<label class="chk"><input type="checkbox" name="tpl" checked> Partir de l’exemple « ' + R.esc(T.example || T.name) + ' »</label>'),
      buttons: [{ label: 'Annuler', value: null }, { label: 'Créer le tableau', value: 'ok', cls: 'primary', submit: true }]
    }).then(function (r) {
      if (!r) return;
      const ex = T.examples && T.examples.filter(function (x) { return x.k === r.data.ex; })[0];
      const b = S.create(tool, String(r.data.name || '').trim() || T.full, T.vierge ? T.vierge() : T.examples ? (ex ? ex.f() : []) : (r.data.tpl ? T.template() : []), String(r.data.folder || '').trim());
      if (ex && ex.pst) { b.pst = ex.pst; S.touch(); }
      location.hash = '#/b/' + b.id;
    });
  }

  /* ---------- Routage ---------- */
  function route() {
    const h = location.hash || '#/', m = h.match(/^#\/b\/([\w-]+)/);
    closePop();
    const vis = guest();
    document.body.classList.toggle('al-guest', vis);
    if (vis) {
      /* Visiteur : page d'accueil, sauf connexion, inscription, lien vers un tableau ou exemple ouvert */
      const demo = m && /^demo-/.test(m[1]);
      if (h === '#/connexion' || h === '#/inscription' || h === '#/parametres' || (m && !demo)) {
        setView('login', ''); AL.cloud.renderLogin($('#view-login'), h === '#/inscription' ? 'signup' : 'login'); return;
      }
      if (!demo) { if (h !== '#/') { history.replaceState(null, '', '#/'); } setView('landing', ''); AL.Landing.show(); return; }
    }
    if (!vis && (h === '#/connexion' || h === '#/inscription')) { location.hash = '#/'; return; }
    if (S.loading) { S.ready.then(route); return; }
    /* Compte créé depuis un exemple : on reprend l'outil consulté */
    const suite = !vis && AL.cloud && AL.cloud.intent();
    if (suite && AL.TOOLS[suite]) { (AL.cloud.syncing || Promise.resolve()).then(function () { openTool(suite); }, function () { openTool(suite); }); return; }
    if (h === '#/parametres') { setView('settings', ''); AL.cloud.renderSettings($('#view-settings')); return; }
    const fd = h.match(/^#\/actualite(?:\/(p\w+))?$/);
    if (fd) { setView('feed', 'feed'); AL.Feed.show($('#view-feed'), fd[1] || ''); return; }
    const mb = h.match(/^#\/membre\/(m[A-Za-z0-9]{15})$/);
    if (mb) { setView('feed', 'feed'); AL.Feed.membre($('#view-feed'), mb[1]); return; }
    if (AL.Feed && !vis) AL.Feed.sync();
    const ad = h.match(/^#\/admin(?:\/(\w+))?$/);
    if (ad) {
      if (!(AL.cloud.abo() && AL.cloud.abo().admin)) { location.hash = '#/'; return; }
      setView('admin', ''); AL.Admin.show($('#view-admin'), ad[1]); return;
    }
    if (m) {
      const b = vis ? demoGet(m[1]) : S.get(m[1]);
      if (b) { showEditor(b); const fe = h.match(/[?&]el=([\w-]+)/); if (fe) setTimeout(function () { AL.E.focusEl(fe[1]); }, 60); return; }
      AL.toast('Tableau introuvable', 'error'); location.hash = '#/'; return;
    }
    showHome(h === '#/projets');
  }
  /* ---------- Précédent / suivant : pages visitées dans le site (onglet du navigateur) ---------- */
  const HK = 'atelier-lean-hist';
  let HS = { l: [], i: -1 }, hSaut = null;
  try { const v = JSON.parse(sessionStorage.getItem(HK) || 'null'); if (v && Array.isArray(v.l) && typeof v.i === 'number') HS = { l: v.l.filter(function (x) { return typeof x === 'string'; }).slice(-50), i: Math.min(v.i, v.l.length - 1) }; } catch (e) { /* stockage indisponible */ }
  function histNote() {
    const h = location.hash || '#/';
    if (guest()) { HS = { l: [], i: -1 }; hSaut = null; }
    else if (hSaut !== null && HS.l[hSaut] === h) HS.i = hSaut;
    else if (HS.l[HS.i] === h) { /* même page */ }
    else if (HS.i > 0 && HS.l[HS.i - 1] === h) HS.i--;          /* bouton Précédent du navigateur */
    else if (HS.l[HS.i + 1] === h) HS.i++;                       /* bouton Suivant du navigateur */
    else { HS.l = HS.l.slice(0, HS.i + 1); HS.l.push(h); if (HS.l.length > 50) HS.l = HS.l.slice(-50); HS.i = HS.l.length - 1; }
    hSaut = null;
    try { sessionStorage.setItem(HK, JSON.stringify(HS)); } catch (e) { /* stockage indisponible */ }
    histMaj();
  }
  function histMaj() {
    const p = $('#al-hist [data-h="-1"]'), n = $('#al-hist [data-h="1"]');
    if (p) p.disabled = HS.i <= 0;
    if (n) n.disabled = HS.i < 0 || HS.i >= HS.l.length - 1;
  }
  function histAller(d) {
    const j = HS.i + d; if (j < 0 || j >= HS.l.length) return;
    hSaut = j;
    if (location.hash === HS.l[j]) route(); else location.hash = HS.l[j];
  }
  function setView(name, active) {
    AL.E.commitText();
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('on', v.id === 'view-' + name); });
    document.body.classList.toggle('in-editor', name === 'editor');
    document.body.classList.toggle('on-login', name === 'login');
    document.body.classList.toggle('on-landing', name === 'landing');
    document.body.classList.toggle('on-feed', name === 'feed');
    if (name !== 'landing' && AL.Landing) AL.Landing.hide();
    document.querySelectorAll('#al-nav .navbtn').forEach(function (b) { b.classList.toggle('on', b.dataset.go === active); });
    requestAnimationFrame(navShowActive);
    histNote();
  }
  function showHome(projects) {
    setView('home', projects ? 'projects' : 'home');
    renderHome();
    const main = $('main');
    if (projects) requestAnimationFrame(function () { const p = $('#al-projects'); main.scrollTo({ top: p.offsetTop - 12, behavior: 'smooth' }); });
    else main.scrollTop = 0;
  }
  function showEditor(b) {
    setView('editor', b.tool);
    renderBoardHead(b);
    AL.E.open(b);
    AL.E.setGuest(!!b.demo);
  }

  /* ---------- Tableau de bord ---------- */
  /* Vignettes : calculées une fois par version du tableau, puis changées en image légère (WebP).
     Une vignette laissée en SVG est redessinée entièrement à chaque affichage et à chaque défilement :
     avec beaucoup d'outils, l'écran reste flou ou lent quelques secondes après un changement de page. */
  const THUMBS = new Map(), FILE = [];
  let fileOn = false;
  AL.thumbOf = function (b) { return thumb(b); };
  /* Source SVG d'un aperçu (sert à préparer les images de la page d'accueil) */
  /* CV : l'aperçu montre la première page */
  function cadre(b) { const l = b.tool === 'cv' && AL.CV ? AL.CV.pages(b) : []; return l.length ? { x: l[0].x, y: l[0].y, w: l[0].w, h: l[0].h } : R.previewBounds(b); }
  AL.thumbSrc = function (b) {
    const bb = cadre(b), p = 24;
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="' + Math.round(bb.x - p) + ' ' + Math.round(bb.y - p) + ' ' + Math.round(bb.w + 2 * p) + ' ' + Math.round(bb.h + 2 * p) + '" preserveAspectRatio="xMidYMid meet" font-family="Ubuntu, Segoe UI, Arial, sans-serif">' + polices(b) + R.renderBoard(b, {}) + '</svg>';
  };
  /* CV : ses polices sont écrites dans l'aperçu ; elles sont lues une première fois, puis l'aperçu est refait */
  let polT = 0; const REPA = {};
  function polices(b) {
    if (b.tool !== 'cv' || !AL.FONTS) return '';
    if (AL.CV && !REPA[b.id] && AL.CV.sansPhoto(b)) { REPA[b.id] = 1; AL.CV.repare(b).then(function (ok) { if (!ok) return; R.clearCache(); THUMBS.delete(b.id); S.touch(true); if ($('#view-home').classList.contains('on')) renderHome(); }); }
    const c = AL.FONTS.cssPret(b.elements); if (c != null) return c ? '<style>' + c + '</style>' : '';
    const n = Array.from(new Set(b.elements.map(function (e) { return e.font; }).filter(Boolean)));
    AL.FONTS.pretes(n).then(function () { return AL.FONTS.css(b.elements); }).then(function () { R.clearCache(); THUMBS.delete(b.id); clearTimeout(polT); polT = setTimeout(function () { if ($('#view-home').classList.contains('on')) renderHome(); }, 60); });
    return '';
  }
  AL.demoBoard = function (t) { return demoGet('demo-' + t); };
  function imgTag(url) { return '<img class="thumb" src="' + url + '" alt="" draggable="false" decoding="async">'; }
  function thumb(b) {
    const k = b.updatedAt + ':' + b.elements.length + ':' + (b.cloud ? b.cloud.version : 0) + ':' + (PACKS['drapeaux.js'] === 2 ? 1 : 0) + (PACKS['icones-plus.js'] === 2 ? 2 : 0), c = THUMBS.get(b.id);
    if (c && c.k === k) return c.svg;
    const bb = cadre(b), p = 24, vw = Math.round(bb.w + 2 * p), vh = Math.round(bb.h + 2 * p);
    /* Image à la taille affichée (carte de 300 px environ) selon la densité de l'écran : une image beaucoup plus
       grande que sa place est réduite grossièrement pendant un défilement et paraît floue */
    const d = Math.min(2.25, Math.max(1, window.devicePixelRatio || 1)), mw = Math.round(320 * d), mh = Math.round(214 * d);
    const sc = Math.min(mw / vw, mh / vh), W = Math.max(1, Math.round(vw * sc)), H = Math.max(1, Math.round(vh * sc));
    const src = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + W + '" height="' + H + '" viewBox="' + Math.round(bb.x - p) + ' ' + Math.round(bb.y - p) + ' ' + vw + ' ' + vh + '" preserveAspectRatio="xMidYMid meet" font-family="Ubuntu, Segoe UI, Arial, sans-serif">' + polices(b) + R.renderBoard(b, {}) + '</svg>';
    let url = '';
    try { url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' })); } catch (e) { url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src); }
    if (c && c.url && c.url.indexOf('blob:') === 0) { const old = c.url; setTimeout(function () { URL.revokeObjectURL(old); }, 60000); }
    THUMBS.set(b.id, { k: k, svg: imgTag(url), url: url, bmp: false });
    FILE.push({ id: b.id, k: k, w: W, h: H });
    if (!fileOn) { fileOn = true; later(bitmapNext); }
    return imgTag(url);
  }
  const later = function (f) { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 120 }); else setTimeout(f, 16); };
  /* Vignettes changées en images une par une, quand le navigateur est libre */
  function bitmapNext() {
    const job = FILE.shift();
    if (!job) { fileOn = false; return; }
    const c = THUMBS.get(job.id);
    if (!c || c.k !== job.k || c.bmp || c.url.indexOf('blob:') !== 0) { bitmapNext(); return; }
    const im = new Image(), svgUrl = c.url;
    const next = function () { later(bitmapNext); };
    im.onerror = next;
    im.onload = function () {
      try {
        const cv = document.createElement('canvas'); cv.width = job.w; cv.height = job.h;
        cv.getContext('2d').drawImage(im, 0, 0, job.w, job.h);
        cv.toBlob(function (bl) {
          const c2 = THUMBS.get(job.id);
          if (bl && c2 && c2.k === job.k && c2.url === svgUrl) {
            const u = URL.createObjectURL(bl);
            c2.url = u; c2.bmp = true; c2.svg = imgTag(u);
            document.querySelectorAll('img.thumb').forEach(function (x) { if (x.getAttribute('src') === svgUrl) x.setAttribute('src', u); });
            ['al-toolgrid', 'al-plist'].forEach(function (k) { const el = document.getElementById(k); if (el && el._html) el._html = el._html.split(svgUrl).join(u); });
            setTimeout(function () { URL.revokeObjectURL(svgUrl); }, 60000);
          }
          next();
        }, 'image/webp', 0.92);
      } catch (e) { next(); /* aperçu non convertible : il reste en SVG */ }
    };
    im.src = svgUrl;
  }
  /* Drapeaux du monde (1,7 Mo) et icônes en couleur (1,3 Mo) : chargés seulement quand un tableau ou la
     bibliothèque en a besoin */
  const PACKS = {};
  function paquet(f) {
    if (PACKS[f]) return;
    PACKS[f] = 1;
    const me = document.querySelector('script[src*="app.js"]'), s = document.createElement('script');
    s.src = me ? me.getAttribute('src').replace(/app\.js(\?[^#]*)?$/, f + '$1') : 'js/' + f;
    s.async = true;
    s.onload = function () {
      PACKS[f] = 2; R.clearCache();
      if (document.body.classList.contains('in-editor')) AL.E.afterFlags();
      else if ($('#view-home').classList.contains('on')) renderHome();
    };
    s.onerror = function () { PACKS[f] = 0; };
    document.head.appendChild(s);
  }
  AL.needFlags = function () { paquet('drapeaux.js'); };
  AL.needPlus = function () { paquet('icones-plus.js'); };
  /* icône enregistrée dans un tableau mais pas encore lue : son paquet est chargé */
  AL.needIcon = function (k) { if (/^flag[A-Z]/.test(k || '')) AL.needFlags(); else if (/^x[a-f]-/.test(k || '')) AL.needPlus(); };
  function renderHome() {
    const tg = $('#al-toolgrid'), keep = tg.scrollLeft;
    let html = AL.TOOL_ORDER.map(function (t) {
      const T = AL.TOOLS[t], list = S.list(t), last = list[0], demo = guest() && t !== 'libre' ? demoGet('demo-' + t) : null;
      const prev = last && last.elements.length ? thumb(last) : demo && demo.elements.length ? thumb(demo) : '<div class="tc-empty">' + AL.icon(T.icon, 70) + '</div>';
      return '<article class="tcard"><header class="panel-head"><span class="ph-tile sm">' + AL.icon(T.icon, 26) + '</span><div class="ph-t"><h3>' + T.full + '</h3></div></header>' +
        '<button class="tc-prev" data-' + (last ? 'open="' + last.id + '"' : 'tool="' + t + '"') + ' aria-label="Ouvrir ' + T.name + '">' + prev + '</button>' +
        '<div class="tc-body">' +
        '<div class="tc-acts"><button class="btn primary" data-new="' + t + '">' + AL.ui('plus', 16) + ' Nouveau</button>' + (last ? '<button class="btn" data-open="' + last.id + '">Ouvrir</button>' : demo ? '<button class="btn" data-tool="' + t + '">Ouvrir</button>' : '') + '</div></div></article>';
    }).join('');
    if (AL.Feed && !guest()) html += AL.Feed.site().map(function (m) { return modelCard('o:' + m.id, m.outil, m.titre, m.apercu, m.auteur, true); }).join('') +
      AL.Feed.models().map(function (m) { return modelCard('m:' + m.id, m.tool, m.name, m.apercu, m.auteur, false); }).join('');
    /* Contenu identique : rien n'est redessiné */
    if (tg._html !== html) { tg._html = html; tg.innerHTML = html; tg.scrollLeft = keep; }
    renderProjects();
    if (tgEdges) tgEdges();
  }
  function modelCard(key, tool, name, img, auteur, site) {
    const T = AL.TOOLS[tool] || AL.TOOLS.libre;
    return '<article class="tcard tc-model"><header class="panel-head"><span class="ph-tile sm">' + AL.icon(T.icon, 26) + '</span><div class="ph-t"><h3 translate="no">' + R.esc(name) + '</h3></div>' +
      '<span class="tc-badge" title="' + (site ? 'Modèle du site' : 'Mon menu') + '">' + AL.ui(site ? 'star' : 'menuAdd', 14) + '</span></header>' +
      '<button class="tc-prev" data-model="' + R.esc(key) + '" aria-label="Nouveau tableau">' + (img ? '<img class="thumb" src="' + R.esc(img) + '" alt="" loading="lazy">' : '<div class="tc-empty">' + AL.icon(T.icon, 70) + '</div>') + '</button>' +
      '<div class="tc-body"><div class="tc-acts"><button class="btn primary" data-model="' + R.esc(key) + '">' + AL.ui('plus', 16) + ' Nouveau</button>' + (auteur ? '<span class="tc-by" translate="no">' + R.esc(auteur) + '</span>' : '') + '</div></div></article>';
  }
  let tgEdges = null;
  function ib(a, ui, t, id) { return '<button class="icon-btn" data-pa="' + a + '" data-id="' + id + '" title="' + t + '" aria-label="' + t + '">' + AL.ui(ui, 16) + '</button>'; }
  function renderProjects() {
    const q = ($('#al-psearch').value || '').toLowerCase().trim(), f = $('#al-pfilter').value;
    const list = S.list(f || null).filter(function (b) { return !q || (b.name + ' ' + (b.folder || '') + ' ' + AL.TOOLS[b.tool].name).toLowerCase().indexOf(q) >= 0; });
    const body = $('#al-plist');
    if (!list.length) {
      body._html = '';
      body.innerHTML = '<div class="empty">' + AL.icon('navProjects', 56) + (guest() ? '<button type="button" class="btn primary" data-guest="signup">' + AL.ui('user', 16) + '<span>Créer un compte</span></button>' : '') + '</div>';
      return;
    }
    const groups = {};
    list.forEach(function (b) { const k = b.folder || ''; (groups[k] = groups[k] || []).push(b); });
    const keys = Object.keys(groups).sort(function (a, b) { return a === '' ? -1 : b === '' ? 1 : a.localeCompare(b, 'fr'); });
    const html = keys.map(function (k) {
      return '<div class="pgroup">' + (k ? '<div class="pg-title">' + AL.ui('folder', 16) + ' <span translate="no">' + R.esc(k) + '</span> <small>' + groups[k].length + '</small></div>' : '') +
        '<table class="ptable"><thead><tr><th>Tableau</th><th>Outil</th><th>Modifié le</th><th class="r">Actions</th></tr></thead><tbody>' +
        groups[k].map(function (b) {
          const T = AL.TOOLS[b.tool];
          return '<tr><td><button class="plink" data-open="' + b.id + '"><span class="pthumb">' + (b.elements.length ? thumb(b) : '') + '</span><span><b translate="no">' + R.esc(b.name) + '</b>' + (b.cloud ? '<i class="pshared" title="Tableau partagé">' + AL.ui('users', 14) + '</i>' : '') + '</span></button></td>' +
            '<td><span class="tag">' + AL.icon(T.icon, 18) + T.name + '</span></td><td>' + fmtDate(b.updatedAt) + '</td>' +
            '<td class="pacts">' + ib('rename', 'edit', 'Renommer / classer', b.id) + ib('dup', 'copy', 'Dupliquer', b.id) + ib('pdf', 'download', 'Télécharger en PDF', b.id) + ib('del', 'trash', 'Supprimer', b.id) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }).join('');
    if (body._html !== html) { body._html = html; body.innerHTML = html; }
  }
  /* Cartes des outils sur une seule ligne : glisser à la souris ou au doigt, flèches, molette horizontale */
  function bindCarousel() {
    const box = $('#al-carousel'), tr = $('#al-toolgrid');
    const edges = function () {
      const max = tr.scrollWidth - tr.clientWidth;
      box.classList.toggle('at-start', tr.scrollLeft <= 2);
      box.classList.toggle('at-end', tr.scrollLeft >= max - 2);
      box.classList.toggle('fits', max <= 2);
    };
    tgEdges = edges;
    tr.addEventListener('scroll', edges, { passive: true });
    window.addEventListener('resize', edges);
    if (window.ResizeObserver) new ResizeObserver(edges).observe(tr);
    box.addEventListener('click', function (e) {
      const b = e.target.closest('[data-car]'); if (!b) return;
      const card = tr.querySelector('.tcard'), step = card ? card.getBoundingClientRect().width + 16 : 280;
      tr.scrollBy({ left: +b.dataset.car * Math.max(step, Math.floor(tr.clientWidth / step) * step), behavior: 'smooth' });
    });
    let drag = null;
    tr.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || tr.scrollWidth <= tr.clientWidth) return;
      drag = { x: e.clientX, left: tr.scrollLeft, moved: false, id: e.pointerId };
    });
    tr.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) { drag.moved = true; tr.classList.add('dragging'); try { tr.setPointerCapture(e.pointerId); } catch (err) { /* pointeur déjà relâché */ } }
      tr.scrollLeft = drag.left - dx;
    });
    const end = function (e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const moved = drag.moved; drag = null;
      if (!moved) return;
      const left = tr.scrollLeft; tr.classList.remove('dragging');
      tr.scrollLeft = left;
      const stop = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
      tr.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(function () { tr.removeEventListener('click', stop, { capture: true }); }, 0);
    };
    tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end); tr.addEventListener('lostpointercapture', end);
    tr.addEventListener('dragstart', function (e) { e.preventDefault(); });
    requestAnimationFrame(edges);
  }
  /* ---------- Recherche rapide (barre du haut, hors tableau) ---------- */
  function bindSearch() {
    const box = $('#al-gsearch'), inp = $('#al-gs'), out = $('#al-gs-list');
    let items = [], act = -1;
    const fold = function (t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
    const mark = function (txt, words) {
      const f = fold(txt);
      let hits = [];
      words.forEach(function (w) { let i = f.indexOf(w); while (w && i >= 0) { hits.push([i, i + w.length]); i = f.indexOf(w, i + w.length); } });
      if (!hits.length) return R.esc(txt);
      hits.sort(function (a, b) { return a[0] - b[0]; });
      let o = '', k = 0;
      hits.forEach(function (h) { if (h[0] < k) return; o += R.esc(txt.slice(k, h[0])) + '<mark>' + R.esc(txt.slice(h[0], h[1])) + '</mark>'; k = h[1]; });
      return o + R.esc(txt.slice(k));
    };
    const close = function () { out.hidden = true; box.classList.remove('open'); inp.setAttribute('aria-expanded', 'false'); act = -1; };
    const draw = function () {
      const q = fold(inp.value).trim(), words = q.split(/\s+/).filter(Boolean);
      const ok = function (hay) { const f = fold(hay); return words.every(function (w) { return f.indexOf(w) >= 0; }); };
      const boards = S.list().filter(function (b) { return AL.TOOLS[b.tool] && (!words.length || ok(b.name + ' ' + (b.folder || '') + ' ' + AL.TOOLS[b.tool].name + ' ' + AL.TOOLS[b.tool].full)); }).slice(0, words.length ? 8 : 6);
      const tools = words.length ? AL.TOOL_ORDER.filter(function (t) { return t !== 'libre' && ok(AL.TOOLS[t].name + ' ' + AL.TOOLS[t].full); }).slice(0, 5) : [];
      items = boards.map(function (b) { return { k: 'b', id: b.id }; }).concat(tools.map(function (t) { return { k: 't', id: t }; }));
      let h = '';
      if (boards.length) h += '<div class="gs-h">' + (words.length ? 'Mes tableaux' : 'Tableaux récents') + '</div>' + boards.map(function (b, i) {
        const T = AL.TOOLS[b.tool];
        return '<button type="button" class="gs-it" role="option" data-i="' + i + '"><span class="gs-ic">' + AL.icon(T.icon, 24) + '</span><span class="gs-tx"><b translate="no">' + mark(b.name, words) + '</b><small>' + R.esc(T.name) + (b.folder ? ' · <span translate="no">' + R.esc(b.folder) + '</span>' : '') + ' · ' + fmtDate(b.updatedAt) + '</small></span>' + (b.cloud ? '<i class="gs-sh">' + AL.ui('users', 14) + '</i>' : '') + '</button>';
      }).join('');
      if (tools.length) h += '<div class="gs-h">Outils</div>' + tools.map(function (t, j) {
        const T = AL.TOOLS[t];
        return '<button type="button" class="gs-it" role="option" data-i="' + (boards.length + j) + '"><span class="gs-ic">' + AL.icon(T.icon, 24) + '</span><span class="gs-tx"><b>' + mark(T.full, words) + '</b><small>Nouveau tableau</small></span>' + AL.ui('plus', 16) + '</button>';
      }).join('');
      if (!items.length) h = words.length ? '<div class="gs-none">' + AL.ui('search', 18) + '<span>Aucun tableau trouvé</span></div>' : '';
      out.innerHTML = h;
      act = items.length && words.length ? 0 : -1; light();
      out.hidden = !h; box.classList.toggle('open', !!h); inp.setAttribute('aria-expanded', h ? 'true' : 'false');
    };
    const light = function () { out.querySelectorAll('.gs-it').forEach(function (b) { b.classList.toggle('on', +b.dataset.i === act); }); const a = out.querySelector('.gs-it.on'); if (a) a.scrollIntoView({ block: 'nearest' }); };
    const pick = function (i) {
      const it = items[i]; if (!it) return;
      inp.value = ''; close(); inp.blur();
      if (it.k === 'b') location.hash = '#/b/' + it.id; else newBoardDialog(it.id);
    };
    inp.addEventListener('input', draw);
    inp.addEventListener('focus', draw);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!items.length) return; e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; light(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(act >= 0 ? act : 0); }
      else if (e.key === 'Escape') { if (inp.value) { inp.value = ''; draw(); } else { close(); inp.blur(); } }
    });
    out.addEventListener('mousedown', function (e) { e.preventDefault(); });
    out.addEventListener('click', function (e) { const b = e.target.closest('.gs-it'); if (b) pick(+b.dataset.i); });
    out.addEventListener('mousemove', function (e) { const b = e.target.closest('.gs-it'); if (b && +b.dataset.i !== act) { act = +b.dataset.i; light(); } });
    inp.addEventListener('blur', function () { setTimeout(close, 120); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && !document.body.classList.contains('in-editor') && getComputedStyle(box).display !== 'none') { e.preventDefault(); inp.focus(); inp.select(); }
    });
    window.addEventListener('hashchange', close);
  }
  function bindHome() {
    const home = $('#view-home');
    home.addEventListener('click', function (e) {
      const o = e.target.closest('[data-open]'); if (o && o.dataset.open) { location.hash = '#/b/' + o.dataset.open; return; }
      const md = e.target.closest('[data-model]'); if (md) { AL.Feed.depuis(md.dataset.model); return; }
      const t = e.target.closest('[data-tool]'); if (t) { if (t.dataset.tool === 'libre') newBoardDialog('libre'); else openTool(t.dataset.tool); return; }
      const n = e.target.closest('[data-new]'); if (n) { newBoardDialog(n.dataset.new); return; }
      const a = e.target.closest('[data-pa]'); if (a) projectAction(a.dataset.pa, a.dataset.id);
    });
    bindCarousel();
    $('#al-psearch').addEventListener('input', renderProjects);
    $('#al-pfilter').innerHTML = '<option value="">Tous les outils</option>' + AL.TOOL_ORDER.map(function (t) { return '<option value="' + t + '">' + AL.TOOLS[t].name + '</option>'; }).join('');
    $('#al-pfilter').addEventListener('change', renderProjects);
  }
  function projectAction(a, id) {
    const b = S.get(id); if (!b) return;
    if (a === 'rename') {
      AL.modal({
        title: 'Renommer et classer',
        body: fld('Nom du tableau', '<input type="text" name="name" value="' + R.esc(b.name) + '">') + fld('Dossier', '<input type="text" name="folder" list="al-folders" value="' + R.esc(b.folder || '') + '">') + folderList(),
        buttons: [{ label: 'Annuler', value: null }, { label: 'Enregistrer', value: 'ok', cls: 'primary', submit: true }]
      }).then(function (r) {
        if (!r) return;
        b.name = String(r.data.name || '').trim() || b.name; b.folder = String(r.data.folder || '').trim(); b.updatedAt = Date.now();
        S.flush(); renderHome();
      });
    } else if (a === 'dup') { const c = S.duplicate(id); if (c) { AL.toast('Copie créée : ' + c.name); renderHome(); } }
    else if (a === 'pdf') AL.E.exportPDF(b);
    else if (a === 'del') {
      AL.modal({
        title: 'Supprimer le tableau',
        body: '<p>Supprimer définitivement « <b translate="no">' + R.esc(b.name) + '</b> » ?</p>',
        buttons: [{ label: 'Annuler', value: null }, { label: 'Supprimer définitivement', value: 'del', cls: 'danger', submit: true }]
      }).then(function (r) { if (r) { const ob = S.get(id); if (ob && AL.cloud) AL.cloud.removed(ob); S.remove(id); AL.toast('Tableau supprimé'); renderHome(); } });
    }
  }

  /* ---------- En-tête de l'éditeur ---------- */
  function setState(st) {
    const el = $('#bh-state'); if (!el) return;
    el.className = 'save-state ' + st;
    el.innerHTML = st === 'pending' ? 'Enregistrement…' : st === 'error' ? 'Non enregistré' : AL.ui('check', 14) + ' Enregistré';
  }
  function renderBoardHead(b) {
    const T = AL.TOOLS[b.tool];
    $('#bh-icon').innerHTML = AL.icon(T.icon, 26);
    $('#bh-name').textContent = b.name; $('#bh-name').title = b.name;
    $('#bh-boards').innerHTML = (b.demo ? [b] : S.list(b.tool)).map(function (o) { return '<option value="' + o.id + '"' + (o.id === b.id ? ' selected' : '') + '>' + R.esc(o.name) + '</option>'; }).join('');
    setState('saved');
  }
  function bindHead() {
    $('#bh-boards').addEventListener('change', function () { location.hash = '#/b/' + this.value; });
    $('#bh-new').addEventListener('click', function () { if (AL.E.board) newBoardDialog(AL.E.board.tool); });
    $('#bh-present').addEventListener('click', function () { AL.E.present(); });
    $('#bh-share').addEventListener('click', function (e) { if (AL.E.guest) { e.stopImmediatePropagation(); AL.askAccount(AL.E.board && AL.E.board.tool); } }, true);
    document.addEventListener('click', function (e) { const g = e.target.closest('[data-guest]'); if (g) AL.goAccount(g.dataset.guest, AL.E.board && AL.E.board.tool); });
    $('#bh-export').addEventListener('click', function (e) { e.stopPropagation(); togglePop('export', this); });
    $('#al-pop').addEventListener('click', onPopClick);
    document.addEventListener('pointerdown', function (e) { const p = $('#al-pop'); if (p.classList.contains('on') && !p.contains(e.target) && !e.target.closest('#bh-export')) closePop(); });
    window.addEventListener('resize', closePop);
  }

  /* ---------- Fenêtre « Exporter » ---------- */
  function togglePop(kind, btn) {
    const p = $('#al-pop');
    if (p.classList.contains('on') && p.dataset.kind === kind) { closePop(); return; }
    p.dataset.kind = kind;
    renderPop(kind);
    const r = btn.getBoundingClientRect();
    p.style.top = (r.bottom + 8) + 'px';
    p.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
    p.classList.add('on');
  }
  function closePop() { const p = $('#al-pop'); if (p) p.classList.remove('on'); }
  function renderPop() {
    const p = $('#al-pop');
    p.innerHTML = [['png', 'expPng', 'Image PNG'], ['svg', 'expSvg', 'Image SVG'], ['pdf', 'expPdf', 'PDF']].concat(AL.E.slides && AL.E.board.tool !== 'cv' && AL.E.slides().length ? [['slides', 'expSlides', 'Diapositives (PDF)']] : [])
        .map(function (x) { return '<button class="pop-item pop-exp-i" data-px="' + x[0] + '">' + (AL.fa ? AL.fa(x[1], 30) : '') + '<span><b>' + x[2] + '</b></span></button>'; }).join('');
  }
  function onPopClick(e) {
    const x = e.target.closest('[data-px]'); if (!x) return;
    closePop();
    const k = x.dataset.px;
    if (k === 'png') AL.E.exportPNG(); else if (k === 'svg') AL.E.exportSVG(); else if (k === 'pdf') AL.E.exportPDF(); else if (k === 'slides') AL.E.exportSlidesPDF();
  }

  /* ---------- Démarrage ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-ui]').forEach(function (n) { n.innerHTML = AL.ui(n.dataset.ui, +n.dataset.size || 18); });
    $('#al-logo').innerHTML = AL.icon('logo', 46);
    $('#al-homeicon').innerHTML = AL.icon('navHome', 34);
    $('#al-projicon').innerHTML = AL.icon('navProjects', 24);
    S.onStatus = setState;
    S.use(AL.cloud && AL.cloud.user() ? AL.cloud.user().email : '');
    buildNav();
    window.addEventListener('al:store', function () { renderNav(); if ($('#view-home').classList.contains('on') && !S.loading) renderHome(); });
    AL.E.init();
    bindHome();
    bindSearch();
    bindHead();
    window.addEventListener('hashchange', route);
    $('#al-hist').addEventListener('click', function (e) { const b = e.target.closest('[data-h]'); if (b && !b.disabled) histAller(+b.dataset.h); });
    window.addEventListener('al:session', function () { if (AL.Admin) AL.Admin.reset(); route(); });
    if (AL.Notif) AL.Notif.init();
    window.addEventListener('al:modeles', function () { renderNav(); if (document.body.classList.contains('in-editor') || document.body.classList.contains('on-feed') || document.body.classList.contains('on-landing')) return; if ($('#view-home').classList.contains('on')) renderHome(); });
    window.addEventListener('al:boards', function () { if (!document.body.classList.contains('in-editor')) renderHome(); else if (AL.E.board) renderBoardHead(AL.E.board); });
    route();
    if (AL.cloud) AL.cloud.init();
    setInterval(function () {
      const slides = document.querySelectorAll('.bg-slide');
      if (document.hidden || document.body.classList.contains('in-editor') || document.body.classList.contains('on-landing') || slides.length < 2) return;
      let si = Array.prototype.findIndex.call(slides, function (x) { return x.classList.contains('on'); });
      if (si >= 0) slides[si].classList.remove('on');
      slides[(si + 1) % slides.length].classList.add('on');
    }, 20000);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { R.clearCache(); if (AL.E.board && document.body.classList.contains('in-editor')) AL.E.render(); });
  });
})(window.AL);
