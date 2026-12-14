/* Atelier BMH — page « Nouveau mot de passe » ouverte depuis l'e-mail (serveur Node.js de Vercel)
   Si ce serveur ne répond pas, le nouveau mot de passe part par le serveur Google Apps Script.
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function () {
  'use strict';
  var GAS = 'https://script.google.com/macros/s/AKfycbxRV-AxDTujkkOq8XBtSmvAk8-DuLKB6WWKHvAwbXh-v4PuqON36N8W2_n11fnewZ3U/exec';
  var INDISPO = 'Service momentanément indisponible, réessayez dans un instant';
  var f = document.getElementById('f'); if (!f) return;
  var m = document.getElementById('m'), b = document.getElementById('b'), J = f.getAttribute('data-j') || '', site = f.getAttribute('data-site') || '';
  function regles(p) { return p.length >= 8 && p.length <= 128 && /\p{Lu}/u.test(p) && /\p{Ll}/u.test(p) && /\p{Nd}/u.test(p) && /[^\p{L}\p{Nd}]/u.test(p); }
  function poste(u, corps) {
    var ctl = window.AbortController ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : 0;
    return fetch(u, { method: 'POST', body: corps, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error(INDISPO); return r.json(); }, function (e) { clearTimeout(t); throw e; })
      .then(function (res) { if (!res || typeof res !== 'object' || res.indisponible) throw new Error(INDISPO); return res; });
  }
  function fini() {
    var k = document.getElementById('k'), h = document.createElement('h1'), p = document.createElement('p');
    h.textContent = 'Mot de passe modifié'; p.className = 'ok'; p.textContent = 'Vous pouvez vous connecter sur Atelier BMH avec votre nouveau mot de passe.';
    k.textContent = ''; k.appendChild(h); k.appendChild(p);
    if (/^https:\/\/[^\s"'<>]+$/.test(site)) { var a = document.createElement('a'); a.className = 'bt'; a.href = site + '/#/connexion'; a.textContent = 'Ouvrir Atelier BMH'; k.appendChild(a); }
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = document.getElementById('p1').value, c = document.getElementById('p2').value;
    if (!regles(a)) { m.textContent = '8 caractères minimum, avec une majuscule, une minuscule, un chiffre et un caractère spécial'; return; }
    if (a !== c) { m.textContent = 'Les deux mots de passe sont différents'; return; }
    b.disabled = true; m.textContent = '';
    var corps = JSON.stringify({ action: 'reinit', jeton: J, password: a });
    poste('/api/compte', corps).catch(function () { return poste(GAS, corps); }).then(function (r) {
      if (r && r.ok) { fini(); return; }
      b.disabled = false; m.textContent = r && typeof r.error === 'string' && r.error.length < 160 ? r.error : INDISPO;
    }, function () { b.disabled = false; m.textContent = INDISPO; });
  });
})();
