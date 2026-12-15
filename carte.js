/* Atelier BMH — carte des utilisateurs (administration)
   Villes d'où les comptes se connectent (position approximative fournie par l'hébergeur d'après l'adresse IP,
   jamais l'adresse elle-même) et comptes connectés en ce moment. Fond de carte : monde.js (projection Equal Earth).
   Zoom à la molette, au pincement, au double-clic ou par les boutons ; déplacement en faisant glisser.
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const nb = function (n) { return Number(n || 0).toLocaleString('fr-FR'); };
  const KMIN = 1, KMAX = 28;
  const TEINTES = [[1, '#F5E6EA'], [2, '#EDCFD7'], [5, '#E0AEBB'], [15, '#CD8A9C'], [50, '#B4627A']];
  const ROND = '#7A1230', VERT = '#15803D';
  let noms = null;
  try { noms = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) { noms = null; }

  /* projection Equal Earth, identique à celle du fond de carte */
  function projette(M, lon, lat) {
    const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, Mq = Math.sqrt(3) / 2;
    const l0 = lon * Math.PI / 180, p0 = Math.max(-89.9, Math.min(89.9, lat)) * Math.PI / 180;
    const l = Math.asin(Mq * Math.sin(p0)), l2 = l * l, l6 = l2 * l2 * l2;
    const x = l0 * Math.cos(l) / (Mq * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2))), y = l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2));
    return [M.tx + M.k * x, M.ty - M.k * y];
  }
  function teinte(n) { let c = '#E8E2DB'; TEINTES.forEach(function (t) { if (n >= t[0]) c = t[1]; }); return c; }
  function drapeau(code, s) {
    const i = AL.ICONS && AL.ICONS['flag' + code];
    if (!i) return '<span class="cm-fl vide" style="width:' + s + 'px;height:' + Math.round(s * 0.75) + 'px"></span>';
    return '<svg class="cm-fl" viewBox="4 11 56 42" width="' + s + '" height="' + Math.round(s * 0.75) + '" aria-hidden="true">' + i.svg + '</svg>';
  }
  function depuis(t) {
    if (!t) return '';
    const m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return 'à l’instant';
    if (m < 60) return 'il y a ' + m + ' min';
    const h = Math.round(m / 60); if (h < 24) return 'il y a ' + h + ' h';
    const j = Math.round(h / 24); return j < 31 ? 'il y a ' + j + ' j' : 'le ' + new Date(t).toLocaleDateString('fr-FR');
  }
  function el(tag, attrs) { const e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }

  function monter(hote, donnees) {
    const M = AL.MONDE; if (!M || !hote) return null;
    const S = { k: 1, tx: 0, ty: 0, mode: 'tous', anim: 0, ptrs: new Map(), lieux: [], pays: {}, sel: -1 };
    hote.innerHTML = '<div class="cm">' +
      '<div class="cm-map" tabindex="0">' +
        '<svg class="cm-svg" viewBox="0 0 ' + M.w + ' ' + M.h + '" preserveAspectRatio="xMidYMid meet" role="img">' +
          '<defs><linearGradient id="cmMer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEF3F8"/><stop offset="1" stop-color="#E2EAF2"/></linearGradient>' +
          '<filter id="cmOmbre" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#360617" flood-opacity=".28"/></filter></defs>' +
          '<g class="cm-z"><path class="cm-mer" d="' + M.sphere + '" fill="url(#cmMer)"/><path class="cm-grat" d="' + M.grat + '"/><g class="cm-pays"></g></g>' +
          '<g class="cm-pts"></g><g class="cm-lbl"></g></svg>' +
        '<div class="cm-mode" role="group" aria-label="Affichage"><button type="button" data-m="tous" class="on">Tous les comptes</button><button type="button" data-m="ligne"><i class="cm-pulse"></i><span>En ligne</span><b>0</b></button></div>' +
        '<div class="cm-zm"><button type="button" data-z="1" aria-label="Zoom avant" title="Zoom avant">' + AL.ui('plus', 16) + '</button><button type="button" data-z="-1" aria-label="Zoom arrière" title="Zoom arrière">' + AL.ui('minus', 16) + '</button><button type="button" data-z="0" aria-label="Recentrer" title="Recentrer">' + AL.ui('fit', 16) + '</button></div>' +
        '<div class="cm-leg"></div><div class="cm-tip" hidden></div>' +
      '</div>' +
      '<aside class="cm-side"><div class="cm-chf"></div><h4>Principales villes</h4><ol class="cm-top"></ol></aside></div>';
    const map = hote.querySelector('.cm-map'), svg = map.querySelector('svg'), gz = svg.querySelector('.cm-z'), gp = svg.querySelector('.cm-pays'), gpt = svg.querySelector('.cm-pts'), glb = svg.querySelector('.cm-lbl');
    const tip = map.querySelector('.cm-tip'), leg = map.querySelector('.cm-leg'), side = hote.querySelector('.cm-side');
    /* pays : tracés une fois, couleur selon le nombre de comptes */
    const frag = document.createDocumentFragment();
    M.pays.forEach(function (p, i) { frag.appendChild(el('path', { d: p.d, 'data-i': i, class: 'cm-p' })); });
    gp.appendChild(frag);
    const chemins = gp.children;
    /* dans quel pays tombe un point (Somaliland, Kosovo… compris) */
    let ctx = null; const P2 = [];
    function paysDe(x, y) {
      try { ctx = ctx || document.createElement('canvas').getContext('2d'); } catch (e) { ctx = null; }
      for (let i = 0; i < M.pays.length; i++) {
        const b = M.pays[i].b; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        if (!ctx || typeof Path2D === 'undefined') return i;
        P2[i] = P2[i] || new Path2D(M.pays[i].d);
        if (ctx.isPointInPath(P2[i], x, y)) return i;
      }
      return -1;
    }
    function nomPays(code) { if (!code) return ''; const i = M.pays.findIndex(function (p) { return p.c === code; }); if (i >= 0) return M.pays[i].n; try { return noms ? noms.of(code) : code; } catch (e) { return code; } }

    /* ---------- données ---------- */
    function charger(d) {
      d = d || {};
      const L = (Array.isArray(d.lieux) ? d.lieux : []).map(function (q) {
        const o = { ville: String(q.ville || ''), code: String(q.pays || ''), n: Number(q.comptes) || 0, l: Number(q.enLigne) || 0, vu: Number(q.vu) || 0, x: 0, y: 0, pi: -1 };
        if (typeof q.lat === 'number' && typeof q.lon === 'number' && isFinite(q.lat) && isFinite(q.lon)) { const p = projette(M, q.lon, q.lat); o.x = p[0]; o.y = p[1]; o.pi = paysDe(o.x, o.y); }
        if (o.pi < 0) { const i = M.pays.findIndex(function (p) { return p.c === o.code; }); if (i >= 0) { o.pi = i; if (!o.x && !o.y) { const b = M.pays[i].b; o.x = (b[0] + b[2]) / 2; o.y = (b[1] + b[3]) / 2; } } }
        o.pays = o.pi >= 0 ? M.pays[o.pi].n : nomPays(o.code);
        o.drap = o.pi >= 0 && M.pays[o.pi].c ? M.pays[o.pi].c : o.code;
        return o;
      }).filter(function (o) { return o.n > 0 && (o.x || o.y); });
      L.sort(function (a, b) { return b.n - a.n || b.l - a.l || a.ville.localeCompare(b.ville); });
      S.lieux = L; S.total = Number(d.comptes) || 0; S.loc = Number(d.localises) || 0; S.ligne = Number(d.enLigne) || 0;
      S.pays = {};
      L.forEach(function (o) { if (o.pi < 0) return; const p = S.pays[o.pi] || (S.pays[o.pi] = { n: 0, l: 0 }); p.n += o.n; p.l += o.l; });
      map.querySelector('[data-m="ligne"] b').textContent = nb(S.ligne);
      svg.setAttribute('aria-label', 'Carte : ' + nb(S.loc) + ' compte' + (S.loc > 1 ? 's' : '') + ' localisé' + (S.loc > 1 ? 's' : '') + ' dans ' + nb(Object.keys(S.pays).length) + ' pays, ' + nb(S.ligne) + ' en ligne');
      colorier(); dessinerCote(); legende(); points();
    }
    function vus() { return S.mode === 'ligne' ? S.lieux.filter(function (o) { return o.l > 0; }) : S.lieux; }
    function val(o) { return S.mode === 'ligne' ? o.l : o.n; }
    function colorier() {
      for (let i = 0; i < chemins.length; i++) {
        const p = S.pays[i], n = p ? (S.mode === 'ligne' ? p.l : p.n) : 0;
        chemins[i].setAttribute('fill', S.mode === 'ligne' ? (n ? '#CDEBD6' : '#E8E2DB') : teinte(n));
        chemins[i].classList.toggle('a', n > 0);
      }
    }
    function legende() {
      if (S.mode === 'ligne') { leg.innerHTML = '<span class="cm-lg"><i class="cm-pulse"></i>Connecté dans les 10 dernières minutes</span>'; return; }
      leg.innerHTML = '<span class="cm-lgt">Comptes par pays</span><span class="cm-gam">' + TEINTES.map(function (t, i) {
        const nx = TEINTES[i + 1]; return '<span><i style="background:' + t[1] + '"></i>' + (nx ? (nx[0] - 1 > t[0] ? t[0] + '–' + (nx[0] - 1) : t[0]) : t[0] + '+') + '</span>';
      }).join('') + '</span><span class="cm-lg"><i class="cm-rd"></i>Ville</span><span class="cm-lg"><i class="cm-pulse"></i>En ligne</span>';
    }
    /* ---------- vue : zoom et déplacement ---------- */
    function upx() { const r = svg.getBoundingClientRect(); return r.width ? Math.max(M.w / r.width, M.h / r.height) : 1; } /* unités de carte par pixel d'écran */
    function borne(v) {
      v.k = Math.max(KMIN, Math.min(KMAX, v.k));
      v.tx = Math.min(0, Math.max(M.w - M.w * v.k, v.tx)); v.ty = Math.min(0, Math.max(M.h - M.h * v.k, v.ty));
      return v;
    }
    function appliquer() { gz.setAttribute('transform', 'translate(' + S.tx.toFixed(2) + ' ' + S.ty.toFixed(2) + ') scale(' + S.k.toFixed(4) + ')'); points(); }
    function vers(v, duree) {
      v = borne({ k: v.k, tx: v.tx, ty: v.ty });
      cancelAnimationFrame(S.anim);
      if (!duree || matchMedia('(prefers-reduced-motion: reduce)').matches) { S.k = v.k; S.tx = v.tx; S.ty = v.ty; appliquer(); return; }
      const a = { k: S.k, tx: S.tx, ty: S.ty }, t0 = performance.now();
      /* interpolation en zoom logarithmique : le mouvement paraît régulier quel que soit le niveau */
      const pas = function (t) {
        const u = Math.min(1, (t - t0) / duree), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        const k = a.k * Math.pow(v.k / a.k, e), cx0 = (M.w / 2 - a.tx) / a.k, cy0 = (M.h / 2 - a.ty) / a.k, cx1 = (M.w / 2 - v.tx) / v.k, cy1 = (M.h / 2 - v.ty) / v.k;
        const cx = cx0 + (cx1 - cx0) * e, cy = cy0 + (cy1 - cy0) * e;
        S.k = k; S.tx = M.w / 2 - cx * k; S.ty = M.h / 2 - cy * k; appliquer();
        if (u < 1) S.anim = requestAnimationFrame(pas); else { S.k = v.k; S.tx = v.tx; S.ty = v.ty; appliquer(); }
      };
      S.anim = requestAnimationFrame(pas);
    }
    function zoomEn(f, cx, cy, duree) { const k = Math.max(KMIN, Math.min(KMAX, S.k * f)), r = k / S.k; vers({ k: k, tx: cx - (cx - S.tx) * r, ty: cy - (cy - S.ty) * r }, duree); }
    function cadrer(boite, duree, kmax) {
      if (!boite) { vers({ k: 1, tx: 0, ty: 0 }, duree); return; }
      const w = Math.max(boite[2] - boite[0], 8), h = Math.max(boite[3] - boite[1], 6);
      const k = Math.max(KMIN, Math.min(kmax || 7, Math.min(M.w * 0.78 / w, M.h * 0.72 / h)));
      vers({ k: k, tx: M.w / 2 - (boite[0] + boite[2]) / 2 * k, ty: M.h / 2 - (boite[1] + boite[3]) / 2 * k }, duree);
    }
    /* vue de départ : les villes qui regroupent 80 % des comptes (une ville isolée au bout du monde n'écrase pas tout) */
    function principale(l) {
      const tri = l.slice().sort(function (a, b) { return val(b) - val(a); }), tot = tri.reduce(function (s, o) { return s + val(o); }, 0), out = [];
      let c = 0; tri.forEach(function (o) { if (c < tot * 0.8 || !out.length) { out.push(o); c += val(o); } });
      return out;
    }
    function boiteDe(l) {
      if (!l.length) return null;
      const b = [Infinity, Infinity, -Infinity, -Infinity];
      l.forEach(function (o) { b[0] = Math.min(b[0], o.x); b[1] = Math.min(b[1], o.y); b[2] = Math.max(b[2], o.x); b[3] = Math.max(b[3], o.y); });
      return b;
    }
    /* point de la carte sous le pointeur (unités de carte, avant zoom) */
    function local(e) {
      const r = svg.getBoundingClientRect(), u = upx(), ox = (r.width * u - M.w) / 2, oy = (r.height * u - M.h) / 2;
      return [(e.clientX - r.left) * u - ox, (e.clientY - r.top) * u - oy];
    }
    /* ---------- villes : ronds de taille constante à l'écran ---------- */
    function rayon(v, max) { return 5.5 + 15 * Math.sqrt(v / Math.max(1, max)); }
    /* villes trop proches à ce niveau de zoom : réunies en un seul rond (somme des comptes), séparées en s'approchant */
    function grouper(l, u) {
      const G = [];
      l.slice().sort(function (a, b) { return val(b) - val(a); }).forEach(function (o) {
        const X = S.tx + o.x * S.k, Y = S.ty + o.y * S.k, r0 = rayon(val(o), 1) * u;
        const g = G.find(function (q) { return Math.hypot(q.X - X, q.Y - Y) < (q.r0 + r0) * 0.62; });
        if (g) { g.m.push(o); g.v += val(o); g.l += o.l; g.sx += o.x * val(o); g.sy += o.y * val(o); g.sw += val(o); }
        else G.push({ X: X, Y: Y, r0: r0, m: [o], v: val(o), l: o.l, sx: o.x * val(o), sy: o.y * val(o), sw: val(o) });
      });
      G.forEach(function (g) { if (g.m.length > 1 && g.sw) { g.X = S.tx + g.sx / g.sw * S.k; g.Y = S.ty + g.sy / g.sw * S.k; } });
      return G;
    }
    function points() {
      const u = upx(), l = vus();
      gpt.textContent = ''; glb.textContent = '';
      const G = S.groupes = grouper(l, u), max = G.reduce(function (m, g) { return Math.max(m, g.v); }, 1);
      const frag = document.createDocumentFragment(), places = [];
      G.forEach(function (gr, gi) {
        const o = gr.m[0], seul = gr.m.length === 1, i = S.lieux.indexOf(o), X = gr.X, Y = gr.Y, r = rayon(gr.v, max) * u;
        if (X < -r || Y < -r || X > M.w + r || Y > M.h + r) return;
        const g = el('g', { class: 'cm-pt' + (gr.l ? ' on' : '') + (seul ? '' : ' grp') + (seul && i === S.sel ? ' sel' : ''), transform: 'translate(' + X.toFixed(2) + ' ' + Y.toFixed(2) + ')' });
        g.setAttribute(seul ? 'data-i' : 'data-g', seul ? i : gi);
        const coul = S.mode === 'ligne' ? VERT : ROND;
        if (S.mode === 'ligne') g.appendChild(el('circle', { class: 'cm-halo', r: (r * 1.05).toFixed(2), fill: VERT }));
        if (!seul) g.appendChild(el('circle', { r: (r + 3.2 * u).toFixed(2), fill: coul, 'fill-opacity': '.22' }));
        g.appendChild(el('circle', { r: r.toFixed(2), fill: coul, 'fill-opacity': S.mode === 'ligne' ? '1' : '.92', stroke: '#fff', 'stroke-width': (1.6 * u).toFixed(2), filter: 'url(#cmOmbre)' }));
        if (S.mode !== 'ligne' && gr.l) {
          const dx = r * 0.72, dy = -r * 0.72;
          g.appendChild(el('circle', { class: 'cm-halo', cx: dx.toFixed(2), cy: dy.toFixed(2), r: (4.2 * u).toFixed(2), fill: VERT }));
          g.appendChild(el('circle', { cx: dx.toFixed(2), cy: dy.toFixed(2), r: (4.2 * u).toFixed(2), fill: VERT, stroke: '#fff', 'stroke-width': (1.4 * u).toFixed(2) }));
        }
        if (r / u >= 11 || !seul) { const t = el('text', { class: 'cm-n', 'font-size': (11.5 * u).toFixed(2), dy: (4 * u).toFixed(2) }); t.textContent = nb(gr.v); g.appendChild(t); }
        frag.appendChild(g);
        places.push({ nom: o.ville ? o.ville + (seul ? '' : ' +' + (gr.m.length - 1)) : '', X: X, Y: Y, r: r });
      });
      gpt.appendChild(frag);
      /* noms des villes quand on s'approche, sans chevauchement */
      if (S.k >= 2.6) {
        const pris = [], lf = document.createDocumentFragment();
        places.forEach(function (q) {
          if (!q.nom) return;
          const fs = 12.5 * u, w = q.nom.length * fs * 0.58, x = q.X + q.r + 5 * u, y = q.Y + fs * 0.36;
          const b = [x - 2 * u, y - fs, x + w, y + 3 * u];
          if (b[2] > M.w || pris.some(function (p) { return !(b[2] < p[0] || b[0] > p[2] || b[3] < p[1] || b[1] > p[3]); })) return;
          pris.push(b);
          const t = el('text', { x: x.toFixed(2), y: y.toFixed(2), 'font-size': fs.toFixed(2), 'stroke-width': (3.2 * u).toFixed(2) }); t.textContent = q.nom; lf.appendChild(t);
        });
        glb.appendChild(lf);
      }
    }
    /* ---------- colonne de droite ---------- */
    function dessinerCote() {
      const npays = Object.keys(S.pays).length;
      side.querySelector('.cm-chf').innerHTML =
        '<div class="cm-c vert"><span><i class="cm-pulse"></i>En ligne maintenant</span><b>' + nb(S.ligne) + '</b></div>' +
        '<div class="cm-c"><span>Comptes localisés</span><b>' + nb(S.loc) + '<small> sur ' + nb(S.total) + '</small></b></div>' +
        '<div class="cm-c"><span>Pays</span><b>' + nb(npays) + '</b></div>';
      const l = vus().slice(0, 8), max = l.reduce(function (m, o) { return Math.max(m, val(o)); }, 1), ol = side.querySelector('.cm-top');
      ol.innerHTML = l.length ? l.map(function (o) {
        const i = S.lieux.indexOf(o);
        return '<li><button type="button" data-v="' + i + '" class="' + (i === S.sel ? 'sel' : '') + '">' + drapeau(o.drap, 22) + '<span class="cm-tv"><b translate="no">' + esc(o.ville || o.pays) + '</b><small>' + esc(o.ville ? o.pays : '') + (o.l ? (o.ville ? ' · ' : '') + '<em>' + nb(o.l) + ' en ligne</em>' : '') + '</small></span>' +
          '<span class="cm-tn">' + nb(val(o)) + '</span><i class="cm-bar" style="--p:' + Math.round(val(o) / max * 100) + '%"></i></button></li>';
      }).join('') : '<li class="cm-vide">' + AL.ui('mapPin', 28) + '<span>' + (S.mode === 'ligne' ? 'Personne en ligne en ce moment' : 'Aucune position pour l’instant') + '</span></li>';
    }
    /* ---------- bulle d'information ---------- */
    function montrer(html, X, Y) {
      const r = svg.getBoundingClientRect(), mr = map.getBoundingClientRect(), u = upx(), ox = (r.width * u - M.w) / 2, oy = (r.height * u - M.h) / 2;
      tip.innerHTML = html; tip.hidden = false;
      const px = (X + ox) / u + r.left - mr.left, py = (Y + oy) / u + r.top - mr.top, w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.max(8, Math.min(mr.width - w - 8, px - w / 2)) + 'px';
      tip.style.top = (py - h - 16 < 8 ? py + 18 : py - h - 16) + 'px';
    }
    function cacher() { tip.hidden = true; }
    function bulleLieu(o) {
      return '<div class="cm-th">' + drapeau(o.drap, 24) + '<div><b translate="no">' + esc(o.ville || o.pays) + '</b><span>' + esc(o.ville ? o.pays : '') + '</span></div></div>' +
        '<div class="cm-tb"><span><b>' + nb(o.n) + '</b> compte' + (o.n > 1 ? 's' : '') + '</span>' + (o.l ? '<span class="v"><i class="cm-pulse"></i><b>' + nb(o.l) + '</b> en ligne</span>' : '') + '</div>' +
        (o.vu ? '<div class="cm-tf">Dernière activité ' + esc(depuis(o.vu)) + '</div>' : '');
    }
    function bulleGroupe(gr) {
      const m = gr.m.slice(0, 5);
      return '<div class="cm-th">' + drapeau(gr.m[0].drap, 24) + '<div><b translate="no">' + esc(gr.m[0].ville || gr.m[0].pays) + ' et ' + (gr.m.length - 1) + ' autre' + (gr.m.length > 2 ? 's villes' : ' ville') + '</b><span>' + nb(gr.v) + ' compte' + (gr.v > 1 ? 's' : '') + (gr.l ? ' · ' + nb(gr.l) + ' en ligne' : '') + '</span></div></div>' +
        '<ul class="cm-tl">' + m.map(function (o) { return '<li><span translate="no">' + esc(o.ville || o.pays) + '</span><b>' + nb(val(o)) + '</b></li>'; }).join('') + (gr.m.length > 5 ? '<li class="m">…</li>' : '') + '</ul><div class="cm-tf">Cliquez pour rapprocher</div>';
    }
    function survol(e) {
      if (S.drag) return;
      const pt = e.target.closest && e.target.closest('.cm-pt');
      if (pt && pt.dataset.g != null) { const gr = S.groupes[+pt.dataset.g]; if (gr) { montrer(bulleGroupe(gr), gr.X, gr.Y - 12 * upx()); return; } }
      if (pt) { const o = S.lieux[+pt.dataset.i]; if (o) { montrer(bulleLieu(o), S.tx + o.x * S.k, S.ty + o.y * S.k - rayon(val(o), 1) * upx()); return; } }
      const c = e.target.closest && e.target.closest('.cm-p');
      if (c) {
        const i = +c.dataset.i, p = S.pays[i], q = local(e), nom = M.pays[i].n;
        montrer('<div class="cm-th">' + drapeau(M.pays[i].c, 24) + '<div><b>' + esc(nom) + '</b></div></div><div class="cm-tb">' + (p ? '<span><b>' + nb(p.n) + '</b> compte' + (p.n > 1 ? 's' : '') + '</span>' + (p.l ? '<span class="v"><i class="cm-pulse"></i><b>' + nb(p.l) + '</b> en ligne</span>' : '') : '<span class="m">Aucun compte</span>') + '</div>', q[0], q[1] - 6 * upx());
        return;
      }
      cacher();
    }
    /* ---------- souris, doigts, clavier ---------- */
    map.addEventListener('wheel', function (e) {
      e.preventDefault(); cacher();
      const q = local(e); zoomEn(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0045), q[0], q[1], 0);
    }, { passive: false });
    svg.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      S.ptrs.set(e.pointerId, local(e));
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* capture facultative */ }
      if (S.ptrs.size === 1) { const q = local(e); S.drag = { x: q[0], y: q[1], tx: S.tx, ty: S.ty, bouge: false, pt: e.target.closest ? e.target.closest('.cm-pt') : null }; }
      else if (S.ptrs.size === 2) { const v = Array.from(S.ptrs.values()); S.pince = { d: Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), k: S.k, cx: (v[0][0] + v[1][0]) / 2, cy: (v[0][1] + v[1][1]) / 2, tx: S.tx, ty: S.ty }; S.drag = null; }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!S.ptrs.has(e.pointerId)) { survol(e); return; }
      const q = local(e); S.ptrs.set(e.pointerId, q);
      if (S.pince && S.ptrs.size >= 2) {
        const v = Array.from(S.ptrs.values()), d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), p = S.pince, k = Math.max(KMIN, Math.min(KMAX, p.k * d / Math.max(1, p.d))), r = k / p.k;
        const v2 = borne({ k: k, tx: p.cx - (p.cx - p.tx) * r, ty: p.cy - (p.cy - p.ty) * r }); S.k = v2.k; S.tx = v2.tx; S.ty = v2.ty; appliquer(); return;
      }
      const d = S.drag; if (!d) return;
      if (!d.bouge && Math.hypot(q[0] - d.x, q[1] - d.y) < 3 * upx()) return;
      d.bouge = true; map.classList.add('glisse'); cacher();
      const v2 = borne({ k: S.k, tx: d.tx + q[0] - d.x, ty: d.ty + q[1] - d.y }); S.tx = v2.tx; S.ty = v2.ty; appliquer();
    });
    const fin = function (e) {
      if (!S.ptrs.has(e.pointerId)) return;
      S.ptrs.delete(e.pointerId);
      if (S.ptrs.size < 2) S.pince = null;
      const d = S.drag; S.drag = null; map.classList.remove('glisse');
      if (d && !d.bouge && e.type === 'pointerup') {
        const pt = d.pt; /* pendant la capture du pointeur, la cible du relâchement est la carte entière */
        if (pt && pt.dataset.g != null) { const gr = S.groupes[+pt.dataset.g]; if (gr) { cacher(); cadrer(boiteDe(gr.m), 600, KMAX); } }
        else if (pt) choisir(+pt.dataset.i, true);
      }
    };
    svg.addEventListener('pointerup', fin); svg.addEventListener('pointercancel', fin);
    svg.addEventListener('pointerleave', function () { if (!S.drag) cacher(); });
    svg.addEventListener('dblclick', function (e) { e.preventDefault(); const q = local(e); zoomEn(e.shiftKey ? 0.5 : 2.2, q[0], q[1], 420); });
    map.addEventListener('keydown', function (e) {
      const c = [M.w / 2, M.h / 2], pasT = 60;
      if (e.key === '+' || e.key === '=') zoomEn(1.6, c[0], c[1], 300);
      else if (e.key === '-') zoomEn(1 / 1.6, c[0], c[1], 300);
      else if (e.key === '0') cadrer(boiteDe(principale(vus())), 450);
      else if (e.key === 'ArrowLeft') vers({ k: S.k, tx: S.tx + pasT, ty: S.ty }, 200);
      else if (e.key === 'ArrowRight') vers({ k: S.k, tx: S.tx - pasT, ty: S.ty }, 200);
      else if (e.key === 'ArrowUp') vers({ k: S.k, tx: S.tx, ty: S.ty + pasT }, 200);
      else if (e.key === 'ArrowDown') vers({ k: S.k, tx: S.tx, ty: S.ty - pasT }, 200);
      else return;
      e.preventDefault();
    });
    map.querySelector('.cm-zm').addEventListener('click', function (e) {
      const b = e.target.closest('[data-z]'); if (!b) return;
      const z = +b.dataset.z; cacher();
      if (!z) { S.sel = -1; cadrer(boiteDe(principale(vus())), 550); dessinerCote(); } else zoomEn(z > 0 ? 1.8 : 1 / 1.8, M.w / 2, M.h / 2, 320);
    });
    map.querySelector('.cm-mode').addEventListener('click', function (e) {
      const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === S.mode) return;
      S.mode = b.dataset.m; S.sel = -1; cacher();
      map.querySelectorAll('.cm-mode [data-m]').forEach(function (x) { x.classList.toggle('on', x === b); });
      map.classList.toggle('ligne', S.mode === 'ligne');
      colorier(); legende(); dessinerCote(); points();
    });
    function choisir(i, depuisCarte) {
      const o = S.lieux[i]; if (!o) return;
      S.sel = i; dessinerCote();
      const k = Math.max(S.k, Math.min(9, depuisCarte ? S.k * 1.8 : 7));
      vers({ k: k, tx: M.w / 2 - o.x * k, ty: M.h / 2 - o.y * k }, 650);
      setTimeout(function () { if (S.sel === i && hote.isConnected) montrer(bulleLieu(o), S.tx + o.x * S.k, S.ty + o.y * S.k - rayon(val(o), 1) * upx()); }, 680);
    }
    side.addEventListener('click', function (e) { const b = e.target.closest('[data-v]'); if (b) choisir(+b.dataset.v, false); });
    let lr = 0;
    const ro = window.ResizeObserver ? new ResizeObserver(function () { cancelAnimationFrame(lr); lr = requestAnimationFrame(points); }) : null;
    if (ro) ro.observe(map);
    /* drapeaux : chargés à part (gros fichier) ; liste redessinée quand ils arrivent */
    if (AL.needFlags && !(AL.ICONS && AL.ICONS.flagFR)) {
      AL.needFlags();
      let n = 0; const t = setInterval(function () { n++; if ((AL.ICONS && AL.ICONS.flagFR) || n > 20 || !hote.isConnected) { clearInterval(t); if (hote.isConnected) dessinerCote(); } }, 600);
    }
    charger(donnees);
    cadrer(boiteDe(principale(S.lieux)), 0, 5.5);
    return {
      maj: function (d) { const k = S.k, tx = S.tx, ty = S.ty; charger(d); S.k = k; S.tx = tx; S.ty = ty; appliquer(); },
      etat: function () { return { k: S.k, tx: S.tx, ty: S.ty, mode: S.mode, lieux: S.lieux.map(function (o) { return { ville: o.ville, pays: o.pays, drap: o.drap, n: o.n, l: o.l, x: o.x, y: o.y }; }) }; },
      detruire: function () { if (ro) ro.disconnect(); cancelAnimationFrame(S.anim); }
    };
  }
  AL.CarteMonde = { monter: monter, projette: function (lon, lat) { return projette(AL.MONDE, lon, lat); } };
})(window.AL = window.AL || {});
