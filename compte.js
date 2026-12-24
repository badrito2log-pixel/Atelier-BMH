/* Atelier BMH — notifications et formulaire « Nous contacter »
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function () {
  'use strict';
  const AL = window.AL = window.AL || {};
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const C = function () { return AL.cloud; };

  /* ---------- Notifications ---------- */
  let nb = null, liste = [], ouvert = false;
  const BELL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  function texte(n) {
    const F = function (t, p) { return t.replace(/§(\d+)/g, function (m, i) { return p[+i]; }); };
    const de = '<b translate="no">' + esc(n.de) + '</b>', nom = '<span translate="no">' + esc(n.nom) + '</span>';
    const T = {
      'partage': '§0 a partagé « §1 » avec vous', 'partage-lecture': '§0 a partagé « §1 » avec vous, en lecture', 'droit-modif': '§0 vous permet de modifier « §1 »',
      'droit-lecture': '§0 vous laisse « §1 » en lecture seule', 'partage-retire': '§0 ne partage plus « §1 » avec vous',
      'aime': '§0 aime votre publication « §1 »', 'commente': '§0 a commenté votre publication « §1 »', 'site': '§0 a ajouté votre tableau « §1 » au site', 'suit': '§0 vous suit'
    }[n.type];
    return T ? '<span class="tr-fait" translate="no">' + F(T, [de, nom]) + '</span>' : '<span translate="no">' + esc(n.nom) + '</span>';
  }
  function quand(t) {
    const d = (Date.now() - t) / 60000;
    if (d < 1) return 'à l’instant';
    if (d < 60) return 'il y a ' + Math.floor(d) + ' min';
    if (d < 1440) return 'il y a ' + Math.floor(d / 60) + ' h';
    return new Date(t).toLocaleDateString('fr-FR');
  }
  function icone(n) { return n.type === 'suit' && AL.fi ? AL.fi('user-add', 17) : n.type === 'aime' ? AL.ui('heart', 17) : n.type === 'commente' ? AL.ui('message', 17) : n.type === 'site' ? AL.ui('star', 17) : n.type === 'partage-retire' ? AL.ui('alert', 17) : n.type.indexOf('partage') === 0 || n.type.indexOf('droit') === 0 ? AL.ui('users', 17) : AL.ui('info', 17); }
  const TITRE = document.title;
  function dessine() {
    document.title = (nb ? '(' + (nb > 9 ? '9+' : nb) + ') ' : '') + TITRE;
    const box = $('#al-notif'); if (!box) return;
    const u = C() && C().user();
    box.hidden = !u;
    if (!u) return;
    if (!box.firstChild) box.innerHTML = '<button type="button" class="notif-btn" data-notif="ouvrir" aria-label="Notifications">' + BELL + '<span class="notif-n"></span></button><div class="notif-pop" role="menu"></div>';
    const badge = $('.notif-n', box);
    badge.textContent = nb > 9 ? '9+' : nb ? String(nb) : '';
    box.classList.toggle('has', !!nb);
    $('.notif-pop', box).innerHTML = '<div class="notif-h"><b>Notifications</b></div>' + (liste.length ? '<ul>' + liste.map(function (n, i) {
      return '<li><button type="button" class="notif-i' + (n.lu ? '' : ' new') + '" data-ni="' + i + '"><span class="notif-ic">' + icone(n) + '</span><span class="notif-t">' + texte(n) + '<small>' + quand(n.date) + '</small></span></button></li>';
    }).join('') + '</ul>' : '<p class="notif-vide">' + AL.ui('checkCircle', 18) + '<span>Aucune notification</span></p>');
  }
  function charge() {
    return C().api('notifs').then(function (r) { liste = r.notifs || []; nb = r.notif || 0; dessine(); return liste; });
  }
  function ouvrir(i) {
    const n = liste[i]; if (!n) return;
    $('#al-notif').classList.remove('open'); ouvert = false;
    if ((n.type.indexOf('partage') === 0 || n.type.indexOf('droit') === 0) && n.id) {
      (C().sync ? C().sync(false) : Promise.resolve()).then(function () { location.hash = '#/b/' + n.id; }, function () { location.hash = '#/b/' + n.id; });
    }
    else if (/^(aime|commente|site)$/.test(n.type) && n.id) location.hash = '#/actualite/' + n.id;
    else if (n.type === 'suit' && /^m[A-Za-z0-9]{15}$/.test(n.id)) location.hash = '#/membre/' + n.id;
  }
  AL.Notif = {
    init: function () {
      const box = $('#al-notif'); if (!box) return;
      box.addEventListener('click', function (e) {
        const b = e.target.closest('[data-notif]'), it = e.target.closest('[data-ni]');
        if (it) { ouvrir(+it.dataset.ni); return; }
        if (!b) return;
        ouvert = !box.classList.contains('open');
        box.classList.toggle('open', ouvert);
        if (!ouvert) return;
        charge().then(function () {
          if (nb) C().api('notifsLues').then(function () { nb = 0; dessine(); }, function () { /* réessayé à la prochaine ouverture */ });
        }, function () { /* hors ligne */ });
      });
      document.addEventListener('pointerdown', function (e) { if (ouvert && !e.target.closest('#al-notif')) { box.classList.remove('open'); ouvert = false; } });
      window.addEventListener('al:session', function () { nb = null; liste = []; dessine(); });
      dessine();
      /* Vérification régulière (toutes les 40 s, onglet visible) : un partage s'annonce sans recharger la page */
      let lent = false, dernier = 0;
      const verifie = function () {
        if (!C() || !C().user || !C().user() || document.hidden || Date.now() - dernier < 15000) return;
        dernier = Date.now();
        C().api(lent ? 'notifs' : 'nb').catch(function (err) { if (err && err.res && /inconnue/i.test(err.res.error || '')) lent = true; });
      };
      setInterval(function () { if (!lent || Date.now() - dernier > 120000) verifie(); }, 40000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) verifie(); });
    },
    /* Nombre de notifications non lues reçu du serveur ; une nouvelle s'annonce aussitôt */
    set: function (n) {
      const avant = nb; nb = n; dessine();
      if (avant != null && n > avant) charge().then(function (l) { const x = l.filter(function (y) { return !y.lu; })[0]; if (x) AL.toast(texte(x).replace(/<[^>]+>/g, '')); }, function () { /* hors ligne */ });
    },
    refresh: dessine
  };
  if (AL.cloud) AL.cloud.onNotif = function (n) { AL.Notif.set(n); };

  /* ---------- Fichiers joints à « Nous contacter » : PDF, photos, Word, Excel, PowerPoint, texte ; 5 au plus, 3 Mo en tout ---------- */
  const PJ_NB = 5, PJ_MAX = 3 * 1024 * 1024, PJ_DOC = /\.(pdf|docx|xlsx|pptx|odt|ods|txt|csv)$/i, PJ_IMG = /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp)$/i;
  const PJ_ACC = '.pdf,.jpg,.jpeg,.png,.gif,.webp,.heic,.heif,.docx,.xlsx,.pptx,.odt,.ods,.txt,.csv,image/*,application/pdf';
  function pjTaille(n) { return n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' Ko' : (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' Mo'; }
  function pjSigne(nom, b) {
    const e = nom.split('.').pop().toLowerCase(), t = Array.from(b.subarray(0, 1024), function (x) { return String.fromCharCode(x); }).join('');
    if (e === 'pdf') return t.indexOf('%PDF-') >= 0;
    if (e === 'jpg' || e === 'jpeg') return t.slice(0, 3) === '\u00ff\u00d8\u00ff';
    if (e === 'png') return t.slice(0, 4) === '\u0089PNG';
    if (e === 'gif') return t.slice(0, 4) === 'GIF8';
    if (e === 'txt' || e === 'csv') return b.subarray(0, 4096).indexOf(0) < 0;
    return t.slice(0, 4) === 'PK\u0003\u0004';
  }
  /* photo : ramenée à 2 000 pixels et en JPEG si elle est lourde ou d'un format que les messageries n'ouvrent pas */
  function pjImage(f, nom) {
    if (/\.gif$/i.test(nom)) return Promise.resolve({ nom: nom, blob: f });
    return new Promise(function (ok, ko) {
      const u = URL.createObjectURL(f), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('Photo impossible à ouvrir : ' + nom)); };
      im.onload = function () {
        const w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 2000 / Math.max(w, h, 1));
        if (k === 1 && f.size <= 1024 * 1024 && /\.(jpe?g|png)$/i.test(nom)) { URL.revokeObjectURL(u); ok({ nom: nom, blob: f }); return; }
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob(function (b) { if (b) ok({ nom: nom.replace(/\.[^.]+$/, '') + '.jpg', blob: b }); else ko(new Error('Photo impossible à ouvrir : ' + nom)); }, 'image/jpeg', 0.85);
      };
      im.src = u;
    });
  }
  function pjLire(f) {
    let nom = String(f.name || 'fichier');
    if (!/\.[a-z0-9]{2,5}$/i.test(nom) && /^image\/(jpeg|png|gif|webp|heic|heif)$/.test(f.type)) nom += '.' + f.type.slice(6).replace('jpeg', 'jpg');
    const img = PJ_IMG.test(nom);
    if (!img && !PJ_DOC.test(nom)) return Promise.reject(new Error('Type de fichier non accepté : ' + nom));
    if (!img && f.size > PJ_MAX) return Promise.reject(new Error('Fichier trop lourd, 3 Mo au maximum : ' + nom));
    if (!f.size) return Promise.reject(new Error('Fichier vide : ' + nom));
    return (img ? pjImage(f, nom) : Promise.resolve({ nom: nom, blob: f })).then(function (o) {
      return new Promise(function (ok, ko) {
        const r = new FileReader();
        r.onerror = function () { ko(new Error('Fichier impossible à ouvrir : ' + nom)); };
        r.onload = function () {
          const b = new Uint8Array(r.result); if (!pjSigne(o.nom, b)) { ko(new Error('Fichier abîmé ou protégé : ' + nom)); return; }
          let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
          ok({ nom: o.nom, taille: b.length, data: btoa(t), img: img });
        };
        r.readAsArrayBuffer(o.blob);
      });
    });
  }

  /* ---------- Fenêtre « Nous contacter » ---------- */
  AL.contact = function () {
    if (document.querySelector('.ct-wrap')) return;
    const u = C() && C().user ? C().user() : null, parts = u ? String(u.name || '').trim().split(/\s+/) : [];
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap ct-wrap';
    wrap.innerHTML = '<form class="modal ct-modal" novalidate><div class="modal-head"><h3>Nous contacter</h3><button type="button" class="icon-btn" data-x aria-label="Fermer">' + AL.ui('close', 16) + '</button></div>' +
      '<div class="modal-body ct-body"><div class="ct-2"><label class="fld"><span>Nom</span><input name="nom" maxlength="60" autocomplete="family-name" value="' + esc(parts.slice(1).join(' ')) + '"></label>' +
      '<label class="fld"><span>Prénom</span><input name="prenom" maxlength="60" autocomplete="given-name" value="' + esc(parts[0] || '') + '"></label></div>' +
      '<label class="fld"><span>E-mail</span><input name="email" type="email" maxlength="120" autocomplete="email" value="' + esc(u ? u.email : '') + '"></label>' +
      '<label class="fld"><span>Message</span><textarea name="message" rows="6" maxlength="3000"></textarea></label>' +
      '<div class="ct-pj"><button type="button" class="btn" data-pj>' + AL.ui('paperclip', 16) + '<span>Joindre un fichier</span></button><input type="file" name="pj" multiple hidden accept="' + PJ_ACC + '"><ul class="ct-pjl"></ul></div>' +
      '<input class="ct-hp" name="site" tabindex="-1" autocomplete="off" aria-hidden="true"></div>' +
      '<div class="modal-foot ct-foot"><p class="ct-msg" role="status"></p><button type="submit" class="btn primary">' + AL.ui('send', 16) + '<span>Envoyer</span></button></div></form>';
    (document.getElementById('al-modal-root') || document.body).appendChild(wrap);
    const f = wrap.querySelector('form'), msg = $('.ct-msg', wrap), btn = $('button[type=submit]', wrap);
    const say = function (t, k) { msg.textContent = t; msg.className = 'ct-msg' + (k ? ' ' + k : ''); };
    const v = function (n) { return f.elements[n].value.trim(); };
    let fini = false, pjs = [], envoie = false;
    const champ = f.elements.pj, liste = $('.ct-pjl', wrap), ajout = $('[data-pj]', wrap);
    function dessinePj() {
      liste.innerHTML = pjs.map(function (x, i) {
        return '<li' + (x.o ? '' : ' class="busy"') + '>' + AL.ui(PJ_IMG.test(x.nom) ? 'image' : 'file', 15) + '<b title="' + esc(x.nom) + '">' + esc(x.nom) + '</b><span>' + (x.o ? pjTaille(x.o.taille) : '…') + '</span><button type="button" data-pjx="' + i + '" aria-label="Retirer ' + esc(x.nom) + '">' + AL.ui('close', 13) + '</button></li>';
      }).join('');
      ajout.disabled = pjs.length >= PJ_NB;
    }
    ajout.addEventListener('click', function () { champ.click(); });
    champ.addEventListener('change', function () {
      const l = Array.from(champ.files); champ.value = ''; say('');
      if (envoie) return;
      if (pjs.length + l.length > PJ_NB) say(PJ_NB + ' fichiers au maximum', 'err');
      l.slice(0, PJ_NB - pjs.length).forEach(function (fi) {
        const x = { nom: fi.name || 'fichier', o: null }; pjs.push(x);
        x.p = pjLire(fi).then(function (o) {
          if (pjs.indexOf(x) < 0) return;
          if (pjs.reduce(function (n, y) { return n + (y.o ? y.o.taille : 0); }, o.taille) > PJ_MAX) throw new Error('3 Mo au maximum pour l’ensemble des fichiers');
          x.o = o; x.nom = o.nom;
        }).catch(function (er) { const i = pjs.indexOf(x); if (i >= 0) pjs.splice(i, 1); say(er.message, 'err'); }).then(dessinePj);
      });
      dessinePj();
    });
    liste.addEventListener('click', function (e) { const b = e.target.closest('[data-pjx]'); if (!b || envoie) return; pjs.splice(+b.dataset.pjx, 1); dessinePj(); if (msg.classList.contains('err')) say(''); });
    function fermer() {
      if (fini) return; fini = true;
      wrap.classList.remove('on'); document.removeEventListener('keydown', esc_, true);
      setTimeout(function () { wrap.remove(); }, 200);
    }
    function esc_(e) { if (e.key === 'Escape') { e.stopPropagation(); fermer(); } }
    document.addEventListener('keydown', esc_, true);
    wrap.addEventListener('pointerdown', function (e) { if (e.target === wrap) fermer(); });
    $('[data-x]', wrap).addEventListener('click', fermer);
    f.addEventListener('input', function (e) { e.target.classList.remove('bad'); if (msg.classList.contains('err')) say(''); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn.disabled) return;
      const bad = [];
      if (!v('nom')) bad.push('nom');
      if (!v('prenom')) bad.push('prenom');
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v('email'))) bad.push('email');
      if (v('message').length < 5) bad.push('message');
      if (bad.length) {
        bad.forEach(function (n) { f.elements[n].classList.add('bad'); });
        f.elements[bad[0]].focus();
        say(bad.length === 1 && bad[0] === 'email' && v('email') ? 'Adresse e-mail invalide' : 'Remplissez les champs en rouge', 'err');
        return;
      }
      btn.disabled = true; btn.classList.add('busy'); say('');
      Promise.all(pjs.map(function (x) { return x.p; })).then(function () {
        if (msg.classList.contains('err')) return null; /* un fichier vient d'être refusé : le message l'indique */
        envoie = true;
        const q = { nom: v('nom'), prenom: v('prenom'), email: v('email'), message: v('message'), site: f.elements.site.value }, n = pjs.length;
        if (n) q.pieces = pjs.map(function (x) { return { nom: x.o.nom, data: x.o.data }; });
        return C().api('contact', q).then(function (r) {
          f.elements.message.value = ''; pjs = []; dessinePj();
          if (n && !((r && r.pj) >= n)) { say('Message envoyé, mais sans ' + (n > 1 ? 'les fichiers joints' : 'le fichier joint'), 'err'); return; }
          say('Message envoyé, merci.', 'ok'); setTimeout(fermer, 1800);
        });
      })
        .catch(function (er) { say((er && er.message) || 'Envoi impossible, réessayez dans un instant', 'err'); })
        .then(function () { envoie = false; btn.disabled = false; btn.classList.remove('busy'); });
    });
    requestAnimationFrame(function () { wrap.classList.add('on'); const first = f.querySelector('input:not([value]), input[value=""], textarea'); if (first) first.focus(); });
  };
})();
