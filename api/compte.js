/**
 * Atelier BMH — serveur Node.js (Vercel) : comptes et e-mails
 * Inscription, connexion, session, confirmation de l'adresse, mot de passe oublié, renvoi du lien,
 * changement de mot de passe, déconnexion de tous les appareils, messages « Nous contacter »,
 * ville approximative des comptes pour la carte de l'administration.
 * Les données restent dans la même feuille Google Sheets que le serveur Google Apps Script :
 * si ce serveur ne répond pas, le site passe tout seul par le serveur Apps Script (même comptes,
 * mêmes sessions, mêmes mots de passe).
 * Aucune clé dans ce fichier : tout vient des variables d'environnement de Vercel (voir LISEZMOI.txt).
 * Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles
 */
'use strict';
const crypto = require('crypto');

const VERSION = '6';
const JOUR = 86400000;
const DUREE_SESSION = 6 * 60 * 1000;          /* même durée que le serveur Apps Script : jeton court, renouvelé sans fin avec la clé de reconnexion */
const DUREE_RECO = 365 * JOUR;                /* clé de reconnexion : un an, remplacée à chaque usage (on reste connecté tant qu'on ne se déconnecte pas) */
const FIN_V54 = Date.UTC(2027, 11, 22);       /* jetons d'un an émis par la version 54 : encore acceptés, le temps de passer à la clé de reconnexion */
const CORPS_MAX = 64 * 1024;                  /* requêtes de compte : quelques centaines d'octets */
const CORPS_PJ = 4400000;                     /* « Nous contacter » avec fichiers joints : limite de Vercel, 4,5 Mo */
const ADMIN_DEFAUT = 'badri.moulidhussein@gmail.com';
const CONTACT_DEFAUT = 'badri.moulidhussein@gmail.com';
const INDISPO = 'Service momentanément indisponible, réessayez dans un instant';
const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets/';
/* serveur Google Apps Script (adresse publique, déjà présente dans le site) */
const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbxRV-AxDTujkkOq8XBtSmvAk8-DuLKB6WWKHvAwbXh-v4PuqON36N8W2_n11fnewZ3U/exec';

/* ---------- Réglages (variables d'environnement de Vercel) ---------- */
function cfg() {
  const E = process.env;
  const prod = E.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + E.VERCEL_PROJECT_PRODUCTION_URL : '';
  return {
    feuille: String(E.FEUILLE_ID || '').trim(),
    compte: String(E.GOOGLE_COMPTE || '').trim(),
    cle: String(E.GOOGLE_CLE || '').replace(/\\n/g, '\n').trim(),
    secret: String(E.SECRET || ''),
    poivre: String(E.POIVRE || ''),
    brevo: String(E.BREVO_CLE || '').trim(),
    de: norm(E.BREVO_EXPEDITEUR),
    nom: texte(E.BREVO_NOM || 'Atelier BMH', 70) || 'Atelier BMH',
    site: String(E.SITE || prod).trim().replace(/\/+$/, ''),
    admins: String(E.ADMINS || ''),
    gas: /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(String(E.APPS_SCRIPT || '')) ? String(E.APPS_SCRIPT) : APPS_SCRIPT,
    contact: norm(E.CONTACT)
  };
}
function pret(c) {
  return !!(c.feuille && c.compte && c.cle && c.secret && c.poivre && c.brevo && mailValide(c.de) && /^https:\/\/[^\s/]+/.test(c.site));
}

/* ---------- Petits outils (identiques au serveur Apps Script) ---------- */
function norm(s) { return String(s || '').trim().toLowerCase(); }
function mailValide(m) { return m.length <= 120 && /^[a-z0-9][a-z0-9._%+\-]*@[a-z0-9.\-]+\.[a-z]{2,}$/.test(m); }
function texte(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max); }
function texteLong(s, max) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max); }
function html(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function regle(mdp) {
  if (mdp.length < 8 || mdp.length > 128 || !/\p{Lu}/u.test(mdp) || !/\p{Ll}/u.test(mdp) || !/\p{Nd}/u.test(mdp) || !/[^\p{L}\p{Nd}]/u.test(mdp))
    return 'Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial';
  return '';
}
/* base64 « web » avec le signe = final, comme Utilities.base64EncodeWebSafe */
function b64ws(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'); }
function cle(s) { return b64ws(crypto.createHash('sha256').update(String(s), 'utf8').digest()); }
function hmac(k, octets) { return crypto.createHmac('sha256', Buffer.from(String(k), 'utf8')).update(octets).digest(); }
function egal(a, b) {
  const x = Buffer.from(String(a), 'utf8'), y = Buffer.from(String(b), 'utf8');
  if (x.length !== y.length) { crypto.timingSafeEqual(x, x); return false; }
  return crypto.timingSafeEqual(x, y);
}
function hex(s) { return Buffer.from(String(s), 'utf8').toString('hex'); }
function deHex(h) { return Buffer.from(h, 'hex').toString('utf8'); }
function aleatoire() { return crypto.randomBytes(32).toString('hex'); }

/* ---------- Mots de passe : même empreinte que le serveur Apps Script ----------
   HMAC-SHA-256 répété 400 fois, salé par compte, poivré par la clé POIVRE. Seul le premier tour contient
   le mot de passe : pour un mot de passe avec accents, les deux codages possibles du serveur Apps Script
   sont essayés, de sorte que les anciens comptes s'ouvrent ici aussi. */
function codages(mdp) {
  if (!/[^\x00-\x7F]/.test(mdp)) return [Buffer.from(mdp, 'latin1')];
  return [Buffer.from(mdp, 'utf8'), Buffer.from(mdp.replace(/[^\x00-\xFF]/gu, '?'), 'latin1'), Buffer.from(mdp.replace(/[^\x00-\x7F]/gu, '?'), 'latin1')];
}
function empreinte2(c, mdp, sel, oct) {
  oct = oct || Buffer.from(mdp, 'utf8');
  const s = Buffer.from(String(sel), 'utf8'), bar = Buffer.from('|');
  let h = Buffer.concat([s, bar, oct, bar, s]);
  let t = '';
  for (let i = 0; i < 400; i++) { t = hmac(c.poivre, h).toString('base64'); h = Buffer.from(t + '|' + sel, 'utf8'); }
  return 'v2$' + t;
}
function empreinte1(mdp, sel) {
  let h = sel + '|' + mdp;
  for (let i = 0; i < 300; i++) h = crypto.createHash('sha256').update(h + '|' + sel, 'utf8').digest('base64');
  return h;
}
function verifie(c, mdp, sel, stocke) {
  stocke = String(stocke || '');
  if (stocke.indexOf('v2$') !== 0) return egal(empreinte1(mdp, sel), stocke);
  return codages(mdp).some(function (o) { return egal(empreinte2(c, mdp, sel, o), stocke); });
}

/* ---------- Jetons ---------- */
function signe(c, s) { return b64ws(hmac(c.secret, Buffer.from(s, 'utf8'))); }
function signeHex(c, s) { return hmac(c.secret, Buffer.from(s, 'utf8')).toString('hex'); }
/* session : même format que le serveur Apps Script (valable 6 minutes, renouvelée avec la clé de reconnexion) */
function jetonSession(c, mail, sel, ep) {
  const p = mail + '|' + (Date.now() + DUREE_SESSION) + '|' + String(sel).slice(0, 8) + '|' + (Number(ep) || 0);
  return b64ws(Buffer.from(p, 'utf8')) + '.' + signe(c, p);
}
function lireSession(c, token) {
  const p = String(token || '').split('.');
  if (p.length !== 2 || p[0].length > 400 || p[1].length > 100) return null;
  const payload = Buffer.from(p[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  if (!egal(signe(c, payload), p[1])) return null;
  const q = payload.split('|'), fin = Number(q[1]);
  if (q.length !== 4 || !(fin >= Date.now()) || (fin - Date.now() > DUREE_SESSION + 60000 && fin > FIN_V54)) return null;
  return { mail: norm(q[0]), sel8: q[2], ep: q[3] };
}
/* clé de reconnexion : redonne un jeton de session sans mot de passe ; refusée après un changement de mot de passe
   ou « déconnecter tous les appareils » ; jamais acceptée comme jeton de session (5 champs, préfixe « reco ») */
function jetonReco(c, mail, sel, ep) {
  const p = 'reco|' + mail + '|' + (Date.now() + DUREE_RECO) + '|' + String(sel).slice(0, 8) + '|' + (Number(ep) || 0);
  return b64ws(Buffer.from(p, 'utf8')) + '.' + signe(c, p);
}
function lireReco(c, token) {
  const p = String(token || '').split('.');
  if (p.length !== 2 || p[0].length > 400 || p[1].length > 100) return null;
  const payload = Buffer.from(p[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  if (!egal(signe(c, payload), p[1])) return null;
  const q = payload.split('|'), fin = Number(q[2]);
  if (q.length !== 5 || q[0] !== 'reco' || !(fin >= Date.now()) || fin - Date.now() > DUREE_RECO + JOUR) return null;
  return { mail: norm(q[1]), sel8: q[3], ep: q[4] };
}
/* ticket remis au navigateur qui vient de s'inscrire : lui seul peut demander si l'adresse est confirmée (6 heures) */
function ticket(c, mail) { const fin = Date.now() + 6 * 3600 * 1000; return hex(mail) + '-' + fin + '-' + signeHex(c, 'ticket|' + mail + '|' + fin); }
function lireTicket(c, t) {
  const m = /^([0-9a-f]{2,240})-(\d{13})-([0-9a-f]{64})$/.exec(String(t || ''));
  if (!m || Number(m[2]) < Date.now()) return '';
  const mail = norm(deHex(m[1]));
  return mailValide(mail) && egal(signeHex(c, 'ticket|' + mail + '|' + m[2]), m[3]) ? mail : '';
}
/* lien « Mot de passe oublié » : valable 1 heure, inutilisable dès que le mot de passe a changé */
function jetonReinit(c, mail, sel) {
  const fin = Date.now() + 3600 * 1000, s8 = String(sel).slice(0, 8);
  return hex(mail) + '-' + fin + '-' + hex(s8) + '-' + signeHex(c, 'reinit|' + mail + '|' + fin + '|' + s8 + '|v1');
}
function lireReinit(c, t) {
  const m = /^([0-9a-f]{2,240})-(\d{13})-([0-9a-f]{2,32})-([0-9a-f]{64})$/.exec(String(t || ''));
  if (!m || Number(m[2]) < Date.now()) return null;
  const mail = norm(deHex(m[1])), s8 = deHex(m[3]);
  if (!mailValide(mail) || !egal(signeHex(c, 'reinit|' + mail + '|' + m[2] + '|' + s8 + '|v1'), m[4])) return null;
  return { mail: mail, sel8: s8 };
}
function uid(c, mail) { return 'm' + b64ws(hmac(c.poivre, Buffer.from('membre|' + norm(mail), 'utf8'))).replace(/[^A-Za-z0-9]/g, '').slice(0, 15); }

/* ---------- Appels réseau : toujours limités dans le temps ---------- */
async function appel(url, o, ms) {
  const r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(ms || 8000) }, o));
  const t = await r.text();
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return t ? JSON.parse(t) : {};
}

/* ---------- Feuille Google Sheets (compte de service Google) ---------- */
let acces = null;
async function jetonGoogle(c) {
  if (acces && acces.fin > Date.now() + 60000) return acces.v;
  const now = Math.floor(Date.now() / 1000), b = function (o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); };
  const t = b({ alg: 'RS256', typ: 'JWT' }) + '.' + b({ iss: c.compte, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = crypto.createSign('RSA-SHA256').update(t).sign(c.cle).toString('base64url');
  const r = await appel('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + t + '.' + sig });
  if (!r.access_token) throw new Error('jeton Google');
  acces = { v: r.access_token, fin: Date.now() + (Number(r.expires_in) || 3600) * 1000 };
  return acces.v;
}
async function gs(c, chemin, o) {
  const t = await jetonGoogle(c);
  return appel(SHEETS + encodeURIComponent(c.feuille) + chemin, Object.assign({}, o, { headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' } }));
}
async function lire(c, plages) {
  const q = plages.map(function (p) { return 'ranges=' + encodeURIComponent(p); }).join('&');
  const r = await gs(c, '/values:batchGet?' + q + '&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER&majorDimension=ROWS');
  return (r.valueRanges || []).map(function (v) { return v.values || []; });
}
let meta = null;
async function onglets(c) {
  if (meta && meta.t > Date.now() - 600000) return meta;
  const r = await gs(c, '?fields=' + encodeURIComponent('properties.timeZone,sheets.properties(sheetId,title)'));
  const ids = {};
  (r.sheets || []).forEach(function (s) { ids[s.properties.title] = s.properties.sheetId; });
  meta = { t: Date.now(), tz: (r.properties && r.properties.timeZone) || 'Europe/Paris', ids: ids };
  return meta;
}
/* dates écrites comme de vraies dates de la feuille (fuseau de la feuille), relues en millisecondes */
function decalage(tz, ms) {
  try {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms));
    const g = function (k) { return +p.find(function (x) { return x.type === k; }).value; };
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - Math.floor(ms / 1000) * 1000;
  } catch (e) { return 0; }
}
function versSerie(ms, tz) { return (ms + decalage(tz, ms)) / JOUR + 25569; }
function deSerie(v, tz) { if (typeof v !== 'number' || !isFinite(v)) return 0; const a = (v - 25569) * JOUR; return Math.round(a - decalage(tz, a)); }
function cellule(v, tz) {
  if (v instanceof Date) return { userEnteredValue: { numberValue: versSerie(v.getTime(), tz) }, userEnteredFormat: { numberFormat: { type: 'DATE_TIME', pattern: 'dd/MM/yyyy HH:mm:ss' } } };
  if (typeof v === 'number') return { userEnteredValue: { numberValue: v } };
  return { userEnteredValue: { stringValue: String(v == null ? '' : v) } };
}
/* écritures groupées en un seul appel : { onglet, ligne, col, vals } ou { onglet, ajout: true, vals } */
async function ecrire(c, ops) {
  const m = await onglets(c), requests = [];
  ops.forEach(function (o) {
    const id = m.ids[o.onglet]; if (id == null) return;
    const rows = [{ values: o.vals.map(function (v) { return cellule(v, m.tz); }) }], fields = 'userEnteredValue,userEnteredFormat.numberFormat';
    requests.push(o.ajout ? { appendCells: { sheetId: id, rows: rows, fields: fields } } : { updateCells: { start: { sheetId: id, rowIndex: o.ligne - 1, columnIndex: o.col - 1 }, rows: rows, fields: fields } });
  });
  if (requests.length) await gs(c, ':batchUpdate', { method: 'POST', body: JSON.stringify({ requests: requests }) });
}
function journal(mail, action, detail, ok) { return { onglet: 'Journal', ajout: true, vals: [new Date(), mail || '', action, texte(detail, 200), ok === false ? 'Refusé' : 'OK'] }; }

/* Ligne d'un compte : numéro gardé en mémoire, revérifié à chaque lecture */
const lignes = new Map();
function complet(v) { v = (v || []).slice(0, 15); while (v.length < 15) v.push(''); return v; }
async function compte(c, mail) {
  let n = lignes.get(mail);
  if (n) { const r = (await lire(c, ['Comptes!A' + n + ':O' + n]))[0][0]; if (r && norm(r[2]) === mail) return { n: n, v: complet(r) }; }
  const col = (await lire(c, ['Comptes!C2:C']))[0];
  n = 0;
  for (let i = 0; i < col.length; i++) if (norm(col[i][0]) === mail) { n = i + 2; break; }
  if (!n) { lignes.delete(mail); return null; }
  if (lignes.size > 5000) lignes.clear();
  lignes.set(mail, n);
  const r = (await lire(c, ['Comptes!A' + n + ':O' + n]))[0][0];
  return r && norm(r[2]) === mail ? { n: n, v: complet(r) } : null;
}
/* lectures partagées gardées une minute : abonnements, notifications, réglages */
const memo = {};
async function garde(nom, ms, f) { const m = memo[nom]; if (m && m.t > Date.now() - ms) return m.v; const v = await f(); memo[nom] = { t: Date.now(), v: v }; return v; }
function oublie(nom) { delete memo[nom]; }
async function reglages(c) {
  return garde('reglages', 300000, async function () {
    let rows = [];
    try { rows = (await lire(c, ["'Réglages'!A2:B"]))[0]; } catch (e) { rows = []; }
    const o = {}; rows.forEach(function (r) { o[String(r[0] || '').trim()] = String(r[1] == null ? '' : r[1]); });
    const ad = String(o.admins || c.admins || ADMIN_DEFAUT).split(/[\s,;]+/).map(norm).filter(mailValide);
    const ct = norm(o.contact || c.contact);
    return { admins: ad.length ? ad : [ADMIN_DEFAUT], contact: mailValide(ct) ? ct : CONTACT_DEFAUT };
  });
}
async function droits(c, mail) { return { admin: (await reglages(c)).admins.indexOf(norm(mail)) >= 0 }; }
async function nonLues(c, mail) {
  const t = await garde('notifs', 60000, async function () {
    const o = {}; let rows = [];
    try { rows = (await lire(c, ['Notifications!B2:G']))[0]; } catch (e) { rows = []; }
    rows.forEach(function (r) { const m = norm(r[0]); if (m && !r[5]) o[m] = (o[m] || 0) + 1; }); return o;
  });
  return t[norm(mail)] || 0;
}
async function abonnements(c) {
  return garde('abos', 60000, async function () {
    const suivis = {}, abonnes = {};
    let rows = [];
    try { rows = (await lire(c, ['Abonnements!B2:C']))[0]; } catch (e) { rows = []; }
    rows.forEach(function (r) {
      const a = norm(r[0]), b = norm(r[1]); if (!a || !b) return;
      (suivis[a] = suivis[a] || {})[b] = 1; (abonnes[b] = abonnes[b] || {})[a] = 1;
    });
    return { suivis: suivis, abonnes: abonnes };
  });
}

/* ---------- Limites de requêtes ----------
   Avec Upstash Redis (gratuit, ajouté depuis Vercel), les compteurs sont communs à tous les serveurs ;
   sinon, chaque serveur garde les siens en mémoire. */
const compteurs = new Map();
function redis() {
  const E = process.env, u = E.KV_REST_API_URL || E.UPSTASH_REDIS_REST_URL, t = E.KV_REST_API_TOKEN || E.UPSTASH_REDIS_REST_TOKEN;
  return u && t && /^https:\/\//.test(u) ? { u: u.replace(/\/+$/, ''), t: t } : null;
}
async function redisCmd(cmds) {
  const r = redis(); if (!r) return null;
  try { return await appel(r.u + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + r.t, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) }, 2500); }
  catch (e) { return null; }
}
function local(k, sec, ajout) {
  const now = Date.now(); let e = compteurs.get(k);
  if (!e || e.fin < now) { e = { n: 0, fin: now + sec * 1000 }; compteurs.set(k, e); }
  e.n += ajout;
  if (compteurs.size > 20000) compteurs.forEach(function (x, kk) { if (x.fin < now) compteurs.delete(kk); });
  return e.n;
}
async function plus(k, sec) {
  const r = await redisCmd([['INCR', 'abmh:' + k], ['EXPIRE', 'abmh:' + k, String(sec), 'NX']]);
  if (r && r[0] && r[0].result != null) return Number(r[0].result) || 0;
  return local(k, sec, 1);
}
async function valeur(k) {
  const r = await redisCmd([['GET', 'abmh:' + k]]);
  if (r && r[0]) return Number(r[0].result) || 0;
  const e = compteurs.get(k); return e && e.fin >= Date.now() ? e.n : 0;
}
async function efface(k) { await redisCmd([['DEL', 'abmh:' + k]]); compteurs.delete(k); }
/* vrai une seule fois par période : sert à espacer les écritures */
async function premiere(k, sec) {
  const r = await redisCmd([['SET', 'abmh:' + k, '1', 'EX', String(sec), 'NX']]);
  if (r && r[0] && !r[0].error) return r[0].result === 'OK';
  const now = Date.now(), e = compteurs.get(k);
  if (e && e.fin > now) return false;
  compteurs.set(k, { n: 1, fin: now + sec * 1000 }); return true;
}
async function quota(k, max, sec) { return (await plus('q:' + k + ':' + Math.floor(Date.now() / (sec * 1000)), sec)) <= max; }
/* 5 essais ratés par compte bloquent 15 minutes ; pendant une attaque sur de nombreux comptes, un seul suffit */
async function echec(mail, ip) { await plus('echec:' + cle(mail), 900); await plus('echecs:' + Math.floor(Date.now() / 900000), 900); await plus('echecip:' + ip, 900); }
async function bloque(mail, ip) {
  const n = await valeur('echec:' + cle(mail));
  if (n >= 5 || (await valeur('echecip:' + ip)) >= 30) return true;
  return n >= 1 && (await valeur('echecs:' + Math.floor(Date.now() / 900000))) >= 300;
}

/* Mot de passe ou sessions changés ici : le serveur Apps Script oublie aussitôt la fiche qu'il garde en mémoire
   (sinon une ancienne session y resterait valable quelques minutes). Message signé, sans effet s'il échoue. */
async function prevenir(c, mail) {
  const t = Date.now();
  try { await appel(c.gas, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'oublier', email: mail, t: t, sig: signeHex(c, 'oublier|' + mail + '|' + t) }) }, 4000); }
  catch (e) { /* fiche périmée au plus tard 2 minutes après */ }
}

/* ---------- Ville approximative (carte de l'administration) ----------
   Vercel déduit la ville de l'adresse IP et la transmet dans les en-têtes de la requête. Seuls le pays, la région,
   la ville et ses coordonnées arrondies sont gardés, jamais l'adresse IP ; une ligne par compte, remplacée à chaque
   activité (au plus toutes les 5 minutes). */
const PRES = 'Présence';
/* pays choisi à l'inscription (colonne O de l'onglet Comptes) : mêmes codes que la carte */
const PAYS_OK = ' AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CYN CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GG GH GL GM GN GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SOL SR SS ST SV SX SY SZ TC TD TF TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE ZA ZM ZW ';
function paysOk(v) { v = String(v || '').trim().toUpperCase(); return /^[A-Z]{2,3}$/.test(v) && PAYS_OK.indexOf(' ' + v + ' ') >= 0 ? v : ''; }
let entetePays = false;
async function colonnePays(c) {
  if (entetePays) return;
  try { const h = (await lire(c, ['Comptes!O1']))[0]; if (!(h[0] && h[0][0])) await ecrire(c, [{ onglet: 'Comptes', ligne: 1, col: 15, vals: ['Pays'] }]); entetePays = true; } catch (e) { /* en-tête facultatif */ }
}
function geo(req) {
  const h = req.headers || {}, pays = String(h['x-vercel-ip-country'] || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(pays)) return null;
  let ville = ''; try { ville = decodeURIComponent(String(h['x-vercel-ip-city'] || '')); } catch (e) { ville = ''; }
  const lat = Number(h['x-vercel-ip-latitude']), lon = Number(h['x-vercel-ip-longitude']);
  const ok = h['x-vercel-ip-latitude'] != null && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0);
  return { pays: pays, region: String(h['x-vercel-ip-country-region'] || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 6), ville: texte(ville, 80).replace(/^[=+\-@]+/, ''),
    lat: ok ? Math.round(lat * 100) / 100 : '', lon: ok ? Math.round(lon * 100) / 100 : '' };
}
const presLignes = { t: 0, m: new Map() };
async function presence(c, mail, g) {
  if (!g || !(await premiere('pos:' + cle(mail), 300))) return;
  try {
    let m = await onglets(c);
    if (m.ids[PRES] == null) {
      await gs(c, ':batchUpdate', { method: 'POST', body: JSON.stringify({ requests: [{ addSheet: { properties: { title: PRES, gridProperties: { frozenRowCount: 1 } } } }] }) }).catch(function () { /* déjà créé par un autre serveur */ });
      meta = null; m = await onglets(c);
      await ecrire(c, [{ onglet: PRES, ligne: 1, col: 1, vals: ['E-mail', 'Pays', 'Région', 'Ville', 'Latitude', 'Longitude', 'Dernière activité'] }]);
      presLignes.t = 0;
    }
    if (Date.now() - presLignes.t > 300000) {
      presLignes.m.clear();
      (await lire(c, ["'" + PRES + "'!A2:A"]))[0].forEach(function (r, i) { const e = norm(r && r[0]); if (e && !presLignes.m.has(e)) presLignes.m.set(e, i + 2); });
      presLignes.t = Date.now();
    }
    const vals = [mail, g.pays, g.region, g.ville, g.lat, g.lon, new Date()], n = presLignes.m.get(mail);
    if (n) await ecrire(c, [{ onglet: PRES, ligne: n, col: 1, vals: vals }]);
    else { await ecrire(c, [{ onglet: PRES, ajout: true, vals: vals }]); presLignes.t = 0; }
  } catch (e) { /* la position est facultative : jamais bloquante */ }
}
/* Administration : comptes regroupés par ville, sans aucune adresse e-mail ; « en ligne » = actif depuis moins de 10 minutes */
async function carte(c, me) {
  if (!(await droits(c, me.mail)).admin) return { error: 'Accès refusé' };
  const m = await onglets(c), comptes = new Set(), declare = {};
  const cols = await lire(c, ['Comptes!C2:C', 'Comptes!O2:O']);
  cols[0].forEach(function (r, i) { const e = norm(r && r[0]); if (!e) return; comptes.add(e); const p = paysOk(cols[1][i] && cols[1][i][0]); if (p) declare[e] = p; });
  let rows = [];
  if (m.ids[PRES] != null) { try { rows = (await lire(c, ["'" + PRES + "'!A2:G"]))[0]; } catch (e) { rows = []; } }
  return regrouper(comptes, declare, rows.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], r[5], deSerie(r[6], m.tz)]; }), Date.now());
}
/* Pays choisi à l'inscription prioritaire ; la ville vue par l'hébergeur n'est gardée que si elle est dans ce pays
   (le Somaliland, pays choisi, correspond au code SO donné par l'hébergeur). « En ligne » = actif depuis moins de 10 minutes. */
function regrouper(comptes, declare, rows, now) {
  const der = {};
  rows.forEach(function (r) {
    const e = norm(r && r[0]); if (!comptes.has(e) || !/^[A-Z]{2}$/.test(String(r[1] || ''))) return;
    const t = Number(r[6]) || 0;
    if (!der[e] || t > der[e].t) der[e] = { p: String(r[1]), reg: String(r[2] || ''), v: String(r[3] || ''), lat: r[4], lon: r[5], t: t };
  });
  const lieux = {}; let loc = 0, enLigne = 0;
  comptes.forEach(function (e) {
    const x = der[e], d = declare[e];
    if (!x && !d) return;
    const ville = x && (!d || d === x.p || (d === 'SOL' && x.p === 'SO'));
    const on = !!x && now - x.t < 10 * 60000, k = ville ? (d || x.p) + '|' + x.v.toLowerCase() : d + '|';
    const L = lieux[k] || (lieux[k] = { pays: ville ? (d || x.p) : d, ville: ville ? x.v : '', region: ville ? x.reg : '', la: 0, lo: 0, nc: 0, comptes: 0, enLigne: 0, vu: 0 });
    if (ville && typeof x.lat === 'number' && typeof x.lon === 'number' && (x.lat || x.lon)) { L.la += x.lat; L.lo += x.lon; L.nc++; }
    L.comptes++; loc++; if (on) { L.enLigne++; enLigne++; } if (x && x.t > L.vu) L.vu = x.t;
  });
  return { lieux: Object.keys(lieux).map(function (k) {
    const L = lieux[k];
    return { pays: L.pays, ville: L.ville, region: L.region, lat: L.nc ? Math.round(L.la / L.nc * 100) / 100 : null, lon: L.nc ? Math.round(L.lo / L.nc * 100) / 100 : null, comptes: L.comptes, enLigne: L.enLigne, vu: L.vu };
  }), comptes: comptes.size, localises: loc, enLigne: enLigne, maj: now };
}

/* ---------- E-mails par Brevo ---------- */
async function envoi(c, o) {
  const corps = { sender: { name: c.nom, email: c.de }, to: [{ email: o.to }], subject: o.subject,
    htmlContent: o.htmlBody || '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">' + html(o.body).replace(/\n/g, '<br>') + '</div>', textContent: o.body };
  if (o.replyTo) corps.replyTo = { email: o.replyTo };
  if (o.tag) corps.tags = [o.tag];
  if (o.pieces && o.pieces.length) corps.attachment = o.pieces.map(function (p) { return { name: p.nom, content: p.data }; });
  await appel('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': c.brevo, accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }, corps.attachment ? 20000 : 0);
}
function mailBouton(nom, txt, bouton, lien, pied) {
  return '<div style="background:#F4F1EE;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;margin:0 auto;background:#FFFFFF;border-radius:14px;overflow:hidden">' +
    '<tr><td style="background:#360617;padding:18px 26px;color:#FFFFFF;font-size:22px;font-weight:bold">Atelier BMH</td></tr>' +
    '<tr><td style="padding:26px;color:#1F2937;font-size:15px;line-height:1.55">' +
    '<p style="margin:0 0 14px">Bonjour' + (nom ? ' ' + html(nom) : '') + ',</p><p style="margin:0 0 22px">' + txt + '</p>' +
    '<p style="margin:0 0 24px"><a href="' + html(lien) + '" style="display:inline-block;background:#360617;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">' + bouton + '</a></p>' +
    '<p style="margin:0;color:#636A73;font-size:13px">' + pied + '</p></td></tr></table></div>';
}
function mailConfirmation(c, mail, nom, jeton) {
  const lien = c.site + '/api/compte?confirmer=' + jeton;
  return envoi(c, { to: mail, subject: 'Atelier BMH – Confirmez votre adresse e-mail', tag: 'confirmation',
    body: 'Bonjour ' + nom + ',\n\nPour activer votre compte Atelier BMH, confirmez votre adresse en ouvrant ce lien (valable 48 heures) :\n' + lien + '\n\nSi vous n\'êtes pas à l\'origine de cette inscription, ignorez cet e-mail.',
    htmlBody: mailBouton(nom, 'Pour activer votre compte, confirmez votre adresse e-mail. Le lien est valable 48 heures.', 'Confirmer mon adresse', lien, 'Si vous n\'êtes pas à l\'origine de cette inscription, ignorez cet e-mail.') });
}
function mailDejaInscrit(c, mail) {
  return envoi(c, { to: mail, subject: 'Atelier BMH – Vous avez déjà un compte', tag: 'deja-inscrit',
    body: 'Bonjour,\n\nQuelqu’un a demandé à créer un compte Atelier BMH avec cette adresse, qui a déjà un compte.\nSi c’est vous, connectez-vous ; en cas d’oubli, utilisez « Mot de passe oublié ».\nSinon, ignorez cet e-mail : votre compte n’a pas changé.\n\n' + c.site,
    htmlBody: mailBouton('', 'Quelqu’un a demandé à créer un compte Atelier BMH avec cette adresse, qui a déjà un compte. Si c’est vous, connectez-vous ; en cas d’oubli, utilisez « Mot de passe oublié ».', 'Ouvrir Atelier BMH', c.site + '/#/connexion', 'Sinon, ignorez cet e-mail : votre compte n’a pas changé.') });
}

/* ---------- Profil (même contenu que le serveur Apps Script) ---------- */
const COUV_OK = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+\/=]+$/, LIEN_OK = /^https:\/\/[^\s<>"'`\\]{3,300}$/;
function couv(v) { v = String(v || ''); return COUV_OK.test(v) && v.length <= 48000 ? v : ''; }
function infos(src) {
  let o = src;
  if (typeof o === 'string') { try { o = JSON.parse(o || '{}'); } catch (e) { o = {}; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  const liste = function (a, max, champs) {
    return (Array.isArray(a) ? a : []).slice(0, max).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      const r = {}; Object.keys(champs).forEach(function (k) { r[k] = k === 'texte' ? texteLong(x[k], champs[k]) : texte(x[k], champs[k]); });
      return r.titre ? r : null;
    }).filter(Boolean);
  };
  const vus = {}, comp = (Array.isArray(o.competences) ? o.competences : []).map(function (x) { return texte(x, 40); })
    .filter(function (x) { const k = x.toLowerCase(); if (!x || vus[k]) return false; vus[k] = 1; return true; }).slice(0, 15);
  const lien = texte(o.lien, 300);
  return { entreprise: texte(o.entreprise, 100), ville: texte(o.ville, 80), bio: texteLong(o.bio, 2000), lien: LIEN_OK.test(lien) ? lien : '', competences: comp,
    experiences: liste(o.experiences, 8, { titre: 100, lieu: 100, periode: 40, texte: 400 }), formations: liste(o.formations, 5, { titre: 120, lieu: 100, periode: 40 }) };
}
async function profil(c, mail, v) {
  const m = await onglets(c), ab = await abonnements(c);
  return { name: String(v[1]), email: mail, uid: uid(c, mail), poste: String(v[7] || ''), photo: String(v[8] || ''), since: deSerie(v[3], m.tz), infos: infos(v[12]), couverture: couv(v[13]),
    abonnes: Object.keys(ab.abonnes[mail] || {}).length, abonnements: Object.keys(ab.suivis[mail] || {}).length };
}

/* ---------- Actions ---------- */
async function inscription(c, r, ip) {
  const nom = texte(r.name, 80), mail = norm(r.email), mdp = String(r.password || '');
  if (!nom) return { error: 'Indiquez votre nom' };
  if (!mailValide(mail)) return { error: 'Adresse e-mail invalide' };
  const rg = regle(mdp); if (rg) return { error: rg };
  if (!(await quota('ins_ip_' + ip, 5, 3600)) || !(await quota('inscriptions', 30, 3600))) { await ecrire(c, [journal(mail, 'Inscription', 'trop de créations de compte', false)]); return { error: 'Trop de créations de compte, réessayez plus tard' }; }
  const a = await compte(c, mail);
  if (a) {
    empreinte2(c, mdp, crypto.randomUUID()); /* même durée de traitement qu'une vraie inscription */
    /* adresse déjà inscrite : réponse identique ; le propriétaire de l'adresse est prévenu (au plus 2 fois par heure) */
    if ((await plus('dejainscrit:' + cle(mail), 3600)) <= 2) {
      if (a.v[10] === 'en attente') await renvoiLien(c, mail, a);
      else await mailDejaInscrit(c, mail);
    }
    await ecrire(c, [journal(mail, 'Inscription', 'adresse déjà inscrite', false)]);
    return { pending: true, email: mail, ticket: ticket(c, mail) };
  }
  const sel = crypto.randomUUID(), jeton = aleatoire(), pays = paysOk(r.pays);
  if (pays) await colonnePays(c);
  await ecrire(c, [{ onglet: 'Comptes', ajout: true, vals: [crypto.randomUUID(), nom, mail, new Date(), '', sel, empreinte2(c, mdp, sel), '', '', 0, 'en attente', cle(jeton) + '|' + (Date.now() + 48 * 3600 * 1000), '', '', pays] },
    journal(mail, 'Inscription', 'en attente de confirmation', true)]);
  lignes.delete(mail);
  await mailConfirmation(c, mail, nom, jeton);
  return { pending: true, email: mail, ticket: ticket(c, mail) };
}
async function renvoiLien(c, mail, a) {
  const jeton = aleatoire();
  await ecrire(c, [{ onglet: 'Comptes', ligne: a.n, col: 12, vals: [cle(jeton) + '|' + (Date.now() + 48 * 3600 * 1000)] }]);
  await mailConfirmation(c, mail, String(a.v[1]), jeton);
}
async function renvoi(c, r, ip) {
  const mail = norm(r.email);
  if (!mailValide(mail)) return { error: 'Adresse e-mail invalide' };
  if ((await plus('renvoi:' + cle(mail), 3600)) > 3 || !(await quota('renvois', 60, 3600)) || !(await quota('renvoi_ip_' + ip, 10, 3600))) {
    await ecrire(c, [journal(mail, 'Renvoi de confirmation', 'demandes trop nombreuses', false)]);
    return { error: 'Trop de demandes, réessayez dans une heure' };
  }
  const a = await compte(c, mail);
  if (!a || a.v[10] !== 'en attente') return { ok: true };
  await renvoiLien(c, mail, a);
  await ecrire(c, [journal(mail, 'Renvoi de confirmation', '', true)]);
  return { ok: true, ticket: ticket(c, mail) };
}
async function confirmee(c, r, ip) {
  if (!(await quota('confirmes', 5000, 600)) || !(await quota('conf_ip_' + ip, 400, 600))) return { confirmed: false };
  const t = String(r.ticket || '');
  const mail = lireTicket(c, t);
  if (!mail) return /^[0-9a-f]{64}$/i.test(t) ? { relais: true } : { confirmed: false, expired: true }; /* ticket remis par le serveur Apps Script */
  const a = await compte(c, mail);
  return { confirmed: !!a && a.v[10] !== 'en attente' };
}
async function connexion(c, r, ip, g) {
  const mail = norm(r.email), mdp = String(r.password || '');
  if (!mailValide(mail) || !mdp || mdp.length > 200) return { error: 'E-mail ou mot de passe incorrect' };
  if (await bloque(mail, ip)) { await ecrire(c, [journal(mail, 'Connexion', 'compte bloqué 15 minutes', false)]); return { error: 'Trop de tentatives. Réessayez dans 15 minutes.' }; }
  const a = await compte(c, mail), v = a ? a.v : null;
  if (!v) empreinte2(c, mdp, 'factice'); /* même durée de traitement : impossible de deviner si l'adresse a un compte */
  if (!v || !verifie(c, mdp, v[5], v[6])) { await echec(mail, ip); await ecrire(c, [journal(mail, 'Connexion', 'mot de passe incorrect', false)]); return { error: 'E-mail ou mot de passe incorrect' }; }
  if (v[10] === 'en attente') { await ecrire(c, [journal(mail, 'Connexion', 'adresse non confirmée', false)]); return { error: 'Confirmez d’abord votre adresse : cliquez sur le lien reçu par e-mail', unconfirmed: true }; }
  if (v[10] === 'suspendu') { await ecrire(c, [journal(mail, 'Connexion', 'compte suspendu', false)]); return { error: 'Compte suspendu : écrivez-nous depuis « Nous contacter »' }; }
  await efface('echec:' + cle(mail));
  const ops = [{ onglet: 'Comptes', ligne: a.n, col: 5, vals: [new Date()] }, journal(mail, 'Connexion', '', true)];
  if (String(v[6]).indexOf('v2$') !== 0) ops.unshift({ onglet: 'Comptes', ligne: a.n, col: 7, vals: [empreinte2(c, mdp, v[5])] }); /* ancienne empreinte mise à niveau */
  await ecrire(c, ops);
  await presence(c, mail, g);
  return { token: jetonSession(c, mail, v[5], Number(v[9]) || 0), refresh: jetonReco(c, mail, v[5], Number(v[9]) || 0), user: { name: String(v[1]), email: mail, poste: String(v[7] || ''), photo: String(v[8] || ''), uid: uid(c, mail) },
    abo: await droits(c, mail), notif: await nonLues(c, mail) };
}
/* compte connecté : jeton valable, mot de passe et sessions inchangés depuis */
async function moi(c, token) {
  const t = lireSession(c, token); if (!t) return null;
  const a = await compte(c, t.mail); if (!a) return null;
  if (String(a.v[5]).slice(0, 8) !== t.sel8 || String(Number(a.v[9]) || 0) !== t.ep) return null;
  return { mail: t.mail, name: String(a.v[1]), sel: String(a.v[5]), ep: Number(a.v[9]) || 0, a: a };
}
async function session(c, me, g) {
  await presence(c, me.mail, g);
  return { user: await profil(c, me.mail, me.a.v), token: jetonSession(c, me.mail, me.sel, me.ep), refresh: jetonReco(c, me.mail, me.sel, me.ep), abo: await droits(c, me.mail), notif: await nonLues(c, me.mail) };
}
/* nouveau jeton de session à partir de la clé de reconnexion (session sans limite de durée) */
async function renouveler(c, r, ip) {
  if (!(await quota('reco_ip_' + ip, 300, 3600))) return { error: 'Trop de demandes, réessayez plus tard' };
  const t = lireReco(c, r.refresh), a = t ? await compte(c, t.mail) : null;
  if (!a || String(a.v[5]).slice(0, 8) !== t.sel8 || String(Number(a.v[9]) || 0) !== t.ep || a.v[10] === 'suspendu') return { error: 'Session expirée', auth: false, reco: false };
  const ep = Number(a.v[9]) || 0;
  return { token: jetonSession(c, t.mail, a.v[5], ep), refresh: jetonReco(c, t.mail, a.v[5], ep) };
}
async function motDePasse(c, me, r, ip) {
  const ancien = String(r.current || ''), mdp = String(r.password || '');
  const rg = regle(mdp); if (rg) return { error: rg };
  if (await bloque(me.mail, ip)) return { error: 'Trop de tentatives. Réessayez dans 15 minutes.' };
  if (!verifie(c, ancien, me.a.v[5], me.a.v[6])) { await echec(me.mail, ip); await ecrire(c, [journal(me.mail, 'Changement de mot de passe', 'mot de passe actuel incorrect', false)]); return { error: 'Mot de passe actuel incorrect' }; }
  const sel = crypto.randomUUID();
  await ecrire(c, [{ onglet: 'Comptes', ligne: me.a.n, col: 6, vals: [sel, empreinte2(c, mdp, sel)] }, journal(me.mail, 'Changement de mot de passe', 'autres sessions fermées', true)]);
  await prevenir(c, me.mail);
  return { token: jetonSession(c, me.mail, sel, me.ep), refresh: jetonReco(c, me.mail, sel, me.ep) };
}
async function deconnexion(c, me) {
  const ep = me.ep + 1;
  await ecrire(c, [{ onglet: 'Comptes', ligne: me.a.n, col: 10, vals: [ep] }, journal(me.mail, 'Déconnexion de tous les appareils', '', true)]);
  await prevenir(c, me.mail);
  return { token: jetonSession(c, me.mail, me.sel, ep), refresh: jetonReco(c, me.mail, me.sel, ep) };
}
async function oubli(c, r, ip) {
  const mail = norm(r.email);
  if (!mailValide(mail)) return { error: 'Adresse e-mail invalide' };
  if ((await plus('oubli:' + cle(mail), 3600)) > 3 || !(await quota('oublis', 60, 3600)) || !(await quota('oubli_ip_' + ip, 10, 3600))) {
    await ecrire(c, [journal(mail, 'Mot de passe oublié', 'demandes trop nombreuses', false)]); return { ok: true };
  }
  const a = await compte(c, mail);
  if (!a) return { ok: true };
  const nom = String(a.v[1]), lien = c.site + '/api/compte?reinit=' + jetonReinit(c, mail, a.v[5]);
  await envoi(c, { to: mail, subject: 'Atelier BMH – Nouveau mot de passe', tag: 'mot-de-passe',
    body: 'Bonjour ' + nom + ',\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n' + lien + '\n\nSi vous n\'êtes pas à l\'origine de cette demande, ignorez cet e-mail.',
    htmlBody: mailBouton(nom, 'Pour choisir un nouveau mot de passe, cliquez sur le bouton ci-dessous. Le lien est valable 1 heure.', 'Changer mon mot de passe', lien, 'Si vous n\'êtes pas à l\'origine de cette demande, ignorez cet e-mail : votre mot de passe reste inchangé.') });
  await ecrire(c, [journal(mail, 'Mot de passe oublié', 'lien envoyé (valable 1 heure)', true)]);
  return { ok: true };
}
async function reinit(c, r, ip) {
  const mdp = String(r.password || ''), rg = regle(mdp); if (rg) return { error: rg };
  if (!(await quota('reinit_ip_' + ip, 20, 3600))) return { error: 'Trop de demandes, réessayez plus tard' };
  const t = lireReinit(c, r.jeton); if (!t) return { error: 'Lien expiré ou déjà utilisé' };
  const a = await compte(c, t.mail);
  if (!a || String(a.v[5]).slice(0, 8) !== t.sel8) return { error: 'Lien expiré ou déjà utilisé' };
  const sel = crypto.randomUUID(), ops = [{ onglet: 'Comptes', ligne: a.n, col: 6, vals: [sel, empreinte2(c, mdp, sel)] }];
  if (a.v[10] === 'en attente') ops.push({ onglet: 'Comptes', ligne: a.n, col: 11, vals: ['actif', ''] });
  ops.push(journal(t.mail, 'Nouveau mot de passe (lien)', 'sessions fermées', true));
  await ecrire(c, ops);
  await efface('echec:' + cle(t.mail));
  await prevenir(c, t.mail);
  return { ok: true };
}
/* Fichiers joints à « Nous contacter » : 5 au plus, 3 Mo en tout, types connus seulement, contenu vérifié (premiers octets),
   jamais de macros. Ils partent avec l'e-mail et ne sont gardés nulle part ailleurs. */
const PJ_NB = 5, PJ_OCTETS = 3 * 1024 * 1024, PJ_EXT = /\.(pdf|jpe?g|png|gif|docx|xlsx|pptx|odt|ods|txt|csv)$/i;
const PJ_NON = 'Un fichier joint n’est pas accepté : PDF, photo, Word, Excel, PowerPoint ou texte seulement', PJ_TROP = '3 Mo au maximum pour l’ensemble des fichiers joints';
function pjNom(n) {
  const t = String(n == null ? '' : n).normalize('NFC').split(/[\\\/]/).pop().replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, '').replace(/\s+/g, ' ').replace(/^[ .]+/, '').trim(), m = t.match(/\.[A-Za-z0-9]{1,5}$/);
  return m ? (t.slice(0, -m[0].length).slice(0, 80).trim() || 'fichier') + m[0].toLowerCase() : '';
}
function pjSigne(ext, b) {
  const d = b.subarray(0, 1024).toString('latin1');
  if (ext === 'pdf') return d.indexOf('%PDF-') >= 0;
  if (ext === 'jpg' || ext === 'jpeg') return d.slice(0, 3) === '\u00ff\u00d8\u00ff';
  if (ext === 'png') return d.slice(0, 4) === '\u0089PNG';
  if (ext === 'gif') return d.slice(0, 4) === 'GIF8';
  if (ext === 'txt' || ext === 'csv') return b.subarray(0, 4096).indexOf(0) < 0;
  return d.slice(0, 4) === 'PK\u0003\u0004' && b.indexOf('vbaProject') < 0;
}
function pieces(l) {
  if (l == null) return { liste: [] };
  if (!Array.isArray(l) || l.length > PJ_NB) return { error: '5 fichiers joints au maximum' };
  const liste = []; let total = 0;
  for (const p of l) {
    const nom = pjNom(p && p.nom), data = p && typeof p.data === 'string' ? p.data : '';
    if (!PJ_EXT.test(nom) || !data || data.length % 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(data)) return { error: PJ_NON };
    const b = Buffer.from(data, 'base64'); total += b.length;
    if (total > PJ_OCTETS) return { error: PJ_TROP };
    if (!pjSigne(nom.split('.').pop(), b)) return { error: PJ_NON };
    liste.push({ nom: nom, data: data });
  }
  return { liste: liste };
}
async function contact(c, r, ip) {
  if (String(r.site || '')) return { ok: true }; /* champ invisible : rempli seulement par les robots */
  const nom = texte(r.nom, 60), prenom = texte(r.prenom, 60), mail = norm(r.email);
  const msg = String(r.message == null ? '' : r.message).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, 3000);
  if (!nom || !prenom) return { error: 'Indiquez votre nom et votre prénom' };
  if (!mailValide(mail)) return { error: 'Adresse e-mail invalide' };
  if (msg.length < 5) return { error: 'Écrivez votre message' };
  const pj = pieces(r.pieces); if (pj.error) return { error: pj.error };
  if (!(await quota('contact_' + cle(mail), 3, 3600)) || !(await quota('contact', 100, 86400)) || !(await quota('contact_ip_' + ip, 5, 3600))) return { error: 'Trop de messages envoyés, réessayez plus tard' };
  const noms = pj.liste.map(function (p) { return p.nom; }).join(', ');
  await ecrire(c, [{ onglet: 'Messages', ajout: true, vals: [new Date(), nom, prenom, mail, msg + (noms ? '\n\nFichiers joints à l’e-mail : ' + noms : ''), 'Nouveau'] }]);
  const o = { to: (await reglages(c)).contact, replyTo: mail, tag: 'contact', subject: 'Atelier BMH — message de ' + prenom + ' ' + nom }, tete = 'Nom : ' + nom + '\nPrénom : ' + prenom + '\nE-mail : ' + mail + '\n\n' + msg, fin = '\n\nRépondez directement à cet e-mail pour lui écrire.';
  let n = 0;
  if (noms) {
    try { await envoi(c, Object.assign({ body: tete + '\n\nFichiers joints : ' + noms + fin, pieces: pj.liste }, o)); n = pj.liste.length; }
    catch (e) { console.error('atelier-bmh contact', e && e.message); }
  }
  /* sans fichier, ou si l'envoi avec les fichiers a été refusé : le message seul */
  if (!n) {
    try { await envoi(c, Object.assign({ body: tete + (noms ? '\n\nFichiers joints non transmis : ' + noms : '') + fin }, o)); }
    catch (e) { await ecrire(c, [journal(mail, 'Message de contact', 'E-mail au propriétaire non envoyé', false)]).catch(function () { /* journal facultatif */ }); }
  }
  if (noms) return { ok: true, pj: n };
  return { ok: true };
}

/* ---------- Pages ouvertes depuis les e-mails ---------- */
const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="16" fill="#360617"/><path d="M1 17A16 16 0 0117 1h30a16 16 0 0116 16v6C43 31 21 31 1 24z" fill="#FFFFFF" opacity=".09"/><path d="M46.17 21.11A18.5 18.5 0 1 1 28.15 14.9" fill="none" stroke="#FBBF24" stroke-width="5" stroke-linecap="round"/><path d="M35.49 13.34L28.83 20.49L26.5 9.53z" fill="#FBBF24" stroke="#FBBF24" stroke-width="1.5" stroke-linejoin="round"/><rect x="21.5" y="35" width="5.6" height="8.5" rx="1.6" fill="#FFFFFF"/><rect x="29.2" y="29.5" width="5.6" height="14" rx="1.6" fill="#FFFFFF"/><rect x="36.9" y="24" width="5.6" height="19.5" rx="1.6" fill="#FFFFFF"/></svg>';
function page(titre, corps, script) {
  return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Atelier BMH – ' + html(titre) + '</title><style>' +
    '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F4F1EE;font-family:Arial,Helvetica,sans-serif;color:#1F2937;padding:20px}' +
    '.c{width:100%;max-width:420px;background:#FFFFFF;border-radius:18px;box-shadow:0 12px 40px rgba(54,6,23,.14);overflow:hidden}' +
    '.h{background:#360617;color:#FFFFFF;display:flex;align-items:center;gap:12px;padding:16px 22px;font-size:21px;font-weight:bold}.h svg{width:40px;height:40px;border-radius:11px;box-shadow:0 0 0 1.5px rgba(255,255,255,.4)}' +
    '.k{padding:24px 24px 26px}h1{font-size:19px;margin:0 0 16px}p{margin:0 0 14px;line-height:1.5}.ok{color:#15803D;font-weight:bold}' +
    '.bt{display:block;text-align:center;border-radius:10px;background:#360617;color:#FFFFFF;font-weight:bold;padding:12px;text-decoration:none}' +
    'label{display:flex;flex-direction:column;gap:6px;font-size:13.5px;font-weight:bold;color:#374151;margin-bottom:14px}' +
    'input{font:inherit;font-weight:normal;padding:11px 12px;border:1.5px solid #D6D3D1;border-radius:10px;outline:none}input:focus{border-color:#360617;box-shadow:0 0 0 3px rgba(54,6,23,.12)}' +
    'button{width:100%;border:0;border-radius:10px;background:#360617;color:#FFFFFF;font:inherit;font-weight:bold;padding:12px;cursor:pointer}button:disabled{opacity:.6;cursor:default}' +
    '.m{min-height:1px;font-size:13.5px;font-weight:bold;color:#A61D1D}.m:empty{display:none}' +
    '</style>' + (script || '') + '</head><body><div class="c"><div class="h">' + LOGO + '<span>Atelier BMH</span></div><div class="k" id="k">' + corps + '</div></div></body></html>';
}
async function pageConfirmer(c, jeton) {
  jeton = String(jeton || '').replace(/[^a-f0-9]/gi, '').slice(0, 80);
  let ok = false, mail = '';
  if (jeton) {
    const h = cle(jeton), l = await lire(c, ['Comptes!C2:C', 'Comptes!K2:L']), mails = l[0], st = l[1];
    for (let i = 0; i < st.length; i++) {
      const p = String((st[i] && st[i][1]) || '').split('|');
      if (st[i] && st[i][0] === 'en attente' && p[0] && egal(p[0], h)) {
        if (Number(p[1]) > Date.now()) { mail = norm(mails[i] && mails[i][0]); ok = true; await ecrire(c, [{ onglet: 'Comptes', ligne: i + 2, col: 11, vals: ['actif', ''] }, journal(mail, 'Adresse confirmée', '', true)]); }
        break;
      }
    }
  }
  return page(ok ? 'Adresse confirmée' : 'Lien expiré', ok
    ? '<h1>Adresse confirmée</h1><p class="ok">Votre compte est activé. Connectez-vous avec votre e-mail et votre mot de passe.</p><a class="bt" href="' + html(c.site + '/#/connexion') + '">Ouvrir Atelier BMH</a>'
    : '<h1>Lien expiré</h1><p>Ce lien n\'est plus valable ou a déjà servi. Sur la page de connexion d\'Atelier BMH, essayez de vous connecter : si l\'adresse n\'est pas confirmée, utilisez « Renvoyer l\'e-mail ».</p><a class="bt" href="' + html(c.site + '/#/connexion') + '">Ouvrir Atelier BMH</a>');
}
async function pageReinit(c, jeton) {
  const t = lireReinit(c, jeton), a = t ? await compte(c, t.mail) : null;
  if (!a || String(a.v[5]).slice(0, 8) !== t.sel8) return page('Lien expiré', '<h1>Lien expiré</h1><p>Ce lien n\'est plus valable. Refaites une demande depuis Atelier BMH (page de connexion &gt; Mot de passe oublié).</p><a class="bt" href="' + html(c.site + '/#/connexion') + '">Ouvrir Atelier BMH</a>');
  return page('Nouveau mot de passe', '<h1>Nouveau mot de passe</h1><form id="f" data-j="' + html(String(jeton)) + '" data-site="' + html(c.site) + '" novalidate>' +
    '<label>Nouveau mot de passe<input id="p1" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label>' +
    '<label>Confirmer<input id="p2" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label><p id="m" class="m"></p><button id="b" type="submit">Enregistrer</button></form>',
  '<script src="/reinit.js?v=' + VERSION + '" defer></script>');
}

/* ---------- Point d'entrée Vercel ---------- */
const ACTIONS = { signup: 1, login: 1, me: 1, confirmed: 1, resend: 1, forgot: 1, reinit: 1, contact: 1, password: 1, logoutAll: 1, carte: 1, renouveler: 1 };
function ipDe(req) {
  const ip = String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || (req.socket && req.socket.remoteAddress) || '').trim();
  return cle(ip || 'inconnue').slice(0, 22);
}
function entetes(res, type) {
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', type.indexOf('html') >= 0
    ? "default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'self'; connect-src 'self' https://script.google.com https://script.googleusercontent.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    : "default-src 'none'; frame-ancestors 'none'");
}
function json(res, code, o) { entetes(res, 'application/json; charset=utf-8'); res.statusCode = code; res.end(JSON.stringify(o)); }
/* le site ne passe ici que depuis sa propre adresse */
function origineOk(req, c) {
  const o = req.headers.origin, sf = req.headers['sec-fetch-site'];
  if (sf && sf !== 'same-origin' && sf !== 'none') return false;
  if (!o) return true;
  let h = ''; try { h = new URL(o).host; } catch (e) { return false; }
  let s = ''; try { s = new URL(c.site).host; } catch (e) { s = ''; }
  return h === String(req.headers.host || '') || (s && h === s);
}
async function corps(req) {
  let b;
  try { b = req.body; } catch (e) { return '\u0000'; } /* corps refusé par Vercel : requête illisible */
  if (typeof b === 'string') return b;
  if (Buffer.isBuffer(b)) return b.toString('utf8');
  if (b && typeof b === 'object') return JSON.stringify(b);
  return new Promise(function (ok, ko) {
    let t = '', n = 0;
    req.on('data', function (d) { n += d.length; if (n > CORPS_PJ) { ko(new Error('trop lourd')); req.destroy(); } else t += d; });
    req.on('end', function () { ok(t); }); req.on('error', ko);
  });
}

module.exports = async function (req, res) {
  const c = cfg();
  try {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const u = new URL(req.url || '/', 'https://x');
      const cf = u.searchParams.get('confirmer'), ri = u.searchParams.get('reinit');
      if (cf == null && ri == null) return json(res, 200, { ok: true, service: 'atelier-bmh-node', version: VERSION, pret: pret(c) });
      entetes(res, 'text/html; charset=utf-8');
      if (!pret(c) || !(await quota('page_ip_' + ipDe(req), 60, 600))) { res.statusCode = 503; return res.end(page('Service indisponible', '<h1>Service momentanément indisponible</h1><p>Réessayez dans quelques minutes.</p>')); }
      res.statusCode = 200;
      return res.end(cf != null ? await pageConfirmer(c, cf) : await pageReinit(c, ri));
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return json(res, 405, { error: 'Action inconnue' }); }
    if (!origineOk(req, c)) return json(res, 403, { error: 'Action non autorisée' });
    if (!pret(c)) return json(res, 503, { indisponible: true });
    const t = await corps(req);
    if (t.length > CORPS_PJ) return json(res, 413, { error: 'Requête trop lourde' });
    let r; try { r = JSON.parse(t || '{}'); } catch (e) { return json(res, 400, { error: 'Requête illisible' }); }
    if (!r || typeof r !== 'object' || Array.isArray(r)) return json(res, 400, { error: 'Requête illisible' });
    const a = typeof r.action === 'string' ? r.action : '';
    if (t.length > CORPS_MAX && a !== 'contact') return json(res, 413, { error: 'Requête trop lourde' });
    if (!ACTIONS[a]) return json(res, 200, { relais: true }); /* le reste du site : serveur Apps Script */
    const ip = ipDe(req);
    if (!(await quota('ip_' + ip, 600, 600))) return json(res, 200, { error: 'Trop de requêtes, réessayez dans quelques minutes' });
    let out;
    if (a === 'signup') out = await inscription(c, r, ip);
    else if (a === 'login') out = await connexion(c, r, ip, geo(req));
    else if (a === 'forgot') out = await oubli(c, r, ip);
    else if (a === 'resend') out = await renvoi(c, r, ip);
    else if (a === 'confirmed') out = await confirmee(c, r, ip);
    else if (a === 'reinit') out = await reinit(c, r, ip);
    else if (a === 'contact') out = await contact(c, r, ip);
    else if (a === 'renouveler') out = await renouveler(c, r, ip);
    else {
      const me = await moi(c, r.token);
      if (!me) return json(res, 200, { error: 'Session expirée', auth: false });
      if (!(await quota('req_' + cle(me.mail), 1500, 600))) return json(res, 200, { error: 'Trop de requêtes, réessayez dans quelques minutes' });
      if (a === 'me') out = await session(c, me, geo(req));
      else if (a === 'carte') out = await carte(c, me);
      else if (a === 'password') out = await motDePasse(c, me, r, ip);
      else out = await deconnexion(c, me);
    }
    return json(res, 200, out);
  } catch (err) {
    console.error('atelier-bmh', err && err.message);
    if (res.headersSent) return res.end();
    if (req.method === 'GET') { entetes(res, 'text/html; charset=utf-8'); res.statusCode = 503; return res.end(page('Service indisponible', '<h1>Service momentanément indisponible</h1><p>Réessayez dans quelques minutes.</p>')); }
    return json(res, 503, { indisponible: true, error: INDISPO });
  }
};
/* pour les essais automatiques seulement */
module.exports._outils = { empreinte2: empreinte2, verifie: verifie, jetonSession: jetonSession, lireSession: lireSession, jetonReco: jetonReco, lireReco: lireReco, ticket: ticket, jetonReinit: jetonReinit, uid: uid, cle: cle, versSerie: versSerie, deSerie: deSerie, pieces: pieces, pjNom: pjNom };
