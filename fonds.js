/* Arrière-plans du site choisis par l'administrateur : une série pour la page d'accueil, une pour l'espace connecté.
   Sans photo choisie, les photos d'origine du site restent affichées. */
(function (AL) {
  'use strict';
  const KEY = 'al-fonds', ZONES = { accueil: '#lp-photo', espace: '.al-bg' }, URL_OK = /^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]{10,120}$/, ID_OK = /^[a-z0-9]{12}$/;
  let L = null, at = 0;
  const DATA = {};   /* photos reçues du serveur quand le lien public ne s'affiche pas */
  try { L = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { L = null; }
  function propre(o) {
    const out = { v: Number(o && o.v) || 0 };
    Object.keys(ZONES).forEach(function (z) { out[z] = (o && Array.isArray(o[z]) ? o[z] : []).filter(function (f) { return f && ID_OK.test(f.id); }).slice(0, 8).map(function (f) { return { id: f.id, url: URL_OK.test(f.url || '') ? f.url : '' }; }); });
    return out;
  }
  /* Appel public (sans session) : liste des photos */
  function appel(body) {
    if (!AL.cloud || !AL.cloud.url) return Promise.reject(new Error('indisponible'));
    return fetch(AL.cloud.url(),
      { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.json(); });
  }
  function source(f) {
    if (DATA[f.id]) return Promise.resolve(DATA[f.id]);
    return new Promise(function (ok) {
      if (!f.url) { ok(''); return; }
      const im = new Image(); im.referrerPolicy = 'no-referrer';
      im.onload = function () { ok(f.url); }; im.onerror = function () { ok(''); };
      im.src = f.url;
    }).then(function (u) {
      if (u) return u;
      return appel({ action: 'fond', fid: f.id }).then(function (r) { const d = r && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(r.data || '') ? r.data : ''; if (d) DATA[f.id] = d; return d; }, function () { return ''; });
    });
  }
  /* Remplace les diapositives d'une série (ou remet celles d'origine) */
  function appliquer(z) {
    const box = document.querySelector(ZONES[z]); if (!box) return;
    const l = (L && L[z]) || [], tag = z === 'accueil' ? 'i' : 'div', cls = z === 'accueil' ? '' : 'bg-slide';
    const cle = l.map(function (f) { return f.id; }).join(',');
    if (box.dataset.fonds === cle) return;
    box.dataset.fonds = cle;
    if (!l.length) {
      box.innerHTML = [0, 1, 2, 3].map(function (i) { return '<' + tag + (cls || i === 0 ? ' class="' + [cls, i === 0 ? 'on' : ''].join(' ').trim() + '"' : '') + '></' + tag + '>'; }).join('');
      return;
    }
    Promise.all(l.map(source)).then(function (srcs) {
      if (box.dataset.fonds !== cle) return;
      const ok = srcs.filter(Boolean);
      if (!ok.length) return;
      box.innerHTML = '';
      ok.forEach(function (u, i) {
        const d = document.createElement(tag);
        if (cls) d.className = cls;
        if (i === 0) d.classList.add('on');
        d.style.backgroundImage = 'url("' + u.replace(/"/g, '') + '")';
        box.appendChild(d);
      });
    });
  }
  function tout() { Object.keys(ZONES).forEach(appliquer); }
  function maj(o) {
    L = propre(o); at = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { /* stockage plein */ }
    tout();
    window.dispatchEvent(new CustomEvent('al:fonds'));
  }
  function charger(force) {
    if (!force && Date.now() - at < 10 * 60 * 1000) return Promise.resolve(L);
    at = Date.now();
    return appel({ action: 'fonds' }).then(function (r) { if (r && !r.error) maj(r); return L; }, function () { return L; });
  }
  /* Photo que l'on vient d'envoyer : gardée telle quelle, sans attendre son lien public */
  function retenir(id, d) { if (ID_OK.test(id) && /^data:image\/(jpeg|webp);base64,/.test(d || '')) DATA[id] = d; }
  AL.Fonds = { liste: function () { return L || propre(null); }, maj: maj, charger: charger, appliquer: tout, source: source, retenir: retenir };
  document.addEventListener('DOMContentLoaded', function () { tout(); setTimeout(function () { charger(true); }, 1500); });
})(window.AL = window.AL || {});
