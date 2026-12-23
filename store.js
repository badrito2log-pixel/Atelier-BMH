/* Atelier BMH — sauvegarde locale des projets et bibliothèque personnelle, contrôle des données
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  /* Un espace de travail par compte : clé propre à chaque adresse e-mail, rien n'est gardé sans compte connecté */
  const OLD = 'atelier-lean-v1';
  let KEY = '';
  const empty = function () { return { boards: {}, lib: [], navIcons: {}, prefs: {}, snips: [], bgs: [], models: [] }; };
  const BGOK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;

  const S = AL.store = {
    data: empty(),
    user: '',
    timer: 0,
    onStatus: null
  };
  function keyOf(mail) {
    let a = 0x811c9dc5, b = 0x01000193;
    for (let i = 0; i < mail.length; i++) { const c = mail.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; }
    return OLD + ':' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
  }

  S.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };

  /* Base de données du navigateur (IndexedDB) : plusieurs centaines de Mo, au lieu des 5 Mo de localStorage */
  const DBN = 'atelier-libax', ST = 'espaces';
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (ok, ko) {
      try {
        const r = indexedDB.open(DBN, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { ko(r.error); };
        r.onblocked = function () { ko(new Error('bloqué')); };
      } catch (e) { ko(e); }
    });
    return dbp;
  }
  function idbGet(k) { return db().then(function (d) { return new Promise(function (ok, ko) { const q = d.transaction(ST, 'readonly').objectStore(ST).get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ko(q.error); }; }); }); }
  function idbPut(k, v) { return db().then(function (d) { return new Promise(function (ok, ko) { const t = d.transaction(ST, 'readwrite'); t.objectStore(ST).put(v, k); t.oncomplete = function () { ok(); }; t.onerror = t.onabort = function () { ko(t.error); }; }); }); }
  function stamp(raw) { const m = /"savedAt":(\d+)/.exec(raw || ''); return m ? +m[1] : 0; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function read(k) { return parse(lsGet(k)); }
  function parse(raw) {
    try {
      if (!raw) return empty();
      const d = JSON.parse(raw);
      const boards = {};
      Object.keys(d.boards || {}).forEach(function (id) { const b = AL.safeBoard(d.boards[id]); if (b && b.id === id) boards[id] = b; });
      const lib = (Array.isArray(d.lib) ? d.lib : []).map(function (u) { return clean(u, '', false, 0); }).filter(function (u) { return u && u.href; });
      const snips = (Array.isArray(d.snips) ? d.snips : []).map(function (x) { const o = clean(x, '', false, 0); o.els = AL.safeEls(x.els); return o; });
      const bgs = (Array.isArray(d.bgs) ? d.bgs : []).filter(function (u) { return u && /^[\w-]{1,64}$/.test(String(u.id || '')) && BGOK.test(String(u.href || '')); })
        .slice(0, 8).map(function (u) { return { id: String(u.id), href: String(u.href) }; });
      /* Modèles ajoutés à mon menu depuis l'actualité de la communauté */
      const models = (Array.isArray(d.models) ? d.models : []).slice(0, 80).filter(function (m) { return m && /^[\w-]{1,64}$/.test(String(m.id || '')) && /^[a-z]{2,20}$/.test(String(m.tool || '')); })
        .map(function (m) { return { id: String(m.id), pub: String(m.pub || '').slice(0, 64), tool: String(m.tool), name: String(m.name || '').slice(0, 120), auteur: String(m.auteur || '').slice(0, 80),
          apercu: /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(m.apercu || '')) ? String(m.apercu) : '', els: AL.safeEls(m.els), pst: m.pst === 'archi' ? 'archi' : '', at: +m.at || 0 }; });
      return { models: models, boards: boards, lib: lib, navIcons: d.navIcons && typeof d.navIcons === 'object' ? clean(d.navIcons, '', false, 0) : {}, prefs: d.prefs && typeof d.prefs === 'object' ? clean(d.prefs, '', false, 0) : {}, snips: snips, bgs: bgs, savedAt: +d.savedAt || 0 };
    } catch (e) { return empty(); /* stockage illisible : on repart d'un espace vide */ }
  }
  /* Ancien espace commun (avant les comptes séparés) : chaque tableau rejoint le compte de son propriétaire,
     les tableaux jamais partagés et la bibliothèque vont au premier compte connecté sur ce navigateur */
  function migrate(mail) {
    let raw = null; try { raw = localStorage.getItem(OLD); } catch (e) { return; }
    if (!raw) return;
    const old = read(OLD), d = S.data, rest = {};
    Object.keys(old.boards).forEach(function (id) {
      const b = old.boards[id], own = !b.cloud || b.cloud.owner === mail;
      if (own) { if (!d.boards[id]) d.boards[id] = b; } else rest[id] = b;
    });
    d.lib = d.lib.concat(old.lib.filter(function (u) { return !d.lib.some(function (x) { return x.id === u.id; }); }));
    d.snips = d.snips.concat(old.snips.filter(function (u) { return !d.snips.some(function (x) { return x.id === u.id; }); }));
    d.navIcons = Object.assign({}, old.navIcons, d.navIcons); d.prefs = Object.assign({}, old.prefs, d.prefs);
    try {
      if (Object.keys(rest).length) localStorage.setItem(OLD, JSON.stringify({ boards: rest, lib: [], navIcons: {}, prefs: {}, snips: [] }));
      else localStorage.removeItem(OLD);
    } catch (e) { /* stockage indisponible */ }
    S.flush();
  }
  /* Ouvre l'espace du compte connecté (mail vide : aucun espace) */
  S.loading = false; S.ready = Promise.resolve();
  S.use = function (mail) {
    mail = String(mail || '').trim().toLowerCase();
    if (mail === S.user && (KEY || !mail)) return;
    if (S.timer && KEY) S.flush();
    S.user = mail; KEY = mail ? keyOf(mail) : '';
    const k = KEY, ls = k ? lsGet(k) : null;
    S.data = ls ? parse(ls) : empty();
    S.loading = !!k;
    S.ready = !k ? Promise.resolve() : idbGet(k).catch(function () { S.noDb = true; return null; }).then(function (raw) {
      if (KEY !== k) return;
      if (raw && stamp(raw) >= stamp(ls)) S.data = parse(raw);
      S.loading = false;
      migrate(mail);
      if (!raw && ls && !S.noDb) S.flush();
      window.dispatchEvent(new CustomEvent('al:store'));
    });
    window.dispatchEvent(new CustomEvent('al:store'));
  };
  S.load = function () { if (KEY) S.data = read(KEY); };

  /* Enregistrement : base du navigateur, plus une copie de secours dans localStorage tant qu'elle tient */
  let chain = Promise.resolve();
  S.flush = function () {
    clearTimeout(S.timer); S.timer = 0;
    if (!KEY) return true;
    if (S.loading) { S.ready.then(function () { S.touch(true); }); return true; }
    const k = KEY;
    S.data.savedAt = Date.now();
    let raw; try { raw = JSON.stringify(S.data); } catch (e) { return false; }
    let local = false;
    if (raw.length < 1500000 || S.noDb) { try { localStorage.setItem(k, raw); local = true; } catch (e) { local = false; } }
    if (!local) { try { localStorage.removeItem(k); } catch (e) { /* rien à retirer */ } }
    if (S.noDb) { if (S.onStatus) S.onStatus(local ? 'saved' : 'error'); return local; }
    chain = chain.then(function () { return idbPut(k, raw); }).then(function () {
      if (S.onStatus && !S.timer) S.onStatus('saved');
    }, function () {
      if (!local) { try { localStorage.setItem(k, raw); local = true; } catch (e) { /* plus de place */ } }
      if (S.onStatus) S.onStatus(local ? 'saved' : 'error');
    });
    return true;
  };

  // Sauvegarde différée ; silent = sans changer l'indicateur (ex. simple déplacement de la vue)
  S.touch = function (silent) {
    if (!silent && S.onStatus) S.onStatus('pending');
    clearTimeout(S.timer);
    S.timer = setTimeout(S.flush, 400);
  };

  S.list = function (tool) {
    return Object.values(S.data.boards)
      .filter(function (b) { return !tool || b.tool === tool; })
      .sort(function (a, b) { return b.updatedAt - a.updatedAt; });
  };
  S.get = function (id) { return S.data.boards[id] || null; };

  S.create = function (tool, name, elements, folder) {
    const now = Date.now();
    const b = { id: S.uid(), tool: tool, name: name, folder: folder || '', createdAt: now, updatedAt: now, elements: elements || [], view: null };
    S.data.boards[b.id] = b;
    S.flush();
    return b;
  };

  S.remove = function (id) { delete S.data.boards[id]; S.flush(); };

  S.duplicate = function (id) {
    const o = S.get(id); if (!o) return null;
    const b = JSON.parse(JSON.stringify(o));
    b.id = S.uid(); b.name = o.name + ' (copie)'; b.createdAt = b.updatedAt = Date.now();
    delete b.cloud;
    S.data.boards[b.id] = b; S.flush();
    return b;
  };

  /* ---------- Contrôle des données reçues (tableaux partagés, stockage local) ----------
     Un tableau piégé ne peut pas injecter de code : types d'éléments connus, liens http(s) seulement,
     images data:image ou https, et aucun des caractères < > " ' ` & \ dans les champs techniques. */
  const TYPES = { shape: 1, icon: 1, image: 1, widget: 1, link: 1, emoji: 1 };
  const LIBRE = { text: 1, text2: 1, label: 1, name: 1, title: 1, subtitle: 1, notes: 1, ch: 1, credit: 1, folder: 1 };
  const IMG = /^(data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml)[;,]|https:\/\/)/i;
  function clean(v, k, libre, depth) {
    if (depth > 8) return undefined;
    if (v == null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'string') {
      if (k === 'href') return IMG.test(v) ? v : '';
      if (k === 'url') return /^(https?:\/\/|mailto:)[^\s"'<>`]+$/i.test(v) ? v : undefined;
      if (libre || LIBRE[k]) return v.slice(0, 20000);
      return v.replace(/[<>"'`&\\]/g, '').slice(0, 300);
    }
    if (Array.isArray(v)) return v.slice(0, 20000).map(function (x) { return clean(x, k, libre, depth + 1); }).filter(function (x) { return x !== undefined; });
    if (typeof v === 'object') {
      const o = {};
      Object.keys(v).forEach(function (kk) {
        if (!/^[A-Za-z][\w-]{0,39}$/.test(kk) || kk === 'constructor' || kk === 'prototype') return;
        const c = clean(v[kk], kk, libre || kk === 'data', depth + 1);
        if (c !== undefined) o[kk] = c;
      });
      return o;
    }
    return undefined;
  }
  AL.safeEls = function (els) {
    return (Array.isArray(els) ? els : []).filter(function (e) { return e && typeof e === 'object' && TYPES[e.type]; })
      .map(function (e) {
        const o = clean(e, '', false, 0); if (!/^[\w-]{1,64}$/.test(o.id || '')) o.id = S.uid();
        /* étage d'un élément et nombre d'étages d'une pièce : entiers de 0 à 9 */
        ['niv', 'et'].forEach(function (k) { if (k in o) { const n = Math.max(0, Math.min(9, Number(o[k]) | 0)); if (n) o[k] = n; else delete o[k]; } });
        return o;
      });
  };
  AL.safeBoard = function (b) {
    if (!b || typeof b !== 'object' || !/^[\w-]{1,64}$/.test(String(b.id || ''))) return null;
    const o = clean(b, '', false, 0);
    o.elements = AL.safeEls(b.elements);
    delete o.versions;
    if (!AL.TOOLS || !AL.TOOLS[o.tool]) o.tool = 'libre';
    o.name = String(o.name || 'Sans titre');
    return o;
  };

  window.addEventListener('beforeunload', function () { if (S.timer && KEY) S.flush(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && S.timer && KEY) S.flush(); });
})(window.AL);
