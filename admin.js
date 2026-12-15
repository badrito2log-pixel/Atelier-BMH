/* Atelier BMH — interface d'administration (indicateurs, comptes, messages, réglages)
   Tout est vérifié par le serveur : cette page n'affiche rien à un compte qui n'est pas administrateur.
   Les données arrivent en un seul appel puis restent en mémoire : les onglets s'affichent aussitôt.
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function () {
  'use strict';
  const AL = window.AL = window.AL || {};
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const api = function (op, o) { return AL.cloud.api('admin', Object.assign({ op: op }, o || {})); };
  const J = 86400000;
  const nb = function (v) { return (Number(v) || 0).toLocaleString('fr-FR'); };
  const jour = function (t) { return t ? new Date(t).toLocaleDateString('fr-FR') : '—'; };
  const ic = function (n, s) { return AL.icon(n, s || 40); };
  const TABS = [['stats', 'Indicateurs', 'graphique'], ['comptes', 'Comptes', 'equipe'], ['messages', 'Messages', 'email'], ['fonds', 'Arrière-plans', 'arrierePlan'], ['reglages', 'Réglages', 'engrenage']];
  const REFRESH = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 4v5h-5"/></svg>';
  let root = null, tab = 'stats', D = null, enCours = null, filtre = '', etatF = 'tous', majLe = 0;

  /* ---------- Données : un seul appel, sinon un appel par partie ---------- */
  function tout(force) {
    if (force) carteD = null;
    if (D && !force) return Promise.resolve(D);
    if (enCours) return enCours;
    enCours = api('tout').catch(function (err) {
      if (!err.res || err.res.error !== 'Action inconnue') throw err;
      return Promise.all(['stats', 'comptes', 'messages', 'reglages'].map(function (op) { return api(op); }))
        .then(function (l) { return Object.assign.apply(null, [{}].concat(l)); });
    }).then(function (r) { D = r; majLe = Date.now(); enCours = null; return D; }, function (err) { enCours = null; throw err; });
    return enCours;
  }

  /* ---------- Petits éléments ---------- */
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  const AVC = ['#0F4C81', '#360617', '#15803D', '#D97706', '#7C3AED', '#0D9488', '#DC2626', '#1F2937'];
  function avatar(nom, mail) {
    const p = String(nom || mail || '?').trim().split(/\s+/), ini = ((p[0] || '')[0] || '') + ((p[1] || '')[0] || '');
    return '<span class="ad-av" style="background:' + AVC[hash(String(mail || nom)) % AVC.length] + '">' + esc(ini.toUpperCase() || '?') + '</span>';
  }
  function qui(nom, mail, extra) { return '<div class="ad-who">' + avatar(nom, mail) + '<div><b>' + esc(nom || mail) + '</b><small>' + esc(mail) + (extra ? ' · ' + esc(extra) : '') + '</small></div></div>'; }
  function pill(t, k) { return '<span class="ad-pill ' + k + '"><i></i>' + esc(t) + '</span>'; }
  function depuis(t) {
    if (!t) return 'jamais';
    const d = Math.floor((Date.now() - t) / J);
    return d <= 0 ? 'aujourd’hui' : d === 1 ? 'hier' : d < 31 ? 'il y a ' + d + ' j' : jour(t);
  }
  function etat(c) {
    if (c.statut === 'attente') return ['Non confirmé', 'mute', 'attente'];
    if (c.statut === 'suspendu') return ['Suspendu', 'ko', 'suspendu'];
    if (c.admin) return ['Administrateur', 'info', 'admin'];
    return ['Actif', 'ok', 'actif'];
  }

  /* ---------- Graphiques (SVG dessinés à la taille réelle de la carte, aucune bibliothèque) ---------- */
  const f1 = function (v) { return Math.round(v * 10) / 10; };
  /* graduation en nombres entiers : 0, 1, 2… ou 0, 5, 10… (jamais 1,25 ou 3,75) */
  function pas(max) {
    const brut = Math.max(1, max) / 4, p = Math.pow(10, Math.floor(Math.log10(brut))), m = brut / p;
    return Math.max(1, (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p);
  }
  /* courbe lissée qui ne dépasse jamais les points (pas de creux sous zéro entre deux semaines à 0) */
  function lisse(P) {
    const n = P.length, dx = [], m = [], t = [];
    if (n < 2) return '';
    for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; m[i] = (P[i + 1][1] - P[i][1]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
      const a = t[i] / m[i], b = t[i + 1] / m[i], q = a * a + b * b;
      if (q > 9) { const k = 3 / Math.sqrt(q); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
    }
    let d = 'M' + f1(P[0][0]) + ',' + f1(P[0][1]);
    for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += ' C' + f1(P[i][0] + h) + ',' + f1(P[i][1] + t[i] * h) + ' ' + f1(P[i + 1][0] - h) + ',' + f1(P[i + 1][1] - t[i + 1] * h) + ' ' + f1(P[i + 1][0]) + ',' + f1(P[i + 1][1]); }
    return d;
  }
  /* Inscriptions par semaine : emplacement rempli par dessiner() une fois la carte affichée */
  function courbe(vals, labels) {
    return '<div class="ad-chart" data-g="courbe" data-v="' + esc(JSON.stringify(vals)) + '" data-l="' + esc(JSON.stringify(labels)) + '"></div>';
  }
  /* largeur réelle d'un texte, pour que rien ne soit coupé ni ne se chevauche */
  let cv = null;
  function larg(t, px, gras) {
    try { cv = cv || document.createElement('canvas').getContext('2d'); cv.font = (gras || 600) + ' ' + px + 'px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); return cv.measureText(String(t)).width; }
    catch (e) { return String(t).length * px * 0.56; }
  }
  function courbeSVG(vals, labels, W) {
    const H = 300, n = vals.length, haut = Math.max.apply(null, vals.concat([0]));
    /* carte étroite : « Cette semaine » abrégé pour ne pas chevaucher « S-1 » */
    const court = n > 1 && (W - 100) / (n - 1) < (larg(labels[n - 1], 13, 800) + larg(labels[n - 2], 13)) / 2 + 12;
    if (court) labels = labels.slice(0, n - 1).concat(['Cette sem.']);
    const pl = Math.max(48, larg(labels[0], 13) / 2 + 8), pr = Math.max(30, larg(labels[n - 1], 13, 800) / 2 + 10), pt = 46, pb = 40;
    const st = pas(haut), max = st * Math.max(2, Math.ceil(haut * 1.15 / st)), lgw = larg('Nouveaux comptes', 13);
    const x = function (i) { return pl + i * (W - pl - pr) / Math.max(1, n - 1); }, y = function (v) { return pt + (H - pt - pb) * (1 - v / max); };
    const P = vals.map(function (v, i) { return [x(i), y(v)]; }), d = lisse(P), bas = H - pb;
    let g = '';
    for (let v = 0; v <= max + 1e-9; v += st) { const yy = f1(y(v)); g += '<line x1="' + f1(pl) + '" x2="' + f1(W - pr) + '" y1="' + yy + '" y2="' + yy + '" class="gl"/><text x="' + f1(pl - 12) + '" y="' + (yy + 4.5) + '" text-anchor="end" class="ax">' + nb(v) + '</text>'; }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" class="ad-svg" role="img" aria-label="Inscriptions par semaine">' +
      '<defs><linearGradient id="adgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#360617" stop-opacity=".28"/><stop offset="1" stop-color="#360617" stop-opacity="0"/></linearGradient></defs>' +
      '<g class="lg" transform="translate(' + f1(W - pr) + ' 18)"><text x="0" y="5" text-anchor="end">Nouveaux comptes</text><circle cx="' + f1(-lgw - 15) + '" cy="0" r="7" fill="#fff" stroke="#360617" stroke-width="3"/></g>' + g +
      '<path d="' + d + ' L' + f1(x(n - 1)) + ',' + bas + ' L' + f1(x(0)) + ',' + bas + ' Z" fill="url(#adgA)" class="ar"/>' +
      '<path d="' + d + '" fill="none" stroke="#360617" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1" class="ln"/>' +
      P.map(function (p, i) { return '<g class="pt" style="--i:' + i + '"><circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="6" fill="#fff" stroke="#360617" stroke-width="3"/><text x="' + f1(p[0]) + '" y="' + f1(p[1] - 14) + '" text-anchor="middle" class="vl">' + nb(vals[i]) + '</text><title>' + esc(labels[i]) + ' : ' + nb(vals[i]) + '</title></g>'; }).join('') +
      labels.map(function (l, i) { const der = i === n - 1 && court; return '<text x="' + f1(der ? W - 4 : x(i)) + '" y="' + (H - 12) + '" text-anchor="' + (der ? 'end' : 'middle') + '" class="ax' + (i === n - 1 ? ' cur' : '') + '">' + esc(l) + '</text>'; }).join('') + '</svg>';
  }
  /* État des comptes : anneau à gauche, une carte par état à droite, comme la répartition VA / NVA / NVAN */
  function anneau(parts, total) {
    const tot = parts.reduce(function (a, p) { return a + p.v; }, 0), R = 88, E = 46, C = 2 * Math.PI * R, pc = function (v) { return tot ? Math.round(v / tot * 100) : 0; };
    let off = 0;
    const vis = parts.filter(function (p) { return p.v > 0; });
    const seg = vis.map(function (p, i) {
      const l = p.v / (tot || 1) * C, ec = vis.length > 1 ? 2 : 0, a = (off + l / 2) / C * 2 * Math.PI - Math.PI / 2;
      let t = '<circle cx="120" cy="120" r="' + R + '" fill="none" stroke="' + p.c + '" stroke-width="' + E + '" stroke-dasharray="' + Math.max(0, l - ec).toFixed(2) + ' ' + (C - Math.max(0, l - ec)).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 120 120)" class="sg" style="--i:' + i + '"><title>' + esc(p.t) + ' : ' + nb(p.v) + '</title></circle>';
      if (pc(p.v) >= 6) t += '<text x="' + f1(120 + Math.cos(a) * R) + '" y="' + f1(120 + Math.sin(a) * R + 5) + '" text-anchor="middle" class="dp">' + pc(p.v) + ' %</text>';
      off += l; return t;
    }).join('');
    const pl = function (v) { return nb(v) + ' compte' + (v > 1 ? 's' : ''); };
    return '<div class="ad-dn"><svg viewBox="0 0 240 240" class="ad-dsvg" role="img" aria-label="État des comptes"><circle cx="120" cy="120" r="' + R + '" fill="none" stroke="#F1EEEA" stroke-width="' + E + '"/>' + seg + '</svg>' +
      '<ul>' + parts.map(function (p) {
        return '<li style="--c:' + p.c + '"><span class="ad-dli">' + ic(p.i, 30) + '</span><b>' + esc(p.t) + '</b><span class="ad-dlv"><em>' + pc(p.v) + ' %</em><small>' + pl(p.v) + '</small></span></li>';
      }).join('') + '<li class="tot"><span class="ad-dli">' + ic('equipe', 30) + '</span><b>Comptes</b><span class="ad-dlv"><em>' + total + '</em></span></li></ul></div>';
  }
  /* courbes dessinées à la largeur réelle de leur carte, redessinées si la fenêtre change */
  let obs = null;
  function dessiner(zone) {
    if (obs) { obs.disconnect(); obs = null; }
    const l = zone.querySelectorAll('.ad-chart[data-g="courbe"]');
    const un = function (el) {
      const W = Math.round(el.clientWidth); if (W < 120 || W === +el.dataset.w) return;
      el.dataset.w = W;
      let v = [], lb = []; try { v = JSON.parse(el.dataset.v); lb = JSON.parse(el.dataset.l); } catch (e) { return; }
      el.innerHTML = courbeSVG(v, lb, W);
    };
    l.forEach(un);
    if (l.length && window.ResizeObserver) { obs = new ResizeObserver(function () { l.forEach(function (el) { if (el.isConnected) un(el); }); }); l.forEach(function (el) { obs.observe(el); }); }
  }
  function carte(titre, icone, corps, cls) { return '<section class="ad-card ' + (cls || '') + '"><header class="ad-ch">' + ic(icone, 26) + '<h3>' + esc(titre) + '</h3></header><div class="ad-cb">' + corps + '</div></section>'; }

  /* ---------- Indicateurs ---------- */
  function kpi(o) {
    return '<' + (o.go ? 'button type="button" data-tab="' + o.go + '"' : 'div') + ' class="ad-kpi ' + (o.k || '') + '"><span class="ad-kic">' + ic(o.i, 44) + '</span><div><span class="ad-kl">' + esc(o.t) + '</span><b class="ad-kv">' + o.v + '</b>' + (o.s ? '<span class="ad-ks">' + o.s + '</span>' : '') + '</div>' + (o.go ? '<i class="ad-go">›</i>' : '') + '</' + (o.go ? 'button' : 'div') + '>';
  }
  const VUES = {};
  VUES.stats = function () {
    const s = D.stats, sem = s.semaines.map(function (v, i) { return i === 7 ? 'Cette semaine' : 'S-' + (7 - i); });
    const actifs = Math.max(0, s.utilisateurs - s.suspendus - s.attente);
    const todo = [
      s.messages ? ['email', s.messages + ' message' + (s.messages > 1 ? 's' : '') + ' non traité' + (s.messages > 1 ? 's' : ''), '', 'messages', 'Lire'] : null,
      s.attente ? ['alerte', s.attente + ' compte' + (s.attente > 1 ? 's' : '') + ' non confirmé' + (s.attente > 1 ? 's' : ''), 'adresse e-mail pas encore validée', 'comptes:attente', 'Voir'] : null,
      s.suspendus ? ['cadenas', s.suspendus + ' compte' + (s.suspendus > 1 ? 's' : '') + ' suspendu' + (s.suspendus > 1 ? 's' : ''), '', 'comptes:suspendu', 'Voir'] : null
    ].filter(Boolean);
    return '<div class="ad-kpis">' +
        kpi({ i: 'equipe', t: 'Utilisateurs', v: nb(s.utilisateurs), s: nb(s.confirmes) + ' confirmés' }) +
        kpi({ i: 'kbJauge', t: 'Actifs sur 7 jours', v: nb(s.actifs7), s: (s.utilisateurs ? Math.round(s.actifs7 / s.utilisateurs * 100) : 0) + ' % des comptes' }) +
        kpi({ i: 'personne', t: 'Nouveaux sur 30 jours', v: nb(s.nouveaux30) }) +
        kpi({ i: 'cadenas', t: 'Comptes suspendus', v: nb(s.suspendus), k: s.suspendus ? 'ko' : '', go: 'comptes:suspendu' }) +
        kpi({ i: 'kbTaches', t: 'Tableaux en ligne', v: nb(s.tableaux), k: 'gold' }) +
        kpi({ i: 'reseau', t: 'Partages', v: nb(s.partages) }) +
      '</div><div class="ad-charts">' +
        carte('Inscriptions par semaine', 'graphique', courbe(s.semaines, sem)) +
        carte('État des comptes', 'cible', anneau([{ t: 'Actifs', v: actifs, c: '#15803D', i: 'validation' }, { t: 'Suspendus', v: s.suspendus, c: '#DC2626', i: 'cadenas' }, { t: 'Non confirmés', v: s.attente, c: '#6B7280', i: 'email' }], nb(s.utilisateurs))) +
        carte('Carte des utilisateurs', 'globe', '<div id="ad-carte" class="cm-hote"><div class="cm-sk"></div></div>', 'c12') +
        carte('À traiter', 'kbTaches', todo.length ? '<ul class="ad-todo">' + todo.map(function (t) {
          return '<li>' + ic(t[0], 32) + '<div><b>' + esc(t[1]) + '</b>' + (t[2] ? '<span>' + esc(t[2]) + '</span>' : '') + '</div><button type="button" class="btn sm" data-tab="' + t[3] + '">' + t[4] + '</button></li>';
        }).join('') + '</ul>' : '<p class="ad-ok">' + ic('validation', 44) + '<span>Rien à traiter</span></p>', 'c12') +
      '</div>';
  };

  /* ---------- Comptes ---------- */
  const ETATS = [['tous', 'Tous'], ['actif', 'Actifs'], ['suspendu', 'Suspendus'], ['attente', 'Non confirmés'], ['admin', 'Administrateurs']];
  function lignesComptes() {
    const q = filtre.toLowerCase();
    return (D.comptes || []).filter(function (c) { return (etatF === 'tous' || etat(c)[2] === etatF) && (!q || (c.nom + ' ' + c.email).toLowerCase().indexOf(q) >= 0); });
  }
  function corpsComptes() {
    const l = lignesComptes();
    return (l.length ? l.map(function (c) {
      const e = esc(c.email), et = etat(c);
      return '<tr><td>' + qui(c.nom, c.email, c.poste) + '</td>' +
        '<td>' + pill(et[0], et[1]) + '</td><td>' + jour(c.cree) + '</td><td>' + depuis(c.vu) + '</td><td class="num"><b>' + nb(c.tableaux) + '</b></td>' +
        '<td class="ad-acts">' + (c.admin ? '' :
          c.statut === 'suspendu' ? '<button type="button" class="ad-ab" data-act="retablir" data-mail="' + e + '" title="Rétablir" aria-label="Rétablir">' + ic('validation', 18) + '<span>Rétablir</span></button>'
            : c.statut === 'actif' ? '<button type="button" class="ad-ab ko" data-act="suspendre" data-mail="' + e + '" title="Suspendre" aria-label="Suspendre">' + ic('cadenas', 18) + '<span>Suspendre</span></button>' : '') + '</td></tr>';
    }).join('') : '<tr><td colspan="6" class="ad-none">' + ic('loupe', 40) + '<span>Aucun compte</span></td></tr>');
  }
  VUES.comptes = function () {
    const all = D.comptes || [], cnt = {};
    all.forEach(function (c) { const k = etat(c)[2]; cnt[k] = (cnt[k] || 0) + 1; });
    cnt.tous = all.length;
    return '<div class="ad-bar"><label class="ad-search">' + AL.ui('search', 17) + '<input type="search" id="ad-q" placeholder="Rechercher un nom ou une adresse" value="' + esc(filtre) + '"></label>' +
      '<div class="ad-chips">' + ETATS.map(function (x) { return '<button type="button" data-etat="' + x[0] + '" class="' + (x[0] === etatF ? 'on' : '') + '">' + x[1] + '<b>' + (cnt[x[0]] || 0) + '</b></button>'; }).join('') + '</div></div>' +
      '<div class="ad-table"><table><thead><tr><th>Compte</th><th>État</th><th>Inscription</th><th>Dernière connexion</th><th class="num">Tableaux</th><th></th></tr></thead><tbody id="ad-tb">' + corpsComptes() + '</tbody></table></div>';
  };

  /* ---------- Messages ---------- */
  VUES.messages = function () {
    const l = D.messages || [];
    return l.length ? '<div class="ad-msgs">' + l.map(function (m) {
      const sujet = encodeURIComponent('Atelier BMH — votre message');
      return '<article class="ad-msg' + (m.statut === 'Nouveau' ? ' new' : '') + '"><header>' + qui(m.prenom + ' ' + m.nom, m.email) + '<span class="ad-muted">' + depuis(m.date) + '</span></header>' +
        '<p>' + esc(m.message) + '</p><footer><a class="btn sm" href="mailto:' + esc(m.email) + '?subject=' + sujet + '">' + AL.ui('send', 15) + '<span>Répondre</span></a>' +
        (m.statut === 'Nouveau' ? '<button type="button" class="btn sm primary" data-msg="' + m.ligne + '">' + AL.ui('check', 15) + '<span>Traité</span></button>' : pill('Traité', 'ok')) + '</footer></article>';
    }).join('') + '</div>' : '<p class="ad-none big">' + ic('email', 56) + '<span>Aucun message</span></p>';
  };

  /* ---------- Réglages ---------- */
  VUES.reglages = function () {
    const g = D.reglages;
    return '<form class="ad-form" id="ad-reg" novalidate autocomplete="off"><div class="ad-cols"><div class="ad-col">' +
        carte('Messages « Nous contacter »', 'email', '<label class="fld"><span>Adresse qui reçoit les messages</span><input name="contact" type="email" value="' + esc(g.contact) + '"></label>') +
      '</div></div>' +
      '<div class="ad-save">' + ic('cadenas', 30) + '<label class="fld"><span>Votre mot de passe</span><input name="password" type="password" autocomplete="current-password" maxlength="128"></label><button type="submit" class="btn primary lg">Enregistrer</button></div></form>';
  };

  /* ---------- Arrière-plans : page d'accueil et espace connecté ---------- */
  const ZONES = [['accueil', 'Page d’accueil', 'Visiteurs, avant la connexion'], ['espace', 'Espace connecté', 'Tableau de bord, actualité, paramètres']];
  const ORIG = [1, 2, 3, 4];   /* photos d'origine du site : fond-1.jpg à fond-4.jpg */
  VUES.fonds = function () {
    const L = AL.Fonds ? AL.Fonds.liste() : { accueil: [], espace: [] };
    return '<div class="ad-fonds">' + ZONES.map(function (z) {
      const l = L[z[0]] || [];
      const items = l.length ? l.map(function (f, i) {
        return '<figure class="ad-fph" data-fid="' + esc(f.id) + '"><img alt="" data-fsrc="' + esc(f.id) + '"' + (SRC[f.id] ? ' src="' + esc(SRC[f.id]) + '"' : '') + '><span class="ad-fn">' + (i + 1) + '</span>' +
          '<figcaption><button type="button" class="icon-btn" data-fmove="-1" title="Avant" aria-label="Avant"' + (i ? '' : ' disabled') + '>' + AL.ui('chevronLeft', 16) + '</button>' +
          '<button type="button" class="icon-btn" data-fmove="1" title="Après" aria-label="Après"' + (i < l.length - 1 ? '' : ' disabled') + '>' + AL.ui('chevronLeft', 16).replace('<svg', '<svg style="transform:scaleX(-1)"') + '</button>' +
          '<button type="button" class="icon-btn ad-fdel" data-fdel title="Retirer" aria-label="Retirer">' + AL.ui('trash', 16) + '</button></figcaption></figure>';
      }).join('') : ORIG.map(function (n, i) {
        return '<figure class="ad-fph orig" data-orig="' + n + '"><img alt="" src="' + AL.ASSET + 'fond-' + n + '.jpg"><span class="ad-fn">' + (i + 1) + ' · Origine</span>' +
          '<figcaption><button type="button" class="icon-btn" data-fmove="-1" title="Avant" aria-label="Avant"' + (i ? '' : ' disabled') + '>' + AL.ui('chevronLeft', 16) + '</button>' +
          '<button type="button" class="icon-btn" data-fmove="1" title="Après" aria-label="Après"' + (i < ORIG.length - 1 ? '' : ' disabled') + '>' + AL.ui('chevronLeft', 16).replace('<svg', '<svg style="transform:scaleX(-1)"') + '</button>' +
          '<button type="button" class="icon-btn ad-fdel" data-fdel title="Retirer" aria-label="Retirer">' + AL.ui('trash', 16) + '</button></figcaption></figure>';
      }).join('');
      return '<section class="ad-card ad-fz" data-zone="' + z[0] + '"><header class="ad-fh">' + ic(z[0] === 'accueil' ? 'usine' : 'equipe', 34) + '<div><h3>' + z[1] + '</h3><small>' + z[2] + '</small></div><span class="grow"></span>' +
        '<span class="ad-muted">' + (l.length || ORIG.length) + ' / 8</span>' +
        (l.length ? '<button type="button" class="btn sm" data-fdef>' + AL.ui('undo', 15) + '<span>Photos d’origine</span></button>' : '') +
        '<label class="btn sm primary ad-fadd' + (l.length >= 8 ? ' off' : '') + '">' + AL.ui('upload', 15) + '<span>Ajouter des photos</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple data-fadd hidden' + (l.length >= 8 ? ' disabled' : '') + '></label></header>' +
        '<div class="ad-fgrid">' + items + '</div></section>';
    }).join('') + '</div>';
  };
  /* Vignettes : lien public s'il s'affiche, sinon photo envoyée par le serveur ; gardées pour les affichages suivants */
  const SRC = {};
  function photosFonds() {
    if (!root || !AL.Fonds) return;
    const L = AL.Fonds.liste();
    root.querySelectorAll('img[data-fsrc]:not([src])').forEach(function (im) {
      const f = (L.accueil || []).concat(L.espace || []).filter(function (x) { return x.id === im.dataset.fsrc; })[0];
      const fig = im.closest('.ad-fph'); if (fig) fig.classList.add('charge');
      if (f) AL.Fonds.source(f).then(function (u) { if (fig) fig.classList.remove('charge'); if (u) { SRC[f.id] = u; im.src = u; } else if (fig) fig.classList.add('ko'); });
    });
  }
  function versBlob(d) {
    try {
      const b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      return URL.createObjectURL(new Blob([u], { type: d.slice(5, d.indexOf(';')) }));
    } catch (err) { return d; }
  }
  /* Une photo envoyée : on retient son image sous le numéro que le serveur lui a donné */
  function envoie(zone, d) {
    const avant = ((AL.Fonds ? AL.Fonds.liste() : {})[zone] || []).map(function (f) { return f.id; });
    return api('fondAjout', { zone: zone, data: d }).then(function (r) {
      const l = (r && r.fonds && r.fonds[zone]) || [];
      l.forEach(function (f) { if (avant.indexOf(f.id) < 0 && f.id) { SRC[f.id] = versBlob(d); if (AL.Fonds && AL.Fonds.retenir) AL.Fonds.retenir(f.id, d); } });
      if (r && r.fonds && AL.Fonds) AL.Fonds.maj(r.fonds);
      return r;
    });
  }
  /* Photo réduite dans le navigateur (1920 pixels de large au plus, WebP ou JPEG) avant l'envoi */
  function prepare(file) {
    return new Promise(function (ok, ko) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 30 * 1024 * 1024) { ko(new Error('Choisissez une photo JPEG, PNG ou WebP')); return; }
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        URL.revokeObjectURL(u);
        const k = Math.min(1, 1920 / im.naturalWidth, 1440 / im.naturalHeight), W = Math.max(1, Math.round(im.naturalWidth * k)), H = Math.max(1, Math.round(im.naturalHeight * k));
        if (W < 800) { ko(new Error('Photo trop petite : 800 pixels de large au moins')); return; }
        const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H);
        const essais = [['image/webp', 0.84], ['image/webp', 0.72], ['image/jpeg', 0.82], ['image/jpeg', 0.68]];
        (function un(i) {
          if (i >= essais.length) { ko(new Error('Photo trop lourde')); return; }
          const d = c.toDataURL(essais[i][0], essais[i][1]);
          if (d.indexOf('data:' + essais[i][0]) === 0 && d.length <= 1.9 * 1024 * 1024) ok(d); else un(i + 1);
        })(0);
      };
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('Photo illisible')); };
      im.src = u;
    });
  }
  /* Photos d'origine : lues dans fonds-origine.js (chargé à la demande), sans passer par un dessin de l'image,
     pour que l'enregistrement marche partout, même quand le site est ouvert depuis un dossier de l'ordinateur */
  const SCRIPT_ADMIN = (document.currentScript && document.currentScript.src) || '';
  /* ---------- Carte des utilisateurs : fond de carte et dessin chargés à la demande ---------- */
  let carteP = null, carteI = null, carteT = 0, carteD = null;
  function scriptsCarte() {
    if (AL.CarteMonde && AL.MONDE) return Promise.resolve();
    if (carteP) return carteP;
    const q = (SCRIPT_ADMIN.match(/\?[^#]*$/) || [''])[0], base = SCRIPT_ADMIN.replace(/[^/?#]*(\?[^#]*)?$/, '');
    const un = function (f) { return new Promise(function (ok, ko) { const sc = document.createElement('script'); sc.src = base + f + q; sc.async = true; sc.onload = ok; sc.onerror = function () { ko(new Error('Carte indisponible')); }; document.head.appendChild(sc); }); };
    carteP = Promise.all([un('monde.js'), un('carte.js')]).catch(function (e) { carteP = null; throw e; });
    return carteP;
  }
  /* positions : serveur Node.js de Vercel (lui seul voit d'où viennent les connexions) */
  function donneesCarte() {
    return AL.cloud.api('carte').catch(function () { return { lieux: [], comptes: (D && D.stats && D.stats.utilisateurs) || 0, localises: 0, enLigne: 0 }; });
  }
  function monterCarte(b) {
    const h = b.querySelector('#ad-carte'); if (!h) return;
    if (carteI) { carteI.detruire(); carteI = null; }
    clearInterval(carteT);
    Promise.all([scriptsCarte(), carteD && Date.now() - carteD.t < 30000 ? carteD.d : donneesCarte()]).then(function (r) {
      if (!h.isConnected) return;
      carteD = { t: Date.now(), d: r[1] };
      carteI = AL.CarteMonde.monter(h, r[1]);
      /* comptes en ligne : mis à jour chaque minute tant que la carte est affichée */
      carteT = setInterval(function () {
        if (!h.isConnected) { clearInterval(carteT); if (carteI) carteI.detruire(); carteI = null; return; }
        if (document.visibilityState !== 'visible') return;
        donneesCarte().then(function (d) { carteD = { t: Date.now(), d: d }; if (carteI && h.isConnected) carteI.maj(d); });
      }, 60000);
    }, function () { if (h.isConnected) h.innerHTML = '<p class="cm-vide">' + AL.ui('mapPin', 28) + '<span>Carte indisponible pour le moment</span></p>'; });
  }
  let origP = null;
  function chargeOrigines() {
    if (AL.FONDS_ORIG) return Promise.resolve(AL.FONDS_ORIG);
    if (origP) return origP;
    origP = new Promise(function (ok, ko) {
      const q = (SCRIPT_ADMIN.match(/\?[^#]*$/) || [''])[0], sc = document.createElement('script');
      sc.src = SCRIPT_ADMIN.replace(/[^/?#]*(\?[^#]*)?$/, '') + 'fonds-origine.js' + q;
      sc.onload = function () { if (AL.FONDS_ORIG) ok(AL.FONDS_ORIG); else { origP = null; ko(new Error('Photos d’origine introuvables')); } };
      sc.onerror = function () { origP = null; sc.remove(); ko(new Error('Photos d’origine introuvables')); };
      document.head.appendChild(sc);
    });
    return origP;
  }
  function prepareOrigine(n) {
    return chargeOrigines().then(function (O) {
      const d = O[n];
      if (!/^data:image\/jpeg;base64,/.test(d || '')) throw new Error('Photo d’origine introuvable');
      return d;
    });
  }
  /* Les photos d'origine deviennent des photos de la série (dans l'ordre voulu) : elles se déplacent et se retirent comme les autres */
  function origines(zone, nums) {
    const datas = [];
    /* Toutes les photos d'origine sont préparées avant le premier envoi ; si un envoi échoue, la série revient aux photos d'origine (rien n'est perdu) */
    return nums.reduce(function (p, n) { return p.then(function () { return prepareOrigine(n).then(function (d) { datas.push(d); }); }); }, Promise.resolve())
      .then(function () { return datas.reduce(function (p, d) { return p.then(function () { return envoie(zone, d); }); }, Promise.resolve()); })
      .catch(function (err) {
        return api('fondDefaut', { zone: zone }).then(function (x) { if (x && x.fonds && AL.Fonds) AL.Fonds.maj(x.fonds); }, function () { /* déjà signalé */ }).then(function () { throw err; });
      });
  }
  function occupe(zf, on) { zf.classList.toggle('busy', on); zf.setAttribute('aria-busy', on ? 'true' : 'false'); }
  function fondsMaj(r) { if (r && r.fonds && AL.Fonds) AL.Fonds.maj(r.fonds); corps(); photosFonds(); }

  /* ---------- Affichage ---------- */
  function squelette() { return '<div class="ad-kpis">' + '<div class="ad-kpi sk"></div>'.repeat(6) + '</div><div class="ad-charts"><div class="ad-card sk"></div><div class="ad-card sk"></div></div>'; }
  function badge(t) { const s = D && D.stats; const n = s && t === 'messages' ? s.messages : 0; return n ? '<b class="ad-badge">' + n + '</b>' : ''; }
  function entete() {
    return '<header class="ad-hero"><div class="ad-hero-t">' + ic('adminIcone', 38) + '<h2>Administration</h2></div>' +
      '<nav class="ad-tabs">' + TABS.map(function (x) { return '<button type="button" data-tab="' + x[0] + '"' + (x[0] === tab ? ' class="on" aria-current="page"' : '') + '>' + ic(x[2], 22) + '<span>' + x[1] + '</span>' + badge(x[0]) + '</button>'; }).join('') + '</nav>' +
      '<button type="button" class="ad-refresh" data-refresh title="Actualiser">' + REFRESH + '<span>' + (majLe ? new Date(majLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '') + '</span></button></header>';
  }
  /* Contenu de l'onglet remplacé sur place, sans animation ; la recherche garde le curseur */
  function corps() {
    const b = $('#ad-body', root); if (!b) return;
    const a = document.activeElement, fid = a && b.contains(a) && a.id ? a.id : '', pos = fid && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null;
    b.innerHTML = VUES[tab]();
    dessiner(b);
    if (tab === 'stats') monterCarte(b);
    if (fid) { const n = document.getElementById(fid); if (n) { n.focus(); if (pos && n.setSelectionRange) n.setSelectionRange(pos[0], pos[1]); } }
    if (tab === 'fonds') photosFonds();
  }
  function rendu() {
    if (!root) return;
    root.innerHTML = '<div class="ad-page calme">' + entete() + '<div class="ad-body" id="ad-body">' + (D ? '' : squelette()) + '</div></div>';
    if (D) corps();
    else tout().then(function () { if (root) rendu(); }, function (err) { const b = $('#ad-body', root); if (b) b.innerHTML = '<p class="of-err">' + esc(err.message) + '</p>'; });
  }
  /* Onglets, pastilles et heure de mise à jour, sans tout redessiner */
  function marque() {
    if (!root) return;
    root.querySelectorAll('.ad-tabs [data-tab]').forEach(function (b) {
      const on = b.dataset.tab === tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      const bd = b.querySelector('.ad-badge'), html = badge(b.dataset.tab);
      if (bd) { if (html) bd.outerHTML = html; else bd.remove(); } else if (html) b.insertAdjacentHTML('beforeend', html);
    });
    const t = $('.ad-refresh span', root);
    if (t) t.textContent = majLe ? new Date(majLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  }
  /* Changer d'onglet : immédiat, avec les données déjà là */
  function aller(t, pousse) {
    t = TABS.some(function (x) { return x[0] === t; }) ? t : 'stats';
    const autre = t !== tab;
    tab = t;
    if (pousse && location.hash !== '#/admin/' + t) history.pushState(null, '', '#/admin/' + t);
    if (!D || !$('.ad-page', root)) { rendu(); return; }
    marque(); corps();
    if (autre) { const sc = root.closest('main') || document.scrollingElement; if (sc) sc.scrollTop = 0; }
    if (t === 'fonds') fondsFrais();
  }
  /* Arrière-plans relus au plus toutes les 10 minutes ; l'onglet n'est redessiné que si la liste a changé */
  function fondsFrais() {
    if (!AL.Fonds) return;
    const avant = JSON.stringify(AL.Fonds.liste());
    AL.Fonds.charger(false).then(function () { if (tab === 'fonds' && D && JSON.stringify(AL.Fonds.liste()) !== avant) { corps(); photosFonds(); } });
  }
  /* Mise à jour : message si demandé ; seul ce qui a changé est redessiné */
  function rafraichit(msg) {
    if (msg) AL.toast(msg);
    const avant = JSON.stringify(D);
    return tout(true).then(function () {
      if (!root || !$('.ad-page', root)) return;
      marque();
      if (JSON.stringify(D) !== avant) corps();
    }, function (err) { AL.toast(err.message, 'error'); });
  }

  /* ---------- Actions ---------- */
  function confirme(titre, corpsTxt, bouton) {
    return AL.modal({ title: titre, body: '<p class="ad-confirm">' + corpsTxt + '</p>', buttons: [{ label: 'Annuler', value: null }, { label: bouton, value: 'ok', cls: 'primary', submit: true }] });
  }
  function erreur(err) { AL.toast(err.message, 'error'); }
  function clic(e) {
    const tb = e.target.closest('[data-tab]');
    if (tb) {
      const v = tb.dataset.tab.split(':');
      if (v[1]) { etatF = v[1]; filtre = ''; }
      aller(v[0], true); return;
    }
    if (e.target.closest('[data-refresh]')) { rafraichit(); return; }
    const ch = e.target.closest('[data-etat]');
    if (ch) { etatF = ch.dataset.etat; corps(); return; }
    const ac = e.target.closest('[data-act]');
    if (ac) {
      const m = ac.dataset.mail, act = ac.dataset.act;
      const T = { suspendre: ['Suspendre le compte', 'Le compte <b>' + esc(m) + '</b> est déconnecté de tous ses appareils et ne peut plus se connecter.', 'Suspendre'],
        retablir: ['Rétablir le compte', 'Le compte <b>' + esc(m) + '</b> peut de nouveau se connecter.', 'Rétablir'] }[act];
      confirme(T[0], T[1], T[2]).then(function (r) {
        if (!r) return;
        ac.disabled = true;
        api('compte', { email: m, act: act }).then(function () { rafraichit('Compte mis à jour'); }, function (err) { ac.disabled = false; erreur(err); });
      });
      return;
    }
    const zf = e.target.closest('[data-zone]');
    if (zf && e.target.closest('[data-fdef]')) {
      confirme('Photos d’origine', 'Les photos choisies pour cette partie du site sont retirées ; les photos d’origine reviennent.', 'Remettre').then(function (r) {
        if (r) api('fondDefaut', { zone: zf.dataset.zone }).then(function (x) { fondsMaj(x); AL.toast('Photos d’origine remises'); }, erreur);
      });
      return;
    }
    const fo = e.target.closest('[data-orig]');
    if (zf && fo && (e.target.closest('[data-fdel]') || e.target.closest('[data-fmove]'))) {
      const n = Number(fo.dataset.orig), mv0 = e.target.closest('[data-fmove]');
      let nums = ORIG.slice();
      if (mv0) { const i = nums.indexOf(n), j = i + Number(mv0.dataset.fmove); if (j < 0 || j >= nums.length) return; nums.splice(j, 0, nums.splice(i, 1)[0]); }
      else nums = nums.filter(function (x) { return x !== n; });
      const go = function () {
        occupe(zf, true); AL.toast('Enregistrement des photos d’origine…');
        origines(zf.dataset.zone, nums).then(function () { occupe(zf, false); corps(); photosFonds(); AL.toast(mv0 ? 'Ordre enregistré' : 'Photo retirée'); }, function (err) { occupe(zf, false); corps(); photosFonds(); erreur(err); });
      };
      if (mv0) go(); else confirme('Retirer la photo', 'Cette photo n’apparaîtra plus en arrière-plan.', 'Retirer').then(function (r) { if (r) go(); });
      return;
    }
    const fph = e.target.closest('[data-fid]');
    if (zf && fph && e.target.closest('[data-fdel]')) {
      const der = zf.querySelectorAll('[data-fid]').length <= 1;
      confirme('Retirer la photo', der ? 'C’est la dernière photo de cette partie du site : les photos d’origine reviendront.' : 'Cette photo n’apparaîtra plus en arrière-plan.', 'Retirer').then(function (r) {
        if (r) api('fondSuppr', { zone: zf.dataset.zone, fid: fph.dataset.fid }).then(function (x) { fondsMaj(x); AL.toast('Photo retirée'); }, erreur);
      });
      return;
    }
    const mv = e.target.closest('[data-fmove]');
    if (zf && fph && mv) {
      const ids = Array.prototype.map.call(zf.querySelectorAll('[data-fid]'), function (x) { return x.dataset.fid; }), i = ids.indexOf(fph.dataset.fid), j = i + Number(mv.dataset.fmove);
      if (j < 0 || j >= ids.length) return;
      ids.splice(j, 0, ids.splice(i, 1)[0]);
      api('fondOrdre', { zone: zf.dataset.zone, ids: ids }).then(fondsMaj, erreur);
      return;
    }
    const mb = e.target.closest('[data-msg]');
    if (mb) {
      mb.disabled = true;
      const m = (D.messages || []).filter(function (x) { return x.ligne === Number(mb.dataset.msg); })[0];
      if (m) { m.statut = 'Traité'; D.stats.messages = Math.max(0, D.stats.messages - 1); corps(); const h = $('.ad-hero', root); if (h) h.outerHTML = entete(); }
      api('message', { ligne: Number(mb.dataset.msg) }).then(function () { AL.toast('Message traité'); }, function (err) { erreur(err); rafraichit(); });
    }
  }
  function soumet(e) {
    const f = e.target;
    if (f.id !== 'ad-reg') return;
    e.preventDefault();
    const d = { contact: f.elements.contact.value.trim(), password: f.elements.password.value };
    if (!d.password) { f.elements.password.focus(); AL.toast('Indiquez votre mot de passe', 'error'); return; }
    const b = f.querySelector('button[type=submit]'); b.disabled = true;
    api('enregistrer', d).then(function (r) { D.reglages = r.reglages; f.elements.password.value = ''; rafraichit('Réglages enregistrés'); },
      function (err) { b.disabled = false; f.elements.password.value = ''; erreur(err); });
  }
  /* Ajout de photos : réduites dans le navigateur, montrées aussitôt à la suite des photos déjà là, puis envoyées une par une */
  function choisit(e) {
    const inp = e.target; if (!inp.matches || !inp.matches('input[data-fadd]')) return;
    const zf = inp.closest('[data-zone]'), zone = zf.dataset.zone, nb = ((AL.Fonds ? AL.Fonds.liste() : {})[zone] || []).length, files = Array.prototype.slice.call(inp.files || []).slice(0, 8 - (nb || ORIG.length));
    inp.value = '';
    if (!files.length) { if ((nb || ORIG.length) >= 8) AL.toast('Huit photos au plus : retirez-en une avant d’en ajouter', 'error'); return; }
    const lab = inp.closest('label'), grid = zf.querySelector('.ad-fgrid');
    const datas = [];
    files.reduce(function (p, f) { return p.then(function () { return prepare(f).then(function (d) { datas.push(d); }, function (err) { erreur(err); }); }); }, Promise.resolve()).then(function () {
      if (!datas.length) return;
      occupe(zf, true); lab.classList.add('busy');
      const debut = grid ? grid.children.length : 0;
      datas.forEach(function (d, i) {
        if (!grid) return;
        const fig = document.createElement('figure'); fig.className = 'ad-fph envoi';
        fig.innerHTML = '<img alt="" src="' + versBlob(d) + '"><span class="ad-fn">' + (debut + i + 1) + '</span><span class="ad-fwait"><span class="spin"></span>Envoi…</span>';
        grid.appendChild(fig);
      });
      const cnt = zf.querySelector('.ad-muted'); if (cnt) cnt.textContent = (debut + datas.length) + ' / 8';
      let n = 0;
      const L0 = AL.Fonds ? AL.Fonds.liste() : {}, avant = (L0[zone] || []).length ? Promise.resolve() : origines(zone, ORIG);
      avant.then(function () {
        return datas.reduce(function (p, d) { return p.then(function () { return envoie(zone, d).then(function () { n++; }); }); }, Promise.resolve());
      }).then(function () {
        occupe(zf, false); lab.classList.remove('busy'); corps(); photosFonds();
        AL.toast(n > 1 ? n + ' photos ajoutées' : 'Photo ajoutée');
      }, function (err) {
        occupe(zf, false); lab.classList.remove('busy'); corps(); photosFonds(); erreur(err);
      });
    });
  }
  function tape(e) {
    if (e.target.id !== 'ad-q') return;
    filtre = e.target.value;
    const tb = $('#ad-tb', root); if (tb) tb.innerHTML = corpsComptes();
  }

  AL.Admin = {
    show: function (el, t) {
      const neuf = root !== el; root = el;
      if (neuf) { el.addEventListener('click', clic); el.addEventListener('submit', soumet); el.addEventListener('input', tape); el.addEventListener('change', choisit); }
      if (neuf || !D || !$('.ad-page', root)) { tab = TABS.some(function (x) { return x[0] === t; }) ? t : 'stats'; rendu(); if (tab === 'fonds') fondsFrais(); }
      else aller(t, false);
      /* Données de plus de 2 minutes : affichées aussitôt puis mises à jour sans bouger la page */
      if (D && Date.now() - majLe > 120000) rafraichit();
    },
    reset: function () { D = null; majLe = 0; filtre = ''; etatF = 'tous'; if (root) root.innerHTML = ''; precharge(); }
  };
  /* Administrateur connecté : données chargées en avance, l'administration s'ouvre aussitôt */
  let preT = 0;
  function precharge() {
    clearTimeout(preT);
    const a = AL.cloud && AL.cloud.abo && AL.cloud.abo();
    if (!a || !a.admin || D) return;
    preT = setTimeout(function () { tout().catch(function () { /* réessayé à l'ouverture */ }); if (AL.Fonds) AL.Fonds.charger(false); }, 1500);
  }
  document.addEventListener('DOMContentLoaded', precharge);
})();
