/* Atelier BMH — moteur de tableau blanc (sélection, déplacement, connecteurs, propriétés, export)
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  const R = AL.R;
  const E = AL.E = {
    board: null, tool: 'select', topt: {}, activeKey: 'select', sel: new Set(), view: { x: 0, y: 0, z: 1 },
    grid: true, hist: [], fut: [], hkey: null, htime: 0, drag: null, space: false, clip: null, pasteN: 0, placeN: 0, editing: null
  };
  let svg, vp, content, overlay, gridRect, gridPat, gridDot, gridLine, flPat, flLine, stage, txt, toolbar, flyout, lib, props, tip, zoomLbl, fileIn;
  let flyItems = [], raf = 0, tipT = 0, tipHidden = 0, fileMode = 'board';
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const r1 = function (v) { return Math.round(v * 10) / 10; };

  /* ================= Initialisation ================= */
  E.init = function () {
    stage = $('#al-stage'); svg = $('#al-svg'); vp = $('#al-vp'); content = $('#al-content'); overlay = $('#al-overlay');
    gridRect = $('#al-gridrect'); gridPat = $('#al-gridpat'); gridDot = $('#al-griddot'); gridLine = $('#al-gridline'); flPat = $('#al-flgrid'); flLine = $('#al-flline');
    txt = $('#al-txt'); toolbar = $('#al-toolbar'); flyout = $('#al-flyout'); lib = $('#al-lib'); props = $('#al-props'); tip = $('#al-tip'); zoomLbl = $('#al-zoomlbl');
    fileIn = $('#al-imgfile');
    $('#al-defs').innerHTML = R.DEFS;

    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', statusMove);
    svg.addEventListener('pointermove', suivrePtr, { passive: true });
    svg.addEventListener('pointerdown', suivrePtr, { passive: true });
    svg.addEventListener('pointerleave', function () { ptr.dans = false; }, { passive: true });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    svg.addEventListener('wheel', onWheel, { passive: false });
    svg.addEventListener('dblclick', onDbl);
    svg.addEventListener('contextmenu', function (e) { openMenu(e); });
    svg.addEventListener('dragover', function (e) { e.preventDefault(); });
    svg.addEventListener('drop', onDrop);
    document.addEventListener('paste', onPaste);
    /* Le tableau ne doit jamais défiler (un clic sur une icône en bas d'un menu le décalait) */
    const stageEl = svg.closest('.stage') || svg.parentElement;
    stageEl.addEventListener('scroll', function () { if (stageEl.scrollTop || stageEl.scrollLeft) { stageEl.scrollTop = 0; stageEl.scrollLeft = 0; } });
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', function (e) { if (e.code === 'Space') { E.space = false; svg.classList.remove('grab'); } });
    document.addEventListener('pointerdown', function (e) {
      if (!flyout.contains(e.target) && !toolbar.contains(e.target)) closeFlyout();
    }, true);

    txt.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); commitText(); }
      else if (e.key === 'Tab' && E.editing && (E.get(E.editing.id) || {}).kind === 'smartart') {
        e.preventDefault();
        const v = txt.value, a = txt.selectionStart, b = txt.selectionEnd, s0 = v.lastIndexOf('\n', a - 1) + 1;
        let e1 = v.indexOf('\n', Math.max(a, b - 1)); if (e1 < 0) e1 = v.length;
        const blk = v.slice(s0, e1).split('\n').map(function (l) { return e.shiftKey ? l.replace(/^(\t| {1,2})/, '') : '\t' + l; }).join('\n');
        txt.value = v.slice(0, s0) + blk + v.slice(e1);
        txt.setSelectionRange(s0, s0 + blk.length);
      }
      else if (e.key === 'Tab') {
        e.preventDefault();
        const id = E.editing && E.editing.id; commitText();
        const el = id && E.get(id); if (el && attachable(el)) { if (e.shiftKey) frere(el); else nouveauRelie(el, E.lastDir || 'r'); }
      }
      e.stopPropagation();
    });
    txt.addEventListener('blur', commitText);

    $('#al-zoombar').addEventListener('click', function (e) {
      const b = e.target.closest('[data-z]'); if (!b) return;
      const a = b.dataset.z;
      if (a === 'in') zoomBy(1.2); else if (a === 'out') zoomBy(1 / 1.2); else if (a === 'fit') E.fit(); else if (a === 'reset') setZoom(1); else if (a === 'grid') toggleGrid(); else if (a === 'bg') toggleBgPick();
    });
    document.addEventListener('pointerdown', function (e) { if (bgPick && bgPick.classList.contains('on') && !e.target.closest('.bgpick, #al-bgbtn')) bgPick.classList.remove('on'); }, true);
    $('#al-histbar').addEventListener('click', function (e) { const b = e.target.closest('[data-a]'); if (b) E.action(b.dataset.a); });
    toolbar.addEventListener('click', function (e) {
      if (!E.guest) return;
      const b = e.target.closest('.tb-btn'); if (!b || b.dataset.t === 'select' || b.dataset.t === 'hand') return;
      e.stopImmediatePropagation(); e.preventDefault(); guestAsk();
    }, true);
    toolbar.addEventListener('click', onToolbarClick);
    toolbar.addEventListener('mouseover', onTipOver);
    toolbar.addEventListener('mouseout', onTipOut);
    toolbar.addEventListener('scroll', hideTip);
    flyout.addEventListener('click', onFlyoutClick);
    if (window.ResizeObserver) new ResizeObserver(keepFlyoutIn).observe(flyout);
    flyout.addEventListener('submit', function (e) { if (!e.target.classList.contains('web-form')) return; e.preventDefault(); webSubmit(e.target); });
    flyout.addEventListener('input', function (e) {
      if (!e.target.classList.contains('fly-search')) return;
      const norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }, q = norm(e.target.value.trim());
      flyout.querySelectorAll('.fly-tile[data-kind]').forEach(function (t) { t.hidden = !!q && norm(t.title).indexOf(q) < 0; });
      flyout.querySelectorAll('.fly-gsec').forEach(function (g) { g.hidden = !!q && !flyout.querySelector('.fly-tile[data-sec="' + g.dataset.sec + '"]:not([hidden])'); });
      flyout.querySelectorAll('.fly-hab .fly-item').forEach(function (b) { b.hidden = !!q && norm(b.textContent).indexOf(q) < 0; });
      const hab = flyout.querySelector('.fly-hab'); if (hab) hab.hidden = !!q && !hab.querySelector('.fly-item:not([hidden])');
    });
    flyout.addEventListener('dragstart', function (e) {
      const t = e.target.closest('.fly-tile[data-kind]'); if (!t) return;
      e.dataTransfer.setData('text/plain', 'al:' + t.dataset.kind + ':' + t.dataset.key);
      e.dataTransfer.effectAllowed = 'copy';
    });
    props.addEventListener('input', onPropInput);
    props.addEventListener('click', onPropClick);
    lib.addEventListener('click', onLibClick);
    lib.addEventListener('input', onLibSearch);
    lib.addEventListener('dragstart', onLibDrag);
    lib.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); E.closeLib(); if (document.activeElement) document.activeElement.blur(); } });
    fileIn.addEventListener('change', function () {
      const files = Array.from(fileIn.files || []); fileIn.value = '';
      if (fileMode === 'photo') { fileMode = 'board'; if (files[0]) readImage(files[0], function (img) { photoMise(E.get(photoId), img); }); return; }
      let done = 0;
      files.forEach(function (f, i) {
        readImage(f, function (img) {
          if (fileMode === 'lib') {
            addToLib(img, true); done++;
            if (done === files.length) { AL.store.flush(); AL.toast(done > 1 ? done + ' icônes ajoutées à « Mes icônes »' : 'Ajouté à « Mes icônes »'); if (lib.classList.contains('on')) E.renderLib(); refreshMine(); }
          }
          else { const c = viewCenter(); placeImage(img, { x: c.x + i * 30, y: c.y + i * 30 }); }
        });
      });
    });
    window.addEventListener('resize', function () { if (E.board) renderOverlay(); });
    visitHandlers();
    applyBg();
  };

  /* ================= Ouverture d'un tableau ================= */
  E.open = function (board) {
    if (pres) E.presentExit();
    if (slPanel) { slPanel.hidden = true; slSig = ''; }
    commitText();
    if (AL.V3 && AL.V3.on) AL.V3.close();
    E.wall = null;
    E.board = board; nivKnown = { b: board.id, ids: new Set((board.elements || []).map(function (e) { return e.id; })) }; E.sel = new Set(); E.hist = []; E.fut = []; E.hkey = null; E.drag = null; E.placeN = 0; E.visitLocal = null; E.nivClic = null;
    (board.elements || []).forEach(function (e) { if (e.type === 'icon' && !e.ifit) R.iconFit(e); });
    if (!board.elements) board.elements = [];
    syncPlanFlags();
    if (board.tool === 'plan') syncPortails();
    attachLinks(board.elements);
    if (AL.FONTS) new Set(board.elements.map(function (e) { return e.font; }).filter(Boolean)).forEach(function (f) { AL.FONTS.loadWeb(f, function () { R.clearCache(); if (E.board === board) E.render(); }); });
    E.buildToolbar(); closeFlyout(); E.closeLib();
    E.setTool('select');
    if (AL.CV) AL.CV.ouvre(board);
    E.render();
    if (board.tool === 'cv') E.zoomPage(AL.CV.pages(board)[0]);
    else if (board.view && board.view.z) { E.view = { x: board.view.x, y: board.view.y, z: board.view.z }; applyView(); }
    else E.fit();
    E.renderProps(); updUndo();
    updVmode();
  };
  /* Bascule Plan 2D / 3D / Visite : outils à l'échelle (plan, spaghetti) */
  function updVmode() {
    let vm = document.getElementById('al-vmode');
    const T = E.board && AL.TOOLS[E.board.tool], on = !!(T && T.metric);
    if (!vm && on) {
      vm = document.createElement('div'); vm.id = 'al-vmode'; vm.className = 'vmode'; vm.setAttribute('role', 'tablist');
      vm.innerHTML = [['2d', 'view2d', 'Plan 2D'], ['3d', 'cube', 'Vue 3D'], ['walk', 'visite', 'Visite']].map(function (q) { return '<button type="button" data-vm="' + q[0] + '" role="tab">' + AL.ui(q[1], 16) + '<span>' + q[2] + '</span></button>'; }).join('');
      vm.addEventListener('click', function (e) { const b = e.target.closest('[data-vm]'); if (b) E.action('view:' + b.dataset.vm); });
      stage.appendChild(vm);
    }
    if (vm) { vm.hidden = !on; E.markVmode(AL.V3 && AL.V3.on ? AL.V3.mode : '2d'); }
    lvBar();
  }
  /* ================= Étages du plan : rez-de-chaussée et étages, chacun avec ses murs, pièces et objets ================= */
  function lvBar() {
    let lb = document.getElementById('al-levels');
    /* les étages se règlent sur les pièces (réglage « Étages ») : la barre RDC / R+1 ne reste que pour les plans qui en ont déjà */
    const on = !!(E.board && E.board.tool === 'plan' && AL.planLevels(E.board));
    if (!lb && (on || (E.board && E.board.tool === 'plan' && nivCtx()))) {
      lb = document.createElement('div'); lb.id = 'al-levels'; lb.className = 'lvbar'; lb.setAttribute('role', 'toolbar'); lb.setAttribute('aria-label', 'Étages');
      lb.addEventListener('click', function (e) {
        const b = e.target.closest('[data-lv]'); if (b) { E.setLevel(+b.dataset.lv); return; }
        const nb = e.target.closest('[data-niv]'); if (nb) { E.setNiv(+nb.dataset.niv); E.nivClic = +nb.dataset.niv; if (AL.V3 && AL.V3.on && AL.V3.goNiv) AL.V3.goNiv(+nb.dataset.niv); return; }
        const a = e.target.closest('[data-lva]'); if (a) E.levelAct(a.dataset.lva);
      });
      stage.appendChild(lb);
    }
    if (!lb) return;
    const nc = !on && E.board && E.board.tool === 'plan' ? nivCtx() : null;
    if (nc) {
      /* étages réglés sur les pièces : RDC, R+1… sur le même plan */
      lb.hidden = false;
      const sg = 'n' + nc.max + ':' + nc.k; if (lb.dataset.sig === sg) return; lb.dataset.sig = sg;
      let hn = '<span class="lv-ico" title="Étage affiché">' + AL.ui('building', 15) + '</span>';
      for (let i = 0; i <= nc.max; i++) hn += '<button type="button" data-niv="' + i + '" class="' + (i === nc.k ? 'on' : '') + '" aria-pressed="' + (i === nc.k) + '">' + (i ? 'R+' + i : 'RDC') + '</button>';
      lb.innerHTML = hn; return;
    }
    lb.hidden = !on; if (!on) return;
    const L = AL.planLevels(E.board), cur = AL.planCur(E.board), n = L ? L.length : 1, sig = JSON.stringify([L, cur, !!(E.readonly || E.guest)]);
    if (lb.dataset.sig === sig) return;
    lb.dataset.sig = sig;
    let h = '<span class="lv-ico" title="Étages">' + AL.ui('building', 15) + '</span>';
    for (let i = 0; i < n; i++) h += '<button type="button" data-lv="' + i + '" class="' + (i === cur ? 'on' : '') + '" title="' + R.esc(AL.planLvName(E.board, i)) + '" aria-pressed="' + (i === cur) + '">' + (i ? 'R+' + i : 'RDC') + '</button>';
    if (!E.readonly && !E.guest) h += (L ? '<button type="button" class="lv-set" data-lva="edit" title="Nom, hauteur ou suppression de l’étage" aria-label="Réglages de l’étage">' + AL.ui('gear', 15) + '</button>' : '');
    lb.innerHTML = h;
  }
  E.lvBar = lvBar;
  E.setLevel = function (i) {
    const L = AL.planLevels(E.board); if (!L) return;
    E.board.lvl = Math.max(0, Math.min(L.length - 1, i | 0));
    E.sel = new Set(); E.render(); E.renderProps(); lvBar();
  };
  /* ---------- Escaliers entre étages ---------- */
  const STAIRS = { escalier: 1, escquart: 1, eschel: 1 };
  E.STAIRS = STAIRS;
  /* un escalier droit va de l'étage lv à celui du dessus : hauteur de l'étage + dalle, marches de 18 cm, giron de 28 cm */
  function escalierAjuste(el, lv) {
    const B = E.board, L = AL.planLevels(B);
    if (!L || lv >= L.length - 1 || !STAIRS[el.ptype]) return false;
    const H = AL.planLvH(B, lv) + AL.LV_SLAB;
    el.hz = H;
    if (el.ptype === 'escalier') {
      const n = Math.max(3, Math.ceil(H / 18)), long = Math.round(n * 28), cx = el.x + el.w / 2, cy = el.y + el.h / 2;
      if (el.w >= el.h) el.w = long; else el.h = long;
      el.x = Math.round(cx - el.w / 2); el.y = Math.round(cy - el.h / 2);
    }
    return true;
  }
  /* ---------- Étages d'une pièce ou d'une maison (réglage « Étages ») : l'escalier monte d'un étage ;
     une pièce qui passe à l'étage sans escalier en reçoit un, un seul pour toute la sélection ---------- */
  function escHauteur(e, H) {
    e.hz = H;
    if (e.ptype === 'escalier') {
      const n = Math.max(3, Math.ceil(H / 18)), long = Math.round(n * 28), cx = e.x + e.w / 2, cy = e.y + e.h / 2;
      if (e.w >= e.h) e.w = long; else e.h = long;
      e.x = Math.round(cx - e.w / 2); e.y = Math.round(cy - e.h / 2);
    }
  }
  function etEscaliers(list) {
    const B = E.board, I = AL.etInfo(B); if (!I) return;
    const rs = list.map(function (q) { return I.roomOf(q.el); }).filter(Boolean); if (!rs.length) return;
    const was = Math.min.apply(null, list.map(function (q) { return q.was | 0; })), top = Math.max.apply(null, rs.map(function (r) { return r.et; }));
    const esc = function (r, n) { return B.elements.find(function (e) { return isPlan(e) && STAIRS[e.ptype] && (e.lv | 0) === r.lv && (e.niv | 0) === n && AL.inPoly({ x: e.x + e.w / 2, y: e.y + e.h / 2 }, r.poly); }); };
    rs.forEach(function (r) { for (let n = r.niv; n < r.niv + r.et; n++) { const e = esc(r, n); if (e) escHauteur(e, r.P); } });
    /* étage gagné sans escalier pour y monter : un escalier par étage, l'un au-dessus de l'autre */
    let nb = 0, r0 = null;
    for (let i = was; i < top; i++) {
      const cand = rs.filter(function (r) { return r.et > i; });
      if (!cand.length || cand.some(function (r) { return esc(r, r.niv + i); })) continue;
      const r = cand.reduce(function (a, b) { return AL.planArea(b.el) > AL.planArea(a.el) ? b : a; }), dessous = i > 0 ? esc(r, r.niv + i - 1) : null;
      let st;
      if (dessous) { st = JSON.parse(JSON.stringify(dessous)); st.id = AL.store.uid(); delete st.niv; }
      else {
        /* premier escalier : droit, le long d'un mur, le pied dans l'angle et l'arrivée tournée vers la pièce, 1 m libre devant et derrière quand la pièce le permet */
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; r.poly.forEach(function (q) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
        const long = Math.round(Math.max(3, Math.ceil(r.P / 18)) * 28), lg = 100, m = 30, hor = x1 - x0 >= y1 - y0;
        st = hor ? AL.mk.plan('escalier', Math.round(Math.max(x0 + m, Math.min(x0 + 100, x1 - long - 100))), Math.round(y1 - m - lg), long, lg)
          : AL.mk.plan('escalier', Math.round(x1 - m - lg), Math.round(Math.max(y0 + m, Math.min(y0 + 100, y1 - long - 100))), lg, long);
        st.name = 'Escalier';
      }
      st.hz = r.P; if (AL.planLevels(B)) st.lv = r.lv; if (r.niv + i) st.niv = r.niv + i;
      const k = B.elements.findIndex(function (e) { return !(isPlan(e) && AL.PLAN_FLOOR[e.ptype]); });
      B.elements.splice(k < 0 ? B.elements.length : k, 0, st); if (nivKnown) nivKnown.ids.add(st.id); nb++; r0 = r0 || r;
    }
    if (nb) AL.toast(nb > 1 ? nb + ' escaliers ajoutés dans « ' + (r0.el.name || 'la pièce') + ' » (un par étage) : déplacez-les à leur place' : 'Escalier ajouté dans « ' + (r0.el.name || 'la pièce') + ' » : déplacez-le à sa place');
  }
  /* escalier posé ou déplacé dans une pièce à étages : il monte d'un étage */
  function escDansEtage(list) {
    const I = AL.etInfo(E.board); if (!I) return false;
    let ch = false;
    list.forEach(function (e) {
      if (!isPlan(e) || !STAIRS[e.ptype]) return;
      let r = I.stair(e);
      /* posé au dernier étage, sans étage au-dessus : c'est l'escalier qui arrive ici, il part de l'étage du dessous */
      if (!r && (e.niv | 0) > 0) {
        const q = Object.assign({}, e, { niv: (e.niv | 0) - 1 }), r2 = I.stair(q);
        if (r2) { if (q.niv) e.niv = q.niv; else delete e.niv; if (nivKnown) nivKnown.ids.add(e.id); r = r2; ch = true; AL.toast('Escalier : il monte ' + (e.niv ? 'de R+' + e.niv : 'du RDC') + ' à R+' + ((e.niv | 0) + 1)); }
      }
      if (r && e.hz !== Math.round(r.H)) { escHauteur(e, Math.round(r.H)); ch = true; }
    });
    return ch;
  }
  /* ---------- Escaliers, rampes et toitures posés : ils se calent tout seuls, comme les portes et fenêtres ---------- */
  /* murs présents à l'étage f */
  function mursEtage(f, lv) {
    const c = nivCtx();
    return E.board.elements.filter(function (w) { return isPlan(w, AL.PLAN_WALL) && (w.lv | 0) === (lv | 0) && ((w.niv | 0) === f || (c && c.I.spans(w, f))); });
  }
  function murProche(el, max) {
    const cx = el.x + el.w / 2, cy = el.y + el.h / 2; let best = null, bd = max;
    mursEtage(el.niv | 0, el.lv).forEach(function (w) {
      const A = wallAxis(w), dx = cx - A.c.x, dy = cy - A.c.y, al = dx * A.u.x + dy * A.u.y, pp = -dx * A.u.y + dy * A.u.x;
      if (Math.abs(al) > A.half + 40 || Math.abs(pp) >= bd) return;
      bd = Math.abs(pp); best = { w: w, A: A, al: al, side: pp >= 0 ? 1 : -1 };
    });
    return best;
  }
  /* escalier : contre le mur le plus proche ; un escalier droit se met le long du mur, en gardant son sens de montée */
  function escCale(el) {
    const m = murProche(el, 300); if (!m) return false;
    const A = m.A, nx = -A.u.y * m.side, ny = A.u.x * m.side;
    if (el.ptype === 'escalier') {
      if (el.h > el.w) { const w = el.w, cx = el.x + el.w / 2, cy = el.y + el.h / 2; el.w = el.h; el.h = w; el.rot = ((el.rot || 0) + 90) % 360; el.x = Math.round(cx - el.w / 2); el.y = Math.round(cy - el.h / 2); }
      const r0 = (el.rot || 0) * Math.PI / 180, up = Math.cos(r0) * A.u.x + Math.sin(r0) * A.u.y >= 0;
      const rot = (((A.deg + (up ? 0 : 180)) % 360) + 360) % 360; el.rot = Math.round(rot * 100) / 100; if (!el.rot) delete el.rot;
      const lim = Math.max(0, A.half - el.w / 2), off = A.T / 2 + el.h / 2 + 1; let al = Math.max(-lim, Math.min(lim, m.al));
      /* porte de l'étage au-dessus dans ce mur, à moins de 6 m : l'arrivée se place devant elle */
      const up1 = (el.niv | 0) + 1, sg = up ? 1 : -1; let bp = 600;
      E.board.elements.forEach(function (d) { if (!isPlan(d, PORTES) || (d.lv | 0) !== (el.lv | 0) || (d.niv | 0) !== up1) return; const r = onWallOf(d, m.w, 45); if (!r) return; const q = r.along - sg * (el.w / 2 - Math.max(d.w, d.h) / 2 - 5); if (Math.abs(q - m.al) < bp) { bp = Math.abs(q - m.al); al = q; } });
      el.x = Math.round(A.c.x + A.u.x * al + nx * off - el.w / 2); el.y = Math.round(A.c.y + A.u.y * al + ny * off - el.h / 2);
    } else {
      const ext = (Math.abs(nx) * el.w + Math.abs(ny) * el.h) / 2, off = A.T / 2 + ext + 1, cx = el.x + el.w / 2, cy = el.y + el.h / 2, pp = (cx - A.c.x) * nx + (cy - A.c.y) * ny;
      el.x = Math.round(el.x + nx * (off - pp)); el.y = Math.round(el.y + ny * (off - pp));
    }
    return true;
  }
  /* rampe : perpendiculaire au mur le plus proche, le haut contre le mur, centrée sur la porte voisine s'il y en a une */
  const PORTES = { porte: 1, porte2: 1, coulissante: 1, portefenetre: 1, baie: 1, portail: 1, garage: 1, porterapide: 1, portailcoul: 1 };
  function rampeCale(el) {
    const m = murProche(el, 400); if (!m) return false;
    const A = m.A, nx = -A.u.y * m.side, ny = A.u.x * m.side;
    let al = m.al, bd = 300;
    E.board.elements.forEach(function (d) { if (!isPlan(d, PORTES) || (d.lv | 0) !== (el.lv | 0)) return; const r = onWallOf(d, m.w, 45); if (r && Math.abs(r.along - m.al) < bd) { bd = Math.abs(r.along - m.al); al = r.along; } });
    const rot = Math.atan2(-ny, -nx) * 180 / Math.PI, cx = A.c.x + A.u.x * al + nx * (A.T / 2 + el.w / 2 + 1), cy = A.c.y + A.u.y * al + ny * (A.T / 2 + el.w / 2 + 1);
    el.rot = Math.round(((rot % 360) + 360) % 360 * 100) / 100; if (!el.rot) delete el.rot;
    el.x = Math.round(cx - el.w / 2); el.y = Math.round(cy - el.h / 2);
    return true;
  }
  /* toiture : posée sur la pièce ou la maison sous elle (ses murs reliés), ajustée aux murs ; la 3D la met au-dessus du dernier étage */
  function toitCale(el) {
    const p = { x: el.x + el.w / 2, y: el.y + el.h / 2 }, lv = el.lv | 0;
    const walls = E.board.elements.filter(function (w) { return isPlan(w, AL.PLAN_WALL) && (w.lv | 0) === lv && !(w.niv | 0); });
    const rooms = E.board.elements.filter(function (e) { return isPlan(e) && e.ptype === 'sol' && !e.zs && (e.lv | 0) === lv && !(e.niv | 0) && AL.inPoly(p, AL.planPoly(e)); });
    let seed = [], pr = null;
    if (rooms.length) {
      pr = rooms.reduce(function (a, b) { return AL.planArea(b) < AL.planArea(a) ? b : a; });
      const poly = AL.planPoly(pr);
      seed = walls.filter(function (w) { return AL.wallEnds(w).every(function (q) { return AL.inPoly(q, poly) || distPoly(q, poly) < 40; }); });
    } else { const m = murProche(Object.assign({}, el, { niv: 0 }), 200); if (m) seed = [m.w]; }
    if (!seed.length) return false;
    /* murs reliés bout à bout ou en T : toute la maison */
    const comp = new Set(seed), ends = function (w) { return AL.wallEnds(w); };
    const touche = function (a, b) {
      const A = wallAxis(b);
      return ends(a).some(function (q) { const dx = q.x - A.c.x, dy = q.y - A.c.y, al = dx * A.u.x + dy * A.u.y, pp = -dx * A.u.y + dy * A.u.x; return Math.abs(al) <= A.half + 30 && Math.abs(pp) <= A.T / 2 + 30; });
    };
    /* seulement les murs de même hauteur d'étages : une pièce à étages a son toit, une pièce de plain-pied le sien */
    const I = AL.etInfo(E.board), ne = function (w) { return I ? I.wall(w) : 0; }, haut = pr ? Math.min(AL.ET_MAX || 9, pr.et | 0) : ne(seed[0]);
    seed.forEach(function (w) { if (ne(w) !== haut) comp.delete(w); });
    let grow = true;
    while (grow) { grow = false; walls.forEach(function (w) { if (comp.has(w) || ne(w) !== haut) return; for (const c of comp) if (touche(w, c) || touche(c, w)) { comp.add(w); grow = true; break; } }); }
    if (!comp.size) return false;
    const r = roofFor(Array.from(comp), el.ptype); if (!r) return false;
    ['x', 'y', 'w', 'h', 'rot', 'alt', 'hz', 'rev'].forEach(function (k) { if (r[k] != null) el[k] = r[k]; else delete el[k]; });
    delete el.niv;
    return true;
  }
  function distPoly(q, P) {
    let d = 1e9;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L2)) : 0; d = Math.min(d, Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy)); }
    return d;
  }

  E.deleteLevel = function (i) {
    const B = E.board; if (!AL.planLevels(B) || E.readonly) return;
    E.pushHist();
    B.elements = B.elements.filter(function (e) { return (e.lv | 0) !== i; });
    B.elements.forEach(function (e) { if ((e.lv | 0) > i) e.lv = (e.lv | 0) - 1; });
    B.levels.splice(i, 1);
    if (B.levels.length < 2) { delete B.levels; delete B.lvl; B.elements.forEach(function (e) { delete e.lv; }); }
    else B.lvl = Math.max(0, Math.min(B.levels.length - 1, i - 1));
    E.sel = new Set(); E.changed(); E.renderProps(); lvBar();
  };
  E.levelAct = function (a) {
    if (a === 'edit') {
      const L = AL.planLevels(E.board); if (!L) return;
      const i = AL.planCur(E.board), q = L[i];
      AL.modal({ title: 'Étage « ' + AL.planLvName(E.board, i) + ' »', body: '<label class="fld"><span>Nom</span><input name="nom" type="text" maxlength="40" value="' + R.esc(AL.planLvName(E.board, i)) + '"></label>' +
        '<label class="fld"><span>Hauteur sous plafond (m)</span><input name="h" type="number" min="2" max="15" step="0.05" value="' + (AL.planLvH(E.board, i) / 100) + '"></label>',
        buttons: [{ label: 'Supprimer l’étage', value: 'del', cls: 'danger' }, { label: 'Annuler', value: null }, { label: 'Valider', value: 'ok', cls: 'primary', submit: true }] })
        .then(function (r) {
          if (!r) return;
          if (r.value === 'del') {
            AL.modal({ title: 'Supprimer « ' + AL.planLvName(E.board, i) + ' » ?', body: '<p>Les murs, pièces et objets de cet étage seront supprimés. Vous pourrez annuler.</p>',
              buttons: [{ label: 'Annuler', value: null }, { label: 'Supprimer', value: 'ok', cls: 'danger', submit: true }] }).then(function (c) { if (c) E.deleteLevel(i); });
            return;
          }
          const nm = String(r.data.nom || '').replace(/[<>"'`&\\]/g, '').trim().slice(0, 40), h = Math.round(parseFloat(String(r.data.h).replace(',', '.')) * 100);
          E.pushHist();
          const old = AL.planLvH(E.board, i);
          q.name = nm || AL.planLvName(E.board, i);
          if (h >= 200 && h <= 1500 && h !== old) {
            q.h = h;
            E.board.elements.forEach(function (e) { if ((e.lv | 0) === i && e.type === 'widget' && e.kind === 'plan' && AL.PLAN_WALL[e.ptype] && AL.planZ(e) === old) e.hz = h; });
            E.board.elements.forEach(function (e) { if ((e.lv | 0) === i && e.type === 'widget' && e.kind === 'plan' && STAIRS[e.ptype] && e.hz === old + AL.LV_SLAB) escalierAjuste(e, i); });
          }
          E.changed(); lvBar();
        });
    }
  };
  /* Chargement de la 3D à la demande (three.min.js puis plan3d.js) */
  let v3State = 0, v3Want = null;
  let v3Start = null;
  AL.view3D = function (mode, start) {
    if (mode === '2d') { if (AL.V3 && AL.V3.on) AL.V3.close(); E.markVmode('2d'); return; }
    if (v3State === 2) { AL.V3.open(mode, start); return; }
    v3Want = mode; v3Start = start || null; E.markVmode(mode);
    if (v3State === 1) return;
    v3State = 1; stage.classList.add('v3-loading');
    /* même dossier et même numéro de version que app.js (le navigateur ne garde pas une ancienne 3D en cache) */
    const me = document.querySelector('script[src*="app.js"]'), src = me ? me.getAttribute('src') : 'js/app.js', base = src.replace(/app\.js(\?.*)?$/, ''), ver = (src.match(/\?[^#]*$/) || [''])[0];
    const load = function (f) { return new Promise(function (ok, ko) { const sc = document.createElement('script'); sc.src = base + f + ver; sc.async = true; sc.onload = ok; sc.onerror = ko; document.head.appendChild(sc); }); };
    (window.THREE ? Promise.resolve() : load('three.min.js')).then(function () { return AL.V3 ? null : load('plan3d.js'); }).then(function () {
      v3State = 2; stage.classList.remove('v3-loading');
      const m = v3Want; v3Want = null;
      if (m && E.board && AL.TOOLS[E.board.tool] && AL.TOOLS[E.board.tool].metric && document.body.classList.contains('in-editor')) AL.V3.open(m, v3Start); else E.markVmode('2d');
      v3Start = null;
    }, function () { v3State = 0; stage.classList.remove('v3-loading'); E.markVmode('2d'); AL.toast('La vue 3D n’a pas pu s’ouvrir'); });
  };
  E.markVmode = function (m) { const vm = document.getElementById('al-vmode'); if (vm) vm.querySelectorAll('[data-vm]').forEach(function (b) { b.classList.toggle('on', b.dataset.vm === m); b.setAttribute('aria-selected', b.dataset.vm === m ? 'true' : 'false'); }); };
  E.select = function (ids) { selectIds(ids || []); };
  E.commitText = function () { commitText(); };

  E.get = function (id) { const els = E.board.elements; for (let i = 0; i < els.length; i++) if (els[i].id === id) return els[i]; return null; };
  function selected() { return E.board ? E.board.elements.filter(function (e) { return E.sel.has(e.id); }) : []; }
  /* élément de l'étage affiché (toujours vrai pour un plan sans étage) */
  /* Étages sur un seul plan : étage affiché (RDC, R+1…) ; on modifie ce qui est à cet étage, le reste est grisé ou caché */
  let nivC = null;
  function nivCtx() {
    const B = E.board; if (!B || B.tool !== 'plan' || AL.planLevels(B)) return null;
    const sig = B.id + '|' + (B.updatedAt || 0) + '|' + B.elements.length + '|' + (B.niv | 0);
    if (nivC && nivC.sig === sig) return nivC.c;
    const I = AL.etInfo(B), max = I ? I.maxNiv(0) : 0;
    const c = max ? { I: I, max: max, k: Math.max(0, Math.min(max, B.niv | 0)) } : null;
    nivC = { sig: sig, c: c };
    return c;
  }
  E.nivCtx = nivCtx;
  function nivState(e, c) {
    if (!c || e.type !== 'widget' || e.kind !== 'plan') return 'on';
    const n = e.niv | 0, k = c.k, room = e.ptype === 'sol' && !e.zs, wall = AL.PLAN_WALL[e.ptype];
    if (ROOFS.indexOf(e.ptype) >= 0) return 'on';
    if (!k) return n ? 'hide' : 'on';
    if (n === k) return 'on';
    if (wall && n < k && c.I.spans(e, k)) return 'on';
    if (room && n < k) { const r = c.I.roomOf(e); if (r && n + r.et >= k) return 'on'; }
    /* escalier qui arrive à cet étage : visible et modifiable ici aussi, grisé si un autre escalier repart du même endroit */
    if (STAIRS[e.ptype] && n === k - 1) return E.board.elements.some(function (o) { return o !== e && isPlan(o) && STAIRS[o.ptype] && (o.niv | 0) === k && Math.abs(o.x + o.w / 2 - e.x - e.w / 2) < 60 && Math.abs(o.y + o.h / 2 - e.y - e.h / 2) < 60; }) ? 'ghost' : 'on';
    if ((wall || room || e.ptype === 'batlog') && n < k) return 'ghost';
    return 'hide';
  }
  function onLv(e) { if (AL.planLevels(E.board) && (e.lv | 0) !== AL.planCur(E.board)) return false; const c = nivCtx(); return !c || nivState(e, c) === 'on'; }
  E.setNiv = function (k) {
    const c = nivCtx(); if (!c) return;
    E.board.niv = Math.max(0, Math.min(c.max, k | 0)); if (!E.board.niv) delete E.board.niv;
    E.sel = new Set(); E.render(); E.renderProps(); lvBar();
  };
  E.onLv = onLv;
  /* visite : la barre RDC · R+1… suit l'étage du visiteur ; petit plan : éléments présents à l'étage k */
  E.nivSuivi = function (n) { const c = nivCtx(); if (!c) return; const k = Math.max(0, Math.min(c.max, n | 0)); if (k === c.k) return; if (k) E.board.niv = k; else delete E.board.niv; E.queueRender(); lvBar(); };
  E.nivVu = function (e, k) { const c = nivCtx(); return !c || nivState(e, { I: c.I, max: c.max, k: k }) === 'on'; };
  function mapEls() { return new Map(E.board.elements.map(function (e) { return [e.id, e]; })); }
  function isFrame(e) { return e.type === 'shape' && e.shape === 'frame'; }
  function inside(e, f) { return e.x >= f.x && e.y >= f.y && e.x + e.w <= f.x + f.w && e.y + e.h <= f.y + f.h; }
  function snap(v) { return Math.round(v / 10) * 10; }
  function rectOf(a, b) { return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }; }

  /* ================= Outils actifs ================= */
  E.setTool = function (t, opt, key) {
    if (E.wall && (t !== 'wall' || (opt && opt.ptype && opt.ptype !== E.wall.ptype) || !!(opt && opt.zone) !== !!E.wall.zone)) finishWall();
    if (AL.V3 && AL.V3.on && t !== 'select' && t !== 'hand') AL.V3.close();
    E.tool = t; E.topt = opt || {}; E.activeKey = key || t; E.hover = null;
    if (t === 'wall') E.wall = { ptype: E.topt.ptype || 'mur', close: !!E.topt.close, zone: !!E.topt.zone, pts: [], cur: null, typed: '' };
    if (svg) svg.setAttribute('data-tool', t);
    if (toolbar) toolbar.querySelectorAll('[data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k === E.activeKey); });
    if (lib && lib.classList.contains('on')) { const lb = toolbar.querySelector('[data-k="library"]'); if (lb) lb.classList.add('on'); }
  };

  const COMMON = [
    { k: 'select', t: 'select', ui: 'select', tip: 'Sélection', sc: 'V' },
    { k: 'hand', t: 'hand', ui: 'hand', tip: 'Main', sc: 'H ou Espace' },
    { sep: 1 },
    { k: 'text', t: 'text', ui: 'text', tip: 'Texte', sc: 'T' },
    { k: 'note', t: 'note', ui: 'note', tip: 'Post-it', sc: 'N' },
    { k: 'shapes', fly: 'shapes', ui: 'shapes', tip: 'Formes' },
    { k: 'smartart', fly: 'smartart', ui: 'smartart', tip: 'SmartArt' },
    { k: 'links', fly: 'links', ui: 'arrow', tip: 'Lignes et connecteurs' },
    { k: 'frame', t: 'frame', ui: 'frame', tip: 'Zone / cadre', sc: 'F' },
    { k: 'slides', act: 'slides', ui: 'slides', tip: 'Diapositives' },
    { sep: 1 },
    { k: 'library', act: 'library', ui: 'library', tip: 'Bibliothèque', sc: 'B' },
    { k: 'image', act: 'image', ui: 'image', tip: 'Image' },
    { k: 'web', fly: 'web', ui: 'webSearch', tip: 'Recherche web' },
    { k: 'emojis', fly: 'emojis', ui: 'smile', tip: 'Emojis' },
    { k: 'template', act: 'template', ui: 'template', tip: 'Exemple' }
  ];
  function flowIcon(key, size) {
    const f = AL.FLOWS[key]; if (!f) return '';
    const s = size || 24;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '">' + R.lineSample(3, 12, 21, 12, { color: f.color, width: f.style === 'push' ? 1.5 : 1.4, style: f.style, dashColor: f.dashColor }) + '</svg>';
  }
  function btnHTML(b) {
    if (b.sep) return '<div class="tb-sep"></div>';
    let ico;
    if (b.letter) ico = '<span class="tb-letter" style="background:' + b.color + ';color:' + AL.fgOn(b.color) + '">' + b.letter + '</span>';
    else if (b.flow) ico = flowIcon(b.flow);
    else if (b.icon) ico = AL.icon(b.icon, 26);
    else ico = AL.ui(b.ui, 20);
    const k = b.k || b.act || b.fly;
    return '<button class="tb-btn' + (b.fly ? ' has-fly' : '') + '" data-k="' + k + '"' + (b.t ? ' data-t="' + b.t + '"' : '') + (b.act ? ' data-act="' + b.act + '"' : '') + (b.fly ? ' data-fly="' + b.fly + '"' : '') +
      ' data-tip="' + R.esc(b.tip + (b.sc ? ' (' + b.sc + ')' : '')) + '" aria-label="' + R.esc(b.tip) + '">' + ico + '</button>';
  }
  E.buildToolbar = function () {
    const T = AL.TOOLS[E.board.tool], fold = ((AL.store.data.prefs || {}).tbFold) || {};
    planPanel(E.board.tool === 'plan');
    const chev = '<svg class="tb-chev" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const isFold = function (k, def) { return k in fold ? !!fold[k] : def; };
    /* Étiquette de groupe : icône de l'outil (largeur fixe, quel que soit le nom) */
    const group = function (k, Tt, items, def) {
      return '<div class="tb-group tb-tool' + (isFold(k, def) ? ' folded' : '') + '"><button type="button" class="tb-tag" data-fold="' + k + '" title="' + R.esc(Tt.full || Tt.name) + '" aria-label="Réduire ou afficher le menu ' + R.esc(Tt.name) + '">' + AL.icon(Tt.icon, 20) + chev + '</button>' + items.map(btnHTML).join('') + '</div>';
    };
    let h = '<div class="tb-group' + (isFold('common', false) ? ' folded' : '') + '"><button type="button" class="tb-fold" data-fold="common" aria-label="Réduire ou afficher les outils">' + chev + '</button>' + COMMON.filter(function (b) { return !(T && T.seul && (b.k === 'slides' || b.k === 'template')); }).map(function (b) { return btnHTML(b.k === 'template' && E.board.tool === 'libre' ? { k: 'template', fly: 'models', ui: 'template', tip: 'Modèles des outils' } : b); }).join('') + '</div>';
    if (T && T.side && T.side.length) h += group('tool', T, T.side, false);
    /* Nouveau tableau : les menus de tous les outils, chacun dans son groupe repliable */
    if (E.board.tool === 'libre') AL.TOOL_ORDER.forEach(function (t) {
      const U = AL.TOOLS[t]; if (t === 'libre' || !U || U.seul) return;
      const items = [{ k: 'model:' + t, act: 'model:' + t, icon: U.icon, tip: 'Modèle complet « ' + U.full + ' »' }].concat((U.side || []).filter(function (b) { return !b.fly || b.fly !== 'flows'; }).map(function (b) {
        const c = Object.assign({}, b), a = b.act || '';
        if (a.indexOf('ins:') === 0) c.act = 'tins:' + t + ':' + a.slice(4);
        else if (a.indexOf('zone:') === 0) c.act = 'tzone:' + t + ':' + a.slice(5);
        c.k = t + '/' + (c.act || c.fly || '');
        return c;
      }));
      h += group('lt:' + t, U, items, true);
    });
    toolbar.innerHTML = h;
  };
  /* ---------- Panneau « Plan » à droite : style, calques, surfaces ; barre d'état en bas à gauche ---------- */
  const LAYERS = [['murs', 'Murs', 'wall'], ['ouv', 'Portes et fenêtres', 'door'], ['pieces', 'Pièces', 'room'], ['noms', 'Noms des pièces', 'text'], ['surfaces', 'Surfaces', 'shapeRoom'],
    ['mobilier', 'Mobilier', 'sofa'], ['equip', 'Équipements', 'rack'], ['secteurs', 'Secteurs au sol', 'zoneP'], ['cotes', 'Cotes', 'dims'], ['flux', 'Circulations', 'route'], ['annot', 'Annotations', 'compass'], ['calque', 'Plan importé', 'image']];
  const OUTDOOR = { herbe: 1, paves: 1, gravier: 1, enrobe: 1 };
  let plPanel = null, plSig = '', plStatus = null, stRaf = 0, stX = -1, stY = -1;
  const fm2 = function (v) { return v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  function planPanel(on) {
    if (!on) { if (plPanel) plPanel.hidden = true; if (plStatus) plStatus.hidden = true; return; }
    const open = !!(AL.store.data.prefs || {}).plOpen;
    if (!plPanel) {
      plPanel = document.createElement('aside'); plPanel.className = 'pl-right'; plPanel.id = 'pl-right'; plPanel.setAttribute('aria-label', 'Plan');
      props.insertAdjacentElement('afterend', plPanel);
      plPanel.addEventListener('click', function (e) {
        const b = e.target.closest('[data-pr]'); if (!b) return;
        const v = b.dataset.pr;
        if (v === 'fold') { E.action('calques'); return; }
        if (v.indexOf('room:') === 0) { const el = E.get(v.slice(5)); if (el) { E.sel = new Set([el.id]); ensureVisible(el); renderOverlay(); E.renderProps(); } return; }
        if (E.readonly) { if (E.guest) guestAsk(); return; }
        E.action(v);
      });
      plStatus = document.createElement('div'); plStatus.className = 'pl-status'; plStatus.id = 'pl-status';
      stage.appendChild(plStatus);
    }
    plPanel.hidden = !open; plStatus.hidden = false;
    const b = toolbar.querySelector('[data-k="calques"]'); if (b) b.classList.toggle('on', open);
    plSig = ''; E.onPlanUI(); statusDraw();
  }
  E.onPlanUI = function () {
    if (!plPanel || plPanel.hidden || !E.board || E.board.tool !== 'plan') return;
    const hide = E.board.layers || {}, cnt = {}, rooms = [];
    E.board.elements.forEach(function (el) {
      const l = AL.planLayer(el); if (l) cnt[l] = (cnt[l] || 0) + 1;
      if (el.type === 'widget' && el.kind === 'plan' && el.ptype === 'sol' && !el.zs) rooms.push([el.id, el.name || 'Pièce', AL.planArea(el), !!OUTDOOR[el.rev]]);
    });
    cnt.noms = cnt.surfaces = cnt.pieces || 0;
    const sig = JSON.stringify([E.board.pst || '', hide, cnt, rooms.map(function (r) { return [r[0], r[1], Math.round(r[2] * 100), r[3]]; })]);
    if (sig === plSig) return;
    plSig = sig;
    const arch = E.board.pst === 'archi', vis = LAYERS.filter(function (l) { return !hide[l[0]]; }).length;
    let tot = 0; rooms.forEach(function (r) { if (!r[3]) tot += r[2]; });
    rooms.sort(function (a, b) { return (a[3] - b[3]) || b[2] - a[2]; });
    plPanel.innerHTML = '<header class="plr-h"><span>' + AL.ui('layers', 17) + '<b>Style et calques</b></span><button type="button" data-pr="fold" aria-label="Fermer">' + AL.ui('close', 16) + '</button></header>' +
      '<div class="plr-b"><section><h4>Style du plan</h4><div class="plr-seg"><button type="button" data-pr="pstyle:archi"' + (arch ? ' class="on"' : '') + '>Architecte</button><button type="button" data-pr="pstyle:couleur"' + (arch ? '' : ' class="on"') + '>Couleur</button></div></section>' +
      '<section><h4>Calques <small>' + vis + ' / ' + LAYERS.length + '</small></h4><div class="plr-lay">' + LAYERS.map(function (l) {
        const off = !!hide[l[0]], n = cnt[l[0]] || 0;
        return '<button type="button" class="plr-row' + (off ? ' off' : '') + (n ? '' : ' none') + '" data-pr="layer:' + l[0] + '" aria-pressed="' + (off ? 'false' : 'true') + '"><span class="plr-ic">' + AL.ui(l[2], 15) + '</span><span class="plr-n">' + l[1] + '</span><small>' + n + '</small>' + AL.ui(off ? 'eyeOff' : 'eye', 15) + '</button>';
      }).join('') + '</div></section>' +
      '<section><h4>Surfaces <b>' + fm2(tot) + ' m²</b></h4><div class="plr-rooms">' + (rooms.length ? rooms.map(function (r) {
        return '<button type="button" class="plr-room' + (r[3] ? ' ext' : '') + '" data-pr="room:' + R.esc(r[0]) + '"><span>' + R.esc(r[1]) + '</span><b>' + fm2(r[2]) + ' m²</b></button>';
      }).join('') : '<p class="plr-none">' + AL.ui('room', 22) + '</p>') + '</div></section></div>';
  };
  function statusMove(e) { if (!plStatus || plStatus.hidden) return; stX = e.clientX; stY = e.clientY; if (!stRaf) stRaf = requestAnimationFrame(statusDraw); }
  function statusDraw() {
    stRaf = 0;
    if (!plStatus || plStatus.hidden || !E.board) return;
    const r = svg.getBoundingClientRect(), z = E.view.z, px = stX < 0 ? r.left + r.width / 2 : stX, py = stY < 0 ? r.top + r.height / 2 : stY;
    const x = (px - r.left - E.view.x) / z / 100, y = (py - r.top - E.view.y) / z / 100;
    const L = [0.5, 1, 2, 5, 10, 20, 50, 100, 200].find(function (v) { return v * 100 * z >= 46; }) || 200;
    plStatus.innerHTML = '<span>X <b>' + fm2(x) + '</b></span><span>Y <b>' + fm2(y) + '</b></span><i></i><span class="pls-sb"><em style="width:' + Math.round(L * 100 * z) + 'px"></em>' + String(L).replace('.', ',') + ' m</span>';
  }
  function onToolbarClick(e) {
    const f = e.target.closest('[data-fold]');
    if (f) {
      const p = AL.store.data.prefs || (AL.store.data.prefs = {}), now = !f.parentElement.classList.contains('folded');
      p.tbFold = Object.assign({}, p.tbFold); p.tbFold[f.dataset.fold] = now;
      AL.store.flush(); f.parentElement.classList.toggle('folded', now); closeFlyout(); hideTip();
      return;
    }
    const b = e.target.closest('.tb-btn'); if (!b) return;
    hideTip();
    if (b.dataset.fly) { toggleFlyout(b.dataset.fly, b); return; }
    closeFlyout();
    if (b.dataset.t) { E.setTool(b.dataset.t, {}, b.dataset.k); return; }
    if (b.dataset.act) E.action(b.dataset.act);
  }

  /* --- Infobulles de la barre d'outils --- */
  function onTipOver(e) {
    const b = e.target.closest('[data-tip]'); if (!b) return;
    clearTimeout(tipT);
    const show = function () {
      const sb = stage.getBoundingClientRect(), bb = b.getBoundingClientRect();
      tip.textContent = b.dataset.tip;
      tip.style.left = (bb.right - sb.left + 10) + 'px';
      tip.style.top = (bb.top - sb.top + bb.height / 2 - 14) + 'px';
      tip.classList.add('on');
    };
    if (Date.now() - tipHidden < 350) show(); else tipT = setTimeout(show, 420);
  }
  function onTipOut(e) {
    const b = e.target.closest('[data-tip]'); if (!b) return;
    if (e.relatedTarget && b.contains(e.relatedTarget)) return;
    hideTip();
  }
  function hideTip() { clearTimeout(tipT); if (tip.classList.contains('on')) tipHidden = Date.now(); tip.classList.remove('on'); }

  /* --- Menus déroulants latéraux --- */
  const FLY = {
    links: function () {
      return [
        { link: 'elbow', ui: 'elbow', label: 'Connecteur coudé', sc: 'A' }, { link: 'straight', ui: 'arrow', label: 'Connecteur droit' },
        { link: 'curve', ui: 'curve', label: 'Connecteur courbe' }, { link: 'line', ui: 'line', label: 'Ligne simple', sc: 'L' },
        { link: 'double', ui: 'double', label: 'Double flèche' }
      ];
    },
    flows: function () { return (AL.TOOLS[E.board.tool].flows || []).map(function (k) { return { flow: k, label: AL.FLOWS[k].label }; }); }
  };
  const FLY_TITLE = { shapes: 'Formes', links: 'Lignes et connecteurs', flows: 'Flux VSM', 'pl-pret': 'Plans prêts : ouvrir dans un nouveau tableau' };
  /* Formes habituelles (menu d'avant la galerie Excel), gardées en tête du menu Formes */
  const FORMES_HAB = [
    { t: 'rect', ui: 'rect', label: 'Rectangle', sc: 'R' }, { t: 'roundrect', ui: 'roundrect', label: 'Rectangle arrondi' },
    { t: 'ellipse', ui: 'ellipse', label: 'Ovale', sc: 'O' }, { t: 'diamond', ui: 'diamond', label: 'Losange (décision)', sc: 'D' },
    { t: 'triangle', ui: 'triangle', label: 'Triangle' }, { t: 'hexagon', ui: 'hexagon', label: 'Hexagone' },
    { t: 'parallelogram', ui: 'parallelogram', label: 'Parallélogramme' }, { t: 'blockarrow', ui: 'arrowR', label: 'Flèche pleine' },
    { t: 'card', ui: 'card', label: 'Carte' }, { t: 'list', ui: 'list', label: 'Liste à puces' },
    { t: 'badge', ui: 'badge', label: 'Pastille' }, { t: 'databox', ui: 'databox', label: 'Boîte de données' }
  ];
  FLY['pl-pret'] = function () { return (AL.TOOLS.plan.examples || []).map(function (x) { return { act: 'pret:' + x.k, ui: x.pst ? 'room' : 'warehouse', label: x.t }; }); };
  /* Menus en grille : sites, transport, icônes importées */
  function iconsOf(cat, first) {
    const all = Object.values(AL.ICONS).filter(function (i) { return i.cat === cat; });
    if (!first) return all;
    return all.filter(function (i) { return i.key.indexOf(first) === 0; }).concat(all.filter(function (i) { return i.key.indexOf(first) !== 0; }));
  }
  const GRID = {
    sites: { title: 'Sites et bâtiments', items: function () { const st = iconsOf('sites', 'site'), nm = st.map(function (i) { return i.name; }); return st.concat(iconsOf('acteurs').filter(function (i) { return nm.indexOf(i.name) < 0; })).map(function (i) { return { kind: 'icon', key: i.key, name: i.name }; }); } },
    transport: { title: 'Transport et manutention', chips: true, items: function () { return ['transport', 'transport2', 'transport3', 'transport4', 'transport5', 'transport6', 'logistique'].reduce(function (l, c) { return l.concat(iconsOf(c, 'flat').map(function (i) { return { kind: 'icon', key: i.key, name: i.name, sec: AL.CATS[c].replace(/^Transport[, ]+(.)/, function (m, x) { return x.toUpperCase(); }) }; })); }, []); } },
    shapes: { title: 'Formes', cls: 'xs', items: function () { return AL.xshapeItems(); } },
    smartart: { title: 'SmartArt', cls: 'sa', chips: true, items: function () { return AL.smartItems(); } },
    flags: { title: 'Drapeaux', items: function () { return iconsOf('drapeaux', 'flag').map(function (i) { return { kind: 'icon', key: i.key, name: i.name }; }); } },
    models: { title: 'Modèles des outils', items: function () { return AL.TOOL_ORDER.filter(function (t) { return t !== 'libre' && !AL.TOOLS[t].seul; }).map(function (t) { return { kind: 'model', key: t, name: AL.TOOLS[t].full }; }); } },
    emojis: { title: 'Emojis', cls: 'emo', items: function () { return AL.EMOJIS.map(function (m) { return { kind: 'emoji', key: m.c, name: m.n, sec: m.sec }; }); } },
    'pl-bat': { title: 'Bâtiment', chips: true, cls: 'pl3', items: function () {
      const BS = { toit: 'Toitures', toit4: 'Toitures', toit1: 'Toitures', toitplat: 'Toitures', toitshed: 'Toitures', lanterneau: 'Toitures', auvent: 'Toitures', escalier: 'Escaliers et rampes', escquart: 'Escaliers et rampes', eschel: 'Escaliers et rampes', rampe: 'Escaliers et rampes', garde: 'Escaliers et rampes', marquise: 'Quais', sasquai: 'Quais', ph_rideau: 'Quais', tv_entrepot: 'Bâtiments complets', batlog: 'Bâtiments complets' };
      const it = plItems(['bat']).map(function (o) { o.sec = BS[o.key] || 'Structure'; return o; }), ord = ['Structure', 'Toitures', 'Escaliers et rampes', 'Quais', 'Bâtiments complets'];
      it.sort(function (p, q) { return ord.indexOf(p.sec) - ord.indexOf(q.sec); });
      return it.concat(Object.keys(AL.PLAN_LOCALS).map(function (k) { return { kind: 'plf', key: k, name: AL.PLAN_LOCALS[k].t, sec: 'Formes de local' }; }));
    } },
    'pl-ouv': { title: 'Ouvrants', cls: 'pl3', items: function () { return plItems(['ouv']); } },
    'pl-sec': { title: 'Secteurs au sol', items: function () { return plItems(['sec']); } },
    'pl-equ': { title: 'Équipements industriels et logistiques', chips: true, cls: 'pl3', items: function () { return plItems(['sto', 'man', 'tra', 'pro', 'rob', 'pos', 'sec2', 'ope']); } },
    'pl-mod': { title: 'Mes modèles 3D', cls: 'pl3', items: function () { return (AL.mod3d ? AL.mod3d.cache : []).map(function (m) { return { kind: 'mod', key: m.id, name: m.name, iso: m.iso }; }); } },
    'pl-mai': { title: 'Maison et bureau', chips: true, cls: 'pl3', items: function () { return plItems(['mob', 'sal', 'cha', 'cui', 'sdb', 'ext']); } },
    mine: { title: 'Mes icônes', items: function () { return (AL.store.data.snips || []).map(function (u) { return { kind: 'snip', key: u.id, name: u.name }; }).concat((AL.store.data.lib || []).map(function (u) { return { kind: 'user', key: u.id, name: u.name, href: u.href }; })); } }
  };
  /* Objets du plan, classés comme dans la conception d'un local */
  function plItems(cats) {
    const T = AL.PLAN_TYPES, lab = {}; AL.PLAN_CATS.forEach(function (c) { lab[c[0]] = c[1]; });
    const out = [];
    cats.forEach(function (c) { Object.keys(T).forEach(function (k) { if (T[k].c === c && !T[k].hide) out.push({ kind: 'pl', key: k, name: T[k].t, sec: lab[c] }); }); });
    return out;
  }
  const THUMB = new Map(), TSIZE = { mur: [260, 26], cloison: [260, 14], vitree: [260, 14], allee: [400, 220], camion: [700, 130], convoyeur: [360, 80], rack: [300, 110], rack2: [300, 240], sol: [300, 200], zone: [300, 200], danger: [260, 260], quai: [260, 220], pieton: [300, 150], barriere: [260, 24], route: [1000, 700], parking: [1500, 1400], rondpoint: [1400, 1400] };
  /* Vignette : l'objet dessiné vu de dessus, comme sur le plan */
  function plThumb(k) {
    if (AL.MODELS && AL.MODELS[k]) return AL.modelIso(k, 56);
    if (THUMB.has(k)) return THUMB.get(k);
    const d = AL.PLAN_TYPES[k] || {}, sz = TSIZE[k] || [d.w, d.h];
    const el = k === 'sol' ? AL.planFloor([{ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 120 }, { x: 160, y: 120 }, { x: 160, y: 200 }, { x: 0, y: 200 }], ' ') : AL.mk.plan(k, 0, 0, sz[0], sz[1]);
    el.id = 'th-' + k; el.showDim = false; el.name = k === 'sol' ? ' ' : '';
    if (k === 'sol') { el.name = ''; el.showDim = false; }
    const op = AL.PLAN_OPEN[k] && k !== 'fenetre' && k !== 'portail' && k !== 'ouverture';
    const pad = Math.max(el.w, el.h) * 0.08, y0 = op ? -el.w * (k === 'porte2' ? 0.5 : 1) - pad : -pad, hh = el.h + pad * 2 + (op ? el.w * (k === 'porte2' ? 0.5 : 1) : 0);
    let inner = ''; try { inner = R.renderEl(el, R.makeCtx({ elements: [el] })); } catch (err) { inner = ''; }
    const v = '<svg viewBox="' + (-pad) + ' ' + y0 + ' ' + (el.w + pad * 2) + ' ' + hh + '" width="44" height="44" aria-hidden="true">' + inner + '</svg>';
    THUMB.set(k, v);
    return v;
  }
  function localThumb(k) {
    const p = AL.PLAN_LOCALS[k].p.map(function (q) { return (4 + q[0] * 36).toFixed(1) + ',' + (8 + q[1] * 28).toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><polygon points="' + p + '" fill="#F3F4F6" stroke="#374151" stroke-width="3" stroke-linejoin="round"/></svg>';
  }
  function gridHTML(name) {
    if (name === 'flags') AL.needFlags(); else if (name === 'transport' || name === 'sites') AL.needPlus();
    const G = GRID[name], items = G.items();
    let h = '<div class="fly-title">' + G.title + ' <small>' + items.length + '</small></div>';
    if (items.length > 24) h += '<div class="fly-sbox">' + AL.ui('search', 14) + '<input type="search" class="fly-search" placeholder="Rechercher" aria-label="Rechercher"></div>';
    if (name === 'shapes') h += '<div class="fly-hab"><div class="fly-hab-t">Formes habituelles</div><div class="fly-hab-l">' + FORMES_HAB.map(function (it, i) {
      return '<button class="fly-item" data-i="' + i + '">' + AL.ui(it.ui, 18) + '<span>' + R.esc(it.label) + '</span>' + (it.sc ? '<kbd>' + it.sc + '</kbd>' : '') + '</button>';
    }).join('') + '</div><div class="fly-hab-t">Toutes les formes</div></div>';
    if (G.chips) { const ss = []; items.forEach(function (it) { if (it.sec && ss.indexOf(it.sec) < 0) ss.push(it.sec); }); h += '<div class="fly-chips">' + ss.map(function (x) { return '<button type="button" class="fly-chip" data-jump="' + R.esc(x) + '">' + R.esc(x) + '</button>'; }).join('') + '</div>'; }
    h += '<div class="fly-grid">';
    let sec = '';
    h += items.map(function (it) {
      const head = it.sec && it.sec !== sec ? '<div class="fly-gsec" data-sec="' + R.esc(it.sec) + '">' + R.esc(sec = it.sec) + '</div>' : '';
      if (it.kind === 'emoji') return head + '<button class="fly-tile ft-emo" draggable="true" data-kind="emoji" data-key="' + it.key + '" data-sec="' + R.esc(it.sec) + '" title="' + R.esc(it.name) + '">' + it.key + '</button>';
      const ico = it.kind === 'xs' || it.kind === 'lk' ? AL.xshapeThumb(it.key, it.kind) : it.kind === 'sa' ? AL.smartThumb(it.key) : it.kind === 'mod' ? (/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(it.iso || '') ? '<img src="' + it.iso + '" alt="">' : AL.ui('cube', 30)) : it.kind === 'pl' ? plThumb(it.key) : it.kind === 'plf' ? localThumb(it.key) : it.kind === 'user' ? '<img src="' + it.href + '" alt="">' : it.kind === 'snip' ? '<img src="' + snipThumb((AL.store.data.snips || []).find(function (x) { return x.id === it.key; })) + '" alt="">' : it.kind === 'model' ? AL.icon(AL.TOOLS[it.key].icon, 44) : AL.icon(it.key, 44);
      return head + '<button class="fly-tile" draggable="true" data-kind="' + it.kind + '" data-key="' + R.esc(it.key) + '"' + (it.sec ? ' data-sec="' + R.esc(it.sec) + '"' : '') + ' title="' + R.esc(it.name) + '"><span class="ft-ico">' + ico + '</span><span class="ft-name">' + R.esc(it.name) + '</span></button>';
    }).join('');
    if (name === 'pl-mod') h += '<button class="fly-tile ft-add" data-fly-act="import3d" title="Importer un modèle 3D : GLB, glTF, OBJ (avec MTL et textures), STL ou ZIP"><span class="ft-ico">' + AL.ui('upload', 22) + '</span><span class="ft-name">Importer GLB, glTF, OBJ, STL</span></button>';
    if (name === 'mine') h += '<button class="fly-tile ft-add" data-fly-act="import" title="Importer des icônes PNG ou SVG"><span class="ft-ico">' + AL.ui('upload', 22) + '</span><span class="ft-name">Importer</span></button>';
    h += '</div>';
    return h;
  }
  function placeFlyout(btn) {
    const tb = toolbar.getBoundingClientRect(), sb = stage.getBoundingClientRect(), bb = btn.getBoundingClientRect();
    flyout.style.left = (tb.right - sb.left + 8) + 'px';
    const mw = Math.max(180, sb.width - (tb.right - sb.left) - 16);
    flyout.style.maxWidth = mw + 'px'; flyout.style.minWidth = Math.min(240, mw) + 'px';
    flyout.style.top = '0px';
    flyout.classList.add('on');
    const top = Math.max(8, Math.min(bb.top - sb.top - 8, sb.height - flyout.offsetHeight - 8));
    flyout.style.top = top + 'px';
  }
  /* Le menu reste entièrement visible quand son contenu grandit (résultats chargés après coup) */
  function keepFlyoutIn() {
    if (!flyout.classList.contains('on')) return;
    const sh = stage.getBoundingClientRect().height, top = parseFloat(flyout.style.top) || 0, max = sh - flyout.offsetHeight - 8;
    if (top > max) flyout.style.top = Math.max(8, max) + 'px';
  }
  function refreshMine() {
    if (flyout.classList.contains('on') && flyout.dataset.name === 'mine') { flyout.innerHTML = gridHTML('mine'); const b = toolbar.querySelector('[data-k="mine"]'); if (b) placeFlyout(b); }
  }
  function toggleFlyout(name, btn) {
    if (flyout.classList.contains('on') && flyout.dataset.name === name) { closeFlyout(); return; }
    flyout.dataset.name = name;
    flyout.classList.toggle('grid', !!GRID[name] || name === 'web');
    flyout.classList.toggle('emo', name === 'emojis'); flyout.classList.toggle('pl3', !!(GRID[name] && GRID[name].cls === 'pl3'));
    flyout.classList.toggle('xs', !!(GRID[name] && GRID[name].cls === 'xs')); flyout.classList.toggle('sa', !!(GRID[name] && GRID[name].cls === 'sa'));
    flyout.classList.toggle('web', name === 'web');
    if (name === 'web') { flyItems = []; flyout.innerHTML = webHTML(); webRender(); placeFlyout(btn); return; }
    if (GRID[name]) { flyItems = name === 'shapes' ? FORMES_HAB : []; flyout.innerHTML = gridHTML(name); placeFlyout(btn); return; }
    flyItems = FLY[name]();
    flyout.innerHTML = '<div class="fly-title">' + (name === 'flows' && E.board.tool !== 'vsm' ? 'Flux' : FLY_TITLE[name]) + '</div>' + flyItems.map(function (it, i) {
      if (it.sep) return '<div class="fly-sep"></div>';
      const ico = it.flow ? flowIcon(it.flow, 22) : AL.ui(it.ui, 18);
      return '<button class="fly-item" data-i="' + i + '">' + ico + '<span>' + R.esc(it.label) + '</span>' + (it.sc ? '<kbd>' + it.sc + '</kbd>' : '') + '</button>';
    }).join('');
    placeFlyout(btn);
  }
  function closeFlyout() { if (flyout) flyout.classList.remove('on'); }
  function linkOpt(kind) {
    if (kind === 'line') return { route: 'straight', arrowEnd: false };
    if (kind === 'double') return { route: 'straight', arrowStart: true };
    return { route: kind };
  }
  function onFlyoutClick(e) {
    if (e.target.closest('[data-fly-act="import"]')) { fileMode = 'lib'; fileIn.click(); return; }
    if (e.target.closest('[data-fly-act="import3d"]')) { pick3D(); return; }
    const ch = e.target.closest('.fly-chip');
    if (ch) {
      const g = flyout.querySelector('.fly-gsec[data-sec="' + CSS.escape(ch.dataset.jump) + '"]');
      if (g) { const top = g.getBoundingClientRect().top - flyout.getBoundingClientRect().top + flyout.scrollTop - (flyout.querySelector('.fly-chips') || g).offsetHeight - 46; flyout.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
      flyout.querySelectorAll('.fly-chip').forEach(function (x) { x.classList.toggle('on', x === ch); });
      return;
    }
    const w = e.target.closest('[data-web]');
    if (w) { onWebAct(w); return; }
    const t = e.target.closest('.fly-tile');
    if (t && t.dataset.kind === 'xs') { closeFlyout(); E.setTool(t.dataset.key, {}, 'shapes'); return; }
    if (t && t.dataset.kind === 'lk') { closeFlyout(); E.setTool('link', linkOpt(t.dataset.key), 'shapes'); return; }
    if (t && t.dataset.kind === 'sa') { closeFlyout(); E.addSmartArt(t.dataset.key); return; }
    if (t) { placeLibItem({ kind: t.dataset.kind, key: t.dataset.key }); return; }
    const b = e.target.closest('.fly-item'); if (!b) return;
    const it = flyItems[+b.dataset.i], name = flyout.dataset.name;
    closeFlyout();
    if (it.act) E.action(it.act);
    else if (it.t) E.setTool(it.t, {}, 'shapes');
    else if (it.link) E.setTool('link', linkOpt(it.link), 'links');
    else if (it.flow) { E.setTool('link', { flow: it.flow }, name === 'flows' ? 'flows' : 'flow:' + it.flow); hintLink(); }
  }
  function hintLink() {}

  /* ================= Actions ================= */
  /* Toiture posée sur les murs (ou sur la pièce) : emprise, hauteur des murs, faîtage dans le sens long */
  const ROOFS = ['toit', 'toit4', 'toit1', 'toitplat', 'toitshed'];
  function roofSrc(sel) {
    const plan = E.board.elements.filter(function (e) { return e.type === 'widget' && e.kind === 'plan' && onLv(e); });
    const s1 = sel.filter(function (e) { return e.kind === 'plan' && (AL.PLAN_WALL[e.ptype] || e.ptype === 'sol'); });
    if (s1.length) return s1;
    const w = plan.filter(function (e) { return e.ptype === 'mur'; });
    if (w.length) return w;
    const w2 = plan.filter(function (e) { return AL.PLAN_WALL[e.ptype]; });
    return w2.length ? w2 : plan.filter(function (e) { return e.ptype === 'sol' && !e.zs; });
  }
  function roofFor(src, k) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, H = 0;
    src.forEach(function (e) {
      const a = (e.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), hw = (e.w * c + e.h * sn) / 2, hh = (e.w * sn + e.h * c) / 2, cx = e.x + e.w / 2, cy = e.y + e.h / 2;
      x0 = Math.min(x0, cx - hw); x1 = Math.max(x1, cx + hw); y0 = Math.min(y0, cy - hh); y1 = Math.max(y1, cy + hh);
      if (AL.PLAN_WALL[e.ptype]) H = Math.max(H, AL.planZ(e));
    });
    const W = x1 - x0, D = y1 - y0; if (!(W >= 100 && D >= 100)) return null;
    H = H || 300; k = ROOFS.indexOf(k) >= 0 ? k : 'toit';
    const lx = W >= D, L = Math.round(lx ? W : D), S = Math.round(lx ? D : W), cx = x0 + W / 2, cy = y0 + D / 2, big = S > 1500;
    const flat = k === 'toitplat' || k === 'toit4';
    const el = AL.mk.plan(k, 0, 0, flat ? Math.round(W) : L, flat ? Math.round(D) : S, { alt: Math.round(H) });
    if (!flat && !lx) el.rot = 90;
    el.x = Math.round(cx - el.w / 2); el.y = Math.round(cy - el.h / 2);
    if (k === 'toitplat') el.hz = 90;
    else if (k === 'toitshed') el.hz = 300;
    else { el.hz = Math.max(60, Math.round(S / 2 * (big ? 0.08 : 0.45))); el.rev = big || k === 'toit1' ? 'bacacier' : 'tuiles'; }
    return el;
  }
  /* Racks et cantilevers : toiture adaptée, posée sur leur structure (et galvanisée) */
  const TOIT_RK = { rack: 1, rack2: 1, canti1: 1, canti2: 1, rackdyn: 1, drivein: 1, rayonnage: 1, rayonmi: 1, etagerebac: 1, picking: 1 };
  E.addRoof = function () {
    if (E.readonly || E.guest) { guestAsk(); return; }
    const rk = selected().filter(function (e) { return isPlan(e) && TOIT_RK[e.ptype] && !e.locked; });
    if (rk.length) { E.pushHist(); rk.forEach(function (e) { e.toit = 1; e.galva = 1; }); E.changed(); E.renderProps(); return; }
    const sel = selected().filter(function (e) { return e.kind === 'plan' && (AL.PLAN_WALL[e.ptype] || e.ptype === 'sol'); });
    if (!sel.length) {
      const c = viewCenter(), t = AL.mk.plan('toit', 0, 0); t.x = Math.round(c.x - t.w / 2); t.y = Math.round(c.y - t.h / 2);
      if (toitCale(t)) { E.add(t); E.setTool('select'); return; }
    }
    const r = roofFor(roofSrc(selected()), 'toit');
    if (!r) { E.placeNew(AL.mk.plan('toit', 0, 0)); return; }
    E.add(r); E.setTool('select');
  };
  E.action = function (a) {
    const i = a.indexOf(':'), kind = i < 0 ? a : a.slice(0, i), arg = i < 0 ? '' : a.slice(i + 1);
    switch (kind) {
      case 'undo': E.undo(); break;
      case 'redo': E.redo(); break;
      case 'library': E.toggleLib(); break;
      case 'slides': slidePanel('toggle'); break;
      case 'presfrom': { const el = selected()[0]; if (el && isSlide(el)) E.present(slidesOf().indexOf(el)); break; }
      case 'image': fileMode = 'board'; fileIn.click(); break;
      case 'template': E.askTemplate(); break;
      case 'cv': if (AL.CV) AL.CV.act(arg); break;
      case 'cvphoto': { const el = selected()[0]; if (el) photoChoix(el); break; }
      case 'ins': {
        const T = AL.TOOLS[E.board.tool], f = T && T.inserts && T.inserts[arg];
        if (f) insertElements(f());
        break;
      }
      case 'model': insertModel(arg); break;
      case 'wall': E.setTool('wall', { ptype: arg === 'piece' || arg === 'zone' ? 'mur' : arg, close: arg === 'piece' || arg === 'zone', zone: arg === 'zone' }, 'wall:' + arg); break;
      case 'check': planCheck(); break;
      case 'roof': E.addRoof(); break;
      case 'slot': { const el = selected()[0]; if (el) E.rackSlot(el, arg); break; }
      case 'slots': {
        const el = selected()[0], r = el && AL.STO_SLOTS && AL.STO_SLOTS[el.ptype] ? AL.stoSlots(el) : null;
        if (!r || E.readonly || el.locked || !SLOT_ST[arg] || (arg === 'v' && !r.pal)) break;
        E.pushHist(); const o = {};
        if (arg !== 'c') Object.keys(r.map).forEach(function (k) { o[k] = arg; });
        el.slots = o; E.changed(); E.renderProps(); break;
      }
      case 'rooffit': { const el = selected()[0]; if (el && ROOFS.indexOf(el.ptype) >= 0) { const r = roofFor(roofSrc([]), el.ptype); if (r) { E.pushHist(); ['x', 'y', 'w', 'h', 'rot', 'alt', 'hz'].forEach(function (k) { el[k] = r[k]; }); if (!el.rot) delete el.rot; E.changed(); E.renderProps(); } } break; }
      case 'batsplit': {
        const el = selected()[0]; if (!el || el.ptype !== 'batlog' || E.readonly || !AL.batlogSplit) break;
        const parts = AL.batlogSplit(el); E.pushHist();
        const i = E.board.elements.indexOf(el); E.board.elements.splice(i, 1);
        const floors = parts.filter(function (q) { return AL.PLAN_FLOOR[q.ptype]; }), rest = parts.filter(function (q) { return !AL.PLAN_FLOOR[q.ptype]; });
        E.board.elements.splice.apply(E.board.elements, [i, 0].concat(floors)); E.board.elements = E.board.elements.concat(rest);
        E.sel = new Set(parts.map(function (q) { return q.id; })); E.changed(); E.renderProps(); break;
      }
      case 'cotes': {
        if (!AL.planCotes) break;
        const nw = AL.planCotes(E.board.elements.filter(function (e) { return e.auto !== 'cote' && onLv(e); }));
        if (!nw.length) { AL.toast('Tracez d’abord les murs extérieurs'); break; }
        E.pushHist(); E.board.elements = E.board.elements.filter(function (e) { return !(e.auto === 'cote' && onLv(e)); }).concat(nw);
        if (E.board.layers && E.board.layers.cotes) { delete E.board.layers.cotes; syncPlanFlags(); }
        E.changed(); AL.toast(nw.length + ' cotes'); break;
      }
      case 'calques': {
        const p = AL.store.data.prefs || (AL.store.data.prefs = {}); p.plOpen = !p.plOpen; AL.store.flush();
        if (p.plOpen && E.sel.size) { E.sel = new Set(); renderOverlay(); E.renderProps(); }
        planPanel(E.board.tool === 'plan'); break;
      }
      case 'pret': {
        const T = AL.TOOLS.plan, x = (T.examples || []).filter(function (q) { return q.k === arg; })[0];
        if (!x) break;
        if (E.guest) { guestAsk(); break; }
        if (AL.newFromExample) AL.newFromExample('plan', x); break;
      }
      case 'pstyle': { E.board.pst = arg === 'archi' ? 'archi' : ''; if (!E.board.pst) delete E.board.pst; syncPlanFlags(); E.changed(); if (E.onPlanUI) E.onPlanUI(); if (AL.V3 && AL.V3.on && AL.V3.restyle) AL.V3.restyle(); break; }
      case 'layer': {
        const ly = E.board.layers = Object.assign({}, E.board.layers);
        if (ly[arg]) delete ly[arg]; else ly[arg] = true;
        if (!Object.keys(ly).length) delete E.board.layers;
        syncPlanFlags(); E.changed(); if (E.onPlanUI) E.onPlanUI(); break;
      }
      case 'pflip': { E.pushHist(); selected().forEach(function (el) { if (isPlan(el, AL.PLAN_OPEN)) el.flip = (el.flip || 0) ^ (+arg || 1); }); E.changed(); break; }
      case 'view': {
        if (!AL.view3D) break;
        if (E.visitPick) { visitPickEnd(false); if (arg === 'walk') break; }
        if (arg === 'walk') {
          /* le départ placé sur le plan passe avant tout ; s'il n'a pas bougé depuis la dernière visite,
             la visite reprend là où on l'a quittée (après un passage en vue 3D ou en plan 2D) */
          const vs = E.visitStart(), nc = E.nivClic; E.nivClic = null;   /* étage choisi dans la barre RDC · R+1… : la visite y démarre */
          if (vs) { const sig = E.visitSig(); if (AL.V3 && AL.V3.reprise && AL.V3.reprise(E.board.id, sig) && (nc == null || AL.V3.nivA() === nc)) AL.view3D('walk'); else AL.view3D('walk', Object.assign({ sig: sig }, vs, nc != null ? { n: nc } : {})); break; }
          const st = visitFromSel(); if (st) { st.n = nivK(); AL.view3D('walk', st); break; }
          if (!(AL.V3 && AL.V3.on)) { visitPickStart(); break; }
        }
        AL.view3D(arg); break;
      }
      case 'mod3drm': { const el = selected()[0]; if (el && el.mid && AL.mod3d) AL.modal({ title: 'Retirer de Mes modèles 3D', body: '<p>« ' + R.esc(el.name || 'Modèle') + ' » sera retiré de votre bibliothèque. Les objets déjà posés sur les plans restent visibles en 2D.</p>', buttons: [{ label: 'Annuler', value: null }, { label: 'Retirer', value: 'ok', cls: 'danger' }] }).then(function (r) { if (r) AL.mod3d.remove(el.mid).then(function () { AL.toast('Modèle retiré'); E.renderProps(); }); }); break; }
      case 'tins': {
        const j = arg.indexOf(':'), U = AL.TOOLS[arg.slice(0, j)], f = U && U.inserts && U.inserts[arg.slice(j + 1)];
        if (f) insertElements(f());
        break;
      }
      case 'tzone': { const j = arg.indexOf(':'); E.addToZone(arg.slice(j + 1), arg.slice(0, j)); break; }
      case 'measure': E.setTool('link', { measure: true }, a); break;
      case 'w': {
        if (arg === 'vsm-timeline') {
          const ex = E.board.elements.find(function (e) { return e.type === 'widget' && e.kind === 'vsm-timeline'; });
          if (ex) { E.sel = new Set([ex.id]); ensureVisible(ex); renderOverlay(); E.renderProps();  break; }
        }
        E.placeNew(AL.W[arg](E.board.tool)); break;
      }
      case 'i': {
        const o = arg === 'etoile' ? { showLabel: false } : {};
        E.placeNew(AL.mk.icon(arg, 0, 0, arg === 'etoile' ? 44 : 90, arg === 'etoile' ? 44 : 100, o)); break;
      }
      case 'flow': E.setTool('link', { flow: arg }, a); hintLink(); break;
      case 'zone': E.addToZone(arg); break;
      case 'dup': E.duplicate(); break;
      case 'del': E.deleteSel(); break;
      case 'lock': E.toggleLock(); break;
        break;
      case 'front': E.zorder(1); break;
      case 'back': E.zorder(-1); break;
      case 'group': E.group(); break;
      case 'ungroup': E.ungroup(); break;
      case 'align': E.align(arg); break;
      case 'tolib': { const el = selected()[0]; if (el && el.type === 'image') addToLib({ href: el.href, w: el.w, h: el.h, name: 'Image' }); break; }
      case 'edit': { const el = selected()[0]; if (el) E.editText(el); break; }
      case 'clearvia': { const sl = selected().filter(function (e) { return e.type === 'link' && e.via; }); if (sl.length) { E.pushHist(); sl.forEach(function (e) { delete e.via; }); E.changed(); E.renderProps(); } break; }
    }
  };

  function viewCenter() {
    if (AL.V3 && AL.V3.on && AL.V3.center) return AL.V3.center();
    const r = svg.getBoundingClientRect();
    return { x: (r.width / 2 - E.view.x) / E.view.z, y: (r.height / 2 - E.view.y) / E.view.z };
  }
  /* SmartArt (comme PowerPoint) : posé au centre de la vue, ou là où la vignette est déposée */
  E.addSmartArt = function (key, at) {
    if (E.readonly || E.guest) { guestAsk(); return; }
    if (!AL.SMARTART || !AL.SMARTART[key]) return;
    return E.placeNew(AL.W.smartart(key), at);
  };
  E.placeNew = function (el, at) {
    if (E.guest) { guestAsk(); return; }
    const c = at ? { x: at.x, y: at.y } : E.centre();
    if (!at) { const off = (E.placeN++ % 6) * 24; c.x += off; c.y += off; }
    el.x = Math.round(c.x - el.w / 2); el.y = Math.round(c.y - el.h / 2);
    E.add(el);
    E.setTool('select');
    return el;
  };
  E.add = function (el) {
    if (E.readonly) { guestAsk(); return; }
    E.pushHist();
    if (isFrame(el)) E.board.elements.unshift(el); else E.board.elements.push(el);
    E.sel = new Set([el.id]);
    E.changed(); E.renderProps();
  };
  function ensureVisible(el) {
    const r = svg.getBoundingClientRect(), z = E.view.z;
    const sx = E.view.x + el.x * z, sy = E.view.y + el.y * z, sw = el.w * z, sh = el.h * z;
    if (sx < 60 || sy < 20 || sx + sw > r.width - 20 || sy + sh > r.height - 20) {
      E.view.x = r.width / 2 - (el.x + el.w / 2) * z; E.view.y = r.height / 2 - (el.y + el.h / 2) * z; applyView();
    }
  }

  /* ================= Historique ================= */
  /* historique : éléments, et étages du plan quand il y en a */
  function snapB() { return JSON.stringify(E.board.levels ? { e: E.board.elements, l: E.board.levels, c: E.board.lvl | 0 } : E.board.elements); }
  function restB(t) {
    const o = JSON.parse(t);
    if (Array.isArray(o)) { E.board.elements = o; delete E.board.levels; delete E.board.lvl; }
    else { E.board.elements = o.e; E.board.levels = o.l; E.board.lvl = o.c; }
  }
  E.pushHist = function (key) {
    const now = Date.now();
    if (key && key === E.hkey && now - E.htime < 1500) { E.htime = now; return; }
    E.hkey = key || null; E.htime = now;
    E.hist.push(snapB());
    if (E.hist.length > 100) E.hist.shift();
    E.fut = []; updUndo();
  };
  E.undo = function () {
    if (E.editing) commitText();
    if (!E.hist.length) return;
    E.fut.push(snapB());
    restB(E.hist.pop()); nivKnown = { b: E.board.id, ids: new Set(E.board.elements.map(function (e) { return e.id; })) };
    E.hkey = null; pruneSel(); E.changed(); E.renderProps(); updUndo(); lvBar();
  };
  E.redo = function () {
    if (!E.fut.length) return;
    E.hist.push(snapB());
    restB(E.fut.pop()); nivKnown = { b: E.board.id, ids: new Set(E.board.elements.map(function (e) { return e.id; })) };
    E.hkey = null; pruneSel(); E.changed(); E.renderProps(); updUndo(); lvBar();
  };
  function updUndo() {
    const u = $('#al-histbar [data-a="undo"]'), r = $('#al-histbar [data-a="redo"]');
    if (u) u.disabled = !E.hist.length;
    if (r) r.disabled = !E.fut.length;
  }
  function pruneSel() { const ids = new Set(E.board.elements.map(function (e) { return e.id; })); E.sel.forEach(function (id) { if (!ids.has(id)) E.sel.delete(id); }); }

  /* éléments déjà connus : seuls les nouveaux prennent l'étage affiché */
  let nivKnown = null;
  E.changed = function () {
    if (AL.planLevels(E.board)) { const c = AL.planCur(E.board); E.board.elements.forEach(function (e) { if (e.lv == null) e.lv = c; }); }
    if (E.board.tool === 'plan') {
      const k = E.board.niv | 0;
      if (nivKnown && nivKnown.b === E.board.id && k > 0) E.board.elements.forEach(function (e) { if (!nivKnown.ids.has(e.id) && e.niv == null && isPlan(e) && ROOFS.indexOf(e.ptype) < 0) e.niv = k; });
      nivKnown = { b: E.board.id, ids: new Set(E.board.elements.map(function (e) { return e.id; })) };
    }
    if (E.board.tool === 'plan') { reposer(); syncPortails(); }
    E.board.updatedAt = Date.now(); AL.store.touch(); E.queueRender();
  };
  /* ================= Diapositives : cadres numérotés 1, 2, 3… présentés un par un, comme PowerPoint ================= */
  function isSlide(e) { return e.type === 'shape' && e.shape === 'frame' && e.fstyle === 'slide'; }
  E.isSlide = isSlide;
  /* CV : chaque page A4 compte comme une diapositive (présentation) */
  function isPage(e) { return e.type === 'shape' && e.shape === 'frame' && e.fstyle === 'page'; }
  function estCV() { return !!(AL.CV && E.board && E.board.tool === 'cv'); }
  function slidesOf(board) { return ((board || E.board).elements || []).filter((board || E.board).tool === 'cv' ? isPage : isSlide).sort(function (a, b) { return (a.num || 0) - (b.num || 0) || a.y - b.y || a.x - b.x; }); }
  E.slides = function () { return slidesOf(); };
  function renumber() { slidesOf().forEach(function (q, i) { q.num = i + 1; }); }
  const SL_RATIO = { '169': 16 / 9, '43': 4 / 3, 'a4': 297 / 210 };
  function slideFmt(el) { const r = el.w / Math.max(1, el.h); let best = '169', d = 9; Object.keys(SL_RATIO).forEach(function (k) { const q = Math.abs(SL_RATIO[k] - r); if (q < d) { d = q; best = k; } }); return d < 0.04 ? best : ''; }
  /* vue cadrée sur un rectangle du tableau */
  function fitView(b, pad, bottom) {
    const r = svg.getBoundingClientRect();
    const z = Math.max(Math.min(0.05, zMin()), Math.min(4, Math.min((r.width - 2 * pad) / Math.max(1, b.w), (r.height - pad - bottom) / Math.max(1, b.h))));
    return { z: z, x: (r.width - b.w * z) / 2 - b.x * z, y: (r.height - bottom + pad - b.h * z) / 2 - b.y * z };
  }
  E.zoomTo = function (b) { E.view = fitView(b, 70, 110); applyView(); renderOverlay(); };
  E.addSlide = function (around) {
    if (E.readonly || E.guest) { guestAsk(); return null; }
    const sl = slidesOf(), last = sl[sl.length - 1];
    let x, y, w, h;
    const wrap = function (b) { const pad = 60; w = Math.max(b.w + 2 * pad, (b.h + 2 * pad) * 16 / 9, 640); h = w * 9 / 16; x = b.x + b.w / 2 - w / 2; y = b.y + b.h / 2 - h / 2; };
    if (around) wrap(around);
    else if (last) {
      w = last.w; h = last.h; y = last.y;
      x = Math.max.apply(null, sl.filter(function (q) { return Math.abs(q.y - last.y) < last.h / 2; }).map(function (q) { return q.x + q.w; })) + Math.round(w * 0.08);
    } else {
      const els = E.board.elements.filter(function (e) { return !isFrame(e) && e.type !== 'link' && onLv(e); });
      if (els.length) wrap(R.boardBounds({ elements: els }));
      else { const r = svg.getBoundingClientRect(), c = { x: (r.width / 2 - E.view.x) / E.view.z, y: (r.height / 2 - E.view.y) / E.view.z }; w = 1600; h = 900; x = c.x - w / 2; y = c.y - h / 2; }
    }
    const f = AL.mk.shape('frame', Math.round(x), Math.round(y), Math.round(w), Math.round(h), { fstyle: 'slide', num: sl.length + 1, title: '', fill: '#FFFFFF', accent: '#360617', text: '', stroke: 'none', sw: 2 });
    E.pushHist(); E.board.elements.unshift(f);
    E.sel = new Set([f.id]); E.changed(); E.renderProps(); slidePanel(true); E.zoomTo(f);
    return f;
  };
  /* une diapositive par zone du modèle (SIPOC, A3…) */
  function slidesFromZones() {
    const zs = E.board.elements.filter(function (e) { return isFrame(e) && !isSlide(e) && onLv(e); }); if (!zs.length) return;
    E.pushHist();
    const rows = zs.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    rows.forEach(function (z) {
      const pad = 40, w = Math.max(z.w + 2 * pad, (z.h + 2 * pad) * 16 / 9), h = w * 9 / 16;
      E.board.elements.unshift(AL.mk.shape('frame', Math.round(z.x + z.w / 2 - w / 2), Math.round(z.y + z.h / 2 - h / 2), Math.round(w), Math.round(h), { fstyle: 'slide', num: 0, title: String(z.title || '').replace(/\s+/g, ' ').trim().slice(0, 60), fill: 'none', accent: '#360617', text: '', stroke: 'none' }));
    });
    let n = slidesOf().length - rows.length;
    E.board.elements.filter(function (e) { return isSlide(e) && !e.num; }).reverse().forEach(function (q) { q.num = ++n; });
    renumber(); E.changed(); slidePanel(true);
  }
  function moveSlide(el, to) {
    const sl = slidesOf(), i = sl.indexOf(el); if (i < 0) return;
    const j = Math.max(0, Math.min(sl.length - 1, to)); if (i === j) return;
    sl.splice(i, 1); sl.splice(j, 0, el); sl.forEach(function (q, k) { q.num = k + 1; });
  }
  /* panneau Diapositives : miniatures, ordre, titre, présenter */
  let slPanel = null;
  function slidePanel(force) {
    if (!slPanel) {
      if (!force) return;
      slPanel = document.createElement('aside'); slPanel.id = 'al-slides'; slPanel.className = 'slpanel'; slPanel.hidden = true; slPanel.setAttribute('aria-label', 'Diapositives');
      slPanel.addEventListener('click', function (e) {
        const a = e.target.closest('[data-sla]');
        if (a) {
          const id = a.dataset.id, el = id && E.get(id), k = a.dataset.sla, sl = slidesOf();
          if (k === 'add') E.addSlide();
          else if (k === 'zones') slidesFromZones();
          else if (k === 'play') E.present(Math.max(0, sl.findIndex(function (q) { return E.sel.has(q.id); })));
          else if (k === 'close') { slPanel.hidden = true; slSig = ''; }
          else if (el && !E.readonly) {
            if (k === 'up' || k === 'down') { E.pushHist(); moveSlide(el, sl.indexOf(el) + (k === 'up' ? -1 : 1)); E.changed(); }
            else if (k === 'del') { E.pushHist(); E.board.elements = E.board.elements.filter(function (q) { return q.id !== id; }); E.sel.delete(id); renumber(); E.changed(); E.renderProps(); }
          }
          return;
        }
        const it = e.target.closest('[data-sl]');
        if (it && !e.target.closest('input')) { const el = E.get(it.dataset.sl); if (el) { if (!E.readonly) { E.sel = new Set([el.id]); E.renderProps(); } E.zoomTo(el); slSig = ''; slidePanel(); } }
      });
      slPanel.addEventListener('change', function (e) {
        const t = e.target; if (!t.classList.contains('sl-ti') || E.readonly) return;
        const el = E.get(t.dataset.id); if (!el) return;
        E.pushHist(); el.title = String(t.value || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80); E.changed(); E.renderProps();
      });
      slPanel.addEventListener('keydown', function (e) { if (e.target.classList.contains('sl-ti') && e.key === 'Enter') e.target.blur(); e.stopPropagation(); });
      stage.appendChild(slPanel);
    }
    if (force === 'toggle') slPanel.hidden = !slPanel.hidden; else if (force) slPanel.hidden = false;
    if (slPanel.hidden) return;
    const sl = slidesOf(), ro = !!(E.readonly || E.guest), sig = JSON.stringify([sl.map(function (q) { return [q.id, q.num, q.title, q.x, q.y, q.w, q.h, E.sel.has(q.id)]; }), ro]);
    if (sig === slSig) return;
    slSig = sig;
    const zones = !ro && E.board.elements.some(function (e) { return isFrame(e) && !isSlide(e); });
    let h = '<div class="sl-head"><b>Diapositives</b><span class="sl-cnt">' + sl.length + '</span><button type="button" class="sl-x" data-sla="close" aria-label="Fermer">' + AL.ui('close', 16) + '</button></div>' +
      '<div class="sl-tools">' + (ro ? '' : '<button type="button" class="sl-btn" data-sla="add">' + AL.ui('plus', 16) + ' Ajouter</button>') + '<button type="button" class="sl-btn sl-play" data-sla="play"' + (sl.length ? '' : ' disabled') + '>' + AL.ui('present', 16) + ' Présenter</button></div><div class="sl-list">';
    if (!sl.length) h += '<p class="sl-empty">Ajoutez des diapositives numérotées 1, 2, 3… : chacune devient une page de la présentation.' + (zones ? '</p><button type="button" class="sl-btn sl-zones" data-sla="zones">' + AL.ui('frame', 16) + ' Une diapositive par zone</button>' : '</p>');
    sl.forEach(function (q, i) {
      h += '<div class="sl-it' + (E.sel.has(q.id) ? ' on' : '') + '" data-sl="' + q.id + '"><div class="sl-th"><svg viewBox="' + q.x + ' ' + q.y + ' ' + q.w + ' ' + q.h + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#al-content"/></svg><span class="sl-n">' + q.num + '</span></div>' +
        '<div class="sl-meta"><input class="sl-ti" data-id="' + q.id + '" type="text" maxlength="80" placeholder="Titre de la diapositive" value="' + R.esc(q.title || '') + '"' + (ro ? ' readonly' : '') + '>' +
        (ro ? '' : '<div class="sl-acts"><button type="button" data-sla="up" data-id="' + q.id + '" title="Monter" aria-label="Monter"' + (i ? '' : ' disabled') + '>' + AL.ui('chevUp', 14) + '</button><button type="button" class="sl-dn" data-sla="down" data-id="' + q.id + '" title="Descendre" aria-label="Descendre"' + (i < sl.length - 1 ? '' : ' disabled') + '>' + AL.ui('chevUp', 14) + '</button><button type="button" data-sla="del" data-id="' + q.id + '" title="Retirer la diapositive (le contenu reste)" aria-label="Retirer la diapositive">' + AL.ui('trash', 14) + '</button></div>') + '</div></div>';
    });
    slPanel.innerHTML = h + '</div>';
  }
  let slSig = '';
  E.slidePanel = slidePanel;

  /* ================= Mode présentation (comme Miro) : plein écran, vue d'ensemble puis chaque cadre ================= */
  let pres = null, presBarEl = null, presIdle = 0;
  function presSlides() {
    const els = E.board.elements;
    if (!els.length) return [];
    const ds = slidesOf();
    if (ds.length) return ds.map(function (q) { return { x: q.x, y: q.y, w: q.w, h: q.h, t: q.num + (q.title ? ' · ' + q.title : ''), slide: 1 }; });
    const all = R.boardBounds(E.board);
    /* cadres dans l'ordre de lecture : par rangées, puis de gauche à droite */
    const fr = els.filter(isFrame).map(function (f) { return { x: f.x, y: f.y, w: f.w, h: f.h, t: String(f.title || f.text || '').replace(/\s+/g, ' ').trim() }; })
      .sort(function (a, b) { return a.y - b.y; });
    const rows = [];
    fr.forEach(function (f) { const r = rows[rows.length - 1]; if (r && f.y < r.y + r.h * 0.5) { r.items.push(f); r.h = Math.max(r.h, f.h); } else rows.push({ y: f.y, h: f.h, items: [f] }); });
    const ordered = [];
    rows.forEach(function (r) { r.items.sort(function (a, b) { return a.x - b.x; }).forEach(function (f) { ordered.push(f); }); });
    return [{ x: all.x, y: all.y, w: all.w, h: all.h, t: 'Vue d’ensemble' }].concat(ordered);
  }
  function presView(s) {
    if (s.slide) return fitView(s, 10, 10);
    const r = svg.getBoundingClientRect(), pad = 48, bottom = 70;
    const z = Math.max(0.05, Math.min(4, Math.min((r.width - 2 * pad) / Math.max(1, s.w), (r.height - pad - bottom) / Math.max(1, s.h))));
    return { z: z, x: (r.width - s.w * z) / 2 - s.x * z, y: (r.height - bottom + pad - s.h * z) / 2 - s.y * z };
  }
  function presBar() {
    if (!presBarEl) {
      presBarEl = document.createElement('div'); presBarEl.className = 'pres-bar';
      presBarEl.innerHTML = '<button type="button" data-p="prev" aria-label="Précédent">' + AL.ui('chevronLeft', 20) + '</button><span class="pres-n"></span><span class="pres-t"></span>' +
        '<button type="button" data-p="next" class="pres-next" aria-label="Suivant">' + AL.ui('chevronLeft', 20) + '</button><span class="pres-sep"></span>' +
        '<button type="button" data-p="exit" class="pres-exit">' + AL.ui('close', 16) + '<span>Quitter</span></button>';
      presBarEl.addEventListener('click', function (e) {
        const b = e.target.closest('[data-p]'); if (!b || !pres) return;
        if (b.dataset.p === 'prev') presGo(pres.i - 1); else if (b.dataset.p === 'next') presGo(pres.i + 1); else E.presentExit();
      });
      stage.appendChild(presBarEl);
    }
    if (!pres) return;
    const s = pres.slides[pres.i];
    presBarEl.querySelector('.pres-n').textContent = (pres.i + 1) + ' / ' + pres.slides.length;
    presBarEl.querySelector('.pres-t').textContent = s.t || 'Cadre ' + pres.i;
    presBarEl.classList.toggle('slides', !!s.slide);
    presBarEl.querySelector('[data-p=prev]').disabled = pres.i === 0;
    presBarEl.querySelector('[data-p=next]').disabled = pres.i === pres.slides.length - 1;
  }
  function presWake() {
    if (!pres) return;
    stage.classList.remove('pres-idle'); clearTimeout(presIdle);
    presIdle = setTimeout(function () { if (pres) stage.classList.add('pres-idle'); }, 2600);
  }
  function presGo(i, instant) {
    if (!pres) return;
    pres.i = Math.max(0, Math.min(pres.slides.length - 1, i));
    presBar(); presWake();
    const to = presView(pres.slides[pres.i]), tgt = pres.slides[pres.i], m0 = pres.hole || tgt;
    cancelAnimationFrame(pres.raf);
    const hole = function (b) { pres.hole = b; if (presMask) presMask.setAttribute('d', b && b.slide !== 0 && pres.slideMode ? 'M-1e7 -1e7H1e7V1e7H-1e7Z M' + r1(b.x) + ' ' + r1(b.y) + 'h' + r1(b.w) + 'v' + r1(b.h) + 'h' + r1(-b.w) + 'Z' : ''); };
    if (instant) { E.view = to; applyView(); hole(tgt); return; }
    /* déplacement fluide : centre interpolé, zoom interpolé en échelle logarithmique */
    const r = svg.getBoundingClientRect(), W = r.width / 2, H = r.height / 2, from = E.view;
    const c0 = { x: (W - from.x) / from.z, y: (H - from.y) / from.z }, c1 = { x: (W - to.x) / to.z, y: (H - to.y) / to.z };
    const t0 = performance.now(), D = 560;
    const step = function (now) {
      if (!pres) return;
      const k = Math.min(1, (now - t0) / D), q = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const z = Math.exp(Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * q), cx = c0.x + (c1.x - c0.x) * q, cy = c0.y + (c1.y - c0.y) * q;
      E.view = { z: z, x: W - cx * z, y: H - cy * z }; applyView();
      hole({ x: m0.x + (tgt.x - m0.x) * q, y: m0.y + (tgt.y - m0.y) * q, w: m0.w + (tgt.w - m0.w) * q, h: m0.h + (tgt.h - m0.h) * q });
      if (k < 1) pres.raf = requestAnimationFrame(step);
    };
    pres.raf = requestAnimationFrame(step);
  }
  let presMask = null;
  E.present = function (start) {
    if (!E.board || pres) return;
    if (AL.V3 && AL.V3.on) AL.view3D('2d');
    if (E.editing) E.commitText();
    /* sans diapositive : proposer de découper le tableau en pages */
    if (start == null && !slidesOf().length && !E.readonly && !E.guest && E.board.elements.length) {
      const zones = E.board.elements.some(function (e) { return isFrame(e) && !isSlide(e); });
      AL.modal({ title: 'Présenter', cls: 'pres-choix', body: '<p>Chaque diapositive devient une page.</p>',
        buttons: [{ label: 'Tout le tableau', value: 'tout' }].concat(zones ? [{ label: 'Une diapositive par zone', value: 'zones' }] : []).concat([{ label: 'Ajouter une diapositive', value: 'add', cls: 'primary', submit: true }]) })
        .then(function (r) {
          if (!r) return;
          if (r.value === 'tout') E.present(-1);
          else if (r.value === 'zones') slidesFromZones();
          else if (r.value === 'add') E.addSlide();
        });
      return;
    }
    const slides = presSlides(); if (!slides.length) return;
    const i0 = start > 0 ? Math.min(slides.length - 1, start | 0) : 0;
    pres = { slides: slides, i: i0, view: Object.assign({}, E.view), ro: E.readonly, raf: 0, fs: false, slideMode: !!slides[0].slide, hole: null };
    if (!presMask) { presMask = document.createElementNS('http://www.w3.org/2000/svg', 'path'); presMask.setAttribute('id', 'al-pmask'); presMask.setAttribute('fill', '#0E0F12'); presMask.setAttribute('fill-rule', 'evenodd'); presMask.setAttribute('pointer-events', 'none'); }
    vp.appendChild(presMask); presMask.setAttribute('d', '');
    document.body.classList.toggle('al-pres-slides', pres.slideMode);
    E.sel = new Set(); closeFlyout(); hideTip();
    E.setReadonly(true); E.setTool('hand');
    document.body.classList.add('al-present');
    presBar();
    const de = document.documentElement;
    if (de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen().then(function () { if (pres) pres.fs = true; }, function () { /* fenêtre seule */ });
    requestAnimationFrame(function () { presGo(i0, true); });
  };
  E.presentExit = function () {
    if (!pres) return;
    const p = pres; pres = null;
    cancelAnimationFrame(p.raf); clearTimeout(presIdle); stage.classList.remove('pres-idle');
    document.body.classList.remove('al-present'); document.body.classList.remove('al-pres-slides');
    if (presMask && presMask.parentNode) presMask.parentNode.removeChild(presMask);
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () { /* déjà sorti */ });
    E.setReadonly(p.ro); E.setTool('select');
    E.view = p.view; applyView(); renderOverlay(); E.renderProps();
  };
  E.presenting = function () { return !!pres; };
  function presKey(e) {
    if (!pres) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') presGo(pres.i + 1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') presGo(pres.i - 1);
    else if (k === 'Home') presGo(0);
    else if (k === 'End') presGo(pres.slides.length - 1);
    else if (k === 'Escape') E.presentExit();
    else if (!(e.ctrlKey || e.metaKey) && k !== '+' && k !== '-') { e.preventDefault(); e.stopImmediatePropagation(); return; }
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  document.addEventListener('keydown', presKey, true);
  document.addEventListener('fullscreenchange', function () { if (!pres) return; if (pres.fs && !document.fullscreenElement) E.presentExit(); else presGo(pres.i, true); });
  window.addEventListener('resize', function () { if (pres) presGo(pres.i, true); });
  document.addEventListener('pointermove', function () { if (pres) presWake(); }, { passive: true });

  /* Visiteur sans compte : l'exemple se consulte, toute modification demande un compte */
  E.guest = false;
  E.setGuest = function (v) { E.guest = !!v; document.body.classList.toggle('al-guest-board', E.guest); E.setReadonly(E.guest); };
  function guestAsk() { if (E.guest && AL.askAccount) AL.askAccount(E.board && E.board.tool); }
  E.guestAsk = guestAsk;
  /* Lecture seule (tableau partagé en consultation) */
  E.readonly = false;
  E.setReadonly = function (v) {
    E.readonly = !!v;
    document.body.classList.toggle('al-ro', E.readonly);
    if (estCV() && !pres) { const g = document.getElementById('cv-pan'), h = E.readonly && !E.guest; if (g && g.hidden !== h) { g.hidden = h; E.fit(); } }
    if (E.readonly) { if (E.editing) E.commitText(); E.setTool('select'); closeFlyout(); }
    if (E.board) { renderOverlay(); E.renderProps(); }
  };

  /* ================= Rendu ================= */
  E.queueRender = function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; E.render(); }); };
  /* Rendu du tableau : seuls les éléments modifiés sont redessinés (déplacement fluide même sur un grand tableau) */
  const PURE = { shape: 1, icon: 1, image: 1, emoji: 1 }, SVGNS = 'http://www.w3.org/2000/svg';
  let prevHTML = [], prevBoard = null, elCache = new WeakMap(), parser = null;
  function elSig(el) {
    if (el.type !== 'image') return JSON.stringify(el);
    const h = String(el.href || ''), o = Object.assign({}, el); delete o.href;
    return JSON.stringify(o) + '|' + h.length + '|' + h.slice(-32);
  }
  /* Plan : style (couleur ou architecte) et calques masqués, propres à chaque tableau */
  function syncPlanFlags() {
    const pf = AL.planFlags ? AL.planFlags(E.board) : { archi: false, hide: {} }, hk = JSON.stringify(pf.hide || {});
    if (R.planArchi !== pf.archi || JSON.stringify(R.planHide || {}) !== hk) { R.planArchi = pf.archi; R.planHide = JSON.parse(hk); R.clearCache(); }
  }
  E.syncPlanFlags = syncPlanFlags;
  E.render = function () {
    if (!E.board) return;
    const ctx = R.makeCtx(E.board, { ghost: E.drag && E.drag.mode === 'link' && E.drag.el ? E.drag.el.id : null });
    const a = [], b = [], hide = R.planHide || {}, hz = E.board.tool === 'plan' && Object.keys(hide).length > 0, LV = AL.planLevels(E.board) ? AL.planCur(E.board) : -1;
    const NV = E.board.tool === 'plan' ? nivCtx() : null;
    (E.board.elements || []).forEach(function (el) {
      /* étages : seul l'étage affiché se modifie ; les murs de l'étage du dessous restent visibles en transparence */
      if (LV >= 0 && (el.lv | 0) !== LV) {
        const gh = (el.lv | 0) === LV - 1 && el.type === 'widget' && el.kind === 'plan' && (AL.PLAN_WALL[el.ptype] || el.ptype === 'poteau' || el.ptype === 'batlog' || STAIRS[el.ptype]);
        (el.type === 'link' ? b : a).push(gh ? '<g data-id="' + el.id + '" opacity="0.2" pointer-events="none">' + R.renderEl(el, ctx).replace(/^<g data-id="[^"]*"/, '<g') + '</g>' : '<g data-id="' + el.id + '" display="none"></g>');
        return;
      }
      /* étage affiché (réglage « Étages » des pièces) : le reste grisé ou caché */
      if (NV) {
        const st = nivState(el, NV);
        if (st !== 'on') { a.push(st === 'ghost' ? '<g data-id="' + el.id + '" opacity="0.22" pointer-events="none">' + R.renderEl(el, ctx).replace(/^<g data-id="[^"]*"/, '<g') + '</g>' : '<g data-id="' + el.id + '" display="none"></g>'); return; }
      }
      if (hz) { const ly = AL.planLayer(el); if (ly && hide[ly]) { (el.type === 'link' ? b : a).push('<g data-id="' + el.id + '" display="none"></g>'); return; } }
      let h;
      if (PURE[el.type] && ctx.ghost !== el.id) {
        const sig = elSig(el), c = elCache.get(el);
        if (c && c.sig === sig && c.ep === R.epoch) h = c.h;
        else { h = R.renderEl(el, ctx); elCache.set(el, { sig: sig, h: h, ep: R.epoch }); }
      } else h = R.renderEl(el, ctx);
      (el.type === 'link' ? b : a).push(h);
    });
    if (R.planArchi && E.board.tool === 'plan') a.push(R.planLabels(LV >= 0 || NV ? E.board.elements.filter(onLv) : E.board.elements));
    const list = a.concat(b), kids = content.children;
    let patched = false;
    if (prevBoard === E.board && list.length === prevHTML.length && kids.length === list.length) {
      const diff = [];
      for (let i = 0; i < list.length; i++) if (list[i] !== prevHTML[i]) diff.push(i);
      if (diff.length <= Math.max(8, list.length / 3)) {
        parser = parser || document.createElementNS(SVGNS, 'svg');
        diff.forEach(function (i) { parser.innerHTML = list[i]; const n = parser.firstElementChild; if (n) content.replaceChild(n, kids[i]); });
        patched = true;
      }
    }
    if (!patched) content.innerHTML = list.join('');
    prevHTML = list; prevBoard = E.board;
    renderOverlay();
    if (plPanel && !plPanel.hidden) E.onPlanUI();
    if (E.board.tool === 'plan') lvBar();
    if (slPanel && !slPanel.hidden) slidePanel();
    if (AL.V3 && AL.V3.on) AL.V3.sync();
  };
  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  function hpos(el, k) {
    return { x: k.indexOf('w') >= 0 ? el.x : k.indexOf('e') >= 0 ? el.x + el.w : el.x + el.w / 2, y: k.indexOf('n') >= 0 ? el.y : k.indexOf('s') >= 0 ? el.y + el.h : el.y + el.h / 2 };
  }
  /* curseur d'une poignée selon l'orientation réelle de l'objet (mur ou objet tourné) */
  const HANG = { e: 0, se: 45, s: 90, sw: 135, w: 180, nw: 225, n: 270, ne: 315 };
  function hcur(k, rot) { const a = ((HANG[k] + (rot || 0)) % 180 + 180) % 180, i = Math.round(a / 45) % 4; return ['cur-ew', 'cur-nwse', 'cur-ns', 'cur-nesw'][i]; }
  function renderOverlay() {
    if (!E.board || !overlay) return;
    const z = E.view.z, hs = 9 / z, sel = selected(), d = E.drag;
    let h = '', map = null;
    sel.forEach(function (el) {
      if (el.type === 'link') {
        map = map || mapEls();
        const g = R.linkGeom(el, map), n = g.pts.length;
        h += '<path class="ov-link" d="' + R.pathD(g.pts, g.c1, g.c2, g.round) + '"/>';
        if (sel.length === 1 && !E.readonly && !(d && d.mode !== 'linkend' && d.mode !== 'seg' && d.mode !== 'via')) {
          const dot = function (k, q, cls, r) { h += '<circle class="' + cls + '" data-handle="' + k + '" cx="' + r1(q.x) + '" cy="' + r1(q.y) + '" r="' + r1(r / z) + '"/>'; };
          const vu = function (a, b, m) { return Math.hypot(a.x - b.x, a.y - b.y) * z >= m; };
          /* zone de prise des bouts, plus large que le rond */
          dot('from', g.pts[0], 'ov-hz', 13); dot('to', g.pts[n - 1], 'ov-hz', 13);
          if (el.measure) { /* cote : seulement ses deux bouts */ }
          else if (el.route === 'elbow') { for (let i = 0; i < n - 1; i++) if (vu(g.pts[i], g.pts[i + 1], i && i < n - 2 ? 14 : 44)) dot('seg-' + i, { x: (g.pts[i].x + g.pts[i + 1].x) / 2, y: (g.pts[i].y + g.pts[i + 1].y) / 2 }, 'ov-m', 4.5); }
          else {
            /* points de passage (pleins) et, entre eux, de quoi en ajouter (creux) */
            const K = g.knots || [g.pts[0], g.pts[n - 1]];
            for (let j = 0; j < K.length - 1; j++) if (vu(K[j], K[j + 1], 40)) dot('add-' + j, !g.knots ? g.mid : el.route === 'curve' ? g.pts[j * R.LISSE + R.LISSE / 2] : { x: (K[j].x + K[j + 1].x) / 2, y: (K[j].y + K[j + 1].y) / 2 }, 'ov-ma', 4);
            if (g.knots) el.via.forEach(function (q, j) { dot('via-' + j, K[j + 1], 'ov-m', 5); });
          }
          dot('from', g.pts[0], 'ov-e', 6.5); dot('to', g.pts[n - 1], 'ov-e', 6.5);
        }
      } else {
        const rot = el.rot ? ' transform="rotate(' + el.rot + ' ' + r1(el.x + el.w / 2) + ' ' + r1(el.y + el.h / 2) + ')"' : '';
        h += '<g' + rot + '><rect class="ov-box" x="' + r1(el.x) + '" y="' + r1(el.y) + '" width="' + r1(el.w) + '" height="' + r1(el.h) + '"/>';
        if (el.locked) h += '<g class="ov-lock" transform="translate(' + r1(el.x - 10 / z) + ' ' + r1(el.y - 10 / z) + ') scale(' + r1(1 / z) + ')"><circle cx="0" cy="0" r="10"/><g transform="translate(-6 -6.5) scale(.5)"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></g></g>';
        if (sel.length === 1 && !el.locked && !E.readonly && el.type === 'widget' && el.kind === 'plan') {
          /* objets du plan (racks, murs…) : on peut aussi tirer un bord entier, pas seulement la petite poignée */
          const t = 12 / z, band = function (k, x, y, w, hh) { return '<rect class="ov-edge ' + hcur(k, el.rot) + '" data-handle="' + k + '" x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(hh) + '"/>'; };
          if (el.h * z >= 30) h += band('n', el.x, el.y - t / 2, el.w, t) + band('s', el.x, el.y + el.h - t / 2, el.w, t);
          if (el.w * z >= 30) h += band('w', el.x - t / 2, el.y, t, el.h) + band('e', el.x + el.w - t / 2, el.y, t, el.h);
        }
        if (sel.length === 1 && !el.locked && !E.readonly) HANDLES.forEach(function (k) { const p = hpos(el, k), hz = 22 / z; h += '<rect class="ov-hz ' + hcur(k, el.rot) + '" data-handle="' + k + '" x="' + r1(p.x - hz / 2) + '" y="' + r1(p.y - hz / 2) + '" width="' + r1(hz) + '" height="' + r1(hz) + '"/><rect class="ov-h ' + hcur(k, el.rot) + '" data-handle="' + k + '" x="' + r1(p.x - hs / 2) + '" y="' + r1(p.y - hs / 2) + '" width="' + r1(hs) + '" height="' + r1(hs) + '" rx="' + r1(2 / z) + '"/>'; });
        if (sel.length === 1 && !el.locked && !E.readonly && !isFrame(el) && !(el.type === 'widget' && el.kind === 'vsm-timeline') && (!d || d.mode === 'rotate')) {
          const rx = el.x + el.w + 18 / z, ry = el.y + el.h + 18 / z, rr = 9 / z;
          h += '<g class="ov-rot" data-handle="rot"><circle cx="' + r1(rx) + '" cy="' + r1(ry) + '" r="' + r1(rr) + '"/><path d="M' + r1(rx + rr * 0.45) + ' ' + r1(ry - rr * 0.35) + 'A' + r1(rr * 0.5) + ' ' + r1(rr * 0.5) + ' 0 1 0 ' + r1(rx + rr * 0.5) + ' ' + r1(ry + rr * 0.15) + '"/><path d="M' + r1(rx + rr * 0.15) + ' ' + r1(ry - rr * 0.45) + 'L' + r1(rx + rr * 0.5) + ' ' + r1(ry - rr * 0.38) + 'L' + r1(rx + rr * 0.5) + ' ' + r1(ry - rr * 0.02) + '"/></g>';
          if (d && d.mode === 'rotate') h += '<text class="ov-deg" x="' + r1(rx + 14 / z) + '" y="' + r1(ry + 4 / z) + '" font-size="' + r1(12 / z) + '">' + (el.rot || 0) + '°</text>';
        }
        h += '</g>';
        if (sel.length === 1 && !d && !el.locked && !E.readonly && E.tool === 'select' && !el.rot && !el.cv && attachable(el)) {
          const o = 24 / z, c = { x: el.x + el.w / 2, y: el.y + el.h / 2 };
          [['t', c.x, el.y - o], ['r', el.x + el.w + o, c.y], ['b', c.x, el.y + el.h + o], ['l', el.x - o, c.y]].forEach(function (a) {
            h += '<g class="ov-c' + (E.plus === a[0] ? ' on' : '') + '" data-handle="c-' + a[0] + '"><title>Ajouter une forme reliée (clic) ou glisser pour la placer</title><circle cx="' + r1(a[1]) + '" cy="' + r1(a[2]) + '" r="' + r1(9 / z) + '"/><path d="M' + r1(a[1] - 4 / z) + ' ' + r1(a[2]) + 'h' + r1(8 / z) + 'M' + r1(a[1]) + ' ' + r1(a[2] - 4 / z) + 'v' + r1(8 / z) + '"/></g>';
          });
        }
      }
    });
    /* plusieurs objets : cadre commun pour les tourner ensemble (360°) et les agrandir ensemble */
    const gb = d && d.mode === 'grot' ? d.gb : groupBox(sel);
    if (gb && (!d || d.mode === 'grot' || d.mode === 'gscale')) {
      const ang = d && d.mode === 'grot' ? d.ang : 0, cx = gb.x + gb.w / 2, cy = gb.y + gb.h / 2; let deg = '';
      h += '<g' + (ang ? ' transform="rotate(' + ang + ' ' + r1(cx) + ' ' + r1(cy) + ')"' : '') + '><rect class="ov-gbox" x="' + r1(gb.x - 6 / z) + '" y="' + r1(gb.y - 6 / z) + '" width="' + r1(gb.w + 12 / z) + '" height="' + r1(gb.h + 12 / z) + '"/>';
      if (!d) ['nw', 'ne', 'se', 'sw'].forEach(function (k) {
        const q = { x: k.indexOf('w') >= 0 ? gb.x - 6 / z : gb.x + gb.w + 6 / z, y: k.indexOf('n') >= 0 ? gb.y - 6 / z : gb.y + gb.h + 6 / z }, hz = 22 / z;
        h += '<rect class="ov-hz ' + hcur(k, 0) + '" data-handle="g-' + k + '" x="' + r1(q.x - hz / 2) + '" y="' + r1(q.y - hz / 2) + '" width="' + r1(hz) + '" height="' + r1(hz) + '"/><rect class="ov-h ' + hcur(k, 0) + '" data-handle="g-' + k + '" x="' + r1(q.x - hs / 2) + '" y="' + r1(q.y - hs / 2) + '" width="' + r1(hs) + '" height="' + r1(hs) + '" rx="' + r1(2 / z) + '"/>';
      });
      if (gb.rot && (!d || d.mode === 'grot')) {
        const rx = gb.x + gb.w + 26 / z, ry = gb.y + gb.h + 26 / z, rr = 9 / z;
        h += '<g class="ov-rot" data-handle="g-rot"><title>Tourner ensemble</title><circle cx="' + r1(rx) + '" cy="' + r1(ry) + '" r="' + r1(rr) + '"/><path d="M' + r1(rx + rr * 0.45) + ' ' + r1(ry - rr * 0.35) + 'A' + r1(rr * 0.5) + ' ' + r1(rr * 0.5) + ' 0 1 0 ' + r1(rx + rr * 0.5) + ' ' + r1(ry + rr * 0.15) + '"/><path d="M' + r1(rx + rr * 0.15) + ' ' + r1(ry - rr * 0.45) + 'L' + r1(rx + rr * 0.5) + ' ' + r1(ry - rr * 0.38) + 'L' + r1(rx + rr * 0.5) + ' ' + r1(ry - rr * 0.02) + '"/></g>';
        if (d) { const ra = ang * Math.PI / 180, tx = cx + (rx - cx) * Math.cos(ra) - (ry - cy) * Math.sin(ra), ty = cy + (rx - cx) * Math.sin(ra) + (ry - cy) * Math.cos(ra); deg = '<text class="ov-deg" x="' + r1(tx + 14 / z) + '" y="' + r1(ty + 4 / z) + '" font-size="' + r1(12 / z) + '">' + (((Math.round(ang) % 360) + 360) % 360) + '°</text>'; }
      }
      h += '</g>' + deg;
    }
    const tg = d && d.target ? { el: d.target, a: d.snap } : (!d && E.hover ? E.hover : null);
    if (tg && tg.el) {
      const t = tg.el, a = tg.a || {};
      h += '<rect class="ov-target' + (a.auto ? ' auto' : '') + '" x="' + r1(t.x - 3 / z) + '" y="' + r1(t.y - 3 / z) + '" width="' + r1(t.w + 6 / z) + '" height="' + r1(t.h + 6 / z) + '" rx="' + r1(4 / z) + '"' + (t.rot ? ' transform="rotate(' + t.rot + ' ' + r1(t.x + t.w / 2) + ' ' + r1(t.y + t.h / 2) + ')"' : '') + '/>';
      ['t', 'r', 'b', 'l'].forEach(function (s) { const q = R.sidePoint(t, s, 0); h += '<circle class="ov-dot' + (a.s === s ? ' on' : '') + '" cx="' + r1(q.x) + '" cy="' + r1(q.y) + '" r="' + r1((a.s === s ? 6.5 : 4.5) / z) + '"/>'; });
      if (a.pt && !a.s && !a.auto) h += '<circle class="ov-dot on" cx="' + r1(a.pt.x) + '" cy="' + r1(a.pt.y) + '" r="' + r1(6.5 / z) + '"/>';
    }
    if (E.plus && !d && sel.length === 1 && attachable(sel[0]) && !sel[0].locked && !E.readonly) {
      const el = sel[0], g = placement(el, E.plus), a = R.sidePoint(el, E.plus, 0), b = R.sidePoint(g, OPP[E.plus], 0);
      h += '<rect class="ov-ghost" x="' + r1(g.x) + '" y="' + r1(g.y) + '" width="' + r1(g.w) + '" height="' + r1(g.h) + '" rx="' + r1(Math.min(14, g.h / 4)) + '"/><path class="ov-ghost-l" d="M' + r1(a.x) + ' ' + r1(a.y) + 'L' + r1(b.x) + ' ' + r1(b.y) + '"/>';
    }
    if (d && d.mode === 'move' && E.guides) E.guides.forEach(function (q) {
      h += q.x != null ? '<line class="ov-guide" x1="' + r1(q.x) + '" y1="' + r1(q.a) + '" x2="' + r1(q.x) + '" y2="' + r1(q.b) + '"/>' : '<line class="ov-guide" x1="' + r1(q.a) + '" y1="' + r1(q.y) + '" x2="' + r1(q.b) + '" y2="' + r1(q.y) + '"/>';
    });
    if (d && d.mode === 'marquee') { const m = rectOf(d.start, d.cur); h += '<rect class="ov-marq" x="' + r1(m.x) + '" y="' + r1(m.y) + '" width="' + r1(m.w) + '" height="' + r1(m.h) + '"/>'; }
    if (E.wall) h += wallOverlay(z);
    if (estCV() && !E.readonly && !pres) { h += AL.CV.boutons(z); const c = AL.CV.cible(); if (c) h += '<rect class="cv-cible" x="' + r1(c.x) + '" y="' + r1(c.y) + '" width="' + r1(c.w) + '" height="' + r1(c.h) + '"/>'; }
    h += visitOverlay(z);
    overlay.innerHTML = h;
    renderCtx();
  }

  /* ================= Barre contextuelle des connecteurs (comme Miro) ================= */
  let ctxEl = null, ctxOpen = '', ctxSig = '', ctxHist = false;
  const CAPS = ['none', 'arrow', 'triangle', 'open', 'circle'];
  function curCap(el, side) { return side === 'start' ? (el.arrowStart ? (el.capStart || 'arrow') : 'none') : (el.arrowEnd !== false ? (el.capEnd || 'arrow') : 'none'); }
  function capPreview(side, cap) {
    const g = { pts: [{ x: 5, y: 9 }, { x: 31, y: 9 }], endDir: { x: 1, y: 0 }, startDir: { x: -1, y: 0 } };
    const st = { color: '#1F2937', width: 1.8, arrowEnd: side === 'end' && cap !== 'none', arrowStart: side === 'start' && cap !== 'none', capEnd: cap, capStart: cap };
    return '<svg viewBox="0 0 36 18" width="36" height="18" aria-hidden="true">' + R.drawStroke(g, st) + '</svg>';
  }
  function ctxHTML(el) {
    const b = function (c, inner, tip) { return '<button type="button" class="cx-b' + (ctxOpen === c ? ' on' : '') + '" data-c="' + c + '" title="' + tip + '" aria-label="' + tip + '">' + inner + '</button>'; };
    const ri = el.route === 'elbow' ? 'elbow' : el.route === 'curve' ? 'curve' : 'arrow';
    let h = b('capStart', capPreview('start', curCap(el, 'start')), 'Début de la ligne') + b('swap', AL.ui('refresh', 17), 'Inverser le sens') + b('capEnd', capPreview('end', curCap(el, 'end')), 'Fin de la ligne') +
      '<span class="cx-sep"></span>' + b('type', AL.ui(ri, 19), 'Type de ligne') + b('color', '<span class="cx-dot" style="background:' + R.esc(el.color || '#1F2937') + '"></span>', 'Couleur') +
      '<span class="cx-sep"></span>' + b('text', AL.ui('text', 17), 'Texte') + b('del', AL.ui('trash', 17), 'Supprimer');
    if (ctxOpen) h += '<div class="cx-pop cx-' + ctxOpen + '">' + ctxPop(el) + '</div>';
    return h;
  }
  function ctxPop(el) {
    if (ctxOpen === 'capStart' || ctxOpen === 'capEnd') {
      const side = ctxOpen === 'capStart' ? 'start' : 'end', cur = curCap(el, side);
      return CAPS.map(function (c) { return '<button type="button" class="cx-o' + (c === cur ? ' on' : '') + '" data-cap="' + c + '">' + capPreview(side, c) + '</button>'; }).join('');
    }
    if (ctxOpen === 'type') {
      return '<input type="range" class="cx-range" min="1" max="8" step="0.5" value="' + (el.width || 2) + '" aria-label="Épaisseur">' +
        '<div class="cx-row">' + [['straight', 'line'], ['elbow', 'elbow'], ['curve', 'curve']].map(function (r) { return '<button type="button" class="cx-o' + ((el.route || 'straight') === r[0] ? ' on' : '') + '" data-route="' + r[0] + '">' + AL.ui(r[1], 20) + '</button>'; }).join('') + '</div>' +
        '<div class="cx-row">' + [['solid', ''], ['dashed', '6 4'], ['dotted', '0.5 4.5']].map(function (r) { return '<button type="button" class="cx-o' + ((el.style || 'solid') === r[0] ? ' on' : '') + '" data-style="' + r[0] + '"><svg viewBox="0 0 30 10" width="30" height="10" aria-hidden="true"><path d="M3 5h24" stroke="#1F2937" stroke-width="2.2" stroke-linecap="round"' + (r[1] ? ' stroke-dasharray="' + r[1] + '"' : '') + '/></svg></button>'; }).join('') + '</div>';
    }
    if (ctxOpen === 'color') return '<div class="cx-cols">' + PALETTE.map(function (c) { return '<button type="button" class="cx-sw' + (String(el.color || '').toLowerCase() === c.toLowerCase() ? ' on' : '') + '" data-col="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>'; }).join('') + '</div>';
    return '';
  }
  function renderCtx() {
    if (!stage) return;
    if (!ctxEl) {
      ctxEl = document.createElement('div'); ctxEl.className = 'ctxbar'; stage.appendChild(ctxEl);
      ctxEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      ctxEl.addEventListener('click', onCtxClick);
      ctxEl.addEventListener('input', onCtxInput);
      ctxEl.addEventListener('change', function () { ctxHist = false; E.changed(); E.renderProps(); });
    }
    const sel = selected(), el = sel.length === 1 && sel[0].type === 'link' ? sel[0] : null;
    if (!el || E.drag || E.editing || E.readonly) { ctxEl.classList.remove('on'); if (!el) { ctxOpen = ''; ctxSig = ''; } return; }
    const sig = [el.id, el.route, el.style, el.color, curCap(el, 'start'), curCap(el, 'end'), ctxOpen].join('|');
    if (sig !== ctxSig) { ctxSig = sig; ctxEl.innerHTML = ctxHTML(el); }
    const g = R.linkGeom(el, mapEls()), P = g.pts.concat(g.c1 ? [g.c1, g.c2] : []);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    P.forEach(function (q) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    const z = E.view.z, bw = ctxEl.offsetWidth || 330, bh = 42;
    let left = E.view.x + (x0 + x1) / 2 * z - bw / 2, top = E.view.y + y0 * z - bh - 18;
    if (top < 8) top = E.view.y + y1 * z + 18;
    left = Math.max(70, Math.min(stage.clientWidth - bw - 8, left)); top = Math.max(8, Math.min(stage.clientHeight - bh - 8, top));
    ctxEl.style.left = Math.round(left) + 'px'; ctxEl.style.top = Math.round(top) + 'px';
    ctxEl.classList.add('on');
  }
  function onCtxClick(e) {
    const el = selected()[0]; if (!el || el.type !== 'link') return;
    const c = e.target.closest('[data-c]'), t = e.target.closest('[data-cap],[data-route],[data-style],[data-col]');
    if (c) {
      const k = c.dataset.c;
      if (k === 'swap') {
        E.pushHist();
        const f = el.from; el.from = el.to; el.to = f;
        const a = !!el.arrowStart; el.arrowStart = el.arrowEnd !== false; el.arrowEnd = a;
        const cs = el.capStart; el.capStart = el.capEnd; el.capEnd = cs;
        if (el.via) el.via.reverse();
        E.changed(); E.renderProps(); return;
      }
      if (k === 'text') { ctxOpen = ''; E.editText(el); return; }
      if (k === 'del') { ctxOpen = ''; E.deleteSel(); return; }
      ctxOpen = ctxOpen === k ? '' : k; ctxSig = ''; renderCtx(); return;
    }
    if (!t) return;
    E.pushHist();
    if (t.dataset.cap) {
      const v = t.dataset.cap;
      if (ctxOpen === 'capStart') { el.arrowStart = v !== 'none'; if (v !== 'none') el.capStart = v; }
      else { el.arrowEnd = v !== 'none'; if (v !== 'none') el.capEnd = v; }
      ctxOpen = '';
    } else if (t.dataset.route) { el.route = t.dataset.route; delete el.via; }
    else if (t.dataset.style) { el.style = t.dataset.style; el.flow = ''; }
    else if (t.dataset.col) { el.color = t.dataset.col; el.flow = ''; ctxOpen = ''; }
    E.changed(); E.renderProps();
  }
  function onCtxInput(e) {
    if (!e.target.classList || !e.target.classList.contains('cx-range')) return;
    const el = selected()[0]; if (!el || el.type !== 'link') return;
    if (!ctxHist) { E.pushHist(); ctxHist = true; }
    el.width = +e.target.value; el.flow = ''; E.queueRender();
  }

  /* ================= Vue : zoom et déplacement ================= */
  function applyView() {
    const v = E.view;
    vp.setAttribute('transform', 'translate(' + r1(v.x) + ' ' + r1(v.y) + ') scale(' + v.z + ')');
    const metric = E.board && AL.TOOLS[E.board.tool] && AL.TOOLS[E.board.tool].metric;
    const s = metric ? (v.z < 0.04 ? 2000 : v.z < 0.08 ? 1000 : v.z < 0.25 ? 500 : v.z < 1.5 ? 100 : 50) : v.z < 0.35 ? 100 : v.z < 0.7 ? 40 : 20;
    gridPat.setAttribute('width', s); gridPat.setAttribute('height', s);
    /* Plan : quadrillage en traits (1 m), autres tableaux : points */
    gridDot.setAttribute('display', metric ? 'none' : 'inline'); gridLine.setAttribute('display', metric ? 'inline' : 'none');
    gridDot.setAttribute('r', (1.3 / v.z).toFixed(3));
    gridLine.setAttribute('d', 'M' + s + ' 0H0V' + s); gridLine.setAttribute('stroke-width', (1 / v.z).toFixed(3));
    flPat.setAttribute('width', s); flPat.setAttribute('height', s);
    flLine.setAttribute('d', 'M' + s + ' 0H0V' + s); flLine.setAttribute('stroke-width', (1 / v.z).toFixed(3));
    const fg = !!(metric && E.grid && !pres);
    if (R.floorGrid !== fg) { R.floorGrid = fg; R.clearCache(); E.queueRender(); }
    gridPat.setAttribute('patternTransform', 'translate(' + r1(v.x) + ' ' + r1(v.y) + ') scale(' + v.z + ')');
    zoomLbl.textContent = Math.round(v.z * 100) + ' %';
    if (plStatus && !plStatus.hidden) statusDraw();
    if (E.board) { E.board.view = { x: v.x, y: v.y, z: v.z }; AL.store.touch(true); }
    renderOverlay();
    if (E.editing) positionText();
  }
  /* zoom le plus petit : 3 % sur le plan 2D (grands sites), 10 % ailleurs */
  function zMin() { return E.board && E.board.tool === 'plan' ? 0.03 : 0.1; }
  function setZoom(z, cx, cy) {
    const r = svg.getBoundingClientRect();
    if (cx == null) { cx = r.width / 2; cy = r.height / 2; }
    z = Math.max(zMin(), Math.min(4, z));
    const wx = (cx - E.view.x) / E.view.z, wy = (cy - E.view.y) / E.view.z;
    E.view.z = z; E.view.x = cx - wx * z; E.view.y = cy - wy * z;
    applyView();
  }
  function zoomBy(f, cx, cy) { setZoom(E.view.z * f, cx, cy); }
  /* CV : page entière, centrée entre la galerie de modèles et les propriétés */
  E.zoomPage = function (p) {
    if (!p || !svg) return;
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) { if (fitTries++ < 30) requestAnimationFrame(function () { if (E.board && E.board.elements.indexOf(p) >= 0) E.zoomPage(p); }); return; }
    fitTries = 0;
    const m = AL.CV.marge(), L = Math.max(120, r.width - m.g - m.d - 24), z = Math.max(zMin(), Math.min(1.6, Math.min(L / p.w, (r.height - 50 - 66) / p.h)));
    E.view = { z: z, x: m.g + 12 + (L - p.w * z) / 2 - p.x * z, y: 48 + (r.height - 48 - 64 - p.h * z) / 2 - p.y * z }; applyView();
  };
  E.voirPage = function (p) { const r = svg.getBoundingClientRect(), z = E.view.z, x = E.view.x + (p.x + p.w / 2) * z, y = E.view.y + (p.y + p.h / 2) * z; if (x < AL.CV.marge().g || x > r.width || y < 0 || y > r.height) E.zoomPage(p); };
  E.centre = function () { if (!estCV()) return viewCenter(); const r = svg.getBoundingClientRect(), m = AL.CV.marge(); return { x: (m.g + (r.width - m.g - m.d) / 2 - E.view.x) / E.view.z, y: (r.height / 2 - E.view.y) / E.view.z }; };
  E.demande = function () { guestAsk(); };
  let fitTries = 0;
  E.fit = function () {
    if (!E.board) return;
    if (estCV()) { const l = AL.CV.pages(); if (l.length) { const c = E.centre(); E.zoomPage(l.reduce(function (a, b) { return Math.abs(b.y + b.h / 2 - c.y) < Math.abs(a.y + a.h / 2 - c.y) ? b : a; })); return; } }
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) { if (fitTries++ < 30) requestAnimationFrame(E.fit); return; }
    fitTries = 0;
    if (!E.board.elements.length) { E.view = { x: r.width / 2, y: r.height / 3, z: 1 }; applyView(); return; }
    const b = R.boardBounds(E.board), padX = 90, padY = 50;
    const z = Math.max(zMin(), Math.min(1.4, Math.min((r.width - 2 * padX) / b.w, (r.height - 2 * padY) / b.h)));
    E.view = { z: z, x: (r.width - b.w * z) / 2 - b.x * z + 20, y: (r.height - b.h * z) / 2 - b.y * z };
    applyView();
  };
  /* Fond photo du tableau (choix comme la grille) : 4 photos fournies (feuille de style) et les fonds ajoutés par l'utilisateur */
  const BG = [1, 2, 3, 4], BG_MAX = 6, BG_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
  let bgPick = null;
  function userBgs() { const d = AL.store.data; if (!Array.isArray(d.bgs)) d.bgs = []; return d.bgs; }
  function boardBg() {
    const p = AL.store.data.prefs || (AL.store.data.prefs = {}), v = p.boardBg == null ? 1 : p.boardBg;
    if (typeof v === 'string') return userBgs().some(function (u) { return 'u:' + u.id === v; }) ? v : 1;
    return BG.indexOf(+v) >= 0 ? +v : 0;
  }
  function applyBg() {
    const n = boardBg(), el = $('#al-stagebg'), b = $('#al-bgbtn');
    if (el) {
      const u = typeof n === 'string' ? userBgs().find(function (x) { return 'u:' + x.id === n; }) : null;
      el.dataset.bg = u ? 'u' : n ? String(n) : '';
      el.style.backgroundImage = u && BG_OK.test(u.href) ? 'url("' + u.href + '")' : '';
      el.classList.toggle('on', !!n);
    }
    if (b) b.classList.toggle('on', !!n);
    if (bgPick) bgPick.querySelectorAll('[data-bg]').forEach(function (x) { x.classList.toggle('on', x.dataset.bg === String(n)); });
  }
  function setBg(v) { boardBg(); AL.store.data.prefs.boardBg = v; AL.store.flush(); applyBg(); }
  function renderBgPick() {
    const mine = userBgs();
    bgPick.innerHTML = '<button type="button" data-bg="0" title="Sans fond" aria-label="Sans fond">' + AL.ui('close', 18) + '</button>' +
      BG.map(function (i) { return '<button type="button" class="bg-' + i + '" data-bg="' + i + '" aria-label="Fond ' + i + '"></button>'; }).join('') +
      mine.map(function (u) { return '<div class="bg-u"><button type="button" data-bg="u:' + R.esc(u.id) + '" aria-label="Mon fond"></button><span class="bg-del" role="button" tabindex="0" data-bgdel="' + R.esc(u.id) + '" title="Supprimer ce fond" aria-label="Supprimer ce fond">' + AL.ui('close', 12) + '</span></div>'; }).join('') +
      (mine.length < BG_MAX ? '<button type="button" class="bg-add" data-bgadd="1" title="Ajouter mon fond" aria-label="Ajouter mon fond">' + AL.ui('plus', 20) + '</button>' : '') +
      '<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" hidden data-bgfile="1">';
    /* Images posées par le script (jamais dans le code HTML) */
    bgPick.querySelectorAll('.bg-u [data-bg]').forEach(function (btn) {
      const u = mine.find(function (x) { return 'u:' + x.id === btn.dataset.bg; });
      if (u && BG_OK.test(u.href)) btn.style.backgroundImage = 'url("' + u.href + '")';
    });
    applyBg();
  }
  /* Photo importée : redimensionnée (1600 px au plus) et compressée en JPEG pour tenir dans le navigateur */
  function importBg(file) {
    if (!file || !/^image\//.test(file.type) || /svg/.test(file.type)) { AL.toast('Choisissez une photo (JPG, PNG, WebP)', 'error'); return; }
    if (file.size > 25 * 1024 * 1024) { AL.toast('Photo trop lourde (25 Mo au plus)', 'error'); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      let href = c.toDataURL('image/jpeg', 0.76);
      if (href.length > 450000) href = c.toDataURL('image/jpeg', 0.6);
      if (!BG_OK.test(href)) { AL.toast('Photo illisible', 'error'); return; }
      const mine = userBgs(), id = AL.uid();
      mine.push({ id: id, href: href });
      boardBg(); const before = AL.store.data.prefs.boardBg;
      AL.store.data.prefs.boardBg = 'u:' + id;
      if (!AL.store.flush()) { mine.pop(); AL.store.data.prefs.boardBg = before; AL.store.flush(); renderBgPick(); return; }
      renderBgPick(); AL.toast('Fond ajouté');
    };
    img.onerror = function () { URL.revokeObjectURL(url); AL.toast('Photo illisible', 'error'); };
    img.src = url;
  }
  function toggleBgPick() {
    if (E.guest) { guestAsk(); return; }
    if (!bgPick) {
      bgPick = document.createElement('div'); bgPick.className = 'bgpick';
      stage.appendChild(bgPick);
      bgPick.addEventListener('click', function (e) {
        const del = e.target.closest('[data-bgdel]');
        if (del) {
          const id = del.dataset.bgdel, d = AL.store.data;
          d.bgs = userBgs().filter(function (u) { return u.id !== id; });
          if (d.prefs && d.prefs.boardBg === 'u:' + id) d.prefs.boardBg = 1;
          AL.store.flush(); renderBgPick(); return;
        }
        if (e.target.closest('[data-bgadd]')) { bgPick.querySelector('[data-bgfile]').click(); return; }
        const b = e.target.closest('[data-bg]'); if (!b) return;
        const v = b.dataset.bg;
        setBg(v.indexOf('u:') === 0 ? v : +v); bgPick.classList.remove('on');
      });
      bgPick.addEventListener('keydown', function (e) { const del = e.target.closest('[data-bgdel]'); if (del && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); del.click(); } });
      bgPick.addEventListener('change', function (e) { const f = e.target.closest('[data-bgfile]'); if (!f) return; const file = f.files && f.files[0]; f.value = ''; importBg(file); });
    }
    if (!bgPick.classList.contains('on')) renderBgPick();
    bgPick.classList.toggle('on');
  }
  function toggleGrid() {
    E.grid = !E.grid;
    gridRect.style.display = E.grid ? '' : 'none';
    applyView();
    const b = $('#al-zoombar [data-z="grid"]'); if (b) b.classList.toggle('on', E.grid);
  }
  function onWheel(e) {
    e.preventDefault();
    if (!E.board) return;
    const r = svg.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
    const mouseWheel = e.deltaMode === 1 || (Math.abs(e.deltaX) < 0.5 && Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY));
    if (e.ctrlKey || e.metaKey || mouseWheel) {
      const k = e.deltaMode === 1 ? 0.05 : (e.ctrlKey && !mouseWheel ? 0.01 : 0.0018);
      zoomBy(Math.exp(-e.deltaY * k), cx, cy);
    } else {
      E.view.x -= e.deltaX; E.view.y -= e.deltaY; applyView();
    }
  }

  /* ================= Souris / stylet ================= */
  function wpt(e) { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left - E.view.x) / E.view.z, y: (e.clientY - r.top - E.view.y) / E.view.z }; }
  function hitAt(e) {
    const t = e.target && e.target.closest ? e.target.closest('#al-content > g[data-id]') : null;
    return t ? E.get(t.dataset.id) : null;
  }
  function hitAtPoint(cx, cy, excludeId) {
    const list = document.elementsFromPoint(cx, cy);
    for (let i = 0; i < list.length; i++) {
      const g = list[i].closest && list[i].closest('#al-content > g[data-id]');
      if (g && g.dataset.id !== excludeId) { const el = E.get(g.dataset.id); if (el && el.type !== 'link') return el; }
    }
    return null;
  }
  function expandGroups(set) {
    const groups = new Set();
    E.board.elements.forEach(function (e) { if (set.has(e.id) && e.group) groups.add(e.group); });
    if (groups.size) E.board.elements.forEach(function (e) { if (e.group && groups.has(e.group) && onLv(e)) set.add(e.id); });
    return set;
  }
  function selectIds(ids) { E.sel = expandGroups(new Set(ids)); renderOverlay(); E.renderProps(); }
  function toggleSel(el) {
    const ids = el.group ? E.board.elements.filter(function (e) { return e.group === el.group; }).map(function (e) { return e.id; }) : [el.id];
    const on = E.sel.has(el.id);
    ids.forEach(function (id) { if (on) E.sel.delete(id); else E.sel.add(id); });
  }
  /* ---- Connecteurs : accroche aux formes et cadres (points de connexion comme Miro) ---- */
  function borderDist(e, p) {
    const dx = Math.max(e.x - p.x, 0, p.x - (e.x + e.w)), dy = Math.max(e.y - p.y, 0, p.y - (e.y + e.h));
    if (dx || dy) return Math.hypot(dx, dy);
    return Math.min(p.x - e.x, e.x + e.w - p.x, p.y - e.y, e.y + e.h - p.y);
  }
  function attachable(e) { return e.type !== 'link' && !e.rot && !(e.type === 'shape' && e.shape === 'text') && e.w > 0 && e.h > 0; }

  /* ================= Création guidée (cartes mentales, cartographies, procédures, processus, organigrammes) =================
     « + » d'une forme sélectionnée : un clic crée la forme suivante, de même style, alignée et reliée ; glisser puis lâcher
     dans le vide la crée à cet endroit. Tab : forme suivante dans la même direction ; Maj+Tab : forme sœur. */
  const OPP = { t: 'b', b: 't', l: 'r', r: 'l' };
  function contient(a, b) { return a.x <= b.x + 0.5 && a.y <= b.y + 0.5 && a.x + a.w >= b.x + b.w - 0.5 && a.y + a.h >= b.y + b.h - 0.5; }
  /* Côté de el où se trouve o : celui du plus grand écart (une forme en dessous et un peu à droite reste « dessous ») */
  function cote(el, o) {
    const g = { r: o.x - (el.x + el.w), l: el.x - (o.x + o.w), b: o.y - (el.y + el.h), t: el.y - (o.y + o.h) };
    let best = '', bv = -1e-6;
    ['r', 'l', 'b', 't'].forEach(function (k) { if (g[k] > bv) { bv = g[k]; best = k; } });
    if (best) return best;
    const cx = o.x + o.w / 2 - (el.x + el.w / 2), cy = o.y + o.h / 2 - (el.y + el.h / 2);
    return Math.abs(cx) >= Math.abs(cy) ? (cx > 0 ? 'r' : cx < 0 ? 'l' : '') : (cy > 0 ? 'b' : 't');
  }
  /* Formes déjà reliées à el de ce côté (les « enfants »), dans l'ordre */
  function enfants(el, side) {
    const out = [], vu = {};
    E.board.elements.forEach(function (l) {
      if (l.type !== 'link' || !l.from || !l.to) return;
      const de = l.from.id === el.id, o = de ? l.to.id : l.to.id === el.id ? l.from.id : null; if (o == null || vu[o]) return;
      const x = E.get(o), s0 = de ? l.from.s : l.to.s;
      if (x && x.type !== 'link' && (s0 ? s0 === side : cote(el, x) === side)) { vu[o] = 1; out.push(x); }
    });
    return out;
  }
  function lienDeStyle(el, sibs) {
    const L = E.board.elements.filter(function (l) { return l.type === 'link' && l.from && l.to && !l.measure; });
    return L.find(function (l) { return l.from.id === el.id && sibs.some(function (x) { return x.id === l.to.id; }); }) ||
      L.find(function (l) { return l.from.id === el.id; }) || L.find(function (l) { return l.to.id === el.id; }) || null;
  }
  /* Place de la nouvelle forme : dans l'axe de la forme, à distance régulière, après ses enfants, sans chevaucher les autres */
  function placement(el, side) {
    const sibs = enfants(el, side), mod = sibs.length ? sibs[sibs.length - 1] : el;
    const mind = E.board.tool === 'mindmap', w = mod.w, h = mod.h, horiz = side === 'l' || side === 'r';
    const gap = mind ? 90 : (horiz ? 70 : 60), sg = mind ? 20 : 30;
    let x, y;
    if (sibs.length) {
      if (horiz) { x = mod.x; y = Math.max.apply(null, sibs.map(function (o) { return o.y + o.h; })) + sg; }
      else { y = mod.y; x = Math.max.apply(null, sibs.map(function (o) { return o.x + o.w; })) + sg; }
    } else {
      x = side === 'r' ? el.x + el.w + gap : side === 'l' ? el.x - gap - w : el.x + el.w / 2 - w / 2;
      y = side === 'b' ? el.y + el.h + gap : side === 't' ? el.y - gap - h : el.y + el.h / 2 - h / 2;
    }
    const autres = E.board.elements.filter(function (o) { return o.type !== 'link' && o.id !== el.id && !isFrame(o) && o.w > 0 && o.h > 0 && !contient(o, el) && !(o.type === 'shape' && o.shape === 'line'); });
    const heurte = function () { return autres.some(function (o) { return x < o.x + o.w + 8 && x + w > o.x - 8 && y < o.y + o.h + 8 && y + h > o.y - 8; }); };
    for (let k = 0; k < 40 && heurte(); k++) { if (horiz) y += h + sg; else x += w + sg; }
    return { x: Math.round(x), y: Math.round(y), w: w, h: h, mod: mod, sibs: sibs };
  }
  function copieForme(mod) {
    const n = JSON.parse(JSON.stringify(mod));
    n.id = AL.uid(); delete n.group; delete n.locked; delete n.url; n.rot = 0;
    if (n.type === 'shape' || n.type === 'note') { const f = editField(n); if (f && typeof n[f] === 'string') n[f] = ''; }
    return n;
  }
  function lienVers(el, side, n, sibs) {
    const st = lienDeStyle(el, sibs || []);
    const l = newLink({ id: el.id, s: side }, { id: n.id, s: OPP[side] });
    if (st) ['route', 'color', 'width', 'style', 'arrowEnd', 'arrowStart', 'capEnd', 'capStart', 'flow', 'dash'].forEach(function (k) { if (st[k] !== undefined) l[k] = JSON.parse(JSON.stringify(st[k])); else delete l[k]; });
    else if (E.board.tool === 'mindmap') { l.route = 'curve'; l.arrowEnd = false; l.width = 4; l.color = el.type === 'shape' && /^#/.test(el.fill || '') ? el.fill : '#360617'; }
    return l;
  }
  function nouveauRelie(el, side, at) {
    if (E.readonly || !E.board || !el || el.locked || !attachable(el)) return null;
    const pl = placement(el, side), n = copieForme(pl.mod);
    if (at) {
      n.x = Math.round(at.x - n.w / 2); n.y = Math.round(at.y - n.h / 2);
      /* aligné sur l'axe de la forme de départ quand on lâche près de lui */
      const tol = 30 / E.view.z, cx = el.x + el.w / 2, cy = el.y + el.h / 2;
      if (Math.abs(at.x - cx) < tol) n.x = Math.round(cx - n.w / 2);
      if (Math.abs(at.y - cy) < tol) n.y = Math.round(cy - n.h / 2);
    } else { n.x = pl.x; n.y = pl.y; }
    E.pushHist();
    const l = lienVers(el, side, n, pl.sibs);
    E.board.elements.push(n, l);
    E.lastDir = side; E.guides = null; E.plus = null;
    E.sel = new Set([n.id]); E.changed(); E.renderProps(); ensureVisible(n);
    if (n.type === 'shape' && editField(n)) setTimeout(function () { E.editText(n); }, 0);
    return n;
  }
  /* Forme sœur : même parent, même côté ; sans parent, copie posée à côté */
  function frere(el) {
    const L = E.board.elements.find(function (l) { return l.type === 'link' && l.to && l.to.id === el.id && l.from && l.from.id != null && E.get(l.from.id); });
    if (L) { const pa = E.get(L.from.id), sd = L.from.s || cote(pa, el) || 'r'; return nouveauRelie(pa, sd); }
    if (E.readonly || el.locked) return null;
    const d = E.lastDir || 'r', n = copieForme(el), horiz = d === 'l' || d === 'r';
    n.x = horiz ? el.x : el.x + el.w + 30; n.y = horiz ? el.y + el.h + 30 : el.y;
    E.pushHist(); E.board.elements.push(n); E.sel = new Set([n.id]); E.changed(); E.renderProps(); ensureVisible(n);
    if (n.type === 'shape' && editField(n)) setTimeout(function () { E.editText(n); }, 0);
    return n;
  }
  E.nouveauRelie = nouveauRelie; E.frere = frere;
  /* Repères d'alignement pendant un déplacement : bords et centres des autres formes, avec aimantation */
  function reperes(d, dx, dy) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    d.orig.forEach(function (o) { if (o.x == null || o.el.type === 'link') return; x0 = Math.min(x0, o.x); y0 = Math.min(y0, o.y); x1 = Math.max(x1, o.x + o.el.w); y1 = Math.max(y1, o.y + o.el.h); });
    if (!isFinite(x0)) return null;
    if (!d.cands) {
      const mv = new Set(d.orig.map(function (o) { return o.el.id; })), bb = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      d.cands = E.board.elements.filter(function (o) { return !mv.has(o.id) && o.type !== 'link' && (!isFrame(o) || isPage(o)) && !o.rot && o.w > 0 && o.h > 0 && !contient(o, bb) && !(o.type === 'shape' && o.shape === 'line'); }).slice(0, 800);
    }
    const tol = 6 / E.view.z, mx = [x0 + dx, (x0 + x1) / 2 + dx, x1 + dx], my = [y0 + dy, (y0 + y1) / 2 + dy, y1 + dy];
    let bx = null, by = null;
    d.cands.forEach(function (c) {
      const cx = [c.x, c.x + c.w / 2, c.x + c.w], cy = [c.y, c.y + c.h / 2, c.y + c.h];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const a = cx[j] - mx[i], b = cy[j] - my[i];
        if (Math.abs(a) < tol && (!bx || Math.abs(a) < Math.abs(bx.d) - 0.01)) bx = { d: a, v: cx[j], c: c };
        if (Math.abs(b) < tol && (!by || Math.abs(b) < Math.abs(by.d) - 0.01)) by = { d: b, v: cy[j], c: c };
      }
    });
    if (bx) dx += bx.d; if (by) dy += by.d;
    const g = [];
    if (bx) g.push({ x: bx.v, a: Math.min(y0 + dy, bx.c.y) - 12, b: Math.max(y1 + dy, bx.c.y + bx.c.h) + 12 });
    if (by) g.push({ y: by.v, a: Math.min(x0 + dx, by.c.x) - 12, b: Math.max(x1 + dx, by.c.x + by.c.w) + 12 });
    return { dx: dx, dy: dy, g: g };
  }
  function attachLinks(els) {
    const cands = els.filter(attachable);
    els.forEach(function (l) {
      if (l.type !== 'link' || l.measure || l.free) return;
      ['from', 'to'].forEach(function (k) {
        const v = l[k]; if (!v || v.id != null) return;
        let best = null, bd = 8;
        cands.forEach(function (e) {
          const d = borderDist(e, v);
          if (d < bd - 0.01 || (best && Math.abs(d - bd) < 0.01 && e.w * e.h < best.w * best.h)) { bd = d; best = e; }
        });
        if (best) l[k] = { id: best.id, ax: Math.round((v.x - best.x) / best.w * 10000) / 10000, ay: Math.round((v.y - best.y) / best.h * 10000) / 10000 };
      });
    });
  }
  /* Ce qu'une flèche peut accrocher : toute forme visible (texte et forme tournée compris), sauf les traits, et sur un plan les murs et les toits */
  function accrochable(e) {
    if (e.type === 'link' || !(e.w > 0) || !(e.h > 0) || (e.type === 'shape' && e.shape === 'line') || !onLv(e)) return false;
    if (isPlan(e)) { if (AL.PLAN_WALL[e.ptype] || ROOFS.indexOf(e.ptype) >= 0) return false; const hz = AL.planFlags(E.board).hide; if (hz && hz[AL.planLayer(e)]) return false; }
    return true;
  }
  /* distance du point au contour (rond et losange : le vrai contour) */
  function bordA(e, p) {
    if (R.isRound(e) || (e.type === 'shape' && e.shape === 'diamond')) { const q = R.edgePoint(e, p, 0); return Math.hypot(q.x - p.x, q.y - p.y); }
    return borderDist(e, R.versForme(e, p));
  }
  function sousPoint(e, p) { const q = R.versForme(e, p); return q.x > e.x && q.x < e.x + e.w && q.y > e.y && q.y < e.y + e.h; }
  /* fond, cadre, zone ou pièce : une forme plus grande qui en contient d'autres ; on ne s'y accroche que par son bord */
  function estFond(f) {
    if (isFrame(f) || (isPlan(f) && AL.PLAN_FLOOR[f.ptype])) return true;
    const s = f.w * f.h;
    return E.board.elements.some(function (o) { return o !== f && o.type !== 'link' && !(o.type === 'shape' && (o.shape === 'text' || o.shape === 'line')) && o.w > 0 && o.h > 0 && o.w * o.h < s * 0.7 && sousPoint(f, { x: o.x + o.w / 2, y: o.y + o.h / 2 }) && o.w <= f.w && o.h <= f.h && !(o.type === 'icon' && o.group && o.group === f.group); });
  }
  /* Forme visée : celle qui est sous le pointeur, sinon celle dont le bord est le plus proche ; jamais le fond derrière */
  function targetAt(e, p, excludeId, autre) {
    const tol = 16 / E.view.z, L = E.board.elements;
    for (let i = L.length - 1; i >= 0; i--) { const f = L[i]; if (f.id !== excludeId && f.id !== autre && accrochable(f) && sousPoint(f, p) && !estFond(f)) return f; }
    let best = null, bd = Infinity;
    for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i]; if (f.id === excludeId || f.id === autre || !accrochable(f)) continue;
      const d = bordA(f, p); if (d >= bd || d > tol) continue;
      if (d > tol / 2 && estFond(f)) continue;
      bd = d; best = f;
    }
    return best;
  }
  /* Point d'accroche : là où est le pointeur, sur le contour. Aimant léger au milieu des côtés, et en face de l'autre bout.
     Au centre de la forme seulement : accroche automatique, la flèche choisit son côté et en change quand les formes bougent. */
  function accroche(el, p, autre) {
    const z = E.view.z; let bs = null, bd = Infinity;
    ['t', 'r', 'b', 'l'].forEach(function (s) { const q = R.sidePoint(el, s, 0), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; bs = s; } });
    if (bd <= Math.min(10 / z, Math.max(4 / z, Math.min(el.w, el.h) * 0.3))) return { v: { id: el.id, s: bs }, s: bs, pt: R.sidePoint(el, bs, 0) };
    const q = R.versForme(el, p), cx = el.x + el.w / 2, cy = el.y + el.h / 2;
    if (Math.abs(q.x - cx) < el.w * 0.2 && Math.abs(q.y - cy) < el.h * 0.2) return { v: { id: el.id }, auto: true };
    let x, y;
    if (R.isRound(el) || (el.type === 'shape' && el.shape === 'diamond')) { const c = R.versForme(el, R.edgePoint(el, p, 0)); x = c.x; y = c.y; }
    else {
      x = Math.min(el.x + el.w, Math.max(el.x, q.x)); y = Math.min(el.y + el.h, Math.max(el.y, q.y));
      const g = { l: x - el.x, r: el.x + el.w - x, t: y - el.y, b: el.y + el.h - y }, s = ['l', 'r', 't', 'b'].reduce(function (a, k) { return g[k] < g[a] ? k : a; }, 'l');
      if (s === 't') y = el.y; else if (s === 'b') y = el.y + el.h; else if (s === 'l') x = el.x; else x = el.x + el.w;
      /* presque en face de l'autre bout : pile en face, la flèche reste droite */
      if (autre && !el.rot) {
        const m = 7 / z;
        if ((s === 'l' || s === 'r') && Math.abs(autre.y - y) < m && autre.y > el.y && autre.y < el.y + el.h) y = autre.y;
        if ((s === 't' || s === 'b') && Math.abs(autre.x - x) < m && autre.x > el.x && autre.x < el.x + el.w) x = autre.x;
      }
    }
    const k = function (v) { return Math.round(Math.max(0, Math.min(1, v)) * 1e5) / 1e5; };
    return { v: { id: el.id, ax: k((x - el.x) / el.w), ay: k((y - el.y) / el.h) }, pt: R.versTableau(el, { x: x, y: y }) };
  }
  /* bout de la flèche posé au point : accroché s'il vise une forme ; Alt ou Ctrl : libre, sans aimant */
  function poseBout(d, e, p, autreId, autrePt) {
    const libre = e.altKey || e.ctrlKey || e.metaKey || d.el.measure;
    d.target = libre ? null : targetAt(e, p, d.el.id, autreId);
    d.snap = d.target ? accroche(d.target, p, autrePt) : null;
    return d.snap ? d.snap.v : { x: Math.round(p.x), y: Math.round(p.y) };
  }
  function moveSnapshot() {
    const sel = selected().filter(function (e) { return !e.locked; }), ids = new Set(sel.map(function (e) { return e.id; })), list = [];
    sel.forEach(function (el) { if (el.type !== 'link') list.push({ el: el, x: el.x, y: el.y }); });
    sel.filter(isFrame).forEach(function (fr) {
      E.board.elements.forEach(function (el) {
        if (!ids.has(el.id) && el.type !== 'link' && inside(el, fr)) { ids.add(el.id); list.push({ el: el, x: el.x, y: el.y }); }
      });
    });
    const moving = new Set(list.map(function (o) { return o.el.id; })), frames = sel.filter(isFrame);
    const inF = function (q) { return frames.some(function (f) { return q.x >= f.x && q.x <= f.x + f.w && q.y >= f.y && q.y <= f.y + f.h; }); };
    E.board.elements.forEach(function (el) {
      if (el.type !== 'link') return;
      if (!E.sel.has(el.id)) {
        const ends = [el.from, el.to], free = ends.filter(function (v) { return v && v.id == null; }).concat(el.via || []);
        const att = ends.filter(function (v) { return v && v.id != null; });
        if (!att.every(function (v) { return moving.has(v.id); })) return;
        if (!free.every(inF)) return;
        if (!att.length && !free.length) return;
      }
      const o = { el: el }; let any = false;
      if (el.from && el.from.id == null) { o.from = { x: el.from.x, y: el.from.y }; any = true; }
      if (el.to && el.to.id == null) { o.to = { x: el.to.x, y: el.to.y }; any = true; }
      if (el.via && el.via.length) { o.via = el.via.map(function (p) { return { x: p.x, y: p.y }; }); any = true; }
      if (any) list.push(o);
    });
    return list;
  }

  function onDown(e) {
    if (!E.board) return;
    if (E.editing) commitText();
    closeFlyout(); hideTip();
    { const g = window.getSelection && window.getSelection(); if (g && !g.isCollapsed) g.removeAllRanges(); } /* un clic sur le tableau oublie le texte surligné ailleurs */
    if (e.button === 0 && E.tool === 'select' && e.target.closest && e.target.closest('.el-url')) return;
    try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
    const p = wpt(e);
    if (e.button === 1 || (e.button === 0 && (E.space || E.tool === 'hand'))) {
      e.preventDefault();
      E.drag = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: E.view.x, vy: E.view.y };
      svg.classList.add('panning');
      return;
    }
    if (e.button !== 0) return;
    if (E.tool === 'wall') { wallClick(e, p); return; }
    const cvb = e.target.closest && e.target.closest('[data-cv]');
    if (cvb && estCV()) { AL.CV.act(cvb.dataset.cv); return; }
    const hd = e.target.closest && e.target.closest('[data-handle]');
    if (hd) { startHandle(hd.dataset.handle, p); return; }
    const hit = hitAt(e), t = E.tool;
    if (t === 'select') {
      if (hit) {
        if (e.shiftKey || e.ctrlKey || e.metaKey) { toggleSel(hit); renderOverlay(); E.renderProps(); return; }
        const already = E.sel.has(hit.id);
        if (!already) selectIds([hit.id]);
        if (hit.type === 'link' && E.sel.size === 1 && !hit.locked && !E.readonly && !hit.measure && ((hit.from && hit.from.id != null) || (hit.to && hit.to.id != null))) { E.drag = { mode: 'corps', el: hit, start: p, hitId: hit.id, already: already }; renderOverlay(); return; }
        const orig = moveSnapshot(); addHosted(orig); addRiders(orig);
        E.drag = { mode: 'move', start: p, moved: false, orig: orig, anchor: orig.find(function (o) { return o.el.type !== 'link'; }), hitId: hit.id, already: already };
      } else {
        if (!e.shiftKey && E.sel.size) { E.sel = new Set(); E.renderProps(); }
        E.drag = { mode: 'marquee', start: p, cur: p, base: new Set(E.sel) };
      }
      renderOverlay();
      return;
    }
    if (t === 'link') {
      const tg = E.topt && E.topt.measure ? null : targetAt(e, p, null);
      const from = tg && !e.altKey && !e.ctrlKey && !e.metaKey ? accroche(tg, p).v : { x: Math.round(p.x), y: Math.round(p.y) };
      E.hover = null;
      E.drag = { mode: 'link', start: p, el: newLink(from, { x: p.x, y: p.y }), added: false, fromId: from.id };
      return;
    }
    if (t === 'text' || t === 'note') { E.drag = { mode: 'click', start: p }; return; }
    E.drag = { mode: 'create', start: p, el: null };
  }
  function newLink(from, to) {
    const o = E.topt || {};
    const el = AL.mk.link(from, to, { route: o.route || 'elbow' });
    if (o.arrowEnd === false) el.arrowEnd = false;
    if (o.arrowStart) el.arrowStart = true;
    if (o.flow) AL.applyFlow(el, o.flow);
    if (o.measure) { el.measure = true; el.route = 'straight'; el.arrowStart = true; el.arrowEnd = true; el.color = o.color || '#1F2937'; el.width = 1.5; el.fs = 15; }
    return el;
  }
  /* cadre commun d'une sélection de plusieurs objets (rot : on peut la tourner) */
  function groupBox(sel) {
    if (E.readonly || E.tool !== 'select' || sel.length < 2 || !sel.some(function (e) { return e.type !== 'link'; }) || sel.some(function (e) { return e.locked; })) return null;
    const map = mapEls(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    sel.forEach(function (e) { const b = R.elBounds(e, map); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
    if (!(x1 > x0) || !(y1 > y0)) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, rot: !sel.some(function (e) { return isFrame(e) || (e.type === 'widget' && e.kind === 'vsm-timeline'); }) };
  }
  /* état de départ de chaque objet, pour tourner ou agrandir la sélection d'un seul geste */
  function groupStart(sel) {
    return sel.map(function (el) {
      const o = { el: el };
      if (el.type === 'link') { ['from', 'to'].forEach(function (k) { if (el[k] && el[k].id == null && isFinite(el[k].x)) o[k] = { x: el[k].x, y: el[k].y }; }); if (el.via) o.via = el.via.map(function (q) { return { x: q.x, y: q.y }; }); }
      else { o.x = el.x; o.y = el.y; o.w = el.w; o.h = el.h; o.rot = el.rot || 0; o.fs = {}; ['fs', 'tfs', 'hfs', 'isz'].forEach(function (f) { if (typeof el[f] === 'number') o.fs[f] = el[f]; }); }
      return o;
    });
  }
  function groupPts(o, fn) {
    const el = o.el;
    ['from', 'to'].forEach(function (k) { if (o[k]) el[k] = fn(o[k]); });
    if (o.via) el.via = o.via.map(fn);
  }
  function groupRotate(d, ang) {
    const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), cx = d.c.x, cy = d.c.y;
    const rp = function (q) { const dx = q.x - cx, dy = q.y - cy; return { x: Math.round(cx + dx * c - dy * s), y: Math.round(cy + dx * s + dy * c) }; };
    d.items.forEach(function (o) {
      const el = o.el;
      if (el.type === 'link') { groupPts(o, rp); return; }
      const q = rp({ x: o.x + o.w / 2, y: o.y + o.h / 2 });
      el.x = Math.round(q.x - o.w / 2); el.y = Math.round(q.y - o.h / 2);
      const r = ((Math.round(o.rot + ang) % 360) + 360) % 360; if (r) el.rot = r; else delete el.rot;
    });
  }
  function groupScale(d, k) {
    const ax = d.anchor.x, ay = d.anchor.y, sp = function (q) { return { x: Math.round(ax + (q.x - ax) * k), y: Math.round(ay + (q.y - ay) * k) }; };
    d.items.forEach(function (o) {
      const el = o.el;
      if (el.type === 'link') { groupPts(o, sp); return; }
      const q = sp({ x: o.x + o.w / 2, y: o.y + o.h / 2 });
      let w = o.w * k, h = o.h * k;
      /* murs : la longueur suit, l'épaisseur reste */
      if (isPlan(el, AL.PLAN_WALL)) { const T = Math.min(o.w, o.h); if (o.w >= o.h) { w = (o.w - T) * k + T; h = T; } else { h = (o.h - T) * k + T; w = T; } }
      el.w = Math.max(4, Math.round(w)); el.h = Math.max(4, Math.round(h));
      el.x = Math.round(q.x - el.w / 2); el.y = Math.round(q.y - el.h / 2);
      Object.keys(o.fs).forEach(function (f) { el[f] = Math.max(6, Math.round(o.fs[f] * k * 2) / 2); });
    });
  }
  function startHandle(k, p) {
    if (E.readonly) return;
    const sel = selected();
    if (k.indexOf('g-') === 0) {
      const gb = groupBox(sel); if (!gb) return;
      const c = { x: gb.x + gb.w / 2, y: gb.y + gb.h / 2 };
      if (k === 'g-rot') { if (gb.rot) E.drag = { mode: 'grot', gb: gb, c: c, a0: Math.atan2(p.y - c.y, p.x - c.x), ang: 0, items: groupStart(sel), moved: false }; return; }
      const h = k.slice(2), anchor = { x: h.indexOf('w') >= 0 ? gb.x + gb.w : gb.x, y: h.indexOf('n') >= 0 ? gb.y + gb.h : gb.y };
      E.drag = { mode: 'gscale', gb: gb, anchor: anchor, d0: Math.max(1, Math.hypot(p.x - anchor.x, p.y - anchor.y)), items: groupStart(sel), moved: false };
      return;
    }
    if (sel.length !== 1) return;
    const el = sel[0];
    if (el.type === 'link') {
      const g = R.linkGeom(el, mapEls()), n = g.pts.length;
      if (k === 'from' || k === 'to') {
        const other = k === 'from' ? el.to : el.from, b = k === 'from' ? g.pts[0] : g.pts[n - 1];
        E.drag = { mode: 'linkend', el: el, end: k, start: p, off: { x: p.x - b.x, y: p.y - b.y }, other: other && other.id, autre: k === 'from' ? g.pts[n - 1] : g.pts[0], via: el.via ? el.via.map(function (q) { return { x: q.x, y: q.y }; }) : null, cote: k === 'from' ? g.sa : g.sb, moved: false };
        return;
      }
      if (k.indexOf('seg-') === 0) {
        let i = +k.slice(4); if (i > n - 2) return;
        let q = g.pts.map(function (o) { return { x: o.x, y: o.y }; });
        const a = q[i], b = q[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, st = Math.min(24, l / 4), u = { x: (b.x - a.x) / l * st, y: (b.y - a.y) / l * st }, horiz = Math.abs(a.y - b.y) < 0.5;
        /* premier ou dernier tronçon : le bout reste accroché, un décrochement se crée */
        const dernier = i === n - 2;
        if (dernier) { const c = { x: b.x - u.x, y: b.y - u.y }; q.splice(i + 1, 0, c, { x: c.x, y: c.y }); }
        if (i === 0) { const c = { x: a.x + u.x, y: a.y + u.y }; q.splice(1, 0, c, { x: c.x, y: c.y }); i = 2; }
        /* le tronçon voisin d'une forme reste devant elle : la flèche ne rentre pas dedans */
        const lim = [], m = q.length, dv = function (a, b) { return horiz ? Math.sign(b.y - a.y) : Math.sign(b.x - a.x); };
        if (i === 1 && el.from && el.from.id != null) lim.push([horiz ? q[0].y : q[0].x, dv(q[0], q[1])]);
        if (i === m - 3 && el.to && el.to.id != null) lim.push([horiz ? q[m - 1].y : q[m - 1].x, dv(q[m - 1], q[m - 2])]);
        E.drag = { mode: 'seg', el: el, i: i, base: q, horiz: horiz, lim: lim, sa: g.sa, sb: g.sb, start: p, moved: false }; return;
      }
      if (k.indexOf('add-') === 0) { E.drag = { mode: 'via', el: el, j: +k.slice(4), ajout: true, start: p, moved: false }; return; }
      if (k.indexOf('via-') === 0) { E.drag = { mode: 'via', el: el, j: +k.slice(4), start: p, moved: false }; return; }
      return;
    }
    if (k.indexOf('c-') === 0) {
      E.drag = { mode: 'link', start: p, el: newLink({ id: el.id, s: k.slice(2) }, { x: p.x, y: p.y }), added: false, fromId: el.id, fromHandle: true };
      return;
    }
    if (k === 'rot') { const c = { x: el.x + el.w / 2, y: el.y + el.h / 2 }; E.drag = { mode: 'rotate', el: el, c: c, a0: Math.atan2(p.y - c.y, p.x - c.x), r0: el.rot || 0, moved: false }; return; }
    const fsb = {};
    if (k.length === 2 && !isFrame(el) && el.type !== 'image') {
      ['fs', 'tfs', 'hfs', 'isz'].forEach(function (f) { if (typeof el[f] === 'number') fsb[f] = el[f]; });
      if (fsb.fs == null) fsb.fs = el.type === 'widget' ? (el.kind === 'legend' ? 14 : 13) : el.type === 'shape' ? 16 : 13;
    }
    E.drag = { mode: 'resize', h: k, el: el, o: { x: el.x, y: el.y, w: el.w, h: el.h }, fsb: fsb, start: p, moved: false };
  }

  /* Tracé rangé après le geste : tronçons alignés réunis ; point ramené sur la ligne droite : retiré */
  function nettoieVia(d) {
    const el = d.el; if (!el.via) return;
    if (el.route === 'elbow') { const g = R.linkGeom(el, mapEls()), q = R.simplify([g.pts[0]].concat(el.via, [g.pts[g.pts.length - 1]])).slice(1, -1); if (q.length) el.via = q.map(function (o) { return { x: Math.round(o.x), y: Math.round(o.y) }; }); else delete el.via; }
    else if (d.mode === 'via') {
      const g = R.linkGeom(el, mapEls()), K = g.knots; if (!K) return;
      const a = K[d.j], b = K[d.j + 1], c = K[d.j + 2], l = Math.hypot(c.x - a.x, c.y - a.y);
      const t = l ? Math.max(0, Math.min(1, ((b.x - a.x) * (c.x - a.x) + (b.y - a.y) * (c.y - a.y)) / l / l)) : 0;
      if (Math.hypot(a.x + (c.x - a.x) * t - b.x, a.y + (c.y - a.y) * t - b.y) * E.view.z < 6) { el.via.splice(d.j, 1); if (!el.via.length) delete el.via; }
    }
  }
  /* double-clic sur une flèche : son libellé (les poignées sont redessinées à chaque clic, le navigateur n'envoie donc pas de double-clic) */
  let clicTrait = null;
  function doubleTrait(el, e) {
    const c = clicTrait, t = Date.now(); clicTrait = { id: el.id, t: t, x: e.clientX, y: e.clientY };
    if (!c || c.id !== el.id || t - c.t > 450 || Math.hypot(c.x - e.clientX, c.y - e.clientY) > 6) return;
    clicTrait = null; setTimeout(function () { if (E.get(el.id) === el && !E.editing) E.editText(el); }, 0);
  }
  /* Flèche tirée par son trait : le tronçon ou le point saisi suit, les bouts restent accrochés */
  function priseTrait(el, p) {
    const g = R.linkGeom(el, mapEls()), dist = function (a, b) { const l = (b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y), t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l)) : 0; return Math.hypot(a.x + (b.x - a.x) * t - p.x, a.y + (b.y - a.y) * t - p.y); };
    if (el.route !== 'elbow' && !g.knots) return 'add-0';
    let bi = 0, bd = Infinity; for (let i = 0; i < g.pts.length - 1; i++) { const q = dist(g.pts[i], g.pts[i + 1]); if (q < bd) { bd = q; bi = i; } }
    if (el.route === 'elbow') return 'seg-' + bi;
    const j = el.route === 'curve' ? Math.floor(bi / R.LISSE) : bi, pr = el.via.findIndex(function (q) { return Math.hypot(q.x - p.x, q.y - p.y) * E.view.z < 14; });
    return pr >= 0 ? 'via-' + pr : 'add-' + j;
  }

  function onMove(e) {
    const d = E.drag;
    if (!d) {
      if (E.tool === 'wall' && E.wall && E.board) { E.wall.cur = wallSnap(e, wpt(e)); renderOverlay(); return; }
      if (E.tool === 'link' && E.board && e.target && e.target.closest && e.target.closest('#al-svg')) {
        const p = wpt(e), t = E.topt && E.topt.measure ? null : targetAt(e, p, null), prev = E.hover;
        E.hover = t ? { el: t, a: accroche(t, p) } : null;
        if (prev || t) renderOverlay();
      } else if (E.hover) { E.hover = null; renderOverlay(); }
      const pc = e.target && e.target.closest && e.target.closest('.ov-c'), pk = pc ? pc.getAttribute('data-handle').slice(2) : '';
      if (pk !== (E.plus || '')) { E.plus = pk || null; renderOverlay(); }
      return;
    }
    if (d.mode === 'pan') { E.view.x = d.vx + e.clientX - d.sx; E.view.y = d.vy + e.clientY - d.sy; applyView(); return; }
    const p = wpt(e);
    if (d.mode === 'corps') {
      if (Math.hypot(p.x - d.start.x, p.y - d.start.y) * E.view.z < 4) return;
      if (!E.sel.has(d.el.id) || E.sel.size !== 1) selectIds([d.el.id]);
      E.drag = null; startHandle(priseTrait(d.el, d.start), d.start); if (E.drag) onMove(e);
      return;
    }
    if (d.mode === 'move') {
      if (E.readonly) { if (E.guest && !d.asked && Math.hypot(p.x - d.start.x, p.y - d.start.y) * E.view.z > 6) { d.asked = true; guestAsk(); } return; }
      let dx = p.x - d.start.x, dy = p.y - d.start.y;
      if (!d.moved) { if (Math.hypot(dx, dy) * E.view.z < 3) return; d.moved = true; E.pushHist(); }
      if (E.grid && !e.altKey && d.anchor && !estCV()) { dx = snap(d.anchor.x + dx) - d.anchor.x; dy = snap(d.anchor.y + dy) - d.anchor.y; }
      if (!e.altKey) { const rg = reperes(d, dx, dy); if (rg) { dx = rg.dx; dy = rg.dy; E.guides = rg.g; } } else E.guides = null;
      d.orig.forEach(function (o) {
        const el = o.el;
        if (el.type === 'link') {
          if (o.from) el.from = { x: o.from.x + dx, y: o.from.y + dy };
          if (o.to) el.to = { x: o.to.x + dx, y: o.to.y + dy };
          if (o.via) el.via = o.via.map(function (p) { return { x: p.x + dx, y: p.y + dy }; });
        } else { el.x = o.x + dx; el.y = o.y + dy; }
      });
      E.queueRender(); return;
    }
    if (d.mode === 'marquee') {
      d.cur = p;
      const m = rectOf(d.start, p), map = mapEls(), s = new Set(d.base);
      E.board.elements.forEach(function (el) {
        if (!onLv(el) || isPage(el)) return;
        const b = R.elBounds(el, map);
        if (b.x >= m.x && b.y >= m.y && b.x + b.w <= m.x + m.w && b.y + b.h <= m.y + m.h) s.add(el.id);
      });
      E.sel = expandGroups(s); renderOverlay(); return;
    }
    if (d.mode === 'resize') { doResize(d, p, e.shiftKey); return; }
    if (d.mode === 'grot') {
      if (!d.moved) { d.moved = true; E.pushHist(); }
      let r = (Math.atan2(p.y - d.c.y, p.x - d.c.x) - d.a0) * 180 / Math.PI;
      r = ((r % 360) + 360) % 360;
      if (e.shiftKey) r = Math.round(r / 15) * 15;
      else { const q = Math.round(r / 45) * 45; if (Math.abs(r - q) < 3) r = q; }
      d.ang = Math.round(r) % 360; groupRotate(d, d.ang);
      E.queueRender(); return;
    }
    if (d.mode === 'gscale') {
      const k = Math.max(0.1, Math.min(20, Math.hypot(p.x - d.anchor.x, p.y - d.anchor.y) / d.d0));
      if (!d.moved) { if (Math.abs(k - 1) < 0.01) return; d.moved = true; E.pushHist(); }
      d.k = k; groupScale(d, k);
      E.queueRender(); return;
    }
    if (d.mode === 'rotate') {
      if (!d.moved) { d.moved = true; E.pushHist(); }
      let r = d.r0 + (Math.atan2(p.y - d.c.y, p.x - d.c.x) - d.a0) * 180 / Math.PI;
      r = ((r % 360) + 360) % 360;
      if (e.shiftKey) r = Math.round(r / 15) * 15;
      else { const q = Math.round(r / 45) * 45; if (Math.abs(r - q) < 3) r = q; }
      d.el.rot = Math.round(r) % 360;
      E.queueRender(); return;
    }
    if (d.mode === 'linkend') {
      if (!d.moved) { if (Math.hypot(p.x - d.start.x, p.y - d.start.y) * E.view.z < 3) return; d.moved = true; E.pushHist(); }
      p.x -= d.off.x; p.y -= d.off.y;
      d.el[d.end] = poseBout(d, e, p, d.other, d.autre);
      /* points de passage choisis : gardés ; tracé coudé : gardé tant que la flèche reste sur le même côté */
      if (d.via) { d.el.via = d.via.map(function (q) { return { x: q.x, y: q.y }; }); if (d.el.route === 'elbow' && ((d.snap && d.snap.auto) || R.linkGeom(d.el, mapEls())[d.end === 'from' ? 'sa' : 'sb'] !== d.cote)) delete d.el.via; }
      E.queueRender(); return;
    }
    if (d.mode === 'link') {
      if (!d.added) {
        if (Math.hypot(p.x - d.start.x, p.y - d.start.y) * E.view.z < 6) return;
        E.pushHist(); E.board.elements.push(d.el); d.added = true;
      }
      /* cote : horizontale ou verticale si l'on s'en approche, au centimètre près sur la grille */
      if (d.el.measure && !e.altKey) {
        const f = d.el.from; if (Math.abs(p.y - f.y) * E.view.z < 10) p.y = f.y; else if (Math.abs(p.x - f.x) * E.view.z < 10) p.x = f.x;
        if (E.grid) { p.x = f.x + snap(p.x - f.x); p.y = f.y + snap(p.y - f.y); }
      }
      d.el.to = poseBout(d, e, p, d.fromId, R.linkGeom(d.el, mapEls()).pts[0]);
      E.queueRender(); return;
    }
    if (d.mode === 'seg') {
      if (!d.moved) {
        if (Math.hypot(p.x - d.start.x, p.y - d.start.y) * E.view.z < 2) return;
        d.moved = true; E.pushHist();
        const el = d.el;
        if (el.from && el.from.id != null && !el.from.s && el.from.ax == null && d.sa) el.from = { id: el.from.id, s: d.sa };
        if (el.to && el.to.id != null && !el.to.s && el.to.ax == null && d.sb) el.to = { id: el.to.id, s: d.sb };
      }
      const q = d.base.map(function (o) { return { x: o.x, y: o.y }; });
      const c = d.horiz ? 'y' : 'x'; let v = Math.round(d.base[d.i][c] + p[c] - d.start[c]);
      /* aligné avec un autre tronçon ou un bout, à quelques pixels près : pile dessus */
      if (!e.altKey) { let bd = 6 / E.view.z; d.base.forEach(function (o, i) { if (i === d.i || i === d.i + 1) return; const k = Math.abs(o[c] - (d.base[d.i][c] + p[c] - d.start[c])); if (k < bd) { bd = k; v = o[c]; } }); }
      d.lim.forEach(function (l) { if (l[1] && (v - l[0]) * l[1] < 12) v = l[0] + 12 * l[1]; });
      q[d.i][c] = v; q[d.i + 1][c] = v;
      d.el.via = q.slice(1, -1);
      E.queueRender(); return;
    }
    if (d.mode === 'via') {
      if (!d.moved) { if (Math.hypot(p.x - d.start.x, p.y - d.start.y) * E.view.z < 2) return; d.moved = true; E.pushHist(); if (d.ajout) { d.el.via = d.el.via || []; d.el.via.splice(d.j, 0, { x: p.x, y: p.y }); } }
      const q = { x: Math.round(E.grid && !e.altKey ? snap(p.x) : p.x), y: Math.round(E.grid && !e.altKey ? snap(p.y) : p.y) };
      d.el.via[d.j] = q;
      E.queueRender(); return;
    }
    if (d.mode === 'create') {
      if (!d.el) {
        if (Math.hypot(p.x - d.start.x, p.y - d.start.y) * E.view.z < 5) return;
        E.pushHist();
        d.el = AL.mk.shape(E.tool, d.start.x, d.start.y, 1, 1);
        if (isFrame(d.el)) E.board.elements.unshift(d.el); else E.board.elements.push(d.el);
      }
      const m = rectOf(d.start, p);
      let w = Math.max(8, m.w), h = Math.max(8, m.h);
      if (e.shiftKey) { w = h = Math.max(w, h); }
      d.el.x = Math.round(p.x < d.start.x ? d.start.x - w : d.start.x);
      d.el.y = Math.round(p.y < d.start.y ? d.start.y - h : d.start.y);
      d.el.w = Math.round(w); d.el.h = Math.round(h);
      E.queueRender();
    }
  }
  function doResize(d, p, shift) {
    const el = d.el, o = d.o;
    let dx = p.x - d.start.x, dy = p.y - d.start.y;
    if (!d.moved) { if (Math.hypot(dx, dy) * E.view.z < 2) return; d.moved = true; E.pushHist(); }
    if (el.rot) { const a = -el.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); const rx = dx * c - dy * s, ry = dx * s + dy * c; dx = rx; dy = ry; }
    const k = d.h;
    let w = o.w, h = o.h;
    if (k.indexOf('e') >= 0) w = o.w + dx;
    if (k.indexOf('w') >= 0) w = o.w - dx;
    if (k.indexOf('s') >= 0) h = o.h + dy;
    if (k.indexOf('n') >= 0) h = o.h - dy;
    const ratioLock = shift || el.type === 'icon' || el.type === 'image' || (el.type === 'widget' && (el.kind === 'pdca-wheel' || el.kind === 'swot-center')) || (el.type === 'shape' && el.shape === 'badge');
    if (ratioLock && k.length === 2) { const ratio = o.w / o.h; if (w / h > ratio) w = h * ratio; else h = w / ratio; }
    w = Math.max(12, w); h = Math.max(12, h);
    el.w = Math.round(w); el.h = Math.round(h);
    /* le côté opposé reste en place, même pour un objet tourné (mur vertical, objet incliné) */
    const sx = k.indexOf('e') >= 0 ? 1 : k.indexOf('w') >= 0 ? -1 : 0, sy = k.indexOf('s') >= 0 ? 1 : k.indexOf('n') >= 0 ? -1 : 0;
    const lx = sx * (el.w - o.w) / 2, ly = sy * (el.h - o.h) / 2, ra = (el.rot || 0) * Math.PI / 180;
    const cx = o.x + o.w / 2 + lx * Math.cos(ra) - ly * Math.sin(ra), cy = o.y + o.h / 2 + lx * Math.sin(ra) + ly * Math.cos(ra);
    el.x = Math.round(cx - el.w / 2);
    el.y = Math.round(cy - el.h / 2);
    if (d.fsb) { const ks = Math.sqrt((el.w / o.w) * (el.h / o.h)); Object.keys(d.fsb).forEach(function (f) { el[f] = Math.max(6, Math.round(d.fsb[f] * ks * 2) / 2); }); }
    E.queueRender();
  }
  function onUp(e) {
    const d = E.drag; if (!d) return;
    E.drag = null;
    svg.classList.remove('panning');
    if (d.mode === 'pan') return;
    if (d.mode === 'move') {
      E.guides = null;
      if (d.moved) { selected().forEach(function (el) { if (selected().length <= 3) snapOpening(el); }); poser(selected()); escDansEtage(selected()); E.changed(); E.renderProps(); }
      else if (d.already && !e.shiftKey && E.sel.size > 1) { const h = E.get(d.hitId); if (h && !h.group) selectIds([h.id]); }
      renderOverlay();
      return;
    }
    if (d.mode === 'marquee') { renderOverlay(); E.renderProps(); return; }
    if (d.mode === 'resize') { if (d.moved) { autoFit(d.el, true); E.changed(); E.renderProps(); } return; }
    if (d.mode === 'rotate') { if (d.moved) { E.changed(); E.renderProps(); } else renderOverlay(); return; }
    if (d.mode === 'grot' || d.mode === 'gscale') {
      if (d.moved) { if (d.mode === 'gscale') d.items.forEach(function (o) { if (o.el.type !== 'link') autoFit(o.el, true); }); E.changed(); E.renderProps(); }
      renderOverlay(); return;
    }
    if (d.mode === 'corps') { renderOverlay(); E.renderProps(); doubleTrait(d.el, e); return; }
    if (d.mode === 'linkend' || d.mode === 'seg' || d.mode === 'via') {
      if (d.moved) { nettoieVia(d); E.changed(); E.renderProps(); } else { renderOverlay(); doubleTrait(d.el, e); }
      return;
    }
    if (d.mode === 'link') {
      if (!d.added) { if (d.fromHandle && d.el.from) { const src = E.get(d.fromId); if (src && nouveauRelie(src, d.el.from.s)) return; } renderOverlay(); return; }
      if (d.fromHandle && !e.altKey && d.el.to && d.el.to.id == null && !d.el.measure) {
        const src = E.get(d.fromId);
        if (src && attachable(src)) {
          const at = { x: d.el.to.x, y: d.el.to.y }, side = d.el.from.s;
          E.board.elements = E.board.elements.filter(function (x) { return x !== d.el; });
          const pl = placement(src, side), n = copieForme(pl.mod);
          n.x = Math.round(at.x - n.w / 2); n.y = Math.round(at.y - n.h / 2);
          const tol = 30 / E.view.z, cx = src.x + src.w / 2, cy = src.y + src.h / 2;
          if (Math.abs(at.x - cx) < tol) n.x = Math.round(cx - n.w / 2);
          if (Math.abs(at.y - cy) < tol) n.y = Math.round(cy - n.h / 2);
          const sd = cote(src, n) || side, l = lienVers(src, sd, n, pl.sibs);
          E.board.elements.push(n, l);
          E.lastDir = sd; E.sel = new Set([n.id]); E.changed(); E.renderProps();
          if (n.type === 'shape' && editField(n)) setTimeout(function () { E.editText(n); }, 0);
          return;
        }
      }
      E.sel = new Set([d.el.id]); E.changed(); E.renderProps();
      if (!d.fromHandle) E.setTool('select');
      return;
    }
    if (d.mode === 'create') {
      const tool = E.tool;
      if (!d.el) {
        const el = AL.mk.shape(tool, 0, 0);
        el.x = Math.round(d.start.x - el.w / 2); el.y = Math.round(d.start.y - el.h / 2);
        E.add(el);
      } else { E.sel = new Set([d.el.id]); E.changed(); E.renderProps(); }
      E.setTool('select');
      return;
    }
    if (d.mode === 'click') {
      const tool = E.tool, el = AL.mk.shape(tool, 0, 0);
      if (tool === 'text') { el.text = ''; el.x = Math.round(d.start.x); el.y = Math.round(d.start.y - el.h / 2); }
      else { el.x = Math.round(d.start.x - el.w / 2); el.y = Math.round(d.start.y - el.h / 2); }
      E.add(el); E.setTool('select');
      setTimeout(function () { E.editText(el); }, 0);
    }
  }
  function onDbl(e) {
    if (!E.board) return;
    if (E.readonly) { guestAsk(); return; }
    if (E.tool === 'wall') { finishWall(); return; }
    if (E.editing) return;
    /* pendant un clic, le tableau garde le pointeur : l'élément visé se retrouve sous le curseur */
    const el = hitAt(e) || hitAtPoint(e.clientX, e.clientY);
    if (el) {
      if (el.type === 'image') { if (el.mask) photoChoix(el); return; }
      E.sel = expandGroups(new Set([el.id])); renderOverlay(); E.renderProps();
      E.editText(el);
      return;
    }
    if (E.tool === 'select') {
      const p = wpt(e), t = AL.mk.shape('text', Math.round(p.x), Math.round(p.y - 16));
      t.text = ''; E.add(t); E.editText(t);
    }
  }

  /* ================= Clavier ================= */
  function onKey(e) {
    if (!E.board || !document.body.classList.contains('in-editor')) return;
    const tg = e.target, tag = (tg.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || tg.isContentEditable) return;
    if (document.querySelector('.modal-wrap')) return;
    const k = e.key, mod = e.ctrlKey || e.metaKey, lk = (k || '').toLowerCase();
    if (E.readonly && !(mod && (lk === 'c' || lk === 'a' || k === '+' || k === '-' || k === '=' || k === '0')) && k !== 'Escape' && e.code !== 'Space') {
      if (E.guest && (k === 'Delete' || k === 'Backspace' || (mod && 'vxzyd'.indexOf(lk) >= 0))) { e.preventDefault(); guestAsk(); }
      return;
    }
    if (e.code === 'Space') { if (!E.space) { E.space = true; svg.classList.add('grab'); } e.preventDefault(); return; }
    if (E.tool === 'wall' && E.wall && !mod) {
      const W = E.wall;
      if (/^[0-9]$/.test(k) || ((k === '.' || k === ',') && W.typed.indexOf('.') < 0)) { e.preventDefault(); W.typed += k === ',' ? '.' : k; if (W.pts.length && W.cur) W.cur = Object.assign({}, W.cur, wallSnapKeep(W)); renderOverlay(); return; }
      if (k === 'Backspace') { e.preventDefault(); if (W.typed) W.typed = W.typed.slice(0, -1); else W.pts.pop(); W.ends = null; renderOverlay(); return; }
      if (k === 'Enter') { e.preventDefault(); if (W.typed && W.pts.length && W.cur) { W.pts.push({ x: W.cur.x, y: W.cur.y }); W.typed = ''; renderOverlay(); } else finishWall(); return; }
      if (k === 'Escape') { e.preventDefault(); finishWall(); return; }
    }
    if (mod) {
      const kc = e.code;
      if (e.altKey && e.shiftKey && kc === 'KeyC') { e.preventDefault(); cmAction('copylink'); return; }
      if (e.altKey && kc === 'KeyC') { e.preventDefault(); cmAction('copystyle'); return; }
      if (e.altKey && kc === 'KeyV') { e.preventDefault(); cmAction('pastestyle'); return; }
      if (e.altKey && kc === 'KeyK') { e.preventDefault(); cmAction('url'); return; }
      if (e.shiftKey && kc === 'KeyC') { e.preventDefault(); cmAction('copyimg'); return; }
      if (e.shiftKey && kc === 'KeyL') { e.preventDefault(); cmAction('lock'); return; }
      if (k === 'Backspace') { e.preventDefault(); cmAction('clear'); return; }
      if (lk === 'z') { e.preventDefault(); if (e.shiftKey) E.redo(); else E.undo(); }
      else if (lk === 'y') { e.preventDefault(); E.redo(); }
      else if ((lk === 'c' || lk === 'x') && texteChoisi()) return; /* texte surligné dans la page : copie normale du navigateur */
      else if (lk === 'c') { if (copySel()) AL.toast('Copié'); }
      else if (lk === 'x') { if (copySel()) E.deleteSel(); }
      else if (lk === 'v') { E.pasteKey = Date.now(); setTimeout(function () { if (E.pasteKey) { E.pasteKey = 0; paste(); } }, 150); }
      else if (lk === 'd') { e.preventDefault(); E.duplicate(); }
      else if (lk === 'a') { e.preventDefault(); E.sel = new Set(E.board.elements.filter(function (x) { return onLv(x) && !isPage(x); }).map(function (x) { return x.id; })); renderOverlay(); E.renderProps(); }
      else if (lk === 'g') { e.preventDefault(); if (e.shiftKey) E.ungroup(); else E.group(); }
      else if (lk === 's') { e.preventDefault(); AL.store.flush(); AL.toast('Tableau enregistré'); }
      else if (k === '0' || e.code === 'Digit0' || e.code === 'Numpad0') { e.preventDefault(); setZoom(1); }
      else if (k === '+' || k === '=' || e.code === 'NumpadAdd') { e.preventDefault(); zoomBy(1.2); }
      else if (k === '-' || e.code === 'NumpadSubtract') { e.preventDefault(); zoomBy(1 / 1.2); }
      return;
    }
    if (k === 'PageUp') { e.preventDefault(); if (e.shiftKey) E.zstep(1); else E.zorder(1); return; }
    if (k === 'PageDown') { e.preventDefault(); if (e.shiftKey) E.zstep(-1); else E.zorder(-1); return; }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); E.deleteSel(); return; }
    if (k === 'Escape') { E.sel = new Set(); E.setTool('select'); closeFlyout(); E.closeLib(); renderOverlay(); E.renderProps(); return; }
    if (k && k.indexOf('Arrow') === 0) {
      if (!E.sel.size) return;
      e.preventDefault();
      const s = e.shiftKey ? 10 : 1;
      const dx = k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, dy = k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0;
      E.pushHist('nudge');
      selected().forEach(function (el) { if (el.type !== 'link' && !el.locked) { el.x += dx; el.y += dy; } });
      E.changed(); return;
    }
    if (k === 'Enter' && E.sel.size === 1) { e.preventDefault(); E.editText(selected()[0]); return; }
    if (k === 'Tab' && E.sel.size === 1) { const el = selected()[0]; if (attachable(el) && !el.locked) { e.preventDefault(); if (e.shiftKey) frere(el); else nouveauRelie(el, E.lastDir || 'r'); } return; }
    if (e.shiftKey && e.code === 'Digit1') { E.fit(); return; }
    if (k === '+' || e.code === 'NumpadAdd') { zoomBy(1.2); return; }
    if (k === '-' || e.code === 'NumpadSubtract') { zoomBy(1 / 1.2); return; }
    if (k === '[') { E.zorder(-1); return; }
    if (k === ']') { E.zorder(1); return; }
    /* Plan 2D : raccourcis ajoutés sur des touches libres (mur W, passage P, escalier U, mesure M, cotes I) */
    if (E.board.tool === 'plan' && !(AL.V3 && AL.V3.on)) {
      const PK = { w: 'wall:mur', p: 'ins:ouverture', u: 'ins:escalier', m: 'measure', i: 'cotes' };
      if (PK[lk] && !e.altKey) { e.preventDefault(); E.action(PK[lk]); return; }
    }
    const map = { v: ['select', 'select'], h: ['hand', 'hand'], t: ['text', 'text'], n: ['note', 'note'], r: ['rect', 'shapes'], o: ['ellipse', 'shapes'], d: ['diamond', 'shapes'], f: ['frame', 'frame'] };
    if (map[lk]) { E.setTool(map[lk][0], {}, map[lk][1]); return; }
    if (lk === 'a' || lk === 'c') { E.setTool('link', { route: 'elbow' }, 'links'); return; }
    if (lk === 'l') { E.setTool('link', linkOpt('line'), 'links'); return; }
    if (lk === 'b') { E.toggleLib(); return; }
    if (lk === 'g') { toggleGrid(); }
  }

  /* ================= Édition : copier, coller, supprimer, grouper ================= */
  function texteChoisi() { const g = window.getSelection && window.getSelection(); return !!(g && !g.isCollapsed && String(g).trim()); }
  function copySel() {
    const sel = selected(); if (!sel.length) return false;
    const ids = new Set(sel.map(function (e) { return e.id; }));
    E.board.elements.forEach(function (e) {
      if (e.type === 'link' && e.from && e.to && e.from.id && e.to.id && ids.has(e.from.id) && ids.has(e.to.id)) ids.add(e.id);
    });
    E.clip = JSON.stringify(E.board.elements.filter(function (e) { return ids.has(e.id); }));
    /* dans le presse-papiers : le texte lisible des éléments (leur texte, sinon leur nom), jamais un code interne */
    E.clipText = sel.filter(function (e) { return e.type !== 'link'; }).map(function (e) {
      const t = [e.text, e.text2].filter(function (x) { return x != null && String(x).trim(); }).join('\n');
      return t || typeName(e);
    }).join('\n');
    try { navigator.clipboard.writeText(E.clipText).catch(function () { /* presse-papiers indisponible */ }); } catch (err) { /* idem */ }
    E.pasteN = 0;
    return true;
  }
  /* Collage là où se trouve la souris : dernière position du pointeur sur le tableau (écran), convertie
     au moment du collage (le zoom ou le défilement ont pu changer entre-temps) */
  const ptr = { x: 0, y: 0, dans: false };
  function suivrePtr(e) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.dans = true; }
  function pointCollage() {
    if (!ptr.dans || !svg || (AL.V3 && AL.V3.on)) return null;
    const r = svg.getBoundingClientRect();
    if (ptr.x < r.left || ptr.x > r.right || ptr.y < r.top || ptr.y > r.bottom) return null;
    return { x: (ptr.x - r.left - E.view.x) / E.view.z, y: (ptr.y - r.top - E.view.y) / E.view.z };
  }
  function paste(offset, at) {
    if (!E.clip) return;
    const items = JSON.parse(E.clip);
    E.pasteN++;
    if (offset == null && !at) at = pointCollage();
    let off = offset == null ? 24 * E.pasteN : offset, dy = null;
    if (at) { const b = boundsOf(items.filter(function (e) { return e.type !== 'link'; }).length ? items.filter(function (e) { return e.type !== 'link'; }) : items); off = Math.round(at.x - (b.x + b.w / 2)); dy = Math.round(at.y - (b.y + b.h / 2)); }
    const offY = dy == null ? off : dy, idm = {}, gm = {};
    items.forEach(function (e) { if (e.type === 'icon' && !e.ifit) R.iconFit(e); });
    items.forEach(function (e) { idm[e.id] = AL.uid(); });
    items.forEach(function (e) {
      e.id = idm[e.id]; delete e.lv; delete e.niv;
      if (e.pose) { if (idm[e.pose]) e.pose = idm[e.pose]; else { delete e.pose; delete e.alt; } }
      if (e.group) { gm[e.group] = gm[e.group] || AL.uid(); e.group = gm[e.group]; }
      if (e.type === 'link') {
        ['from', 'to'].forEach(function (k) { const v = e[k]; if (v && v.id != null) { if (idm[v.id]) v.id = idm[v.id]; } else if (v) { v.x += off; v.y += offY; } });
        if (e.via) e.via.forEach(function (p) { p.x += off; p.y += offY; });
      } else { e.x += off; e.y += offY; }
    });
    E.pushHist();
    items.forEach(function (e) { if (isFrame(e)) E.board.elements.unshift(e); else E.board.elements.push(e); });
    if (E.board.tool === 'plan') poser(items.filter(function (e) { return !e.pose; }));
    E.sel = new Set(items.map(function (e) { return e.id; }));
    E.changed(); E.renderProps();
  }
  E.duplicate = function () { const keep = E.clip, kn = E.pasteN; if (copySel()) paste(24); E.clip = keep; E.pasteN = kn; };
  E.deleteSel = function () {
    if (!E.sel.size) return;
    const del = new Set(selected().filter(function (e) { return !e.locked; }).map(function (e) { return e.id; }));
    if (!del.size) return;
    E.pushHist();
    E.board.elements = E.board.elements.filter(function (e) {
      if (del.has(e.id)) return false;
      if (e.type === 'link' && ((e.from && del.has(e.from.id)) || (e.to && del.has(e.to.id)))) return false;
      return true;
    });
    E.sel = new Set(); E.changed(); E.renderProps();
  };
  E.group = function () {
    const sel = selected(); if (sel.length < 2) return;
    E.pushHist(); const g = AL.uid();
    sel.forEach(function (e) { e.group = g; });
    E.changed(); E.renderProps(); 
  };
  E.ungroup = function () {
    const sel = selected().filter(function (e) { return e.group; }); if (!sel.length) return;
    E.pushHist(); sel.forEach(function (e) { delete e.group; });
    E.changed(); E.renderProps();
  };
  E.zorder = function (dir) {
    if (!E.sel.size) return;
    E.pushHist();
    const a = E.board.elements.filter(function (e) { return E.sel.has(e.id); }), b = E.board.elements.filter(function (e) { return !E.sel.has(e.id); });
    E.board.elements = dir > 0 ? b.concat(a) : a.concat(b);
    E.changed();
  };
  E.align = function (how) {
    const sel = selected().filter(function (e) { return e.type !== 'link'; }); if (sel.length < 2) return;
    E.pushHist();
    const minX = Math.min.apply(null, sel.map(function (e) { return e.x; })), maxX = Math.max.apply(null, sel.map(function (e) { return e.x + e.w; }));
    const minY = Math.min.apply(null, sel.map(function (e) { return e.y; })), maxY = Math.max.apply(null, sel.map(function (e) { return e.y + e.h; }));
    if (how === 'l') sel.forEach(function (e) { e.x = minX; });
    else if (how === 'r') sel.forEach(function (e) { e.x = maxX - e.w; });
    else if (how === 'ch') sel.forEach(function (e) { e.x = Math.round((minX + maxX) / 2 - e.w / 2); });
    else if (how === 't') sel.forEach(function (e) { e.y = minY; });
    else if (how === 'b') sel.forEach(function (e) { e.y = maxY - e.h; });
    else if (how === 'cv') sel.forEach(function (e) { e.y = Math.round((minY + maxY) / 2 - e.h / 2); });
    else if (how === 'dh' && sel.length > 2) {
      const s = sel.slice().sort(function (a, b) { return a.x - b.x; }), tot = s.reduce(function (t, e) { return t + e.w; }, 0), gap = (maxX - minX - tot) / (s.length - 1);
      let x = minX; s.forEach(function (e) { e.x = Math.round(x); x += e.w + gap; });
    } else if (how === 'dv' && sel.length > 2) {
      const s = sel.slice().sort(function (a, b) { return a.y - b.y; }), tot = s.reduce(function (t, e) { return t + e.h; }, 0), gap = (maxY - minY - tot) / (s.length - 1);
      let y = minY; s.forEach(function (e) { e.y = Math.round(y); y += e.h + gap; });
    }
    E.changed(); E.renderProps();
  };

  /* ================= Zones (SIPOC, SWOT, PDCA) ================= */
  E.addToZone = function (z, tk) {
    const T = AL.TOOLS[tk || E.board.tool], els = E.board.elements, color = (T.zones && T.zones[z] && T.zones[z][0]) || P.B;
    if (T.zoneKind === 'card') {
      const fr = els.find(function (e) { return isFrame(e) && e.zone === z; });
      const cards = els.filter(function (e) { return e.type === 'shape' && e.shape === 'card' && e.zone === z; });
      if (!fr) {
        const el = AL.mk.shape('card', 0, 0, 220, 64, { accent: color, text: 'Nouvel élément', zone: z, num: z === 'P' ? cards.length + 1 : 0 });
        E.placeNew(el); setTimeout(function () { E.editText(el); }, 0); return;
      }
      let y = fr.y + 92;
      cards.forEach(function (c) { if (inside(c, fr) && c.y + c.h + 14 > y) y = c.y + c.h + 14; });
      const mod = fr.modern ? { stroke: 'none', sw: 0, shadow: true, radius: 14, fill: '#FFFFFF', numColor: fr.accent, align: z === 'P' ? 'left' : 'center' } : {};
      const el = AL.mk.shape('card', fr.x + 14, y, fr.w - 28, 64, Object.assign({ accent: fr.accent || color, text: 'Nouvel élément', zone: z, num: z === 'P' ? cards.length + 1 : 0 }, mod));
      E.pushHist();
      if (y + 64 + 20 > fr.y + fr.h) fr.h = y + 64 + 20 - fr.y;
      els.push(el); E.sel = new Set([el.id]); E.changed(); E.renderProps(); ensureVisible(el);
      setTimeout(function () { E.editText(el); }, 0);
      return;
    }
    const li = els.find(function (e) { return e.type === 'shape' && e.shape === 'list' && e.zone === z; });
    if (!li) {
      const el = AL.mk.shape('list', 0, 0, 420, 100, { zone: z, accent: color, text: 'Nouvel élément', bullet: (tk || E.board.tool) === 'pdca' ? 'check' : 'dot', fs: 16 });
      E.placeNew(el); setTimeout(function () { E.editText(el, true); }, 0); return;
    }
    E.pushHist('zone:' + z);
    li.text = (li.text ? li.text.replace(/\s+$/, '') + '\n' : '') + 'Nouvel élément';
    autoFit(li);
    E.sel = new Set([li.id]); E.changed(); E.renderProps(); ensureVisible(li);
    setTimeout(function () { E.editText(li, true); }, 0);
  };

  /* ================= Modèles ================= */
  function shiftEls(els, dx, dy) {
    els.forEach(function (e) {
      if (e.type === 'link') { ['from', 'to'].forEach(function (k) { if (e[k] && e[k].id == null) { e[k].x += dx; e[k].y += dy; } }); if (e.via) e.via.forEach(function (p) { p.x += dx; p.y += dy; }); }
      else { e.x += dx; e.y += dy; }
    });
  }
  E.askTemplate = function () {
    const T = AL.TOOLS[E.board.tool]; if (!T || !T.template) return;
    const go = function (mode) {
      const els = T.template();
      E.pushHist();
      if (mode === 'replace') E.board.elements = els;
      else {
        const b = R.boardBounds(E.board), tb = R.boardBounds({ elements: els });
        shiftEls(els, b.x + b.w + 240 - tb.x, b.y - tb.y);
        E.board.elements = els.filter(isFrame).concat(E.board.elements, els.filter(function (e) { return !isFrame(e); }));
      }
      E.sel = new Set(); E.changed(); E.renderProps(); E.fit();
    };
    if (!E.board.elements.length) { go('replace'); return; }
    AL.modal({
      title: 'Insérer l’exemple « ' + (T.example || T.name) + ' »',
      body: '<p>Le tableau contient déjà des éléments. Que voulez-vous faire ?</p>',
      buttons: [{ label: 'Annuler', value: null }, { label: 'Remplacer le contenu', value: 'replace', cls: 'danger' }, { label: 'Ajouter à droite', value: 'add', cls: 'primary', submit: true }]
    }).then(function (r) { if (r && r.value) go(r.value); });
  };

  /* ================= Édition du texte sur le tableau ================= */
  function editField(el) {
    if (el.type === 'shape') return el.shape === 'frame' ? 'title' : 'text';
    if (el.type === 'icon' || el.type === 'link') return 'label';
    if (el.type === 'widget' && el.kind === 'smartart') return 'text';
    if (el.type === 'widget') return (el.kind === 'pdca-wheel' || el.kind === 'swot-center' || el.kind === 'vsm-timeline') ? null : 'name';
    return null;
  }
  E.editText = function (el, selectLast) {
    if (E.guest) { guestAsk(); return; }
    if (el.locked || E.readonly) return;
    const f = editField(el); if (!f) return;
    E.editing = { id: el.id, field: f };
    txt.value = el[f] || '';
    const fs = f === 'title' ? (el.fs || 18) : (el.fs || (el.type === 'icon' || el.type === 'link' ? 13 : 16));
    txt.style.fontSize = Math.max(12, fs * E.view.z) + 'px';
    txt.style.fontWeight = (el.bold || f === 'title' || f === 'name') ? '700' : '400';
    txt.style.textAlign = (el.align === 'left' || el.kind === 'smartart' || (el.type === 'shape' && (el.shape === 'list' || el.shape === 'text' || el.shape === 'frame'))) ? 'left' : (el.align === 'right' ? 'right' : 'center');
    txt.style.background = (el.type === 'shape' && el.shape === 'note') ? el.fill : '#ffffff';
    txt.classList.add('on');
    positionText();
    txt.focus();
    if (selectLast) { const v = txt.value, i = v.lastIndexOf('\n') + 1; txt.setSelectionRange(i, v.length); }
    else if (el.kind === 'smartart') { const n = txt.value.length; txt.setSelectionRange(n, n); }
    else txt.select();
  };
  function positionText() {
    const ed = E.editing; if (!ed) return;
    const el = E.get(ed.id); if (!el) return;
    const z = E.view.z, vx = E.view.x, vy = E.view.y;
    let x, y, w, h;
    if (el.type === 'link') { const g = R.linkGeom(el, mapEls()); w = 240; h = 56; x = vx + g.mid.x * z - w / 2; y = vy + g.mid.y * z - h / 2; }
    else if (el.type === 'icon') { x = vx + (el.x - 30) * z; w = (el.w + 60) * z; y = vy + (el.y + el.h) * z - 6; h = 48; }
    else if (ed.field === 'title') { x = vx + el.x * z; y = vy + el.y * z; w = el.w * z; h = Math.max(48, 60 * z); }
    else if (el.type === 'widget' && el.kind === 'smartart') { w = 260; h = Math.max(160, Math.min(el.h * z, 380)); x = vx + el.x * z - w - 12; if (x < 8) x = vx + (el.x + el.w) * z + 12; y = vy + el.y * z; }
    else if (el.type === 'widget') { x = vx + el.x * z; y = vy + el.y * z; w = el.w * z; h = Math.max(40, 46 * z); }
    else { x = vx + el.x * z; y = vy + el.y * z; w = el.w * z; h = el.h * z; }
    w = Math.max(160, w); h = Math.max(40, h);
    txt.style.left = Math.round(x) + 'px'; txt.style.top = Math.round(y) + 'px';
    txt.style.width = Math.round(w) + 'px'; txt.style.height = Math.round(h) + 'px';
    txt.style.fontFamily = el.font ? "'" + String(el.font).replace(/['"]/g, '') + "', " + R.FONT : '';
  }
  function commitText() {
    const ed = E.editing; if (!ed) return;
    E.editing = null;
    txt.classList.remove('on');
    if (!E.board) return;
    const el = E.get(ed.id); if (!el) return;
    const v = txt.value;
    if (el.type === 'shape' && el.shape === 'text' && !v.trim()) {
      E.pushHist();
      E.board.elements = E.board.elements.filter(function (e) { return e.id !== el.id; });
      E.sel.delete(el.id); E.changed(); E.renderProps(); return;
    }
    if ((el[ed.field] || '') !== v) { E.pushHist(); const bas = el.y + el.h; el[ed.field] = v; autoFit(el); if (estCV()) AL.CV.pousse(el, bas); E.changed(); E.renderProps(); }
  }
  E.ajuste = function (el) { autoFit(el); };
  function autoFit(el, afterResize) {
    R.useFont(el);
    try { autoFit0(el, afterResize); } finally { R.useFont(null); }
  }
  function autoFit0(el, afterResize) {
    if (el.type === 'icon') { if (el.ifit && !el.bg) el.h = R.iconFitH(el); return; }
    if (el.type === 'shape') {
      if (el.shape === 'text') { el.h = Math.ceil(R.textHeight(el.text, el.w, el.fs || 18, el.bold, el.pad == null ? 4 : el.pad, el.lh, el.ls, el.caps)); }
      else if (el.shape === 'list') { const h = R.listHeight(el); if (h > el.h || el.cv) el.h = Math.ceil(h); }
      else if (el.cv && el.shape === 'rect') { if (el.text && !afterResize) el.w = Math.max(24, Math.ceil(R.tw(el.text, el.fs || 12, el.bold)) + 22); }
      else if (!afterResize && (el.shape === 'card' || el.shape === 'note' || el.shape === 'rect')) {
        const pad = el.shape === 'note' ? 14 : 10, need = R.textHeight(el.text, el.w - (el.num ? 50 : 8), el.fs || 16, el.bold, pad);
        if (need > el.h) el.h = Math.ceil(need);
      }
    } else if (el.type === 'widget' && el.kind === 'vsm-process') {
      const need = R.processHeader(el.h) + R.processRows(el.data || {}).length * (el.fs || 13) * 1.9 + 4;
      if (need > el.h) el.h = Math.ceil(need);
    } else if (el.type === 'widget' && el.kind === 'vsm-actor') {
      const fs = el.fs || 13, need = Math.min(34, el.h * 0.24) + 8 + (fs + 3) * 1.35 + R.actorRows(el).length * fs * 1.35 + 12;
      if (need > el.h) el.h = Math.ceil(need);
    }
  }

  /* ================= Images et bibliothèque ================= */
  function readImage(file, cb) {
    const isSvg = /svg/.test(file.type) || /\.svg$/i.test(file.name);
    if (!/^image\//.test(file.type) && !isSvg) { AL.toast('Format non pris en charge : ' + file.name, 'error'); return; }
    const fr = new FileReader();
    fr.onload = function () {
      const href = fr.result, img = new Image();
      img.onload = function () {
        let w = img.naturalWidth || 200, h = img.naturalHeight || 200, out = href;
        if (!isSvg && (w > 1400 || h > 1400 || file.size > 700000)) {
          const k = Math.min(1, 1400 / Math.max(w, h)), c = document.createElement('canvas');
          c.width = Math.round(w * k); c.height = Math.round(h * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          out = /png/.test(file.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85);
          w = c.width; h = c.height;
        }
        cb({ href: out, w: w, h: h, name: file.name.replace(/\.[^.]+$/, '') });
      };
      img.onerror = function () { cb({ href: href, w: 200, h: 200, name: file.name.replace(/\.[^.]+$/, '') }); };
      img.src = href;
    };
    fr.readAsDataURL(file);
  }
  function placeImage(img, at) {
    const w = Math.min(img.w || 200, 260), h = Math.round(w * ((img.h || 200) / (img.w || 200)));
    E.placeNew(AL.mk.image(img.href, 0, 0, w, h, img.credit ? { credit: img.credit } : null), at);
  }
  /* Photo découpée (CV) : choisie, déposée ou remplacée sans changer sa forme ni sa place */
  let photoId = '';
  function photoChoix(el) { if (E.readonly) { guestAsk(); return; } if (!el || el.type !== 'image' || el.locked) return; photoId = el.id; fileMode = 'photo'; fileIn.multiple = false; fileIn.click(); fileIn.multiple = true; }
  function photoMise(el, img) { if (!el || E.readonly) return; E.pushHist(); el.href = img.href; el.nw = img.w; el.nh = img.h; el.px = 0.5; el.py = 0.3; el.pz = 1; delete el.ph; E.sel = new Set([el.id]); E.changed(); E.renderProps(); }
  function photoSous(p) { for (let i = E.board.elements.length - 1; i >= 0; i--) { const e = E.board.elements[i]; if (e.type === 'image' && e.mask && !e.locked && p.x >= e.x && p.x <= e.x + e.w && p.y >= e.y && p.y <= e.y + e.h) return e; } return null; }
  function addToLib(img, quiet) {
    AL.store.data.lib.push({ id: AL.uid(), name: img.name || 'Symbole', href: img.href, w: img.w, h: img.h });
    if (quiet) return;
    if (AL.store.flush()) AL.toast('Ajouté à « Mes icônes »');
    if (lib.classList.contains('on')) E.renderLib();
    refreshMine();
  }
  /* ================= Recherche web : icônes intégrées (permanentes), icônes en ligne (Iconify), photos (Openverse), Google Images ================= */
  const WI = AL.WEBICONS || { cats: [['Icônes', []]], body: {}, credit: '' };
  const WEB = { tab: 'icons', cat: WI.cats[0][0], q: '', color: '#0F4C81', seq: 0, items: [] };
  const WEB_COLORS = ['#1F2937', '#0F4C81', '#15803D', '#DC2626', '#FBBF24', '#360617'];
  const WEB_PHOTOS = [['Entrepôt', 'entrepôt'], ['Camion', 'camion'], ['Usine', 'usine'], ['Chariot élévateur', 'chariot élévateur'], ['Palettes', 'palettes'], ['Train', 'train'], ['Atelier', 'atelier'], ['Équipe', 'équipe']];
  const FR_EN = { 'flèche': 'arrow', 'fleche': 'arrow', 'flèches': 'arrow', 'camion': 'truck', 'camions': 'truck', 'chariot': 'forklift', 'chariot élévateur': 'forklift', 'transpalette': 'pallet jack', 'palette': 'pallet', 'palettes': 'pallets', 'entrepôt': 'warehouse', 'entrepot': 'warehouse', 'stock': 'inventory', 'usine': 'factory', 'atelier': 'workshop', 'personne': 'person', 'personnes': 'people', 'équipe': 'team', 'equipe': 'team', 'client': 'customer', 'fournisseur': 'supplier', 'wagon': 'railway wagon', 'voie ferrée': 'railway', 'rail': 'railway', 'avion': 'airplane', 'bateau': 'ship', 'navire': 'ship', 'conteneur': 'container', 'colis': 'package', 'carton': 'box', 'boîte': 'box', 'horloge': 'clock', 'temps': 'time', 'chronomètre': 'stopwatch', 'calendrier': 'calendar', 'dossier': 'folder', 'argent': 'money', 'facture': 'invoice', 'banque': 'bank', 'sécurité': 'safety', 'danger': 'warning', 'attention': 'warning', 'qualité': 'quality', 'contrôle': 'inspection', 'validation': 'check', 'outil': 'tool', 'outils': 'tools', 'clé': 'wrench', 'engrenage': 'gear', 'énergie': 'energy', 'électricité': 'electricity', 'eau': 'water', 'feu': 'fire', 'ordinateur': 'computer', 'téléphone': 'phone', 'courrier': 'mail', 'graphique': 'chart', 'tableau': 'table', 'idée': 'idea', 'ampoule': 'light bulb', 'cible': 'target', 'objectif': 'target', 'étoile': 'star', 'cœur': 'heart', 'coeur': 'heart', 'maison': 'house', 'bâtiment': 'building', 'batiment': 'building', 'bureau': 'office', 'magasin': 'store', 'route': 'road', 'carte': 'map', 'gare': 'train station', 'grue': 'crane', 'casque': 'helmet', 'gants': 'gloves', 'gilet': 'safety vest', 'déchet': 'waste', 'déchets': 'waste', 'recyclage': 'recycle', 'ferraille': 'scrap metal', 'métal': 'metal', 'bois': 'wood', 'livraison': 'delivery', 'expédition': 'shipping', 'réception': 'receiving', 'stockage': 'storage', 'étagère': 'shelf', 'rayonnage': 'shelving', 'convoyeur': 'conveyor', 'code-barres': 'barcode', 'étiquette': 'label', 'flux': 'flow', 'processus': 'process', 'amélioration': 'improvement', 'réunion': 'meeting', 'formation': 'training', 'vélo': 'bicycle', 'voiture': 'car', 'tracteur': 'tractor', 'drapeau': 'flag', 'moins': 'minus', 'croix': 'cross', 'coche': 'check', 'loupe': 'magnifier', 'cadenas': 'lock', 'utilisateur': 'user', 'groupe': 'group', 'poubelle': 'trash', 'imprimante': 'printer', 'pompe': 'pump', 'moteur': 'engine', 'tuyau': 'pipe', 'vanne': 'valve', 'soudure': 'welding' };
  function webQuery(q) { const k = q.trim().toLowerCase(); return FR_EN[k] || k.split(/\s+/).map(function (w) { return FR_EN[w] || w; }).join(' '); }
  function nrm(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function enc(t) { return encodeURIComponent(t); }
  function iconSVG(it, col, size) {
    const h = Math.round(size * it.h / it.w);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + it.w + ' ' + it.h + '" width="' + size + '" height="' + h + '" color="' + col + '">' + it.body.replace(/currentColor/g, col) + '</svg>';
  }
  function svgURL(t) { return 'data:image/svg+xml;charset=utf-8,' + enc(t); }
  /* Corps d'icône reçu d'Internet : refusé s'il contient autre chose que du dessin */
  function safeBody(b) { return typeof b === 'string' && b.length < 40000 && !/<(script|foreignObject|iframe|object|embed|image|use|style|a)\b|\son[a-z]+\s*=|javascript:|href\s*=/i.test(b); }
  function fromSet(set, nm, d) {
    if (!set || (d || 0) > 4) return null;
    const ic = set.icons && set.icons[nm];
    if (ic) return safeBody(ic.body) ? { body: ic.body, w: ic.width || set.width || 16, h: ic.height || set.height || 16 } : null;
    const al = set.aliases && set.aliases[nm]; if (!al) return null;
    const p = fromSet(set, al.parent, (d || 0) + 1); if (!p) return null;
    const t = [];
    if (al.rotate) t.push('rotate(' + (al.rotate % 4) * 90 + ' ' + p.w / 2 + ' ' + p.h / 2 + ')');
    if (al.hFlip) t.push('translate(' + p.w + ' 0) scale(-1 1)');
    if (al.vFlip) t.push('translate(0 ' + p.h + ') scale(1 -1)');
    if (t.length) p.body = '<g transform="' + t.join(' ') + '">' + p.body + '</g>';
    return p;
  }
  function localIcon(n) { return { name: n.replace(/-/g, ' '), body: WI.body[n], w: 24, h: 24, credit: WI.credit }; }
  function localFind(q) {
    const nq = nrm(q), words = (nrm(webQuery(q)) + ' ' + nq).split(/[\s-]+/).filter(function (w) { return w.length > 1; }), seen = {}, out = [];
    WI.cats.forEach(function (c) {
      const cat = nrm(c[0]).indexOf(nq) === 0;
      c[1].forEach(function (n) { if (!seen[n] && (cat || words.some(function (w) { return n.indexOf(w) >= 0; }))) { seen[n] = 1; out.push(localIcon(n)); } });
    });
    return out.slice(0, 80);
  }
  function webHTML() {
    const ic = WEB.tab === 'icons';
    return '<div class="fly-title">Recherche web</div>' +
      '<div class="web-tabs"><button type="button" data-web="tab" data-v="icons"' + (ic ? ' class="on"' : '') + '>Icônes et flèches</button><button type="button" data-web="tab" data-v="photos"' + (ic ? '' : ' class="on"') + '>Photos</button></div>' +
      '<form class="web-form"><input type="search" class="web-q" value="' + R.esc(WEB.q) + '" placeholder="' + (ic ? 'ex. camion, palette, flèche' : 'ex. entrepôt, chariot élévateur') + '" aria-label="Rechercher" maxlength="80"><button type="submit" class="web-go" aria-label="Rechercher">' + AL.ui('search', 16) + '</button></form>' +
      '<div class="web-chips">' + (ic
        ? WI.cats.map(function (c) { return '<button type="button" data-web="cat" data-v="' + R.esc(c[0]) + '"' + (!WEB.q && c[0] === WEB.cat ? ' class="on"' : '') + '>' + R.esc(c[0]) + '</button>'; }).join('')
        : WEB_PHOTOS.map(function (c) { return '<button type="button" data-web="chip" data-v="' + R.esc(c[1]) + '"' + (nrm(WEB.q || WEB_PHOTOS[0][1]) === nrm(c[1]) ? ' class="on"' : '') + '>' + R.esc(c[0]) + '</button>'; }).join('')) + '</div>' +
      (ic ? '<div class="web-cols">' + WEB_COLORS.map(function (c) { return '<button type="button" class="sw' + (c === WEB.color ? ' on' : '') + '" data-web="color" data-v="' + c + '" style="background:' + c + '" aria-label="Couleur ' + c + '"></button>'; }).join('') + '</div>' : '') +
      '<div class="fly-grid web-res"></div>' +
      '<button type="button" class="web-google" data-web="google">' + AL.ui('extLink', 15) + '<span>Chercher sur Google Images</span></button>';
  }
  function thumb(it) { return it.body ? svgURL(iconSVG(it, WEB.color, 40)) : it.ext ? it.ext + '?height=40&color=' + enc(WEB.color) : it.src; }
  function tileHTML(it, i) {
    return '<button class="fly-tile ft-web' + (it.photo ? ' ph' : '') + '" draggable="true" data-kind="web" data-key="' + i + '" title="' + R.esc(it.name) + '"><img src="' + R.esc(thumb(it)) + '" alt="" loading="lazy" draggable="false"></button>';
  }
  function licence(x) { const l = String(x.license || '').toLowerCase(); return l === 'cc0' ? 'CC0' : l === 'pdm' ? 'Domaine public' : 'CC ' + l.toUpperCase() + (x.license_version ? ' ' + x.license_version : ''); }
  function webRender() {
    const box = flyout.querySelector('.web-res'); if (!box) return;
    const my = ++WEB.seq, q = WEB.q.trim();
    if (WEB.tab === 'photos') { webPhotos(box, my, q || WEB_PHOTOS[0][1]); return; }
    let list;
    if (q) list = localFind(q);
    else list = ((WI.cats.filter(function (c) { return c[0] === WEB.cat; })[0] || WI.cats[0])[1]).map(localIcon);
    WEB.items = list;
    box.innerHTML = list.map(tileHTML).join('') + (q ? '<div class="fly-gsec">En ligne</div><div class="web-msg sm web-wait"><span class="spin"></span></div>' : '');
    if (q) webOnline(box, my, q);
  }
  function webOnline(box, my, q) {
    const done = function (html) { const w = box.querySelector('.web-wait'); if (w && my === WEB.seq) w.outerHTML = html; };
    fetch('https://api.iconify.design/search?query=' + enc(webQuery(q)) + '&limit=64').then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (d) {
      const cols = d.collections || {}, by = {};
      const ids = (d.icons || []).filter(function (n) { return /^[a-z0-9-]+:[a-z0-9-]+$/.test(n); });
      ids.forEach(function (n) { const i = n.indexOf(':'); (by[n.slice(0, i)] = by[n.slice(0, i)] || []).push(n.slice(i + 1)); });
      const pre = Object.keys(by);
      return Promise.all(pre.map(function (p) {
        return fetch('https://api.iconify.design/' + p + '.json?icons=' + by[p].join(',')).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      })).then(function (sets) {
        const data = {}; sets.forEach(function (x, i) { data[pre[i]] = x; });
        return ids.map(function (n) {
          const i = n.indexOf(':'), p = n.slice(0, i), nm = n.slice(i + 1), c = cols[p] || {};
          const credit = (c.name || p) + (c.license && c.license.title ? ' — ' + c.license.title : ''), ic = fromSet(data[p], nm);
          return ic ? { name: nm.replace(/-/g, ' '), body: ic.body, w: ic.w, h: ic.h, credit: credit } : { name: nm.replace(/-/g, ' '), ext: 'https://api.iconify.design/' + p + '/' + nm + '.svg', credit: credit };
        });
      });
    }).then(function (list) {
      if (my !== WEB.seq) return;
      const start = WEB.items.length; WEB.items = WEB.items.concat(list);
      done(list.length ? list.map(function (it, i) { return tileHTML(it, start + i); }).join('') : '<div class="web-msg sm">Aucun résultat en ligne</div>');
    }, function () { done('<div class="web-msg sm">Recherche en ligne indisponible</div>'); });
  }
  function webPhotos(box, my, q) {
    box.innerHTML = '<div class="web-msg"><span class="spin"></span></div>';
    fetch('https://api.openverse.org/v1/images/?q=' + enc(webQuery(q)) + '&page_size=40&mature=false').then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (d) {
      if (my !== WEB.seq) return;
      WEB.items = (d.results || []).filter(function (x) { return /^https:\/\//.test(x.thumbnail || x.url || ''); })
        .map(function (x) { return { photo: true, src: x.thumbnail || x.url, name: x.title || '', credit: (x.creator ? x.creator + ' — ' : '') + licence(x) + (x.foreign_landing_url ? ' — ' + x.foreign_landing_url : '') }; });
      box.innerHTML = WEB.items.length ? WEB.items.map(tileHTML).join('') : '<div class="web-msg">Aucun résultat</div>';
    }, function () { if (my === WEB.seq) box.innerHTML = '<div class="web-msg">Recherche indisponible</div>'; });
  }
  function chipsOn(b) { flyout.querySelectorAll('.web-chips button').forEach(function (x) { x.classList.toggle('on', x === b); }); }
  function onWebAct(b) {
    const a = b.dataset.web, inp = flyout.querySelector('.web-q');
    if (a === 'tab') { if (WEB.tab === b.dataset.v) return; WEB.tab = b.dataset.v; WEB.q = ''; flyout.innerHTML = webHTML(); webRender(); }
    else if (a === 'cat') { WEB.cat = b.dataset.v; WEB.q = ''; if (inp) inp.value = ''; chipsOn(b); webRender(); }
    else if (a === 'chip') { WEB.q = b.dataset.v; if (inp) inp.value = WEB.q; chipsOn(b); webRender(); }
    else if (a === 'color') {
      WEB.color = b.dataset.v;
      flyout.querySelectorAll('[data-web="color"]').forEach(function (x) { x.classList.toggle('on', x === b); });
      flyout.querySelectorAll('.ft-web').forEach(function (t) { const it = WEB.items[+t.dataset.key], im = t.querySelector('img'); if (it && im && !it.photo) im.src = thumb(it); });
    }
    else if (a === 'google') { window.open('https://www.google.com/search?tbm=isch&q=' + enc((inp && inp.value.trim()) || WEB.q || WEB.cat), '_blank', 'noopener'); }
  }
  function webSubmit(form) {
    WEB.q = form.querySelector('.web-q').value.trim().slice(0, 80);
    if (WEB.tab === 'icons') chipsOn(WEB.q ? null : flyout.querySelector('[data-web="cat"][data-v="' + CSS.escape(WEB.cat) + '"]'));
    else chipsOn(null);
    webRender();
  }
  function svgRatio(t) { const m = /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(t); return m && +m[1] > 0 ? +m[2] / +m[1] : 1; }
  function fetchImage(src, cb, fail) {
    fetch(src).then(function (r) { if (!r.ok) throw new Error(); return r.blob(); }).then(function (bl) {
      const type = bl.type && /^image\//.test(bl.type) ? bl.type : 'image/jpeg';
      readImage(new File([bl], 'image', { type: type }), cb);
    }).catch(fail);
  }
  function placeExternal(src, at, credit) {
    const img = new Image();
    img.onload = function () { placeImage({ href: src, w: img.naturalWidth, h: img.naturalHeight, credit: credit }, at); };
    img.onerror = function () { AL.toast('Image inaccessible', 'error'); };
    img.src = src;
  }
  /* Icône : dessinée à partir de son tracé, sans téléchargement ; photo : copiée dans le tableau si possible */
  function placeWeb(it, at) {
    if (!it) return;
    if (it.body) { const h = Math.round(96 * it.h / it.w); placeImage({ href: svgURL(iconSVG(it, WEB.color, 96)), w: 96, h: h, credit: it.credit }, at); return; }
    if (it.ext) { placeImage({ href: it.ext + '?color=' + enc(WEB.color), w: 96, h: 96, credit: it.credit }, at); return; }
    fetchImage(it.src, function (img) { img.credit = it.credit; placeImage(img, at); }, function () { placeExternal(it.src, at, it.credit); });
  }
  function placeRemote(src, at) {
    if (/^data:image\//.test(src)) { placeExternal(src, at); return; }
    fetchImage(src, function (img) { placeImage(img, at); }, function () { placeExternal(src, at); });
  }
  function imgFromTransfer(dt) {
    const html = dt.getData('text/html'), uri = dt.getData('text/uri-list'), txt = dt.getData('text/plain');
    let src = '';
    if (html) { const m = /<img[^>]+src=["']([^"']+)["']/i.exec(html); if (m) src = m[1].replace(/&amp;/g, '&'); }
    if (!src && uri) src = (uri.split(/\r?\n/).filter(function (l) { return l && l.charAt(0) !== '#'; })[0]) || '';
    if (!src && /^(https:\/\/\S+\.(png|jpe?g|gif|webp|svg)(\?\S*)?|data:image\/)/i.test(txt || '')) src = txt;
    return /^(https:\/\/|data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml)[;,])/i.test(src) ? src : '';
  }
  function insertModel(t) {
    const T = AL.TOOLS[t]; if (!T || !T.template) return;
    const els = T.template(); if (!els.length) return;
    closeFlyout();
    E.pushHist();
    const tb = R.boardBounds({ elements: els });
    if (E.board.elements.length) { const b = R.boardBounds(E.board); shiftEls(els, b.x + b.w + 240 - tb.x, b.y - tb.y); }
    E.board.elements = els.filter(isFrame).concat(E.board.elements, els.filter(function (e) { return !isFrame(e); }));
    E.sel = new Set(); E.changed(); E.renderProps(); E.fit();
    AL.toast('Modèle « ' + T.full + ' » ajouté');
  }
  /* même texte que celui mis au presse-papiers par Copier ? Windows change les retours à la ligne en \r\n
     (et certains logiciels les espaces) : sans cette mise à plat, plusieurs objets copiés revenaient en post-it */
  function plat(s) { return String(s || '').replace(/\r\n?/g, '\n').replace(/[\u00A0\u202F]/g, ' ').replace(/[ \t]+\n/g, '\n').trim(); }
  function notreCopie(txt) { return !!E.clip && plat(txt) === plat(E.clipText); }
  function onPaste(e) {
    E.pasteKey = 0;
    if (!E.board || !document.body.classList.contains('in-editor') || E.editing) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (document.querySelector('#al-modal-root .modal-wrap')) return;
    const cd = e.clipboardData, txt = cd ? cd.getData('text/plain') : '';
    e.preventDefault();
    if (E.clip && (!cd || notreCopie(txt))) { paste(); return; }
    if (!E.readonly && cd) {
      /* Miro et tableaux (Excel copie aussi une image du tableau : le tableau passe avant) */
      const html = cd.getData('text/html') || '';
      if (AL.coller && (html.indexOf('miro-data-v1') >= 0 || /<table[\s>]/i.test(html))) { const r = AL.coller(cd); if (r) { pasteImport(r); return; } }
      const f = Array.from(cd.items || []).filter(function (i) { return i.kind === 'file' && /^image\//.test(i.type); })[0];
      const ici = pointCollage();
      if (f) { readImage(f.getAsFile(), function (img) { placeImage(img, ici); }); return; }
      const src = imgFromTransfer(cd);
      if (src) { placeRemote(src, ici); return; }
      if (AL.coller && !notreCopie(txt)) { const r = AL.coller(cd); if (r) { pasteImport(r); return; } }
    }
    if (E.clip) paste();
  }
  function pasteImport(r) {
    insertElements(r.els, pointCollage());
    const n = r.els.filter(function (e) { return e.type !== 'link'; }).length, l = r.els.length - n;
    AL.toast(r.label === 'Miro' ? 'Collé depuis Miro : ' + n + ' objet' + (n > 1 ? 's' : '') + (l ? ', ' + l + ' connecteur' + (l > 1 ? 's' : '') : '')
      : r.label === 'tableau' ? 'Tableau collé' : r.label === 'SVG' ? 'Image SVG collée' : n > 1 ? n + ' post-it créés' : 'Texte collé');
  }
  function onDrop(e) {
    e.preventDefault();
    if (!E.board || E.readonly) { guestAsk(); return; }
    const p = wpt(e), files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length && Array.from(files).some(function (f) { return /\.(glb|gltf|obj|stl|zip)$/i.test(f.name); }) && AL.TOOLS[E.board.tool] && AL.TOOLS[E.board.tool].metric) { import3D(Array.from(files), p); return; }
    if (files && files.length === 1 && /^image\//.test(files[0].type)) { const c = photoSous(p); if (c) { readImage(files[0], function (img) { photoMise(c, img); }); return; } }
    if (files && files.length) { Array.from(files).forEach(function (f, i) { readImage(f, function (img) { placeImage(img, { x: p.x + i * 30, y: p.y + i * 30 }); }); }); return; }
    const data = e.dataTransfer && e.dataTransfer.getData('text/plain');
    if (data && data.indexOf('al:') === 0) { const parts = data.split(':'); placeLibItem({ kind: parts[1], key: parts.slice(2).join(':') }, p); return; }
    const src = e.dataTransfer && imgFromTransfer(e.dataTransfer);
    if (src) placeRemote(src, p);
  }

  /* Drapeaux du monde arrivés (fichier chargé à la demande) : tableau, bibliothèque et menu mis à jour */
  E.afterFlags = function () {
    if (!E.board) return;
    E.render();
    /* la recherche commencée pendant le chargement est gardée */
    const garde = function (box, refait) {
      const i = box.querySelector('input[type="search"]'), q = i ? i.value : '', f = i && document.activeElement === i; refait();
      const n = box.querySelector('input[type="search"]'); if (!n) return; if (q) { n.value = q; n.dispatchEvent(new Event('input', { bubbles: true })); } if (f) n.focus();
    };
    if (lib.classList.contains('on')) garde(lib, E.renderLib);
    const nom = flyout.dataset.name;
    if (flyout.classList.contains('on') && /^(flags|transport|sites)$/.test(nom)) garde(flyout, function () { flyout.innerHTML = gridHTML(nom); const b = toolbar.querySelector('[data-k="' + nom + '"]'); if (b) placeFlyout(b); });
  };
  E.toggleLib = function () { if (lib.classList.contains('on')) E.closeLib(); else E.openLib(); };
  E.openLib = function () {
    E.renderLib(); lib.classList.add('on');
    const b = toolbar.querySelector('[data-k="library"]'); if (b) b.classList.add('on');
  };
  E.closeLib = function () {
    if (!lib) return;
    lib.classList.remove('on');
    const b = toolbar && toolbar.querySelector('[data-k="library"]'); if (b) b.classList.remove('on');
  };
  const SHAPE_ITEMS = [['rect', 'Rectangle', 'rect'], ['roundrect', 'Arrondi', 'roundrect'], ['ellipse', 'Ovale', 'ellipse'], ['diamond', 'Losange', 'diamond'], ['triangle', 'Triangle', 'triangle'], ['hexagon', 'Hexagone', 'hexagon'], ['parallelogram', 'Parallélogramme', 'parallelogram'], ['blockarrow', 'Flèche pleine', 'arrowR'], ['note', 'Post-it', 'note'], ['text', 'Texte', 'text'], ['card', 'Carte', 'card'], ['list', 'Liste à puces', 'list'], ['badge', 'Pastille', 'badge'], ['databox', 'Boîte de données', 'databox'], ['frame', 'Zone', 'frame']];
  function libItem(kind, key, name, ico, del) {
    return '<button class="lib-item" draggable="true" data-kind="' + kind + '" data-key="' + R.esc(key) + '" data-name="' + R.esc(name.toLowerCase()) + '" title="' + R.esc(name) + '"><span class="li-ico">' + ico + '</span><span class="li-name">' + R.esc(name) + '</span>' +
      (del ? '<span class="li-del" data-lib="del" data-id="' + R.esc(key) + '" title="Retirer de ma bibliothèque">' + AL.ui('close', 12) + '</span>' : '') + '</button>';
  }
  function libSec(t, items) { return '<div class="lib-sec"><div class="lib-sec-t">' + t + '</div><div class="lib-grid">' + items.join('') + '</div></div>'; }
  E.renderLib = function () {
    const T = AL.TOOLS[E.board.tool];
    if (T.libCats.indexOf('drapeaux') >= 0) AL.needFlags();
    AL.needPlus();
    let h = '<div class="lib-head"><span>' + AL.ui('library', 18) + ' Bibliothèque · ' + R.esc(T.name) + '</span><button class="icon-btn" data-lib="close" aria-label="Fermer">' + AL.ui('close', 16) + '</button></div>';
    h += '<label class="lib-search">' + AL.ui('search', 16) + '<input type="search" placeholder="Rechercher un symbole…" aria-label="Rechercher un symbole"></label><div class="lib-body">';
    if (T.libWidgets && T.libWidgets.length) h += libSec('Éléments ' + T.name, T.libWidgets.map(function (w) { return libItem('widget', w.key, w.name, w.ui ? AL.ui(w.ui, 26) : AL.icon(w.icon, 34)); }));
    if (T.flows && T.flows.length) h += libSec('Flux', T.flows.map(function (k) { return libItem('flow', k, AL.FLOWS[k].label, flowIcon(k, 34)); }));
    T.libCats.forEach(function (c) {
      if (c === 'picto') { h += libSec(AL.CATS.picto, AL.PICTOS.map(function (p) { return libItem('ui', p[0], p[1], AL.ui(p[0], 28)); })); return; }
      const list = Object.values(AL.ICONS).filter(function (i) { return i.cat === c; });
      if (list.length) h += libSec(AL.CATS[c] + ' <small>' + list.length + '</small>', list.map(function (i) { return libItem('icon', i.key, i.name, AL.icon(i.key, 36)); }));
    });
    h += libSec('Emojis <small>' + AL.EMOJIS.length + '</small>', AL.EMOJIS.map(function (m) { return libItem('emoji', m.c, m.n, '<span class="li-emo">' + m.c + '</span>'); }));
    h += libSec('Formes', SHAPE_ITEMS.map(function (s) { return libItem('shape', s[0], s[1], AL.ui(s[2], 24)); }));
    const ul = AL.store.data.lib || [];
    h += '<div class="lib-sec" data-user="1"><div class="lib-sec-t">Mes icônes <button class="mini-btn" data-lib="import">' + AL.ui('upload', 14) + ' Importer</button></div>' +
      (ul.length ? '<div class="lib-grid">' + ul.map(function (u) { return libItem('user', u.id, u.name, '<img src="' + u.href + '" alt="">', true); }).join('') + '</div>'
        : '') + '</div>';
    const sn = AL.store.data.snips || [];
    if (sn.length) h += '<div class="lib-sec" data-user="1"><div class="lib-sec-t">Mes modèles <small>' + sn.length + '</small></div><div class="lib-grid">' + sn.map(function (x) { return libItem('snip', x.id, x.name, '<img src="' + snipThumb(x) + '" alt="">', true); }).join('') + '</div></div>';
    h += '</div>';
    lib.innerHTML = h;
  };
  function onLibClick(e) {
    const a = e.target.closest('[data-lib]');
    if (a) {
      e.stopPropagation();
      const t = a.dataset.lib;
      if (t === 'close') E.closeLib();
      else if (t === 'import') { fileMode = 'lib'; fileIn.click(); }
      else if (t === 'del') { AL.store.data.lib = AL.store.data.lib.filter(function (u) { return u.id !== a.dataset.id; }); AL.store.data.snips = (AL.store.data.snips || []).filter(function (u) { return u.id !== a.dataset.id; }); AL.store.flush(); E.renderLib(); }
      return;
    }
    const it = e.target.closest('.lib-item'); if (!it) return;
    placeLibItem({ kind: it.dataset.kind, key: it.dataset.key });
  }
  function onLibDrag(e) {
    const it = e.target.closest('.lib-item'); if (!it) return;
    e.dataTransfer.setData('text/plain', 'al:' + it.dataset.kind + ':' + it.dataset.key);
    e.dataTransfer.effectAllowed = 'copy';
  }
  /* recherche : « velo » trouve « Vélo » */
  function sansAccent(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, '\''); }
  function onLibSearch(e) {
    if (e.target.type !== 'search') return;
    const q = sansAccent(e.target.value.trim());
    lib.querySelectorAll('.lib-sec').forEach(function (sec) {
      let any = false;
      sec.querySelectorAll('.lib-item').forEach(function (it) { const ok = !q || sansAccent(it.dataset.name).indexOf(q) >= 0; it.classList.toggle('hide', !ok); if (ok) any = true; });
      sec.classList.toggle('hide', !any && !!q && !sec.dataset.user);
    });
  }
  function placeLibItem(o, at) {
    if (o.kind === 'icon') {
      const ic = AL.ICONS[o.key], big = /^site|^flat/.test(o.key);
      if (ic && ic.cat === 'drapeaux') E.placeNew(AL.mk.icon(o.key, 0, 0, 64, 64, { showLabel: false }), at);
      else E.placeNew(AL.mk.icon(o.key, 0, 0, big ? 104 : 90, big ? 116 : 100), at);
    }
    else if (o.kind === 'ui') E.placeNew(AL.mk.picto(o.key, 0, 0, 80, 96), at);
    else if (o.kind === 'shape' || o.kind === 'xs') E.placeNew(AL.mk.shape(o.key, 0, 0), at);
    else if (o.kind === 'lk') E.setTool('link', linkOpt(o.key), 'shapes');
    else if (o.kind === 'sa') E.addSmartArt(o.key, at);
    else if (o.kind === 'widget') {
      if (o.key === 'vsm-timeline' && E.board.elements.some(function (e) { return e.kind === 'vsm-timeline'; })) { AL.toast('La ligne de temps existe déjà'); return; }
      E.placeNew(AL.W[o.key](E.board.tool), at);
    }
    else if (o.kind === 'flow') { E.setTool('link', { flow: o.key }, 'flow:' + o.key); hintLink(); }
    else if (o.kind === 'user') { const u = AL.store.data.lib.find(function (x) { return x.id === o.key; }); if (u) placeImage(u, at); }
    else if (o.kind === 'snip') insertSnippet(o.key, at);
    else if (o.kind === 'emoji') E.placeNew({ id: AL.uid(), type: 'emoji', ch: o.key, x: 0, y: 0, w: 72, h: 72, rot: 0 }, at);
    else if (o.kind === 'model') insertModel(o.key);
    else if (o.kind === 'pl') placePlan(o.key, at);
    else if (o.kind === 'mod') placeModel3D(o.key, at);
    else if (o.kind === 'plf') { insertElements(AL.planLocal(o.key, 0, 0, 1200, 800, 20), at); }
    else if (o.kind === 'web') placeWeb(WEB.items[+o.key], at);
  }

  /* ================= Mes modèles 3D : import GLB, glTF, OBJ, STL ================= */
  const M3D = /\.(glb|gltf|obj|mtl|stl|zip|bin|png|jpe?g|webp)$/i;
  let in3d = null;
  function pick3D() {
    if (!in3d) {
      in3d = document.createElement('input'); in3d.type = 'file'; in3d.multiple = true; in3d.hidden = true;
      in3d.accept = '.glb,.gltf,.obj,.mtl,.stl,.zip,.bin,.png,.jpg,.jpeg,.webp';
      document.body.appendChild(in3d);
      in3d.addEventListener('change', function () { const f = Array.from(in3d.files || []); in3d.value = ''; if (f.length) import3D(f); });
    }
    in3d.click();
  }
  function msg3D(k) { return k === 'format' ? 'Aucun fichier GLB, glTF, OBJ ou STL trouvé' : k === 'lourd' ? 'Fichier trop volumineux (200 Mo au plus)' : /draco|ktx|meshopt|compress/i.test(k) ? 'Ce modèle est compressé : exportez-le de nouveau sans compression' : 'Ce modèle 3D n’a pas pu être lu'; }
  /* avancement des imports en nombre : un seul message, mis à jour */
  function suivi() {
    const box = document.getElementById('al-toasts'), t = document.createElement('div');
    t.className = 'toast'; if (box) { box.appendChild(t); requestAnimationFrame(function () { t.classList.add('on'); }); }
    return { set: function (x) { t.textContent = x; }, fin: function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 250); } };
  }
  function import3D(files, at) {
    if (!AL.mod3d) return;
    files = Array.from(files);
    if (!files.some(function (f) { return /\.(glb|gltf|obj|stl|zip)$/i.test(f.name); })) { AL.toast('Formats acceptés : GLB, glTF, OBJ, STL ou ZIP', 'error'); return; }
    const sv = suivi(); sv.set('Import du modèle 3D…');
    AL.mod3d.importMany(files, function (i, n, nom) { sv.set(n > 1 ? 'Import des modèles 3D : ' + i + ' / ' + n + ' — ' + nom : 'Import du modèle 3D…'); }).then(function (r) {
      sv.fin();
      if (flyout.classList.contains('on') && flyout.dataset.name === 'pl-mod') { flyout.innerHTML = gridHTML('pl-mod'); const b = toolbar.querySelector('[data-k="pl-mod"]'); if (b) placeFlyout(b); }
      const m = r.ok[0];
      if (r.ok.length === 1) {
        if (E.board && AL.TOOLS[E.board.tool] && AL.TOOLS[E.board.tool].metric) placeModel3D(m.id, at);
        AL.toast('« ' + m.name + ' » ajouté à Mes modèles 3D (' + AL.m2(m.w / 100) + ' × ' + AL.m2(m.d / 100) + ' × ' + AL.m2(m.h / 100) + ' m)');
      } else if (r.ok.length > 1) AL.toast(r.ok.length + ' modèles ajoutés à Mes modèles 3D');
      if (r.ok.some(function (x) { return x.tris > 400000; })) AL.toast(r.ok.length > 1 ? 'Certains modèles sont très détaillés : la 3D peut ralentir' : 'Modèle très détaillé : la 3D peut ralentir', 'error');
      if (r.ko.length === 1) AL.toast((r.ok.length ? '« ' + r.ko[0].name + ' » : ' : '') + msg3D(r.ko[0].k), 'error');
      else if (r.ko.length > 1) AL.toast(r.ko.length + ' fichiers non importés : ' + r.ko.slice(0, 4).map(function (e) { return e.name; }).join(', ') + (r.ko.length > 4 ? '…' : ''), 'error');
    });
  }
  E.import3D = import3D;
  function placeModel3D(id, at) {
    const m = AL.mod3d && AL.mod3d.find(id); if (!m) return;
    E.placeNew(AL.mk.plan('modele3d', 0, 0, m.w, m.d, { mid: m.id, name: m.name, hz: m.h, href: m.top }), at);
  }

  /* ================= Visite : départ choisi sur le plan 2D ================= */
  /* zone ou objet sélectionné : on part de son centre (sol, zone) ou face à lui (objet) */
  function visitFromSel() {
    const sel = selected(); if (sel.length !== 1) return null;
    const el = sel[0]; if (el.type === 'link') return null;
    const cx = el.x + el.w / 2, cy = el.y + el.h / 2, r = (el.rot || 0) * Math.PI / 180;
    if (isPlan(el, AL.PLAN_FLOOR) || el.type !== 'widget' || el.kind !== 'plan' || el.w * el.h > 250000) {
      let px = cx, py = cy;
      if (el.pts && el.pts.length > 2) { px = 0; py = 0; el.pts.forEach(function (q) { px += el.x + q[0] * el.w; py += el.y + q[1] * el.h; }); px /= el.pts.length; py /= el.pts.length; }
      const lw = el.w >= el.h, fx = lw ? Math.cos(r) : -Math.sin(r), fy = lw ? Math.sin(r) : Math.cos(r);
      /* coins de la pièce, 70 cm en retrait, regard vers le centre : la pièce entière dans le champ */
      const pts = el.pts && el.pts.length > 2 ? el.pts.map(function (q) { return [el.x + q[0] * el.w, el.y + q[1] * el.h]; }) : [[el.x, el.y], [el.x + el.w, el.y], [el.x + el.w, el.y + el.h], [el.x, el.y + el.h]];
      const cands = pts.map(function (q) {
        const c = Math.cos(r), sn = Math.sin(r), ox = q[0] - cx, oy = q[1] - cy, wx = cx + ox * c - oy * sn, wy = cy + ox * sn + oy * c;
        const dx = px - wx, dy = py - wy, d = Math.hypot(dx, dy) || 1, k = Math.min(70, d / 2) / d;
        return [(wx + dx * k) / 100, (wy + dy * k) / 100, Math.atan2(dx, -dy), d / 100];
      });
      return { x: px / 100, z: py / 100, yaw: Math.atan2(fx, -fy), cands: cands };
    }
    const fx = -Math.sin(r), fy = Math.cos(r), dd = el.h / 2 + 140;
    return { x: (cx + fx * dd) / 100, z: (cy + fy * dd) / 100, yaw: Math.atan2(-fx, fy) };
  }
  /* sans sélection : clic sur le plan pour placer le visiteur, glisser pour choisir la direction */
  E.visitPick = null; E.visitLocal = null;
  let visitDrag = null;
  /* point de départ choisi par la personne, gardé avec le plan (en cm) ; exemples en lecture seule : gardé pour la session */
  function visitStored() {
    const v = E.readonly ? E.visitLocal : E.board && E.board.visite;
    return v && isFinite(v.x) && isFinite(v.y) && isFinite(v.yaw) ? v : null;
  }
  /* le rond rouge montre toujours le départ, jamais l'endroit où la dernière visite s'est arrêtée */
  function visitShown() { return visitDrag || visitStored(); }
  E.visitStart = function () { const v = visitStored(); return v ? { x: v.x / 100, z: v.y / 100, yaw: v.yaw, n: Math.max(0, Math.min(9, v.n | 0)) } : null; };
  E.visitSig = function () { const v = visitStored(); return v ? v.x + ',' + v.y + ',' + v.yaw + ',' + (v.n | 0) : ''; };
  function nivK() { const c = nivCtx(); return c ? c.k : 0; }
  /* première visite lancée sans départ placé (depuis une pièce ou la vue 3D) : son départ devient le rond rouge */
  E.visitAdopt = function (w) { if (!visitStored() && w && isFinite(w.x) && isFinite(w.z) && isFinite(w.yaw)) { visitSave({ x: w.x * 100, y: w.z * 100, yaw: w.yaw, n: w.n | 0 }); renderOverlay(); } };
  function visitSave(v) {
    const o = { x: Math.round(v.x), y: Math.round(v.y), yaw: Math.round(v.yaw * 1000) / 1000 };
    if (v.n | 0) o.n = Math.max(0, Math.min(9, v.n | 0));   /* étage du départ */
    if (E.readonly) { E.visitLocal = o; return; }
    const w = E.board.visite;
    if (w && w.x === o.x && w.y === o.y && w.yaw === o.yaw && (w.n | 0) === (o.n | 0)) return;
    E.board.visite = o; E.changed();
  }
  function visitPickStart() { E.visitPick = { x: null, y: null, yaw: 0, n: nivK() }; svg.classList.add('pick-visit'); E.markVmode('walk'); renderOverlay(); }
  function visitPickEnd(go) {
    const v = E.visitPick; E.visitPick = null; svg.classList.remove('pick-visit'); renderOverlay();
    if (go && v && v.x != null) { visitSave(v); AL.view3D('walk', { x: v.x / 100, z: v.y / 100, yaw: v.yaw, n: v.n | 0, sig: E.visitSig() }); } else E.markVmode('2d');
  }
  function visitHandlers() {
    /* rond rouge : déplacer le départ ; bout de la flèche ou bord du champ de vision : tourner le regard */
    svg.addEventListener('pointerdown', function (e) {
      const t = !E.visitPick && e.button === 0 && e.target.closest ? e.target.closest('[data-visit]') : null;
      if (!t) return;
      const v = visitShown(); if (!v) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const p = wpt(e);
      visitDrag = { mode: t.getAttribute('data-visit'), x: v.x, y: v.y, yaw: v.yaw, n: nivK(), n0: v.n | 0, dx: p.x - v.x, dy: p.y - v.y, moved: false };
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* capture facultative */ }
      svg.classList.add(visitDrag.mode === 'turn' ? 'drag-visit-t' : 'drag-visit');
    }, true);
    svg.addEventListener('pointermove', function (e) {
      const d = visitDrag; if (!d) return;
      e.stopImmediatePropagation();
      const p = wpt(e);
      if (d.mode === 'turn') { const dx = p.x - d.x, dy = p.y - d.y; if (Math.hypot(dx, dy) > 8) d.yaw = Math.atan2(dx, -dy); }
      else { d.x = p.x - d.dx; d.y = p.y - d.dy; }
      d.moved = true; renderOverlay();
    }, true);
    const visitUp = function (e) {
      const d = visitDrag; if (!d) return;
      e.preventDefault(); e.stopImmediatePropagation();
      visitDrag = null; svg.classList.remove('drag-visit', 'drag-visit-t');
      /* déplacé ou cliqué sur un autre étage : le départ passe à l'étage affiché */
      if (d.moved || d.n !== d.n0) { visitSave(d); E.nivClic = null; }
      renderOverlay();
    };
    svg.addEventListener('pointerup', visitUp, true);
    svg.addEventListener('pointercancel', visitUp, true);
    svg.addEventListener('pointerdown', function (e) {
      if (!E.visitPick) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.button !== 0) { visitPickEnd(false); return; }
      const p = wpt(e); E.visitPick.x = p.x; E.visitPick.y = p.y; E.visitPick.down = true; renderOverlay();
    }, true);
    svg.addEventListener('pointermove', function (e) {
      const v = E.visitPick; if (!v) return;
      e.stopImmediatePropagation();
      const p = wpt(e);
      if (v.down) { const dx = p.x - v.x, dy = p.y - v.y; if (Math.hypot(dx, dy) > 25) v.yaw = Math.atan2(dx, -dy); }
      else { v.x = p.x; v.y = p.y; }
      renderOverlay();
    }, true);
    svg.addEventListener('pointerup', function (e) { const v = E.visitPick; if (!v || !v.down) return; e.preventDefault(); e.stopImmediatePropagation(); visitPickEnd(true); }, true);
    document.addEventListener('keydown', function (e) { if (E.visitPick && e.key === 'Escape') { e.preventDefault(); visitPickEnd(false); } }, true);
  }
  function visitMark(x, y, yaw, z, live) {
    const r = 28, L = 260, a = 0.6, fx = Math.sin(yaw), fy = -Math.cos(yaw), lx = function (s) { return Math.sin(yaw + s * a); }, ly = function (s) { return -Math.cos(yaw + s * a); };
    const arc = 'M' + r1(x + lx(-1) * L) + ' ' + r1(y + ly(-1) * L) + 'A' + L + ' ' + L + ' 0 0 1 ' + r1(x + lx(1) * L) + ' ' + r1(y + ly(1) * L);
    const tx = x + fx * r * 1.9, ty = y + fy * r * 1.9;
    return '<g class="ov-visit' + (live ? ' live' : '') + '"' + (live ? ' pointer-events="none"' : '') + '><path d="M' + r1(x) + ' ' + r1(y) + 'L' + arc.slice(1) + 'Z" fill="rgba(220,38,38,0.18)" stroke="#DC2626" stroke-width="' + r1(1.5 / z) + '" pointer-events="none"/>' +
      (live ? '' : '<path class="ov-vt" data-visit="turn" d="' + arc + '" fill="none" stroke="transparent" stroke-width="' + r1(18 / z) + '"/>') +
      '<circle' + (live ? '' : ' class="ov-vm" data-visit="move"') + ' cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r + '" fill="#DC2626" stroke="#FFFFFF" stroke-width="' + r1(Math.max(4, 3 / z)) + '"/><path d="M' + r1(x + fx * r * 0.2) + ' ' + r1(y + fy * r * 0.2) + 'L' + r1(tx) + ' ' + r1(ty) + '" stroke="#DC2626" stroke-width="' + r1(Math.max(6, 4 / z)) + '" stroke-linecap="round" pointer-events="none"/>' +
      (live ? '' : '<circle class="ov-vt" data-visit="turn" cx="' + r1(tx) + '" cy="' + r1(ty) + '" r="' + r1(Math.max(11, 8 / z)) + '" fill="#FFFFFF" stroke="#DC2626" stroke-width="' + r1(Math.max(4, 2.5 / z)) + '"/>') + '</g>';
  }
  function visitOverlay(z) {
    const v = E.visitPick;
    if (v && v.x != null) return visitMark(v.x, v.y, v.yaw, z, true);
    if ((AL.V3 && AL.V3.on) || !E.board || !(AL.TOOLS[E.board.tool] || {}).metric) return '';
    const s = visitShown();
    if (!s) return '';
    const autre = !visitDrag && (s.n | 0) !== nivK();
    return autre ? visitMark(s.x, s.y, s.yaw, z, false).replace('<g class="ov-visit"', '<g class="ov-visit" opacity="0.35"') : visitMark(s.x, s.y, s.yaw, z, false);
  }

  /* ================= Plan : murs, ouvrants, sols ================= */
  function isPlan(e, set) { return e && e.type === 'widget' && e.kind === 'plan' && (!set || set[e.ptype]); }
  /* Axe d'un mur : centre, direction, demi-longueur de l'axe, épaisseur */
  function wallAxis(w) {
    const L = Math.max(w.w, w.h), S = Math.min(w.w, w.h), a = ((w.rot || 0) + (w.h > w.w ? 90 : 0)) * Math.PI / 180;
    return { c: { x: w.x + w.w / 2, y: w.y + w.h / 2 }, u: { x: Math.cos(a), y: Math.sin(a) }, half: (L - S) / 2, T: S, deg: (w.rot || 0) + (w.h > w.w ? 90 : 0) };
  }
  function onWallOf(o, w, tol) {
    const A = wallAxis(w), dx = o.x + o.w / 2 - A.c.x, dy = o.y + o.h / 2 - A.c.y, along = dx * A.u.x + dy * A.u.y, perp = -dx * A.u.y + dy * A.u.x;
    return Math.abs(perp) <= Math.max(tol || 30, A.T) && Math.abs(along) <= A.half + 20 ? { A: A, along: along, perp: perp } : null;
  }
  /* Un ouvrant posé près d'un mur s'y accroche : même orientation, même épaisseur, centré sur l'axe.
     Le portail coulissant s'accroche aussi à une clôture, un muret ou une haie, qui s'ouvre à sa place (il garde sa profondeur) */
  const COUPE = { cloture: 1, murbas: 1, haie: 1 }, GATE = { portailcoul: 1 };
  function snapOpening(el) {
    const gate = isPlan(el, GATE);
    if (!gate && !isPlan(el, AL.PLAN_OPEN)) return false;
    let best = null;
    /* étages : la porte ou la fenêtre s'accroche à un mur présent à son étage */
    const c = nivCtx(), f = el.niv != null ? el.niv | 0 : (c ? c.k : 0), span = function (w) { return (w.niv | 0) === f || (c && AL.PLAN_WALL[w.ptype] && c.I.spans(w, f)); };
    E.board.elements.forEach(function (w) { if (w !== el && (isPlan(w, AL.PLAN_WALL) || (gate && isPlan(w, COUPE))) && (w.lv | 0) === (el.lv | 0) && span(w)) { const r = onWallOf(el, w, 45); if (r && (!best || Math.abs(r.perp) < Math.abs(best.perp))) best = r; } });
    if (!best) return false;
    const A = best.A, lim = Math.max(0, A.half - el.w / 2 + A.T / 2), al = Math.max(-lim, Math.min(lim, best.along));
    let deg = ((A.deg % 180) + 180) % 180; if (deg > 90) deg -= 180;
    if (!gate) el.h = Math.round(A.T);
    el.rot = Math.round(((deg % 360) + 360) % 360 * 100) / 100;
    el.x = Math.round(A.c.x + A.u.x * al - el.w / 2); el.y = Math.round(A.c.y + A.u.y * al - el.h / 2);
    return true;
  }
  /* ---------- Objets posés sur un autre : table, bureau, établi, palette, convoyeur… ---------- */
  const SUP_CAT = { sto: 1, man: 1, pro: 1, mob: 1, pos: 1, sal: 1, cha: 1, cui: 1, sdb: 1, ext: 1, mod: 1 }, POSE_NON = { bat: 1, ouv: 1, sec: 1, ann: 1, ope: 1, tra: 1 };
  function posable(el) { const d = AL.PLAN_TYPES[el.ptype] || {}; return isPlan(el) && !AL.PLAN_FLOOR[el.ptype] && !AL.PLAN_WALL[el.ptype] && !AL.PLAN_OPEN[el.ptype] && !POSE_NON[d.c] && !d.a; }
  function porteur(o) { const d = AL.PLAN_TYPES[o.ptype] || {}; return isPlan(o) && !!SUP_CAT[d.c] && !AL.PLAN_FLOOR[o.ptype]; }
  function dedans(px, py, o) {
    const a = (o.rot || 0) * Math.PI / 180, dx = px - (o.x + o.w / 2), dy = py - (o.y + o.h / 2);
    return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) <= o.w / 2 && Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) <= o.h / 2;
  }
  /* le support le plus haut (1,60 m au plus) sous le centre de l'objet, plus grand que lui */
  function support(el) {
    const cx = el.x + el.w / 2, cy = el.y + el.h / 2, A = el.w * el.h, lv = el.lv | 0;
    let best = null, top = -1;
    E.board.elements.forEach(function (o) {
      if (o === el || o.pose === el.id || !porteur(o) || (o.lv | 0) !== lv || !onLv(o)) return;
      if (o.w * o.h < A * 1.1 || !dedans(cx, cy, o)) return;
      const t = AL.planA(o) + AL.planZ(o);
      if (t > 160 || t <= top) return;
      top = t; best = o;
    });
    return best ? { o: best, top: Math.round(top) } : null;
  }
  /* objet lâché ou déplacé : posé sur le support trouvé, sinon remis au sol */
  function poser(list) {
    let ch = false;
    list.forEach(function (el) {
      if (!el || !posable(el) || el.altm) return;
      const r = support(el);
      if (r) {
        if (el.pose !== r.o.id || el.alt !== r.top) { el.pose = r.o.id; el.alt = r.top; ch = true; }
        const els = E.board.elements, i = els.indexOf(el), j = els.indexOf(r.o);
        if (i >= 0 && i < j) { els.splice(i, 1); els.splice(els.indexOf(r.o) + 1, 0, el); ch = true; }
      } else if (el.pose) { delete el.pose; delete el.alt; ch = true; }
    });
    return ch;
  }
  E.poser = poser;
  /* ce qui est posé sur un objet le suit quand on le déplace */
  function addRiders(orig) {
    const ids = new Set(orig.map(function (o) { return o.el.id; }));
    let n = 1;
    while (n) { n = 0; E.board.elements.forEach(function (o) { if (o.pose && ids.has(o.pose) && !ids.has(o.id)) { ids.add(o.id); orig.push({ el: o, x: o.x, y: o.y }); n++; } }); }
  }
  E.riders = function (el) { const o = [{ el: el, x: el.x, y: el.y }]; addRiders(o); return o.slice(1); };
  /* hauteur des objets posés tenue à jour quand leur support change ou disparaît */
  function reposer() {
    const els = E.board.elements; if (!els.some(function (e) { return e.pose; })) return;
    const m = mapEls();
    for (let pass = 0; pass < 4; pass++) {
      els.forEach(function (e) {
        if (!e.pose) return;
        const o = m.get(e.pose);
        if (!o || (o.lv | 0) !== (e.lv | 0)) { delete e.pose; delete e.alt; return; }
        const t = Math.round(AL.planA(o) + AL.planZ(o)); if (e.alt !== t) e.alt = t;
      });
    }
  }
  /* Les ouvrants suivent leur mur quand on le déplace ; le portail coulissant suit aussi sa clôture, son muret ou sa haie */
  function addHosted(orig) {
    const walls = orig.filter(function (o) { return isPlan(o.el, AL.PLAN_WALL) || isPlan(o.el, COUPE); }).map(function (o) { return o.el; });
    if (!walls.length) return;
    const ids = new Set(orig.map(function (o) { return o.el.id; }));
    E.board.elements.forEach(function (o) {
      if (ids.has(o.id)) return;
      const ok = isPlan(o, GATE) ? walls.some(function (w) { return onWallOf(o, w, 20); }) : isPlan(o, AL.PLAN_OPEN) && walls.some(function (w) { return AL.PLAN_WALL[w.ptype] && onWallOf(o, w, 20); });
      if (ok) { ids.add(o.id); orig.push({ el: o, x: o.x, y: o.y }); }
    });
  }
  /* Portails coulissants : la clôture, le muret ou la haie qui les porte s'ouvre à leur place (trous en cm le long de son axe,
     poteaux du portail compris) ; dans un mur, le mur est découpé comme pour une porte (épaisseur notée pour la vue de dessus) */
  function hotePortail(g) {
    let best = null;
    E.board.elements.forEach(function (w) {
      if (w === g || (w.lv | 0) !== (g.lv | 0) || !(isPlan(w, AL.PLAN_WALL) || isPlan(w, COUPE))) return;
      const r = onWallOf(g, w, 20); if (!r) return;
      const ga = (g.rot || 0) + (g.h > g.w ? 90 : 0); if (Math.abs(Math.sin((ga - r.A.deg) * Math.PI / 180)) > 0.26) return;
      if (!best || Math.abs(r.perp) < Math.abs(best.r.perp)) best = { w: w, r: r };
    });
    return best;
  }
  function syncPortails() {
    const els = E.board && E.board.elements; if (!els) return false;
    const trous = new Map(); let ch = false;
    els.filter(function (e) { return isPlan(e, GATE); }).forEach(function (g) {
      const h = hotePortail(g), mur = h && AL.PLAN_WALL[h.w.ptype] ? Math.max(1, Math.round(h.r.A.T)) : 0;
      if ((g.mur || 0) !== mur) { if (mur) g.mur = mur; else delete g.mur; ch = true; }
      if (mur && els.indexOf(g) < els.indexOf(h.w)) { els.splice(els.indexOf(g), 1); els.splice(els.indexOf(h.w) + 1, 0, g); ch = true; }
      if (h && COUPE[h.w.ptype]) { const hw = Math.max(g.w, g.h) / 2 + 22; if (!trous.has(h.w)) trous.set(h.w, []); trous.get(h.w).push([Math.round(h.r.along - hw), Math.round(h.r.along + hw)]); }
    });
    els.forEach(function (w) {
      if (!isPlan(w, COUPE)) return;
      const t = trous.get(w); if (t) t.sort(function (a, b) { return a[0] - b[0]; });
      if ((t ? JSON.stringify(t) : '') !== (w.trous ? JSON.stringify(w.trous) : '')) { if (t) w.trous = t; else delete w.trous; ch = true; }
    });
    return ch;
  }
  /* Les sols et secteurs passent sous les objets */
  function floorIndex() {
    const els = E.board.elements; let i = 0;
    for (; i < els.length; i++) if (isPlan(els[i]) && !AL.PLAN_FLOOR[els[i].ptype]) break;
    return i;
  }
  function placePlan(k, at) {
    const el = k === 'sol' ? AL.planFloor([{ x: 0, y: 0 }, { x: 600, y: 0 }, { x: 600, y: 400 }, { x: 0, y: 400 }]) : AL.mk.plan(k, 0, 0);
    E.placeNew(el, at);
    let ch = false;
    if (AL.PLAN_FLOOR[k] || k === 'voie') { const els = E.board.elements, i = els.indexOf(el); els.splice(i, 1); els.splice(Math.min(floorIndex(), els.length), 0, el); ch = true; }
    if (snapOpening(el)) ch = true;
    if (poser([el])) ch = true;
    if (STAIRS[k] && escalierAjuste(el, AL.planCur(E.board))) ch = true;
    if (STAIRS[k] && escCale(el)) ch = true;
    if (STAIRS[k] && escDansEtage([el])) { escCale(el); ch = true; }
    if (k === 'rampe' && rampeCale(el)) ch = true;
    if (ROOFS.indexOf(k) >= 0 && toitCale(el)) ch = true;
    if (ch) { E.changed(); E.renderProps(); }
  }
  E.placePlan = placePlan; E.placeLib = function (o, at) { placeLibItem(o, at); };
  /* Tracé des murs au clic : longueur affichée, angles calés, longueur au clavier, fermeture sur le premier point */
  function wallEnds() {
    const out = [];
    E.board.elements.forEach(function (w) { if (isPlan(w, AL.PLAN_WALL)) { const A = wallAxis(w); out.push({ x: A.c.x - A.u.x * A.half, y: A.c.y - A.u.y * A.half }, { x: A.c.x + A.u.x * A.half, y: A.c.y + A.u.y * A.half }); } });
    return out;
  }
  function wallSnap(e, p) {
    const W = E.wall, z = E.view.z, last = W.pts[W.pts.length - 1];
    if (W.pts.length >= 2 && W.close && Math.hypot(p.x - W.pts[0].x, p.y - W.pts[0].y) * z < 14) return { x: W.pts[0].x, y: W.pts[0].y, first: true };
    if (!e.altKey) { const ends = W.ends || (W.ends = wallEnds()); for (let i = 0; i < ends.length; i++) if (Math.hypot(p.x - ends[i].x, p.y - ends[i].y) * z < 12) return { x: Math.round(ends[i].x), y: Math.round(ends[i].y), end: true }; }
    if (!last) return E.grid && !e.altKey ? { x: snap(p.x), y: snap(p.y) } : { x: Math.round(p.x), y: Math.round(p.y) };
    let a = Math.atan2(p.y - last.y, p.x - last.x), len = Math.hypot(p.x - last.x, p.y - last.y);
    if (!e.altKey) {
      const st = e.shiftKey ? Math.PI / 2 : Math.PI / 4, q = Math.round(a / st) * st;
      if (e.shiftKey || Math.abs(a - q) < 7 * Math.PI / 180) a = q;
      if (E.grid) len = snap(len);
    }
    const tv = parseFloat((W.typed || '').replace(',', '.'));
    if (tv > 0) len = tv * 100;
    return { x: Math.round(last.x + Math.cos(a) * len), y: Math.round(last.y + Math.sin(a) * len) };
  }
  /* Longueur tapée au clavier : même direction que la souris */
  function wallSnapKeep(W) {
    const last = W.pts[W.pts.length - 1], c = W.cur, a = Math.atan2(c.y - last.y, c.x - last.x), tv = parseFloat(W.typed.replace(',', '.'));
    if (!(tv > 0)) return {};
    return { x: Math.round(last.x + Math.cos(a) * tv * 100), y: Math.round(last.y + Math.sin(a) * tv * 100), first: false, end: false };
  }
  function wallClick(e, p) {
    const W = E.wall; if (!W) return;
    const q = W.cur && W.pts.length ? W.cur : wallSnap(e, p), last = W.pts[W.pts.length - 1];
    W.typed = '';
    if (q.first && W.pts.length >= 3) { W.closed = true; finishWall(); return; }
    if (last && Math.hypot(q.x - last.x, q.y - last.y) < 2) return;
    W.pts.push({ x: q.x, y: q.y }); W.cur = null;
    renderOverlay();
  }
  function finishWall() {
    const W = E.wall; E.wall = null;
    if (!W || !E.board) return;
    const pts = W.pts, closed = W.closed || (W.close && pts.length >= 3);
    /* zone de sol : uniquement la surface (herbe au départ, revêtement au choix), sans murs */
    if (W.zone) {
      if (pts.length >= 3) {
        E.pushHist();
        const z = AL.planFloor(pts, ' ', { rev: 'herbe', zs: 1, showDim: false }); z.name = '';
        const els = E.board.elements; els.splice(Math.min(floorIndex(), els.length), 0, z);
        E.sel = new Set([z.id]); E.changed(); E.renderProps();
      }
      E.setTool('select'); renderOverlay(); return;
    }
    if (pts.length >= 2) {
      E.pushHist();
      const T = (AL.PLAN_TYPES[W.ptype] || {}).h || 20, walls = AL.planWalls(pts, closed, W.ptype, T), els = E.board.elements;
      if (closed && W.close) {
        const n = els.filter(function (x) { return isPlan(x) && x.ptype === 'sol'; }).length + 1;
        els.splice(Math.min(floorIndex(), els.length), 0, AL.planFloor(pts, 'Pièce ' + n));
      }
      walls.forEach(function (w) { els.push(w); });
      E.sel = new Set(walls.map(function (w) { return w.id; }));
      E.changed(); E.renderProps();
    }
    E.setTool('select'); renderOverlay();
  }
  function wallOverlay(z) {
    const W = E.wall; if (!W) return '';
    const pts = W.pts.concat(W.cur ? [W.cur] : []), T = (AL.PLAN_TYPES[W.ptype] || {}).h || 20;
    let h = '';
    if (W.zone && pts.length >= 2) {
      const d = 'M' + pts.map(function (q) { return r1(q.x) + ' ' + r1(q.y); }).join('L') + (pts.length >= 3 ? 'Z' : '');
      h += '<path d="' + d + '" fill="#7CB342" fill-opacity=".28" stroke="#3F7A1F" stroke-width="' + r1(1.8 / z) + '" stroke-dasharray="' + r1(6 / z) + ' ' + r1(4 / z) + '" stroke-linejoin="round"/>';
    } else if (pts.length >= 2) {
      const d = 'M' + pts.map(function (q) { return r1(q.x) + ' ' + r1(q.y); }).join('L');
      h += '<path d="' + d + '" fill="none" stroke="#0F4C81" stroke-opacity=".28" stroke-width="' + T + '" stroke-linejoin="miter" stroke-linecap="square"/>';
      h += '<path d="' + d + '" fill="none" stroke="#0F4C81" stroke-width="' + r1(1.6 / z) + '" stroke-dasharray="' + r1(6 / z) + ' ' + r1(4 / z) + '"/>';
    }
    W.pts.forEach(function (q, i) { h += '<circle cx="' + r1(q.x) + '" cy="' + r1(q.y) + '" r="' + r1((i === 0 && W.close ? 7 : 5) / z) + '" fill="#FFFFFF" stroke="#0F4C81" stroke-width="' + r1(2 / z) + '"/>'; });
    const last = W.pts[W.pts.length - 1], c = W.cur;
    if (c) {
      h += '<circle cx="' + r1(c.x) + '" cy="' + r1(c.y) + '" r="' + r1(4.5 / z) + '" fill="' + (c.first || c.end ? '#DC2626' : '#0F4C81') + '"/>';
      if (last) {
        const len = Math.hypot(c.x - last.x, c.y - last.y), t = (W.typed ? W.typed.replace('.', ',') + ' m' : AL.m2(len / 100) + ' m'), fs = 13 / z, tw = R.tw(t, 13, true) / z + 14 / z;
        const mx = (c.x + last.x) / 2, my = (c.y + last.y) / 2 - 22 / z;
        h += '<rect x="' + r1(mx - tw / 2) + '" y="' + r1(my - 12 / z) + '" width="' + r1(tw) + '" height="' + r1(22 / z) + '" rx="' + r1(6 / z) + '" fill="' + (W.typed ? '#DC2626' : '#0F4C81') + '"/>';
        h += '<text x="' + r1(mx) + '" y="' + r1(my + 4.5 / z) + '" font-size="' + r1(fs) + '" font-weight="700" fill="#FFFFFF" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">' + R.esc(t) + '</text>';
      }
    }
    return h;
  }

  /* ================= Contrôle de l'implantation ================= */
  function obb(e) {
    const a = (e.rot || 0) * Math.PI / 180, c = { x: e.x + e.w / 2, y: e.y + e.h / 2 }, u = { x: Math.cos(a), y: Math.sin(a) }, v = { x: -Math.sin(a), y: Math.cos(a) };
    return { c: c, u: u, v: v, hw: e.w / 2, hh: e.h / 2 };
  }
  function obbHit(A, B, m) {
    const ax = [A.u, A.v, B.u, B.v], d = { x: B.c.x - A.c.x, y: B.c.y - A.c.y };
    for (let i = 0; i < 4; i++) {
      const n = ax[i], ra = A.hw * Math.abs(A.u.x * n.x + A.u.y * n.y) + A.hh * Math.abs(A.v.x * n.x + A.v.y * n.y), rb = B.hw * Math.abs(B.u.x * n.x + B.u.y * n.y) + B.hh * Math.abs(B.v.x * n.x + B.v.y * n.y);
      if (Math.abs(d.x * n.x + d.y * n.y) > ra + rb - (m || 0)) return false;
    }
    return true;
  }
  function inPoly(pt, el) {
    const p = (el.pts || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return { x: el.x + q[0] * el.w, y: el.y + q[1] * el.h }; });
    let ins = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > pt.y) !== (p[j].y > pt.y) && pt.x < (p[j].x - p[i].x) * (pt.y - p[i].y) / (p[j].y - p[i].y) + p[i].x) ins = !ins;
    return ins;
  }
  AL.planCheck = function (board) {
    const els = board.elements.filter(function (e) { return isPlan(e); }), T = AL.PLAN_TYPES, nm = function (e) { return e.name || (T[e.ptype] || {}).t || 'Objet'; };
    const cat = function (e) { return (T[e.ptype] || {}).c; }, rows = [];
    const solid = els.filter(function (e) { const c = cat(e); return c === 'sto' || c === 'man' || c === 'pro' || c === 'mob' || (c === 'sec2' && e.ptype !== 'sortie' && e.ptype !== 'ria') || e.ptype === 'poteau'; });
    const walls = els.filter(function (e) { return AL.PLAN_WALL[e.ptype]; }), sols = els.filter(function (e) { return e.ptype === 'sol' && !e.zs; });
    let area = sols.reduce(function (a, e) { return a + AL.planArea(e); }, 0);
    if (!area && walls.length) { const b = R.boardBounds({ elements: walls }); area = b.w * b.h / 10000; }
    // Chevauchements
    const over = [];
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
      const a = solid[i], b = solid[j];
      if ((a.ptype === 'palette' && (b.ptype === 'rack' || b.ptype === 'rack2')) || (b.ptype === 'palette' && (a.ptype === 'rack' || a.ptype === 'rack2'))) continue;
      if (obbHit(obb(a), obb(b), 2)) over.push([a, b]);
    }
    solid.forEach(function (a) { if (a.ptype === 'poteau') return; walls.forEach(function (w) { if (obbHit(obb(a), obb(w), 2)) over.push([a, w]); }); });
    rows.push({ ok: !over.length, t: 'Chevauchements', d: over.length ? over.length + ' objet(s) se chevauchent' : 'Aucun objet ne se chevauche', ids: over.slice(0, 40).map(function (q) { return [q[0].id, q[1].id, nm(q[0]) + ' ↔ ' + nm(q[1])]; }) });
    // Hors du bâtiment
    if (sols.length) {
      const out = solid.filter(function (e) { return e.ptype !== 'camion' && !sols.some(function (s) { return inPoly({ x: e.x + e.w / 2, y: e.y + e.h / 2 }, s); }); });
      rows.push({ ok: !out.length, t: 'Objets dans les pièces', d: out.length ? out.length + ' objet(s) hors des pièces dessinées' : 'Tous les objets sont dans une pièce', ids: out.slice(0, 40).map(function (e) { return [e.id, null, nm(e)]; }) });
    }
    // Ouvrants
    const opens = els.filter(function (e) { return AL.PLAN_OPEN[e.ptype]; }), loose = opens.filter(function (o) { return !walls.some(function (w) { return onWallOf(o, w, 20); }); });
    rows.push({ ok: !loose.length, t: 'Portes et fenêtres', d: opens.length + ' ouvrant(s)' + (loose.length ? ', dont ' + loose.length + ' hors d’un mur' : ', tous posés sur un mur'), ids: loose.map(function (e) { return [e.id, null, nm(e)]; }) });
    // Extincteurs : au moins 1 pour 200 m² (Code du travail, R4227-29)
    const ext = els.filter(function (e) { return e.ptype === 'extincteur'; }).length, need = area ? Math.ceil(area / 200) : 0;
    rows.push({ ok: ext >= need, t: 'Extincteurs', d: ext + ' posé(s) pour ' + Math.round(area) + ' m² : ' + need + ' minimum (1 pour 200 m²)' });
    // Sorties
    const exits = els.filter(function (e) { return e.ptype === 'sortie'; }).length, doors = opens.filter(function (e) { return e.ptype !== 'fenetre'; }).length;
    rows.push({ ok: exits >= 1 && doors >= 2, t: 'Sorties', d: doors + ' porte(s), ' + exits + ' signalisation(s) de sortie de secours' });
    // Allées
    const eng = els.filter(function (e) { return e.ptype === 'chariot' || e.ptype === 'chariotlat' || e.ptype === 'gerbeur' || e.ptype === 'transpalette'; }), ew = eng.reduce(function (m, e) { return Math.max(m, Math.min(e.w, e.h)); }, 0);
    const al = els.filter(function (e) { return e.ptype === 'allee'; }), narrow = ew ? al.filter(function (e) { return Math.min(e.w, e.h) < ew + 100; }) : [];
    rows.push({ ok: !narrow.length, t: 'Allées de circulation des engins', d: !al.length ? 'Aucune allée dessinée' : ew ? 'Largeur minimale en sens unique : ' + AL.m2((ew + 100) / 100) + ' m (engin le plus large + 2 × 0,50 m)' + (narrow.length ? ' · ' + narrow.length + ' allée(s) trop étroite(s)' : '') : al.length + ' allée(s), aucun engin posé', ids: narrow.map(function (e) { return [e.id, null, nm(e)]; }) });
    const pw = els.filter(function (e) { return e.ptype === 'pieton' && Math.min(e.w, e.h) < 80; });
    rows.push({ ok: !pw.length, t: 'Passages piétons', d: pw.length ? pw.length + ' passage(s) de moins de 0,80 m' : 'Largeur d’au moins 0,80 m', ids: pw.map(function (e) { return [e.id, null, nm(e)]; }) });
    return { area: area, rows: rows };
  };
  function planCheck() {
    const r = AL.planCheck(E.board), n = r.rows.filter(function (x) { return !x.ok; }).length;
    const body = '<div class="pc-sum' + (n ? ' bad' : '') + '">' + AL.ui(n ? 'alert' : 'checkCircle', 20) + '<b>' + (n ? n + ' point(s) à revoir' : 'Implantation conforme aux contrôles') + '</b><span>' + AL.m2(r.area).replace(/,00$/, '') + ' m²</span></div>' +
      r.rows.map(function (q) {
        return '<div class="pc-row' + (q.ok ? '' : ' bad') + '"><span class="pc-ic">' + AL.ui(q.ok ? 'check' : 'alert', 16) + '</span><div><b>' + R.esc(q.t) + '</b><small>' + R.esc(q.d) + '</small>' +
          (!q.ok && q.ids && q.ids.length ? '<div class="pc-ids">' + q.ids.slice(0, 8).map(function (x) { return '<button type="button" class="pc-go" data-sel="' + R.esc(x[0] + (x[1] ? ',' + x[1] : '')) + '">' + R.esc(x[2]) + '</button>'; }).join('') + '</div>' : '') + '</div></div>';
      }).join('');
    AL.modal({ title: 'Contrôle de l’implantation', body: body, buttons: [{ label: 'Fermer', value: 'ok', cls: 'primary', submit: true }] });
    const root = document.querySelector('#al-modal-root .modal-wrap:last-child');
    if (root) root.addEventListener('click', function (e) {
      const b = e.target.closest('[data-sel]'); if (!b) return;
      const ids = b.dataset.sel.split(','), x = root.querySelector('[data-v="__x"]');
      if (x) x.click();
      selectIds(ids); const el = E.get(ids[0]); if (el) { if (AL.V3 && AL.V3.on) AL.V3.focus(ids[0]); else ensureVisible(el); }
    });
  }

  /* ================= Panneau des propriétés ================= */
  const P = AL.C, PALETTE = [P.B, P.G, P.Y, P.R, P.K, P.W, P.BM, P.GM, P.YM, P.RM, P.K2, P.KM, P.BL, P.GL, P.YL, P.RL, P.KL];
  const DASHES = [['solid', 'Continu'], ['dashed', 'Tirets'], ['dotted', 'Pointillés'], ['dashdot', 'Mixte']];
  const F = {
    sec: function (t, body) { return '<div class="pp-sec">' + (t ? '<div class="pp-st">' + t + '</div>' : '') + body + '</div>'; },
    num: function (l, k, v, step, unit) { return '<label class="pp-f"><span>' + l + '</span><span class="pp-in"><input type="number" data-k="' + k + '" value="' + (v == null ? '' : v) + '"' + (step ? ' step="' + step + '"' : '') + '>' + (unit ? '<em>' + unit + '</em>' : '') + '</span></label>'; },
    txt: function (l, k, v, ph) { return '<label class="pp-f"><span>' + l + '</span><input type="text" data-k="' + k + '" value="' + R.esc(v || '') + '"' + (ph ? ' placeholder="' + R.esc(ph) + '"' : '') + '></label>'; },
    area: function (l, k, v, hint, rows) { return '<label class="pp-f col"><span>' + l + '</span><textarea data-k="' + k + '" rows="' + (rows || 3) + '">' + R.esc(v || '') + '</textarea></label>'; },
    sel: function (l, k, v, opts) { return '<label class="pp-f"><span>' + l + '</span><select data-k="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; },
    chk: function (l, k, v) { return '<label class="pp-f chk"><input type="checkbox" data-k="' + k + '"' + (v ? ' checked' : '') + '><span>' + l + '</span></label>'; },
    color: function (l, k, v, allowNone) {
      const cur = String(v || '').toLowerCase();
      return '<div class="pp-f col"><span>' + l + '</span><div class="sws">' + PALETTE.map(function (c) { return '<button type="button" class="sw' + (c.toLowerCase() === cur ? ' on' : '') + '" data-k="' + k + '" data-v="' + c + '" style="background:' + c + '" title="' + c + '"></button>'; }).join('') +
        (allowNone ? '<button type="button" class="sw none' + (cur === 'none' ? ' on' : '') + '" data-k="' + k + '" data-v="none" title="Aucun"></button>' : '') +
        '<input type="color" data-k="' + k + '" value="' + (/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#ffffff') + '" title="Autre couleur"></div></div>';
    },
    range: function (l, k, v, a, b, s) { return '<label class="pp-f pp-r"><span>' + l + '</span><input type="range" data-k="' + k + '" min="' + a + '" max="' + b + '" step="' + s + '" value="' + v + '"></label>'; },
    geo: function (el) { return '<div class="pp-grid">' + F.num('X', 'x', Math.round(el.x)) + F.num('Y', 'y', Math.round(el.y)) + F.num('Largeur', 'w', Math.round(el.w)) + F.num('Hauteur', 'h', Math.round(el.h)) + F.num('Rotation', 'rot', el.rot || 0, 15, '°') + '</div>'; }
  };
  function actBtn(act, ui, t) { return '<button type="button" class="pp-ib" data-act="' + act + '" title="' + R.esc(t) + '" aria-label="' + R.esc(t) + '">' + AL.ui(ui, 16) + '</button>'; }
  function kpis(rows) { return '<div class="pp-kpis">' + rows.map(function (r) { return '<div class="kpi ' + (r[2] || '') + '"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '</div>'; }
  function typeName(el) {
    if (el.type === 'link') return 'Connecteur';
    if (el.type === 'icon') return el.ui ? 'Pictogramme' : 'Symbole';
    if (el.type === 'image') return 'Image';
    if (el.type === 'emoji') return 'Emoji';
    if (el.type === 'widget' && el.kind === 'plan') return el.zs ? 'Zone de sol' : ((AL.PLAN_TYPES || {})[el.ptype] || {}).t || 'Objet du plan';
    if (el.type === 'widget') return { 'vsm-process': 'Processus VSM', 'vsm-stock': 'Stock VSM', 'vsm-actor': (el.data || {}).role === 'fournisseur' ? 'Fournisseur VSM' : 'Client VSM', 'vsm-timeline': 'Ligne de temps', legend: 'Légende', 'pdca-wheel': 'Roue PDCA', 'swot-center': 'Pastille SWOT', smartart: 'SmartArt' }[el.kind] || 'Élément';
    if (el.shape === 'frame' && el.fstyle === 'slide') return 'Diapositive ' + (el.num || '');
    return { frame: 'Zone', list: 'Liste à puces', card: 'Carte', note: 'Post-it', bubble: 'Commentaire', text: 'Texte', badge: 'Pastille', databox: 'Boîte de données' }[el.shape] || (AL.xshapeName && AL.xshapeName(el.shape)) || 'Forme';
  }

  E.renderProps = function () {
    if (!E.board || !props) return;
    const sel = selected();
    if (!sel.length) { props.classList.remove('on'); return; }
    const one = sel.length === 1 ? sel[0] : null;
    if (E.readonly) {
      props.innerHTML = '<div class="pp-head"><span>' + (one ? typeName(one) : sel.length + ' éléments') + '</span><div class="pp-acts">' + AL.ui('eye', 16) + '</div></div>' +
        (E.guest ? '<div class="pp-sec"><button type="button" class="btn primary full" data-guest="signup">' + AL.ui('user', 16) + '<span>Créer un compte pour modifier</span></button></div>' : '');
      return;
    }
    /* même objet : le panneau et la grille des emplacements restent là où on les a fait défiler */
    const cle = sel.map(function (e) { return e.id; }).join(','), meme = props.dataset.cle === cle, sv = {};
    if (meme) props.querySelectorAll('.pp-body, .rk-grid').forEach(function (n, i) { sv[n.className.split(' ')[0] + i] = [n.scrollLeft, n.scrollTop]; });
    props.innerHTML = one && one.locked ? '<div class="pp-head"><span>' + typeName(one) + '</span><div class="pp-acts">' + actBtn('lock', 'lock', 'Déverrouiller (Ctrl+Maj+L)') + '</div></div>'
      : sel.length > 1 ? multiProps(sel) : singleProps(sel[0]);
    props.dataset.cle = cle;
    if (meme) props.querySelectorAll('.pp-body, .rk-grid').forEach(function (n, i) { const v = sv[n.className.split(' ')[0] + i]; if (v) { n.scrollLeft = v[0]; n.scrollTop = v[1]; } });
    props.classList.add('on');
  };
  function singleProps(el) {
    let h = '<div class="pp-head"><span>' + typeName(el) + '</span><div class="pp-acts">' +
      (editField(el) ? actBtn('edit', 'edit', 'Modifier le texte (Entrée)') : '') + actBtn('dup', 'copy', 'Dupliquer (Ctrl+D)') + actBtn('front', 'front', 'Premier plan') + actBtn('back', 'back', 'Arrière-plan') +
      (el.group ? actBtn('ungroup', 'ungroup', 'Dégrouper') : '') + actBtn('lock', 'lock', 'Verrouiller (Ctrl+Maj+L)') + actBtn('del', 'trash', 'Supprimer (Suppr)') + '</div></div>';
    let b = '';
    if (el.type === 'shape') b = shapeProps(el);
    else if (el.type === 'icon') b = F.sec('Libellé', F.txt('Texte', 'label', el.label) + F.chk('Afficher le libellé', 'showLabel', el.showLabel !== false) + '<div class="pp-grid">' + F.num('Taille', 'fs', el.fs || 13) + '</div>' + F.chk('Gras', 'bold', el.bold) + F.color('Couleur du texte', 'color', el.color || P.K) + F.color('Fond du libellé', 'lbg', el.lbg || 'none', true)) +
      F.sec('Icône', (el.ui ? F.color('Couleur du pictogramme', 'icolor', el.icolor || P.B) : '') + F.sel('Fond', 'bg', el.bg || '', [['', 'Aucun'], ['circle', 'Cercle'], ['square', 'Carré']]) + (el.bg ? F.color('Couleur du fond', 'bgColor', el.bgColor || P.KL) : ''));
    else if (el.type === 'image' && el.mask) b = F.sec('Photo', '<button type="button" class="pp-btn" data-act="cvphoto">' + AL.ui('upload', 16) + (el.ph ? ' Mettre ma photo' : ' Changer la photo') + '</button>' + F.sel('Forme', 'mask', el.mask, [['rond', 'Ronde'], ['arrondi', 'Coins arrondis'], ['carre', 'Carrée'], ['arche', 'Arche'], ['hexa', 'Hexagone'], ['goutte', 'Galet']])) +
      F.sec('Cadrage', F.range('Zoom', 'pz', el.pz || 1, 1, 3, 0.02) + F.range('Gauche – droite', 'px', el.px == null ? 0.5 : el.px, 0, 1, 0.01) + F.range('Haut – bas', 'py', el.py == null ? 0.3 : el.py, 0, 1, 0.01)) + F.sec('Bordure', F.num('Épaisseur', 'sw', el.stroke && el.stroke !== 'none' ? el.sw || 0 : 0) + F.color('Couleur', 'stroke', el.stroke || 'none', true));
    else if (el.type === 'image') b = F.sec('Image', F.num('Opacité', 'opacityPct', el.opacity == null ? 100 : Math.round(el.opacity * 100), 5, '%') +
      (E.board && AL.TOOLS[E.board.tool] && AL.TOOLS[E.board.tool].metric ? '<div class="pp-grid">' + F.num('Largeur réelle', 'iw', +(el.w / 100).toFixed(2), 0.1, 'm') + '</div>' : '') + '<button type="button" class="pp-btn" data-act="tolib">' + AL.ui('library', 16) + ' Ajouter à ma bibliothèque</button>' + (el.credit ? '<p class="pp-credit">' + R.esc(el.credit) + '</p>' : ''));
    else if (el.type === 'emoji') b = F.sec('', F.num('Opacité', 'opacityPct', el.opacity == null ? 100 : Math.round(el.opacity * 100), 5, '%'));
    else if (el.type === 'widget') b = widgetProps(el);
    else if (el.type === 'link') b = linkProps(el);
    if (el.type !== 'image' && el.type !== 'emoji') b += fontSec(el);
    return h + '<div class="pp-body">' + b + '</div>';
  }
  function fontSec(el) {
    const FN = AL.FONTS; if (!FN) return '';
    return F.sec('Police', '<label class="pp-f"><span>Police</span><select data-k="font">' + FN.options(el.font || '') + '</select></label>');
  }
  function shapeProps(el) {
    const s = el.shape;
    if (s === 'frame' && el.fstyle === 'slide') {
      return F.sec('Diapositive', '<div class="pp-grid">' + F.num('Numéro', 'snum', el.num || 1, 1) + F.sel('Format', 'sfmt', slideFmt(el), [['169', '16:9'], ['43', '4:3'], ['a4', 'A4 paysage'], ['', 'Libre']]) + '</div>' + F.txt('Titre', 'title', el.title) +
        '<div class="pp-row"><button type="button" class="pp-btn" data-act="presfrom">' + AL.ui('present', 16) + ' Présenter depuis cette diapositive</button></div>') +
        F.sec('Couleurs', F.color('Fond de la page', 'fill', el.fill, true) + F.color('Repère', 'accent', el.accent));
    }
    if (s === 'frame') {
      return F.sec('Zone', F.txt('Titre', 'title', el.title) + F.txt('Sous-titre', 'subtitle', el.subtitle) + F.sel('Style', 'fstyle', el.fstyle || 'outline', [['band', 'Bandeau'], ['outline', 'Contour'], ['side', 'Bande latérale']]) +
        '<div class="pp-grid">' + F.txt('Lettre', 'letter', el.letter) + F.num('Taille du titre', 'fs', el.fs || 18) + '</div>' + '') +
        F.sec('Couleurs', F.color('Accent', 'accent', el.accent) + F.color('Fond', 'fill', el.fill, true));
    }
    if (s === 'list') {
      return F.sec('Liste', F.txt('Titre', 'title', el.title) + F.area('Points', 'text', el.text, 'Une ligne = un point. Début de ligne : * mise en avant · # titre de section · > ligne sans puce · ~ et ! lignes en couleur.', 6) +
        '<div class="pp-grid">' + F.sel('Puces', 'bullet', el.bullet || 'dot', [['dot', 'Points'], ['check', 'Coches'], ['num', 'Numéros'], ['none', 'Aucune']]) + F.num('Taille', 'fs', el.fs || 15) + '</div>') +
        F.sec('Couleurs', F.color('Accent', 'accent', el.accent) + F.color('Texte', 'color', el.color || P.K) + F.color('Bordure', 'stroke', el.stroke || 'none', true) + F.color('Fond', 'fill', el.fill, true));
    }
    let t = F.area('Texte', 'text', el.text, '', 3) + '<div class="pp-grid">' + F.num('Taille', 'fs', el.fs || 16) + F.sel('Alignement', 'align', el.align || 'center', [['left', 'Gauche'], ['center', 'Centre'], ['right', 'Droite']]) + '</div>' +
      F.chk('Gras', 'bold', el.bold) + F.chk('Italique', 'italic', el.italic) + F.color('Couleur du texte', 'color', el.color || P.K);
    if (s === 'card') t += F.num('Étape n° (0 = aucune)', 'num', el.num || 0);
    let out = F.sec('Texte', t);
    if (s !== 'text') {
      let st = (s === 'card' ? F.color('Accent', 'accent', el.accent) : '') + F.color('Fond', 'fill', el.fill, true) + F.color('Bordure', 'stroke', el.stroke, true) +
        '<div class="pp-grid">' + F.num('Épaisseur', 'sw', el.sw == null ? 2 : el.sw, 0.5) + F.sel('Trait', 'dash', el.dash || 'solid', DASHES) + '</div>';
      if (s === 'rect' || s === 'card') st += F.num('Arrondi des angles', 'radius', el.radius == null ? (s === 'card' ? 10 : 6) : el.radius);
      out += F.sec('Style', st);
    }
    return out;
  }
  /* Emplacements des stockages (racks, rack double par face, rack dynamique, accumulation, cantilevers, rayonnages, étagères, picking) :
     chaque emplacement au choix — chargé, palette vide (stockages à palettes) ou libre (clic pour changer) */
  const RK_NEXT = { c: 'v', v: '0', '0': 'c' }, RK_NEXT2 = { c: '0', v: '0', '0': 'c' };
  const RK_T = { c: 'palette chargée', v: 'palette vide', '0': 'libre' }, RK_T2 = { c: 'chargé', v: 'chargé', '0': 'libre' };
  const STO_SOL = { rack: 1, rack2: 1, drivein: 1, canti1: 1, canti2: 1 };
  const STO_COL = { rack: 'travée', rack2: 'travée', rackdyn: 'couloir', drivein: 'couloir', picking: 'couloir', rayonnage: 'module', rayonmi: 'case', etagerebac: 'bac' };
  function stoGridHTML(el) {
    const r = AL.stoSlots && AL.stoSlots(el); if (!r || !r.list.length) return null;
    const T = r.pal ? RK_T : RK_T2, c = { c: 0, v: 0, '0': 0 }, F = {}, sol = STO_SOL[el.ptype], cw = STO_COL[el.ptype] || '';
    r.list.forEach(function (q) {
      const m = /^([sb])(\d+)_(\d+)_(\d+)$/.exec(q.k); if (!m) return;
      const f = F[m[1]] || (F[m[1]] = { n: 0, nb: 0, np: 0 });
      f.n = Math.max(f.n, +m[2] + 1); f.nb = Math.max(f.nb, +m[3] + 1); f.np = Math.max(f.np, +m[4] + 1);
    });
    const faces = ['s', 'b'].filter(function (f) { return F[f]; });
    let html = '<div class="pp-sub">Emplacements</div>';
    faces.forEach(function (f, fi) {
      const g = F[f]; let rows = '';
      for (let j = g.n - 1; j >= 0; j--) {
        const lv = sol ? (j ? 'N' + j : 'Sol') : 'N' + (j + 1), lt = sol ? (j ? 'Niveau ' + j : 'Au sol') : 'Niveau ' + (j + 1);
        let row = '<div class="rk-row"><span class="rk-lv">' + lv + '</span><div class="rk-cells">';
        for (let i = 0; i < g.nb; i++) {
          let bay = '';
          for (let k = 0; k < g.np; k++) {
            const key = f + j + '_' + i + '_' + k; if (!(key in r.map)) continue;
            let st = SLOT_ST[r.map[key]] ? r.map[key] : 'c'; if (!r.pal && st === 'v') st = 'c'; c[st]++;
            bay += '<button type="button" class="rk-c rk-' + (st === '0' ? 'l' : st) + '" data-act="slot:' + key + '" title="' + lt + (cw && g.nb > 1 ? ', ' + cw + ' ' + (i + 1) : '') + (g.np > 1 ? ', place ' + (k + 1) : '') + ' : ' + T[st] + '"></button>';
          }
          if (bay) row += '<span class="rk-bay">' + bay + '</span>';
        }
        rows += row + '</div></div>';
      }
      html += (faces.length > 1 ? '<div class="rk-face">Face ' + (fi + 1) + '</div>' : '') + '<div class="rk-grid">' + rows + '</div>';
    });
    html += '<div class="rk-leg"><span><i class="rk-c rk-c"></i>' + (r.pal ? 'Chargée' : 'Chargé') + '</span>' + (r.pal ? '<span><i class="rk-c rk-v"></i>Vide</span>' : '') + '<span><i class="rk-c rk-l"></i>Libre</span></div>' +
      '<div class="pp-row rk-all"><button type="button" class="pp-btn" data-act="slots:c">Tout charger</button>' + (r.pal ? '<button type="button" class="pp-btn" data-act="slots:v">Palettes vides</button>' : '') + '<button type="button" class="pp-btn" data-act="slots:0">Tout libérer</button></div>';
    return { html: html, c: c, n: r.list.length, pal: r.pal };
  }
  const SLOT_ST = { c: 1, v: 1, '0': 1 };
  E.rackSlot = function (el, key, val) {
    if (!el || !AL.STO_SLOTS || !AL.STO_SLOTS[el.ptype] || E.readonly || el.locked || !/^[sb]\d{1,2}_\d{1,3}_\d{1,2}$/.test(key)) return;
    const r = AL.stoSlots(el); if (!r || !r.map[key]) return;
    const m = r.map;
    let nv = val || (r.pal ? RK_NEXT : RK_NEXT2)[m[key]] || 'c'; if (!SLOT_ST[nv] || (!r.pal && nv === 'v')) return;
    E.pushHist();
    m[key] = nv;
    const o = {}; Object.keys(m).forEach(function (k) { if (m[k] !== 'c') o[k] = m[k]; });
    el.slots = o; E.changed(); E.renderProps();
  };
  function rackSlots(el) {
    const L = Math.max(el.w, el.h), bay = el.bay || 270, nb = Math.max(1, Math.round(L / bay)), lev = el.lev || Math.max(2, Math.round(AL.planZ(el) / 150));
    return nb * lev * Math.max(1, Math.floor((L / nb - 10) / 85));
  }
  AL.rackSlots = rackSlots;
  function calcFor(el, ctx) {
    const d = el.data || {};
    if (el.kind === 'vsm-process') {
      const ct = R.num(d.ct), dispo = R.num(d.dispo), ouv = R.num(d.ouv) || ctx.ouv;
      const cap = ct ? ouv * 3600 * (dispo == null ? 100 : dispo) / 100 / ct : null;
      const ch = ct && ctx.takt ? ct / ctx.takt * 100 : null;
      return kpis([['Takt client', ctx.takt == null ? '–' : R.fmt(ctx.takt) + ' s'], ['Capacité', cap == null ? '–' : R.fmt(cap, 0) + ' pcs/j'], ['Charge / takt', ch == null ? '–' : R.fmt(ch, 0) + ' %', ch == null ? '' : ch > 100 ? 'bad' : ch > 85 ? 'warn' : 'ok']]) +
        (ch > 100 ? '<p class="pp-alert">Temps de cycle supérieur au takt : poste goulot.</p>' : '');
    }
    if (el.kind === 'vsm-stock') {
      const dd = R.stockDays(el, ctx);
      return kpis([['Délai d’attente', dd == null ? '–' : R.fmt(dd) + ' j'], ['Base de calcul', R.num(d.jours) != null ? 'Délai saisi' : (R.num(d.conso) ? 'Consommation saisie' : (ctx.demand ? 'Demande client' : '–'))]]);
    }
    if (el.kind === 'vsm-actor') {
      const tk = R.takt(d);
      return d.role === 'fournisseur' ? '' : kpis([['Takt time', tk == null ? '–' : R.fmt(tk) + ' s']]);
    }
    if (el.kind === 'vsm-timeline') {
      const s = ctx.summary;
      return kpis([['Lead time', R.fmt(s.lt, 2) + ' j'], ['Temps à valeur ajoutée', R.fmt(s.va, 0) + ' s'], ['Ratio VA', s.ratio == null ? '–' : R.fmt(s.ratio, 3) + ' %'], ['Takt client', ctx.takt == null ? '–' : R.fmt(ctx.takt) + ' s']]);
    }
    return '';
  }
  function widgetProps(el) {
    const d = el.data || {}, ctx = R.makeCtx(E.board), calc = '<div id="pp-calc">' + calcFor(el, ctx) + '</div>';
    switch (el.kind) {
      case 'vsm-process':
        return F.sec('Processus', F.txt('Nom', 'name', el.name) + '<div class="pp-grid">' + F.num('Temps de cycle', 'data.ct', d.ct, 0.1, 's') + F.num('Changement de série', 'data.co', d.co, 1, 'min') +
          F.num('Disponibilité', 'data.dispo', d.dispo, 1, '%') + F.num('Opérateurs', 'data.op', d.op) + F.num('Équipes', 'data.eq', d.eq) + F.num('Ouverture', 'data.ouv', d.ouv, 0.5, 'h/j') + F.num('Quantité produite', 'data.qte', d.qte, 1, 'pcs/j') + '</div>' +
          F.area('Autres données', 'data.notes', d.notes, 'Une donnée par ligne, ex. TT = 24 h', 2) + F.chk('Quick win (étoile rouge)', 'qw', el.qw) + F.color('Couleur de l’en-tête', 'accent', el.accent || P.B)) + F.sec('Calculs', calc);
      case 'vsm-stock':
        return F.sec('Stock', F.txt('Nom', 'name', el.name, 'facultatif') + '<div class="pp-grid">' + F.num('Quantité', 'data.qte', d.qte) + F.txt('Unité', 'data.unite', d.unite || 'pcs') +
          F.num('Consommation', 'data.conso', d.conso, 1, '/j') + F.num('Délai forcé', 'data.jours', d.jours, 0.1, 'j') + '</div>' + F.chk('Quick win (étoile rouge)', 'qw', el.qw)) + F.sec('Calculs', calc);
      case 'vsm-actor':
        return F.sec(d.role === 'fournisseur' ? 'Fournisseur' : 'Client', F.sel('Rôle', 'data.role', d.role || 'client', [['client', 'Client'], ['fournisseur', 'Fournisseur']]) + F.txt('Nom', 'name', el.name) +
          '<div class="pp-grid">' + F.num('Demande', 'data.demande', d.demande, 1, 'pcs/j') + F.num('Ouverture', 'data.ouv', d.ouv, 0.5, 'h/j') + '</div>' +
          F.area('Autres informations', 'data.notes', d.notes, 'Une ligne par information', 2) + F.color('Fond', 'fill', el.fill || (d.role === 'fournisseur' ? P.GL : P.BL))) + F.sec('Calculs', calc);
      case 'smartart': {
        const SA = AL.SMARTART, PA = AL.SMARTART_PALS, cur = SA[el.sa] ? el.sa : 'processus';
        const lay = AL.SMARTART_CATS.map(function (c) { return Object.keys(SA).filter(function (k) { return SA[k].cat === c; }).map(function (k) { return '<button type="button" class="pp-opt' + (k === cur ? ' on' : '') + '" data-k="sa" data-v="' + k + '" title="' + R.esc(c + ' : ' + SA[k].n) + '" aria-label="' + R.esc(SA[k].n) + '">' + AL.smartThumb(k) + '</button>'; }).join(''); }).join('');
        const pal = Object.keys(PA).map(function (k) {
          const P = PA[k], cs = P.o ? ['#FFFFFF', P.o] : P.g ? ['#0F4C81', '#3F70A0', '#87A6C0'] : P.c.slice(0, 4);
          return '<button type="button" class="pp-opt' + ((el.pal || 'couleurs') === k ? ' on' : '') + '" data-k="pal" data-v="' + k + '" title="' + R.esc(P.n) + '" aria-label="' + R.esc(P.n) + '">' + cs.map(function (c) { return '<span style="background:' + c + '"></span>'; }).join('') + '</button>';
        }).join('');
        return F.sec('Disposition', '<div class="pp-sa">' + lay + '</div>') +
          F.sec('Texte', F.area('Éléments', 'text', el.text, 'Une ligne par élément. Une tabulation ou un tiret au début de la ligne crée un sous-élément.', 7) + '<div class="pp-grid">' + F.num('Taille du texte', 'fs', el.fs || '', 1) + '</div>') +
          F.sec('Couleurs', '<div class="pp-sapal">' + pal + '</div>');
      }
      case 'pdca-wheel': case 'swot-center': {
        const L = el.kind === 'pdca-wheel' ? [['P', 'Planifier', P.B], ['D', 'Réaliser', P.G], ['C', 'Vérifier', P.Y], ['A', 'Agir', P.R]] : [['S', 'Forces', P.G], ['W', 'Faiblesses', P.Y], ['O', 'Opportunités', P.B], ['T', 'Menaces', P.R]];
        const c = el.cols || {};
        return F.sec('Couleurs', L.map(function (q) { return F.color(q[0] + ' · ' + q[1], 'cols.' + q[0], c[q[0]] || q[2]); }).join(''));
      }
      case 'plan': {
        const PT = AL.PLAN_TYPES || {}, d = PT[el.ptype] || {}, isW = AL.PLAN_WALL[el.ptype], isO = AL.PLAN_OPEN[el.ptype], isF = AL.PLAN_FLOOR[el.ptype];
        const L = Math.max(el.w, el.h), S = Math.min(el.w, el.h), Z = AL.planZ(el), m = function (v) { return +(v / 100).toFixed(2); }, M2 = function (v) { return v.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' m²'; };
        let g, mes;
        if (isW) {
          const ax = el.ax ? L - S : L;
          g = F.num('Longueur', 'ml', m(ax), 0.05, 'm') + F.num('Épaisseur', 'mt', S, 1, 'cm') + F.num('Hauteur', 'mz', m(Z), 0.05, 'm') + F.num('Rotation', 'rot', el.rot || 0, 15, '°') + F.num('Étages', 'et', el.et | 0, 1);
          mes = [['Longueur', AL.m2(ax / 100) + ' m'], ['Surface de mur', M2(ax * Z / 10000)]];
        } else if (isO) {
          g = F.num('Largeur', 'mw', m(el.w), 0.05, 'm') + F.num('Hauteur', 'mz', m(Z), 0.05, 'm') + F.num('Allège', 'ma', m(AL.planA(el)), 0.05, 'm') + F.num('Rotation', 'rot', el.rot || 0, 15, '°');
          mes = [['Passage', AL.m2(el.w / 100) + ' × ' + AL.m2(Z / 100) + ' m']];
        } else if (isF) {
          g = F.num('Largeur', 'mw', m(el.w), 0.05, 'm') + F.num('Profondeur', 'mh', m(el.h), 0.05, 'm') + F.num('Rotation', 'rot', el.rot || 0, 15, '°') + F.num('Taille du texte', 'fs', el.fs || '', 1) + (el.ptype === 'sol' && !el.zs ? F.num('Étages', 'et', el.et | 0, 1) : '');
          mes = [['Dimensions', AL.m2(el.w / 100) + ' × ' + AL.m2(el.h / 100) + ' m'], ['Surface', M2(AL.planArea(el))]];
        } else {
          g = F.num('Largeur', 'mw', m(el.w), 0.05, 'm') + F.num('Profondeur', 'mh', m(el.h), 0.05, 'm') + F.num('Hauteur', 'mz', m(Z), 0.05, 'm') + F.num('Rotation', 'rot', el.rot || 0, 15, '°') +
            F.num('Élévation', 'ma', m(AL.planA(el)), 0.05, 'm') + F.num('Taille du texte', 'fs', el.fs || '', 1);
          mes = [['Dimensions', AL.m2(el.w / 100) + ' × ' + AL.m2(el.h / 100) + ' × ' + AL.m2(Z / 100) + ' m'], ['Emprise au sol', M2(el.w * el.h / 10000)]];
        }
        let ex = '';
        if (['porte', 'porte2', 'coulissante', 'portefenetre', 'baie'].indexOf(el.ptype) >= 0) ex += '<div class="pp-row">' + (el.ptype !== 'porte2' && el.ptype !== 'portefenetre' ? '<button type="button" class="pp-btn" data-act="pflip:1">' + AL.ui('refresh', 16) + ' Côté</button>' : '') + '<button type="button" class="pp-btn" data-act="pflip:2">' + AL.ui('refresh', 16) + ' Sens d’ouverture</button></div>';
        if (el.ptype === 'rack' || el.ptype === 'rack2') ex += '<div class="pp-grid">' + F.num('Niveaux', 'lev', el.lev || Math.max(2, Math.round(Z / 150)), 1) + F.num('Travée', 'mbay', m(el.bay || 270), 0.05, 'm') + '</div>';
        else if (d.lev) ex += '<div class="pp-grid">' + F.num('Niveaux', 'lev', el.lev || d.lev, 1) + '</div>';
        if (AL.STO_SLOTS && AL.STO_SLOTS[el.ptype]) {
          const rk = stoGridHTML(el);
          if (rk) {
            ex += rk.html;
            mes.push(['Emplacements', String(rk.n)]);
            if (rk.pal) mes.push(['Palettes chargées', String(rk.c.c)], ['Palettes vides', String(rk.c.v)]); else mes.push(['Emplacements chargés', String(rk.c.c)]);
            mes.push(['Emplacements libres', String(rk.c['0'])]);
          }
        }
        if (el.ptype === 'modele3d') { const mm = AL.mod3d && AL.mod3d.find(el.mid); ex += mm ? '<div class="pp-row">Fichier ' + R.esc(mm.fmt) + '</div><div class="pp-row"><button type="button" class="pp-btn" data-act="mod3drm">' + AL.ui('trash', 16) + ' Retirer de Mes modèles 3D</button></div>' : '<div class="pp-row">Modèle importé sur un autre appareil : vue 3D simplifiée</div>'; }
        const rl = isW && el.ptype !== 'vitree' ? AL.REV_MUR : el.ptype === 'sol' ? AL.REV_SOL : d.revs === 'toit' ? AL.REV_TOIT : d.revs === 'sol' ? AL.REV_SOL : d.revs === 'mur' ? AL.REV_MUR : null;
        if (rl && AL.REV) ex += F.sel('Revêtement', 'rev', el.rev || d.rev || (el.ptype === 'sol' ? 'beton' : el.ptype === 'mur' && Z >= 400 ? 'bardage' : 'enduit'), rl.map(function (k) { return [k, AL.REV[k][0]]; }));
        if (ROOFS.indexOf(el.ptype) >= 0) ex += F.sel('Forme du toit', 'roofk', el.ptype, ROOFS.map(function (k) { return [k, (PT[k] || {}).t || k]; })) + '<div class="pp-row"><button type="button" class="pp-btn" data-act="rooffit">' + AL.ui('roof', 16) + ' Ajuster aux murs</button></div>';
        if (el.ptype === 'batlog') {
          const pr = AL.batlogParts(el, false), nq = pr.filter(function (q) { return q.ptype === 'sasquai'; }).length, np = pr.filter(function (q) { return q.ptype === 'portail'; }).length - nq;
          ex += '<div class="pp-grid">' + F.num('Quais', 'nq', nq, 1) + F.num('Portes de plain-pied', 'np', np, 1) + '</div>' + F.sel('Toiture', 'roof', el.roof || '2', AL.BATLOG_ROOF) +
            '<div class="pp-row"><button type="button" class="pp-btn" data-act="batsplit">' + AL.ui('ungroup', 16) + ' Décomposer en éléments</button></div>';
          mes.push(['Quais', String(nq)], ['Surface au sol', M2(el.w * el.h / 10000)]);
        }
        if (AL.planLevels(E.board)) ex += F.sel('Étage', 'lvset', el.lv | 0, AL.planLevels(E.board).map(function (q, i) { return [i, AL.planLvName(E.board, i)]; }));
        if (TOIT_RK[el.ptype]) ex += F.chk('Toiture', 'toit', !!el.toit) + F.chk('Galvanisé', 'galva', !!el.galva) + F.chk('Protections', 'prot', el.prot != null ? !!el.prot : !!(AL.STO_PROT || {})[el.ptype]);
        if (el.ptype === 'palette') ex += F.chk('Palette chargée', 'load', el.load !== false);
        else if (d.load) ex += F.chk('Avec chargement', 'load', el.load !== false);
        return F.sec(el.zs ? 'Zone de sol' : d.t || 'Objet', (isW ? '' : F.txt('Nom', 'name', el.name, 'facultatif')) + '<div class="pp-grid">' + g + '</div>' + ex +
          F.chk('Afficher les cotes', 'showDim', el.showDim !== false) + (AL.MODELS && AL.MODELS[el.ptype] || el.ptype === 'modele3d'
            ? F.color('Couleur', 'fill', AL.couleurOk(el.fill) ? el.fill : 'none', true).replace('title="Aucun"', 'title="Couleur d’origine" aria-label="Couleur d’origine"')
            : F.color('Couleur', 'fill', el.fill || (AL.PLAN_STYLE[el.ptype] || AL.PLAN_STYLE.vide)[0]))) +
          F.sec('Mesures', '<div id="pp-mes">' + kpis(mes) + '</div>');
      }
      case 'vsm-timeline':
        return F.sec('Résultats', calc);
      case 'legend': {
        const T = AL.TOOLS[E.board.tool], keys = Object.keys(AL.FLOWS).filter(function (k) { return ((T.flows || []).indexOf(k) >= 0) || (el.items || []).indexOf(k) >= 0; });
        if (E.board.tool === 'vsm' || (el.items || []).indexOf('qw') >= 0) keys.push('qw');
        return F.sec('Légende', F.txt('Titre', 'name', el.name) + keys.map(function (k) { return F.chk(k === 'qw' ? 'Quick win' : AL.FLOWS[k].label, 'items:' + k, (el.items || []).indexOf(k) >= 0); }).join(''));
      }
      default: return '';
    }
  }
  function linkProps(el) {
    const T = AL.TOOLS[E.board.tool], fl = (T.flows || ['physique', 'info', 'financier']).slice();
    if (el.flow && fl.indexOf(el.flow) < 0) fl.push(el.flow);
    return F.sec('Flux', F.sel('Type de flux', 'flow', el.flow || '', [['', 'Personnalisé']].concat(fl.map(function (k) { return [k, AL.FLOWS[k].label]; }))) +
      F.txt('Libellé', 'label', el.label, 'ex. Commandes') + '<div class="pp-grid">' + F.num('Taille du libellé', 'fs', el.fs || 13) + F.num('Position', 'ltPct', Math.round((el.lt == null ? 0.5 : el.lt) * 100), 5, '%') + '</div>') +
      (el.via && el.via.length ? F.sec('Tracé personnalisé', '<button type="button" class="pp-btn" data-act="clearvia">' + AL.ui('line', 16) + ' Revenir à un tracé automatique</button>') : '') +
      F.sec('Tracé', '<div class="pp-grid">' + F.sel('Forme', 'route', el.route || 'straight', [['straight', 'Droit'], ['elbow', 'Coudé'], ['curve', 'Courbe']]) +
        F.sel('Style', 'style', el.style || 'solid', [['solid', 'Continu'], ['dashed', 'Tirets'], ['dotted', 'Pointillés'], ['dashdot', 'Mixte'], ['push', 'Poussé (VSM)'], ['electronic', 'Électronique (VSM)']]) +
        F.num('Épaisseur', 'width', el.width || 2, 0.5) + (el.route === 'elbow' ? F.sel('Orientation', 'dir', el.dir || '', [['', 'Automatique'], ['h', 'Horizontale d’abord'], ['v', 'Verticale d’abord']]) : '') + '</div>' + F.chk('Flèche à l’arrivée', 'arrowEnd', el.arrowEnd !== false) + F.chk('Flèche au départ', 'arrowStart', !!el.arrowStart) + F.color('Couleur', 'color', el.color));
  }
  function multiProps(sel) {
    const grouped = sel.some(function (e) { return e.group; });
    let h = '<div class="pp-head"><span>' + sel.length + ' éléments</span><div class="pp-acts">' + actBtn('dup', 'copy', 'Dupliquer (Ctrl+D)') + actBtn('front', 'front', 'Premier plan') + actBtn('back', 'back', 'Arrière-plan') + actBtn('del', 'trash', 'Supprimer (Suppr)') + '</div></div><div class="pp-body">';
    h += F.sec('Aligner et répartir', '<div class="pp-row">' + [['l', 'alignL', 'Aligner à gauche'], ['ch', 'alignCH', 'Centrer horizontalement'], ['r', 'alignR', 'Aligner à droite'], ['t', 'alignT', 'Aligner en haut'], ['cv', 'alignCV', 'Centrer verticalement'], ['b', 'alignB', 'Aligner en bas']].map(function (a) { return actBtn('align:' + a[0], a[1], a[2]); }).join('') + '</div>' +
      '<div class="pp-row">' + actBtn('align:dh', 'distH', 'Répartir horizontalement') + actBtn('align:dv', 'distV', 'Répartir verticalement') + '<span class="grow"></span><button type="button" class="pp-btn" data-act="' + (grouped ? 'ungroup' : 'group') + '">' + AL.ui(grouped ? 'ungroup' : 'group', 16) + (grouped ? ' Dégrouper' : ' Grouper') + '</button></div>');
    h += F.sec('Couleurs', F.color('Fond des formes', 'fill', '', true) + F.color('Bordure / trait', 'stroke', '', true));
    const et = sel.filter(function (e) { return isPlan(e) && ((e.ptype === 'sol' && !e.zs) || AL.PLAN_WALL[e.ptype]); });
    if (et.length) { const v = et[0].et | 0; h += F.sec('Étages', '<div class="pp-grid">' + F.num('Étages', 'et', et.every(function (e) { return (e.et | 0) === v; }) ? v : '', 1) + '</div>'); }
    return h + '</div>';
  }
  function onPropInput(e) {
    const t = e.target, k = t.dataset && t.dataset.k; if (!k) return;
    let v;
    if (t.type === 'checkbox') v = t.checked;
    else if (t.type === 'range') v = parseFloat(t.value);
    else if (t.type === 'number') { v = t.value === '' ? '' : parseFloat(t.value); if (v !== '' && isNaN(v)) return; }
    else v = t.value;
    setProp(k, v);
  }
  function onPropClick(e) {
    const s = e.target.closest('.sw[data-k]');
    if (s) { setProp(s.dataset.k, s.dataset.v); s.parentNode.querySelectorAll('.sw').forEach(function (x) { x.classList.toggle('on', x === s); }); return; }
    const o = e.target.closest('.pp-opt[data-k]');
    if (o) { setProp(o.dataset.k, o.dataset.v); o.parentNode.querySelectorAll('.pp-opt').forEach(function (x) { x.classList.toggle('on', x === o); }); return; }
    const a = e.target.closest('[data-act]'); if (a) E.action(a.dataset.act);
  }
  /* Propriétés du plan : dimensions en m, gardées centrées (les objets tournés ne se décalent pas) */
  function planProp(el, k, v) {
    const cx = el.x + el.w / 2, cy = el.y + el.h / 2, rec = function () { el.x = Math.round(cx - el.w / 2); el.y = Math.round(cy - el.h / 2); };
    const long = el.w >= el.h ? 'w' : 'h', short = long === 'w' ? 'h' : 'w';
    if (k === 'mw' || k === 'mh') { if (v === '' || !(v > 0)) return true; el[k === 'mw' ? 'w' : 'h'] = Math.max(5, Math.round(v * 100)); rec(); return true; }
    if (k === 'ml') { if (!(v > 0)) return true; el[long] = Math.max(10, Math.round(v * 100 + (el.ax ? el[short] : 0))); rec(); return true; }
    if (k === 'mt') { if (!(v > 0)) return true; const ax = el.ax ? el[long] - el[short] : 0; el[short] = Math.max(2, Math.round(v)); if (el.ax) el[long] = ax + el[short]; rec(); return true; }
    if (k === 'mz') { if (v === '') delete el.hz; else if (v >= 0) el.hz = Math.round(v * 100); return true; }
    if (k === 'ma') { delete el.pose; if (v === '') { delete el.alt; delete el.altm; } else if (v >= 0) { el.alt = Math.round(v * 100); el.altm = 1; } return true; }
    if (k === 'lev') { if (v === '') delete el.lev; else el.lev = Math.max(1, Math.min(12, Math.round(v))); return true; }
    if (k === 'mbay') { if (v === '' || !(v > 0)) delete el.bay; else el.bay = Math.max(50, Math.round(v * 100)); return true; }
    if (k === 'load') { if (v) delete el.load; else el.load = false; return true; }
    if (k === 'lvset') {
      const L = AL.planLevels(E.board);
      if (L) { el.lv = Math.max(0, Math.min(L.length - 1, parseInt(v, 10) || 0)); setTimeout(function () { E.sel = new Set(Array.from(E.sel).filter(function (id) { const x = E.get(id); return x && onLv(x); })); renderOverlay(); E.renderProps(); }, 0); }
      return true;
    }
    if (k === 'roofk') { if (ROOFS.indexOf(v) >= 0 && ROOFS.indexOf(el.ptype) >= 0) { el.ptype = v; if (v === 'toitplat') el.hz = 90; else if (v === 'toitshed') el.hz = Math.max(el.hz || 0, 250); setTimeout(E.renderProps, 0); } return true; }
    if (k === 'nq' || k === 'np') { if (v === '') delete el[k]; else el[k] = Math.max(0, Math.min(40, Math.round(v))); return true; }
    if (k === 'roof') { if (AL.BATLOG_ROOF.some(function (q) { return q[0] === v; })) el.roof = v; return true; }
    return false;
  }
  function setProp(k, v) {
    if (E.readonly) return;
    const sel = selected(); if (!sel.length) return;
    E.pushHist('prop:' + k + ':' + Array.from(E.sel).join(','));
    let rerender = false;
    const etNew = [];
    sel.forEach(function (el) {
      /* étages d'une pièce, d'une maison (plusieurs pièces) ou d'un mur */
      if (k === 'et') {
        if (!isPlan(el) || !((el.ptype === 'sol' && !el.zs) || AL.PLAN_WALL[el.ptype])) return;
        const n = Math.max(0, Math.min(AL.ET_MAX || 9, Math.round(+v || 0))), was = el.et | 0;
        if (n) el.et = n; else delete el.et;
        if (el.ptype === 'sol' && n) etNew.push({ el: el, was: was });
        rerender = true; return;
      }
      if (k.indexOf('cols.') === 0) { el.cols = Object.assign({}, el.cols); el.cols[k.slice(5)] = v; return; }
      if (k.indexOf('data.') === 0) { el.data = el.data || {}; el.data[k.slice(5)] = v; autoFit(el); if (k === 'data.role') rerender = true; return; }
      if (k.indexOf('items:') === 0) {
        const key = k.slice(6), all = Object.keys(AL.FLOWS).concat(['qw']);
        el.items = (el.items || []).filter(function (x) { return x !== key; });
        if (v) el.items.push(key);
        el.items.sort(function (a, b) { return all.indexOf(a) - all.indexOf(b); });
        el.h = 64 + el.items.length * 34; return;
      }
      if (k === 'flow') { if (v) AL.applyFlow(el, v); else el.flow = ''; rerender = true; return; }
      if (k === 'snum' && isSlide(el)) { if (v > 0) moveSlide(el, Math.round(v) - 1); rerender = true; return; }
      if (k === 'sfmt' && isSlide(el)) { if (SL_RATIO[v]) { const cy = el.y + el.h / 2; el.h = Math.round(el.w / SL_RATIO[v]); el.y = Math.round(cy - el.h / 2); } return; }
      if (k === 'route' || k === 'bg') rerender = true;
      if (k === 'font') { if (!v) { delete el.font; } else { el.font = v; if (AL.FONTS) AL.FONTS.loadWeb(v, function () { R.clearCache(); if (el.cv) autoFit(el); E.render(); }); } autoFit(el); rerender = true; return; }
      if (k === 'route' && el.type === 'link') delete el.via;
      if (k === 'ltPct') { el.lt = Math.max(0, Math.min(100, v === '' ? 50 : v)) / 100; return; }
      if (k === 'opacityPct') { el.opacity = Math.max(0.05, Math.min(1, (v === '' ? 100 : v) / 100)); return; }
      if (k === 'stroke' && el.type === 'link') { if (v !== 'none') el.color = v; return; }
      if (el.type === 'widget' && el.kind === 'plan' && k === 'toit') { if (v) { el.toit = 1; el.galva = 1; } else delete el.toit; rerender = true; return; }
      if (el.type === 'widget' && el.kind === 'plan' && k === 'galva') { if (v) el.galva = 1; else delete el.galva; return; }
      if (el.type === 'widget' && el.kind === 'plan' && k === 'prot') { el.prot = !!v; return; }
      if (el.type === 'widget' && el.kind === 'plan' && planProp(el, k, v)) return;
      if ((k === 'mw' || k === 'mh') && el.type === 'widget') { if (v === '' || !(v > 0)) return; el[k === 'mw' ? 'w' : 'h'] = Math.max(5, Math.round(v * 100)); rerender = true; return; }
      if (k === 'iw' && el.type === 'image') { if (!(v > 0)) return; const r = el.h / el.w, cx = el.x + el.w / 2, cy = el.y + el.h / 2; el.w = Math.round(v * 100); el.h = Math.round(el.w * r); el.x = Math.round(cx - el.w / 2); el.y = Math.round(cy - el.h / 2); return; }
      if (k === 'fs' && v === '' && el.kind === 'plan') { delete el.fs; return; }
      if (el.type === 'image' && el.mask && k === 'sw' && v > 0 && (!el.stroke || el.stroke === 'none')) el.stroke = '#FFFFFF';
      if (el.type === 'image' && el.mask && k === 'stroke' && !(el.sw > 0)) el.sw = 4;
      if (k === 'fill' && el.type !== 'shape' && !(el.type === 'widget' && (el.kind === 'vsm-actor' || el.kind === 'plan'))) return;
      if (k === 'fill' && v === 'none' && el.type === 'widget' && el.kind === 'plan') { delete el.fill; return; }   /* couleur d'origine */
      if (k === 'rot') { if (v === '' || el.type === 'link') return; el.rot = ((Math.round(+v) % 360) + 360) % 360; return; }
      if (k === 'x' || k === 'y' || k === 'w' || k === 'h') { if (v === '' || el.type === 'link') return; el[k] = (k === 'w' || k === 'h') ? Math.max(8, v) : v; if (k === 'w' && el.type === 'icon' && el.ifit && !el.bg) el.h = R.iconFitH(el); return; }
      if (el.type === 'link' && (k === 'color' || k === 'style' || k === 'width')) el.flow = '';
      const bas = el.y + el.h;
      el[k] = v;
      if (k === 'text' || k === 'fs' || k === 'bold' || k === 'title' || k === 'num' || k === 'bullet' || k === 'label' || k === 'showLabel') { autoFit(el); if (el.cv && estCV()) AL.CV.pousse(el, bas); }
    });
    if (etNew.length) etEscaliers(etNew);
    E.changed();
    if (rerender) setTimeout(E.renderProps, 0);
    const pm = document.getElementById('pp-mes');
    if (pm && sel.length === 1 && sel[0].kind === 'plan') { const t = document.createElement('div'); t.innerHTML = widgetProps(sel[0]); const n = t.querySelector('#pp-mes'); if (n) pm.innerHTML = n.innerHTML; }
    const c = document.getElementById('pp-calc');
    if (c && sel.length === 1 && sel[0].type === 'widget') c.innerHTML = calcFor(sel[0], R.makeCtx(E.board));
  }

  /* ================= Exports ================= */
  function fileBase(b) { return ((b || E.board).name || 'tableau').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'tableau'; }
  E.svgString = function (board) {
    board = board || E.board;
    const b = R.boardBounds(board), pad = 40, x = Math.floor(b.x - pad), y = Math.floor(b.y - pad), w = Math.ceil(b.w + 2 * pad), h = Math.ceil(b.h + 2 * pad);
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + w + '" height="' + h + '" viewBox="' + x + ' ' + y + ' ' + w + ' ' + h + '"><defs>' + R.DEFS + '</defs>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#ffffff"/>' + R.renderBoard(board, {}) + '</svg>';
  };
  E.exportSVG = function () { if (estCV()) { E.commitText(); AL.CV.exporte('svg'); return; } AL.download(fileBase() + '.svg', E.svgString(), 'image/svg+xml'); };
  E.exportPNG = function () {
    if (estCV()) { E.commitText(); AL.CV.exporte('png'); return; }
    const s = E.svgString(), img = new Image();
    img.onload = function () {
      try {
        const k = Math.min(2, 6000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (bl) { if (bl) AL.download(fileBase() + '.png', bl); else AL.toast('Export PNG impossible : utilisez l’export SVG', 'error'); }, 'image/png');
      } catch (err) { AL.toast('Export PNG bloqué par le navigateur : utilisez l’export SVG ou PDF', 'error'); }
    };
    img.onerror = function () { AL.toast('Export PNG impossible : utilisez l’export SVG', 'error'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  };
  /* PDF A4 (paysage ou portrait selon le tableau), généré dans le navigateur sans bibliothèque externe */
  function pdfText(t) {
    let h = 'FEFF';
    for (let i = 0; i < t.length; i++) h += ('000' + t.charCodeAt(i).toString(16)).slice(-4);
    return '<' + h.toUpperCase() + '>';
  }
  function buildPDF(jpg, iw, ih, title) {
    const land = iw >= ih, PW = land ? 842 : 595, PH = land ? 595 : 842, m = 22;
    const k = Math.min((PW - 2 * m) / iw, (PH - 2 * m) / ih), w = iw * k, h = ih * k, x = (PW - w) / 2, y = (PH - h) / 2;
    const cs = 'q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' cm /Im0 Do Q';
    const parts = [], offs = [];
    let len = 0;
    function add(p) {
      let u = p;
      if (typeof p === 'string') { u = new Uint8Array(p.length); for (let i = 0; i < p.length; i++) u[i] = p.charCodeAt(i) & 255; }
      parts.push(u); len += u.length;
    }
    function obj(n, body) { offs[n] = len; add(n + ' 0 obj\n'); body.forEach(add); add('\nendobj\n'); }
    add('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n');
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
    obj(3, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>']);
    obj(4, ['<< /Type /XObject /Subtype /Image /Width ' + iw + ' /Height ' + ih + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n', jpg, '\nendstream']);
    obj(5, ['<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream']);
    obj(6, ['<< /Title ' + pdfText(title) + ' /Author ' + pdfText('MOULID HUSSEIN Badri') + ' /Creator ' + pdfText('Atelier BMH') + ' >>']);
    const xref = len;
    let t = 'xref\n0 7\n0000000000 65535 f \n';
    for (let n = 1; n <= 6; n++) t += ('0000000000' + offs[n]).slice(-10) + ' 00000 n \n';
    add(t + 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  /* PDF des diapositives : une page par diapositive, au format de la page */
  function buildPDFPages(pages, title) {
    const parts = [], offs = [];
    let len = 0;
    function add(p) {
      let u = p;
      if (typeof p === 'string') { u = new Uint8Array(p.length); for (let i = 0; i < p.length; i++) u[i] = p.charCodeAt(i) & 255; }
      parts.push(u); len += u.length;
    }
    function obj(n, body) { offs[n] = len; add(n + ' 0 obj\n'); body.forEach(add); add('\nendobj\n'); }
    const n = pages.length, kids = [];
    for (let i = 0; i < n; i++) kids.push((4 + i * 3) + ' 0 R');
    add('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n');
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, ['<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>']);
    obj(3, ['<< /Title ' + pdfText(title) + ' /Author ' + pdfText('MOULID HUSSEIN Badri') + ' /Creator ' + pdfText('Atelier BMH') + ' >>']);
    pages.forEach(function (p, i) {
      const PW = 842, PH = Math.round(842 * p.ih / p.iw), o = 4 + i * 3, cs = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
      obj(o, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (o + 1) + ' 0 R >> >> /Contents ' + (o + 2) + ' 0 R >>']);
      obj(o + 1, ['<< /Type /XObject /Subtype /Image /Width ' + p.iw + ' /Height ' + p.ih + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n', p.jpg, '\nendstream']);
      obj(o + 2, ['<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream']);
    });
    const tot = 4 + n * 3, xref = len;
    let t = 'xref\n0 ' + tot + '\n0000000000 65535 f \n';
    for (let k = 1; k < tot; k++) t += ('0000000000' + offs[k]).slice(-10) + ' 00000 n \n';
    add(t + 'trailer\n<< /Size ' + tot + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function slideJPG(board, q) {
    return new Promise(function (ok, ko) {
      const W = 1600, H = Math.round(W * q.h / q.w), body = R.renderBoard(board, {});
      const s = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + W + '" height="' + H + '" viewBox="' + q.x + ' ' + q.y + ' ' + q.w + ' ' + q.h + '"><defs>' + R.DEFS + '</defs><style>.sl-bd,.sl-tab{display:none}</style>' +
        '<rect x="' + q.x + '" y="' + q.y + '" width="' + q.w + '" height="' + q.h + '" fill="#ffffff"/>' + body + '</svg>';
      const img = new Image();
      img.onload = function () {
        try {
          const c = document.createElement('canvas'); c.width = W; c.height = H;
          const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
          c.toBlob(function (bl) {
            if (!bl) { ko(); return; }
            const fr = new FileReader(); fr.onload = function () { ok({ jpg: new Uint8Array(fr.result), iw: W, ih: H }); }; fr.onerror = ko; fr.readAsArrayBuffer(bl);
          }, 'image/jpeg', 0.92);
        } catch (err) { ko(err); }
      };
      img.onerror = ko;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    });
  }
  E.exportSlidesPDF = function (board) {
    board = board || E.board;
    const sl = slidesOf(board); if (!sl.length) { E.exportPDF(board); return; }
    const pages = [];
    sl.reduce(function (p, q) { return p.then(function () { return slideJPG(board, q).then(function (pg) { pages.push(pg); }); }); }, Promise.resolve())
      .then(function () { AL.download(fileBase(board) + ' – diapositives.pdf', buildPDFPages(pages, board.name || 'Présentation')); })
      .catch(function () { AL.toast('Export des diapositives impossible : utilisez l’export PDF', 'error'); });
  };
  E.exportPDF = function (board) {
    board = board || E.board;
    if (board.tool === 'cv' && AL.CV) { if (E.editing) E.commitText(); AL.CV.exporte('pdf', board); return; }
    const s = E.svgString(board), img = new Image();
    img.onload = function () {
      try {
        const k = Math.min(3, 3600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (bl) {
          if (!bl) { printPDF(board); return; }
          const fr = new FileReader();
          fr.onload = function () { AL.download(fileBase(board) + '.pdf', buildPDF(new Uint8Array(fr.result), c.width, c.height, board.name || 'Tableau')); };
          fr.readAsArrayBuffer(bl);
        }, 'image/jpeg', 0.92);
      } catch (err) { printPDF(board); }
    };
    img.onerror = function () { printPDF(board); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  };
  function printPDF(board) {
    const s = E.svgString(board).replace(/^<\?xml[^>]*>\s*/, ''), w = window.open('', '_blank');
    if (!w) { AL.toast('Autorisez les fenêtres pop-up pour exporter en PDF', 'error'); return; }
    w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + R.esc(board.name) + '</title><style>@page{size:A4 landscape;margin:8mm}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center;font-family:Segoe UI,Arial,sans-serif}svg{max-width:100%;max-height:96vh;width:auto;height:auto}</style></head><body>' + s + '</body></html>');
    w.document.close();
    setTimeout(function () { try { w.focus(); w.print(); } catch (err) { /* fenêtre fermée */ } }, 400);
  };
  /* ================= Menu contextuel (clic droit, à la manière de Miro) ================= */
  let cmEl = null, styleClip = null;
  const STYLE_KEYS = ['font', 'fill', 'stroke', 'sw', 'dash', 'radius', 'opacity', 'shadow', 'color', 'fs', 'bold', 'italic', 'align', 'valign', 'accent', 'icolor', 'bg', 'bgColor', 'titleColor', 'bcolor', 'hcolor', 'fstyle', 'cols'];
  const LINK_KEYS = ['font', 'color', 'width', 'style', 'dashColor', 'route', 'arrowEnd', 'arrowStart', 'capEnd', 'capStart', 'flow', 'fs'];
  const clone = function (v) { return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; };
  function cmItem(id, label, sc, dis) { return '<button type="button" class="cm-i' + (dis ? ' dis' : '') + '" data-cm="' + id + '"' + (dis ? ' disabled' : '') + '><span>' + label + '</span>' + (sc ? '<kbd>' + sc + '</kbd>' : '') + '</button>'; }
  function cmSub(label, inner) { return '<div class="cm-sub"><button type="button" class="cm-i cm-has"><span>' + label + '</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button><div class="cm-m cm-subm">' + inner + '</div></div>'; }
  const CM_SEP = '<div class="cm-sep"></div>';
  function withLinks(sel) {
    const ids = new Set(sel.map(function (e) { return e.id; }));
    E.board.elements.forEach(function (e) { if (e.type === 'link' && e.from && e.to && ids.has(e.from.id) && ids.has(e.to.id)) ids.add(e.id); });
    return E.board.elements.filter(function (e) { return ids.has(e.id); });
  }
  function infoHTML(sel) {
    const row = function (a, b) { return '<div class="cm-info"><span>' + a + '</span><b>' + b + '</b></div>'; };
    if (sel.length === 1) {
      const el = sel[0];
      if (el.type === 'link') return row('Type', typeName(el)) + row('Verrouillé', el.locked ? 'Oui' : 'Non');
      return row('Type', typeName(el)) + row('X', Math.round(el.x)) + row('Y', Math.round(el.y)) + row('Largeur', Math.round(el.w)) + row('Hauteur', Math.round(el.h)) +
        row('Rotation', (el.rot || 0) + '°') + row('Verrouillé', el.locked ? 'Oui' : 'Non') + (el.url ? row('Lien', R.esc(el.url.length > 34 ? el.url.slice(0, 33) + '…' : el.url)) : '');
    }
    const b = R.boardBounds({ elements: sel });
    return row('Éléments', sel.length) + row('Largeur', Math.round(b.w)) + row('Hauteur', Math.round(b.h));
  }
  function menuHTML(sel) {
    if (E.readonly) return cmItem('copy', 'Copier', 'Ctrl + C', !sel.length) + cmItem('copyimg', 'Copier en tant qu’image', 'Ctrl + Maj + C', !sel.length) + (sel.length ? CM_SEP + cmSub('Info', infoHTML(sel)) : '');
    if (!sel.length) {
      return cmItem('paste', 'Coller', 'Ctrl + V', !E.clip) + cmItem('all', 'Tout sélectionner', 'Ctrl + A') + CM_SEP +
        cmItem('grid', E.grid ? 'Masquer la grille' : 'Afficher la grille', 'G') + cmItem('fit', 'Ajuster à l’écran', 'Maj + 1');
    }
    const one = sel.length === 1 ? sel[0] : null, locked = sel.some(function (e) { return e.locked; }), shapes = sel.filter(function (e) { return e.type !== 'link'; });
    const AL_ = [['l', 'Aligner à gauche'], ['ch', 'Centrer horizontalement'], ['r', 'Aligner à droite'], ['t', 'Aligner en haut'], ['cv', 'Centrer verticalement'], ['b', 'Aligner en bas'], ['dh', 'Répartir horizontalement'], ['dv', 'Répartir verticalement']];
    return cmItem('copy', 'Copier', 'Ctrl + C') + cmItem('cut', 'Couper', 'Ctrl + X', locked) + cmItem('paste', 'Coller', 'Ctrl + V', !E.clip) +
      cmItem('copylink', 'Copier le lien', 'Ctrl + Alt + Maj + C', !one) + cmItem('copyimg', 'Copier en tant qu’image', 'Ctrl + Maj + C') +
      cmItem('dup', 'Dupliquer', 'Ctrl + D') + cmItem('del', 'Supprimer', 'Suppr', locked) + CM_SEP +
      cmItem('comment', 'Ajouter un commentaire') + cmItem('copystyle', 'Copier le style', 'Ctrl + Alt + C', !one) +
      cmItem('pastestyle', 'Coller le style', 'Ctrl + Alt + V', !styleClip) + cmItem('clear', 'Effacer le contenu', 'Ctrl + Retour arrière', locked) + CM_SEP +
      cmSub('Organiser', cmItem('fwd', 'Avancer', 'Maj + PgUp') + cmItem('front', 'Mettre au premier plan', 'PgUp') + cmItem('bwd', 'Reculer', 'Maj + PgDn') + cmItem('back', 'Mettre à l’arrière-plan', 'PgDn') + CM_SEP +
        cmItem('group', 'Grouper', 'Ctrl + G', shapes.length < 2) + cmItem('ungroup', 'Dégrouper', 'Ctrl + Maj + G', !sel.some(function (e) { return e.group; }))) +
      cmSub('Aligner', AL_.map(function (a) { return cmItem('al:' + a[0], a[1], '', shapes.length < (a[0].charAt(0) === 'd' ? 3 : 2)); }).join('')) + CM_SEP +
      cmItem('url', one && one.url ? 'Modifier le lien' : 'Lier', 'Ctrl + Alt + K', !one || one.type === 'link') + (one && one.url ? cmItem('unurl', 'Retirer le lien') : '') +
      cmItem('lock', locked ? 'Déverrouiller' : 'Verrouiller', 'Ctrl + Maj + L') + cmItem('frame', 'Créer un cadre', '', !shapes.length) + cmItem('slide', 'Créer une diapositive', '', !shapes.length) + CM_SEP +
      cmItem('snip', 'Enregistrer comme modèle') + CM_SEP +
      cmSub('Info', infoHTML(sel));
  }
  function closeMenu() { if (cmEl) cmEl.classList.remove('on'); }
  let cmPt = null;
  function openMenu(e) {
    e.preventDefault();
    if (!E.board) return;
    cmPt = wpt(e);
    E.commitText(); closeFlyout();
    if (!cmEl) {
      cmEl = document.createElement('div'); cmEl.className = 'cm-m cm-root'; document.body.appendChild(cmEl);
      cmEl.addEventListener('click', function (ev) { const b = ev.target.closest('[data-cm]'); if (!b || b.disabled) return; closeMenu(); cmAction(b.dataset.cm); });
      cmEl.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      document.addEventListener('pointerdown', function (ev) { if (cmEl.classList.contains('on') && !ev.target.closest('.cm-root')) closeMenu(); }, true);
      window.addEventListener('blur', closeMenu); window.addEventListener('resize', closeMenu);
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeMenu(); }, true);
      svg.addEventListener('wheel', closeMenu, { passive: true });
    }
    const under = document.elementsFromPoint(e.clientX, e.clientY);
    let g = null, onSel = false;
    for (let i = 0; i < under.length && !g; i++) {
      const n = under[i];
      if (n.closest && n.closest('#al-overlay [data-handle]')) onSel = true;
      const gg = n.closest && n.closest('#al-content > g[data-id]');
      if (gg) g = gg;
    }
    if (g) { if (!E.sel.has(g.dataset.id)) selectIds([g.dataset.id]); }
    else if (!onSel) { E.sel = new Set(); renderOverlay(); E.renderProps(); }
    cmEl.innerHTML = menuHTML(selected());
    cmEl.classList.remove('flip'); cmEl.style.left = '0px'; cmEl.style.top = '0px'; cmEl.classList.add('on');
    const w = cmEl.offsetWidth, h = cmEl.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    cmEl.style.left = Math.max(6, Math.min(e.clientX, vw - w - 6)) + 'px';
    cmEl.style.top = Math.max(6, Math.min(e.clientY, vh - h - 6)) + 'px';
    if (e.clientX + w + 240 > vw) cmEl.classList.add('flip');
  }
  function copyText(t) {
    const legacy = function () {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0;left:-9999px'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove(); return ok;
    };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { return true; }, legacy);
    return Promise.resolve(legacy());
  }
  function rasterBlob(svgText, cb) {
    const img = new Image();
    img.onload = function () {
      const k = Math.min(2, 4000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g2 = c.getContext('2d'); g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, c.width, c.height); g2.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(cb, 'image/png');
    };
    img.onerror = function () { cb(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  }
  function copyImage(sel) {
    const pseudo = { elements: withLinks(sel), tool: E.board.tool, name: E.board.name }, s = E.svgString(pseudo);
    const p = new Promise(function (res) { rasterBlob(s, res); });
    const fallback = function () { p.then(function (bl) { if (bl) { AL.download(fileBase() + '-selection.png', bl, 'image/png'); AL.toast('Image téléchargée'); } }); };
    if (navigator.clipboard && window.ClipboardItem && window.isSecureContext) {
      try {
        navigator.clipboard.write([new window.ClipboardItem({ 'image/png': p.then(function (bl) { if (!bl) throw new Error('image'); return bl; }) })])
          .then(function () { AL.toast('Image copiée'); }, fallback);
      } catch (err) { fallback(); }
    } else fallback();
  }
  E.focusEl = function (id) {
    const el = E.get(id); if (!el) return;
    E.sel = new Set([id]);
    const sw = svg.clientWidth, sh = svg.clientHeight;
    E.view.x = sw / 2 - (el.x + el.w / 2) * E.view.z; E.view.y = sh / 2 - (el.y + el.h / 2) * E.view.z;
    applyView(); renderOverlay(); E.renderProps();
  };
  function boundsOf(list) { return R.boardBounds({ elements: list }); }
  function addComment(sel) {
    const shapes = sel.filter(function (e) { return e.type !== 'link'; });
    let x, y;
    if (shapes.length) { const b = boundsOf(shapes); x = b.x + b.w + 14; y = b.y - 30; }
    else { const r = svg.getBoundingClientRect(); x = (r.width / 2 - E.view.x) / E.view.z; y = (r.height / 2 - E.view.y) / E.view.z; }
    const c = AL.mk.shape('bubble', Math.round(x), Math.round(y));
    E.pushHist(); E.board.elements.push(c); E.sel = new Set([c.id]); E.changed(); E.renderProps();
    setTimeout(function () { E.editText(c); }, 30);
  }
  function copyStyle(el) {
    if (!el) return;
    const keys = el.type === 'link' ? LINK_KEYS : STYLE_KEYS, v = {};
    keys.forEach(function (k) { if (el[k] !== undefined) v[k] = clone(el[k]); });
    styleClip = { link: el.type === 'link', v: v };
    AL.toast('Style copié');
  }
  function pasteStyle(sel) {
    if (!styleClip || !sel.length) return;
    const list = sel.filter(function (e) { return (e.type === 'link') === styleClip.link && !e.locked; });
    if (!list.length) return;
    E.pushHist();
    list.forEach(function (el) { Object.keys(styleClip.v).forEach(function (k) { el[k] = clone(styleClip.v[k]); }); if (el.type !== 'link') autoFit(el); });
    E.changed(); E.renderProps();
  }
  function clearContent(sel) {
    const list = sel.filter(function (e) { return !e.locked; }); if (!list.length) return;
    E.pushHist();
    list.forEach(function (el) {
      ['text', 'text2', 'label', 'title', 'subtitle', 'name'].forEach(function (k) { if (typeof el[k] === 'string') el[k] = ''; });
      if (el.type === 'widget' && el.data) { const role = el.data.role; el.data = role ? { role: role } : {}; }
    });
    E.changed(); E.renderProps();
  }
  E.zstep = function (dir) {
    if (!E.sel.size) return;
    E.pushHist();
    const a = E.board.elements;
    if (dir > 0) { for (let i = a.length - 2; i >= 0; i--) if (E.sel.has(a[i].id) && !E.sel.has(a[i + 1].id)) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
    else { for (let i = 1; i < a.length; i++) if (E.sel.has(a[i].id) && !E.sel.has(a[i - 1].id)) { const t = a[i]; a[i] = a[i - 1]; a[i - 1] = t; } }
    E.changed();
  };
  function askUrl(el) {
    if (!el || el.type === 'link') return;
    AL.modal({ title: 'Lier', body: '<label class="fld"><span>Adresse</span><input name="url" type="text" value="' + R.esc(el.url || '') + '" placeholder="https://" autocomplete="off"></label>' })
      .then(function (r) {
        if (!r) return;
        let u = String(r.data.url || '').trim();
        if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
        E.pushHist();
        if (u) el.url = u; else delete el.url;
        E.changed(); E.renderProps();
      });
    setTimeout(function () { const i = document.querySelector('.modal input[name=url]'); if (i) { i.focus(); i.select(); } }, 60);
  }
  E.toggleLock = function () {
    const sel = selected(); if (!sel.length) return;
    const unlock = sel.some(function (e) { return e.locked; });
    E.pushHist();
    sel.forEach(function (e) { if (unlock) delete e.locked; else e.locked = true; });
    E.changed(); E.renderProps();
  };
  function makeFrame(sel) {
    const shapes = sel.filter(function (e) { return e.type !== 'link'; }); if (!shapes.length) return;
    const b = boundsOf(shapes), pad = 30;
    const f = AL.mk.shape('frame', Math.round(b.x - pad), Math.round(b.y - pad - 34), Math.round(b.w + pad * 2), Math.round(b.h + pad * 2 + 34), { title: 'Cadre' });
    const idx = Math.min.apply(null, shapes.map(function (e) { return E.board.elements.indexOf(e); }));
    E.pushHist(); E.board.elements.splice(Math.max(0, idx), 0, f);
    E.sel = new Set([f.id]); E.changed(); E.renderProps();
  }
  function saveSnippet(sel) {
    const items = withLinks(sel); if (!items.length) return;
    const snips = AL.store.data.snips || (AL.store.data.snips = []);
    AL.modal({ title: 'Enregistrer comme modèle', body: '<label class="fld"><span>Nom</span><input name="name" type="text" value="Modèle ' + (snips.length + 1) + '" autocomplete="off"></label>' })
      .then(function (r) {
        if (!r) return;
        snips.push({ id: AL.uid(), name: String(r.data.name || '').trim() || 'Modèle', els: clone(items) });
        if (AL.store.flush()) AL.toast('Modèle enregistré dans « Mes icônes »');
        if (lib.classList.contains('on')) E.renderLib();
        refreshMine();
      });
    setTimeout(function () { const i = document.querySelector('.modal input[name=name]'); if (i) { i.focus(); i.select(); } }, 60);
  }
  function snipThumb(sn) {
    const s = E.svgString({ elements: sn.els, tool: E.board.tool, name: sn.name });
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace(/^<\?xml[^>]*>\s*/, ''));
  }
  function insertSnippet(id, at) {
    const sn = (AL.store.data.snips || []).find(function (x) { return x.id === id; }); if (!sn) return;
    insertElements(clone(sn.els), at);
  }
  function insertElements(items, at) {
    if (!items || !items.length) return;
    const b = boundsOf(items), idm = {}, gm = {};
    let c = at;
    if (!c) { const r = svg.getBoundingClientRect(); c = { x: (r.width / 2 - E.view.x) / E.view.z, y: (r.height / 2 - E.view.y) / E.view.z }; }
    const dx = Math.round(c.x - (b.x + b.w / 2)), dy = Math.round(c.y - (b.y + b.h / 2));
    items.forEach(function (e) { idm[e.id] = AL.uid(); });
    items.forEach(function (e) {
      e.id = idm[e.id]; delete e.locked; delete e.lv;
      if (e.pose) { if (idm[e.pose]) e.pose = idm[e.pose]; else { delete e.pose; delete e.alt; } }
      if (e.group) { gm[e.group] = gm[e.group] || AL.uid(); e.group = gm[e.group]; }
      if (e.type === 'link') {
        ['from', 'to'].forEach(function (k) { const v = e[k]; if (v && v.id != null) { if (idm[v.id]) v.id = idm[v.id]; } else if (v) { v.x += dx; v.y += dy; } });
        if (e.via) e.via.forEach(function (p) { p.x += dx; p.y += dy; });
      } else { e.x += dx; e.y += dy; }
    });
    E.pushHist();
    items.forEach(function (e) { if (isFrame(e)) E.board.elements.unshift(e); else E.board.elements.push(e); });
    E.sel = new Set(items.map(function (e) { return e.id; }));
    E.changed(); E.renderProps();
  }
  function cmAction(id) {
    const sel = selected(), one = sel.length === 1 ? sel[0] : null;
    if (id.indexOf('al:') === 0) { E.align(id.slice(3)); return; }
    switch (id) {
      case 'copy': if (copySel()) AL.toast('Copié'); break;
      case 'cut': if (copySel()) E.deleteSel(); break;
      case 'paste': paste(null, AL.V3 && AL.V3.on ? null : cmPt); break;
      case 'all': E.sel = new Set(E.board.elements.filter(function (x) { return onLv(x) && !isPage(x); }).map(function (x) { return x.id; })); renderOverlay(); E.renderProps(); break;
      case 'grid': toggleGrid(); break;
      case 'fit': E.fit(); break;
      case 'copylink':
        if (one) copyText(location.href.split('#')[0] + '#/b/' + E.board.id + '?el=' + one.id).then(function (ok) { AL.toast(ok ? 'Lien copié' : 'Copie impossible', ok ? '' : 'error'); });
        break;
      case 'copyimg': if (sel.length) copyImage(sel); break;
      case 'dup': E.duplicate(); break;
      case 'del': E.deleteSel(); break;
      case 'comment': addComment(sel); break;
      case 'copystyle': copyStyle(one); break;
      case 'pastestyle': pasteStyle(sel); break;
      case 'clear': clearContent(sel); break;
      case 'fwd': E.zstep(1); break;
      case 'bwd': E.zstep(-1); break;
      case 'front': E.zorder(1); break;
      case 'back': E.zorder(-1); break;
      case 'group': E.group(); break;
      case 'ungroup': E.ungroup(); break;
      case 'url': askUrl(one); break;
      case 'unurl': if (one && one.url) { E.pushHist(); delete one.url; E.changed(); } break;
      case 'lock': E.toggleLock(); break;
      case 'frame': makeFrame(sel); break;
      case 'slide': { const sh = sel.filter(function (e) { return e.type !== 'link'; }); if (sh.length) E.addSlide(boundsOf(sh)); break; }
      case 'snip': saveSnippet(sel); break;
    }
  }
  E.cmAction = cmAction;

})(window.AL);
