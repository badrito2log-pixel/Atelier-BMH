/* Actualité de la communauté : publications (texte et tableau), j'aime, commentaires, profils des membres,
   « Ajouter à mon menu » (modèle personnel) et modèles ajoutés au site par l'administrateur */
(function (AL) {
  'use strict';
  const R = AL.R, S = AL.store;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const esc = function (s) { return R.esc(String(s == null ? '' : s)); };
  const api = function (a, o) { return AL.cloud.api(a, o); };
  const IMG_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/, UID_OK = /^m[A-Za-z0-9]{15}$/;
  /* mode : « fil » (actualité) ou « membre » (profil) */
  const F = { mode: 'fil', pubs: [], fin: true, admin: false, root: null, seul: '', uid: '', moi: '', filtre: 'tout', coms: {}, ouverts: {}, lus: {}, suivis: {}, charge: false, actifs: [], membre: null, chiffres: null, onglet: 'tableaux', neuf: '', q: '', theme: '', tours: 0 };
  const M = {};            /* membres connus : identifiant public → { nom, photo, poste } */
  const VEC = {};          /* tableaux publiés déjà dessinés : identifiant → { url, b } */
  let MODELES = [];
  try { MODELES = JSON.parse(localStorage.getItem('al-modeles') || '[]') || []; } catch (e) { MODELES = []; }
  let modelesAt = 0, veille = 0, obs = null;

  function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?'; }
  function membres(o) { if (o) Object.keys(o).forEach(function (k) { if (UID_OK.test(k) && o[k]) M[k] = o[k]; }); }
  function nomDe(uid, defaut) { return (M[uid] && M[uid].nom) || defaut || ''; }
  /* Photo (image vérifiée) ou initiales ; cliquable vers le profil quand l'identifiant est connu */
  /* Couleur en dégradé de l'avatar sans photo : toujours la même pour un membre */
  function teinte(t) { let h = 0; t = String(t || ''); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h % 6; }
  function avatar(uid, nom, cls) {
    const m = M[uid], ph = m && IMG_OK.test(m.photo || '') ? m.photo : '', n = nomDe(uid, nom);
    const inner = ph ? '<img src="' + esc(ph) + '" alt="">' : esc(initials(n));
    const c = 'avatar fd-av' + (ph ? ' ph' : ' ag' + teinte(n || uid)) + (cls ? ' ' + cls : '');
    return UID_OK.test(uid || '') ? '<a class="' + c + '" href="#/membre/' + uid + '" translate="no" aria-label="' + esc(n) + '">' + inner + '</a>' : '<span class="' + c + '" translate="no">' + inner + '</span>';
  }
  function lienNom(uid, nom) {
    const n = esc(nomDe(uid, nom));
    return UID_OK.test(uid || '') ? '<a class="fd-name" href="#/membre/' + uid + '" translate="no">' + n + '</a>' : '<b translate="no">' + n + '</b>';
  }
  function quand(t) {
    const d = (Date.now() - t) / 60000;
    if (d < 1) return 'à l’instant';
    if (d < 60) return 'il y a ' + Math.floor(d) + ' min';
    if (d < 1440) return 'il y a ' + Math.floor(d / 60) + ' h';
    if (d < 10080) return 'il y a ' + Math.floor(d / 1440) + ' j';
    return new Date(t).toLocaleDateString('fr-FR');
  }
  function tool(t) { return AL.TOOLS[t] || AL.TOOLS.libre; }
  function models() { if (!S.data.models) S.data.models = []; return S.data.models; }
  function moiSession() { return (AL.cloud.session && AL.cloud.session.user) || {}; }

  /* ---------- Aperçu d'un tableau : image légère (moins de 44 000 caractères) ---------- */
  function apercu(b) {
    return new Promise(function (ok) {
      let src = '';
      try { src = AL.thumbSrc(b); } catch (e) { ok(''); return; }
      const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' })), img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        const W = 720, H = 450, c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
        const k = Math.min(W / (img.naturalWidth || W), H / (img.naturalHeight || H)), w = (img.naturalWidth || W) * k, h = (img.naturalHeight || H) * k;
        g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
        const tries = [['image/webp', 0.72], ['image/webp', 0.55], ['image/jpeg', 0.6], ['image/webp', 0.4]];
        for (let i = 0; i < tries.length; i++) { const d = c.toDataURL(tries[i][0], tries[i][1]); if (d.length <= 44000 && /^data:image\/(webp|jpeg)/.test(d)) { ok(d); return; } }
        const s = document.createElement('canvas'); s.width = 480; s.height = 300; s.getContext('2d').drawImage(c, 0, 0, 480, 300);
        const d = s.toDataURL('image/jpeg', 0.55); ok(d.length <= 44000 ? d : '');
      };
      img.onerror = function () { URL.revokeObjectURL(url); ok(''); };
      img.src = url;
    });
  }
  /* étages d'un plan : noms et hauteurs seulement */
  function niveaux(l) {
    if (!Array.isArray(l) || l.length < 2) return undefined;
    return l.slice(0, 30).map(function (q) { q = q || {}; return { name: String(q.name || '').replace(/[<>"'`&\\]/g, '').slice(0, 40), h: Math.max(200, Math.min(1500, Math.round(+q.h) || 300)) }; });
  }
  function donnees(b) { return JSON.stringify({ v: 1, elements: b.elements || [], pst: b.pst === 'archi' ? 'archi' : '', levels: niveaux(b.levels) }); }
  function lire(data) {
    let d = {}; try { d = JSON.parse(data) || {}; } catch (e) { d = {}; }
    return { elements: AL.safeEls(Array.isArray(d.elements) ? d.elements : []), pst: d.pst === 'archi' ? 'archi' : '', levels: niveaux(d.levels) };
  }

  /* ---------- Tableau publié dessiné net (vectoriel), chargé quand il arrive à l'écran ---------- */
  const FILE = [];
  let enCours = 0;
  /* urgent : clic sur Voir, Utiliser ou Ajouter, ou souris dessus ; la demande passe devant les aperçus en attente */
  function vecteur(id, urgent) {
    const v0 = VEC[id];
    if (v0) {
      if (urgent && v0.j) { const i = FILE.indexOf(v0.j); if (i >= 0) { FILE.splice(i, 1); FILE.unshift(v0.j); suivant(true); } }
      return v0.p || Promise.resolve(v0);
    }
    const v = VEC[id] = {};
    v.p = new Promise(function (ok, ko) { v.j = { id: id, ok: ok, ko: ko }; if (urgent) FILE.unshift(v.j); else FILE.push(v.j); suivant(urgent); })
      .then(function () { delete v.p; delete v.j; return v; }, function (e) { delete VEC[id]; throw e; });
    return v.p;
  }
  function suivant(urgent) {
    if ((!urgent && enCours >= 2) || !FILE.length) return;
    const j = FILE.shift(); enCours++;
    api('pubTableau', { id: j.id }).then(function (r) {
      enCours--; suivant();
      const d = lire(r.data), b = { id: 'vue-' + j.id, tool: AL.TOOLS[r.outil] ? r.outil : 'libre', name: r.titre, elements: d.elements, pst: d.pst, levels: d.levels, updatedAt: 0 };
      let src = ''; try { src = AL.thumbSrc(b); } catch (e) { src = ''; }
      const v = VEC[j.id]; v.b = b; v.outil = b.tool; v.titre = r.titre; v.auteur = r.auteur; v.data = d;
      if (src) v.url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
      j.ok(v);
    }, function (e) { enCours--; suivant(); j.ko(e); });
  }
  function surveille() {
    if (!F.root) return;
    if (!obs && 'IntersectionObserver' in window) {
      obs = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          obs.unobserve(e.target);
          const id = e.target.dataset.vec;
          vecteur(id).then(function (v) { if (!v.url) return; document.querySelectorAll('img[data-vec="' + id + '"]').forEach(function (im) { im.src = v.url; im.classList.add('net'); }); }, function () { /* l'aperçu reste */ });
        });
      }, { rootMargin: '400px 0px' });
    }
    F.root.querySelectorAll('img[data-vec]:not(.net)').forEach(function (im) { if (obs) obs.observe(im); });
  }

  /* ---------- Modèles : mon menu et modèles du site ---------- */
  function changed() { window.dispatchEvent(new CustomEvent('al:modeles')); }
  function syncModeles(force) {
    if (!AL.cloud || !AL.cloud.session || (!force && Date.now() - modelesAt < 10 * 60 * 1000)) return Promise.resolve(MODELES);
    modelesAt = Date.now();
    return api('modeles').then(function (r) {
      MODELES = (r.modeles || []).filter(function (m) { return m && /^p\w+$/.test(m.id) && AL.TOOLS[m.outil]; });
      try { localStorage.setItem('al-modeles', JSON.stringify(MODELES)); } catch (e) { /* stockage plein */ }
      changed();
      return MODELES;
    }, function () { return MODELES; });
  }
  function creer(tool, name, d) {
    const b = S.create(tool, name, d.elements, '');
    if (d.pst) { b.pst = d.pst; S.touch(); }
    const lv = niveaux(d.levels); if (lv) { b.levels = lv; b.lvl = 0; S.touch(); }
    location.hash = '#/b/' + b.id;
    return b;
  }
  /* Nouveau tableau à partir d'un modèle (« m:<id> » : mon menu, « o:<id> » : modèle du site) */
  function depuis(key) {
    const k = String(key || ''), id = k.slice(2);
    if (k.indexOf('m:') === 0) {
      const m = models().find(function (x) { return x.id === id; });
      if (m) creer(m.tool, m.name, { elements: AL.safeEls(JSON.parse(JSON.stringify(m.els))), pst: m.pst });
      return;
    }
    if (k.indexOf('o:') === 0) {
      AL.toast('Ouverture du modèle…');
      api('pubTableau', { id: id }).then(function (r) { creer(r.outil, r.titre, lire(r.data)); }, function (err) { AL.toast(err.message, 'error'); });
    }
  }
  function ajouter(p, btn) {
    if (models().some(function (m) { return m.pub === p.id; })) { AL.toast('Déjà dans votre menu'); return; }
    if (btn) btn.classList.add('busy');
    vecteur(p.id, true).then(function (r) {
      if (btn) btn.classList.remove('busy');
      if (models().some(function (m) { return m.pub === p.id; })) return;
      const d = JSON.parse(JSON.stringify(r.data || {}));
      models().unshift({ id: 'm' + S.uid(), pub: p.id, tool: AL.TOOLS[r.outil] ? r.outil : 'libre', name: String(r.titre || 'Tableau').slice(0, 120), auteur: String(r.auteur || p.auteur || '').slice(0, 80),
        apercu: IMG_OK.test(p.apercu || '') ? p.apercu : '', els: d.elements, pst: d.pst, at: Date.now() });
      if (models().length > 80) models().length = 80;
      S.flush(); changed();
      AL.toast('Ajouté à votre menu');
      if (F.root) dessineCote();
    }, function (err) { if (btn) btn.classList.remove('busy'); AL.toast(err.message, 'error'); });
  }
  function retirerModele(id) {
    const l = models(), i = l.findIndex(function (m) { return m.id === id; });
    if (i < 0) return;
    l.splice(i, 1); S.flush(); changed();
    if (F.root) dessineCote();
  }

  /* ---------- Publications ---------- */
  function imgTableau(p, cls) {
    const v = VEC[p.id], Tt = tool(p.outil);
    if (v && v.url) return '<img class="net' + (cls ? ' ' + cls : '') + '" src="' + v.url + '" alt="" data-vec="' + esc(p.id) + '">';
    if (IMG_OK.test(p.apercu || '')) return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(p.apercu) + '" alt="" data-vec="' + esc(p.id) + '">';
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" data-vec="' + esc(p.id) + '"><span class="fd-noimg">' + AL.icon(Tt.icon, 64) + '</span>';
  }
  function socialHTML(p) {
    if (!p.aimes) return '';
    const l = (p.aimeurs || []).filter(function (u) { return UID_OK.test(u); });
    const noms = l.slice(0, 2).map(function (u) { return '<span translate="no">' + esc(nomDe(u, '')) + '</span>'; }).filter(function (x) { return x !== '<span translate="no"></span>'; });
    const reste = p.aimes - noms.length;
    const txt = noms.length ? noms.join(', ') + (reste > 0 ? ' et ' + reste + (reste > 1 ? ' autres' : ' autre') : '') : p.aimes + ' j’aime';
    return '<button type="button" class="fd-social" data-fa="aimeurs"><span class="fd-stack">' + l.slice(0, 3).map(function (u) { return avatar(u, '', 'xs'); }).join('').replace(/<a /g, '<span ').replace(/<\/a>/g, '</span>') +
      '<span class="fd-hz">' + AL.fa('heart', 12) + '</span></span><span class="fd-st">' + txt + '</span></button>';
  }
  function postHTML(p) {
    const Tt = tool(p.outil), m = M[p.uid] || {};
    const long = p.texte && (p.texte.length > 360 || p.texte.split('\n').length > 5) && !F.lus[p.id];
    const txt = p.texte ? '<div class="fd-txt' + (long ? ' long' : '') + '">' + esc(p.texte) + '</div>' + (long ? '<button type="button" class="fd-lire" data-fa="lire">… voir plus</button>' : '') : '';
    const board = p.tableau ? '<div class="fd-board"><div class="fd-imgw"><button type="button" class="fd-img" data-fa="voir" aria-label="Voir le tableau en grand">' + imgTableau(p) + '</button>' +
      '<span class="fd-loupe" aria-hidden="true"></span><button type="button" class="fd-zoom" data-fa="voir" title="Voir en grand" aria-label="Voir en grand">' + AL.fa('zoom', 16) + '</button></div>' +
      '<div class="fd-bfoot"><span class="fd-bic">' + AL.icon(Tt.icon, 26) + '</span><span class="fd-bt"><b translate="no">' + esc(p.titre) + '</b><small>' + esc(Tt.full) + '</small></span>' +
      (p.moi ? '<button type="button" class="btn sm" data-fa="modtab" title="Modifier ce tableau publié">' + AL.fa('edit', 16) + '<span>Modifier le tableau</span></button>' :
        '<button type="button" class="btn sm" data-fa="copie" title="Créer un tableau à partir de celui-ci">' + AL.fa('copy', 16) + '<span>Utiliser</span></button>') +
      '<button type="button" class="btn primary sm" data-fa="ajouter">' + AL.fa('bookmark', 16) + '<span>Ajouter à mon menu</span></button>' +
      (F.admin ? '<button type="button" class="btn sm' + (p.site ? ' on' : '') + '" data-fa="site">' + AL.fa('star', 16) + '<span>' + (p.site ? 'Retirer du site' : 'Ajouter au site') + '</span></button>' : '') + '</div></div>' : '';
    const open = F.ouverts[p.id];
    return '<article class="panel fd-post" data-id="' + esc(p.id) + '"><header class="fd-ph">' + avatar(p.uid, p.auteur) +
      '<div class="fd-who">' + lienNom(p.uid, p.auteur) + (m.poste || m.ent ? '<small class="fd-head" translate="no">' + esc([m.poste, m.ent].filter(Boolean).join(' · ')) + '</small>' : '') + '<small>' + esc(quand(p.date)) + (p.modif ? ' · modifiée' : '') + '</small></div>' +
      (p.site ? '<span class="fd-badge">' + AL.fa('star', 16) + '<span>Sur le site</span></span>' : '') +
      (!p.moi && !F.suivis[p.uid] ? suitBouton(p.uid, 'fd-suitp') : '') +
      (p.moi ? '<button type="button" class="icon-btn fd-del fd-mod" data-fa="modif" title="Modifier la publication" aria-label="Modifier la publication">' + AL.fa('edit', 16) + '</button>' : '') +
      (p.moi || F.admin ? '<button type="button" class="icon-btn fd-del" data-fa="suppr" title="' + (p.moi ? 'Supprimer' : 'Retirer la publication') + '" aria-label="' + (p.moi ? 'Supprimer' : 'Retirer la publication') + '">' + AL.fa('trash', 16) + '</button>' : '') + '</header>' +
      txt + board +
      '<div class="fd-meta">' + socialHTML(p) + (p.coms ? '<button type="button" class="fd-cnt" data-fa="coms">' + p.coms + ' commentaire' + (p.coms > 1 ? 's' : '') + '</button>' : '') + '</div>' +
      '<footer class="fd-acts"><button type="button" class="fd-act' + (p.aime ? ' on' : '') + '" data-fa="aimer" aria-pressed="' + (p.aime ? 'true' : 'false') + '">' + AL.fa('heart', 18) + '<span>J’aime</span></button>' +
      '<button type="button" class="fd-act' + (open ? ' on' : '') + '" data-fa="coms">' + AL.fa('comment', 18) + '<span>Commenter</span></button>' +
      (p.tableau ? '<button type="button" class="fd-act" data-fa="voir">' + AL.fa('eye', 18) + '<span>Voir</span></button>' : '') + '</footer>' +
      '<div class="fd-coms"' + (open ? '' : ' hidden') + '>' + comsHTML(p) + '</div></article>';
  }
  function comsHTML(p) {
    const l = F.coms[p.id];
    const items = l ? l.map(function (c) {
      return '<div class="fd-com" data-cid="' + esc(c.id) + '">' + avatar(c.uid, c.nom, 'sm') + '<div class="fd-cb"><div class="fd-cbub">' + lienNom(c.uid, c.nom) + '<p>' + esc(c.texte) + '</p></div><small>' + esc(quand(c.date)) +
        (c.moi || F.admin ? ' · <button type="button" class="fd-link" data-fa="csuppr">Supprimer</button>' : '') + '</small></div></div>';
    }).join('') : '<div class="fd-wait"><span class="spin"></span></div>';
    return items + '<form class="fd-cform" data-fa="cform">' + avatar(F.moi, moiSession().name, 'sm') + '<input name="c" maxlength="1000" autocomplete="off" placeholder="Écrire un commentaire" aria-label="Écrire un commentaire"><button type="submit" class="icon-btn" aria-label="Envoyer">' + AL.fa('send', 16) + '</button></form>';
  }
  /* Recherche et thèmes de l'actualité : le thème d'une publication vient du tableau joint
     (famille de l'outil) et des mots du message ; un même message peut relever de plusieurs thèmes. */
  const THEMES = [
    { k: 'lean', t: 'Lean', ic: 't-lean', outils: ['vsm', 'flux', 'spaghetti', 'deroulement', 'gemba', 'visuel', 'cinqs', 'troism', 'smed', 'yamazumi', 'kanban', 'pdca', 'a3', 'gaineffort'],
      mots: ['lean', 'kaizen', 'vsm', 'value stream', '5s', 'muda', 'mura', 'muri', 'gaspillage', 'gaspillages', 'juste a temps', 'flux tire', 'flux tendu', 'kanban', 'takt', 'gemba', 'smed', 'poka yoke', 'poka-yoke', 'andon', 'hoshin', 'amelioration continue', 'toyota', 'tps'] },
    { k: 'qse', t: 'QSE', ic: 't-qse', outils: ['qse', 'amdec', 'risques'],
      mots: ['qse', 'hse', 'qhse', 'qualite', 'securite', 'environnement', 'iso', '9001', '14001', '45001', 'audit', 'audits', 'non conformite', 'non-conformite', 'non conformites', 'non-conformites', 'accident', 'accidents', 'presqu accident', 'amdec', 'epi', 'risque', 'risques'] },
    { k: 'projet', t: 'Gestion de projet', ic: 't-projet', outils: ['gantt', 'raci', 'mindmap', 'swot', 'qqoqccp'],
      mots: ['projet', 'projets', 'gestion de projet', 'gantt', 'raci', 'planning', 'jalon', 'jalons', 'livrable', 'livrables', 'kick-off', 'kickoff', 'sprint', 'agile', 'scrum', 'cahier des charges', 'chef de projet', 'pmo', 'retroplanning', 'retro-planning'] },
    { k: 'logi', t: 'Logistique et supply chain', ic: 't-logi', outils: ['ddmrp', 'abc', 'kraljic', 'chargement', 'tournee'],
      mots: ['logistique', 'supply', 'supply chain', 'chaine logistique', 'stock', 'stocks', 'approvisionnement', 'approvisionnements', 'transport', 'transports', 'entrepot', 'entrepots', 'magasin', 'livraison', 'livraisons', 'achat', 'achats', 'fournisseur', 'fournisseurs', 'ddmrp', 'mrp', 'palette', 'palettes', 'inventaire', 'tournee', 'tournees', 'prevision', 'previsions'] },
    { k: 'perf', t: 'Performance industrielle', ic: 't-perf', outils: ['trs', 'yamazumi', 'smed', 'polyvalence', 'troism'],
      mots: ['trs', 'trg', 'oee', 'productivite', 'cadence', 'cadences', 'performance', 'temps de cycle', 'rendement', 'kpi', 'kpis', 'indicateur', 'indicateurs', 'sqcdp', 'polyvalence', 'equilibrage', 'charge de travail'] },
    { k: 'prob', t: 'Résolution de problèmes', ic: 't-prob', outils: ['ishikawa', 'cinqp', 'qqoqccp', 'pareto', 'a3', 'pdca', 'amdec'],
      mots: ['probleme', 'problemes', 'resolution de probleme', 'resolution de problemes', 'cause racine', 'causes racines', 'cause-racine', '5 pourquoi', '5p', 'ishikawa', '5m', 'pareto', '8d', 'a3', 'qqoqcp', 'qqoqccp', 'dmaic', 'pdca'] }
  ];
  const plie = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase(); };
  THEMES.forEach(function (th) { th.re = new RegExp('(^|[^a-z0-9])(' + th.mots.map(function (m) { return m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[\\s-]+'); }).join('|') + ')(?=$|[^a-z0-9])'); });
  function aTheme(p, k) {
    const th = THEMES.find(function (x) { return x.k === k; }); if (!th) return true;
    if (p.tableau && th.outils.indexOf(p.outil) >= 0) return true;
    return th.re.test(plie([p.texte, p.titre].join(' ')));
  }
  function correspond(p, mots) {
    const m = M[p.uid] || {};
    const h = plie([p.texte, p.titre, p.tableau ? tool(p.outil).full : '', p.auteur, nomDe(p.uid, ''), m.poste, m.ent].join(' '));
    return mots.every(function (w) { return h.indexOf(w) >= 0; });
  }
  function rechercheActive() { return F.mode === 'fil' && !F.seul && !!(F.q || F.theme); }
  function visibles() {
    let l = F.pubs;
    if (F.mode !== 'fil') return l;
    if (F.filtre === 'tableaux') l = l.filter(function (p) { return p.tableau; });
    if (F.seul) return l;
    if (F.theme) l = l.filter(function (p) { return aTheme(p, F.theme); });
    if (F.q) { const mots = plie(F.q).split(/\s+/).filter(Boolean); l = l.filter(function (p) { return correspond(p, mots); }); }
    return l;
  }
  /* Une recherche ou un thème porte sur toute l'actualité : les pages suivantes sont chargées d'elles-mêmes */
  function completer() {
    if (!rechercheActive() || F.fin || F.busy || F.tours >= 25) return;
    F.tours++;
    charger(true).then(completer);
  }
  function relancerRecherche() { F.tours = 0; dessineListe(); completer(); }
  function squelettes(n) {
    let h = ''; for (let i = 0; i < n; i++) h += '<div class="panel fd-post fd-skel"><div class="fd-ph"><span class="sk sk-av"></span><span class="sk-l"><span class="sk sk-t"></span><span class="sk sk-s"></span></span></div><span class="sk sk-txt"></span><span class="sk sk-img"></span></div>';
    return h;
  }
  function dessineListe() {
    const box = $('#fd-list', F.root); if (!box) return;
    const l = visibles();
    const rch = rechercheActive(), encore = rch && !F.fin && F.tours < 25;
    box.innerHTML = l.length ? l.map(postHTML).join('') + (encore ? '<div class="fd-wait"><span class="spin"></span></div>' : '') :
      (!F.charge || encore ? (rch && F.charge ? '<div class="fd-wait big"><span class="spin"></span></div>' : squelettes(2)) :
        rch ? '<div class="panel fd-empty">' + AL.fa('search', 40) + '<p>Aucune publication ne correspond à cette recherche</p></div>' :
          '<div class="panel fd-empty">' + AL.fa('newspaper', 40) + '<p>Aucune publication pour le moment</p></div>');
    const more = $('#fd-more', F.root); if (more) more.hidden = F.fin || !!F.seul || rch;
    const all = $('#fd-all', F.root); if (all) all.hidden = !F.seul;
    surveille();
  }
  function majPost(id) {
    const p = F.pubs.find(function (x) { return x.id === id; }), el = F.root && F.root.querySelector('.fd-post[data-id="' + id + '"]');
    if (!p || !el) return;
    const tmp = document.createElement('div'); tmp.innerHTML = postHTML(p);
    const nw = tmp.firstChild, inp = el.querySelector('.fd-cform input'), val = inp ? inp.value : '';
    nw.classList.add('vu');
    el.replaceWith(nw);
    if (val) { const i2 = nw.querySelector('.fd-cform input'); if (i2) i2.value = val; }
    surveille();
  }
  function modeleHTML(m, site) {
    const Tt = tool(site ? m.outil : m.tool), key = (site ? 'o:' : 'm:') + m.id;
    return '<div class="fd-mi"><button type="button" class="fd-mt" data-model="' + esc(key) + '">' + (IMG_OK.test(m.apercu || '') ? '<img src="' + esc(m.apercu) + '" alt="" loading="lazy">' : '<span class="fd-noimg sm">' + AL.icon(Tt.icon, 30) + '</span>') + '</button>' +
      '<div class="fd-mx"><b translate="no">' + esc(site ? m.titre : m.name) + '</b><small><span>' + esc(Tt.name) + '</span>' + (m.auteur ? ' · <span translate="no">' + esc(m.auteur) + '</span>' : '') + '</small>' +
      '<div class="fd-mb"><button type="button" class="btn sm primary" data-model="' + esc(key) + '">' + AL.fa('plus', 16) + '<span>Nouveau</span></button>' +
      (site ? '' : '<button type="button" class="icon-btn" data-unmodel="' + esc(m.id) + '" title="Retirer de mon menu" aria-label="Retirer de mon menu">' + AL.fa('close', 16) + '</button>') + '</div></div></div>';
  }
  function dessineCote() {
    const a = $('#fd-mine', F.root), b = $('#fd-site', F.root);
    if (a) a.innerHTML = models().length ? models().map(function (m) { return modeleHTML(m, false); }).join('') : '<p class="fd-none">' + AL.fa('bookmark', 22) + '</p>';
    if (b) b.innerHTML = MODELES.length ? MODELES.map(function (m) { return modeleHTML(m, true); }).join('') : '<p class="fd-none">' + AL.fa('modele', 30) + '</p>';
  }
  function dessineGauche() {
    const me = $('#fd-me', F.root), act = $('#fd-actifs', F.root), u = moiSession(), pr = F.profil;
    if (me) {
      if (F.moi && !M[F.moi]) M[F.moi] = { nom: u.name || '', photo: IMG_OK.test(u.photo || '') ? u.photo : '', poste: u.poste || '' };
      const m = pr || { nom: u.name, poste: u.poste, photo: u.photo, infos: {}, couverture: '' }, i = infos(m.infos), f = pr ? force(pr) : 100;
      me.innerHTML = couvHTML(m, false).replace('mb-cover', 'mb-cover fd-mecov') + '<div class="fd-mebody">' + avatar(F.moi, m.nom || u.name, 'lg') + lienNom(F.moi, m.nom || u.name) +
        (m.poste ? '<small class="fd-mehead" translate="no">' + esc(m.poste) + '</small>' : '') + (i.entreprise || i.ville ? '<small class="fd-meloc" translate="no">' + esc([i.entreprise, i.ville].filter(Boolean).join(' · ')) + '</small>' : '') + '</div>' +
        (pr ? '<div class="fd-mestat"><button type="button" data-abo="abonnes" data-u="' + esc(pr.uid || F.moi) + '"><span>Abonnés</span><b>' + (Number(pr.abonnes) || 0) + '</b></button>' +
          '<button type="button" data-abo="abonnements" data-u="' + esc(pr.uid || F.moi) + '"><span>Abonnements</span><b>' + (Number(pr.abonnements) || 0) + '</b></button></div>' : '') +
        (pr && f < 100 ? '<div class="fd-meforce"><div class="mb-fh"><span>Force du profil</span><b>' + f + ' %</b></div><div class="mb-bar"><i style="width:' + f + '%"></i></div></div>' : '') +
        (F.moi ? '<div class="fd-mefoot"><a class="btn sm" href="#/membre/' + F.moi + '">' + AL.fa('user', 16) + '<span>Mon profil</span></a>' + (pr && f < 100 ? '<button type="button" class="btn sm primary" data-pf="edit">' + AL.fa('edit', 16) + '<span>Compléter</span></button>' : '') + '</div>' : '');
    }
    if (act) act.innerHTML = F.actifs.length ? F.actifs.filter(function (x) { return UID_OK.test(x); }).map(function (x) {
      const m = M[x] || {};
      return '<div class="fd-actif"><a class="fd-al" href="#/membre/' + x + '">' + avatar(x, m.nom, 'sm').replace(/<a /g, '<span ').replace(/<\/a>/g, '</span>') + '<span class="fd-bt"><b translate="no">' + esc(m.nom || '') + '</b>' + (m.poste ? '<small translate="no">' + esc(m.poste) + '</small>' : '') + '</span></a>' + (x !== F.moi ? suitBouton(x, 'mini') : '') + '</div>';
    }).join('') : '<p class="fd-none">' + AL.fa('users', 22) + '</p>';
  }
  function optionsTableaux() {
    return '<option value="">Joindre un tableau</option>' + S.list().filter(function (b) { return !b.demo && b.elements && b.elements.length; }).slice(0, 200)
      .map(function (b) { return '<option value="' + esc(b.id) + '" translate="no">' + esc(b.name) + '</option>'; }).join('');
  }

  /* listes déjà reçues (2 minutes) : réaffichées aussitôt au retour sur un filtre, puis mises à jour */
  const LISTES = {};
  function cleListe() { return [F.mode, F.uid, F.seul, F.filtre, F.theme, F.q].join('|'); }
  function charger(plus) {
    if (plus && F.busy) return Promise.resolve();
    const req = F.req = (F.req || 0) + 1; F.busy = true;
    const n = rechercheActive() ? 30 : 12;
    const o = F.seul ? { id: F.seul } : plus && F.pubs.length ? { avant: F.pubs[F.pubs.length - 1].date, n: n } : { n: n };
    if (F.mode === 'membre') { o.uid = F.uid; o.n = 30; }
    else if (F.filtre === 'miennes' && F.moi) o.uid = F.moi;
    else if (F.filtre === 'suivis') o.suivis = true;
    const mode = F.mode, cle = cleListe();
    if (!plus && F.mode === 'fil' && !F.seul) {
      const c = LISTES[cle], tout = LISTES[[F.mode, F.uid, '', 'tout', '', ''].join('|')];
      if (c && Date.now() - c.t < 120000) { F.pubs = c.pubs.slice(); F.fin = c.fin; F.charge = true; dessineListe(); }
      else if (tout && !F.theme && !F.q && (F.filtre === 'miennes' || F.filtre === 'suivis')) {
        /* en attendant le serveur : les publications déjà reçues qui correspondent */
        const l = tout.pubs.filter(function (p) { return F.filtre === 'miennes' ? F.moi && p.uid === F.moi : !!F.suivis[p.uid]; });
        if (l.length) { F.pubs = l; F.fin = true; F.charge = true; dessineListe(); }
      }
    }
    return api('pubs', o).then(function (r) {
      if (req !== F.req) return;
      F.busy = false; if (mode !== F.mode) return;
      F.charge = true; F.admin = !!r.admin; if (r.moi) F.moi = r.moi;
      membres(r.membres);
      if (r.actifs && !plus) F.actifs = r.actifs;
      if (Array.isArray(r.suivis)) { F.suivis = {}; r.suivis.forEach(function (u) { if (UID_OK.test(u)) F.suivis[u] = true; }); }
      F.pubs = plus ? F.pubs.concat(r.pubs || []) : (r.pubs || []);
      F.fin = !!r.fin;
      if (!plus) LISTES[cle] = { t: Date.now(), pubs: F.pubs.slice(), fin: F.fin };
      if (F.seul && F.pubs[0]) { F.ouverts[F.seul] = true; ouvrirComs(F.seul); }
      if (F.mode === 'membre') dessineMembre(); else { dessineListe(); dessineGauche(); if (!plus && rechercheActive()) setTimeout(completer, 0); }
    }, function (err) {
      if (req !== F.req) return;
      F.busy = false; F.charge = true;
      /* Service pas encore mis à jour : fil vide, sans message d'erreur */
      if (err.code === 'Action inconnue') { F.fin = true; if (!plus) F.pubs = []; dessineListe(); return; }
      dessineListe(); AL.toast(err.message, 'error');
    });
  }
  const COMS = {};
  function ouvrirComs(id, discret) {
    if (COMS[id]) return COMS[id];
    return (COMS[id] = api('commentaires', { id: id }).then(function (r) { delete COMS[id]; membres(r.membres); F.coms[id] = r.coms || []; if (r.admin) F.admin = true; if (F.ouverts[id]) majPost(id); },
      function (err) { delete COMS[id]; if (!discret) AL.toast(err.message, 'error'); }));
  }
  /* souris sur un bouton : sa réponse est demandée avant même le clic */
  const MEMB = {};
  function avance(e) {
    const t = e.target.closest && e.target.closest('[data-fa], a[href^="#/membre/"]'); if (!t || e.pointerType === 'touch') return;
    const h = t.getAttribute('href');
    if (h) {
      const uid = h.slice(9);
      if (UID_OK.test(uid) && F.mode === 'fil' && (!MEMB[uid] || Date.now() - MEMB[uid].t > 60000)) { const pr = api('membre', { uid: uid }); pr.catch(function () { /* redemandé au clic */ }); MEMB[uid] = { t: Date.now(), p: pr }; }
      return;
    }
    const k = t.dataset.fa, art = t.closest('[data-id]'), id = art && art.dataset.id, p = id && trouve(id);
    if (!p) return;
    if ((k === 'voir' || k === 'copie' || k === 'ajouter') && p.tableau) vecteur(id, true).catch(function () { /* nouvel essai au clic */ });
    else if (k === 'coms' && p.coms && !F.coms[id]) ouvrirComs(id, true);
  }
  /* Nouvelles publications : vérifiées toutes les 45 secondes tant que l'actualité est à l'écran */
  function veiller() {
    clearInterval(veille);
    veille = setInterval(function () {
      if (F.mode !== 'fil' || F.seul || F.filtre !== 'tout' || F.q || F.theme || !document.body.classList.contains('on-feed') || document.visibilityState !== 'visible' || !F.pubs.length) return;
      api('pubs', { n: 1 }).then(function (r) {
        const p = r.pubs && r.pubs[0];
        if (p && !F.pubs.some(function (x) { return x.id === p.id; }) && p.date > F.pubs[0].date) { membres(r.membres); F.neuf = p.id; const b = $('#fd-new', F.root); if (b) { b.hidden = false; b.querySelector('.fd-newav').innerHTML = avatar(p.uid, p.auteur, 'xs').replace(/<a /g, '<span ').replace(/<\/a>/g, '</span>'); } }
      }, function () { /* nouvelle tentative au prochain tour */ });
    }, 45000);
  }

  function publier() {
    const root = F.root, ta = $('#fd-texte', root), sel = $('#fd-board', root), btn = $('#fd-pub', root);
    const texte = (ta.value || '').trim(), b = sel.value ? S.get(sel.value) : null;
    if (!texte && !b) { AL.toast('Écrivez un message ou joignez un tableau', 'error'); ta.focus(); return; }
    btn.disabled = true; btn.classList.add('busy');
    (b ? apercu(b) : Promise.resolve('')).then(function (img) {
      const o = { texte: texte };
      if (b) o.tableau = { tool: b.tool, name: b.name, data: donnees(b), apercu: img };
      return api('publier', o);
    }).then(function (r) {
      btn.disabled = false; btn.classList.remove('busy');
      ta.value = ''; sel.value = ''; majJoint();
      membres(r.membres);
      if (r.pub && b && r.pub.tableau) { b.pub = r.pub.id; b.pubPar = r.pub.uid || F.moi; S.touch(); }
      if (r.pub) { if (r.pub.uid) F.moi = r.pub.uid; F.pubs.unshift(r.pub); dessineListe(); const el = F.root.querySelector('.fd-post'); if (el) el.classList.add('fd-in'); }
      AL.toast('Publié');
    }, function (err) { btn.disabled = false; btn.classList.remove('busy'); AL.toast(err.message, 'error'); });
  }
  function majJoint() {
    const root = F.root, sel = $('#fd-board', root), box = $('#fd-joint', root), b = sel && sel.value ? S.get(sel.value) : null;
    if (!box) return;
    if (!b) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<span class="fd-jt">' + (AL.thumbOf ? AL.thumbOf(b) : '') + '</span><span class="fd-bt"><b translate="no">' + esc(b.name) + '</b><small>' + esc(tool(b.tool).full) + '</small></span>' +
      '<button type="button" class="icon-btn" data-fa="nojoint" aria-label="Retirer le tableau">' + AL.fa('close', 16) + '</button>';
  }

  /* ---------- Fenêtres : tableau en grand (zoom, déplacement) et personnes qui aiment ---------- */
  function fenetre(cls, titre, corps, pied, garde) {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap ' + cls;
    wrap.innerHTML = '<div class="modal"><div class="modal-head"><h3 translate="no">' + titre + '</h3><button type="button" class="icon-btn" data-x aria-label="Fermer">' + AL.fa('close', 18) + '</button></div>' +
      '<div class="modal-body">' + corps + '</div>' + (pied ? '<div class="modal-foot">' + pied + '</div>' : '') + '</div>';
    $('#al-modal-root').appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('on'); });
    const onEsc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const close = function () { wrap.classList.remove('on'); document.removeEventListener('keydown', onEsc, true); setTimeout(function () { wrap.remove(); }, 200); };
    document.addEventListener('keydown', onEsc, true);
    wrap.addEventListener('click', function (e) { if ((e.target === wrap && !garde) || e.target.closest('[data-x]') || e.target.closest('a[href^="#/membre/"]')) close(); });
    return { wrap: wrap, close: close, body: wrap.querySelector('.modal-body') };
  }
  function voir(p) {
    const w = fenetre('fd-view', esc(p.titre), '<div class="fd-vz"><div class="fd-wait big"><span class="spin"></span></div></div>' +
      '<div class="fd-vtools"><button type="button" class="icon-btn" data-z="-1" aria-label="Zoom arrière">' + AL.ui('minus', 16) + '</button><span class="fd-vpc">100 %</span><button type="button" class="icon-btn" data-z="1" aria-label="Zoom avant">' + AL.ui('plus', 16) + '</button><button type="button" class="icon-btn" data-z="0" aria-label="Ajuster">' + AL.ui('fit', 16) + '</button></div>',
      '<button type="button" class="btn" data-copie>' + AL.fa('copy', 16) + '<span>Utiliser ce tableau</span></button><button type="button" class="btn primary" data-add>' + AL.fa('bookmark', 16) + '<span>Ajouter à mon menu</span></button>');
    w.wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-add]')) { ajouter(p, e.target.closest('[data-add]')); w.close(); }
      else if (e.target.closest('[data-copie]')) { w.close(); utiliser(p); }
    });
    vecteur(p.id, true).then(function (v) {
      const box = w.body.querySelector('.fd-vz');
      if (!v.url) { box.innerHTML = IMG_OK.test(p.apercu || '') ? '<img src="' + esc(p.apercu) + '" alt="">' : ''; return; }
      box.innerHTML = '<img src="' + v.url + '" alt="" draggable="false">';
      const im = box.querySelector('img'), pc = w.body.querySelector('.fd-vpc');
      let z = 1, base = 0;
      /* Zoom par la taille de l'image (et non une transformation) : le tableau est redessiné net à chaque niveau */
      const appl = function (nz, cx, cy) {
        nz = Math.max(1, Math.min(6, nz));
        const r = box.getBoundingClientRect(), ox = (cx == null ? r.width / 2 : cx - r.left), oy = (cy == null ? r.height / 2 : cy - r.top);
        const px = (box.scrollLeft + ox) / (base * z), py = (box.scrollTop + oy) / (im.offsetHeight || 1);
        z = nz; im.style.width = Math.round(base * z) + 'px';
        box.scrollLeft = px * base * z - ox; box.scrollTop = py * im.offsetHeight - oy;
        pc.textContent = Math.round(z * 100) + ' %';
        box.classList.toggle('zoom', z > 1);
      };
      const fit = function () { base = box.clientWidth - 2; z = 1; im.style.width = base + 'px'; pc.textContent = '100 %'; box.classList.remove('zoom'); };
      if (im.complete) fit(); else im.onload = fit;
      w.wrap.addEventListener('click', function (e) { const b = e.target.closest('[data-z]'); if (!b) return; const d = +b.dataset.z; if (!d) fit(); else appl(z * (d > 0 ? 1.4 : 1 / 1.4)); });
      box.addEventListener('wheel', function (e) { e.preventDefault(); appl(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
      let drag = null;
      box.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, l: box.scrollLeft, t: box.scrollTop }; box.setPointerCapture(e.pointerId); box.classList.add('grab'); });
      box.addEventListener('pointermove', function (e) { if (!drag) return; box.scrollLeft = drag.l - (e.clientX - drag.x); box.scrollTop = drag.t - (e.clientY - drag.y); });
      const up = function () { drag = null; box.classList.remove('grab'); };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      box.addEventListener('dblclick', function (e) { appl(z > 1.5 ? 1 : 2.5, e.clientX, e.clientY); });
    }, function (err) { w.close(); AL.toast(err.message, 'error'); });
  }
  /* Copie du tableau publié dans mes tableaux */
  function utiliser(p) {
    AL.toast('Ouverture du tableau…');
    vecteur(p.id, true).then(function (v) { creer(v.outil, v.titre || p.titre, { elements: AL.safeEls(JSON.parse(JSON.stringify(v.data.elements))), pst: v.data.pst, levels: v.data.levels }); }, function (err) { AL.toast(err.message, 'error'); });
  }
  function aimeurs(p) {
    const w = fenetre('fd-likes', AL.fa('heart', 16) + '<span>' + p.aimes + ' j’aime</span>', '<div class="fd-wait big"><span class="spin"></span></div>');
    api('aimeurs', { id: p.id }).then(function (r) {
      const l = (r.membres || []).filter(function (m) { return UID_OK.test(m.uid); });
      l.forEach(function (m) { M[m.uid] = { nom: m.nom, photo: m.photo, poste: m.poste }; });
      w.body.innerHTML = '<div class="fd-ll">' + l.map(function (m) {
        return '<a class="fd-actif" href="#/membre/' + m.uid + '">' + avatar(m.uid, m.nom, 'lg').replace(/<a /g, '<span ').replace(/<\/a>/g, '</span>') + '<span class="fd-bt"><b translate="no">' + esc(m.nom) + '</b>' + (m.poste ? '<small translate="no">' + esc(m.poste) + '</small>' : '') + '</span>' + AL.fa('back', 17).replace('<svg', '<svg style="transform:scaleX(-1)"') + '</a>';
      }).join('') + '</div>';
    }, function (err) { w.close(); AL.toast(err.message, 'error'); });
  }
  /* Loupe : agrandit le tableau sous la souris, sans cliquer */
  function loupe(e) {
    const wr = e.target.closest && e.target.closest('.fd-imgw');
    document.querySelectorAll('.fd-loupe.on').forEach(function (l) { if (!wr || !wr.contains(l)) l.classList.remove('on'); });
    if (!wr || e.pointerType === 'touch') return;
    const im = wr.querySelector('img.net'), lp = wr.querySelector('.fd-loupe');
    if (!im || !lp || e.target.closest('.fd-zoom')) { if (lp) lp.classList.remove('on'); return; }
    const r = im.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = 2.6, W = wr.getBoundingClientRect();
    if (x < 0 || y < 0 || x > r.width || y > r.height) { lp.classList.remove('on'); return; }
    lp.style.backgroundImage = 'url("' + im.src + '")';
    lp.style.backgroundSize = (r.width * k) + 'px ' + (r.height * k) + 'px';
    lp.style.backgroundPosition = (-(x * k) + 90) + 'px ' + (-(y * k) + 90) + 'px';
    lp.style.left = (e.clientX - W.left - 90) + 'px'; lp.style.top = (e.clientY - W.top - 90) + 'px';
    lp.classList.add('on');
  }

  /* ---------- Profil d'un membre (façon réseau professionnel) ---------- */
  const COUV_OK = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
  function infos(i) {
    i = i && typeof i === 'object' ? i : {};
    const l = function (a) { return Array.isArray(a) ? a.filter(function (x) { return x && x.titre; }) : []; };
    return { entreprise: String(i.entreprise || ''), ville: String(i.ville || ''), bio: String(i.bio || ''), lien: /^https:\/\/[^\s<>"'`\\]{3,300}$/.test(i.lien || '') ? i.lien : '',
      competences: Array.isArray(i.competences) ? i.competences.map(String) : [], experiences: l(i.experiences), formations: l(i.formations) };
  }
  /* Force du profil : part des rubriques remplies */
  function force(m) {
    const i = infos(m.infos), pts = [IMG_OK.test(m.photo || ''), COUV_OK.test(m.couverture || ''), !!m.poste, !!i.entreprise, !!i.ville, !!i.bio, i.competences.length > 0, i.experiences.length > 0];
    return Math.round(100 * pts.filter(Boolean).length / pts.length);
  }
  function lienCourt(u) { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname.replace(/\/$/, '') : '')).slice(0, 48); } catch (e) { return u; } }
  function sousLigne(m) {
    const i = infos(m.infos), l = [i.entreprise ? AL.fa('brief', 16) + '<span translate="no">' + esc(i.entreprise) + '</span>' : '', i.ville ? AL.fa('pin', 16) + '<span translate="no">' + esc(i.ville) + '</span>' : ''].filter(Boolean);
    return l.length ? '<p class="mb-loc">' + l.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</p>' : '';
  }
  function couvHTML(m, edit) {
    return '<div class="mb-cover' + (COUV_OK.test(m.couverture || '') ? ' img' : '') + '">' + (COUV_OK.test(m.couverture || '') ? '<img src="' + esc(m.couverture) + '" alt="">' : '') +
      (edit ? '<button type="button" class="mb-cvbtn" data-pf="couv">' + AL.fa('camera', 18) + '<span>' + (m.couverture ? 'Changer la couverture' : 'Ajouter une couverture') + '</span></button>' : '') + '</div>';
  }
  /* Icônes des rubriques du profil (jeu Flaticon) */
  const PIC = { building: 'brief', award: 'grad', target: 'target', info: 'info', user: 'user' };
  function sectionHTML(id, ic, titre, corps, edit) {
    return '<section class="panel mb-sec" id="' + id + '"><header class="panel-head"><span class="ph-tile sm">' + AL.fa(PIC[ic] || ic, 22) + '</span><h3>' + titre + '</h3>' +
      (edit ? '<button type="button" class="icon-btn mb-edit" data-pf="edit" title="Modifier" aria-label="Modifier">' + AL.fa('edit', 18) + '</button>' : '') + '</header><div class="mb-sb">' + corps + '</div></section>';
  }
  function parcoursHTML(l, ic) {
    return '<ol class="mb-tl">' + l.map(function (x) {
      return '<li><span class="mb-tli">' + AL.fa(PIC[ic] || ic, 20) + '</span><div><b translate="no">' + esc(x.titre) + '</b>' + (x.lieu ? '<span translate="no">' + esc(x.lieu) + '</span>' : '') +
        (x.periode ? '<small>' + esc(x.periode) + '</small>' : '') + (x.texte ? '<p>' + esc(x.texte) + '</p>' : '') + '</div></li>';
    }).join('') + '</ol>';
  }
  function ajoutHTML(txt) { return '<button type="button" class="mb-add" data-pf="edit">' + AL.fa('plus', 18) + '<span>' + txt + '</span></button>'; }
  function dessineMembre() {
    const root = F.root, m = F.membre, c = F.chiffres || {};
    if (!m) return;
    M[m.uid] = { nom: m.nom, photo: m.photo, poste: m.poste, ent: infos(m.infos).entreprise };
    const i = infos(m.infos), moi = !!m.moi, tab = F.pubs.filter(function (p) { return p.tableau; });
    const dep = m.depuis ? new Date(m.depuis).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '';
    $('#mb-hero', root).innerHTML = couvHTML(m, moi) + '<div class="mb-id"><span class="mb-avw">' + avatar(m.uid, m.nom, 'xl').replace(/<a /g, '<span ').replace(/<\/a>/g, '</span>') +
      (moi ? '<button type="button" class="mb-avbtn" data-pf="photo" title="Changer la photo" aria-label="Changer la photo">' + AL.fa('camera', 17) + '</button>' : '') + '</span>' +
      '<div class="mb-txt"><h1 translate="no">' + esc(m.nom) + '</h1>' + (m.poste ? '<p class="mb-head" translate="no">' + esc(m.poste) + '</p>' : (moi ? '<p class="mb-head mute">Ajoutez votre titre</p>' : '')) + sousLigne(m) +
      '<p class="mb-abo"><button type="button" data-abo="abonnes" data-u="' + esc(m.uid) + '"><b>' + (Number(c.abonnes) || 0) + '</b> abonné' + ((c.abonnes || 0) > 1 ? 's' : '') + '</button>' +
        '<button type="button" data-abo="abonnements" data-u="' + esc(m.uid) + '"><b>' + (Number(c.abonnements) || 0) + '</b> abonnement' + ((c.abonnements || 0) > 1 ? 's' : '') + '</button></p></div>' +
      (moi ? '<button type="button" class="btn primary mb-modif" data-pf="edit">' + AL.fa('edit', 17) + '<span>Modifier le profil</span></button>' : suitBouton(m.uid, 'btn mb-modif')) + '</div>';
    /* Colonne principale : présentation, activité, expérience, formation */
    $('#mb-about', root).outerHTML = i.bio || moi ? sectionHTML('mb-about', 'user', 'À propos', i.bio ? '<p class="mb-bio" translate="no">' + esc(i.bio) + '</p>' : ajoutHTML('Présentez-vous en quelques lignes'), moi && !!i.bio) : '<div id="mb-about" hidden></div>';
    $('#mb-exp', root).outerHTML = i.experiences.length || moi ? sectionHTML('mb-exp', 'building', 'Expérience', i.experiences.length ? parcoursHTML(i.experiences, 'building') : ajoutHTML('Ajouter une expérience'), moi && i.experiences.length > 0) : '<div id="mb-exp" hidden></div>';
    $('#mb-form', root).outerHTML = i.formations.length || moi ? sectionHTML('mb-form', 'award', 'Formation', i.formations.length ? parcoursHTML(i.formations, 'award') : ajoutHTML('Ajouter une formation'), moi && i.formations.length > 0) : '<div id="mb-form" hidden></div>';
    /* Colonne de droite : force du profil, compétences, coordonnées */
    const f = force(m);
    $('#mb-side', root).innerHTML = (moi && f < 100 ? '<section class="panel mb-sec mb-force"><div class="mb-sb"><div class="mb-fh"><b>Force du profil</b><span>' + f + ' %</span></div><div class="mb-bar"><i style="width:' + f + '%"></i></div>' +
        '<button type="button" class="btn sm" data-pf="edit">' + AL.fa('plus', 16) + '<span>Compléter mon profil</span></button></div></section>' : '') +
      (i.competences.length || moi ? sectionHTML('mb-comp', 'target', 'Compétences', i.competences.length ? '<div class="mb-tags">' + i.competences.map(function (t) { return '<span class="mb-tag" translate="no">' + esc(t) + '</span>'; }).join('') + '</div>' : ajoutHTML('Ajouter des compétences'), moi && i.competences.length > 0) : '') +
      sectionHTML('mb-coord', 'info', 'Informations', '<ul class="mb-info">' + (i.lien ? '<li>' + AL.fa('link', 18) + '<a href="' + esc(i.lien) + '" target="_blank" rel="noopener noreferrer nofollow ugc" translate="no">' + esc(lienCourt(i.lien)) + '</a></li>' : '') +
        (dep ? '<li>' + AL.fa('calendar', 18) + '<span>Membre depuis ' + esc(dep) + '</span></li>' : '') + '<li>' + AL.fa('board', 18) + '<span>' + tab.length + ' tableau' + (tab.length > 1 ? 'x' : '') + ' publié' + (tab.length > 1 ? 's' : '') + '</span></li></ul>', false);
    $('#mb-tabs', root).innerHTML = '<button type="button" class="mb-tab' + (F.onglet === 'tableaux' ? ' on' : '') + '" data-onglet="tableaux">' + AL.fa('board', 18) + '<span>Tableaux</span><em>' + tab.length + '</em></button>' +
      '<button type="button" class="mb-tab' + (F.onglet === 'pubs' ? ' on' : '') + '" data-onglet="pubs">' + AL.fa('newspaper', 18) + '<span>Publications</span><em>' + F.pubs.length + '</em></button>';
    const g = $('#mb-grid', root), l = $('#fd-list', root);
    g.hidden = F.onglet !== 'tableaux'; l.hidden = F.onglet !== 'pubs';
    g.innerHTML = tab.length ? tab.map(function (p) {
      const Tt = tool(p.outil);
      return '<article class="mb-card" data-id="' + esc(p.id) + '"><button type="button" class="mb-img" data-fa="voir" aria-label="Voir le tableau">' + imgTableau(p) + '</button>' +
        '<div class="mb-cf"><span class="fd-bic">' + AL.icon(Tt.icon, 22) + '</span><span class="fd-bt"><b translate="no">' + esc(p.titre) + '</b><small>' + esc(Tt.full) + ' · ' + esc(quand(p.date)) + '</small></span></div>' +
        '<div class="mb-cb"><span class="mb-n">' + AL.fa('heart', 16) + p.aimes + '</span><span class="mb-n">' + AL.fa('comment', 16) + p.coms + '</span>' +
        (p.moi ? '<button type="button" class="btn sm" data-fa="modtab">' + AL.fa('edit', 16) + '<span>Modifier</span></button>' : '<button type="button" class="btn sm" data-fa="copie">' + AL.fa('copy', 16) + '<span>Utiliser</span></button>') +
        '<button type="button" class="btn sm primary" data-fa="ajouter">' + AL.fa('bookmark', 16) + '<span>Mon menu</span></button></div></article>';
    }).join('') : (F.charge ? '<div class="fd-empty">' + AL.fa('board', 40) + '<p>Aucun tableau partagé</p></div>' : '<div class="fd-wait big"><span class="spin"></span></div>');
    l.innerHTML = F.pubs.length ? F.pubs.map(postHTML).join('') : (F.charge ? '<div class="fd-empty">' + AL.fa('newspaper', 40) + '<p>Aucune publication</p></div>' : '');
    const more = $('#fd-more', root); if (more) more.hidden = F.fin;
    surveille();
  }
  function cadreMembre(root) {
    root.innerHTML = '<div class="mb-page"><button type="button" class="btn fd-all" data-fa="tout">' + AL.fa('back', 17) + '<span>Actualité</span></button>' +
      '<section class="panel mb-hero" id="mb-hero"><div class="fd-wait big"><span class="spin"></span></div></section>' +
      '<div class="mb-cols"><div class="mb-main"><div id="mb-about"></div>' +
      '<section class="panel mb-sec mb-act"><header class="panel-head"><span class="ph-tile sm">' + AL.fa('newspaper', 22) + '</span><h3>Activité</h3></header><div class="mb-sb"><div class="mb-tabs" id="mb-tabs"></div>' +
      '<div class="mb-grid" id="mb-grid"></div><div class="fd-main mb-list" id="fd-list" hidden></div><button type="button" class="btn fd-more" id="fd-more" data-fa="plus" hidden>Voir plus</button></div></section>' +
      '<div id="mb-exp"></div><div id="mb-form"></div></div><aside class="mb-side" id="mb-side"></aside></div></div>';
  }

  /* ---------- Modifier son profil : couverture, photo, titre, entreprise, lieu, présentation, lien, compétences, parcours ---------- */
  function couverture(file, cb) {
    if (!/^image\//.test(file.type || '')) { AL.toast('Choisissez une image', 'error'); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      const W = img.naturalWidth, H = img.naturalHeight;
      if (W < 400 || H < 100) { AL.toast('Image trop petite : 400 pixels de large au moins', 'error'); return; }
      let sw = W, sh = W / 4; if (sh > H) { sh = H; sw = H * 4; }
      const sx = (W - sw) / 2, sy = (H - sh) / 2;
      /* Réduction en deux temps pour une image nette, puis qualité ajustée pour tenir dans 47 000 caractères */
      const toile = function (w) {
        let src = img, x = sx, y = sy, ww = sw, hh = sh;
        if (sw > w * 2) { const t = document.createElement('canvas'); t.width = w * 2; t.height = Math.round(w / 2); t.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, t.width, t.height); src = t; x = 0; y = 0; ww = t.width; hh = t.height; }
        const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w / 4);
        const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, x, y, ww, hh, 0, 0, c.width, c.height);
        return c;
      };
      const largeurs = [1400, 1200, 1000, 800, 640].filter(function (w) { return w <= Math.max(640, sw); });
      for (let k = 0; k < largeurs.length; k++) {
        const c = toile(largeurs[k]);
        for (let q = 0.86; q >= 0.5; q -= 0.08) {
          const d = c.toDataURL('image/webp', q); if (COUV_OK.test(d) && d.length <= 47000) { cb(d); return; }
          const j = c.toDataURL('image/jpeg', q); if (j.length <= 47000) { cb(j); return; }
        }
      }
      AL.toast('Image trop lourde', 'error');
    };
    img.onerror = function () { URL.revokeObjectURL(url); AL.toast('Image illisible', 'error'); };
    img.src = url;
  }
  /* Enregistre un changement du profil et met à jour la page, l'actualité et le haut de page */
  function enregistrer(m, champs) {
    const u = moiSession();
    const d = Object.assign({ name: m.nom, poste: m.poste || '', photo: m.photo || '' }, champs);
    return api('saveProfile', d).then(function (r) {
      const nu = r.user || {};
      m.nom = nu.name || m.nom; m.poste = nu.poste != null ? nu.poste : m.poste; m.photo = nu.photo != null ? nu.photo : m.photo;
      if (nu.infos) m.infos = nu.infos; if (nu.couverture != null) m.couverture = nu.couverture;
      if (F.profil && F.profil !== m) { m.abonnes = F.profil.abonnes; m.abonnements = F.profil.abonnements; }
      F.profil = m;
      if (AL.cloud.session) { AL.cloud.session.user = AL.cloud.utilisateur(Object.assign({}, u, { name: m.nom, poste: m.poste, photo: m.photo, uid: nu.uid || u.uid })); AL.cloud.setSession(AL.cloud.session); }
      M[m.uid] = { nom: m.nom, photo: m.photo, poste: m.poste, ent: infos(m.infos).entreprise };
      if (F.mode === 'membre' && F.membre === m) dessineMembre(); else if (F.mode === 'fil') dessineGauche();
      return m;
    });
  }
  function choisirImage(cb) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = function () { const f = i.files && i.files[0]; if (f) cb(f); };
    i.click();
  }
  function changeCouverture(m) {
    choisirImage(function (f) {
      couverture(f, function (d) {
        const old = m.couverture; m.couverture = d; if (F.membre === m) dessineMembre();
        enregistrer(m, { couverture: d }).then(function () { AL.toast('Couverture enregistrée'); }, function (err) { m.couverture = old; if (F.membre === m) dessineMembre(); AL.toast(err.message, 'error'); });
      });
    });
  }
  function changePhoto(m) {
    choisirImage(function (f) {
      AL.cloud.cropPhoto(f, function (d) {
        const old = m.photo; m.photo = d; M[m.uid] = Object.assign({}, M[m.uid], { photo: d }); if (F.membre === m) dessineMembre();
        enregistrer(m, { photo: d }).then(function () { AL.toast('Photo enregistrée'); }, function (err) { m.photo = old; M[m.uid].photo = old; if (F.membre === m) dessineMembre(); AL.toast(err.message, 'error'); });
      });
    });
  }
  function ligneParcours(x, f) {
    x = x || {};
    return '<div class="pe-row" data-l="' + f + '"><div class="pe-rf"><input data-k="titre" maxlength="' + (f === 'exp' ? 100 : 120) + '" placeholder="' + (f === 'exp' ? 'Poste' : 'Diplôme') + '" value="' + esc(x.titre || '') + '">' +
      '<input data-k="lieu" maxlength="100" placeholder="' + (f === 'exp' ? 'Entreprise' : 'École') + '" value="' + esc(x.lieu || '') + '"><input data-k="periode" maxlength="40" placeholder="Période (ex. 2023 – aujourd’hui)" value="' + esc(x.periode || '') + '">' +
      (f === 'exp' ? '<textarea data-k="texte" maxlength="400" rows="2" placeholder="Missions principales">' + esc(x.texte || '') + '</textarea>' : '') + '</div>' +
      '<button type="button" class="icon-btn" data-pe="moins" title="Retirer" aria-label="Retirer">' + AL.fa('trash', 17) + '</button></div>';
  }
  function editerProfil(m) {
    const i = infos(m.infos);
    let comp = i.competences.slice(), couv = m.couverture || '', photo = m.photo || '';
    const tags = function () { return comp.map(function (t, k) { return '<span class="mb-tag">' + esc(t) + '<button type="button" data-pe="tag" data-i="' + k + '" aria-label="Retirer ' + esc(t) + '">' + AL.fa('close', 14) + '</button></span>'; }).join(''); };
    const w = fenetre('pe-wrap', AL.fa('edit', 18) + '<span>Modifier le profil</span>',
      '<div class="pe-top"><div class="pe-cov' + (couv ? ' img' : '') + '" id="pe-cov">' + (couv ? '<img src="' + esc(couv) + '" alt="">' : '') + '<div class="pe-cb"><button type="button" class="btn sm" data-pe="couv">' + AL.fa('camera', 17) + '<span>Couverture</span></button>' +
        '<button type="button" class="btn sm ghost" data-pe="nocouv"' + (couv ? '' : ' hidden') + '>' + AL.fa('trash', 17) + '</button></div></div>' +
        '<span class="pe-av" id="pe-av">' + avatar(m.uid, m.nom, 'xl').replace(/<a /g, '<span ').replace(/<\/a>/g, '</span>') + '<button type="button" class="mb-avbtn" data-pe="photo" aria-label="Changer la photo">' + AL.fa('camera', 17) + '</button></span></div>' +
      '<form class="pe-form" novalidate autocomplete="off">' +
        '<div class="pe-g2"><label class="fld"><span>Nom et prénom</span><input name="nom" maxlength="80" value="' + esc(m.nom) + '"></label>' +
        '<label class="fld"><span>Titre</span><input name="poste" maxlength="120" value="' + esc(m.poste || '') + '" placeholder="ex. Ingénieur méthodes"></label>' +
        '<label class="fld"><span>Entreprise</span><input name="entreprise" maxlength="100" value="' + esc(i.entreprise) + '"></label>' +
        '<label class="fld"><span>Lieu</span><input name="ville" maxlength="80" value="' + esc(i.ville) + '" placeholder="ex. Dijon, France"></label></div>' +
        '<label class="fld"><span>À propos</span><textarea name="bio" maxlength="2000" rows="5">' + esc(i.bio) + '</textarea></label>' +
        '<label class="fld"><span>Lien (site ou profil professionnel)</span><input name="lien" type="url" maxlength="300" value="' + esc(i.lien) + '" placeholder="https://"></label>' +
        '<div class="fld"><span>Compétences</span><div class="pe-tags" id="pe-tags"><span class="pe-tl">' + tags() + '</span><input id="pe-tag" maxlength="40" placeholder="Ajouter puis Entrée"></div></div>' +
        '<div class="pe-sec"><b>' + AL.fa('brief', 18) + 'Expérience</b><div class="pe-list" id="pe-exp">' + i.experiences.map(function (x) { return ligneParcours(x, 'exp'); }).join('') + '</div>' +
        '<button type="button" class="btn sm" data-pe="plus" data-f="exp">' + AL.fa('plus', 16) + '<span>Ajouter une expérience</span></button></div>' +
        '<div class="pe-sec"><b>' + AL.fa('grad', 18) + 'Formation</b><div class="pe-list" id="pe-form">' + i.formations.map(function (x) { return ligneParcours(x, 'form'); }).join('') + '</div>' +
        '<button type="button" class="btn sm" data-pe="plus" data-f="form">' + AL.fa('plus', 16) + '<span>Ajouter une formation</span></button></div></form>',
      '<button type="button" class="btn" data-x>Annuler</button><button type="button" class="btn primary" data-pe="ok">' + AL.fa('save', 18) + '<span>Enregistrer</span></button>', true);
    const b = w.body, maj = function () {
      const c = b.querySelector('#pe-cov'); c.classList.toggle('img', !!couv); const im = c.querySelector('img');
      if (couv) { if (im) im.src = couv; else c.insertAdjacentHTML('afterbegin', '<img src="' + esc(couv) + '" alt="">'); } else if (im) im.remove();
      b.querySelector('[data-pe="nocouv"]').hidden = !couv;
      const av = b.querySelector('#pe-av .avatar'); av.classList.toggle('ph', !!photo); av.innerHTML = photo ? '<img src="' + esc(photo) + '" alt="">' : esc(initials(m.nom));
      b.querySelector('#pe-tags .pe-tl').innerHTML = tags();
    };
    const ajouteTag = function () {
      const inp = b.querySelector('#pe-tag'), t = inp.value.replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, 40);
      if (t && comp.length < 15 && !comp.some(function (x) { return x.toLowerCase() === t.toLowerCase(); })) comp.push(t);
      else if (comp.length >= 15) AL.toast('15 compétences au plus');
      inp.value = ''; maj();
    };
    b.querySelector('#pe-tag').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); ajouteTag(); } else if (e.key === 'Backspace' && !this.value && comp.length) { comp.pop(); maj(); } });
    w.wrap.addEventListener('click', function (e) {
      const t = e.target.closest('[data-pe]'); if (!t) return;
      const k = t.dataset.pe;
      if (k === 'couv') choisirImage(function (f) { couverture(f, function (d) { couv = d; maj(); }); });
      else if (k === 'nocouv') { couv = ''; maj(); }
      else if (k === 'photo') choisirImage(function (f) { AL.cloud.cropPhoto(f, function (d) { photo = d; maj(); }); });
      else if (k === 'tag') { comp.splice(+t.dataset.i, 1); maj(); }
      else if (k === 'plus') { const l = b.querySelector(t.dataset.f === 'exp' ? '#pe-exp' : '#pe-form'); if (l.children.length >= (t.dataset.f === 'exp' ? 8 : 5)) { AL.toast('Nombre maximal atteint'); return; } l.insertAdjacentHTML('beforeend', ligneParcours({}, t.dataset.f)); l.lastElementChild.querySelector('input').focus(); }
      else if (k === 'moins') t.closest('.pe-row').remove();
      else if (k === 'ok') {
        if (b.querySelector('#pe-tag').value.trim()) ajouteTag();
        const f = b.querySelector('.pe-form'), v = function (n) { return f.elements[n].value.trim(); };
        if (!v('nom')) { f.elements.nom.focus(); AL.toast('Indiquez votre nom', 'error'); return; }
        if (v('lien') && !/^https:\/\/[^\s<>"'`\\]{3,300}$/.test(v('lien'))) { f.elements.lien.focus(); AL.toast('Le lien doit commencer par https://', 'error'); return; }
        const lire = function (sel) { return [].slice.call(b.querySelectorAll(sel + ' .pe-row')).map(function (r) { const o = {}; r.querySelectorAll('[data-k]').forEach(function (x) { o[x.dataset.k] = x.value.trim(); }); return o; }).filter(function (o) { return o.titre; }); };
        const nv = { entreprise: v('entreprise'), ville: v('ville'), bio: f.elements.bio.value.trim(), lien: v('lien'), competences: comp, experiences: lire('#pe-exp'), formations: lire('#pe-form') };
        t.classList.add('busy'); t.disabled = true;
        const avant = { nom: m.nom, poste: m.poste };
        m.nom = v('nom'); m.poste = v('poste');
        enregistrer(m, { name: m.nom, poste: m.poste, photo: photo, couverture: couv, infos: nv }).then(function () { w.close(); AL.toast('Profil enregistré'); },
          function (err) { m.nom = avant.nom; m.poste = avant.poste; t.classList.remove('busy'); t.disabled = false; AL.toast(err.message, 'error'); });
      }
    });
  }
  /* Profil de la personne connectée (carte de gauche de l'actualité), lu une fois par visite */
  function monProfil() {
    if (F.profil || F.profilP) return F.profilP || Promise.resolve(F.profil);
    F.profilP = api('profile').then(function (r) {
      const u = r.user || {};
      F.profil = { uid: u.uid || F.moi, nom: u.name, poste: u.poste || '', photo: u.photo || '', infos: u.infos || {}, couverture: u.couverture || '', moi: true, abonnes: Number(u.abonnes) || 0, abonnements: Number(u.abonnements) || 0 };
      F.profilP = null; return F.profil;
    }, function () { F.profilP = null; return null; });
    return F.profilP;
  }

  /* ---------- Abonnements : suivre un membre, abonnés et abonnements ---------- */
  function suitBouton(uid, cls) {
    if (!UID_OK.test(uid) || uid === F.moi) return '';
    const on = !!F.suivis[uid];
    return '<button type="button" class="fd-suit' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-suit="' + uid + '" aria-pressed="' + on + '" title="' + (on ? 'Ne plus suivre' : 'Suivre ses publications') + '">' +
      AL.fa(on ? 'usercheck' : 'useradd', 17) + '<span>' + (on ? 'Abonné' : 'Suivre') + '</span></button>';
  }
  function majSuit(uid) {
    const on = !!F.suivis[uid];
    document.querySelectorAll('[data-suit="' + uid + '"]').forEach(function (b) {
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Ne plus suivre' : 'Suivre ses publications';
      b.innerHTML = AL.fa(on ? 'usercheck' : 'useradd', 17) + '<span>' + (on ? 'Abonné' : 'Suivre') + '</span>';
    });
  }
  function suivre(uid) {
    if (!UID_OK.test(uid) || uid === F.moi) return;
    const veut = !F.suivis[uid], d = veut ? 1 : -1, nom = nomDe(uid, 'ce membre');
    const applique = function (sens) {
      if (sens > 0 === veut) F.suivis[uid] = true; else delete F.suivis[uid];
      if (F.membre && F.membre.uid === uid && F.chiffres) F.chiffres.abonnes = Math.max(0, (F.chiffres.abonnes || 0) + sens * d);
      if (F.membre && F.membre.moi && F.chiffres) F.chiffres.abonnements = Math.max(0, (F.chiffres.abonnements || 0) + sens * d);
      if (F.profil) F.profil.abonnements = Math.max(0, (F.profil.abonnements || 0) + sens * d);
      majSuit(uid);
      if (F.mode === 'membre') dessineMembre(); else if (F.root) dessineGauche();
    };
    applique(1);
    api('suivre', { uid: uid, suivre: veut }).then(function (r) {
      if (F.membre && F.membre.uid === uid && F.chiffres && r.abonnes != null) { F.chiffres.abonnes = r.abonnes; if (F.mode === 'membre') dessineMembre(); }
      AL.toast(veut ? 'Vous suivez ' + nom : 'Vous ne suivez plus ' + nom);
      if (F.mode === 'fil' && F.filtre === 'suivis') charger(false);
    }, function (err) { applique(-1); AL.toast(err.message, 'error'); });
  }
  function listeAbo(uid, liste) {
    if (!UID_OK.test(uid || '')) return;
    const ab = liste === 'abonnements';
    const w = fenetre('fd-likes fd-abo', AL.fa('users', 16) + '<span>' + (ab ? 'Abonnements' : 'Abonnés') + '</span>', '<div class="fd-wait big"><span class="spin"></span></div>');
    w.wrap.addEventListener('click', function (e) { const s = e.target.closest('[data-suit]'); if (s) { e.preventDefault(); suivre(s.dataset.suit); } });
    api('abonnes', { uid: uid, liste: ab ? 'abonnements' : 'abonnes' }).then(function (r) {
      const l = (r.membres || []).filter(function (m) { return UID_OK.test(m.uid); });
      l.forEach(function (m) { M[m.uid] = { nom: m.nom, photo: m.photo, poste: m.poste, ent: m.ent || '' }; if (m.suivi) F.suivis[m.uid] = true; });
      w.body.innerHTML = l.length ? '<div class="fd-ll">' + l.map(function (m) {
        return '<div class="fd-actif"><a class="fd-al" href="#/membre/' + m.uid + '">' + avatar(m.uid, m.nom, 'lg').replace(/<a /g, '<span ').replace(/<\/a>/g, '</span>') + '<span class="fd-bt"><b translate="no">' + esc(m.nom) + '</b>' +
          (m.poste || m.ent ? '<small translate="no">' + esc([m.poste, m.ent].filter(Boolean).join(' · ')) + '</small>' : '') + '</span></a>' + (m.moi ? '' : suitBouton(m.uid, 'mini')) + '</div>';
      }).join('') + '</div>' : '<div class="fd-empty">' + AL.fa('users', 40) + '<p>' + (ab ? 'Aucun abonnement pour l’instant' : 'Aucun abonné pour l’instant') + '</p></div>';
    }, function (err) { w.close(); AL.toast(err.message, 'error'); });
  }

  /* ---------- Modifier une publication : texte, et tableau publié dans l'éditeur ---------- */
  function remplacePub(np) {
    const i = F.pubs.findIndex(function (x) { return x.id === np.id; }); if (i < 0) return;
    const old = F.pubs[i]; np.aimeurs = old.aimeurs || []; np.aime = old.aime; np.aimes = old.aimes; np.coms = old.coms;
    F.pubs[i] = np;
    if (F.mode === 'membre') dessineMembre(); else majPost(np.id);
  }
  function modifierPub(p) {
    const w = fenetre('pe-wrap fd-modpub', AL.fa('edit', 16) + '<span>Modifier la publication</span>',
      '<div class="pe-form"><label class="fld"><span>Texte</span><textarea maxlength="3000" rows="6" data-mt>' + esc(p.texte || '') + '</textarea></label>' +
      (p.tableau ? '<div class="fd-mtab"><span class="fd-bic">' + AL.icon(tool(p.outil).icon, 26) + '</span><span class="fd-bt"><b translate="no">' + esc(p.titre) + '</b><small>' + esc(tool(p.outil).full) + '</small></span>' +
        '<button type="button" class="btn sm" data-mtab>' + AL.fa('edit', 16) + '<span>Modifier le tableau</span></button></div>' : '') + '</div>',
      '<button type="button" class="btn" data-x>Annuler</button><button type="button" class="btn primary" data-mok>' + AL.fa('save', 18) + '<span>Enregistrer</span></button>', true);
    const ta = w.body.querySelector('[data-mt]'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    w.wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-mtab]')) { w.close(); modifierTableau(p); return; }
      const ok = e.target.closest('[data-mok]'); if (!ok) return;
      const t = ta.value.trim();
      if (!t && !p.tableau) { AL.toast('Écrivez un message', 'error'); ta.focus(); return; }
      ok.disabled = true; ok.classList.add('busy');
      api('pubModif', { id: p.id, texte: t }).then(function (r) { w.close(); if (r.pub) remplacePub(r.pub); AL.toast('Publication modifiée'); },
        function (err) { ok.disabled = false; ok.classList.remove('busy'); AL.toast(err.message, 'error'); });
    });
  }
  /* Ouvre le tableau publié dans l'éditeur (le tableau d'origine s'il est encore là, sinon une copie liée à la publication) */
  function modifierTableau(p, btn) {
    if (!p.moi || !p.tableau) return;
    const lie = Object.keys(S.data.boards).map(function (k) { return S.data.boards[k]; }).filter(function (b) { return b.pub === p.id; })
      .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); })[0];
    if (lie) { location.hash = '#/b/' + lie.id; return; }
    if (btn) btn.classList.add('busy');
    api('pubTableau', { id: p.id }).then(function (r) {
      if (btn) btn.classList.remove('busy');
      const b = creer(AL.TOOLS[r.outil] ? r.outil : 'libre', String(r.titre || 'Tableau').slice(0, 120), lire(r.data));
      b.pub = p.id; b.pubPar = F.moi; S.touch();
    }, function (err) { if (btn) btn.classList.remove('busy'); AL.toast(err.message, 'error'); });
  }
  /* Bouton « Mettre à jour la publication » dans l'en-tête de l'éditeur */
  function boutonPub() {
    const bt = $('#bh-pubmaj'), b = AL.E && AL.E.board, u = moiSession();
    if (!bt) return;
    const ok = !!(b && /^p\w{4,40}$/.test(b.pub || '') && !AL.E.readonly && !AL.E.guest && (!b.pubPar || !u.uid || b.pubPar === u.uid));
    bt.hidden = !ok;
    if (ok && !bt.firstChild) bt.innerHTML = AL.fi('cloud-upload', 16) + '<span class="hide-sm">Mettre à jour la publication</span>';
  }
  function majPublication() {
    const b = AL.E && AL.E.board, bt = $('#bh-pubmaj');
    if (!b || !b.pub) return;
    if (AL.E.commitText) AL.E.commitText();
    bt.disabled = true; bt.classList.add('busy');
    apercu(b).then(function (img) {
      return api('pubModif', { id: b.pub, tableau: { tool: b.tool, name: b.name, data: donnees(b), apercu: img } });
    }).then(function (r) {
      bt.disabled = false; bt.classList.remove('busy');
      if (VEC[b.pub]) { if (VEC[b.pub].url) URL.revokeObjectURL(VEC[b.pub].url); delete VEC[b.pub]; }
      if (r.pub) remplacePub(r.pub);
      AL.toast('Publication mise à jour');
    }, function (err) {
      bt.disabled = false; bt.classList.remove('busy');
      if (/introuvable/i.test(err.message)) { delete b.pub; delete b.pubPar; S.touch(); boutonPub(); }
      AL.toast(err.message, 'error');
    });
  }
  document.addEventListener('click', function (e) { if (e.target.closest('#bh-pubmaj')) majPublication(); });
  if (AL.E && AL.E.open) { const o = AL.E.open; AL.E.open = function () { const r = o.apply(this, arguments); boutonPub(); return r; }; }
  window.addEventListener('hashchange', function () { setTimeout(boutonPub, 0); });

  /* ---------- Actions ---------- */
  function trouve(id) { return F.pubs.find(function (x) { return x.id === id; }); }
  function onClick(e) {
    const mk = e.target.closest('[data-model]'); if (mk) { depuis(mk.dataset.model); return; }
    const um = e.target.closest('[data-unmodel]'); if (um) { retirerModele(um.dataset.unmodel); return; }
    const og = e.target.closest('[data-onglet]'); if (og) { F.onglet = og.dataset.onglet; dessineMembre(); return; }
    const pf = e.target.closest('[data-pf]');
    if (pf) {
      const m = F.mode === 'membre' ? (F.membre && F.membre.moi ? F.membre : null) : F.profil;
      if (!m) return;
      if (pf.dataset.pf === 'couv') changeCouverture(m); else if (pf.dataset.pf === 'photo') changePhoto(m); else editerProfil(m);
      return;
    }
    const sv = e.target.closest('[data-suit]'); if (sv) { e.preventDefault(); suivre(sv.dataset.suit); return; }
    const ab = e.target.closest('[data-abo]'); if (ab) { listeAbo(ab.dataset.u, ab.dataset.abo); return; }
    const fl = e.target.closest('[data-filtre]'); if (fl) { if (F.filtre === fl.dataset.filtre) return; F.filtre = fl.dataset.filtre; F.root.querySelectorAll('[data-filtre]').forEach(function (x) { x.classList.toggle('on', x === fl); }); if (F.filtre === 'tableaux') { dessineListe(); completer(); } else { F.pubs = []; F.charge = false; F.tours = 0; dessineListe(); charger(false); } return; }
    const th = e.target.closest('[data-theme]'); if (th) { F.theme = F.theme === th.dataset.theme ? '' : th.dataset.theme; F.root.querySelectorAll('[data-theme]').forEach(function (x) { const on = x.dataset.theme === F.theme; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); relancerRecherche(); return; }
    const b = e.target.closest('[data-fa]'); if (!b || b.tagName === 'FORM') return;
    const k = b.dataset.fa;
    if (k === 'publier') { publier(); return; }
    if (k === 'nojoint') { $('#fd-board', F.root).value = ''; majJoint(); return; }
    if (k === 'plus') { charger(true); return; }
    if (k === 'tout') { location.hash = '#/actualite'; return; }
    if (k === 'nouveau') { b.hidden = true; F.pubs = []; F.charge = false; dessineListe(); charger(false).then(function () { const el = F.root.querySelector('.fd-post'); if (el) el.classList.add('fd-in'); }); const sc = document.querySelector('main') || document.scrollingElement; if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const art = b.closest('[data-id]'), id = art && art.dataset.id, p = trouve(id);
    if (!p) return;
    if (k === 'lire') { F.lus[id] = true; const t = art.querySelector('.fd-txt'); if (t) t.classList.add('open'); b.remove(); return; }
    if (k === 'aimer') {
      p.aime = !p.aime; p.aimes = Math.max(0, (p.aimes || 0) + (p.aime ? 1 : -1));
      if (F.moi) { p.aimeurs = (p.aimeurs || []).filter(function (u) { return u !== F.moi; }); if (p.aime) p.aimeurs.unshift(F.moi); }
      majPost(id);
      if (p.aime) { const nb = F.root.querySelector('.fd-post[data-id="' + id + '"] [data-fa="aimer"]'); if (nb) nb.classList.add('pop'); }
      api('aimer', { id: id }).then(function (r) { p.aime = r.aime; p.aimes = r.aimes; }, function (err) { p.aime = !p.aime; p.aimes = Math.max(0, p.aimes + (p.aime ? 1 : -1)); majPost(id); AL.toast(err.message, 'error'); });
    } else if (k === 'coms') {
      F.ouverts[id] = !F.ouverts[id]; majPost(id);
      if (F.ouverts[id]) { if (!F.coms[id]) ouvrirComs(id); const inp = F.root.querySelector('.fd-post[data-id="' + id + '"] .fd-cform input'); if (inp) inp.focus(); }
    } else if (k === 'csuppr') {
      const cid = b.closest('.fd-com').dataset.cid;
      api('comSuppr', { cid: cid }).then(function (r) { F.coms[id] = (F.coms[id] || []).filter(function (c) { return c.id !== cid; }); p.coms = r.coms != null ? r.coms : Math.max(0, p.coms - 1); majPost(id); }, function (err) { AL.toast(err.message, 'error'); });
    } else if (k === 'voir') voir(p);
    else if (k === 'aimeurs') aimeurs(p);
    else if (k === 'modif') modifierPub(p);
    else if (k === 'modtab') modifierTableau(p, b);
    else if (k === 'copie') utiliser(p);
    else if (k === 'ajouter') ajouter(p, b);
    else if (k === 'site') {
      b.classList.add('busy');
      api('pubSite', { id: id, site: !p.site }).then(function (r) { p.site = !!r.site; majPost(id); syncModeles(true).then(dessineCote); AL.toast(p.site ? 'Modèle ajouté au site' : 'Modèle retiré du site'); }, function (err) { b.classList.remove('busy'); AL.toast(err.message, 'error'); });
    } else if (k === 'suppr') {
      AL.modal({ title: p.moi ? 'Supprimer la publication' : 'Retirer la publication', body: '<p>' + (p.moi ? 'Supprimer définitivement cette publication ?' : 'Retirer cette publication de l’actualité ?') + '</p>',
        buttons: [{ label: 'Annuler', value: null }, { label: p.moi ? 'Supprimer' : 'Retirer', value: 'ok', cls: 'danger', submit: true }] }).then(function (r) {
        if (!r) return;
        api('pubSuppr', { id: id }).then(function () { F.pubs = F.pubs.filter(function (x) { return x.id !== id; }); if (F.mode === 'membre') dessineMembre(); else dessineListe(); if (p.site) syncModeles(true).then(dessineCote); }, function (err) { AL.toast(err.message, 'error'); });
      });
    }
  }
  function onSubmit(e) {
    const f = e.target.closest('.fd-cform'); if (!f) return;
    e.preventDefault();
    const art = f.closest('.fd-post'), id = art.dataset.id, p = trouve(id), inp = f.querySelector('input'), t = (inp.value || '').trim();
    if (!t || !p) return;
    inp.disabled = true;
    api('commenter', { id: id, texte: t }).then(function (r) {
      membres(r.membres);
      F.coms[id] = (F.coms[id] || []).concat([r.com]); p.coms = r.coms; inp.value = ''; majPost(id);
      const i2 = F.root.querySelector('.fd-post[data-id="' + id + '"] .fd-cform input'); if (i2) i2.focus();
    }, function (err) { inp.disabled = false; AL.toast(err.message, 'error'); });
  }
  function brancher(root) {
    if (root._fd) return;
    root._fd = true;
    root.addEventListener('click', onClick);
    root.addEventListener('submit', onSubmit);
    root.addEventListener('change', function (e) { if (e.target.id === 'fd-board') majJoint(); });
    let tq = 0;
    root.addEventListener('input', function (e) {
      if (e.target.id !== 'fd-q') return;
      clearTimeout(tq);
      tq = setTimeout(function () { const v = e.target.value.trim().slice(0, 120); if (v === F.q) return; F.q = v; relancerRecherche(); }, 220);
    });
    root.addEventListener('pointermove', loupe);
    root.addEventListener('pointerover', avance);
    root.addEventListener('pointerleave', function () { document.querySelectorAll('.fd-loupe.on').forEach(function (l) { l.classList.remove('on'); }); });
  }

  AL.Feed = {
    show: function (root, id) {
      brancher(root);
      const neuf = F.root !== root || F.mode !== 'fil' || !root.querySelector('#fd-compose');
      F.root = root; F.seul = id || ''; F.mode = 'fil';
      if (neuf) {
        const u = moiSession();
        root.innerHTML = '<div class="page-head"><span class="ph-tile">' + AL.fa('newspaper', 28) + '</span><h1>Actualité</h1></div>' +
          '<div class="fd-grid"><aside class="fd-left"><section class="panel fd-me" id="fd-me"></section>' +
          '<section class="panel fd-mods"><header class="panel-head fd-g-bleu"><span class="ph-tile sm">' + AL.fa('users', 24) + '</span><h3>Membres actifs</h3></header><div class="fd-ml" id="fd-actifs"></div></section></aside>' +
          '<div class="fd-main">' +
          '<section class="panel fd-compose" id="fd-compose"><div class="fd-ctop">' + avatar(F.moi, u.name) + '<textarea id="fd-texte" maxlength="3000" rows="3" placeholder="Partagez une idée, une méthode ou un tableau avec la communauté" aria-label="Message"></textarea></div>' +
          '<div class="fd-joint" id="fd-joint" hidden></div>' +
          '<div class="fd-cbar"><label class="fd-pick">' + AL.fa('board', 16) + '<select id="fd-board" aria-label="Joindre un tableau"></select></label>' +
          '<button type="button" class="btn primary" id="fd-pub" data-fa="publier">' + AL.fa('send', 16) + '<span>Publier</span></button></div></section>' +
          '<label class="fd-cherche">' + AL.fa('search', 20) + '<input type="search" id="fd-q" maxlength="120" autocomplete="off" placeholder="Rechercher dans l’actualité" aria-label="Rechercher dans l’actualité"></label>' +
          '<div class="fd-filtres" role="tablist"><button type="button" class="fd-chip on" data-filtre="tout">' + AL.fa('newspaper', 16) + '<span>Tout</span></button><button type="button" class="fd-chip" data-filtre="tableaux">' + AL.fa('board', 16) + '<span>Tableaux</span></button><button type="button" class="fd-chip" data-filtre="suivis">' + AL.fa('users', 16) + '<span>Abonnements</span></button><button type="button" class="fd-chip" data-filtre="miennes">' + AL.fa('user', 16) + '<span>Mes publications</span></button></div>' +
          '<div class="fd-themes" role="group" aria-label="Thèmes">' + THEMES.map(function (th) { return '<button type="button" class="fd-theme" data-theme="' + th.k + '" aria-pressed="false">' + AL.fa(th.ic, 22) + '<span>' + th.t + '</span></button>'; }).join('') + '</div>' +
          '<button type="button" class="fd-new" id="fd-new" data-fa="nouveau" hidden><span class="fd-newav"></span><span>Nouvelles publications</span>' + AL.ui('chevUp', 14) + '</button>' +
          '<button type="button" class="btn fd-all" id="fd-all" data-fa="tout" hidden>' + AL.fa('back', 17) + '<span>Toute l’actualité</span></button>' +
          '<div id="fd-list"></div><button type="button" class="btn fd-more" id="fd-more" data-fa="plus" hidden>Voir plus</button></div>' +
          '<aside class="fd-side"><section class="panel fd-mods"><header class="panel-head fd-g-vert"><span class="ph-tile sm">' + AL.fa('bookmark', 24) + '</span><h3>Mon menu</h3></header><div class="fd-ml" id="fd-mine"></div></section>' +
          '<section class="panel fd-mods"><header class="panel-head fd-g-ambre"><span class="ph-tile sm">' + AL.fa('modele', 24) + '</span><h3>Modèles du site</h3></header><div class="fd-ml" id="fd-site"></div></section></aside></div>';
        F.filtre = 'tout'; F.q = ''; F.theme = '';
      }
      $('#fd-board', root).innerHTML = optionsTableaux();
      majJoint();
      F.pubs = []; F.charge = false; F.fin = true;
      dessineListe(); dessineCote(); dessineGauche();
      monProfil().then(function () { if (F.mode === 'fil' && F.root === root) dessineGauche(); });
      charger(false);
      syncModeles(true).then(dessineCote);
      veiller();
    },
    membre: function (root, uid) {
      brancher(root);
      F.root = root; F.mode = 'membre'; F.uid = uid; F.seul = ''; F.membre = null; F.chiffres = null; F.pubs = []; F.charge = false; F.fin = true; F.onglet = 'tableaux';
      cadreMembre(root);
      const pm = MEMB[uid] && Date.now() - MEMB[uid].t < 60000 ? MEMB[uid].p : api('membre', { uid: uid });
      delete MEMB[uid];
      charger(false);
      pm.then(function (r) {
        if (F.mode !== 'membre' || F.uid !== uid) return;
        F.membre = r.membre; F.chiffres = r.chiffres; if (r.membre.suivi) F.suivis[r.membre.uid] = true; else delete F.suivis[r.membre.uid];
        if (r.membre.moi) F.profil = Object.assign({}, r.membre, { abonnes: r.chiffres && r.chiffres.abonnes, abonnements: r.chiffres && r.chiffres.abonnements });
        dessineMembre();
      }, function (err) {
        if (F.mode !== 'membre') return;
        $('#mb-hero', root).innerHTML = '<div class="fd-empty">' + AL.fa('user', 40) + '<p>' + esc(err.code === 'Action inconnue' ? 'Profil indisponible pour le moment' : err.message) + '</p></div>';
      });
    },
    models: models, site: function () { return MODELES; }, depuis: depuis, sync: syncModeles
  };
})(window.AL = window.AL || {});
