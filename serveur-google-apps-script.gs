/**
 * Atelier BMH — serveur Google Apps Script
 * Comptes (onglet « Comptes »), tableaux partagés (onglet « Tableaux » + fichiers dans Google Drive)
 * partages (onglet « Partages »), messages du formulaire de contact (onglet « Messages »),
 * communauté (onglets « Publications », « Aimes », « Commentaires », « Abonnements ») et arrière-plans du site (Google Drive).
 * Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles
 *
 * Mise en place (une seule fois) : voir LISEZMOI.txt, rubrique « Comptes et partage ».
 */

var VERSION = '29';
/* Administrateurs : adresses séparées par des virgules dans la propriété du script ADMINS ; à défaut, celle-ci */
var ADMIN_DEFAUT = 'badri.moulidhussein@gmail.com';
/* Adresse qui reçoit les messages « Nous contacter » (modifiable dans l'administration) */
var CONTACT_DEFAUT = 'badri.moulidhussein@gmail.com';
var JOUR = 86400000;
/* Adresse de l'application web (ne change pas quand on publie une nouvelle version du même déploiement) */
var ADRESSE = 'https://script.google.com/macros/s/AKfycbxRV-AxDTujkkOq8XBtSmvAk8-DuLKB6WWKHvAwbXh-v4PuqON36N8W2_n11fnewZ3U/exec';
/* Les e-mails (confirmation, mot de passe oublié, invitations) partent par Brevo quand il est
   configuré (Propriétés du script BREVO_CLE et BREVO_EXPEDITEUR, voir LISEZMOI), sinon par le
   compte Google qui a déployé ce script. Lancer verifierEnvoi pour vérifier. */
/* Adresse du site Atelier BMH une fois en ligne (ajoute un bouton « Ouvrir » dans les invitations) */
var SITE = '';
var DOSSIER = 'Atelier BMH – Tableaux partagés';
var DOSSIER_FONDS = 'Atelier BMH – Arrière-plans';
/* Requête la plus lourde acceptée (tableau de 5 Mo + marge) */
var REQUETE_MAX = 6 * 1024 * 1024;
var ONGLETS = {
  Comptes: ['Identifiant', 'Nom', 'E-mail', 'Créé le', 'Dernière connexion', 'Sel', 'Empreinte du mot de passe', 'Poste / service', 'Photo', 'Sessions', 'Statut', 'Confirmation', 'Profil', 'Couverture', 'Pays'],
  Tableaux: ['Identifiant', 'Nom', 'Outil', 'Propriétaire', 'Créé le', 'Modifié le', 'Modifié par', 'Version', 'Fichier'],
  Partages: ['Tableau', 'Nom du tableau', 'E-mail', 'Rôle', 'Partagé par', 'Date'],
  Journal: ['Date', 'E-mail', 'Action', 'Détail', 'Résultat'],
  Messages: ['Date', 'Nom', 'Prénom', 'E-mail', 'Message', 'Statut'],
  Notifications: ['Date', 'Pour', 'De', 'Type', 'Tableau', 'Nom du tableau', 'Lu le'],
  Publications: ['Identifiant', 'Date', 'Auteur', 'Nom', 'Texte', 'Outil', 'Titre du tableau', 'Fichier', 'Aperçu', 'J’aime', 'Commentaires', 'Sur le site', 'Modifiée le'],
  Abonnements: ['Date', 'Abonné', 'Suivi'],
  Aimes: ['Publication', 'E-mail', 'Date'],
  Commentaires: ['Identifiant', 'Publication', 'Date', 'E-mail', 'Nom', 'Texte'],
  'Réglages': ['Clé', 'Valeur']
};
var DUREE_SESSION = 6 * 60 * 1000;             /* jeton de session court, renouvelé sans fin avec la clé de reconnexion */
var DUREE_RECO = 365 * JOUR;                   /* clé de reconnexion : un an, remplacée à chaque usage ; session sans limite de durée (fermée par « Se déconnecter », un changement de mot de passe ou « déconnecter tous les appareils ») */
var FIN_V54 = Date.UTC(2027, 11, 22);          /* jetons d'un an émis par la version 54 : encore acceptés, le temps de passer à la clé de reconnexion */
var TAILLE_MAX = 5 * 1024 * 1024;              /* taille maximale d'un tableau enregistré */
/* Nom d'outil : lettres minuscules seulement (les nouveaux outils du site n'exigent pas de mise à jour du serveur) */
var OUTIL_OK = /^[a-z]{2,20}$/;

/* Onglet de la feuille, créé avec sa ligne d'en-tête s'il n'existe pas encore */
function onglet_(ss, nom, entete) {
  var sh = ss.getSheetByName(nom), neuf = !sh;
  if (neuf) sh = ss.insertSheet(nom);
  if (neuf || entete) {
    var head = ONGLETS[nom];
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setFontStyle('normal')
      .setBackground('#360617').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
  }
  return sh;
}

/* ---------- Installation : à lancer une fois depuis l'éditeur Apps Script ---------- */
function installer() {
  admin_();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(ONGLETS).forEach(function (nom) { onglet_(ss, nom, true); });
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  poivre_();
  dossier_();
  reglagesFeuille_();
  return 'Installation terminée';
}

/* Fonctions d'administration : utilisables seulement par le propriétaire, depuis l'éditeur Apps Script */
function admin_() {
  var actif = '', proprio = '';
  try { actif = Session.getActiveUser().getEmail(); proprio = Session.getEffectiveUser().getEmail(); } catch (err) { /* refus ci-dessous */ }
  if (!actif || actif !== proprio) throw new Error('Réservé au propriétaire du script');
}

/* Change la clé de signature des sessions (en cas de fuite) : tout le monde devra se reconnecter */
function changerCle() {
  admin_();
  PropertiesService.getScriptProperties().setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  journal_(Session.getEffectiveUser().getEmail(), 'Clé changée', 'toutes les sessions fermées', true);
  return 'Nouvelle clé en place : toutes les sessions sont fermées';
}

/* ---------- Points d'entrée ---------- */
function doGet(e) {
  try {
    var t = e && e.parameter && e.parameter.reset;
    if (t) return pageReinit_(String(t));
    var c = e && e.parameter && e.parameter.confirm;
    if (c) return pageConfirm_(String(c));
  } catch (err) {
    console.error(err && err.stack || err);
    return page_('Service indisponible', '<h1>Service momentanément indisponible</h1><p>Réessayez dans quelques minutes.</p>');
  }
  return json_({ ok: true, service: 'atelier-bmh', version: VERSION });
}

function doPost(e) {
  var req = {}, corps = (e && e.postData && e.postData.contents) || '{}';
  if (corps.length > REQUETE_MAX) return json_({ error: 'Requête trop lourde' });
  try { req = JSON.parse(corps); } catch (err) { return json_({ error: 'Requête illisible' }); }
  if (!req || typeof req !== 'object' || Array.isArray(req)) return json_({ error: 'Requête illisible' });
  try {
    var a = typeof req.action === 'string' ? req.action : '';
    if (!/^[a-zA-Z]{2,20}$/.test(a)) return json_({ error: 'Action inconnue' });
    if (req.id != null && !/^[\w-]{1,64}$/.test(String(req.id))) return json_({ error: 'Identifiant invalide' });
    if (a === 'ping') return json_({ ok: true, service: 'atelier-bmh', version: VERSION });
    maj14_();
    if (a === 'signup') return json_(signup_(req));
    if (a === 'login') return json_(login_(req));
    if (a === 'forgot') return json_(oubli_(req));
    if (a === 'resend') return json_(renvoi_(req));
    if (a === 'confirmed') return json_(confirme_(req));
    if (a === 'reinit') return json_(reinitNoeud_(req));
    if (a === 'oublier') return json_(oublierNoeud_(req));
    if (a === 'contact') return json_(contact_(req));
    if (a === 'renouveler') return json_(renouveler_(req));
    if (a === 'fonds') return json_(fonds_());
    if (a === 'fond') return json_(fond_(req));
    var me = moi_(req.token);
    if (!me) return json_({ error: 'Session expirée', auth: false });
    if (!quota_('req_' + cle_(me.email), 1500, 600)) return json_({ error: 'Trop de requêtes, réessayez dans quelques minutes' });
    switch (a) {
      case 'me': return json_({ user: profil_(me), token: jeton_(me.email, me.sel, me.ep), refresh: jetonReco_(me.email, me.sel, me.ep), abo: droits_(me.email), notif: nonLues_(me.email) });
      case 'notifs': return json_(notifs_(me));
      case 'nb': return json_({ notif: nonLues_(me.email) });
      case 'notifsLues': return json_(notifsLues_(me));
      case 'admin': return json_(adm_(me, req));
      case 'carte': return json_(carte_(me));
      case 'logoutAll': return json_(deconnexion_(me));
      case 'profile': return json_({ user: profil_(me) });
      case 'saveProfile': return json_(majProfil_(me, req));
      case 'password': return json_(motDePasse_(me, req));
      case 'avatars': return json_({ photos: avatars_(me, req.emails) });
      case 'list': return json_({ boards: liste_(me) });
      case 'get': return json_(lire_(me, req.id));
      case 'save': return json_(ecrire_(me, req));
      case 'poll': return json_(presence_(me, req.id));
      case 'shares': return json_({ shares: partages_(me, req.id) });
      case 'share': return json_(partager_(me, req));
      case 'unshare': return json_(retirer_(me, req));
      case 'unshareAll': return json_(retirerTous_(me, req));
      case 'delete': return json_(supprimer_(me, req.id));
      case 'pubs': return json_(pubs_(me, req));
      case 'publier': return json_(publier_(me, req));
      case 'pubSuppr': return json_(pubSuppr_(me, req));
      case 'aimer': return json_(aimer_(me, req));
      case 'commenter': return json_(commenter_(me, req));
      case 'commentaires': return json_(commentaires_(me, req));
      case 'comSuppr': return json_(comSuppr_(me, req));
      case 'pubTableau': return json_(pubTableau_(me, req));
      case 'pubSite': return json_(pubSite_(me, req));
      case 'aimeurs': return json_(aimeurs_(me, req));
      case 'membre': return json_(membre_(me, req));
      case 'suivre': return json_(suivre_(me, req));
      case 'abonnes': return json_(abonnes_(me, req));
      case 'pubModif': return json_(pubModif_(me, req));
      case 'modeles': return json_({ modeles: modeles_() });
    }
    return json_({ error: 'Action inconnue' });
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ error: 'Service momentanément indisponible, réessayez dans un instant' });
  }
}

/* ---------- Comptes ---------- */
function signup_(r) {
  var nom = texte_(r.name, 80), mail = norm_(r.email), mdp = String(r.password || ''), pays = paysOk_(r.pays);
  if (!nom) return { error: 'Indiquez votre nom' };
  if (!mailValide_(mail)) return { error: 'Adresse e-mail invalide' };
  var regle = regle_(mdp); if (regle) return { error: regle };
  if (!brevo_() && MailApp.getRemainingDailyQuota() < 1) return { error: 'Inscriptions momentanément indisponibles, réessayez demain' };
  if (!quota_('inscriptions', 30, 3600)) { journal_(mail, 'Inscription', 'trop de créations de compte', false); return { error: 'Trop de créations de compte, réessayez plus tard' }; }
  var lock = LockService.getScriptLock(), jeton = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), existe = ''; lock.waitLock(20000);
  try {
    var n = compte_(mail);
    if (n) existe = String(feuille_('Comptes').getRange(n, 11).getValues()[0][0]);
    if (n) empreinte2_(mdp, Utilities.getUuid()); /* même durée de traitement qu'une vraie inscription */
    else {
      var sel = Utilities.getUuid(), now = new Date();
      feuille_('Comptes').appendRow([Utilities.getUuid(), txt_(nom), mail, now, '', sel, empreinte2_(mdp, sel), '', '', 0, 'en attente', cle_(jeton) + '|' + (Date.now() + 48 * 3600 * 1000), '', '', pays]);
    }
  } finally { lock.releaseLock(); }
  /* Adresse déjà inscrite : réponse identique ; le propriétaire de l'adresse est prévenu par e-mail (au plus 2 fois par heure) */
  if (existe) {
    var c = CacheService.getScriptCache(), k = 'dejainscrit_' + cle_(mail), nb = Number(c.get(k) || 0);
    if (nb < 2) {
      c.put(k, String(nb + 1), 3600);
      if (existe === 'en attente') renvoi_({ email: mail });
      else mailDejaInscrit_(mail);
    }
    journal_(mail, 'Inscription', 'adresse déjà inscrite', false);
    return { pending: true, email: mail, ticket: ticket_(mail) };
  }
  mailConfirmation_(mail, nom, jeton);
  journal_(mail, 'Inscription', 'en attente de confirmation', true);
  return { pending: true, email: mail, ticket: ticket_(mail) };
}

/* ---------- Confirmation de l'adresse e-mail ---------- */
/* Ticket remis au navigateur qui vient de s'inscrire : lui seul peut demander si l'adresse est confirmée */
function ticket_(mail) {
  var t = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  CacheService.getScriptCache().put('ticket_' + cle_(t), mail, 21600);
  return t;
}
function confirme_(r) {
  if (!quota_('confirmes', 5000, 600)) return { confirmed: false };
  var t = String(r.ticket || ''), mail = ticketNoeud_(t) || CacheService.getScriptCache().get('ticket_' + cle_(t.replace(/[^a-f0-9]/gi, '')));
  if (!mail) return { confirmed: false, expired: true };
  var n = compte_(mail);
  return { confirmed: !!n && feuille_('Comptes').getRange(n, 11).getValues()[0][0] !== 'en attente' };
}
function mailDejaInscrit_(mail) {
  var lien = String(SITE || '').trim();
  envoi_({
    to: mail, name: 'Atelier BMH', subject: 'Atelier BMH – Vous avez déjà un compte', tag: 'deja-inscrit',
    body: 'Bonjour,\n\nQuelqu’un a demandé à créer un compte Atelier BMH avec cette adresse, qui a déjà un compte.\nSi c’est vous, connectez-vous ; en cas d’oubli, utilisez « Mot de passe oublié ».\nSinon, ignorez cet e-mail : votre compte n’a pas changé.' + (lien ? '\n\n' + lien : ''),
    htmlBody: mailBouton_('', 'Quelqu’un a demandé à créer un compte Atelier BMH avec cette adresse, qui a déjà un compte. Si c’est vous, connectez-vous ; en cas d’oubli, utilisez « Mot de passe oublié ».', 'Ouvrir Atelier BMH', lien || adresse_(), 'Sinon, ignorez cet e-mail : votre compte n’a pas changé.')
  });
}
function mailConfirmation_(mail, nom, jeton) {
  var lien = adresse_() + '?confirm=' + jeton;
  envoi_({
    to: mail, name: 'Atelier BMH', subject: 'Atelier BMH – Confirmez votre adresse e-mail', tag: 'confirmation',
    body: 'Bonjour ' + nom + ',\n\nPour activer votre compte Atelier BMH, confirmez votre adresse en ouvrant ce lien (valable 48 heures) :\n' + lien + '\n\nSi vous n\'êtes pas à l\'origine de cette inscription, ignorez cet e-mail.',
    htmlBody: mailBouton_(nom, 'Pour activer votre compte, confirmez votre adresse e-mail. Le lien est valable 48 heures.', 'Confirmer mon adresse', lien, 'Si vous n\'êtes pas à l\'origine de cette inscription, ignorez cet e-mail.')
  });
}
/* Renvoi du lien : même réponse que le compte existe ou non */
function renvoi_(r) {
  var mail = norm_(r.email);
  if (!mailValide_(mail)) return { error: 'Adresse e-mail invalide' };
  var cache = CacheService.getScriptCache(), cpt = 'renvoi_n_' + cle_(mail), nb = Number(cache.get(cpt) || 0);
  if (nb >= 3 || !quota_('renvois', 60, 3600)) { journal_(mail, 'Renvoi de confirmation', 'demandes trop nombreuses', false); return { error: 'Trop de demandes, réessayez dans une heure' }; }
  cache.put(cpt, String(nb + 1), 3600);
  var lock = LockService.getScriptLock(), jeton = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), nom = ''; lock.waitLock(20000);
  try {
    var n = compte_(mail); if (!n) return { ok: true };
    var sh = feuille_('Comptes'), v = sh.getRange(n, 1, 1, 12).getValues()[0];
    if (v[10] !== 'en attente') return { ok: true };
    sh.getRange(n, 12).setValue(cle_(jeton) + '|' + (Date.now() + 48 * 3600 * 1000));
    nom = v[1];
  } finally { lock.releaseLock(); }
  mailConfirmation_(mail, nom, jeton);
  journal_(mail, 'Renvoi de confirmation', '', true);
  return { ok: true, ticket: ticket_(mail) };
}
function pageConfirm_(jeton) {
  jeton = jeton.replace(/[^a-f0-9]/gi, '').slice(0, 80);
  var ok = false, mail = '';
  if (jeton) {
    var h = cle_(jeton), lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var rows = donnees_('Comptes');
      for (var i = 0; i < rows.length; i++) {
        var c = String(rows[i][11] || '').split('|');
        if (rows[i][10] === 'en attente' && c[0] && egal_(c[0], h)) {
          if (Number(c[1]) > Date.now()) { feuille_('Comptes').getRange(i + 2, 11, 1, 2).setValues([['actif', '']]); ok = true; mail = norm_(rows[i][2]); }
          break;
        }
      }
    } finally { lock.releaseLock(); }
  }
  if (ok) journal_(mail, 'Adresse confirmée', '', true);
  var site = String(SITE || '').trim();
  if (site && site.indexOf('#') < 0) site += '#/connexion';   /* le site s'ouvre sur la page de connexion */
  return page_(ok ? 'Adresse confirmée' : 'Lien expiré',
    ok ? '<h1>Adresse confirmée</h1><p class="ok">Votre compte est activé. Revenez sur Atelier BMH : la page de connexion s\'affiche, connectez-vous avec votre e-mail et votre mot de passe.</p>' + (site ? '<a class="bt" href="' + html_(site) + '">Ouvrir Atelier BMH</a>' : '')
       : '<h1>Lien expiré</h1><p>Ce lien n\'est plus valable ou a déjà servi. Sur la page de connexion d\'Atelier BMH, essayez de vous connecter : si l\'adresse n\'est pas confirmée, utilisez « Renvoyer l\'e-mail ».</p>');
}
function page_(titre, corps) {
  var html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><base target="_top"><style>' +
    '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F4F1EE;font-family:Arial,Helvetica,sans-serif;color:#1F2937;padding:20px}' +
    '.c{width:100%;max-width:420px;background:#FFFFFF;border-radius:18px;box-shadow:0 12px 40px rgba(54,6,23,.14);overflow:hidden}' +
    '.h{background:#360617;color:#FFFFFF;display:flex;align-items:center;gap:12px;padding:16px 22px;font-size:21px;font-weight:bold}.h svg{width:40px;height:40px;border-radius:11px;box-shadow:0 0 0 1.5px rgba(255,255,255,.4)}' +
    '.k{padding:24px 24px 26px}h1{font-size:19px;margin:0 0 16px}p{margin:0 0 14px;line-height:1.5}.ok{color:#15803D;font-weight:bold}' +
    '.bt{display:block;text-align:center;border-radius:10px;background:#360617;color:#FFFFFF;font-weight:bold;padding:12px;text-decoration:none}' +
    '</style></head><body><div class="c"><div class="h">' + LOGO_ + '<span>Atelier BMH</span></div><div class="k">' + corps + '</div></div></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('Atelier BMH – ' + titre).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function mailBouton_(nom, texte, bouton, lien, pied) {
  return '<div style="background:#F4F1EE;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;margin:0 auto;background:#FFFFFF;border-radius:14px;overflow:hidden">' +
    '<tr><td style="background:#360617;padding:18px 26px;color:#FFFFFF;font-size:22px;font-weight:bold">Atelier BMH</td></tr>' +
    '<tr><td style="padding:26px;color:#1F2937;font-size:15px;line-height:1.55">' +
    '<p style="margin:0 0 14px">Bonjour' + (nom ? ' ' + html_(nom) : '') + ',</p><p style="margin:0 0 22px">' + texte + '</p>' +
    '<p style="margin:0 0 24px"><a href="' + html_(lien) + '" style="display:inline-block;background:#360617;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">' + bouton + '</a></p>' +
    '<p style="margin:0;color:#636A73;font-size:13px">' + pied + '</p></td></tr></table></div>';
}

function login_(r) {
  var mail = norm_(r.email), mdp = String(r.password || '');
  if (!mailValide_(mail) || !mdp) return { error: 'E-mail ou mot de passe incorrect' };
  if (bloque_(mail)) { journal_(mail, 'Connexion', 'compte bloqué 15 minutes', false); return { error: 'Trop de tentatives. Réessayez dans 15 minutes.' }; }
  var n = compte_(mail);
  var sh = feuille_('Comptes'), v = n ? sh.getRange(n, 1, 1, 14).getValues()[0] : null;
  if (!v) empreinte2_(mdp, 'factice'); /* même durée de traitement : impossible de deviner si l'adresse a un compte */
  if (!v || !verifie_(mdp, v[5], v[6])) { echec_(mail); journal_(mail, 'Connexion', 'mot de passe incorrect', false); return { error: 'E-mail ou mot de passe incorrect' }; }
  if (v[10] === 'en attente') { journal_(mail, 'Connexion', 'adresse non confirmée', false); return { error: 'Confirmez d’abord votre adresse : cliquez sur le lien reçu par e-mail', unconfirmed: true }; }
  if (v[10] === 'suspendu') { journal_(mail, 'Connexion', 'compte suspendu', false); return { error: 'Compte suspendu : écrivez-nous depuis « Nous contacter »' }; }
  CacheService.getScriptCache().remove('echec_' + cle_(mail));
  if (String(v[6]).indexOf('v2$') !== 0) sh.getRange(n, 7).setValue(empreinte2_(mdp, v[5])); /* ancienne empreinte mise à niveau */
  sh.getRange(n, 5).setValue(new Date());
  journal_(mail, 'Connexion', '', true);
  return { token: jeton_(mail, v[5], Number(v[9]) || 0), refresh: jetonReco_(mail, v[5], Number(v[9]) || 0), user: { name: v[1], email: mail, poste: String(v[7] || ''), photo: String(v[8] || ''), uid: uid_(mail) },
    abo: droits_(mail), notif: nonLues_(mail) };
}

function moi_(token) {
  if (!token) return null;
  var p = String(token).split('.'), payload;
  if (p.length !== 2) return null;
  try { payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString(); } catch (err) { return null; }
  if (!egal_(signe_(payload), p[1])) return null;
  var q = payload.split('|');
  if (q.length !== 4 || Number(q[1]) < Date.now() || (Number(q[1]) - Date.now() > DUREE_SESSION + 60000 && Number(q[1]) > FIN_V54)) return null; /* expiré, ou émis avec une durée plus longue */
  var cache = CacheService.getScriptCache(), ck = 'moi_' + cle_(q[0]), v = null;
  try { v = JSON.parse(cache.get(ck) || 'null'); } catch (err) { v = null; }
  /* mot de passe ou sessions changés par le serveur Node.js : fiche relue dans la feuille */
  if (v && (String(v.sel).slice(0, 8) !== q[2] || String(v.ep) !== q[3])) v = null;
  if (!v) {
    var n = compte_(norm_(q[0]));
    if (!n) return null;
    var r = feuille_('Comptes').getRange(n, 1, 1, 10).getValues()[0];
    v = { name: String(r[1]), sel: String(r[5]), ep: Number(r[9]) || 0 };
    cache.put(ck, JSON.stringify(v), 120);
  }
  if (v.sel.slice(0, 8) !== q[2]) return null; /* mot de passe changé depuis : session fermée */
  if (String(v.ep) !== q[3]) return null; /* « déconnecter tous les appareils » demandé depuis */
  return { name: v.name, email: q[0], sel: v.sel, ep: v.ep };
}
/* Fiche du compte en mémoire : effacée à chaque changement de nom, de mot de passe ou de sessions */
function oublieMoi_(mail) { CacheService.getScriptCache().remove('moi_' + cle_(norm_(mail))); }

function jeton_(mail, sel, ep) {
  var payload = mail + '|' + (Date.now() + DUREE_SESSION) + '|' + String(sel).slice(0, 8) + '|' + (Number(ep) || 0);
  return Utilities.base64EncodeWebSafe(payload) + '.' + signe_(payload);
}
/* Clé de reconnexion : redonne un jeton de session sans mot de passe ; refusée après un changement de mot de passe
   ou « déconnecter tous les appareils » ; jamais acceptée comme jeton de session (5 champs, préfixe « reco ») */
function jetonReco_(mail, sel, ep) {
  var payload = 'reco|' + mail + '|' + (Date.now() + DUREE_RECO) + '|' + String(sel).slice(0, 8) + '|' + (Number(ep) || 0);
  return Utilities.base64EncodeWebSafe(payload) + '.' + signe_(payload);
}
function renouveler_(req) {
  var p = String(req.refresh || '').split('.'), payload;
  if (p.length !== 2 || p[0].length > 400 || p[1].length > 100) return { error: 'Session expirée', auth: false, reco: false };
  try { payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString(); } catch (err) { return { error: 'Session expirée', auth: false, reco: false }; }
  if (!egal_(signe_(payload), p[1])) return { error: 'Session expirée', auth: false, reco: false };
  var q = payload.split('|'), fin = Number(q[2]);
  if (q.length !== 5 || q[0] !== 'reco' || !(fin >= Date.now()) || fin - Date.now() > DUREE_RECO + JOUR) return { error: 'Session expirée', auth: false, reco: false };
  if (!quota_('reco_' + cle_(q[1]), 300, 3600)) return { error: 'Trop de demandes, réessayez plus tard' };
  var mail = norm_(q[1]), n = compte_(mail);
  var v = n ? feuille_('Comptes').getRange(n, 1, 1, 11).getValues()[0] : null;
  if (!v || String(v[5]).slice(0, 8) !== q[3] || String(Number(v[9]) || 0) !== q[4] || v[10] === 'suspendu') return { error: 'Session expirée', auth: false, reco: false };
  return { token: jeton_(mail, v[5], Number(v[9]) || 0), refresh: jetonReco_(mail, v[5], Number(v[9]) || 0) };
}
function signe_(s) {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret) throw new Error('Serveur non installé : lancez la fonction installer()');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret));
}
/* Ancienne empreinte (comptes créés avant la version 6), remplacée à la connexion suivante */
function empreinte_(mdp, sel) {
  var h = sel + '|' + mdp;
  for (var i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + '|' + sel, Utilities.Charset.UTF_8));
  return h;
}
/* Empreinte actuelle : HMAC-SHA-256 répété, salé par compte et poivré par une clé secrète du serveur */
function empreinte2_(mdp, sel) {
  var k = poivre_(), h = sel + '|' + mdp;
  for (var i = 0; i < 400; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h + '|' + sel, k));
  return 'v2$' + h;
}
function verifie_(mdp, sel, stocke) {
  stocke = String(stocke || '');
  if (stocke.indexOf('v2$') !== 0) return egal_(empreinte_(mdp, sel), stocke);
  if (egal_(empreinte2_(mdp, sel), stocke)) return true;
  return /[^\x00-\x7F]/.test(mdp) && egal_(empreinte2u_(mdp, sel), stocke); /* mot de passe avec accents choisi sur le serveur Node.js */
}
/* même empreinte, texte lu en UTF-8 (serveur Node.js) */
function empreinte2u_(mdp, sel) {
  var k = poivre_(), h = sel + '|' + mdp;
  for (var i = 0; i < 400; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h + '|' + sel, k, Utilities.Charset.UTF_8));
  return 'v2$' + h;
}
function poivre_() {
  var props = PropertiesService.getScriptProperties(), k = props.getProperty('POIVRE');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('POIVRE', k); }
  return k;
}
/* Comparaison en temps constant */
function egal_(a, b) {
  a = String(a); b = String(b);
  var d = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
/* Règles du mot de passe : 8 caractères, majuscule, minuscule, chiffre et caractère spécial */
function regle_(mdp) {
  if (mdp.length < 8 || mdp.length > 128 || !/\p{Lu}/u.test(mdp) || !/\p{Ll}/u.test(mdp) || !/\p{Nd}/u.test(mdp) || !/[^\p{L}\p{Nd}]/u.test(mdp))
    return 'Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial';
  return '';
}
function mailValide_(m) { return m.length <= 120 && /^[a-z0-9][a-z0-9._%+\-]*@[a-z0-9.\-]+\.[a-z]{2,}$/.test(m); }
/* Texte saisi : sans caractères de contrôle, longueur limitée */
function texte_(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max); }
/* Valeur écrite dans la feuille : jamais interprétée comme une formule */
function txt_(s) { s = String(s == null ? '' : s); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; }
/* Plafond de requêtes : max appels par fenêtre de sec secondes */
function quota_(cle, max, sec) {
  var c = CacheService.getScriptCache(), k = 'q_' + cle + '_' + Math.floor(Date.now() / (sec * 1000)), n = Number(c.get(k) || 0) + 1;
  c.put(k, String(n), sec);
  return n <= max;
}
/* Échecs de connexion : 5 essais ratés par compte bloquent 15 minutes ; pendant une attaque sur de nombreux comptes
   (plus de 300 échecs en 15 minutes), un seul échec suffit, sans gêner ceux qui tapent le bon mot de passe du premier coup */
function echec_(mail) { var c = CacheService.getScriptCache(), k = 'echec_' + cle_(mail); c.put(k, String(Number(c.get(k) || 0) + 1), 900); quota_('echecs', 1000000, 900); }
function bloque_(mail) {
  var c = CacheService.getScriptCache();
  var n = Number(c.get('echec_' + cle_(mail)) || 0);
  return n >= 5 || (n >= 1 && Number(c.get('q_echecs_' + Math.floor(Date.now() / 900000)) || 0) >= 300);
}
/* Journal des activités (onglet « Journal ») */
function journal_(mail, action, detail, ok) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName('Journal');
    if (!sh) { sh = ss.insertSheet('Journal'); sh.getRange(1, 1, 1, 5).setValues([ONGLETS.Journal]).setFontWeight('bold').setBackground('#360617').setFontColor('#FFFFFF'); sh.setFrozenRows(1); }
    sh.appendRow([new Date(), txt_(mail || ''), action, txt_(texte_(detail, 200)), ok === false ? 'Refusé' : 'OK']);
    if (sh.getLastRow() > 6000) sh.deleteRows(2, 1000);
  } catch (err) { console.error('Journal : ' + err); }
}
function deconnexion_(me) {
  var n = compte_(me.email); if (!n) return { error: 'Compte introuvable' };
  var ep = me.ep + 1;
  feuille_('Comptes').getRange(n, 10).setValue(ep);
  oublieMoi_(me.email);
  journal_(me.email, 'Déconnexion de tous les appareils', '', true);
  return { token: jeton_(me.email, me.sel, ep), refresh: jetonReco_(me.email, me.sel, ep) };
}

/* ---------- Profil ---------- */
function profil_(me) {
  var n = compte_(me.email);
  if (!n) return { name: me.name, email: me.email, poste: '', photo: '' };
  var v = feuille_('Comptes').getRange(n, 1, 1, 14).getValues()[0];
  var ab = abos_();
  return { name: v[1], email: me.email, uid: uid_(me.email), poste: String(v[7] || ''), photo: String(v[8] || ''), since: date_(v[3]), infos: infos_(v[12]), couverture: couv_(v[13]),
    abonnes: abonnesDe_(ab, me.email).length, abonnements: suivisDe_(ab, me.email).length };
}

/* Profil public façon réseau professionnel : entreprise, lieu, présentation, lien, compétences, expérience, formation */
var COUV_OK = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+\/=]+$/, LIEN_OK = /^https:\/\/[^\s<>"'`\\]{3,300}$/;
function couv_(v) { v = String(v || ''); return COUV_OK.test(v) && v.length <= 48000 ? v : ''; }
function infos_(src) {
  var o = src;
  if (typeof o === 'string') { try { o = JSON.parse(o || '{}'); } catch (err) { o = {}; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  var liste = function (a, max, champs) {
    return (Array.isArray(a) ? a : []).slice(0, max).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      var r = {}; Object.keys(champs).forEach(function (k) { r[k] = k === 'texte' ? texteLong_(x[k], champs[k]) : texte_(x[k], champs[k]); });
      return r.titre ? r : null;
    }).filter(function (x) { return x; });
  };
  var vus = {}, comp = (Array.isArray(o.competences) ? o.competences : []).map(function (c) { return texte_(c, 40); })
    .filter(function (c) { var k = c.toLowerCase(); if (!c || vus[k]) return false; vus[k] = 1; return true; }).slice(0, 15);
  var lien = texte_(o.lien, 300);
  return { entreprise: texte_(o.entreprise, 100), ville: texte_(o.ville, 80), bio: texteLong_(o.bio, 2000), lien: LIEN_OK.test(lien) ? lien : '', competences: comp,
    experiences: liste(o.experiences, 8, { titre: 100, lieu: 100, periode: 40, texte: 400 }), formations: liste(o.formations, 5, { titre: 120, lieu: 100, periode: 40 }) };
}

function majProfil_(me, r) {
  var nom = texte_(r.name, 80), poste = texte_(r.poste, 120);
  if (!nom) return { error: 'Indiquez votre nom' };
  var photo = r.photo, couv = r.couverture, infos = null;
  if (photo != null && photo !== '' && !(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(photo) && photo.length <= 45000)) return { error: 'Photo trop lourde ou format non pris en charge' };
  if (couv != null && couv !== '' && !(typeof couv === 'string' && COUV_OK.test(couv) && couv.length <= 48000)) return { error: 'Photo de couverture trop lourde ou format non pris en charge' };
  if (r.infos != null) {
    if (typeof r.infos !== 'object' || Array.isArray(r.infos)) return { error: 'Profil illisible' };
    var lien = texte_(r.infos.lien, 300);
    if (lien && !LIEN_OK.test(lien)) return { error: 'Lien invalide : il doit commencer par https://' };
    infos = infos_(r.infos);
  }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = compte_(me.email);
    if (!n) return { error: 'Compte introuvable' };
    var sh = feuille_('Comptes');
    sh.getRange(n, 2).setValue(txt_(nom));
    sh.getRange(n, 8).setValue(txt_(poste));
    if (photo != null) sh.getRange(n, 9).setValue(photo);
    if (infos || couv != null) {
      if (!sh.getRange(1, 13).getValue()) sh.getRange(1, 13, 1, 2).setValues([['Profil', 'Couverture']]).setFontWeight('bold').setBackground('#360617').setFontColor('#FFFFFF');
      if (infos) sh.getRange(n, 13).setValue(JSON.stringify(infos));
      if (couv != null) sh.getRange(n, 14).setValue(couv);
    }
    oublieMoi_(me.email);
    CacheService.getScriptCache().remove('fiche_' + cle_(me.email));
  } finally { lock.releaseLock(); }
  journal_(me.email, 'Profil modifié', '', true);
  return { user: profil_(me) };
}

/* Change le mot de passe : les sessions ouvertes sur les autres appareils sont fermées */
function motDePasse_(me, r) {
  var ancien = String(r.current || ''), mdp = String(r.password || '');
  var regle = regle_(mdp); if (regle) return { error: regle };
  if (bloque_(me.email)) return { error: 'Trop de tentatives. Réessayez dans 15 minutes.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = compte_(me.email);
    if (!n) return { error: 'Compte introuvable' };
    var sh = feuille_('Comptes'), v = sh.getRange(n, 1, 1, 7).getValues()[0];
    if (!verifie_(ancien, v[5], v[6])) { echec_(me.email); journal_(me.email, 'Changement de mot de passe', 'mot de passe actuel incorrect', false); return { error: 'Mot de passe actuel incorrect' }; }
    var sel = Utilities.getUuid();
    sh.getRange(n, 6, 1, 2).setValues([[sel, empreinte2_(mdp, sel)]]);
    oublieMoi_(me.email);
  } finally { lock.releaseLock(); }
  journal_(me.email, 'Changement de mot de passe', 'autres sessions fermées', true);
  return { token: jeton_(me.email, sel, me.ep), refresh: jetonReco_(me.email, sel, me.ep) };
}

/* Photos des personnes avec qui l'on partage au moins un tableau */
function avatars_(me, emails) {
  var demandes = (emails || []).slice(0, 60).map(norm_), ids = {}, proches = {};
  proches[me.email] = 1;
  donnees_('Tableaux').forEach(function (t) { if (norm_(t[3]) === me.email) ids[t[0]] = 1; });
  donnees_('Partages').forEach(function (s) { if (norm_(s[2]) === me.email) ids[s[0]] = 1; });
  donnees_('Tableaux').forEach(function (t) { if (ids[t[0]]) proches[norm_(t[3])] = 1; });
  donnees_('Partages').forEach(function (s) { if (ids[s[0]]) proches[norm_(s[2])] = 1; });
  var out = {};
  colonnes_('Comptes', 3, 7).forEach(function (c) { var m = norm_(c[0]); if (proches[m] && demandes.indexOf(m) >= 0) out[m] = String(c[6] || ''); });
  return out;
}

/* ---------- Mot de passe oublié ---------- */
function oubli_(r) {
  var mail = norm_(r.email);
  if (!mailValide_(mail)) return { error: 'Adresse e-mail invalide' };
  var cache = CacheService.getScriptCache(), cpt = 'oubli_n_' + cle_(mail), nb = Number(cache.get(cpt) || 0);
  if (nb >= 3 || !quota_('oublis', 60, 3600)) { journal_(mail, 'Mot de passe oublié', 'demandes trop nombreuses', false); return { ok: true }; }
  cache.put(cpt, String(nb + 1), 3600);
  var n = compte_(mail);
  if (!n) return { ok: true };
  var nom = feuille_('Comptes').getRange(n, 2).getValues()[0][0];
  var jeton = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  cache.put('oubli_' + cle_(jeton), mail, 3600);
  var lien = adresse_() + '?reset=' + jeton;
  journal_(mail, 'Mot de passe oublié', 'lien envoyé (valable 1 heure)', true);
  envoi_({
    to: mail, name: 'Atelier BMH', subject: 'Atelier BMH – Nouveau mot de passe', tag: 'mot-de-passe',
    body: 'Bonjour ' + nom + ',\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n' + lien + '\n\nSi vous n\'êtes pas à l\'origine de cette demande, ignorez cet e-mail.',
    htmlBody: mailHtml_(nom, lien)
  });
  return { ok: true };
}

/* Appelée par la page « Nouveau mot de passe » */
function reinitialiser(jeton, mdp) {
  jeton = String(jeton || '').replace(/[^a-f0-9]/gi, ''); mdp = String(mdp || '');
  var regle = regle_(mdp); if (regle) return { error: regle };
  var cache = CacheService.getScriptCache(), cle = 'oubli_' + cle_(jeton);
  var mail = jeton ? cache.get(cle) : null;
  if (!mail) return { error: 'Lien expiré ou déjà utilisé' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = compte_(mail);
    if (!n) return { error: 'Compte introuvable' };
    var sel = Utilities.getUuid();
    feuille_('Comptes').getRange(n, 6, 1, 2).setValues([[sel, empreinte2_(mdp, sel)]]);
    if (feuille_('Comptes').getRange(n, 11).getValues()[0][0] === 'en attente') feuille_('Comptes').getRange(n, 11, 1, 2).setValues([['actif', '']]);
    cache.remove(cle);
    cache.remove('echec_' + cle_(mail));
    oublieMoi_(mail);
  } finally { lock.releaseLock(); }
  journal_(mail, 'Nouveau mot de passe (lien)', 'sessions fermées', true);
  return { ok: true };
}

/* ---------- Envoi des e-mails ----------
   1. Brevo (offre gratuite : 300 e-mails par jour), si les Propriétés du script contiennent :
        BREVO_CLE         clé API Brevo (xkeysib-…) : jamais dans le code ni sur GitHub
        BREVO_EXPEDITEUR  adresse d'expédition validée dans Brevo
        BREVO_NOM         nom affiché (facultatif, « Atelier BMH » par défaut)
   2. Gmail du compte qui a déployé le script, en secours (environ 100 e-mails par jour),
      si Brevo n'est pas configuré ou refuse l'envoi (le motif est noté dans l'onglet Journal). */
function brevo_() {
  var p = PropertiesService.getScriptProperties();
  var cle = String(p.getProperty('BREVO_CLE') || '').trim(), de = String(p.getProperty('BREVO_EXPEDITEUR') || '').trim().toLowerCase();
  if (!cle || !mailValide_(de)) return null;
  return { cle: cle, de: de, nom: texte_(p.getProperty('BREVO_NOM') || 'Atelier BMH', 70) || 'Atelier BMH' };
}
function envoiBrevo_(b, o) {
  var corps = {
    sender: { name: b.nom, email: b.de },
    to: [{ email: o.to }],
    subject: o.subject,
    htmlContent: o.htmlBody || '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">' + html_(o.body).replace(/\n/g, '<br>') + '</div>',
    textContent: o.body
  };
  if (o.replyTo) corps.replyTo = { email: o.replyTo };
  if (o.tag) corps.tags = [o.tag];
  if (o.pieces && o.pieces.length) corps.attachment = o.pieces.map(function (p) { return { name: p.nom, content: p.data }; });
  var r = UrlFetchApp.fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'api-key': b.cle, accept: 'application/json' },
    payload: JSON.stringify(corps)
  });
  var code = r.getResponseCode();
  if (code >= 200 && code < 300) return '';
  return 'Brevo ' + code + ' : ' + String(r.getContentText() || '').slice(0, 300);
}
/* ---------- Formulaire « Nous contacter » de la page d'accueil ----------
   Le message est rangé dans l'onglet « Messages » et envoyé par e-mail à l'adresse de contact
   (badri.moulidhussein@gmail.com par défaut, modifiable dans l'administration).
   3 messages par heure et par adresse, 100 par jour au total. Le champ « site », invisible pour
   les personnes, n'est rempli que par les robots : le message est alors ignoré sans le signaler. */
var PJ_NB = 5, PJ_OCTETS = 3 * 1024 * 1024;
var PJ_TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', txt: 'text/plain', csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet' };
/* Fichiers joints : 5 au plus, 3 Mo en tout, types connus seulement, contenu vérifié (premiers octets), jamais de macros.
   Ils partent avec l'e-mail et ne sont gardés nulle part ailleurs. */
function pjNom_(n) {
  var t = String(n == null ? '' : n).normalize('NFC').split(/[\\\/]/).pop().replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, '').replace(/\s+/g, ' ').replace(/^[ .]+/, '').trim(), m = t.match(/\.[A-Za-z0-9]{1,5}$/);
  return m ? (t.slice(0, -m[0].length).slice(0, 80).trim() || 'fichier') + m[0].toLowerCase() : '';
}
function pjSigne_(ext, b) {
  var d = '', i, k = Math.min(b.length, 1024); for (i = 0; i < k; i++) d += String.fromCharCode(b[i] & 255);
  if (ext === 'pdf') return d.indexOf('%PDF-') >= 0;
  if (ext === 'jpg' || ext === 'jpeg') return d.slice(0, 3) === '\u00ff\u00d8\u00ff';
  if (ext === 'png') return d.slice(0, 4) === '\u0089PNG';
  if (ext === 'gif') return d.slice(0, 4) === 'GIF8';
  if (ext === 'txt' || ext === 'csv') return d.indexOf('\u0000') < 0;
  return d.slice(0, 4) === 'PK\u0003\u0004' && Utilities.newBlob(b).getDataAsString('ISO-8859-1').indexOf('vbaProject') < 0;
}
function pieces_(l) {
  if (l == null) return { liste: [] };
  if (!Array.isArray(l) || l.length > PJ_NB) return { error: '5 fichiers joints au maximum' };
  var non = { error: 'Un fichier joint n’est pas accepté : PDF, photo, Word, Excel, PowerPoint ou texte seulement' }, liste = [], total = 0;
  for (var i = 0; i < l.length; i++) {
    var p = l[i], nom = pjNom_(p && p.nom), data = p && typeof p.data === 'string' ? p.data : '', ext = nom.split('.').pop();
    if (!nom || !Object.prototype.hasOwnProperty.call(PJ_TYPES, ext) || !data || data.length % 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(data)) return non;
    total += data.length * 3 / 4 - (data.slice(-2) === '==' ? 2 : data.slice(-1) === '=' ? 1 : 0);
    if (total > PJ_OCTETS) return { error: '3 Mo au maximum pour l’ensemble des fichiers joints' };
    if (!pjSigne_(ext, Utilities.base64Decode(data))) return non;
    liste.push({ nom: nom, data: data });
  }
  return { liste: liste };
}
function contact_(r) {
  if (String(r.site || '')) return { ok: true };
  var nom = texte_(r.nom, 60), prenom = texte_(r.prenom, 60), mail = norm_(r.email);
  var msg = String(r.message == null ? '' : r.message).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, 3000);
  if (!nom || !prenom) return { error: 'Indiquez votre nom et votre prénom' };
  if (!mailValide_(mail)) return { error: 'Adresse e-mail invalide' };
  if (msg.length < 5) return { error: 'Écrivez votre message' };
  var pj = pieces_(r.pieces); if (pj.error) return { error: pj.error };
  if (!quota_('contact_' + cle_(mail), 3, 3600) || !quota_('contact', 100, 86400)) return { error: 'Trop de messages envoyés, réessayez plus tard' };
  var noms = pj.liste.map(function (p) { return p.nom; }).join(', ');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = onglet_(SpreadsheetApp.getActiveSpreadsheet(), 'Messages', false);
    sh.appendRow([new Date(), txt_(nom), txt_(prenom), txt_(mail), txt_(msg + (noms ? '\n\nFichiers joints à l’e-mail : ' + noms : '')), 'Nouveau']);
  } finally { lock.releaseLock(); }
  var tete = 'Nom : ' + nom + '\nPrénom : ' + prenom + '\nE-mail : ' + mail + '\n\n' + msg, fin = '\n\nRépondez directement à cet e-mail pour lui écrire.', n = 0;
  var o = { to: reglages_().contact, replyTo: mail, tag: 'contact', subject: 'Atelier BMH — message de ' + prenom + ' ' + nom };
  if (noms) {
    try { o.pieces = pj.liste; o.body = tete + '\n\nFichiers joints : ' + noms + fin; envoi_(o); n = pj.liste.length; }
    catch (e) { console.warn('contact : ' + e); }
  }
  /* sans fichier, ou si l'envoi avec les fichiers a été refusé : le message seul */
  if (!n) {
    try { o.pieces = null; o.body = tete + (noms ? '\n\nFichiers joints non transmis : ' + noms : '') + fin; envoi_(o); }
    catch (e) { journal_(mail, 'Message de contact', 'E-mail au propriétaire non envoyé : ' + e, false); }
  }
  if (noms) return { ok: true, pj: n };
  return { ok: true };
}

/* Renvoie le service utilisé : 'brevo' ou 'gmail' */
function envoi_(o) {
  var b = brevo_();
  if (b) {
    var err;
    try { err = envoiBrevo_(b, o); } catch (e) { err = 'Brevo injoignable : ' + e; }
    if (!err) return 'brevo';
    console.warn(err);
    journal_('', 'E-mail par Brevo refusé', err + ' — envoi par Gmail', false);
  }
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Quota d’e-mails du jour atteint');
  var g = { to: o.to, name: o.name || 'Atelier BMH', subject: o.subject, body: o.body };
  if (o.htmlBody) g.htmlBody = o.htmlBody;
  if (o.replyTo) g.replyTo = o.replyTo;
  if (o.pieces && o.pieces.length) g.attachments = o.pieces.map(function (p) { return Utilities.newBlob(Utilities.base64Decode(p.data), PJ_TYPES[p.nom.split('.').pop()], p.nom); });
  MailApp.sendEmail(g);
  return 'gmail';
}

/* À lancer depuis l'éditeur : envoie un e-mail d'essai et indique le service utilisé */
function verifierEnvoi() {
  admin_();
  var moi = Session.getEffectiveUser().getEmail(), b = brevo_();
  var par = envoi_({ to: moi, name: 'Atelier BMH', subject: 'Atelier BMH – Essai d’envoi', body: 'Bonjour,\n\nCeci est un essai d’envoi des e-mails d’Atelier BMH.', tag: 'essai' });
  if (par === 'brevo') return 'E-mail d’essai envoyé par Brevo (expéditeur ' + b.de + ') à ' + moi + '.';
  return 'E-mail d’essai envoyé par Gmail (' + moi + ', reste aujourd’hui : ' + MailApp.getRemainingDailyQuota() + '). ' +
    (b ? 'Brevo a refusé l’envoi : motif dans l’onglet Journal.' : 'Brevo n’est pas configuré (Propriétés du script BREVO_CLE et BREVO_EXPEDITEUR).');
}

function adresse_() { return ADRESSE || ScriptApp.getService().getUrl(); }
function cle_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)); }
function html_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

function mailHtml_(nom, lien) {
  return '<div style="background:#F4F1EE;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;margin:0 auto;background:#FFFFFF;border-radius:14px;overflow:hidden">' +
    '<tr><td style="background:#360617;padding:18px 26px;color:#FFFFFF;font-size:22px;font-weight:bold">Atelier BMH</td></tr>' +
    '<tr><td style="padding:26px;color:#1F2937;font-size:15px;line-height:1.55">' +
    '<p style="margin:0 0 14px">Bonjour ' + html_(nom) + ',</p>' +
    '<p style="margin:0 0 22px">Pour choisir un nouveau mot de passe, cliquez sur le bouton ci-dessous. Le lien est valable 1 heure.</p>' +
    '<p style="margin:0 0 24px"><a href="' + html_(lien) + '" style="display:inline-block;background:#360617;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">Changer mon mot de passe</a></p>' +
    '<p style="margin:0;color:#636A73;font-size:13px">Si vous n\'êtes pas à l\'origine de cette demande, ignorez cet e-mail : votre mot de passe reste inchangé.</p>' +
    '</td></tr></table></div>';
}

var LOGO_ = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="16" fill="#360617"/><path d="M1 17A16 16 0 0117 1h30a16 16 0 0116 16v6C43 31 21 31 1 24z" fill="#FFFFFF" opacity=".09"/><path d="M46.17 21.11A18.5 18.5 0 1 1 28.15 14.9" fill="none" stroke="#FBBF24" stroke-width="5" stroke-linecap="round"/><path d="M35.49 13.34L28.83 20.49L26.5 9.53z" fill="#FBBF24" stroke="#FBBF24" stroke-width="1.5" stroke-linejoin="round"/><rect x="21.5" y="35" width="5.6" height="8.5" rx="1.6" fill="#FFFFFF"/><rect x="29.2" y="29.5" width="5.6" height="14" rx="1.6" fill="#FFFFFF"/><rect x="36.9" y="24" width="5.6" height="19.5" rx="1.6" fill="#FFFFFF"/></svg>';

function pageReinit_(jeton) {
  jeton = jeton.replace(/[^a-f0-9]/gi, '').slice(0, 80);
  var valide = !!(jeton && CacheService.getScriptCache().get('oubli_' + cle_(jeton)));
  var corps = valide
    ? '<h1>Nouveau mot de passe</h1><form id="f"><label>Nouveau mot de passe<input id="p1" type="password" autocomplete="new-password" minlength="8" required></label>' +
      '<label>Confirmer<input id="p2" type="password" autocomplete="new-password" minlength="8" required></label><p id="m" class="m"></p><button id="b" type="submit">Enregistrer</button></form>'
    : '<h1>Lien expiré</h1><p>Ce lien n\'est plus valable. Refaites une demande depuis Atelier BMH (Mon compte &gt; Mot de passe oublié).</p>';
  var html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><base target="_top"><style>' +
    '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F4F1EE;font-family:Arial,Helvetica,sans-serif;color:#1F2937;padding:20px}' +
    '.c{width:100%;max-width:420px;background:#FFFFFF;border-radius:18px;box-shadow:0 12px 40px rgba(54,6,23,.14);overflow:hidden}' +
    '.h{background:#360617;color:#FFFFFF;display:flex;align-items:center;gap:12px;padding:16px 22px;font-size:21px;font-weight:bold}.h svg{width:40px;height:40px;border-radius:11px;box-shadow:0 0 0 1.5px rgba(255,255,255,.4)}' +
    '.k{padding:24px 24px 26px}h1{font-size:19px;margin:0 0 16px}p{margin:0 0 12px;line-height:1.5}' +
    'label{display:flex;flex-direction:column;gap:6px;font-size:13.5px;font-weight:bold;color:#374151;margin-bottom:14px}' +
    'input{font:inherit;font-weight:normal;padding:11px 12px;border:1.5px solid #D6D3D1;border-radius:10px;outline:none}input:focus{border-color:#360617;box-shadow:0 0 0 3px rgba(54,6,23,.12)}' +
    'button{width:100%;border:0;border-radius:10px;background:#360617;color:#FFFFFF;font:inherit;font-weight:bold;padding:12px;cursor:pointer}button:disabled{opacity:.6;cursor:default}' +
    '.m{min-height:1px;font-size:13.5px;font-weight:bold;color:#A61D1D}.m:empty{display:none}.ok{color:#15803D}' +
    '</style></head><body><div class="c"><div class="h">' + LOGO_ + '<span>Atelier BMH</span></div><div class="k" id="k">' + corps + '</div></div>' +
    (valide ? '<script>var J=' + JSON.stringify(jeton) + ';var f=document.getElementById("f"),m=document.getElementById("m"),b=document.getElementById("b");' +
      'f.addEventListener("submit",function(e){e.preventDefault();var a=document.getElementById("p1").value,c=document.getElementById("p2").value;' +
      'if(!(a.length>=8&&/\\p{Lu}/u.test(a)&&/\\p{Ll}/u.test(a)&&/\\p{Nd}/u.test(a)&&/[^\\p{L}\\p{Nd}]/u.test(a))){m.textContent="8 caractères minimum, avec une majuscule, une minuscule, un chiffre et un caractère spécial";return}if(a!==c){m.textContent="Les deux mots de passe sont différents";return}' +
      'b.disabled=true;m.textContent="";google.script.run.withSuccessHandler(function(r){if(r&&r.ok){document.getElementById("k").innerHTML="<h1>Mot de passe modifié</h1><p class=\\"m ok\\">Vous pouvez vous connecter sur Atelier BMH avec votre nouveau mot de passe.</p>"}else{b.disabled=false;m.textContent=(r&&r.error)||"Erreur"}})' +
      '.withFailureHandler(function(){b.disabled=false;m.textContent="Erreur, réessayez"}).reinitialiser(J,a)});</script>' : '') +
    '</body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('Atelier BMH – Nouveau mot de passe').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- Tableaux ---------- */
function role_(me, id) {
  var n = ligne_('Tableaux', 1, id);
  if (!n) return { n: 0, role: 'owner' };
  var v = feuille_('Tableaux').getRange(n, 1, 1, 9).getValues()[0];
  if (norm_(v[3]) === me.email) return { n: n, role: 'owner', v: v };
  var rows = donnees_('Partages');
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === id && norm_(rows[i][2]) === me.email) return { n: n, role: rows[i][3] === 'view' ? 'view' : 'edit', v: v };
  return { n: n, role: null, v: v };
}

function liste_(me) {
  var mine = {}, out = [];
  donnees_('Partages').forEach(function (r) { if (norm_(r[2]) === me.email) mine[r[0]] = r[3] === 'view' ? 'view' : 'edit'; });
  donnees_('Tableaux').forEach(function (v) {
    var owner = norm_(v[3]) === me.email;
    if (!owner && !mine[v[0]]) return;
    out.push({ id: v[0], name: v[1], tool: v[2], owner: norm_(v[3]), role: owner ? 'owner' : mine[v[0]], updatedAt: date_(v[5]), updatedBy: v[6], version: Number(v[7]) || 0 });
  });
  return out;
}

function lire_(me, id) {
  var r = role_(me, id);
  if (!r.n) return { error: 'Tableau introuvable' };
  if (!r.role) return { error: 'Accès refusé' };
  var data = DriveApp.getFileById(r.v[8]).getBlob().getDataAsString('UTF-8');
  return { data: data, meta: { id: id, name: r.v[1], tool: r.v[2], owner: norm_(r.v[3]), role: r.role, version: Number(r.v[7]) || 0, updatedBy: r.v[6], updatedAt: date_(r.v[5]) } };
}

function ecrire_(me, q) {
  var id = String(q.id || ''), data = String(q.data || ''), nom = texte_(q.name, 120) || 'Tableau', outil = String(q.tool || '');
  if (!id || !data) return { error: 'Tableau vide' };
  if (data.length > TAILLE_MAX) return { error: 'Tableau trop lourd (5 Mo maximum) : réduisez les images' };
  if (!OUTIL_OK.test(outil)) return { error: 'Outil inconnu' };
  try { if (typeof JSON.parse(data) !== 'object') throw new Error(); } catch (err) { return { error: 'Tableau illisible' }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var r = role_(me, id), now = new Date(), sh = feuille_('Tableaux');
    if (!r.n) {
      var f = dossier_().createFile('tableau-' + id + '.json', data, MimeType.PLAIN_TEXT);
      sh.appendRow([id, txt_(nom), outil, me.email, now, now, txt_(me.name), 1, f.getId()]);
      version_(id, 1, me.name, now);
      journal_(me.email, 'Tableau créé en ligne', id, true);
      return { version: 1, role: 'owner', owner: me.email };
    }
    if (r.role !== 'owner' && r.role !== 'edit') return { error: 'Lecture seule' };
    var cur = Number(r.v[7]) || 0;
    if (!q.force && Number(q.baseVersion) !== cur) return { conflict: true, version: cur, updatedBy: r.v[6] };
    DriveApp.getFileById(r.v[8]).setContent(data);
    sh.getRange(r.n, 2, 1, 7).setValues([[txt_(nom), r.v[2], r.v[3], r.v[4], now, txt_(me.name), cur + 1]]);
    version_(id, cur + 1, me.name, now);
    renommer_(id, nom);
    return { version: cur + 1, role: r.role, owner: norm_(r.v[3]) };
  } finally { lock.releaseLock(); }
}

function supprimer_(me, id) {
  var r = role_(me, id);
  if (!r.n) return { ok: true };
  if (r.role !== 'owner') return { error: 'Seul le propriétaire peut supprimer ce tableau' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    try { DriveApp.getFileById(r.v[8]).setTrashed(true); } catch (err) { /* fichier déjà supprimé */ }
    feuille_('Tableaux').deleteRow(r.n);
    CacheService.getScriptCache().remove('ver_' + id);
    var sh = feuille_('Partages'), rows = donnees_('Partages');
    for (var i = rows.length - 1; i >= 0; i--) if (rows[i][0] === id) sh.deleteRow(i + 2);
  } finally { lock.releaseLock(); }
  journal_(me.email, 'Tableau supprimé', id, true);
  return { ok: true };
}

/* ---------- Partage ---------- */
function partages_(me, id) {
  var r = role_(me, id);
  if (!r.n || !r.role) return [];
  var noms = {};
  colonnes_('Comptes', 2, 2).forEach(function (c) { noms[norm_(c[1])] = c[0]; });
  var out = [{ email: norm_(r.v[3]), name: noms[norm_(r.v[3])] || '', role: 'owner' }];
  donnees_('Partages').forEach(function (s) { if (s[0] === id) out.push({ email: norm_(s[2]), name: noms[norm_(s[2])] || '', role: s[3] === 'view' ? 'view' : 'edit' }); });
  return out;
}

function partager_(me, q) {
  var id = String(q.id || ''), mail = norm_(q.email), role = q.role === 'view' ? 'view' : 'edit';
  if (!mailValide_(mail)) return { error: 'Adresse e-mail invalide' };
  var r = role_(me, id);
  if (!r.n) return { error: 'Enregistrez d’abord le tableau en ligne' };
  if (r.role !== 'owner' && r.role !== 'edit') { journal_(me.email, 'Partage', id + ' → ' + mail, false); return { error: 'Vous ne pouvez pas partager ce tableau' }; }
  if (mail === norm_(r.v[3])) return { shares: partages_(me, id) };
  var lock = LockService.getScriptLock(), nouveau = true, change = false; lock.waitLock(20000);
  try {
    var sh = feuille_('Partages'), rows = donnees_('Partages');
    for (var i = 0; i < rows.length; i++) if (rows[i][0] === id && norm_(rows[i][2]) === mail) {
      if (String(rows[i][3]) !== role) change = true;
      sh.getRange(i + 2, 4, 1, 3).setValues([[role, me.email, new Date()]]); nouveau = false;
    }
    if (nouveau) sh.appendRow([id, txt_(r.v[1]), mail, role, me.email, new Date()]);
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('acc_' + id + '_' + cle_(mail));
  journal_(me.email, nouveau ? 'Partage' : 'Partage modifié', id + ' → ' + mail + ' (' + role + ')', true);
  /* Notification gardée même sans compte : elle apparaît dès la création du compte avec cette adresse */
  if (mail !== me.email && (nouveau || change)) notifier_(mail, me.name, nouveau ? (role === 'view' ? 'partage-lecture' : 'partage') : (role === 'view' ? 'droit-lecture' : 'droit-modif'), id, r.v[1]);
  var res = { shares: partages_(me, id) };
  if (q.notify && mail !== me.email) res.sent = invitation_(me, mail, r.v[1], role);
  return res;
}

/* E-mail d'invitation : 30 envois au plus par personne toutes les 6 heures */
function invitation_(me, mail, nom, role) {
  var cache = CacheService.getScriptCache(), cpt = 'invit_n_' + cle_(me.email), nb = Number(cache.get(cpt) || 0);
  if (nb >= 30) return false;
  cache.put(cpt, String(nb + 1), 21600);
  var droit = role === 'view' ? 'en lecture seule' : 'en modification';
  var site = String(SITE || '').trim();
  try {
    envoi_({
      to: mail, name: 'Atelier BMH', replyTo: me.email, tag: 'invitation',
      subject: me.name + ' a partagé « ' + nom + ' » avec vous',
      body: 'Bonjour,\n\n' + me.name + ' (' + me.email + ') vous a partagé le tableau « ' + nom + ' » ' + droit + ' dans Atelier BMH.\n\n' +
        'Connectez-vous à Atelier BMH avec cette adresse e-mail (ou créez votre compte avec elle), puis Mes projets > Partagés avec moi.' + (site ? '\n\n' + site : ''),
      htmlBody: invitHtml_(me, nom, droit, site)
    });
    return true;
  } catch (err) { console.warn('Invitation non envoyée à ' + mail + ' : ' + err); return false; }
}

function invitHtml_(me, nom, droit, site) {
  return '<div style="background:#F4F1EE;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;margin:0 auto;background:#FFFFFF;border-radius:14px;overflow:hidden">' +
    '<tr><td style="background:#360617;padding:18px 26px;color:#FFFFFF;font-size:22px;font-weight:bold">Atelier BMH</td></tr>' +
    '<tr><td style="padding:26px;color:#1F2937;font-size:15px;line-height:1.55">' +
    '<p style="margin:0 0 14px">Bonjour,</p>' +
    '<p style="margin:0 0 18px"><b>' + html_(me.name) + '</b> (' + html_(me.email) + ') vous a partagé le tableau <b>« ' + html_(nom) + ' »</b> ' + droit + '.</p>' +
    (site ? '<p style="margin:0 0 20px"><a href="' + html_(site) + '" style="display:inline-block;background:#360617;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">Ouvrir Atelier BMH</a></p>' : '') +
    '<p style="margin:0;color:#636A73;font-size:13px">Connectez-vous à Atelier BMH avec cette adresse e-mail (ou créez votre compte avec elle), puis Mes projets &gt; Partagés avec moi.</p>' +
    '</td></tr></table></div>';
}

function retirer_(me, q) {
  var id = String(q.id || ''), mail = norm_(q.email), r = role_(me, id);
  if (!r.n) return { ok: true };
  if (mail !== me.email && r.role !== 'owner' && r.role !== 'edit') return { error: 'Action non autorisée' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = feuille_('Partages'), rows = donnees_('Partages');
    for (var i = rows.length - 1; i >= 0; i--) if (rows[i][0] === id && norm_(rows[i][2]) === mail) sh.deleteRow(i + 2);
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('acc_' + id + '_' + cle_(mail));
  journal_(me.email, 'Partage retiré', id + ' → ' + mail, true);
  if (mail !== me.email) notifier_(mail, me.name, 'partage-retire', '', r.v[1]);
  return { shares: partages_(me, id) };
}

/* Arrêter le partage : tout le monde sauf le propriétaire, en une seule requête */
function retirerTous_(me, q) {
  var id = String(q.id || ''), r = role_(me, id);
  if (!r.n) return { ok: true, shares: [] };
  if (r.role !== 'owner' && r.role !== 'edit') return { error: 'Action non autorisée' };
  var lock = LockService.getScriptLock(), partis = []; lock.waitLock(20000);
  try {
    var sh = feuille_('Partages'), rows = donnees_('Partages');
    for (var i = rows.length - 1; i >= 0; i--) if (rows[i][0] === id && norm_(rows[i][2]) !== me.email) { partis.push(norm_(rows[i][2])); sh.deleteRow(i + 2); }
  } finally { lock.releaseLock(); }
  var cache = CacheService.getScriptCache();
  partis.forEach(function (m) { cache.remove('acc_' + id + '_' + cle_(m)); notifier_(m, me.name, 'partage-retire', '', r.v[1]); });
  journal_(me.email, 'Partage arrêté', id + ' (' + partis.length + ' personne(s))', true);
  return { shares: partages_(me, id) };
}

/* Qui consulte le tableau en ce moment (mémoire cache, pas d'écriture dans la feuille) */
function presence_(me, id) {
  var cache = CacheService.getScriptCache(), ak = 'acc_' + id + '_' + cle_(me.email), acc = null, ver = null;
  try { acc = JSON.parse(cache.get(ak) || 'null'); ver = JSON.parse(cache.get('ver_' + id) || 'null'); } catch (err) { acc = null; }
  if (!acc || !ver) {
    var r = role_(me, id);
    if (!r.n || !r.role) return { error: 'Accès refusé' };
    acc = { role: r.role }; cache.put(ak, JSON.stringify(acc), 30);
    if (!ver) ver = version_(id, Number(r.v[7]) || 0, r.v[6], r.v[5]);
  }
  var key = 'p_' + id, now = Date.now(), p = {};
  try { p = JSON.parse(cache.get(key) || '{}'); } catch (err) { p = {}; }
  p[me.email] = { n: me.name, t: now };
  var viewers = [], people = [];
  Object.keys(p).forEach(function (k) { if (now - p[k].t > 25000) delete p[k]; else if (k !== me.email) { viewers.push(p[k].n || k); people.push({ n: p[k].n || k, e: k }); } });
  cache.put(key, JSON.stringify(p), 120);
  return { version: ver.v, updatedBy: ver.by, updatedAt: ver.at, role: acc.role, viewers: viewers, people: people, notif: nonLues_(me.email) };
}
/* Dernière version d'un tableau en mémoire : le suivi des modifications ne relit pas la feuille */
function version_(id, v, by, at) {
  var o = { v: Number(v) || 0, by: String(by || ''), at: date_(at) };
  CacheService.getScriptCache().put('ver_' + id, JSON.stringify(o), 21600);
  return o;
}

/* ---------- Outils ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function norm_(s) { return String(s || '').trim().toLowerCase(); }
function date_(d) { return d instanceof Date ? d.getTime() : Number(d) || 0; }
function feuille_(nom) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nom);
  if (!sh) throw new Error('Onglet « ' + nom + ' » manquant : lancez la fonction installer()');
  return sh;
}
function donnees_(nom) {
  var sh = feuille_(nom), n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, ONGLETS[nom].length).getValues() : [];
}
function ligne_(nom, col, val) {
  var sh = feuille_(nom), n = sh.getLastRow() - 1, v = col === 3 ? norm_(val) : String(val);
  if (n < 1) return 0;
  var rows = sh.getRange(2, col, n, 1).getValues();
  for (var i = 0; i < rows.length; i++) if ((col === 3 ? norm_(rows[i][0]) : String(rows[i][0])) === v) return i + 2;
  return 0;
}
/* Quelques colonnes seulement (les photos de profil ne sont pas relues à chaque requête) */
function colonnes_(nom, col, nb) {
  var sh = feuille_(nom), n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, col, n, nb).getValues() : [];
}
/* Ligne d'un compte, gardée en mémoire et revérifiée */
function compte_(mail) {
  mail = norm_(mail);
  var c = CacheService.getScriptCache(), k = 'row_' + cle_(mail), n = Number(c.get(k) || 0), sh = feuille_('Comptes');
  if (n >= 2 && n <= sh.getLastRow() && norm_(sh.getRange(n, 3).getValues()[0][0]) === mail) return n;
  n = ligne_('Comptes', 3, mail);
  if (n) c.put(k, String(n), 21600); else c.remove(k);
  return n;
}
function renommer_(id, nom) {
  var sh = feuille_('Partages'), rows = donnees_('Partages');
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === id && rows[i][1] !== nom) sh.getRange(i + 2, 2).setValue(txt_(nom));
}
function dossier_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('DOSSIER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (err) { /* recréé ci-dessous */ } }
  var f = DriveApp.createFolder(DOSSIER);
  props.setProperty('DOSSIER', f.getId());
  return f;
}


/* =====================================================================
   Notifications, messages « Nous contacter » et administration
   (version 16 : site gratuit, sans offres ni paiements)
   ===================================================================== */

/* Onglets ajoutés en version 14, mis en place une seule fois */
/* ---------- Carte des utilisateurs (administration) ----------
   Pays choisi à l'inscription (colonne « Pays » de l'onglet Comptes) et, si le serveur Node.js de Vercel est en service,
   ville approximative de l'onglet « Présence ». Réponse regroupée par ville ou par pays, sans aucune adresse e-mail. */
var PAYS_OK = ' AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CYN CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GG GH GL GM GN GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SOL SR SS ST SV SX SY SZ TC TD TF TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE ZA ZM ZW ';
function paysOk_(v) { v = String(v || '').trim().toUpperCase(); return /^[A-Z]{2,3}$/.test(v) && PAYS_OK.indexOf(' ' + v + ' ') >= 0 ? v : ''; }
function carte_(me) {
  if (!estAdmin_(me.email)) { journal_(me.email, 'Administration', 'accès refusé', false); return { error: 'Accès refusé' }; }
  var comptes = {}, declare = {}, der = {}, now = Date.now();
  colonnes_('Comptes', 3, 13).forEach(function (r) { var e = norm_(r[0]); if (!e) return; comptes[e] = 1; var p = paysOk_(r[12]); if (p) declare[e] = p; });
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Présence'), rows = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues() : [];
  rows.forEach(function (r) {
    var e = norm_(r[0]); if (!comptes[e] || !/^[A-Z]{2}$/.test(String(r[1] || ''))) return;
    var t = date_(r[6]);
    if (!der[e] || t > der[e].t) der[e] = { p: String(r[1]), reg: String(r[2] || ''), v: String(r[3] || ''), lat: r[4], lon: r[5], t: t };
  });
  var lieux = {}, loc = 0, enLigne = 0;
  Object.keys(comptes).forEach(function (e) {
    var x = der[e], d = declare[e];
    if (!x && !d) return;
    var ville = !!x && (!d || d === x.p || (d === 'SOL' && x.p === 'SO'));
    var on = !!x && now - x.t < 10 * 60000, k = ville ? (d || x.p) + '|' + x.v.toLowerCase() : d + '|';
    var L = lieux[k] || (lieux[k] = { pays: ville ? (d || x.p) : d, ville: ville ? x.v : '', region: ville ? x.reg : '', la: 0, lo: 0, nc: 0, comptes: 0, enLigne: 0, vu: 0 });
    if (ville && typeof x.lat === 'number' && typeof x.lon === 'number' && (x.lat || x.lon)) { L.la += x.lat; L.lo += x.lon; L.nc++; }
    L.comptes++; loc++; if (on) { L.enLigne++; enLigne++; } if (x && x.t > L.vu) L.vu = x.t;
  });
  return { lieux: Object.keys(lieux).map(function (k) {
    var L = lieux[k];
    return { pays: L.pays, ville: L.ville, region: L.region, lat: L.nc ? Math.round(L.la / L.nc * 100) / 100 : null, lon: L.nc ? Math.round(L.lo / L.nc * 100) / 100 : null, comptes: L.comptes, enLigne: L.enLigne, vu: L.vu };
  }), comptes: Object.keys(comptes).length, localises: loc, enLigne: enLigne, maj: now };
}

function maj14_() {
  var c = CacheService.getScriptCache();
  if (c.get('maj26')) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ['Messages', 'Notifications', 'Publications', 'Aimes', 'Commentaires'].forEach(function (n) { onglet_(ss, n, false); });
  var cp = ss.getSheetByName('Comptes');
  if (cp && String(cp.getRange(1, 15).getValue()) !== 'Pays') cp.getRange(1, 15).setValue('Pays').setFontWeight('bold').setFontStyle('normal').setBackground('#360617').setFontColor('#FFFFFF');
  reglagesFeuille_();
  c.put('maj26', '1', 21600);
}

/* =====================================================================
   Serveur Node.js de Vercel (version 24) : il gère les comptes et les e-mails avec la même feuille.
   Ce serveur-ci reprend la main dès que celui de Vercel ne répond pas.
   ===================================================================== */
/* Adresse de contact et administrateurs recopiés dans l'onglet « Réglages » : le serveur Node.js les lit là */
function reglagesFeuille_() {
  try {
    var sh = onglet_(SpreadsheetApp.getActiveSpreadsheet(), 'Réglages', false);
    var v = [['contact', reglages_().contact], ['admins', admins_().join(', ')]];
    var cur = sh.getLastRow() >= 3 ? sh.getRange(2, 1, 2, 2).getValues() : [];
    if (JSON.stringify(cur) !== JSON.stringify(v)) sh.getRange(2, 1, 2, 2).setValues(v);
  } catch (err) { console.error('Réglages : ' + err); }
}
function hexTexte_(h) { var o = ''; for (var i = 0; i + 1 < h.length; i += 2) o += String.fromCharCode(parseInt(h.substr(i, 2), 16)); return o; }
function signeHex_(s) {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret) throw new Error('Serveur non installé : lancez la fonction installer()');
  return Utilities.computeHmacSha256Signature(s, secret).map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
/* Le serveur Node.js vient de changer un mot de passe ou de fermer des sessions : la fiche gardée en mémoire est effacée */
function oublierNoeud_(r) {
  var mail = norm_(r.email), t = Number(r.t) || 0;
  if (!mailValide_(mail) || Math.abs(Date.now() - t) > 5 * 60 * 1000 || !quota_('oublier', 600, 600)) return { ok: false };
  if (!egal_(signeHex_('oublier|' + mail + '|' + t), String(r.sig || ''))) return { ok: false };
  oublieMoi_(mail);
  CacheService.getScriptCache().remove('fiche_' + cle_(mail));
  return { ok: true };
}
/* ticket d'inscription remis par le serveur Node.js */
function ticketNoeud_(t) {
  var m = /^([0-9a-f]{2,240})-(\d{13})-([0-9a-f]{64})$/.exec(t);
  if (!m || Number(m[2]) < Date.now()) return '';
  var mail = norm_(hexTexte_(m[1]));
  return mailValide_(mail) && egal_(signeHex_('ticket|' + mail + '|' + m[2]), m[3]) ? mail : '';
}
/* « Mot de passe oublié » : lien envoyé par le serveur Node.js, nouveau mot de passe reçu ici si ce serveur ne répond pas */
function reinitNoeud_(r) {
  var m = /^([0-9a-f]{2,240})-(\d{13})-([0-9a-f]{2,32})-([0-9a-f]{64})$/.exec(String(r.jeton || ''));
  var mdp = String(r.password || ''), regle = regle_(mdp); if (regle) return { error: regle };
  if (!quota_('reinits', 200, 3600)) return { error: 'Trop de demandes, réessayez plus tard' };
  if (!m || Number(m[2]) < Date.now()) return { error: 'Lien expiré ou déjà utilisé' };
  var mail = norm_(hexTexte_(m[1])), s8 = hexTexte_(m[3]);
  if (!mailValide_(mail) || !egal_(signeHex_('reinit|' + mail + '|' + m[2] + '|' + s8 + '|v1'), m[4])) return { error: 'Lien expiré ou déjà utilisé' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = compte_(mail); if (!n) return { error: 'Lien expiré ou déjà utilisé' };
    var sh = feuille_('Comptes'), v = sh.getRange(n, 1, 1, 11).getValues()[0];
    if (String(v[5]).slice(0, 8) !== s8) return { error: 'Lien expiré ou déjà utilisé' };
    var sel = Utilities.getUuid();
    sh.getRange(n, 6, 1, 2).setValues([[sel, empreinte2_(mdp, sel)]]);
    if (v[10] === 'en attente') sh.getRange(n, 11, 1, 2).setValues([['actif', '']]);
    CacheService.getScriptCache().remove('echec_' + cle_(mail));
    oublieMoi_(mail);
  } finally { lock.releaseLock(); }
  journal_(mail, 'Nouveau mot de passe (lien)', 'sessions fermées', true);
  return { ok: true };
}
function reglages_() {
  var p = PropertiesService.getScriptProperties().getProperties();
  return { contact: mailValide_(norm_(p.CONTACT)) ? norm_(p.CONTACT) : CONTACT_DEFAUT };
}
function admins_() {
  return String(PropertiesService.getScriptProperties().getProperty('ADMINS') || ADMIN_DEFAUT).split(/[\s,;]+/).map(norm_).filter(mailValide_);
}
function estAdmin_(mail) { return admins_().indexOf(norm_(mail)) >= 0; }
/* Droits renvoyés au navigateur : seul l'accès à l'administration est concerné */
function droits_(mail) { return { admin: estAdmin_(mail) }; }

/* ---------- Notifications dans l'application ---------- */
function notifier_(pour, de, type, id, nom) {
  try {
    var sh = onglet_(SpreadsheetApp.getActiveSpreadsheet(), 'Notifications', false);
    sh.appendRow([new Date(), norm_(pour), txt_(texte_(de, 80)), type, id || '', txt_(texte_(nom, 120)), '']);
    var c = CacheService.getScriptCache(), k = 'nb_' + cle_(norm_(pour)), v = c.get(k);
    if (v != null) c.put(k, String(Number(v) + 1), 21600);
    if (sh.getLastRow() > 20000) sh.deleteRows(2, 5000);
  } catch (err) { console.error('Notification : ' + err); }
}
function nonLues_(mail) {
  var c = CacheService.getScriptCache(), k = 'nb_' + cle_(norm_(mail)), v = c.get(k);
  if (v != null) return Number(v) || 0;
  var m = norm_(mail), n = 0;
  donnees_('Notifications').forEach(function (r) { if (r[1] === m && !r[6]) n++; });
  c.put(k, String(n), 21600);
  return n;
}
function notifs_(me) {
  var rows = donnees_('Notifications'), out = [];
  for (var i = rows.length - 1; i >= 0 && out.length < 30; i--) if (rows[i][1] === me.email) {
    out.push({ date: date_(rows[i][0]), de: String(rows[i][2]), type: String(rows[i][3]), id: String(rows[i][4]), nom: String(rows[i][5]), lu: !!rows[i][6] });
  }
  return { notifs: out, notif: nonLues_(me.email) };
}
function notifsLues_(me) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = feuille_('Notifications'), rows = donnees_('Notifications'), now = new Date();
    for (var i = 0; i < rows.length; i++) if (rows[i][1] === me.email && !rows[i][6]) sh.getRange(i + 2, 7).setValue(now);
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().put('nb_' + cle_(me.email), '0', 21600);
  return { notif: 0 };
}

/* ---------- Administration (comptes listés dans ADMINS seulement) ---------- */
function adm_(me, q) {
  if (!estAdmin_(me.email)) { journal_(me.email, 'Administration', 'accès refusé', false); return { error: 'Accès refusé' }; }
  switch (String(q.op || '')) {
    /* Tout en un seul appel : l'administration s'affiche d'un coup et les onglets sont instantanés */
    case 'tout': return { stats: admStats_(), comptes: admComptes_(), messages: admMessages_(), reglages: admReglages_(), le: Date.now() };
    case 'stats': return { stats: admStats_() };
    case 'comptes': return { comptes: admComptes_() };
    case 'compte': return admCompte_(me, q);
    case 'messages': return { messages: admMessages_() };
    case 'message': return admMessage_(me, q);
    case 'reglages': return { reglages: admReglages_() };
    case 'enregistrer': return admEnregistrer_(me, q);
    case 'fondAjout': return fondAjout_(me, q);
    case 'fondSuppr': return fondSuppr_(me, q);
    case 'fondOrdre': return fondOrdre_(me, q);
    case 'fondDefaut': return fondDefaut_(me, q);
  }
  return { error: 'Action inconnue' };
}
function admStats_() {
  var now = Date.now(), s = { utilisateurs: 0, confirmes: 0, attente: 0, suspendus: 0, actifs7: 0, nouveaux30: 0, semaines: [0, 0, 0, 0, 0, 0, 0, 0] };
  donnees_('Comptes').forEach(function (v) {
    if (!v[2]) return;
    var st = String(v[10]), cr = date_(v[3]);
    s.utilisateurs++;
    if (st === 'en attente') s.attente++; else s.confirmes++;
    if (st === 'suspendu') s.suspendus++;
    if (now - date_(v[4]) < 7 * JOUR) s.actifs7++;
    if (now - cr < 30 * JOUR) s.nouveaux30++;
    var w = Math.floor((now - cr) / (7 * JOUR)); if (w >= 0 && w < 8) s.semaines[7 - w]++;
  });
  s.tableaux = Math.max(0, feuille_('Tableaux').getLastRow() - 1);
  s.partages = Math.max(0, feuille_('Partages').getLastRow() - 1);
  s.messages = donnees_('Messages').filter(function (m) { return m[5] === 'Nouveau'; }).length;
  s.admins = admins_().length;
  s.publications = Math.max(0, feuille_('Publications').getLastRow() - 1);
  return s;
}
function admComptes_() {
  var nb = {};
  colonnes_('Tableaux', 4, 1).forEach(function (r) { var k = norm_(r[0]); nb[k] = (nb[k] || 0) + 1; });
  return donnees_('Comptes').filter(function (v) { return v[2]; }).map(function (v) {
    var mail = norm_(v[2]), st = String(v[10]);
    return { nom: String(v[1]), email: mail, poste: String(v[7] || ''), cree: date_(v[3]), vu: date_(v[4]),
      statut: st === 'en attente' ? 'attente' : st === 'suspendu' ? 'suspendu' : 'actif', admin: estAdmin_(mail), tableaux: nb[mail] || 0 };
  });
}
function admCompte_(me, q) {
  var mail = norm_(q.email), act = String(q.act || ''), n = compte_(mail);
  if (!n) return { error: 'Compte introuvable' };
  if (mail === me.email && act === 'suspendre') return { error: 'Impossible sur votre propre compte' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = feuille_('Comptes'), v = sh.getRange(n, 1, 1, 12).getValues()[0];
    if (act === 'suspendre') {
      if (v[10] === 'en attente') return { error: 'Compte pas encore confirmé' };
      sh.getRange(n, 10, 1, 2).setValues([[(Number(v[9]) || 0) + 1, 'suspendu']]); /* ferme aussi toutes ses sessions */
      oublieMoi_(mail);
    } else if (act === 'retablir') {
      if (v[10] !== 'suspendu') return { error: 'Ce compte n’est pas suspendu' };
      sh.getRange(n, 11).setValue('actif');
    } else return { error: 'Action inconnue' };
  } finally { lock.releaseLock(); }
  journal_(me.email, 'Administration : ' + act, mail, true);
  return { ok: true };
}
function admMessages_() {
  var rows = donnees_('Messages'), out = [];
  for (var i = rows.length - 1; i >= 0 && out.length < 300; i--) {
    var m = rows[i];
    out.push({ ligne: i + 2, date: date_(m[0]), nom: String(m[1]), prenom: String(m[2]), email: String(m[3]), message: String(m[4]), statut: String(m[5]) });
  }
  return out;
}
function admMessage_(me, q) {
  var sh = feuille_('Messages'), l = Math.round(Number(q.ligne) || 0);
  if (l < 2 || l > sh.getLastRow()) return { error: 'Message introuvable' };
  sh.getRange(l, 6).setValue('Traité');
  journal_(me.email, 'Message traité', 'ligne ' + l, true);
  return { ok: true };
}
function admReglages_() {
  return { contact: reglages_().contact, admins: admins_() };
}
/* Modification des réglages : mot de passe redemandé */
function admEnregistrer_(me, q) {
  var n = compte_(me.email); if (!n) return { error: 'Compte introuvable' };
  if (bloque_(me.email)) return { error: 'Trop de tentatives. Réessayez dans 15 minutes.' };
  var v = feuille_('Comptes').getRange(n, 1, 1, 7).getValues()[0];
  if (!verifie_(String(q.password || ''), v[5], v[6])) { echec_(me.email); journal_(me.email, 'Réglages', 'mot de passe incorrect', false); return { error: 'Mot de passe incorrect' }; }
  var contact = norm_(q.contact);
  if (!mailValide_(contact)) return { error: 'Adresse de contact invalide' };
  PropertiesService.getScriptProperties().setProperty('CONTACT', contact);
  reglagesFeuille_();
  journal_(me.email, 'Réglages modifiés', 'adresse de contact', true);
  return { ok: true, reglages: admReglages_() };
}


/* =====================================================================
   Communauté : publications (texte et tableau), j'aime, commentaires,
   modèles ajoutés au site par l'administrateur (version 18)
   ===================================================================== */
var APERCU_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
/* Texte sur plusieurs lignes : retours à la ligne gardés, autres caractères de contrôle retirés */
function texteLong_(s, max) {
  return String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}
function pubVue_(r, me, aimes) {
  return { id: String(r[0]), date: date_(r[1]), auteur: String(r[3]), uid: uid_(r[2]), moi: norm_(r[2]) === me.email, texte: String(r[4]), outil: String(r[5]), titre: String(r[6]),
    tableau: !!r[7], apercu: String(r[8] || ''), aimes: Number(r[9]) || 0, aime: !!(aimes && aimes[r[0]]), coms: Number(r[10]) || 0, site: !!r[11], modif: date_(r[12]) || 0 };
}

/* ---------- Membres : identifiant public (jamais l'adresse e-mail), nom et photo ---------- */
function uid_(mail) {
  return 'm' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('membre|' + norm_(mail), poivre_())).replace(/[^A-Za-z0-9]/g, '').slice(0, 15);
}
var UID_OK = /^m[A-Za-z0-9]{15}$/;
/* Fiches publiques des membres demandés (gardées 6 heures en mémoire, effacées quand le profil change) */
function fiches_(mails) {
  var c = CacheService.getScriptCache(), out = {}, manque = [], uniq = {};
  (mails || []).forEach(function (m) { m = norm_(m); if (m) uniq[m] = 1; });
  var ks = Object.keys(uniq), got = ks.length ? c.getAll(ks.map(function (m) { return 'fiche_' + cle_(m); })) : {};
  ks.forEach(function (m) {
    var v = got['fiche_' + cle_(m)];
    if (v) { try { out[m] = JSON.parse(v); return; } catch (err) { /* relue */ } }
    manque.push(m);
  });
  if (manque.length) {
    var sh = feuille_('Comptes'), put = {};
    manque.forEach(function (m) {
      var n = compte_(m), f = { uid: uid_(m), nom: '', photo: '', poste: '', ent: '' };
      if (n) { var v = sh.getRange(n, 1, 1, 13).getValues()[0]; f.nom = String(v[1]); f.photo = String(v[8] || ''); f.poste = String(v[7] || ''); f.ent = infos_(v[12]).entreprise; }
      out[m] = f; put['fiche_' + cle_(m)] = JSON.stringify(f);
    });
    try { c.putAll(put, 21600); } catch (err) { /* trop gros pour la mémoire */ }
  }
  return out;
}
/* Fiches indexées par identifiant public, pour le navigateur */
function membresVue_(fiches) {
  var o = {};
  Object.keys(fiches).forEach(function (m) { var f = fiches[m]; o[f.uid] = { nom: f.nom, photo: f.photo, poste: f.poste, ent: f.ent || '' }; });
  return o;
}
/* Adresse correspondant à un identifiant public (table gardée 6 heures, refaite si un nouveau membre manque) */
function mailDeUid_(uid) {
  if (!UID_OK.test(uid)) return '';
  var c = CacheService.getScriptCache(), t = null;
  try { t = JSON.parse(c.get('uids20') || 'null'); } catch (err) { t = null; }
  if (!t || !t[uid]) {
    if (t && !quota_('uids', 30, 600)) return '';
    t = {};
    colonnes_('Comptes', 3, 9).forEach(function (r) { var m = norm_(r[0]); if (m && String(r[8]) !== 'en attente') t[uid_(m)] = m; });
    try { c.put('uids20', JSON.stringify(t), 21600); } catch (err) { /* trop gros pour la mémoire */ }
  }
  return t[uid] || '';
}
/* Lecture légère : toutes les colonnes sauf les aperçus (images), relus seulement pour les publications affichées */
function pubsLegeres_() {
  var a = colonnes_('Publications', 1, 8), b = colonnes_('Publications', 10, 4);
  return a.map(function (r, i) { return r.concat([''], b[i] || [0, 0, '', '']); });
}
function apercus_(lignes) {
  if (!lignes.length) return {};
  var lo = Math.min.apply(null, lignes), hi = Math.max.apply(null, lignes), out = {};
  var v = feuille_('Publications').getRange(lo, 9, hi - lo + 1, 1).getValues();
  lignes.forEach(function (n) { out[n] = String(v[n - lo][0] || ''); });
  return out;
}
function pubs_(me, q) {
  var rows = pubsLegeres_(), aimes = {}, out = [], lignes = [], mails = [], avant = Number(q.avant) || 0, n = Math.max(1, Math.min(30, Number(q.n) || 12)), un = String(q.id || '');
  var de = q.uid ? mailDeUid_(String(q.uid)) : '', par = {}, ab = abos_(), mes = suivisDe_(ab, me.email), vus = null;
  if (q.uid && !de) return { pubs: [], fin: true, membres: {}, actifs: [] };
  if (q.suivis) { vus = {}; mes.forEach(function (m) { vus[m] = 1; }); vus[me.email] = 1; }
  donnees_('Aimes').forEach(function (a) { if (norm_(a[1]) === me.email) aimes[a[0]] = 1; (par[a[0]] = par[a[0]] || []).push(norm_(a[1])); });
  var i = rows.length - 1;
  for (; i >= 0 && out.length < n; i--) {
    var r = rows[i];
    if (!r[0] || (un && String(r[0]) !== un) || (avant && date_(r[1]) >= avant) || (de && norm_(r[2]) !== de) || (vus && !vus[norm_(r[2])])) continue;
    var p = pubVue_(r, me, aimes);
    p.aimeurs = (par[r[0]] || []).slice(-3).reverse();
    mails.push(norm_(r[2])); mails = mails.concat(p.aimeurs);
    out.push(p); lignes.push(i + 2);
  }
  var fin = true;
  for (; i >= 0; i--) if (rows[i][0] && !un && (!avant || date_(rows[i][1]) < avant) && (!de || norm_(rows[i][2]) === de) && (!vus || vus[norm_(rows[i][2])])) { fin = false; break; }
  var ap = apercus_(lignes);
  /* Membres les plus actifs ces 30 derniers jours (première page seulement) */
  var actifs = [];
  if (!avant && !un && !de && !vus) {
    var nb = {}, lim = Date.now() - 30 * JOUR;
    rows.forEach(function (r) { if (r[0] && date_(r[1]) >= lim) { var m = norm_(r[2]); nb[m] = (nb[m] || 0) + 1; } });
    actifs = Object.keys(nb).sort(function (a, b) { return nb[b] - nb[a]; }).slice(0, 5);
    mails = mails.concat(actifs);
  }
  var f = fiches_(mails.concat(mes));
  out.forEach(function (p, k) { p.apercu = ap[lignes[k]] || ''; p.aimeurs = p.aimeurs.map(function (m) { return f[m] ? f[m].uid : ''; }).filter(String); });
  return { pubs: out, fin: fin, admin: estAdmin_(me.email), moi: uid_(me.email), membres: membresVue_(f), actifs: actifs.map(function (m) { return f[m].uid; }),
    suivis: mes.map(function (m) { return f[m] ? f[m].uid : ''; }).filter(String) };
}
/* Personnes qui aiment une publication */
function aimeurs_(me, q) {
  var id = String(q.id || ''), mails = [];
  donnees_('Aimes').forEach(function (a) { if (String(a[0]) === id && mails.length < 500) mails.push(norm_(a[1])); });
  mails.reverse();
  var f = fiches_(mails);
  return { membres: mails.map(function (m) { return { uid: f[m].uid, nom: f[m].nom, photo: f[m].photo, poste: f[m].poste }; }) };
}
/* Profil public d'un membre : nom, titre, photo, couverture, présentation, parcours, date d'arrivée et chiffres (jamais l'adresse e-mail) */
function membre_(me, q) {
  var uid = String(q.uid || ''), mail = mailDeUid_(uid), n = mail ? compte_(mail) : 0;
  if (!n) return { error: 'Membre introuvable' };
  var v = feuille_('Comptes').getRange(n, 1, 1, 14).getValues()[0];
  if (String(v[10]) === 'en attente') return { error: 'Membre introuvable' };
  var pubs = 0, tableaux = 0, aimes = 0, coms = 0;
  pubsLegeres_().forEach(function (r) { if (r[0] && norm_(r[2]) === mail) { pubs++; if (r[7]) tableaux++; aimes += Number(r[9]) || 0; coms += Number(r[10]) || 0; } });
  var ab = abos_();
  return { membre: { uid: uid, nom: String(v[1]), poste: String(v[7] || ''), photo: String(v[8] || ''), depuis: date_(v[3]), moi: mail === me.email, infos: infos_(v[12]), couverture: couv_(v[13]),
      suivi: ab.some(function (a) { return a[1] === me.email && a[2] === mail; }) },
    chiffres: { publications: pubs, tableaux: tableaux, aimes: aimes, commentaires: coms, abonnes: abonnesDe_(ab, mail).length, abonnements: suivisDe_(ab, mail).length } };
}
function publier_(me, q) {
  var texte = texteLong_(q.texte, 3000), t = q.tableau, outil = '', titre = '', data = '', apercu = '';
  if (t != null) {
    if (typeof t !== 'object' || Array.isArray(t)) return { error: 'Tableau illisible' };
    outil = String(t.tool || '');
    if (!OUTIL_OK.test(outil)) return { error: 'Outil inconnu' };
    titre = texte_(t.name, 120) || 'Tableau';
    data = String(t.data || '');
    if (!data || data.length > TAILLE_MAX) return { error: 'Tableau trop lourd (5 Mo maximum) : réduisez les images' };
    try { if (typeof JSON.parse(data) !== 'object') throw new Error(); } catch (err) { return { error: 'Tableau illisible' }; }
    apercu = String(t.apercu || '');
    if (apercu && !(APERCU_OK.test(apercu) && apercu.length <= 45000)) apercu = '';
  }
  if (!texte && !data) return { error: 'Publication vide' };
  if (!quota_('pub_' + cle_(me.email), 20, 3600)) return { error: 'Trop de publications, réessayez plus tard' };
  var id = 'p' + Utilities.getUuid().replace(/-/g, '').slice(0, 20), now = new Date(), fichier = '';
  if (data) fichier = dossier_().createFile('publication-' + id + '.json', data, MimeType.PLAIN_TEXT).getId();
  var row = [id, now, me.email, txt_(me.name), txt_(texte), outil, txt_(titre), fichier, apercu, 0, 0, ''];
  feuille_('Publications').appendRow(row);
  journal_(me.email, 'Publication', id, true);
  var pub = pubVue_(row, me, {});
  pub.aimeurs = [];
  return { pub: pub, membres: membresVue_(fiches_([me.email])) };
}
function pubLigne_(id) { return /^p[\w]{4,40}$/.test(id) ? ligne_('Publications', 1, id) : 0; }
function pubSuppr_(me, q) {
  var id = String(q.id || ''), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = pubLigne_(id);
    if (!n) return { ok: true };
    var sh = feuille_('Publications'), v = sh.getRange(n, 1, 1, 12).getValues()[0], admin = estAdmin_(me.email);
    if (norm_(v[2]) !== me.email && !admin) return { error: 'Action non autorisée' };
    if (v[7]) { try { DriveApp.getFileById(String(v[7])).setTrashed(true); } catch (err) { /* fichier déjà supprimé */ } }
    CacheService.getScriptCache().remove('pubtab_' + cle_(id));
    sh.deleteRow(n);
    ['Aimes', 'Commentaires'].forEach(function (o) {
      var col = o === 'Aimes' ? 0 : 1, f = feuille_(o), rows = donnees_(o);
      for (var i = rows.length - 1; i >= 0; i--) if (String(rows[i][col]) === id) f.deleteRow(i + 2);
    });
    journal_(me.email, admin && norm_(v[2]) !== me.email ? 'Publication retirée (administration)' : 'Publication supprimée', id, true);
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('modeles18');
  return { ok: true };
}
function aimer_(me, q) {
  if (!quota_('aime_' + cle_(me.email), 120, 3600)) return { error: 'Trop d’actions, réessayez plus tard' };
  var id = String(q.id || ''), lock = LockService.getScriptLock(), res, auteur = '', titre = ''; lock.waitLock(20000);
  try {
    var n = pubLigne_(id);
    if (!n) return { error: 'Publication introuvable' };
    var p = feuille_('Publications'), v = p.getRange(n, 1, 1, 12).getValues()[0], sh = feuille_('Aimes'), rows = donnees_('Aimes'), idx = -1, nb = Number(v[9]) || 0;
    for (var i = 0; i < rows.length; i++) if (String(rows[i][0]) === id && norm_(rows[i][1]) === me.email) { idx = i; break; }
    if (idx >= 0) { sh.deleteRow(idx + 2); nb = Math.max(0, nb - 1); res = { aimes: nb, aime: false }; }
    else { sh.appendRow([id, me.email, new Date()]); nb++; res = { aimes: nb, aime: true }; auteur = norm_(v[2]); titre = String(v[6] || v[4] || '').slice(0, 80); }
    p.getRange(n, 10).setValue(nb);
  } finally { lock.releaseLock(); }
  /* Une seule notification par jour pour le même j'aime (pas de pluie de notifications en cliquant plusieurs fois) */
  if (auteur && auteur !== me.email) {
    var c = CacheService.getScriptCache(), k = 'notifaime_' + cle_(me.email + '|' + id);
    if (!c.get(k)) { c.put(k, '1', 86400); notifier_(auteur, me.name, 'aime', id, titre); }
  }
  return res;
}
function commenter_(me, q) {
  var id = String(q.id || ''), t = texteLong_(q.texte, 1000);
  if (!t) return { error: 'Commentaire vide' };
  if (!quota_('com_' + cle_(me.email), 60, 3600)) return { error: 'Trop de commentaires, réessayez plus tard' };
  var lock = LockService.getScriptLock(), row, auteur, titre, nb; lock.waitLock(20000);
  try {
    var n = pubLigne_(id);
    if (!n) return { error: 'Publication introuvable' };
    var p = feuille_('Publications'), v = p.getRange(n, 1, 1, 12).getValues()[0];
    row = ['c' + Utilities.getUuid().replace(/-/g, '').slice(0, 20), id, new Date(), me.email, txt_(me.name), txt_(t)];
    feuille_('Commentaires').appendRow(row);
    nb = (Number(v[10]) || 0) + 1;
    p.getRange(n, 11).setValue(nb);
    auteur = norm_(v[2]); titre = String(v[6] || v[4] || '').slice(0, 80);
  } finally { lock.releaseLock(); }
  if (auteur !== me.email) notifier_(auteur, me.name, 'commente', id, titre);
  return { com: comVue_(row, me), coms: nb, membres: membresVue_(fiches_([me.email])) };
}
function comVue_(r, me) { return { id: String(r[0]), date: date_(r[2]), nom: String(r[4]), uid: uid_(r[3]), texte: String(r[5]), moi: norm_(r[3]) === me.email }; }
function commentaires_(me, q) {
  var id = String(q.id || ''), out = [], mails = [];
  donnees_('Commentaires').forEach(function (r) { if (String(r[1]) === id && out.length < 300) { out.push(comVue_(r, me)); mails.push(norm_(r[3])); } });
  return { coms: out, admin: estAdmin_(me.email), membres: membresVue_(fiches_(mails)) };
}
function comSuppr_(me, q) {
  var cid = String(q.cid || ''), lock = LockService.getScriptLock(), nb = 0; lock.waitLock(20000);
  try {
    var sh = feuille_('Commentaires'), rows = donnees_('Commentaires'), i;
    for (i = 0; i < rows.length; i++) if (String(rows[i][0]) === cid) break;
    if (i >= rows.length) return { ok: true };
    if (norm_(rows[i][3]) !== me.email && !estAdmin_(me.email)) return { error: 'Action non autorisée' };
    var id = String(rows[i][1]);
    sh.deleteRow(i + 2);
    var n = pubLigne_(id);
    if (n) { var p = feuille_('Publications'); nb = Math.max(0, (Number(p.getRange(n, 11).getValue()) || 0) - 1); p.getRange(n, 11).setValue(nb); }
  } finally { lock.releaseLock(); }
  return { ok: true, coms: nb };
}
/* Tableau d'une publication : gardé 10 minutes en mémoire (sans relire Google Drive à chaque clic) */
function pubTableau_(me, q) {
  var id = String(q.id || ''), c = CacheService.getScriptCache(), ck = 'pubtab_' + cle_(id), mis = c.get(ck);
  if (mis) { try { return JSON.parse(mis); } catch (err) { /* relu ci-dessous */ } }
  var n = pubLigne_(id);
  if (!n) return { error: 'Publication introuvable' };
  var v = feuille_('Publications').getRange(n, 1, 1, 12).getValues()[0];
  if (!v[7]) return { error: 'Pas de tableau dans cette publication' };
  var out = { data: DriveApp.getFileById(String(v[7])).getBlob().getDataAsString('UTF-8'), outil: String(v[5]), titre: String(v[6]), auteur: String(v[3]) };
  var t = JSON.stringify(out);
  if (t.length < 90000) { try { c.put(ck, t, 600); } catch (err) { /* trop lourd pour la mémoire : relu à chaque fois */ } }
  return out;
}
/* Administration : ajouter un tableau de la communauté au site (modèle proposé à tous) ou l'en retirer */
function pubSite_(me, q) {
  if (!estAdmin_(me.email)) { journal_(me.email, 'Administration', 'accès refusé', false); return { error: 'Accès refusé' }; }
  var n = pubLigne_(String(q.id || ''));
  if (!n) return { error: 'Publication introuvable' };
  var p = feuille_('Publications'), v = p.getRange(n, 1, 1, 12).getValues()[0], on = !!q.site;
  if (on && !v[7]) return { error: 'Pas de tableau dans cette publication' };
  p.getRange(n, 12).setValue(on ? 'oui' : '');
  CacheService.getScriptCache().remove('modeles18');
  journal_(me.email, on ? 'Modèle ajouté au site' : 'Modèle retiré du site', String(v[0]), true);
  if (on && norm_(v[2]) !== me.email) notifier_(norm_(v[2]), me.name, 'site', String(v[0]), String(v[6] || ''));
  return { site: on };
}
/* Modèles de la communauté ajoutés au site : proposés à tous dans le menu */
function modeles_() {
  var c = CacheService.getScriptCache(), v = c.get('modeles18');
  if (v) { try { return JSON.parse(v); } catch (err) { /* relu */ } }
  var out = [], lignes = [];
  pubsLegeres_().forEach(function (r, i) { if (r[0] && r[11] && r[7]) { out.push({ id: String(r[0]), outil: String(r[5]), titre: String(r[6]), auteur: String(r[3]), apercu: '' }); lignes.push(i + 2); } });
  var ap = apercus_(lignes);
  out.forEach(function (m, k) { m.apercu = ap[lignes[k]] || ''; });
  try { c.put('modeles18', JSON.stringify(out), 3600); } catch (err) { /* trop gros pour le cache */ }
  return out;
}


/* =====================================================================
   Arrière-plans du site choisis par l'administrateur (version 20)
   Deux séries : page d'accueil (« accueil ») et espace connecté (« espace »).
   Photos rangées dans Google Drive, partagées en lecture (« tous les utilisateurs disposant du lien »)
   pour être affichées directement ; liste dans la propriété du script FONDS.
   ===================================================================== */
var FOND_ZONES = ['accueil', 'espace'];
var FOND_MAX = 8;                       /* photos par série */
var FOND_TAILLE = 2 * 1024 * 1024;      /* 2 Mo par photo (texte base64) */
var FOND_OK = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
function fondsLire_() {
  var t = null;
  try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('FONDS') || 'null'); } catch (err) { t = null; }
  if (!t || typeof t !== 'object') t = {};
  var o = { v: Number(t.v) || 0 };
  FOND_ZONES.forEach(function (z) { o[z] = Array.isArray(t[z]) ? t[z].filter(function (f) { return f && /^[a-z0-9]{12}$/.test(f.id); }) : []; });
  return o;
}
function fondsEcrire_(o) {
  o.v = Date.now();
  PropertiesService.getScriptProperties().setProperty('FONDS', JSON.stringify(o));
  CacheService.getScriptCache().remove('fonds20');
}
/* Liste publique (pas de session) : ce que voient la page d'accueil et l'espace connecté */
function fonds_() {
  var c = CacheService.getScriptCache(), v = c.get('fonds20');
  if (v) { try { return JSON.parse(v); } catch (err) { /* relue */ } }
  var o = fondsLire_(), out = { v: o.v };
  FOND_ZONES.forEach(function (z) { out[z] = o[z].map(function (f) { return { id: f.id, url: f.url || '' }; }); });
  c.put('fonds20', JSON.stringify(out), 21600);
  return out;
}
/* Photo elle-même (si le partage par lien n'est pas possible sur ce compte Google) */
function fond_(q) {
  var id = String(q.fid || '');
  if (!/^[a-z0-9]{12}$/.test(id)) return { error: 'Photo introuvable' };
  if (!quota_('fond', 600, 600)) return { error: 'Trop de demandes, réessayez dans quelques minutes' };
  var o = fondsLire_(), f = null;
  FOND_ZONES.forEach(function (z) { o[z].forEach(function (x) { if (x.id === id) f = x; }); });
  if (!f) return { error: 'Photo introuvable' };
  var b = DriveApp.getFileById(f.file).getBlob();
  return { data: 'data:' + f.mime + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}
function dossierFonds_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('DOSSIER_FONDS');
  if (id) { try { return DriveApp.getFolderById(id); } catch (err) { /* recréé ci-dessous */ } }
  var f = DriveApp.createFolder(DOSSIER_FONDS);
  props.setProperty('DOSSIER_FONDS', f.getId());
  return f;
}
function zoneFond_(z) { z = String(z || ''); return FOND_ZONES.indexOf(z) >= 0 ? z : ''; }
/* Ajout d'une photo : JPEG ou WebP seulement, vérifié octet par octet (pas de fichier déguisé) */
function fondAjout_(me, q) {
  var z = zoneFond_(q.zone), data = String(q.data || '');
  if (!z) return { error: 'Série inconnue' };
  if (data.length > FOND_TAILLE || !FOND_OK.test(data)) return { error: 'Photo trop lourde ou format non pris en charge (JPEG ou WebP)' };
  if (!quota_('fondajout_' + cle_(me.email), 40, 3600)) return { error: 'Trop d’envois, réessayez plus tard' };
  var mime = data.slice(5, data.indexOf(';')), bytes = Utilities.base64Decode(data.slice(data.indexOf(',') + 1));
  var u = function (i) { return (bytes[i] + 256) % 256; };
  var jpeg = bytes.length > 3 && u(0) === 0xFF && u(1) === 0xD8 && u(2) === 0xFF;
  var webp = bytes.length > 12 && String.fromCharCode(u(0), u(1), u(2), u(3)) === 'RIFF' && String.fromCharCode(u(8), u(9), u(10), u(11)) === 'WEBP';
  if (!(mime === 'image/jpeg' ? jpeg : webp)) return { error: 'Photo illisible' };
  var lock = LockService.getScriptLock(), f; lock.waitLock(20000);
  try {
    var o = fondsLire_();
    if (o[z].length >= FOND_MAX) return { error: 'Huit photos au plus par série' };
    var id = Utilities.getUuid().replace(/-/g, '').slice(0, 12).toLowerCase();
    var file = dossierFonds_().createFile(Utilities.newBlob(bytes, mime, 'fond-' + z + '-' + id + (mime === 'image/jpeg' ? '.jpg' : '.webp')));
    var url = '';
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); url = 'https://lh3.googleusercontent.com/d/' + file.getId(); } catch (err) { /* lien public refusé : photo envoyée par le serveur */ }
    f = { id: id, file: file.getId(), url: url, mime: mime };
    o[z].push(f);
    fondsEcrire_(o);
  } finally { lock.releaseLock(); }
  journal_(me.email, 'Arrière-plan ajouté', z, true);
  return { fonds: fonds_() };
}
function fondSuppr_(me, q) {
  var z = zoneFond_(q.zone), id = String(q.fid || '');
  if (!z) return { error: 'Série inconnue' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var o = fondsLire_();
    o[z] = o[z].filter(function (f) {
      if (f.id !== id) return true;
      try { DriveApp.getFileById(f.file).setTrashed(true); } catch (err) { /* déjà supprimée */ }
      return false;
    });
    fondsEcrire_(o);
  } finally { lock.releaseLock(); }
  journal_(me.email, 'Arrière-plan retiré', z, true);
  return { fonds: fonds_() };
}
function fondOrdre_(me, q) {
  var z = zoneFond_(q.zone), ids = Array.isArray(q.ids) ? q.ids.map(String) : [];
  if (!z) return { error: 'Série inconnue' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var o = fondsLire_(), rang = {};
    ids.forEach(function (id, i) { rang[id] = i; });
    o[z].sort(function (a, b) { return (rang[a.id] == null ? 99 : rang[a.id]) - (rang[b.id] == null ? 99 : rang[b.id]); });
    fondsEcrire_(o);
  } finally { lock.releaseLock(); }
  return { fonds: fonds_() };
}
/* Retour aux photos d'origine du site pour une série */
function fondDefaut_(me, q) {
  var z = zoneFond_(q.zone);
  if (!z) return { error: 'Série inconnue' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var o = fondsLire_();
    o[z].forEach(function (f) { try { DriveApp.getFileById(f.file).setTrashed(true); } catch (err) { /* déjà supprimée */ } });
    o[z] = [];
    fondsEcrire_(o);
  } finally { lock.releaseLock(); }
  journal_(me.email, 'Arrière-plans d’origine', z, true);
  return { fonds: fonds_() };
}


/* =====================================================================
   Abonnements (version 23) : suivre un membre, ses abonnés et ses abonnements
   ===================================================================== */
/* Lignes [date, abonné, suivi] (adresses en minuscules), onglet créé au besoin */
function abos_() {
  var sh = onglet_(SpreadsheetApp.getActiveSpreadsheet(), 'Abonnements', false), n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, 3).getValues().map(function (r) { return [r[0], norm_(r[1]), norm_(r[2])]; }).filter(function (r) { return r[1] && r[2]; }) : [];
}
function suivisDe_(ab, mail) { var o = []; ab.forEach(function (a) { if (a[1] === mail && o.indexOf(a[2]) < 0) o.push(a[2]); }); return o; }
function abonnesDe_(ab, mail) { var o = []; ab.forEach(function (a) { if (a[2] === mail && o.indexOf(a[1]) < 0) o.push(a[1]); }); return o; }
function suivre_(me, q) {
  var mail = mailDeUid_(String(q.uid || ''));
  if (!mail || !compte_(mail)) return { error: 'Membre introuvable' };
  if (mail === me.email) return { error: 'Vous ne pouvez pas vous suivre vous-même' };
  if (!quota_('suit_' + cle_(me.email), 150, 3600)) return { error: 'Trop d’actions, réessayez plus tard' };
  var veut = q.suivre !== false, lock = LockService.getScriptLock(), neuf = false; lock.waitLock(20000);
  try {
    var sh = onglet_(SpreadsheetApp.getActiveSpreadsheet(), 'Abonnements', false), ab = abos_();
    for (var i = ab.length - 1; i >= 0; i--) if (ab[i][1] === me.email && ab[i][2] === mail && !veut) sh.deleteRow(i + 2);
    if (veut && !ab.some(function (a) { return a[1] === me.email && a[2] === mail; })) { sh.appendRow([new Date(), me.email, mail]); neuf = true; }
  } finally { lock.releaseLock(); }
  /* « X vous suit » : une seule notification par jour pour la même personne */
  if (neuf) {
    var c = CacheService.getScriptCache(), k = 'notifsuit_' + cle_(me.email + '|' + mail);
    if (!c.get(k)) { c.put(k, '1', 86400); notifier_(mail, me.name, 'suit', uid_(me.email), ''); }
  }
  return { suivi: veut, abonnes: abonnesDe_(abos_(), mail).length };
}
/* Abonnés (ou abonnements) d'un membre, les plus récents d'abord, jamais les adresses */
function abonnes_(me, q) {
  var mail = mailDeUid_(String(q.uid || ''));
  if (!mail) return { error: 'Membre introuvable' };
  var ab = abos_(), l = (q.liste === 'abonnements' ? suivisDe_(ab, mail) : abonnesDe_(ab, mail)).reverse().slice(0, 300), mes = suivisDe_(ab, me.email);
  var f = fiches_(l);
  return { membres: l.filter(function (m) { return f[m] && f[m].nom; }).map(function (m) {
    return { uid: f[m].uid, nom: f[m].nom, photo: f[m].photo, poste: f[m].poste, ent: f[m].ent || '', suivi: mes.indexOf(m) >= 0, moi: m === me.email };
  }) };
}

/* =====================================================================
   Modifier une publication (version 23) : texte et tableau, par son auteur seulement
   ===================================================================== */
function pubModif_(me, q) {
  var id = String(q.id || ''), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = pubLigne_(id);
    if (!n) return { error: 'Publication introuvable' };
    var sh = feuille_('Publications'), v = sh.getRange(n, 1, 1, 13).getValues()[0];
    if (norm_(v[2]) !== me.email) return { error: 'Action non autorisée' };
    if (!quota_('pubmod_' + cle_(me.email), 60, 3600)) return { error: 'Trop de modifications, réessayez plus tard' };
    var texte = q.texte != null ? texteLong_(q.texte, 3000) : String(v[4] || '').replace(/^'/, ''), t = q.tableau;
    if (t != null) {
      if (!v[7]) return { error: 'Pas de tableau dans cette publication' };
      if (typeof t !== 'object' || Array.isArray(t)) return { error: 'Tableau illisible' };
      var outil = String(t.tool || ''), data = String(t.data || ''), apercu = String(t.apercu || '');
      if (!OUTIL_OK.test(outil)) return { error: 'Outil inconnu' };
      if (!data || data.length > TAILLE_MAX) return { error: 'Tableau trop lourd (5 Mo maximum) : réduisez les images' };
      try { if (typeof JSON.parse(data) !== 'object') throw new Error(); } catch (err) { return { error: 'Tableau illisible' }; }
      if (apercu && !(APERCU_OK.test(apercu) && apercu.length <= 45000)) apercu = '';
      DriveApp.getFileById(String(v[7])).setContent(data);
      CacheService.getScriptCache().remove('pubtab_' + cle_(id));
      sh.getRange(n, 6, 1, 2).setValues([[outil, txt_(texte_(t.name, 120) || String(v[6]) || 'Tableau')]]);
      if (apercu) sh.getRange(n, 9).setValue(apercu);
    }
    if (!texte && !v[7]) return { error: 'Publication vide' };
    if (!sh.getRange(1, 13).getValue()) sh.getRange(1, 13).setValue('Modifiée le').setFontWeight('bold').setBackground('#360617').setFontColor('#FFFFFF');
    sh.getRange(n, 5).setValue(txt_(texte));
    sh.getRange(n, 13).setValue(new Date());
    journal_(me.email, 'Publication modifiée', id, true);
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('modeles18');
  var r = sh.getRange(n, 1, 1, 13).getValues()[0], aimes = {};
  donnees_('Aimes').forEach(function (a) { if (String(a[0]) === id && norm_(a[1]) === me.email) aimes[id] = 1; });
  var pub = pubVue_(r, me, aimes);
  pub.aimeurs = [];
  return { pub: pub };
}
