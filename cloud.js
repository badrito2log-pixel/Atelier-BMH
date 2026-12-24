/* Comptes, partage et travail à plusieurs : serveur Google Apps Script relié à une feuille Google Sheets ;
   comptes et e-mails d'abord par le serveur Node.js de Vercel (même feuille), le serveur Apps Script prenant le relais s'il ne répond pas */
(function (AL) {
  'use strict';
  const S = AL.store, R = AL.R, $ = function (s) { return document.querySelector(s); };
  const KEY = 'atelier-lean-session', SHARED = 'Partagés avec moi';
  const API = 'https://script.google.com/macros/s/AKfycbxRV-AxDTujkkOq8XBtSmvAk8-DuLKB6WWKHvAwbXh-v4PuqON36N8W2_n11fnewZ3U/exec';
  const C = AL.cloud = { session: null };
  try { C.session = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { C.session = null; }

  /* ---------- Jeton et présence renouvelés chaque minute d'activité (sans limite de durée : voir la clé de reconnexion) ---------- */
  const RENOUV = 60 * 1000;
  let lastRenew = Date.now();
  try { localStorage.removeItem('atelier-lean-activite'); } catch (e) { /* stockage indisponible */ }
  /* Page notée avant une déconnexion : on y revient après la reconnexion du même compte */
  const RET = 'atelier-lean-retour', RET_OK = /^#\/[\w\/?=&-]+$/;
  function takeRetour(email) {
    let r = null;
    try { r = JSON.parse(localStorage.getItem(RET) || 'null'); localStorage.removeItem(RET); } catch (e) { r = null; }
    if (!r || r.e !== String(email || '').toLowerCase() || !(Date.now() - r.t < 7 * 864e5) || !RET_OK.test(r.h || '')) return '';
    return r.h;
  }

  function apiUrl() { return API; }
  function me() { return C.session && C.session.user ? C.session.user : null; }
  function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?'; }
  function setSession(s) {
    const was = !!C.session;
    C.session = s;
    try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) { /* stockage indisponible */ }
    S.use(s && s.user ? s.user.email : '');
    renderAccount();
    if (was && !s) window.dispatchEvent(new CustomEvent('al:session'));
  }
  /* Droits du compte connecté (administration) */
  function setAbo(a) {
    if (!C.session) return;
    const was = JSON.stringify(C.session.abo || null);
    C.session.abo = a;
    if (JSON.stringify(a) === was) return;
    try { localStorage.setItem(KEY, JSON.stringify(C.session)); } catch (e) { /* stockage indisponible */ }
    renderAccount();
  }
  C.abo = function () { return (C.session && C.session.abo) || null; };
  /* Messages lisibles par tous : aucun détail technique à l'écran */
  const TECH = /serveur|\bscript\b|\binstall|action (inconnue|non autorisée)|identifiant invalide|outil inconnu|illisible|exception|\berror\b|undefined|\bnull\b|json|https?:/i;
  const INDISPO = 'Service momentanément indisponible, réessayez dans un instant';
  function plain(m) { m = String(m || ''); return !m || m.length > 160 || TECH.test(m) ? INDISPO : m; }
  /* ---------- Serveur Node.js (Vercel) : comptes et e-mails ---------- */
  const NODE = '/api/compte', HS = 'atelier-lean-relais';
  /* Pays proposés à l'inscription (mêmes codes que la carte de l'administration), noms en français, par ordre alphabétique */
  const PAYS = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CYN CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GG GH GL GM GN GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SOL SR SS ST SV SX SY SZ TC TD TF TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE ZA ZM ZW'.split(' '), PAYS_NOMS = { SOL: 'Somaliland', CYN: 'Chypre du Nord', XK: 'Kosovo' };
  let paysTries = null;
  function listePays() {
    if (paysTries) return paysTries;
    let dn = null; try { dn = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) { dn = null; }
    paysTries = PAYS.map(function (c) { let n = PAYS_NOMS[c] || ''; if (!n) { try { n = dn ? dn.of(c) : c; } catch (e) { n = c; } } return [c, n || c]; })
      .sort(function (a, b) { return a[1].localeCompare(b[1], 'fr', { sensitivity: 'base' }); });
    return paysTries;
  }
  const NODE_ACTIONS = { signup: 1, login: 1, me: 1, confirmed: 1, resend: 1, forgot: 1, contact: 1, password: 1, logoutAll: 1, carte: 1, renouveler: 1 };
  let nodeHS = 0;
  try { nodeHS = Number(sessionStorage.getItem(HS)) || 0; } catch (e) { nodeHS = 0; }
  /* serveur Node.js sans réponse : le serveur Apps Script reprend la main pendant 3 minutes */
  function nodeDown() { nodeHS = Date.now() + 3 * 60 * 1000; try { sessionStorage.setItem(HS, String(nodeHS)); } catch (e) { /* stockage indisponible */ } }
  function nodeOk(action) { return !!NODE_ACTIONS[action] && location.protocol === 'https:' && Date.now() > nodeHS; }
  /* fichiers joints : plus de temps pour l'envoi */
  function lourd(body) { return String(body).length > 200000; }
  function sendNode(body) {
    const ctl = window.AbortController ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, lourd(body) ? 60000 : 10000) : 0;
    return fetch(NODE, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', credentials: 'same-origin', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error(INDISPO); return r.json(); }, function (err) { clearTimeout(t); throw err; })
      .then(function (res) { if (!res || typeof res !== 'object' || Array.isArray(res) || res.indisponible) throw new Error(INDISPO); return res; });
  }
  function sendGas(body) {
    const u = apiUrl();
    if (!u) return Promise.reject(new Error(INDISPO));
    return send(u, body, 1).then(function (r) { return r.json().catch(function () { throw new Error(INDISPO); }); });
  }
  function poster(action, body) {
    if (!nodeOk(action)) return sendGas(body);
    return sendNode(body).then(function (res) { return res.relais ? sendGas(body) : res; }, function () { nodeDown(); return sendGas(body); });
  }
  /* ---------- Session sans limite de durée ----------
     Le jeton de session dure 6 minutes ; la clé de reconnexion (un an, remplacée à chaque usage) en redonne un nouveau
     sans rien demander, avant une requête si besoin et après un refus. On n'est déconnecté que si le serveur refuse
     la clé elle-même (mot de passe changé, « déconnecter tous les appareils ») ou par « Se déconnecter ». */
  const SANS_SESSION = { signup: 1, login: 1, confirmed: 1, resend: 1, forgot: 1, contact: 1, reinit: 1, renouveler: 1, fonds: 1, fond: 1 };
  function finJeton(t) { try { return Number(atob(String(t || '').split('.')[0].replace(/-/g, '+').replace(/_/g, '/')).split('|')[1]) || 0; } catch (e) { return 0; } }
  function prendJeton(res) {
    if (!C.session || !res || typeof res.token !== 'string' || !res.token) return;
    C.session.token = res.token; if (typeof res.refresh === 'string' && res.refresh) C.session.refresh = res.refresh;
    try { localStorage.setItem(KEY, JSON.stringify(C.session)); } catch (e) { /* stockage indisponible */ }
  }
  let renP = null;
  /* true : nouveau jeton ; 'non' : session refusée par le serveur ; false : pas de réponse utile (réseau, ancien serveur) */
  function renouveler() {
    const s = C.session; if (!s) return Promise.resolve('non');
    if (renP) return renP;
    const action = s.refresh ? 'renouveler' : 'me', body = s.refresh ? { action: action, refresh: s.refresh } : { action: action, token: s.token };
    renP = poster(action, JSON.stringify(body)).then(function (res) {
      if (C.session !== s) return false;
      if (res && res.token) { prendJeton(res); return true; }
      return res && res.auth === false && (action === 'me' || res.reco === false) ? 'non' : false;
    }, function () { return false; }).then(function (v) { renP = null; return v; });
    return renP;
  }
  function finSession() { if (!C.session) return; stop(); setSession(null); AL.toast('Session expirée, reconnectez-vous', 'error'); }
  function api(action, o, encore) {
    const sans = !!SANS_SESSION[action];
    const avant = C.session && !sans && finJeton(C.session.token) < Date.now() + 45000 ? renouveler() : Promise.resolve(true);
    return avant.then(function (v) {
      if (v === 'non') { finSession(); return { error: 'Session expirée', auth: false }; }
      const body = Object.assign({ action: action, token: C.session && C.session.token }, o || {});
      return poster(action, JSON.stringify(body));
    }).then(function (res) {
      if (res && res.auth === false && C.session && !sans && !encore) {
        return renouveler().then(function (v) {
          if (v === true) return api(action, o, true);
          if (v === 'non') finSession();
          return traiter(action, res);
        });
      }
      return traiter(action, res);
    });
  }
  function traiter(action, res) {
    if (res && res.notif != null && me() && C.onNotif) C.onNotif(Number(res.notif) || 0);
    if (res && res.abo && me()) setAbo(res.abo);
    if (res && res.token && me() && action !== 'login' && action !== 'signup') prendJeton(res);
    if (res && res.error) { const er = new Error(plain(res.error)); er.res = res; er.code = res.error; throw er; }
    return res;
  }
  /* Requête limitée à 30 secondes (90 avec des fichiers joints) : jamais d'attente sans fin */
  function send(u, body, essais) {
    const ctl = window.AbortController ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, lourd(body) ? 90000 : 30000) : 0;
    return fetch(u, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); return r; }, function (err) {
        clearTimeout(t);
        if (err && err.name === 'AbortError') throw new Error('Pas de réponse, réessayez dans un instant');
        if (essais > 0) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return send(u, body, essais - 1); });
        throw new Error(navigator.onLine === false ? 'Pas de connexion Internet' : 'Connexion impossible, réessayez dans un instant');
      });
  }
  C.api = api;
  C.url = apiUrl;

  /* ---------- Photos de profil ---------- */
  C.photos = {};
  function av(name, email, cls) {
    const u = me(), ph = email && (C.photos[email] || (u && u.email === email ? u.photo : ''));
    return '<span class="avatar' + (cls ? ' ' + cls : '') + (ph ? ' ph' : '') + '"' + (cls === 'sm' ? ' title="' + R.esc(name || email || '') + '"' : '') + '>' + (ph ? '<img src="' + R.esc(ph) + '" alt="">' : R.esc(initials(name || email))) + '</span>';
  }
  function needPhotos(emails, done) {
    const miss = emails.filter(function (e) { return e && !(e in C.photos) && !(me() && me().email === e); });
    if (!miss.length) return;
    miss.forEach(function (e) { C.photos[e] = ''; });
    api('avatars', { emails: miss }).then(function (res) { Object.assign(C.photos, res.photos || {}); if (done) done(); }, function () { /* sans photo */ });
  }
  C.user = me;
  const INTENT = 'atelier-lean-suite';
  C.intent = function (v) {
    try { if (v === undefined) { const t = sessionStorage.getItem(INTENT); sessionStorage.removeItem(INTENT); return t; } if (v) sessionStorage.setItem(INTENT, v); else sessionStorage.removeItem(INTENT); } catch (e) { /* stockage indisponible */ }
    return null;
  };

  /* ---------- Bouton du compte (en haut à droite) ---------- */
  function renderAccount() {
    const box = $('#al-acct'); if (!box) return;
    const u = me();
    box.innerHTML = u
      ? '<button type="button" class="acct-btn" data-acct="menu" aria-label="Mon compte">' + av(u.name, u.email) + '<span class="acct-n" translate="no">' + R.esc(u.name) + '</span></button>' +
        '<div class="acct-pop" role="menu"><div class="acct-who">' + av(u.name, u.email, 'lg') + '<div translate="no"><b>' + R.esc(u.name) + '</b><span>' + R.esc(u.email) + '</span></div></div>' +
        (C.abo() && C.abo().admin ? '<button type="button" class="cm-i" data-acct="admin">' + AL.ui('shieldCheck', 16) + '<span>Administration</span></button>' : '') +
        '<button type="button" class="cm-i" data-acct="settings">' + AL.ui('gear', 16) + '<span>Paramètres</span></button>' +
        '<div class="cm-sep"></div><button type="button" class="cm-i" data-acct="logout">' + AL.ui('logout', 16) + '<span>Se déconnecter</span></button></div>'
      : '<div class="acct-guest"><button type="button" class="btn" data-acct="login">' + AL.ui('user', 16) + '<span>Se connecter</span></button><button type="button" class="btn primary" data-acct="signup"><span>Créer un compte</span></button></div>';
  }
  function bindAccount() {
    const box = $('#al-acct'); if (!box) return;
    box.addEventListener('click', function (e) {
      const b = e.target.closest('[data-acct]'); if (!b) return;
      const a = b.dataset.acct;
      if (a === 'menu') { box.classList.toggle('open'); return; }
      box.classList.remove('open');
      if (a === 'settings') location.hash = '#/parametres';
      else if (a === 'admin') location.hash = '#/admin';
      else if (a === 'logout') C.logout();
      else if (a === 'login') location.hash = '#/connexion';
      else if (a === 'signup') location.hash = '#/inscription';
    });
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest('#al-acct')) box.classList.remove('open'); });
  }
  C.logout = function () { stop(); if (location.hash !== '#/') history.replaceState(null, '', '#/'); setSession(null); C.photos = {}; };
  function markActive() {
    const now = Date.now();
    if (me() && now - lastRenew > RENOUV) {
      lastRenew = now;
      api('me').then(function () { /* jeton et clé de reconnexion pris par api() */ }, function () { /* hors ligne */ });
    }
  }
  /* Jeton gardé valide tant que le site est ouvert, même sans toucher à rien (lecture, réunion…) :
     renouvelé 2 min 30 avant la fin, contrôlé toutes les 30 secondes et au retour sur l'onglet, au réveil ou au retour du réseau.
     Avec la clé de reconnexion, rien à faire onglet caché : le jeton est repris à la première action. */
  function garder() {
    const s = C.session; if (!s || renP) return;
    if (s.refresh && document.hidden) return;
    if (finJeton(s.token) - Date.now() > 150000) return;
    renouveler().then(function (v) { if (v === 'non' && C.session === s) finSession(); });
  }
  C.garder = garder;
  function sessionChanged() { window.dispatchEvent(new CustomEvent('al:session')); }

  /* ---------- Règles du mot de passe ---------- */
  const RULES = [[function (p) { return p.length >= 8; }, '8 caractères'], [function (p) { return /\p{Lu}/u.test(p); }, 'Majuscule'], [function (p) { return /\p{Ll}/u.test(p); }, 'Minuscule'],
    [function (p) { return /\p{Nd}/u.test(p); }, 'Chiffre'], [function (p) { return /[^\p{L}\p{Nd}]/u.test(p); }, 'Caractère spécial']];
  C.pwOk = function (p) { p = String(p || ''); return p.length <= 128 && RULES.every(function (r) { return r[0](p); }); };
  function rulesHTML(p) { return '<ul class="pw-rules" aria-label="Règles du mot de passe">' + RULES.map(function (r) { return '<li' + (r[0](p) ? ' class="ok"' : '') + '>' + AL.ui(r[0](p) ? 'check' : 'close', 13) + r[1] + '</li>'; }).join('') + '</ul>'; }
  function updRules(root, p) { const u = root.querySelector('.pw-rules'); if (u) u.outerHTML = rulesHTML(p); }

  /* ---------- Page de connexion ---------- */
  const REM = 'atelier-lean-email';
  function remembered() { try { return localStorage.getItem(REM) || ''; } catch (e) { return ''; } }
  function remember(mail) { try { if (mail) localStorage.setItem(REM, mail); else localStorage.removeItem(REM); } catch (e) { /* stockage indisponible */ } }
  C.renderLogin = function (root, first) {
    let mode = 'login', wait = null, pollT = 0;
    const note = function (msg) { return msg ? '<p class="auth-err' + (msg.ok ? ' ok' : '') + '">' + R.esc(msg.t || msg) + '</p>' : ''; };
    const card = function (msg, pre) {
      pre = pre || {};
      if (mode === 'wait') {
        return '<div class="login-card wait-card"><span class="wait-ic">' + AL.ui('send', 26) + '</span><h2>Confirmez votre adresse</h2>' + note(msg) +
          '<p class="wait-mail">Lien envoyé à <b>' + R.esc(wait.email) + '</b></p><p class="wait-st"><span class="spin"></span>En attente de confirmation</p>' +
          '<button type="button" class="btn full" data-lg="resend">' + AL.ui('send', 15) + '<span>Renvoyer l’e-mail</span></button>' +
          '<button type="button" class="login-link" data-lg="login">' + AL.ui('chevronLeft', 15) + 'Retour à la connexion</button></div>';
      }
      if (mode === 'forgot') {
        return '<form class="login-card" data-mode="forgot" novalidate><h2>Mot de passe oublié</h2>' + note(msg) +
          '<label class="fld"><span>E-mail du compte</span><input name="email" type="email" autocomplete="email" value="' + R.esc(pre.email || '') + '" required></label>' +
          '<button type="submit" class="btn primary full lg">' + AL.ui('send', 16) + '<span>Envoyer le lien</span></button>' +
          '<button type="button" class="login-link" data-lg="login">' + AL.ui('chevronLeft', 15) + 'Retour à la connexion</button></form>';
      }
      const up = mode === 'signup', rem = remembered(), mail = pre.email != null ? pre.email : (up ? '' : rem);
      const pays = up ? '<label class="fld"><span>Pays</span><select name="pays" autocomplete="country" required><option value="">Choisissez votre pays</option>' +
        listePays().map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === pre.pays ? ' selected' : '') + '>' + R.esc(p[1]) + '</option>'; }).join('') + '</select></label>' : '';
      return '<form class="login-card" data-mode="' + mode + '" novalidate>' +
        '<div class="seg login-seg"><button type="button" data-lg="login"' + (up ? '' : ' class="on"') + '>Se connecter</button><button type="button" data-lg="signup"' + (up ? ' class="on"' : '') + '>Créer un compte</button></div>' +
        note(msg) + (pre.unconfirmed ? '<button type="button" class="btn full" data-lg="resend">' + AL.ui('send', 15) + '<span>Renvoyer l’e-mail de confirmation</span></button>' : '') +
        (up ? '<label class="fld"><span>Nom et prénom</span><input name="name" autocomplete="name" value="' + R.esc(pre.name || '') + '" required></label>' : '') +
        '<label class="fld"><span>E-mail</span><input name="email" type="email" autocomplete="' + (up ? 'email' : 'username') + '" value="' + R.esc(mail) + '" required></label>' + pays +
        '<label class="fld"><span>Mot de passe</span><span class="pw"><input name="password" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" required maxlength="128"><button type="button" class="pw-eye" data-lg="eye" aria-label="Afficher le mot de passe">' + AL.ui('eye', 17) + '</button></span></label>' +
        (up ? rulesHTML('') : '<div class="login-row"><label class="chk"><input type="checkbox" name="remember"' + ((pre.remember != null ? pre.remember : !!rem) ? ' checked' : '') + '><span>Se souvenir de moi</span></label>' +
          '<button type="button" class="login-link" data-lg="forgot">Mot de passe oublié ?</button></div>') +
        '<button type="submit" class="btn primary full lg"><span>' + (up ? 'Créer mon compte' : 'Se connecter') + '</span></button></form>';
    };
    root.innerHTML = '<div class="login-wrap"><a class="login-brand" href="#/">' + AL.icon('logo', 74) + '<h1>Atelier BMH</h1></a><div class="login-slot"></div></div>';
    const slot = root.querySelector('.login-slot');
    const stopPoll = function () { clearTimeout(pollT); pollT = 0; };
    const show = function (m, msg, pre) {
      if (m !== 'wait') stopPoll();
      mode = m; slot.innerHTML = card(msg, pre);
      const f = slot.querySelector(m === 'signup' ? 'input[name=name]' : m === 'login' && ((pre && pre.email) || remembered()) ? 'input[name=password]' : 'input[name=email]'); if (f) f.focus();
    };
    /* Attente du clic sur le lien reçu : vérification toutes les 4 secondes, et au retour sur l'onglet */
    const poll = function () {
      stopPoll();
      if (mode !== 'wait' || !root.isConnected || !wait) return;
      if (Date.now() - wait.t0 > 30 * 60 * 1000) return;
      api('confirmed', { ticket: wait.ticket }).then(function (res) {
        if (mode !== 'wait' || !root.isConnected) return;
        if (res.confirmed) { show('login', { ok: true, t: 'Adresse confirmée' }, { email: wait.email }); wait = null; return; }
        if (res.expired) { show('login', '', { email: wait.email }); wait = null; return; }
        pollT = setTimeout(poll, 4000);
      }, function () { if (mode === 'wait') pollT = setTimeout(poll, 8000); });
    };
    const onVis = function () { if (!root.isConnected) { document.removeEventListener('visibilitychange', onVis); stopPoll(); return; } if (document.visibilityState === 'visible' && mode === 'wait') poll(); };
    document.addEventListener('visibilitychange', onVis);
    const startWait = function (mail, ticket, msg) { wait = { email: mail, ticket: ticket, t0: Date.now() }; show('wait', msg); pollT = setTimeout(poll, 4000); };
    const vals = function () { const o = {}; slot.querySelectorAll('input[name], select[name]').forEach(function (i) { if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; return; } o[i.name] = i.type === 'checkbox' ? i.checked : i.name === 'password' ? i.value : i.value.trim(); }); return o; };
    const resend = function (mail, b) {
      if (b) { b.disabled = true; b.classList.add('busy'); }
      api('resend', { email: mail }).then(function (res) {
        if (res.ticket) startWait(mail, res.ticket, { ok: true, t: 'Nouveau lien envoyé' });
        else if (mode === 'wait') show('wait', { ok: true, t: 'Nouveau lien envoyé' });
        else show('login', { ok: true, t: 'Si un compte attend la confirmation, un nouveau lien vient d’être envoyé.' }, { email: mail });
      }, function (err) { if (mode === 'wait') show('wait', err.message); else show('login', err.message, { email: mail, unconfirmed: true }); });
    };
    root.onclick = function (e) {
      const b = e.target.closest('[data-lg]'); if (!b) return;
      const k = b.dataset.lg;
      if (k === 'eye') { const i = b.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; return; }
      if (k === 'resend') { resend(mode === 'wait' ? wait.email : vals().email, b); return; }
      const d = mode === 'wait' ? { email: wait.email } : vals();
      if (mode === 'wait') wait = null;
      show(k, '', { email: d.email, name: d.name, pays: d.pays, remember: d.remember });
    };
    root.oninput = function (e) { if (e.target.name === 'password' && mode === 'signup') updRules(slot, e.target.value); };
    root.onsubmit = function (e) {
      e.preventDefault();
      const d = vals(), btn = slot.querySelector('button[type=submit]');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) { show(mode, 'Adresse e-mail invalide', d); return; }
      if (mode !== 'forgot' && !d.password) { show(mode, 'Indiquez votre mot de passe', d); return; }
      if (mode === 'signup' && !d.name) { show(mode, 'Indiquez votre nom', d); return; }
      if (mode === 'signup' && !d.pays) { show(mode, 'Choisissez votre pays', d); return; }
      if (mode === 'signup' && !C.pwOk(d.password)) { show(mode, 'Le mot de passe ne respecte pas les règles', d); return; }
      btn.disabled = true; btn.classList.add('busy');
      if (mode === 'forgot') {
        api('forgot', { email: d.email }).then(function () { show('forgot', { ok: true, t: 'Si un compte existe pour cette adresse, un lien vient d’être envoyé.' }, d); }, function (err) { show('forgot', err.message, d); });
        return;
      }
      if (mode === 'signup') {
        api('signup', { name: d.name, email: d.email, password: d.password, pays: d.pays }).then(function (res) {
          if (res.pending && res.ticket) startWait(res.email || d.email.toLowerCase(), res.ticket);
          else show('signup', 'Inscription impossible pour le moment, réessayez plus tard', { email: d.email, name: d.name, pays: d.pays });
        }, function (err) { const r = err.res || {}; show('signup', err.message, { email: d.email, name: d.name, pays: d.pays, unconfirmed: !!r.pending }); });
        return;
      }
      api('login', { email: d.email, password: d.password }).then(function (res) {
        remember(d.remember ? res.user.email : '');
        lastRenew = Date.now();
        setSession({ token: res.token, refresh: res.refresh || '', user: res.user, abo: res.abo || null });
        if (C.onNotif) C.onNotif(Number(res.notif) || 0);
        if (!res.user.photo) api('profile').then(function (r) { if (me()) { C.session.user = C.utilisateur(r.user); setSession(C.session); } }, function () { /* facultatif */ });
        C.syncing = C.sync(false);
        const back = takeRetour(res.user.email), bb = back.match(/^#\/b\/([\w-]+)/);
        if (back && bb && !S.get(bb[1])) {
          /* tableau pas encore sur cet appareil : on l'ouvre dès qu'il est arrivé */
          location.hash = '#/';
          C.syncing.then(function () { if (S.get(bb[1]) && (location.hash === '#/' || location.hash === '')) location.hash = back; }, function () { /* hors ligne */ });
        } else if (back) location.hash = back;
        else {
          const hb = location.hash.match(/^#\/b\/([\w-]+)/);
          if (location.hash !== '#/' && !(hb && S.get(hb[1]))) location.hash = '#/';
        }
        sessionChanged();
        AL.toast('Bienvenue ' + res.user.name);
      }, function (err) { const r = err.res || {}; show('login', err.message, { email: d.email, remember: d.remember, unconfirmed: !!r.unconfirmed }); });
    };
    const ln = C.loginNote; C.loginNote = null;
    show(first === 'signup' ? 'signup' : 'login', '', ln && ln.email ? { email: ln.email } : null);
  };

  /* ---------- Paramètres : profil et mot de passe ---------- */
  /* Photo de profil : carré centré, réduit par étapes (image nette), le plus grand possible sous 44 000 caractères */
  function cropPhoto(file, cb) {
    if (!file || !/^image\//.test(file.type) || /svg/.test(file.type)) { AL.toast('Choisissez une photo (JPG, PNG, WebP)', 'error'); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      const k = Math.min(img.naturalWidth, img.naturalHeight);
      let src = document.createElement('canvas');
      src.width = src.height = k;
      src.getContext('2d').drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 2, k, k, 0, 0, k, k);
      const shrink = function (from, size) {
        let c = from;
        while (c.width / 2 >= size) {
          const h = document.createElement('canvas'); h.width = h.height = Math.round(c.width / 2);
          const g = h.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, h.width, h.height); c = h;
        }
        const out = document.createElement('canvas'); out.width = out.height = size;
        const g = out.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, size, size);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, size, size);
        return out;
      };
      const sizes = [320, 288, 256, 224, 192, 160, 128].filter(function (n) { return n <= Math.max(128, k); });
      for (let i = 0; i < sizes.length; i++) {
        const c = shrink(src, sizes[i]);
        for (let q = 0.92; q >= 0.7; q -= 0.08) { const d = c.toDataURL('image/jpeg', q); if (d.length <= 44000) { src = null; cb(d); return; } }
      }
      cb(shrink(src, 128).toDataURL('image/jpeg', 0.7));
    };
    img.onerror = function () { URL.revokeObjectURL(url); AL.toast('Image illisible', 'error'); };
    img.src = url;
  }
  C.cropPhoto = cropPhoto;
  C.setSession = setSession;
  /* Utilisateur gardé dans la session : identité seulement (la couverture et le parcours restent sur le serveur) */
  C.utilisateur = function (u) { u = u || {}; return { name: u.name || '', email: u.email || '', uid: u.uid || '', poste: u.poste || '', photo: u.photo || '', since: u.since || '' }; };
  C.renderSettings = function (root) {
    const u = me(); if (!u) return;
    let photo = u.photo || '';
    const photoBox = function () { return photo ? '<img src="' + R.esc(photo) + '" alt="">' : R.esc(initials(u.name)); };
    root.innerHTML = '<div class="page-head"><span class="ph-tile">' + AL.icon('navSettings', 34) + '</span><h1>Paramètres</h1></div>' +
      '<div class="set-grid">' +
      '<section class="panel set-card"><header class="panel-head"><span class="ph-tile sm">' + AL.ui('user', 20) + '</span><h3>Profil</h3></header><form class="set-body" data-set="profile" novalidate>' +
      '<div class="set-photo"><span class="avatar xl' + (photo ? ' ph' : '') + '">' + photoBox() + '</span><div class="set-pbtns">' +
      '<button type="button" class="btn" data-set="pick">' + AL.ui('camera', 16) + '<span>Changer la photo</span></button>' +
      '<button type="button" class="btn ghost" data-set="nophoto"' + (photo ? '' : ' hidden') + '>' + AL.ui('trash', 16) + '<span>Retirer</span></button>' +
      '<input type="file" accept="image/*" hidden data-set="file"></div></div>' +
      '<label class="fld"><span>Nom et prénom</span><input name="name" value="' + R.esc(u.name) + '" autocomplete="name"></label>' +
      '<label class="fld"><span>Poste / service</span><input name="poste" value="' + R.esc(u.poste || '') + '" placeholder="ex. Méthodes industrielles"></label>' +
      '<label class="fld"><span>E-mail</span><input value="' + R.esc(u.email) + '" disabled></label>' +
      '<div class="set-foot"><button type="submit" class="btn primary">' + AL.ui('check', 16) + '<span>Enregistrer</span></button></div></form></section>' +
      '<section class="panel set-card"><header class="panel-head"><span class="ph-tile sm">' + AL.ui('lock', 20) + '</span><h3>Mot de passe</h3></header><form class="set-body" data-set="password" novalidate>' +
      '<label class="fld"><span>Mot de passe actuel</span><input name="current" type="password" autocomplete="current-password"></label>' +
      '<label class="fld"><span>Nouveau mot de passe</span><input name="password" type="password" autocomplete="new-password" maxlength="128"></label>' + rulesHTML('') +
      '<label class="fld"><span>Confirmer le nouveau mot de passe</span><input name="confirm" type="password" autocomplete="new-password"></label>' +
      '<div class="set-foot"><button type="submit" class="btn primary">' + AL.ui('lock', 16) + '<span>Changer le mot de passe</span></button></div></form>' +
      '<div class="set-out"><button type="button" class="btn ghost" data-set="logout">' + AL.ui('logout', 16) + '<span>Se déconnecter</span></button><button type="button" class="btn ghost" data-set="logoutAll">' + AL.ui('logout', 16) + '<span>Déconnecter tous mes appareils</span></button></div></section></div>';
    const setPhoto = function (v) {
      photo = v;
      const a = root.querySelector('.set-photo .avatar'); a.classList.toggle('ph', !!v); a.innerHTML = photoBox();
      root.querySelector('[data-set="nophoto"]').hidden = !v;
    };
    /* La photo est enregistrée dès qu'elle est choisie ou retirée, et s'affiche aussitôt en haut à droite */
    const savePhoto = function (v) {
      const u0 = me(); if (!u0) return;
      const prev = u0.photo || '';
      setPhoto(v); C.session.user.photo = v; setSession(C.session);
      const pb = root.querySelector('.set-pbtns'); if (pb) pb.classList.add('busy-soft');
      api('saveProfile', { name: u0.name, poste: u0.poste || '', photo: v }).then(function (res) {
        if (pb) pb.classList.remove('busy-soft');
        if (!me()) return;
        C.session.user = Object.assign({}, C.session.user, { photo: res.user && res.user.photo != null ? res.user.photo : v });
        setSession(C.session); AL.toast(v ? 'Photo enregistrée' : 'Photo retirée');
      }, function (err) {
        if (pb) pb.classList.remove('busy-soft');
        if (me()) { C.session.user.photo = prev; setSession(C.session); }
        setPhoto(prev); AL.toast(err.message, 'error');
      });
    };
    root.onclick = function (e) {
      const b = e.target.closest('button[data-set]'); if (!b) return;
      const k = b.dataset.set;
      if (k === 'pick') root.querySelector('[data-set="file"]').click();
      else if (k === 'nophoto') savePhoto('');
      else if (k === 'logout') C.logout();
      else if (k === 'logoutAll') {
        b.classList.add('busy');
        api('logoutAll').then(function (res) { b.classList.remove('busy'); C.session.token = res.token; if (res.refresh) C.session.refresh = res.refresh; setSession(C.session); AL.toast('Tous vos autres appareils sont déconnectés'); }, function (err) { b.classList.remove('busy'); AL.toast(err.message, 'error'); });
      }
    };
    root.oninput = function (e) { if (e.target.name === 'password') updRules(root, e.target.value); };
    root.querySelector('[data-set="file"]').onchange = function () { const f = this.files && this.files[0]; this.value = ''; if (f) cropPhoto(f, savePhoto); };
    root.onsubmit = function (e) {
      e.preventDefault();
      const f = e.target, btn = f.querySelector('button[type=submit]'), v = {};
      f.querySelectorAll('input[name]').forEach(function (i) { v[i.name] = i.value; });
      const done = function () { btn.disabled = false; btn.classList.remove('busy'); };
      if (f.dataset.set === 'profile') {
        if (!v.name.trim()) { AL.toast('Indiquez votre nom', 'error'); return; }
        btn.disabled = true; btn.classList.add('busy');
        api('saveProfile', { name: v.name, poste: v.poste, photo: photo }).then(function (res) {
          done(); C.session.user = C.utilisateur(Object.assign({}, C.session.user, res.user)); setSession(C.session); AL.toast('Profil enregistré');
        }, function (err) { done(); AL.toast(err.message, 'error'); });
      } else {
        if (!C.pwOk(v.password)) { AL.toast('Le nouveau mot de passe ne respecte pas les règles', 'error'); return; }
        if (v.password !== v.confirm) { AL.toast('Les deux mots de passe sont différents', 'error'); return; }
        btn.disabled = true; btn.classList.add('busy');
        api('password', { current: v.current, password: v.password }).then(function (res) {
          done(); C.session.token = res.token; if (res.refresh) C.session.refresh = res.refresh; setSession(C.session); f.reset(); AL.toast('Mot de passe modifié');
        }, function (err) { done(); AL.toast(err.message, 'error'); });
      }
    };
  };

  /* ---------- Partage ---------- */
  function serialize(b) { const o = JSON.parse(JSON.stringify(b)); delete o.cloud; return JSON.stringify(o); }
  function snap(b) { const m = {}; (b.elements || []).forEach(function (e) { m[e.id] = JSON.stringify(e); }); return m; }
  function upload(b) {
    return api('save', { id: b.id, name: b.name, tool: b.tool, data: serialize(b), baseVersion: b.cloud ? b.cloud.version : 0 }).then(function (res) {
      if (res.conflict) throw new Error('Tableau modifié ailleurs');
      b.cloud = { version: res.version, owner: res.owner || me().email, role: res.role || 'owner' };
      S.touch(true);
      if (cur === b) { base = snap(b); startPoll(); }
      return b;
    });
  }
  C.shareCache = {};
  C.shareDialog = function (b) {
    if (!b || !me()) return;
    const ready = b.cloud ? Promise.resolve(b) : upload(b);
    const first = C.shareCache[b.id] || [{ email: (b.cloud && b.cloud.owner) || me().email, name: b.cloud && b.cloud.owner !== me().email ? '' : me().name, role: 'owner' }];
    openShare(b, first, ready);
  };
  function shareRows(list, canEdit) {
    return list.map(function (s) {
      const roleSel = s.role === 'owner' ? '<span class="sh-role">Propriétaire</span>'
        : '<select data-sh="role" data-mail="' + R.esc(s.email) + '"' + (canEdit ? '' : ' disabled') + '><option value="edit"' + (s.role === 'edit' ? ' selected' : '') + '>Modification</option><option value="view"' + (s.role === 'view' ? ' selected' : '') + '>Lecture seule</option>' + (canEdit ? '<option value="remove">Retirer l’accès</option>' : '') + '</select>' +
          (canEdit && s.email !== me().email ? '<button type="button" class="icon-btn" data-sh="resend" data-mail="' + R.esc(s.email) + '" data-role="' + s.role + '" aria-label="Renvoyer l’invitation" title="Renvoyer l’invitation">' + AL.ui('send', 15) + '</button>' : '') +
          (canEdit || s.email === me().email ? '<button type="button" class="icon-btn sh-del" data-sh="del" data-mail="' + R.esc(s.email) + '" aria-label="' + (s.email === me().email ? 'Quitter ce tableau' : 'Retirer l’accès') + '" title="' + (s.email === me().email ? 'Quitter ce tableau' : 'Retirer l’accès') + '">' + AL.ui('trash', 15) + '</button>' : '');
      return '<div class="sh-row' + (s.pending ? ' pending' : '') + '">' + av(s.name, s.email) + '<span class="sh-who" translate="no"><b>' + R.esc(s.name || s.email) + '</b>' + (s.name ? '<small>' + R.esc(s.email) + '</small>' : '') + '</span>' + roleSel + '</div>';
    }).join('');
  }
  function openShare(b, list, ready) {
    const canEdit = !b.cloud || b.cloud.role === 'owner' || b.cloud.role === 'edit';
    const body = '<div class="share">' + (canEdit ? '<div class="sh-add"><input name="shmail" type="email" placeholder="E-mail de la personne" autocomplete="off"><select name="shrole"><option value="edit">Modification</option><option value="view">Lecture seule</option></select><button type="button" class="btn primary" data-sh="add">' + AL.ui('send', 16) + '<span>Envoyer</span></button></div>' : '') +
      '<div class="sh-list">' + shareRows(list, canEdit) + '<div class="sh-load"><span class="spin"></span></div></div>' +
      (canEdit ? '<div class="sh-foot"><button type="button" class="btn ghost sh-stop" data-sh="stop" hidden>' + AL.ui('users', 16) + '<span>Arrêter le partage</span></button></div>' : '') + '</div>';
    AL.modal({ title: 'Partager « ' + b.name + ' »', body: body, buttons: [{ label: 'Fermer', value: 'ok', cls: 'primary', submit: true }] });
    setTimeout(function () {
      const root = document.querySelector('#al-modal-root .share'); if (!root) return;
      const listEl = root.querySelector('.sh-list'), mail = root.querySelector('input[name=shmail]');
      let cur = list.slice();
      const others = function () { return cur.filter(function (x) { return x.role !== 'owner' && x.email !== me().email && !x.pending; }); };
      const draw = function () {
        if (!root.isConnected) return;
        listEl.innerHTML = shareRows(cur, canEdit);
        const st = root.querySelector('[data-sh="stop"]'); if (st) st.hidden = !others().length;
      };
      const remove = function (mail) {
        const before = cur.slice();
        if (mail !== me().email) { cur = cur.filter(function (x) { return x.email !== mail; }); C.shareCache[b.id] = cur; draw(); }
        return api('unshare', { id: b.id, email: mail }).then(function (res) {
          if (mail === me().email) { const k = document.querySelector('#al-modal-root .modal-wrap button[data-v="ok"]'); if (k) k.click(); detach(b); return; }
          refresh(res); AL.toast('Accès retiré à ' + mail);
        }, function (err) { cur = before; C.shareCache[b.id] = cur; draw(); fail(err); });
      };
      const refresh = function (res) { cur = res.shares || []; C.shareCache[b.id] = cur; draw(); needPhotos(cur.map(function (x) { return x.email; }), draw); };
      const fail = function (err) { AL.toast(err.message, 'error'); };
      ready.then(function () { return api('shares', { id: b.id }); }).then(refresh, function (err) { draw(); fail(err); });
      const invite = function () {
        const v = mail.value.trim().toLowerCase(), role = root.querySelector('select[name=shrole]').value;
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { mail.focus(); if (v) AL.toast('Adresse e-mail invalide', 'error'); return; }
        mail.value = '';
        cur = cur.filter(function (x) { return x.email !== v; }).concat([{ email: v, name: '', role: role, pending: true }]); draw();
        ready.then(function () { return api('share', { id: b.id, email: v, role: role, notify: true }); }).then(function (res) { refresh(res); sentToast(res, v); }, function (err) {
          cur = cur.filter(function (x) { return !(x.pending && x.email === v); }); draw(); mail.value = mail.value || v; fail(err);
        });
      };
      const sentToast = function (res, v) { if (res.sent) AL.toast('Invitation envoyée à ' + v); else AL.toast('Accès donné à ' + v + ', e-mail non envoyé', 'error'); };
      root.addEventListener('click', function (e) {
        const t = e.target.closest('[data-sh]'); if (!t) return;
        if (t.dataset.sh === 'add') invite();
        else if (t.dataset.sh === 'resend') { t.disabled = true; t.classList.add('busy'); api('share', { id: b.id, email: t.dataset.mail, role: t.dataset.role, notify: true }).then(function (res) { refresh(res); sentToast(res, t.dataset.mail); }, function (err) { t.disabled = false; fail(err); }); }
        else if (t.dataset.sh === 'del') remove(t.dataset.mail);
        else if (t.dataset.sh === 'stop') {
          const list2 = others().map(function (x) { return x.email; }); if (!list2.length) return;
          const before = cur.slice();
          cur = cur.filter(function (x) { return x.role === 'owner' || x.email === me().email; }); C.shareCache[b.id] = cur; draw();
          api('unshareAll', { id: b.id }).catch(function (err) {
            /* ancienne version du service : un retrait par personne */
            if (err.code !== 'Action inconnue') throw err;
            return list2.reduce(function (p, m) { return p.then(function () { return api('unshare', { id: b.id, email: m }); }); }, Promise.resolve()).then(function () { return api('shares', { id: b.id }); });
          }).then(function (res) { refresh(res); AL.toast('Partage arrêté : seul le propriétaire garde l’accès'); },
            function (err) { cur = before; C.shareCache[b.id] = cur; draw(); fail(err); });
        }
      });
      root.addEventListener('change', function (e) {
        const t = e.target.closest('[data-sh="role"]'); if (!t) return;
        if (t.value === 'remove') { t.disabled = true; remove(t.dataset.mail); return; }
        api('share', { id: b.id, email: t.dataset.mail, role: t.value }).then(refresh, fail);
      });
      if (mail) {
        mail.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); invite(); } });
        mail.focus();
      }
    }, 60);
  }
  function detach(b) {
    if (!b.cloud) return;
    if (b.cloud.owner !== (me() && me().email)) { S.remove(b.id); notify(); if (AL.E.board === b) location.hash = '#/'; }
    else { delete b.cloud; S.touch(true); }
  }
  /* Appelé quand un tableau est supprimé depuis « Mes projets » */
  C.removed = function (b) {
    if (!b.cloud || !me()) return;
    if (b.cloud.owner === me().email) api('delete', { id: b.id }).catch(function () { /* déjà supprimé */ });
    else api('unshare', { id: b.id, email: me().email }).catch(function () { /* déjà retiré */ });
  };

  /* ---------- Synchronisation de la liste des tableaux ---------- */
  function notify() { window.dispatchEvent(new CustomEvent('al:boards')); }
  C.sync = function (verbose) {
    if (!me() || !apiUrl()) return Promise.resolve();
    return S.ready.then(function () { return api('list'); }).then(function (res) {
      const remote = res.boards || [], ids = {}, jobs = [];
      let changed = false;
      remote.forEach(function (m) {
        ids[m.id] = 1;
        const loc = S.get(m.id);
        if (!loc || (loc.cloud && m.version > loc.cloud.version && !(cur === loc && dirty))) jobs.push(api('get', { id: m.id }).then(function (g) { store(g, loc); }));
        else if (loc && loc.cloud) { if (loc.cloud.role !== m.role) { loc.cloud.role = m.role; changed = true; } }
        else if (loc && !loc.cloud) { loc.cloud = { version: 0, owner: m.owner, role: m.role }; jobs.push(api('get', { id: m.id }).then(function (g) { store(g, loc); })); }
      });
      Object.keys(S.data.boards).forEach(function (id) {
        const b = S.data.boards[id];
        if (b.cloud && !ids[id]) { changed = true; if (b.cloud.owner !== me().email) S.remove(id); else delete b.cloud; }
      });
      return Promise.all(jobs).then(function () { if (!jobs.length && !changed) { if (verbose) AL.toast(remote.length + ' tableau(x) partagé(s) à jour'); return; } S.flush(); notify(); if (verbose) AL.toast(remote.length + ' tableau(x) partagé(s) à jour'); });
    }).catch(function (err) { if (verbose) AL.toast(err.message, 'error'); });
  };
  function store(g, loc) {
    const srv = AL.safeBoard(Object.assign(JSON.parse(g.data), { id: g.meta.id })), m = g.meta, mine = m.owner === me().email;
    if (!srv) return;
    const b = loc || {};
    Object.keys(srv).forEach(function (k) { if (k !== 'id' && k !== 'folder') b[k] = srv[k]; });
    b.id = m.id; b.name = m.name || srv.name; b.tool = m.tool || srv.tool;
    if (!loc) b.folder = mine ? (srv.folder || '') : SHARED;
    b.cloud = { version: m.version, owner: m.owner, role: m.role };
    if (!b.elements) b.elements = [];
    S.data.boards[b.id] = b;
    if (cur === b) applyRemote(b);
  }

  /* ---------- Travail à plusieurs sur le tableau ouvert ---------- */
  let cur = null, base = {}, dirty = false, saving = false, saveT = 0, pollT = 0, failed = false;
  function stop() { clearTimeout(saveT); clearTimeout(pollT); pollT = 0; renderPeople([]); if (AL.E && AL.E.setReadonly) AL.E.setReadonly(false); }
  C.onOpen = function (b) {
    if (cur && cur !== b && dirty) save(true);
    stop(); cur = b; dirty = false; saving = false;
    const live = !!(b && b.cloud && me() && apiUrl());
    document.body.classList.toggle('al-shared', live);
    if (!live) return;
    base = snap(b);
    AL.E.setReadonly(b.cloud.role === 'view');
    startPoll(0);
  };
  function startPoll(delay) {
    clearTimeout(pollT);
    if (document.hidden) { pollT = 0; return; }
    pollT = setTimeout(poll, delay == null ? (lastPeople.length ? 4000 : 8000) : delay);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cur && cur.cloud && me()) startPoll(300); });
  C.onChange = function () {
    if (!cur || !cur.cloud || !me() || cur.cloud.role === 'view') return;
    dirty = true; clearTimeout(saveT); saveT = setTimeout(save, 1200);
  };
  function save(now) {
    const b = cur; if (!b || !b.cloud || !me()) return;
    if (saving) { saveT = setTimeout(save, 700); return; }
    saving = true;
    const sent = snap(b);
    api('save', { id: b.id, name: b.name, tool: b.tool, data: serialize(b), baseVersion: b.cloud.version }).then(function (res) {
      saving = false; failed = false;
      if (res.conflict) { merge(b).then(function () { save(); }, function () { saveT = setTimeout(save, 3000); }); return; }
      b.cloud.version = res.version; base = sent; S.touch(true);
      dirty = JSON.stringify(snap(b)) !== JSON.stringify(sent);
      if (dirty) saveT = setTimeout(save, 600);
    }, function (err) {
      saving = false;
      if (!failed) { failed = true; AL.toast('Enregistrement en ligne impossible pour le moment : vos modifications restent sur cet appareil', 'error'); }
      if (!now) saveT = setTimeout(save, 5000);
    });
  }
  /* Fusion élément par élément : les changements des autres sont gardés, les vôtres sont réappliqués par-dessus */
  function merge(b) {
    return api('get', { id: b.id }).then(function (g) {
      const srv = AL.safeBoard(Object.assign(JSON.parse(g.data), { id: b.id })) || { elements: [] }, local = snap(b), changed = {}, deleted = {};
      Object.keys(local).forEach(function (id) { if (local[id] !== base[id]) changed[id] = 1; });
      Object.keys(base).forEach(function (id) { if (!local[id]) deleted[id] = 1; });
      const out = [], seen = {};
      (srv.elements || []).forEach(function (e) {
        if (deleted[e.id]) return;
        seen[e.id] = 1;
        out.push(changed[e.id] ? JSON.parse(local[e.id]) : e);
      });
      (b.elements || []).forEach(function (e) { if (changed[e.id] && !seen[e.id]) out.push(e); });
      base = snap(srv);
      b.elements = out; b.cloud.version = g.meta.version;
      if (AL.E.board === b) refreshEditor(b);
    });
  }
  function poll() {
    const b = cur; if (!b || !b.cloud || !me()) return;
    api('poll', { id: b.id }).then(function (res) {
      if (cur !== b) return;
      renderPeople(res.people || res.viewers || []);
      if (res.role && res.role !== b.cloud.role) { b.cloud.role = res.role; AL.E.setReadonly(res.role === 'view'); }
      if (res.version > b.cloud.version && !dirty && !saving && !AL.E.editing && !AL.E.drag) {
        return api('get', { id: b.id }).then(function (g) { if (cur === b && !dirty) { store(g, b); S.touch(true); } });
      }
    }).catch(function (err) {
      if (/Accès refusé|introuvable/.test(err.code || err.message)) { AL.toast('Ce tableau n’est plus partagé avec vous', 'error'); detach(b); }
    }).then(function () { if (cur === b) startPoll(); });
  }
  function applyRemote(b) { base = snap(b); if (AL.E.board === b) refreshEditor(b); }
  function refreshEditor(b) {
    const keep = new Set(); AL.E.sel.forEach(function (id) { if (b.elements.some(function (e) { return e.id === id; })) keep.add(id); });
    AL.E.sel = keep;
    const n = $('#bh-name'); if (n) { n.textContent = b.name; n.title = b.name; }
    AL.E.render(); AL.E.renderProps();
  }
  let lastPeople = [];
  function renderPeople(list) {
    const box = $('#bh-people'); if (!box) return;
    lastPeople = list;
    box.innerHTML = list.slice(0, 4).map(function (p) { return typeof p === 'string' ? av(p, '', 'sm') : av(p.n, p.e, 'sm'); }).join('') +
      (list.length > 4 ? '<span class="avatar sm more">+' + (list.length - 4) + '</span>' : '');
    needPhotos(list.map(function (p) { return p && p.e; }).filter(Boolean), function () { renderPeople(lastPeople); });
  }

  /* ---------- Branchements ---------- */
  C.init = function () {
    const pr = S.data.prefs; if (pr && 'apiUrl' in pr) { delete pr.apiUrl; S.flush(); }
    renderAccount(); bindAccount();
    const E = AL.E, open = E.open, changed = E.changed;
    E.open = function (b) { const r = open.apply(this, arguments); C.onOpen(b); return r; };
    E.changed = function () { const r = changed.apply(this, arguments); C.onChange(); return r; };
    window.addEventListener('hashchange', function () { if (location.hash.indexOf('#/b/') !== 0) C.onOpen(null); });
    const sb = $('#bh-share'); if (sb) sb.addEventListener('click', function () { C.shareDialog(AL.E.board); });
    if (E.board) C.onOpen(E.board);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { document.addEventListener(t, markActive, { capture: true, passive: true }); });
    let mv = 0;
    document.addEventListener('pointermove', function () { const n = Date.now(); if (n - mv > 5000) { mv = n; markActive(); } }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { garder(); markActive(); } });
    setInterval(garder, 30000);
    window.addEventListener('online', garder); window.addEventListener('focus', garder); window.addEventListener('pageshow', garder);
    /* Autres onglets : même session, même jeton, déconnexion partagée */
    window.addEventListener('storage', function (e) {
      if (e.key !== KEY) return;
      let s2 = null; try { s2 = JSON.parse(e.newValue || 'null'); } catch (err) { s2 = null; }
      if (!s2) { if (C.session) { stop(); C.session = null; C.photos = {}; S.use(''); renderAccount(); window.dispatchEvent(new CustomEvent('al:session')); } }
      else if (C.session && s2.user && C.session.user && s2.user.email === C.session.user.email) { C.session.token = s2.token; if (s2.refresh) C.session.refresh = s2.refresh; }
    });
    if (me()) {
      /* Session vérifiée et renouvelée à chaque ouverture du site */
      api('me').then(function (res) { if (!me()) return; C.session.token = res.token || C.session.token; C.session.user = C.utilisateur(Object.assign({}, C.session.user, res.user)); setSession(C.session); }, function () { /* hors ligne : session gardée */ });
      C.sync(false);
    }
  };
})(window.AL);
