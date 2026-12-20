/* Atelier BMH — outils, types de flux, fabriques d'éléments et exemples de départ
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
(function (AL) {
  'use strict';
  const C = AL.C;

  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  AL.uid = uid;

  /* ---------- Types de flux ---------- */
  AL.FLOWS = {
    physique: { label: 'Flux physique', color: C.K, width: 2.5, style: 'solid' },
    info: { label: 'Flux d’information', color: C.B, width: 2, style: 'solid' },
    financier: { label: 'Flux financier', color: C.G, width: 2, style: 'solid' },
    'vsm-physique': { label: 'Flux physique', color: C.G, width: 2.5, style: 'solid' },
    'vsm-pousse': { label: 'Flux poussé', color: C.G, width: 3, style: 'push', dashColor: C.K },
    'vsm-info': { label: 'Flux d’information', color: C.B, width: 2, style: 'solid' },
    'vsm-elec': { label: 'Information électronique', color: C.B, width: 2, style: 'electronic' },
    'vsm-system': { label: 'Flux informatique', color: C.Y, width: 2.5, style: 'dashed' },
    spaghetti: { label: 'Trajet (avant)', color: '#DC2626', width: 3, style: 'solid', measure: true },
    spaghetti2: { label: 'Trajet (après)', color: '#2E9E4B', width: 3, style: 'solid', measure: true },
    circP: { label: 'Circulation piétons', color: '#15803D', width: 4, style: 'dashed', measure: true },
    circE: { label: 'Circulation engins', color: '#F28C1A', width: 5, style: 'solid', measure: true }
  };
  AL.applyFlow = function (el, key) {
    const f = AL.FLOWS[key]; if (!f) return el;
    el.flow = key; el.color = f.color; el.width = f.width; el.style = f.style;
    if (f.dashColor) el.dashColor = f.dashColor; else delete el.dashColor;
    if (f.measure) el.measure = true; else delete el.measure;
    return el;
  };

  /* ---------- Fabriques d'éléments ---------- */
  const SH = {
    rect: { w: 180, h: 100, fill: C.W, stroke: C.K, sw: 2, radius: 6 },
    roundrect: { w: 180, h: 80, fill: C.BL, stroke: C.B, sw: 2 },
    ellipse: { w: 160, h: 110, fill: C.GL, stroke: C.G, sw: 2 },
    diamond: { w: 150, h: 120, fill: C.YL, stroke: C.K, sw: 2 },
    triangle: { w: 130, h: 115, fill: C.Y, stroke: C.K, sw: 2 },
    hexagon: { w: 170, h: 100, fill: C.BL, stroke: C.B, sw: 2 },
    parallelogram: { w: 180, h: 90, fill: C.BL, stroke: C.B, sw: 2 },
    blockarrow: { w: 120, h: 70, fill: C.B, stroke: 'none', sw: 0 },
    note: { w: 180, h: 180, fill: C.YM, stroke: 'none', sw: 0, fs: 16 },
    bubble: { w: 200, h: 110, fill: C.YL, stroke: C.Y, sw: 1.5, fs: 14, align: 'left', valign: 'top', text: '' },
    text: { w: 260, h: 32, fill: 'none', stroke: 'none', sw: 0, fs: 18, align: 'left', valign: 'top', text: 'Texte' },
    frame: { w: 480, h: 320, fill: C.W, accent: C.B, fstyle: 'band', title: 'Zone', fs: 18, sw: 2.5 },
    card: { w: 220, h: 64, fill: C.W, stroke: C.KM, accent: C.B, fs: 14, sw: 1.5, text: 'Carte' },
    list: { w: 380, h: 140, fill: 'none', stroke: 'none', sw: 0, accent: C.B, fs: 15, bullet: 'dot', align: 'left', text: 'Premier point\nDeuxième point' },
    badge: { w: 64, h: 64, fill: C.B, stroke: C.W, sw: 3, text: 'A', fs: 28, bold: true, color: C.W },
    databox: { w: 160, h: 96, fill: C.W, stroke: C.K, sw: 1.5, fs: 13, text: 'CT = \nTT = \nETP = ' }
  };
  AL.SHAPE_DEFS = SH;
  /* icône : boîte ajustée au dessin (sans marges) dès sa création */
  function fitIcon(o) { return AL.R && AL.R.iconFit ? AL.R.iconFit(o) : o; }
  AL.mk = {
    shape: function (shape, x, y, w, h, o) {
      const d = SH[shape] || (AL.xshapeDefaults && AL.xshapeDefaults(shape)) || SH.rect;
      return Object.assign({ id: uid(), type: 'shape', shape: shape, rot: 0, fill: C.W, stroke: C.K, sw: 2, dash: 'solid', text: '', fs: 16, color: C.K, bold: false, align: 'center', valign: 'middle' },
        d, { x: x || 0, y: y || 0, w: w == null ? d.w : w, h: h == null ? d.h : h }, o || {});
    },
    icon: function (key, x, y, w, h, o) {
      const i = AL.ICONS[key];
      return fitIcon(Object.assign({ id: uid(), type: 'icon', icon: key, x: x || 0, y: y || 0, w: w || 90, h: h || 100, rot: 0, label: i ? i.name : '', showLabel: true, fs: 13, color: C.K, bold: false }, o || {}));
    },
    picto: function (key, x, y, w, h, o) {
      const p = (AL.PICTOS || []).find(function (q) { return q[0] === key; });
      return fitIcon(Object.assign({ id: uid(), type: 'icon', ui: key, x: x || 0, y: y || 0, w: w || 80, h: h || 96, rot: 0, label: p ? p[1] : '', showLabel: true, fs: 13, color: C.K, icolor: C.B, bold: false }, o || {}));
    },
    image: function (href, x, y, w, h, o) { return Object.assign({ id: uid(), type: 'image', href: href, x: x || 0, y: y || 0, w: w || 200, h: h || 150, rot: 0 }, o || {}); },
    widget: function (kind, x, y, w, h, o) { return Object.assign({ id: uid(), type: 'widget', kind: kind, x: x || 0, y: y || 0, w: w || 160, h: h || 120, rot: 0, name: '', data: {} }, o || {}); },
    link: function (from, to, o) {
      const el = Object.assign({ id: uid(), type: 'link', from: from, to: to, route: 'straight', color: C.K, width: 2, style: 'solid', arrowEnd: true, arrowStart: false, label: '', fs: 13, flow: '' }, o || {});
      if (o && o.flow) AL.applyFlow(el, o.flow);
      return el;
    }
  };

  AL.W = {
    'vsm-process': function () { return AL.mk.widget('vsm-process', 0, 0, 170, 160, { name: 'Processus', data: { ct: 60, co: '', dispo: 90, op: 1, eq: '', ouv: '', qte: '', notes: '' } }); },
    'vsm-stock': function () { return AL.mk.widget('vsm-stock', 0, 0, 90, 112, { name: '', data: { qte: 200, unite: 'pcs', conso: '', jours: '' } }); },
    'vsm-actor': function () { return AL.mk.widget('vsm-actor', 0, 0, 200, 150, { name: 'Client', data: { role: 'client', demande: 460, ouv: 7, notes: '' } }); },
    'vsm-supplier': function () { return AL.mk.widget('vsm-actor', 0, 0, 200, 130, { name: 'Fournisseur', data: { role: 'fournisseur', demande: '', ouv: '', notes: 'Livraison 2 fois / semaine' } }); },
    'vsm-timeline': function () { return AL.mk.widget('vsm-timeline', 0, 0, 980, 130); },
    'legend': function (tool) {
      const T = AL.TOOLS[tool];
      const items = (tool !== 'libre' && T && T.flows ? T.flows : ['physique', 'info', 'financier']).slice();
      if (tool === 'vsm') items.push('qw');
      return AL.mk.widget('legend', 0, 0, 300, 64 + items.length * 34, { name: 'Légende des flux', items: items });
    },
    'pdca-wheel': function () { return AL.mk.widget('pdca-wheel', 0, 0, 280, 280); },
    'swot-center': function () { return AL.mk.widget('swot-center', 0, 0, 190, 190); }
  };

  /* ---------- Aides pour les exemples ---------- */
  const sh = function () { return AL.mk.shape.apply(null, arguments); };
  const I = function (k, x, y, w, h, o) { return AL.mk.icon(k, x, y, w, h, Object.assign({ showLabel: false }, o || {})); };
  const PI = function (k, x, y, s, col, o) { return AL.mk.picto(k, x, y, s, s, Object.assign({ icolor: col || C.B, showLabel: false }, o || {})); };
  function TX(text, x, y, w, fs, o) {
    const el = sh('text', x, y, w, 10, Object.assign({ text: text, fs: fs, color: C.K, align: 'left', valign: 'top' }, o || {}));
    el.h = Math.ceil(AL.R.textHeight(text, w, fs, el.bold, el.pad == null ? 4 : el.pad));
    return el;
  }
  function fitL(el, minH) { el.h = Math.max(minH || 0, Math.ceil(AL.R.listHeight(el))); return el; }
  function L(x1, y1, x2, y2, o) { return AL.mk.link({ x: x1, y: y1 }, { x: x2, y: y2 }, Object.assign({ arrowEnd: false }, o || {})); }
  function P(pts, o) {
    const a = pts[0], b = pts[pts.length - 1];
    return AL.mk.link({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, Object.assign({ via: pts.slice(1, -1).map(function (p) { return { x: p[0], y: p[1] }; }), arrowEnd: false }, o || {}));
  }
  const both = function (flow, o) { return Object.assign({ flow: flow, arrowStart: true, arrowEnd: true }, o || {}); };

  /* ---------- Exemple SIPOC — TUREVOIE (présentation moderne : une couleur par colonne) ---------- */
  const SIP = {
    S: { c: '#0F4C81', t: '#EAF1F8', n: 'Fournisseurs', en: 'Suppliers' },
    I: { c: '#15803D', t: '#EAF5EE', n: 'Entrées', en: 'Inputs' },
    P: { c: '#360617', t: '#F5ECEE', n: 'Processus', en: 'Process' },
    O: { c: '#FBBF24', k: '#1F2937', t: '#FEF7E3', n: 'Sorties', en: 'Outputs' },
    C: { c: '#DC2626', t: '#FCEDED', n: 'Clients', en: 'Customers' }
  };
  function tplSIPOC() {
    const K = C.K, W = C.W, content = [];
    const head = [TX('SIPOC – ', 20, 0, 1740, 58, { text2: 'TUREVOIE', color2: '#360617', bold: true, align: 'center' }),
      TX('CARTOGRAPHIE DU PROCESSUS LOGISTIQUE ET INDUSTRIEL', 20, 76, 1740, 16, { align: 'center', color: '#636A73', bold: true, ls: 1.6 })];
    ['S', 'I', 'P', 'O', 'C'].forEach(function (k, i) { head.push(L(745 + i * 56, 106, 793 + i * 56, 106, { color: SIP[k].c, width: 5 })); });
    const top = 128, BH = 50;
    const cols = [['S', 20, 340], ['I', 395, 315], ['P', 738, 364], ['O', 1133, 275], ['C', 1436, 321]];
    const frames = cols.map(function (c) { const q = SIP[c[0]]; return sh('frame', c[1], top, c[2], 840, { fstyle: 'band', title: q.n, subtitle: q.en, letter: c[0], fs: 20, accent: q.c, fill: q.t, sw: 0, zone: c[0], radius: 20, modern: true }); });
    let bottom = 0;
    const add = function (el) { content.push(el); if (el.type !== 'link') bottom = Math.max(bottom, el.y + el.h); return el; };
    const card = function (k, o) { return Object.assign({ fill: W, stroke: 'none', sw: 0, shadow: true, radius: 14, zone: k }, o); };
    const y0 = top + BH + 20;

    // S — Fournisseurs
    let y = y0, c = SIP.S.c;
    [['car', '1. Équipements de carrosserie — GB', ['1 fournisseur', 'E-mail / paiement 60 jours', '43% du poids appro', 'FTL — délai 3 jours']],
      ['gauge', '2. Équipements de mesure, contrôle, diagnostic et réparation — DE', ['2 fournisseurs', 'EDI / 45 jours', '6% — LTL — 3 jours']],
      ['engine', '3. Équipements pour le groupe motopropulseur — CN', ['2 fournisseurs (SHA) + 1 (NGB)', 'E-mail / 90 jours', '29% — FCL — 45 jours']],
      ['seat', '4. Habitable — US / PL', ['2 + 3 fournisseurs', 'EDI 90 jours / EDI 60 jours', '14% — FCL / LTL — 22 / 6 jours']],
      ['wheel', '5. Organes de liaison au sol — CN', ['4 fournisseurs', 'E-mail / 90 jours', '9% — FCL — 45 jours']]
    ].forEach(function (it) {
      const el = add(fitL(sh('list', 34, y, 312, 60, card('S', { uicon: it[0], iconPos: 'left', isz: 42, icolor: c, title: it[1], tfs: 13.5, titleColor: K, text: it[2].join('\n'), fs: 12.5, bullet: 'dot', accent: c, gap: 0.1 })), 84));
      y += el.h + 12;
    });
    add(fitL(sh('list', 34, y + 4, 312, 40, card('S', { fill: '#D7E5F2', shadow: false, title: 'Pilotage fournisseurs', tfs: 13.5, titleColor: c, text: 'Plan industriel à 3 mois + plan ferme à 15 jours\nCommunication hebdomadaire : ferme + prévisionnel\n80% des fournisseurs homologués EDI, sinon fax / e-mail\nPerformance fournisseurs : 99% en quantité et à l’heure', fs: 12, accent: c, bullet: 'dot', gap: 0.3 }))));

    // I — Entrées
    y = y0; c = SIP.I.c;
    [['cube', 'Matières / composants', ['Tôles acier', 'Tôles et aluminium', 'Tubes alu', 'Moteurs diesel / essence', 'Finition cuir', 'Éléments habitacle', 'Organes de liaison au sol', 'Pièces et composants divers']],
      ['database', 'Données / informations', ['Demandes clients', 'Commandes', 'Budgets', 'Stocks', 'Catalogue', 'Prévisions', 'PDP']],
      ['sliders', 'Contraintes / paramètres', ['Poids à vide véhicule : 350 kg', 'Poids total approvisionnement / véhicule : ~480 kg', 'Objectif stock : 2 jours maximum sur parc par modèle']],
      ['ship', 'Flux amont', ['Chine / USA : FCA CNSHA (moteur diesel), FCA CNNGB (moteur essence), USNYC (finition cuir)', 'Consolidation pilotée par la cellule transport amont', '1 départ conteneur tous les 15 jours ouvrables', 'Arrivée : entrepôt sous douane du Havre', 'Livraison finale vers Metz / Nantes par camion Taut Liner', 'Europe continentale : CPT Metz ou Nantes', 'Besoins fermes confirmés sur horizon 7 jours']]
    ].forEach(function (it) {
      const el = add(fitL(sh('list', 407, y, 291, 60, card('I', { uicon: it[0], iconPos: 'title', isz: 26, icolor: c, title: it[1], tfs: 15.5, titleColor: c, text: it[2].join('\n'), fs: 12, bullet: 'dot', accent: c, gap: 0.08 }))));
      y += el.h + 12;
    });

    // P — Processus : étapes numérotées reliées
    y = y0; c = SIP.P.c;
    let prev = null;
    ['Prévoir la demande & planifier', 'Approvisionner / lancer les commandes fournisseurs', 'Consolider et transporter les flux amont', 'Réceptionner / stocker / alimenter les usines', null,
      'Gérer le parking, le séquençage et la disponibilité', 'Distribuer les véhicules neufs et les pièces détachées', 'Assurer le SAV et l’amélioration continue'].forEach(function (t, i) {
      let el;
      if (t === null) {
        el = fitL(sh('list', 772, y, 310, 60, card('P', { num: 5, numColor: c, title: 'Produire', tfs: 16, titleColor: c, accent: c, gap: 0.1, pad: 12, fs: 12,
          text: 'Emboutissage : transformation des tôles d’acier en pièces de carrosserie\nTôlerie / ferrage : assemblage de la caisse, activité majoritairement automatisée\nPeinture : protection anticorrosion + aspect final + mastic\nMontage / finition : éléments mécaniques, poste de conduite, miroiterie, habillage intérieur\nInspection finale / tests', bullet: 'dot' })));
      } else {
        el = sh('card', 772, y, 310, 48, card('P', { num: i + 1, numColor: c, text: t, fs: 14, align: 'left', accent: c, pad: 8 }));
        el.h = Math.max(48, Math.ceil(AL.R.textHeight(t, 310 - 60, 14, false, 8)));
      }
      add(el);
      if (prev) add(AL.mk.link({ id: prev.id }, { id: el.id }, { color: c, width: 2 }));
      prev = el; y += el.h + 22;
    });

    // O — Sorties
    y = y0 + 6; c = SIP.O.k;
    [['car', 'Véhicules conçus, assemblés, testés et livrés'], ['gear', 'Pièces détachées disponibles'], ['fileText', 'Documentation et process flow GPMS'], ['shieldCheck', 'Qualité validée'], ['factory', 'Valeur ajoutée industrielle et logistique']].forEach(function (it) {
      add(sh('card', 1145, y, 251, 112, card('O', { uicon: it[0], isz: 50, icolor: c, text: it[1], fs: 15.5, align: 'left', accent: c, nobar: true })));
      y += 134;
    });

    // C — Clients
    y = y0; c = SIP.C.c;
    [['Réseau commercial', ['France : 170 points de vente + 65 réparateurs agréés', 'Filiales de distribution : 4 (Allemagne, Autriche, Italie, Espagne)', 'Importateurs : 14 (Belgique, Estonie, Finlande, Hongrie, Lituanie, Luxembourg, Norvège, Pays-Bas, Pologne, Portugal, République tchèque, Royaume-Uni, Slovaquie, Suède)']],
      ['Clients / destinataires', ['Client final', 'Concessions', 'Réseau de réparateurs agréés', 'Réseau SAV « 5 Étoiles » : 65 garages', 'Production', 'Qualité', 'Logistique', 'Management']]
    ].forEach(function (it) {
      const el = add(fitL(sh('list', 1448, y, 297, 60, card('C', { uicon: 'users', iconPos: 'title', isz: 30, icolor: c, title: it[0], tfs: 17, titleColor: c, text: it[1].join('\n'), fs: 13.5, bullet: 'dot', accent: c, gap: 0.2 }))));
      y += el.h + 14;
    });
    add(sh('card', 1448, y + 4, 297, 76, card('C', { fill: '#F9D9D9', shadow: false, uicon: 'wrench', isz: 38, icolor: c, text: 'SAV : près de 20 000 références de pièces', fs: 15.5, bold: true, color: '#7F1D1D', align: 'left', nobar: true })));
    bottom = Math.max(bottom, y + 80);

    const fh = Math.max(840, Math.ceil(bottom + 20 - top));
    frames.forEach(function (f) { f.h = fh; });
    const ay = top + fh / 2 - 20;
    [[364, 'S'], [714, 'I'], [1106, 'P'], [1412, 'O']].forEach(function (q) { content.push(sh('blockarrow', q[0], ay, 26, 40, { fill: SIP[q[1]].c, stroke: 'none', sw: 0 })); });
    return head.concat(frames, content);
  }

  /* ---------- Exemple SWOT — TUREVOIE ---------- */
  function tplSWOT() {
    const B = C.B, K = C.K, W = C.W, els = [];
    els.push(TX('SWOT – ', 30, 22, 1420, 64, { text2: 'TUREVOIE', color2: B, bold: true, align: 'center' }));
    els.push(TX('ANALYSE STRATÉGIQUE INTERNE ET EXTERNE', 30, 100, 1420, 17, { align: 'center', ls: 1.6 }));
    els.push(L(690, 128, 718, 128, { color: C.G, width: 3 }), L(722, 128, 750, 128, { color: B, width: 3 }), L(754, 128, 782, 128, { color: C.Y, width: 3 }));
    els.push(P([[34, 112], [100, 70], [170, 70]], { color: C.G, width: 1.5 }), sh('ellipse', 170, 65, 10, 10, { fill: W, stroke: C.G, sw: 1.5 }));
    els.push(P([[1446, 50], [1290, 50], [1252, 84], [1176, 84]], { color: B, width: 1.5 }), sh('ellipse', 1166, 79, 10, 10, { fill: W, stroke: B, sw: 1.5 }));
    const Q = [
      { z: 'S', t: 'STRENGTHS', s: 'FORCES', c: C.G, x: 30, w: 675, b: 'check', ic: ['award', 'handshake', 'car', 'factory', 'globe', 'leaf', 'bolt'],
        items: ['*Constructeur français reconnu depuis près de 50 ans', 'Issue de la fusion de deux sociétés complémentaires : TURAM & EVOLIE', 'Acteur de niche, agile et innovant', '*Expertise automobile sur petites cylindrées', 'Nouvelle gamme 100% électrique dédiée aux marchés professionnels', 'Deux sites de production en France', 'Réseau de distribution français solide : 170 points de vente', 'Réseau de réparateurs agréés : 65 ateliers', 'Présence internationale : 4 filiales et 14 importateurs dans 21 pays', '50% du chiffre d’affaires réalisé à l’export', 'Capacité à développer de nouveaux véhicules', 'Engagement vers une mobilité durable'] },
      { z: 'W', t: 'WEAKNESSES', s: 'FAIBLESSES', c: C.Y, x: 735, w: 672, b: 'dot', ic: ['link', 'factory', 'globe', 'coins', 'boltCircle', 'gear', 'hourglass'],
        items: ['Acteur de niche : notoriété et pouvoir de négociation limités', '*Dépendance à deux sites de production en France (risque de concentration)', '50% du chiffre d’affaires dépendant de l’export (sensibilité aux marchés étrangers)', 'Réseau international indirect via importateurs (maîtrise limitée de la distribution)', 'Ressources financières potentiellement limitées face aux grands groupes', 'Montée en compétence nécessaire sur les technologies 100% électriques', 'Investissements importants requis pour le développement industriel', 'Complexité logistique liée à la multiplicité des pays et partenaires', '*Délai de mise sur le marché d’une nouvelle gamme à maîtriser'] },
      { z: 'O', t: 'OPPORTUNITIES', s: 'OPPORTUNITÉS', c: B, x: 30, w: 675, b: 'dot', ic: ['trendUp', 'carPlus', 'leaf', 'globe', 'handshake', 'monitor', 'co2'],
        items: ['Croissance forte du marché des véhicules 100% électriques', 'Demande croissante des professionnels pour des solutions de mobilité durable', 'Soutien des pouvoirs publics et incitations à la transition énergétique', 'Expansion à l’international via le développement des filiales et importateurs', '*Développement de nouveaux services et offres autour de l’électrique', 'Innovations technologiques (batteries, connectivité, performance)', 'Partenariats stratégiques possibles (fournisseurs, technologies, distribution)', 'Digitalisation des processus pour améliorer performance et expérience client', '*Réduction de l’empreinte carbone : avantage compétitif'] },
      { z: 'T', t: 'THREATS', s: 'MENACES', c: C.R, x: 765, w: 642, b: 'dot', ic: ['users', 'euro', 'landmark', 'globe', 'bolt', 'chip', 'shield'],
        items: ['*Concurrence accrue des grands constructeurs et nouveaux entrants', 'Pression sur les prix et guerre des prix sur le segment des petites cylindrées', 'Évolutions réglementaires et normes environnementales de plus en plus strictes', 'Volatilité des marchés étrangers (économique, politique, monétaire)', 'Risque sur la chaîne d’approvisionnement (pénuries de composants, matières premières)', '*Hausse des coûts des matières premières et de l’énergie', 'Risque technologique et obsolescence rapide', 'Exigences clients croissantes sur la qualité, les délais et les services', 'Risques géopolitiques et barrières commerciales'] }
    ];
    const lists = Q.map(function (q) { return fitL(sh('list', q.x + 125, 0, q.w - 160, 40, { zone: q.z, accent: q.c, bcolor: q.c, text: q.items.join('\n'), bullet: q.b, fs: 13, gap: 0.45 })); });
    const y1 = 135, h1 = Math.max(370, lists[0].h + 112, lists[1].h + 112), y2 = y1 + h1 + 17, h2 = Math.max(330, lists[2].h + 112, lists[3].h + 112);
    Q.forEach(function (q, i) {
      const fy = i < 2 ? y1 : y2, fh = i < 2 ? h1 : h2;
      els.push(sh('frame', q.x, fy, q.w, fh, { fstyle: 'side', bw: 100, title: q.t, subtitle: q.s, letter: q.z, accent: q.c, zone: q.z, bandIcons: q.ic, wm: q.z, fs: 20, radius: 16 }));
      lists[i].y = fy + 96;
    });
    els.push.apply(els, lists);
    els.push(AL.mk.widget('swot-center', 595, y2 - 97, 190, 190));
    // bandeau d'informations
    const by = y2 + h2 + 18;
    els.push(sh('rect', 22, by, 1388, 100, { fill: W, stroke: C.KM, sw: 1.5, radius: 14 }));
    els.push(sh('hexagon', 34, by + 18, 66, 64, { fill: B, stroke: 'none' }), PI('building', 51, by + 34, 32, W));
    els.push(fitL(sh('list', 108, by + 22, 122, 50, { title: 'ENTREPRISE :', tfs: 11, titleColor: K, text: '#TUREVOIE', hfs: 22, hcolor: B, bullet: 'none', pad: 2 })));
    [[242, 236, 'users', 'CONSTRUCTEUR FRANÇAIS\nRECONNU DEPUIS\nPRÈS DE 50 ANS'], [484, 214, 'refresh', 'ISSUE DE LA RÉCENTE\nFUSION DE TURAM\n& EVOLIE'],
      [704, 214, 'barChart', 'CHIFFRE D’AFFAIRES\nÀ N+1 : 176 MEUR\nDONT 50% À L’EXPORT'], [924, 248, 'globe', 'RÉSEAU INTERNATIONAL :\n4 FILIALES & 14 IMPORTATEURS\nDANS 21 PAYS']
    ].forEach(function (c) { els.push(sh('card', c[0], by + 14, c[1], 72, { uicon: c[2], isz: 40, icolor: B, text: c[3], fs: 10, align: 'left', stroke: 'none', fill: 'none', nobar: true, pad: 2 })); });
    els.push(sh('hexagon', 1182, by + 18, 66, 64, { fill: B, stroke: 'none' }), PI('carElec', 1199, by + 34, 32, W));
    els.push(sh('card', 1252, by + 14, 154, 72, { text: 'SPÉCIALISÉ DANS\nLES PETITES CYLINDRÉES\nET L’ÉLECTRIQUE', fs: 10, align: 'left', stroke: 'none', fill: 'none', nobar: true, pad: 2 }));
    [234, 478, 698, 916, 1174].forEach(function (x) { els.push(L(x, by + 20, x, by + 80, { color: C.KM, width: 1.2 })); });
    return els;
  }

  /* ---------- Exemple Diagramme des flux — TUREVOIE ---------- */
  function tplFlux() {
    const B = C.B, K = C.K, W = C.W, els = [], links = [];
    // bandeau titre
    els.push(sh('rect', 0, 0, 1630, 82, { fill: B, stroke: 'none', radius: 0, text: 'Cartographie globale des flux logistique  - TUREVOIE - Scénario 3 - Sochaux', fs: 38, bold: true, color: W, align: 'left', pad: 16 }));
    els.push(PI('car', 1460, 6, 70, W, { w: 150, h: 72 }));
    // Entreprise
    els.push(sh('rect', 318, 93, 622, 130, { fill: W, stroke: C.KM, sw: 4, radius: 14 }));
    els.push(I('bureau', 328, 98, 56, 56), PI('laptop', 876, 100, 54, B, { bg: 'circle', bgColor: C.BL }));
    els.push(TX('Entreprise - TUREVOIE', 390, 101, 480, 28, { align: 'center' }));
    els.push(TX('Flux clients / concessions → allocation usines → PDP → production → distribution', 326, 150, 606, 13, { align: 'center', bold: true }));
    [[325, 156, 'Objectif marché : 35 jours', C.RL, C.R, C.R], [492, 168, 'Parcours actuel : 54-55 jours', C.YL, C.Y, K], [671, 129, 'Croissance : +5%/an', C.GL, C.G, C.G], [812, 121, 'CA : 176 MEUR', C.BL, B, B]]
      .forEach(function (p) { els.push(sh('roundrect', p[0], 181, p[1], 28, { fill: p[3], stroke: p[4], sw: 1.5, text: p[2], fs: 10.5, bold: true, color: p[5], pad: 0 })); });

    // 1. Approvisionnement amont
    const f1 = sh('frame', 25, 258, 276, 402, { fstyle: 'outline', title: '1. Approvisionnement\namont', titleColor: K, fs: 14, accent: B, icon: 'camion', icon2: 'drapeauUE', isz: 30, radius: 12, sw: 3 });
    const l1 = fitL(sh('list', 38, 316, 254, 60, { title: '1. Fournisseurs Europe', talign: 'center', tfs: 11, titleColor: K, bullet: 'none', fs: 10, hfs: 10.5, hcolor: B, color2: C.G, fill: W, stroke: C.BM, sw: 1.5, radius: 6, gap: 0.15, pad: 8,
      text: ['#Mesure / diagnostic / réparation - DE :', '~2 fournisseurs • 6% LTL • 3 j • EDI • paiement 45 j', '#Habitacle - PL :', '~3 fournisseurs • LTL • 6 j • EDI • paiement 60 j', '~FCA CNSHA / CNNGB • consolidation origine • FCL',
        '#ZF Group (Allemagne)', '~2 fournisseurs SHA + 1 NGB • 29% • FCL • 45 j e-mail • paiement 90 j', '#Schaeffler (Allemagne)', '~4 fournisseurs • 9% • FCL • 45 j • e-mail • paiement 90 j', '~Départ container tous les 15 jours ouvrables',
        '~USNYC • habitacle / finition cuir • FCL', '#Lear corporation (Pologne)', '~2 fournisseurs • inclus dans les 14% habitacle • 22 j • EDI • paiement 90 j', '#Mahle (Allemagne)', '~1 fournisseur • 43% du poids appro FTL • 3 j • e-mail • paiement 60 j'].join('\n') }));
    f1.h = Math.max(402, l1.y + l1.h + 12 - f1.y);

    // 2. Production France
    const f2 = sh('frame', 442, 272, 440, 340, { fstyle: 'outline', title: '2. Production France', talign: 'center', titleColor: K, fs: 17, accent: C.G, icon: 'usine', icon2: 'drapeauFR', isz: 38, radius: 12, sw: 3 });
    const prod = [TX('Metz & Nantes : réception, transformation, assemblage et préparation expédition', 450, 318, 424, 9.5, { align: 'center', bold: true, italic: true })];
    [[450, 140, 'Usine Metz', '160 MOD — 4 829 h/an', 'TRS 95%'], [597, 139, 'Usine Nantes', '120 MOD — 4 752 h/an', 'TRS 95%'], [743, 131, 'Usine Sochaux', '125 MOD — 4 346 h/an', 'TRS 90%']].forEach(function (u) {
      prod.push(fitL(sh('list', u[0], 346, u[1], 50, { text: '#' + u[2] + '\n!' + u[3] + '\n~' + u[4], bullet: 'none', align: 'center', hfs: 15, hcolor: B, fs: 9.5, color2: C.G, color3: C.R, fill: C.KL, stroke: 'none', radius: 6, pad: 5, gap: 0.05 })));
    });
    [['reception', 'Réception', C.BL], ['cartons', 'Stockage', C.GL], ['marteau', 'Ferrage /\ntôlerie', C.YL], ['peinture', 'Peinture', C.RL], ['assemblage', 'Assemblage', C.BL], ['controle', 'Contrôle\nqualité', C.GL], ['expedition2', 'Prépa\nexpédition', C.RL]]
      .forEach(function (s, i) { prod.push(I(s[0], 452 + i * 60, 404, 56, 70, { showLabel: true, label: s[1], fs: 8.5, bold: true, bg: 'square', bgColor: s[2] })); });
    const vig = fitL(sh('list', 448, 480, 428, 60, { uicon: 'alert', iconPos: 'title', isz: 18, icolor: C.R, title: 'Points de vigilance atelier', tfs: 12, titleColor: K, bullet: 'dot', accent: K, fs: 10, fill: C.YL, stroke: C.Y, sw: 1.5, radius: 6, gap: 0.1, pad: 8,
      text: 'Retouches peinture >25%\nDéséquilibre du séquencement\nContrainte 5 portes ≤70%\nFinitions : SPORT 10% max • SMART 20% max\nURBAN 50% max\nRééquilibrage de ligne : délai mini 3 mois si ajout de personnel' }));
    prod.push(vig);
    f2.h = Math.max(340, vig.y + vig.h + 10 - f2.y);

    // 3. Parking
    const f3 = sh('frame', 1012, 278, 262, 412, { fstyle: 'outline', title: '3. Parking', titleColor: K, fs: 15, accent: C.R, icon: 'parking', isz: 34, radius: 10, sw: 3 });
    const park = [sh('rect', 1018, 322, 250, 240, { fill: W, stroke: C.KM, sw: 1.5, radius: 4 }),
      sh('badge', 1040, 332, 32, 32, { sq: true, fill: B, stroke: 'none', text: 'P', fs: 20 }), TX('3.1 Villeurbanne', 1088, 337, 175, 12.5, { bold: true }),
      TX('Stock véhicules neufs +\npréparation\ndes expéditions', 1030, 376, 232, 16),
      sh('badge', 1040, 450, 32, 32, { sq: true, fill: C.R, stroke: 'none', text: 'P', fs: 20 }), TX('3.2 Orléans', 1088, 455, 175, 12.5, { bold: true }),
      TX('Stock véhicules neufs +\npréparation\ndes expéditions', 1030, 492, 232, 16),
      sh('rect', 1018, 572, 250, 112, { fill: W, stroke: C.KM, sw: 1.5, radius: 4 }),
      sh('badge', 1040, 582, 30, 30, { sq: true, fill: C.G, stroke: 'none', text: 'H', fs: 18 }), TX('3.3 Tours', 1088, 586, 175, 12.5, { bold: true }),
      TX('Stock pièces de réparation neufs +\nStockage +Préparation des\ncommande et expédition', 1028, 618, 238, 13.5)];

    // 4. Distribution aval
    const f4 = sh('frame', 1385, 268, 222, 388, { fstyle: 'outline', title: '4. Distribution aval', titleColor: K, fs: 12, accent: C.Y, icon: 'camion', icon2: 'drapeauUE', isz: 24, radius: 10, sw: 3 });
    const lA = fitL(sh('list', 1394, 318, 204, 60, { num: 3, numColor: B, title: 'Importateurs Europe', tfs: 9.5, titleColor: K, bullet: 'dot', accent: K, fs: 9.5, pad: 4, gap: 0.1,
      text: '>Belgique, Estonie, Finlande, Hongrie, Lituanie, Luxembourg, Norvège, Pays-Bas, Pologne, Portugal, République tchèque, Royaume-Uni, Slovaquie, Suède\nFlux information : e-mail\nMode : route\nDépart à la demande\nDélai : 3 à 5 jours' }));
    const lB = fitL(sh('list', 1394, lA.y + lA.h + 2, 204, 50, { num: 2, numColor: C.Y, title: 'Filiales de distribution', tfs: 9.5, titleColor: K, bullet: 'dot', accent: K, fs: 9.5, pad: 4, gap: 0.1,
      text: '>Allemagne · Autriche · Italie · Espagne\nEDI • route • camion dédié mensuel\ndélai 3 jours' }));
    const r4a = sh('rect', 1390, 314, 212, lB.y + lB.h + 4 - 314, { fill: W, stroke: C.KM, sw: 1.2, radius: 4 });
    const lC = fitL(sh('list', 1394, r4a.y + r4a.h + 10, 204, 50, { num: 1, numColor: B, title: 'Réseau France', tfs: 9.5, titleColor: K, bullet: 'dot', accent: K, fs: 9.5, pad: 4, gap: 0.1,
      text: '170 points de vente + 65 réparateurs agréés\nFlux information : EDI\nMode : route\nDépart camion dédié mensuel\nDélai : 1 à 3 jours' }));
    const r4b = sh('rect', 1390, lC.y - 4, 212, lC.h + 8, { fill: W, stroke: C.KM, sw: 1.2, radius: 4 });
    f4.h = Math.max(388, r4b.y + r4b.h + 8 - f4.y);
    const dist = [r4a, lA, lB, I('drapeauUE', 1574, 320, 22, 22), r4b, lC, I('drapeauFR', 1574, lC.y + 1, 22, 22)];

    // GEODIS
    const geo = [sh('rect', 1298, 688, 186, 110, { fill: W, stroke: C.KM, sw: 2, radius: 6 }), PI('globe', 1308, 696, 32, B),
      TX('GEODIS', 1346, 697, 132, 20, { bold: true, align: 'center', color: B }),
      sh('rect', 1306, 734, 170, 56, { fill: C.BL, stroke: 'none', radius: 4, text: 'Lisraison aux garagistes\nRéception, expédition et\ntransport', fs: 11.5, bold: true })];

    // camions entre les blocs
    const trucks = [I('camion', 328, 342, 92, 40), I('semiRemorque', 328, 388, 92, 40), I('camion', 902, 393, 80, 36), I('semiRemorque', 902, 437, 80, 36),
      I('camion', 1284, 395, 82, 36), I('semiRemorque', 1284, 438, 82, 36), I('camion', 1133, 748, 72, 30), I('semiRemorque', 1133, 784, 72, 30),
      I('camion', 1518, 708, 60, 34, { rot: -90 }), I('semiRemorque', 1556, 708, 60, 34, { rot: -90 })];

    // flux (lignes à double flèche)
    const b1 = f1.y + f1.h, b3 = f3.y + f3.h, b4 = f4.y + f4.h;
    links.push(P([[140, 256], [140, 120], [316, 120]], both('financier')), P([[163, 256], [163, 157], [316, 157]], both('info')),
      L(628, 225, 628, 270, both('financier')), L(651, 225, 651, 270, both('info')),
      L(303, 381, 440, 381, both('physique')), L(303, 435, 440, 435, both('info')),
      L(884, 428, 1010, 428, both('physique')), L(884, 487, 1010, 487, both('info')),
      L(1276, 428, 1383, 428, both('physique')), L(1276, 486, 1383, 486, both('info')),
      P([[942, 188], [1141, 188], [1141, 276]], both('info')), P([[942, 157], [1208, 157], [1208, 276]], both('financier')),
      P([[942, 108], [1577, 108], [1577, 266]], both('financier')), P([[942, 131], [1545, 131], [1545, 266]], both('info')),
      P([[1093, b3 + 2], [1093, 777], [1296, 777]], both('physique')), P([[1143, b3 + 2], [1143, 742], [1296, 742]], both('info')),
      P([[1486, 742], [1516, 742], [1516, b4 + 2]], both('info')), P([[1486, 777], [1566, 777], [1566, b4 + 2]], both('physique')));

    // légende et lecture rapide
    const ly = Math.max(818, b1 + 20);
    const leg = [sh('rect', 18, ly, 580, 175, { fill: W, stroke: C.KM, sw: 2, radius: 8 }), TX('LÉGENDE DES FLUX :', 240, ly + 14, 340, 24, { bold: true, color: B }),
      TX('Flux physique', 28, ly + 52, 205, 22, { bold: true }), L(240, ly + 68, 447, ly + 68, { flow: 'physique', arrowEnd: true }),
      TX('Flux information', 28, ly + 95, 205, 22, { bold: true }), L(240, ly + 112, 447, ly + 112, { flow: 'info', arrowEnd: true }),
      TX('Flux financier', 28, ly + 138, 205, 22, { bold: true }), L(240, ly + 155, 447, ly + 155, { flow: 'financier', arrowEnd: true })];
    const lr = [sh('rect', 667, ly, 947, 178, { fill: W, stroke: C.KM, sw: 2, radius: 8 }), TX('LECTURE RAPIDE DU RÉSEAU ACTUEL :', 676, ly + 8, 520, 17, { bold: true, color: B })];
    [[766, 'horloge', C.RL, C.R, 'Lead time', '35 Jours'], [948, 'balance', C.YL, K, 'Appro.', '480 kg appro / véhicule ;\noverseas jusqu’à 45 j'], [1128, 'camion', C.GL, C.G, 'Aval', '1 remorque dédiée / mois'],
      [1312, 'parking', C.BL, B, 'Stock', 'parking Villeurbanne, Orleans et\nHUB'], [1522, 'globe', C.BL, B, 'GEODIS', 'Lisraison aux\ngaragistes']].forEach(function (c) {
      lr.push(I(c[1], c[0] - 34, ly + 34, 68, 68, { bg: 'circle', bgColor: c[2] }));
      lr.push(fitL(sh('list', c[0] - 115, ly + 108, 230, 50, { text: '#' + c[4] + '\n>' + c[5], bullet: 'none', align: 'center', hfs: 15, hcolor: c[3], fs: 12, pad: 2, gap: 0.1 })));
    });
    return els.concat([f1, f2, f3, f4], [l1], prod, park, dist, geo, trucks, leg, lr, links);
  }

  /* ---------- Exemple VSM — Magasin A « Avant » ---------- */
  function tplVSM() {
    const B = C.B, K = C.K, W = C.W, els = [];
    const tag = function (t, x, y, w, o) { return sh('rect', x, y, w, 15, Object.assign({ text: t, fs: 10, fill: C.RL, stroke: 'none', radius: 2, pad: 1 }, o || {})); };
    const star = function (x, y, s) { return I('etoile', x, y, s || 24, s || 24); };
    els.push(sh('frame', 10, 12, 1695, 982, { fstyle: 'outline', title: '', accent: C.KM, fill: 'none', sw: 1.5, radius: 16 }));
    els.push(sh('roundrect', 557, 22, 555, 76, { fill: C.BL, stroke: C.BM, sw: 1, text: 'VSM Magasin A " Avant "', fs: 38, bold: true, italic: true, pad: 0 }));
    // Infralog / Guichets
    els.push(sh('rect', 290, 142, 180, 98, { fill: W, stroke: B, sw: 1.5, radius: 10 }));
    els.push(I('usineSilo', 300, 146, 70, 64), tag('Infralog', 309, 214, 48), I('usineSilo', 389, 146, 70, 64), tag('Guichets', 399, 214, 48), star(440, 244, 26));
    // SD
    els.push(I('entrepot', 68, 380, 62, 62), I('baseDonnees', 113, 414, 46, 46), TX('SD', 84, 441, 30, 11, { bold: true }), star(160, 426));
    // PL quotidien
    els.push(I('camion', 333, 348, 95, 60), tag('PL Quotidien', 346, 410, 68));
    // stocks
    els.push(I('stockVSM', 343, 498, 74, 62), sh('rect', 334, 570, 88, 76, { fill: C.KL, stroke: 'none', radius: 0, text: '25 palettes\n36 colis\n9 demi\npalettes', fs: 13, pad: 2 }));
    els.push(I('stockVSM', 672, 492, 74, 62), sh('rect', 664, 583, 86, 56, { fill: C.KL, stroke: 'none', radius: 0, text: '22 palettes\nen moyenne', fs: 13, pad: 2 }));
    els.push(I('stockVSM', 1040, 494, 74, 62), sh('rect', 1032, 580, 87, 56, { fill: C.KL, stroke: 'none', radius: 0, text: '4 palettes\nen moyenne', fs: 13, pad: 2 }));
    // opérateurs
    els.push(I('personne', 514, 505, 50, 48), tag('Aiguillage', 512, 556, 54));
    els.push(I('binome', 830, 505, 66, 52), tag('Reversement', 830, 562, 66));
    els.push(I('personne', 1052, 275, 50, 48), tag('Informatique', 1044, 326, 66));
    els.push(I('binome', 1218, 505, 66, 52), tag('Mise en stock', 1218, 562, 68));
    // postes informatiques
    els.push(TX('Logistique2', 504, 362, 70, 10, { align: 'center' }), I('posteInfo', 513, 380, 52, 48), star(528, 340, 22));
    [[702, 'e-FCR'], [770, 'Fas Local'], [838, 'Fas interne'], [900, 'Obeya']].forEach(function (m) { els.push(TX(m[1], m[0] - 14, 338, 80, 10, { align: 'center' }), I('posteInfo', m[0], 364, 52, 48)); });
    els.push(star(712, 311, 22), star(822, 315, 22));
    // ERP et production
    els.push(tag('ERP', 1060, 128, 26), I('erp', 1040, 146, 74, 68));
    els.push(I('usineSilo', 1520, 290, 72, 68), tag('Production', 1469, 313, 80, { rot: -90 }), I('chariot', 1498, 384, 52, 56), I('chariot', 1348, 493, 62, 54));
    els.push(sh('databox', 1508, 519, 96, 100, { text: '\nStock CT\n', fs: 11, bold: true, stroke: K, sw: 1.5 }));
    // boîtes de données
    [[459, 594, 'CT= 3 mnt / palette\nTT= 5 à 24h ★\nETP = 1'], [784, 594, 'CT = 7,2 mnt / palette\nTT = 2 jours ★\nETP= 2'], [996, 367, 'CT = 9,41 mnt / palette\nTT = 24h ★\nETP=1'], [1162, 594, 'CT = 55,33 / palette\nTT= 72h ★\nETP = 2']]
      .forEach(function (d) { els.push(sh('databox', d[0], d[1], 160, 78, { text: d[2], fs: 10.5, stroke: K, sw: 1.5 })); });
    // ligne de temps
    els.push(P([[343, 737], [455, 737], [455, 790], [625, 790], [625, 743], [775, 743], [775, 790], [933, 790], [933, 743], [1010, 743], [1010, 790], [1120, 790], [1120, 743], [1165, 743], [1165, 790], [1318, 790], [1318, 735], [1520, 735]], { color: K, width: 1.5 }));
    [[360, 708, '24 h'], [495, 756, '3 mnt'], [668, 716, '2 jours'], [828, 760, '7,2 mnt'], [952, 716, '24h'], [1036, 760, '9,41 mnt'], [1124, 716, '72h'], [1214, 760, '55,33 mnt']]
      .forEach(function (t) { els.push(TX(t[2], t[0], t[1], 110, 15)); });
    els.push(sh('rect', 1400, 685, 204, 86, { fill: 'none', stroke: K, sw: 1.5, dash: 'dotted', radius: 4, text: 'Ratio = %', fs: 10, align: 'right' }));
    // légende
    els.push(L(90, 833, 240, 833, { flow: 'vsm-physique', arrowEnd: true }), TX('Flux physiques', 262, 824, 180, 13, { bold: true, italic: true }));
    els.push(L(90, 869, 240, 869, { flow: 'vsm-info', arrowEnd: true }), TX('Flux informations', 262, 860, 180, 13, { bold: true, italic: true }));
    els.push(L(90, 905, 240, 905, { flow: 'vsm-system', arrowEnd: true }), TX('Flux Informatiques', 262, 896, 180, 13, { bold: true, italic: true }));
    els.push(star(140, 921, 26), TX('QUICK WIN', 262, 926, 180, 13, { bold: true, italic: true }));
    // flux poussés
    els.push(L(627, 566, 805, 566, { flow: 'vsm-pousse', arrowEnd: true }), L(948, 563, 1182, 563, { flow: 'vsm-pousse', arrowEnd: true }), L(1312, 563, 1490, 563, { flow: 'vsm-pousse', arrowEnd: true }));
    // flux d'information
    els.push(P([[568, 528], [585, 528], [585, 480], [810, 480], [810, 530], [828, 530]], both('vsm-info', { label: 'AMM', fs: 10 })));
    els.push(P([[898, 530], [972, 530], [972, 300], [1048, 300]], both('vsm-info', { label: 'AMM', fs: 10, lt: 0.42 })));
    els.push(P([[1104, 300], [1250, 300], [1250, 503]], both('vsm-info', { label: 'Listes de\nmise en stock', fs: 10, lt: 0.66 })));
    // flux informatiques
    els.push(L(539, 502, 539, 432, { flow: 'vsm-system', arrowEnd: true }));
    els.push(P([[863, 503], [863, 452], [727, 452], [727, 416]], { flow: 'vsm-system', arrowEnd: true }), P([[863, 452], [795, 452], [795, 416]], { flow: 'vsm-system', arrowEnd: true }));
    els.push(L(863, 452, 863, 416, { flow: 'vsm-system', arrowEnd: true }), P([[863, 452], [925, 452], [925, 416]], { flow: 'vsm-system', arrowEnd: true }));
    els.push(L(1077, 273, 1077, 216, { flow: 'vsm-system', arrowEnd: true, label: 'Saisie pour crediter client', fs: 11 }));
    els.push(P([[1036, 200], [755, 200], [755, 222], [474, 222]], { flow: 'vsm-system', arrowEnd: true, label: 'crédit du client', fs: 15, lt: 0.62 }));
    els.push(L(474, 168, 1034, 178, { flow: 'vsm-system', arrowEnd: true, label: 'Création Reversement', fs: 15, lt: 0.42 }));
    els.push(P([[1555, 288], [1555, 180], [1118, 180]], { flow: 'vsm-system', arrowEnd: true }));
    els.push(L(1555, 517, 1120, 196, { flow: 'vsm-system', arrowEnd: true, label: 'Mouvements\ninformatiques', fs: 12, lt: 0.45 }));
    // flux physiques
    els.push(P([[113, 378], [113, 190], [288, 190]], both('vsm-physique')), P([[113, 462], [113, 528], [341, 528]], both('vsm-physique')));
    els.push(L(380, 242, 380, 346, both('vsm-physique')), L(380, 428, 380, 496, both('vsm-physique')));
    els.push(L(1580, 362, 1580, 517, both('vsm-physique', { label: 'Commandes prod', fs: 10, lt: 0.6 })));
    return els;
  }

  /* ---------- Modèle PDCA ---------- */
  function tplPDCA() {
    const ph = [
      { z: 'A', t: 'A — Act · Agir', c: C.R, x: 0, y: 0, ex: 'Standardiser ce qui fonctionne\nPartager les bonnes pratiques\nLancer le cycle suivant' },
      { z: 'P', t: 'P — Plan · Planifier', c: C.B, x: 880, y: 0, ex: 'Définir le problème et l’objectif\nAnalyser les causes\nPlanifier les actions (qui, quoi, quand)' },
      { z: 'C', t: 'C — Check · Vérifier', c: C.Y, x: 0, y: 400, ex: 'Mesurer les résultats\nComparer à l’objectif' },
      { z: 'D', t: 'D — Do · Réaliser', c: C.G, x: 880, y: 400, ex: 'Mettre en œuvre les actions\nFormer les équipes' }
    ];
    const els = [TX('Roue PDCA', 0, -100, 1440, 36, { bold: true })];
    ph.forEach(function (p) { els.push(sh('frame', p.x, p.y, 560, 360, { fstyle: 'band', title: p.t, letter: p.z, accent: p.c, zone: p.z })); });
    ph.forEach(function (p) { els.push(sh('list', p.x + 20, p.y + 66, 520, 270, { zone: p.z, accent: p.c, text: p.ex, bullet: 'check', fs: 16 })); });
    els.push(AL.mk.widget('pdca-wheel', 580, 240, 280, 280));
    return els;
  }

  /* ---------- Tableau Kanban ---------- */
  const KB = {
    navy: '#1E2A4A', ink: '#111827', text: '#374151', font: 'Segoe UI',
    cols: [
      { t: 'À faire', icon: 'kbListe', head: '#5C6B86', body: '#EDF0F5', line: '#D9DFE8' },
      { t: 'En cours', icon: 'kbPlay', head: '#1F6FE5', body: '#E4EEFC', line: '#C9DAF6' },
      { t: 'En revue', icon: 'kbLoupe', head: '#F28C1A', body: '#FCEADB', line: '#F4D2B3' },
      { t: 'Terminé', icon: 'kbCheck', head: '#2E9E4B', body: '#E3F3E6', line: '#C4E3CB' }
    ],
    /* catégorie : couleur du liseré, fond et texte de l'étiquette */
    cat: {
      Production: ['#2563EB', '#E3ECFD', '#1E4FB8'], Qualité: ['#22A045', '#DDF3E3', '#17803A'], Maintenance: ['#F59E0B', '#FDEFD6', '#A86400'],
      Logistique: ['#7C3AED', '#EDE5FD', '#5B21B6'], Sécurité: ['#14A3A0', '#D9F2F1', '#0E7C79'], IT: ['#3B3FB8', '#E2E3FA', '#2E318F'],
      Achats: ['#64748B', '#E7EBF0', '#475569'], Formation: ['#0EA5E9', '#DDF1FB', '#0369A1']
    }
  };
  AL.KB = KB;
  /* Décor du bandeau : silhouette d'un site industriel */
  const KB_SKY = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 228"><defs><linearGradient id="f" x1="0" x2="1"><stop offset="0" stop-color="#EEF3F8"/><stop offset=".35" stop-color="#EEF3F8" stop-opacity="0"/></linearGradient></defs><g fill="#A7BCD2">' +
    '<rect x="40" y="70" width="16" height="158"/><rect x="36" y="62" width="24" height="10" rx="2"/><rect x="74" y="40" width="12" height="188"/><rect x="71" y="34" width="18" height="8" rx="2"/>' +
    '<rect x="110" y="96" width="34" height="132" rx="8"/><rect x="122" y="80" width="10" height="18"/><rect x="160" y="120" width="56" height="108" rx="6"/><circle cx="252" cy="160" r="34"/><rect x="246" y="190" width="12" height="38"/>' +
    '<rect x="300" y="52" width="22" height="176" rx="6"/><rect x="296" y="46" width="30" height="8" rx="2"/><rect x="336" y="88" width="18" height="140" rx="5"/><rect x="368" y="130" width="70" height="98" rx="8"/><rect x="452" y="74" width="14" height="154"/><rect x="448" y="66" width="22" height="9" rx="2"/>' +
    '<rect x="0" y="186" width="500" height="42"/></g><g fill="none" stroke="#A7BCD2" stroke-width="3"><path d="M56 150H110M144 140H160M216 170H218M286 160H300M322 120H336M354 150H368M438 160H452"/><path d="M90 110H300" stroke-width="2"/><path d="M60 72L74 46M322 56L336 92"/></g>' +
    '<rect width="500" height="228" fill="url(#f)"/></svg>');
  function kbUseFont(on) { AL.R.useFont(on ? { font: KB.font } : null); }
  function kbChip(tag, x, y) {
    const c = KB.cat[tag] || KB.cat.Production;
    const w = Math.ceil(AL.R.tw(tag, 20, false)) + 24;
    return sh('rect', x, y, w, 32, { text: tag, fill: c[1], stroke: 'none', sw: 0, radius: 8, color: c[2], fs: 20, pad: 0 });
  }
  function kbDate(d, x, y) { return [PI('calendar', x, y + 2, 22, '#4B5563'), TX(d, x + 30, y, 170, 20, { color: '#374151', pad: 0 })]; }
  /* Carte de tâche (un groupe) : done = terminée, compact = étiquette et date sur la même ligne */
  function kbCard(x, y, w, o) {
    const g = 'kb' + uid(), c = KB.cat[o.tag] || KB.cat.Production, els = [];
    const left = x + (o.done ? 72 : 26), tW = x + w - 92 - left;
    const title = TX(o.t, left, y + 16, tW, 23.5, { bold: true, color: KB.ink, pad: 0 });
    const cy = title.y + title.h + 8, body = [];
    let h;
    if (o.done) { body.push.apply(body, kbDate(o.d, left, cy + 2)); h = cy + 24 + 18 - y; }
    else if (o.compact) { const ch = kbChip(o.tag, left, cy); body.push(ch); body.push.apply(body, kbDate(o.d, left + ch.w + 16, cy + 5)); h = cy + 32 + 16 - y; }
    else { const ch = kbChip(o.tag, left, cy); body.push(ch); body.push.apply(body, kbDate(o.d, left, cy + 42)); h = cy + 42 + 24 + 16 - y; }
    h = Math.max(h, 96);
    els.push(sh('rect', x, y, w, h, { fill: '#FFFFFF', stroke: '#E3E8EF', sw: 1, radius: 14, shadow: true }));
    if (o.done) els.push(I('kbFait', x + 22, y + 14, 38, 38));
    else els.push(sh('rect', x, y, 8, h, { fill: c[0], stroke: 'none', sw: 0, radius: 4 }));
    els.push(title); els.push.apply(els, body);
    els.push(I(o.av || 'avatarHomme1', x + w - 82, y + (h - 66) / 2, 66, 66));
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function kbColumn(x, y, w, h, c, n) {
    const g = 'kb' + uid(), els = [
      sh('rect', x, y, w, h, { fill: c.body, stroke: c.line, sw: 1.5, radius: 20 }),
      sh('rect', x, y, w, 88, { fill: c.head, stroke: 'none', sw: 0, radius: 20 }),
      sh('rect', x, y + 48, w, 40, { fill: c.head, stroke: 'none', sw: 0, radius: 0 }),
      I(c.icon, x + 24, y + 20, 48, 48),
      sh('text', x + 90, y + 14, w - 190, 60, { text: c.t, fs: 36, bold: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 }),
      sh('ellipse', x + w - 76, y + 19, 50, 50, { text: String(n), fill: '#FFFFFF', stroke: 'none', sw: 0, fs: 26, bold: true, color: c.head, pad: 0 })
    ];
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function kbKpi(x, y, icon, n, label) {
    const g = 'kb' + uid(); let fs = 42, lfs = 23;
    while (fs > 24 && AL.R.tw(n, fs, true) > 172) fs -= 2;
    while (lfs > 16 && AL.R.tw(label, lfs, false) > 174) lfs -= 1;
    const els = [sh('rect', x, y, 190, 176, { fill: '#FFFFFF', stroke: '#E3E8EF', sw: 1.2, radius: 22, shadow: true }),
      I(icon, x + 66, y + 16, 58, 58),
      sh('text', x, y + 78, 190, 50, { text: n, fs: fs, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }),
      sh('text', x + 6, y + 128, 178, 34, { text: label, fs: lfs, color: KB.ink, align: 'center', valign: 'middle', pad: 0 })];
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function kbHead(icon, title, sub) {
    let sfs = 37, tfs = 64;
    while (tfs > 38 && AL.R.tw(title, tfs, true) > 596) tfs -= 2;
    while (sfs > 22 && AL.R.tw(sub, sfs, false) > 596) sfs -= 1;
    return [sh('rect', 0, 0, 1940, 1300, { fill: '#EEF3F8', stroke: 'none', sw: 0, radius: 0, locked: true }),
      AL.mk.image(KB_SKY, 1440, 0, 500, 228, { opacity: 0.6, locked: true }),
      I(icon, 20, 22, 154, 154),
      sh('text', 196, 30, 600, 84, { text: title, fs: tfs, bold: true, color: KB.navy, align: 'left', valign: 'middle', pad: 0 }),
      sh('text', 198, 118, 600, 50, { text: sub, fs: sfs, italic: true, color: KB.navy, align: 'left', valign: 'middle', pad: 0 })];
  }
  function kbBox(x, y, w, h, o) { return sh('rect', x, y, w, h, Object.assign({ fill: '#FFFFFF', stroke: '#E3E8EF', sw: 1.2, radius: 18, shadow: true }, o || {})); }
  function kbGoal(x, y, w, h, text, fs) {
    const g = 'kb' + uid(), els = [kbBox(x, y, w, h, { fill: '#E6F4EA', stroke: '#BFE3C8', sw: 1.5, shadow: false }), I('kbTrophee', x + 24, y + (h - 100) / 2, 100, 100),
      TX('Objectif', x + 146, y + 22, w - 170, 28, { bold: true, color: KB.ink, pad: 0 }), TX(text, x + 146, y + 64, w - 166, fs || 25, { color: KB.ink, pad: 0 })];
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function kbProgress(x, y, w, h, pct) {
    const g = 'kb' + uid(), tw2 = w - 220, els = [kbBox(x, y, w, h), TX('Avancement global', x + 24, y + 18, w - 48, 28, { bold: true, color: KB.ink, pad: 0 }),
      sh('rect', x + 24, y + 86, tw2, 38, { fill: '#E2E6EC', stroke: 'none', sw: 0, radius: 19 }),
      sh('rect', x + 24, y + 86, Math.max(38, tw2 * pct / 100), 38, { fill: '#22A045', stroke: 'none', sw: 0, radius: 19 }),
      sh('text', x + w - 186, y + 66, 170, 76, { text: pct + ' %', fs: 50, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 })];
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function kbFont(els) { els.forEach(function (e) { if (e.type === 'shape') e.font = KB.font; }); return els; }
  function tplKanban() {
    kbUseFont(true);
    const els = kbHead('kbCible', 'Tableau Kanban', 'Visualiser • Prioriser • Avancer');
    [[806, 'kbTaches', '12', 'Total tâches'], [1024, 'kbEnCours', '5', 'En cours'], [1242, 'kbRevue', '3', 'En revue'], [1462, 'kbFait', '4', 'Terminées']].forEach(function (k) { [].push.apply(els, kbKpi(k[0], 22, k[1], k[2], k[3])); });
    const data = [
      [{ t: 'Mettre à jour la procédure de sécurité', tag: 'Sécurité', d: '28/11/2026', av: 'avatarHomme1' }, { t: 'Commander les pièces de rechange convoyeur', tag: 'Maintenance', d: '29/11/2026', av: 'avatarFemme1' },
        { t: 'Optimiser le stock cantilevers', tag: 'Logistique', d: '30/11/2026', av: 'avatarHomme2' }, { t: 'Analyser les arrêts machine', tag: 'Production', d: '01/12/2026', av: 'avatarFemme2' }],
      [{ t: 'Réduire les temps de changement de série', tag: 'Production', d: '27/11/2026', av: 'avatarHomme3' }, { t: 'Améliorer le flux logistique', tag: 'Logistique', d: '28/11/2026', av: 'avatarFemme3' },
        { t: 'Déployer la nouvelle version du site', tag: 'IT', d: '29/11/2026', av: 'avatarHomme4' }, { t: 'Contrôler la qualité des pièces produites', tag: 'Qualité', d: '30/11/2026', av: 'avatarFemme4', compact: true },
        { t: 'Former les opérateurs', tag: 'Formation', d: '01/12/2026', av: 'avatarHomme5', compact: true }],
      [{ t: 'Réaliser un audit 5S atelier', tag: 'Qualité', d: '27/11/2026', av: 'avatarFemme5' }, { t: 'Valider le nouveau fournisseur', tag: 'Achats', d: '28/11/2026', av: 'avatarHomme2' },
        { t: 'Vérifier la conformité des racks', tag: 'Sécurité', d: '29/11/2026', av: 'avatarHomme3' }],
      [{ t: 'Nettoyer la zone de stockage', d: '24/11/2026', av: 'avatarFemme1', done: true }, { t: 'Mettre à jour le plan de maintenance', d: '25/11/2026', av: 'avatarHomme2', done: true },
        { t: 'Réparer le convoyeur C3', d: '26/11/2026', av: 'avatarHomme3', done: true }, { t: 'Optimiser la commande fournisseur', d: '26/11/2026', av: 'avatarFemme3', done: true }]
    ];
    const X = [8, 494, 980, 1466], W = 464, TOP = 236;
    let bottom = 0;
    const cards = data.map(function (list, i) {
      let y = TOP + 88 + 16; const out = [];
      list.forEach(function (o) { const c = kbCard(X[i] + 16, y, W - 32, o); [].push.apply(out, c); y += c[0].h + 14; });
      if (i === 0) { out.push(sh('rect', X[0] + 16, y, W - 32, 44, { text: '+  Ajouter une tâche', fill: '#DCE3EC', stroke: 'none', sw: 0, radius: 10, fs: 21, color: '#374151' })); y += 44 + 14; }
      bottom = Math.max(bottom, y);
      return out;
    });
    const H = Math.max(830, bottom + 2 - TOP);
    data.forEach(function (list, i) { [].push.apply(els, kbColumn(X[i], TOP, W, H, KB.cols[i], list.length)); });
    cards.forEach(function (c) { [].push.apply(els, c); });
    const Y0 = TOP + H + 16, g = 'kb' + uid();
    const leg = [kbBox(8, Y0, 448, 150), TX('Légende', 28, Y0 + 12, 300, 28, { bold: true, color: KB.ink, pad: 0 })];
    [['Production', 0, 0], ['Qualité', 0, 1], ['Maintenance', 0, 2], ['Logistique', 0, 3], ['Sécurité', 1, 0], ['IT', 1, 1]].forEach(function (q) {
      const lx = 30 + q[1] * 224, ly = Y0 + 56 + q[2] * 22;
      leg.push(sh('ellipse', lx, ly + 4, 14, 14, { fill: KB.cat[q[0]][0], stroke: 'none', sw: 0 }), TX(q[0], lx + 22, ly - 1, 180, 19, { color: KB.ink, pad: 0 }));
    });
    leg.forEach(function (e) { e.group = g; });
    [].push.apply(els, leg);
    [].push.apply(els, kbProgress(476, Y0, 754, 150, 67));
    [].push.apply(els, kbGoal(1250, Y0, 680, 150, 'Réduire de 50 % le temps d’arrêt\nd’ici fin décembre 2026.'));
    els[0].h = Y0 + 150 + 12;
    kbUseFont(false);
    return kbFont(els);
  }
  /* Éléments à insérer depuis le menu vertical du Kanban */
  const KB_INS = {
    task: function () { kbUseFont(true); const e = kbCard(0, 0, 432, { t: 'Nouvelle tâche', tag: 'Production', d: '01/12/2026', av: 'avatarHomme1' }); kbUseFont(false); return kbFont(e); },
    done: function () { kbUseFont(true); const e = kbCard(0, 0, 432, { t: 'Tâche terminée', d: '01/12/2026', av: 'avatarFemme1', done: true }); kbUseFont(false); return kbFont(e); },
    column: function () { kbUseFont(true); const e = kbColumn(0, 0, 464, 600, { t: 'Nouvelle colonne', icon: 'kbListe', head: '#5C6B86', body: '#EDF0F5', line: '#D9DFE8' }, 0); kbUseFont(false); return kbFont(e); },
    kpi: function () { kbUseFont(true); const e = kbKpi(0, 0, 'kbTaches', '0', 'Indicateur'); kbUseFont(false); return kbFont(e); },
    progress: function () { kbUseFont(true); const e = kbProgress(0, 0, 754, 150, 50); kbUseFont(false); return kbFont(e); },
    goal: function () { kbUseFont(true); const e = kbGoal(0, 0, 680, 150, 'Décrire l’objectif chiffré\net la date visée.'); kbUseFont(false); return kbFont(e); }
  };

  /* ---------- Démarche 5S ---------- */
  const S5 = [
    { n: '1', jp: 'Seiri', fr: 'Trier', c: '#DC2626', body: '#FCE9E9', line: '#F4C6C6', ui: 'filter', obj: 'Séparer l’utile de l’inutile et éliminer le superflu.', act: ['Étiquetage rouge des objets inutiles', 'Zone de tri pour les objets en attente', 'Évacuation des rebuts'], note: 4 },
    { n: '2', jp: 'Seiton', fr: 'Ranger', c: '#F28C1A', body: '#FCEEDD', line: '#F4D5B3', ui: 'shelves', obj: 'Une place pour chaque chose, chaque chose à sa place.', act: ['Marquage au sol des allées', 'Tableau d’ombres pour les outils', 'Étiquetage des emplacements'], note: 3 },
    { n: '3', jp: 'Seiso', fr: 'Nettoyer', c: '#D29A06', body: '#FCF4DA', line: '#F0DEA2', ui: 'broom', obj: 'Nettoyer et inspecter pour détecter les anomalies.', act: ['Plan de nettoyage par zone', 'Nettoyage-inspection quotidien', 'Suppression des sources de salissure'], note: 4 },
    { n: '4', jp: 'Seiketsu', fr: 'Standardiser', c: '#2E9E4B', body: '#E3F3E6', line: '#C4E3CB', ui: 'clipboard', obj: 'Fixer les règles et rendre les standards visibles.', act: ['Standards visuels affichés au poste', 'Code couleur des zones', 'Check-list 5S par poste'], note: 3 },
    { n: '5', jp: 'Shitsuke', fr: 'Respecter', c: '#1F6FE5', body: '#E4EEFC', line: '#C9DAF6', ui: 'award', obj: 'Faire vivre la démarche et progresser chaque jour.', act: ['Audit 5S mensuel', 'Formation des nouveaux arrivants', 'Affichage des résultats'], note: 4 }
  ];
  AL.S5 = S5;
  function s5Action(x, y, w, text, c) {
    const g = 's5' + uid(), t = TX(text, x + 58, y + 14, w - 74, 21, { color: KB.ink, pad: 0 }), h = Math.max(62, t.h + 28);
    t.y = y + (h - t.h) / 2;
    const els = [sh('rect', x, y, w, h, { fill: '#FFFFFF', stroke: '#E3E8EF', sw: 1, radius: 12, shadow: true }),
      sh('rect', x + 16, y + (h - 28) / 2, 28, 28, { text: '✓', fill: c, stroke: 'none', sw: 0, radius: 7, color: '#FFFFFF', bold: true, fs: 18, pad: 0 }), t];
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function s5Score(x, y, note, c) {
    const g = 's5' + uid(), els = [TX('Note', x, y + 2, 80, 22, { bold: true, color: KB.ink, pad: 0 })];
    for (let i = 0; i < 5; i++) els.push(sh('rect', x + 76 + i * 36, y, 28, 28, { fill: i < note ? c : '#E2E6EC', stroke: 'none', sw: 0, radius: 7 }));
    els.push(TX(note + ' / 5', x + 268, y + 1, 80, 23, { bold: true, color: c, pad: 0 }));
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function s5Photo(x, y, w, h, label, c) {
    const g = 's5' + uid(), els = [sh('rect', x, y, w, h, { fill: '#F3F5F8', stroke: '#A3AEBD', sw: 2, dash: 'dashed', radius: 14 }),
      PI('camera', x + w / 2 - 28, y + h / 2 - 22, 56, '#8A96A8'),
      sh('rect', x + 14, y + 12, Math.ceil(AL.R.tw(label, 20, true)) + 28, 34, { text: label, fill: c, stroke: 'none', sw: 0, radius: 8, color: '#FFFFFF', bold: true, fs: 20, pad: 0 })];
    els.forEach(function (e) { e.group = g; });
    return els;
  }
  function tpl5S() {
    kbUseFont(true);
    const els = kbHead('cs5S', 'Démarche 5S', 'Organiser • Améliorer • Pérenniser');
    const avg = S5.reduce(function (a, s) { return a + s.note; }, 0) / S5.length;
    [[806, 'kbJauge', String(avg.toFixed(1)).replace('.', ',') + ' / 5', 'Score global'], [1024, 'kbAtelier', 'Atelier A', 'Zone auditée'], [1242, 'kbCalendrier', '24/11/2026', 'Dernier audit'], [1462, 'kbTaches', '7', 'Actions ouvertes']]
      .forEach(function (k) { [].push.apply(els, kbKpi(k[0], 22, k[1], k[2], k[3])); });
    const W = 372, TOP = 236, cols = [], acts = [];
    let bottom = 0;
    S5.forEach(function (s, i) {
      const x = 8 + i * 388, g = 's5' + uid(), col = [];
      const obj = TX(s.obj, x + 20, TOP + 262, W - 40, 23, { color: KB.ink, align: 'center', pad: 0 });
      let y = obj.y + obj.h + 18;
      const lab = TX('Actions', x + 20, y, 200, 23, { bold: true, color: s.c, pad: 0 });
      y += lab.h + 10;
      s.act.forEach(function (a) { const e = s5Action(x + 16, y, W - 32, a, s.c); [].push.apply(acts, e); y += e[0].h + 10; });
      const sc = s5Score(x + 20, y + 10, s.note, s.c);
      y += 10 + 28 + 22;
      bottom = Math.max(bottom, y);
      col.push({ x: x, s: s, g: g, obj: obj, lab: lab, sc: sc });
      cols.push(col[0]);
    });
    const H = bottom - TOP;
    cols.forEach(function (c) {
      const x = c.x, s = c.s, e = [
        sh('rect', x, TOP, W, H, { fill: s.body, stroke: s.line, sw: 1.5, radius: 20 }),
        sh('rect', x, TOP, W, 120, { fill: s.c, stroke: 'none', sw: 0, radius: 20 }),
        sh('rect', x, TOP + 70, W, 50, { fill: s.c, stroke: 'none', sw: 0, radius: 0 }),
        sh('ellipse', x + 20, TOP + 30, 60, 60, { text: s.n, fill: '#FFFFFF', stroke: 'none', sw: 0, fs: 32, bold: true, color: s.c, pad: 0 }),
        sh('text', x + 96, TOP + 18, W - 110, 34, { text: s.jp, fs: 24, italic: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 }),
        sh('text', x + 96, TOP + 52, W - 110, 52, { text: s.fr, fs: 38, bold: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 }),
        sh('ellipse', x + W / 2 - 52, TOP + 140, 104, 104, { fill: '#FFFFFF', stroke: s.c, sw: 3 }),
        PI(s.ui, x + W / 2 - 30, TOP + 162, 60, s.c),
        c.obj, c.lab].concat(c.sc);
      e.forEach(function (q) { q.group = c.g; });
      [].push.apply(els, e);
    });
    [].push.apply(els, acts);
    const Y0 = bottom + 16, BH = 240;
    const ph = [kbBox(8, Y0, 760, BH), TX('Avant / Après', 30, Y0 + 16, 400, 28, { bold: true, color: KB.ink, pad: 0 })];
    const gp = 's5' + uid(); ph.forEach(function (e) { e.group = gp; });
    [].push.apply(els, ph);
    [].push.apply(els, s5Photo(30, Y0 + 66, 348, 156, 'Avant', '#DC2626'));
    [].push.apply(els, s5Photo(398, Y0 + 66, 348, 156, 'Après', '#2E9E4B'));
    const res = [kbBox(784, Y0, 630, BH), TX('Résultats de l’audit', 806, Y0 + 16, 560, 28, { bold: true, color: KB.ink, pad: 0 })], gr = 's5' + uid();
    S5.forEach(function (s, i) {
      const ry = Y0 + 68 + i * 33;
      res.push(TX(s.n + 'S  ' + s.fr, 806, ry, 190, 20, { color: KB.ink, pad: 0 }),
        sh('rect', 1000, ry + 3, 320, 20, { fill: '#E2E6EC', stroke: 'none', sw: 0, radius: 10 }),
        sh('rect', 1000, ry + 3, 320 * s.note / 5, 20, { fill: s.c, stroke: 'none', sw: 0, radius: 10 }),
        TX(s.note + ' / 5', 1334, ry, 70, 20, { bold: true, color: KB.ink, pad: 0 }));
    });
    res.forEach(function (e) { e.group = gr; });
    [].push.apply(els, res);
    [].push.apply(els, kbGoal(1430, Y0, 500, BH, 'Atteindre 4 / 5\nsur chaque S\nd’ici fin mars 2027.', 24));
    els[0].h = Y0 + BH + 12;
    kbUseFont(false);
    return kbFont(els);
  }
  const S5_INS = {
    action: function () { kbUseFont(true); const e = s5Action(0, 0, 340, 'Nouvelle action', '#1F6FE5'); kbUseFont(false); return kbFont(e); },
    photo: function () { kbUseFont(true); const e = s5Photo(0, 0, 348, 156, 'Photo', '#1F6FE5'); kbUseFont(false); return kbFont(e); },
    score: function () { kbUseFont(true); const e = s5Score(0, 0, 3, '#1F6FE5'); kbUseFont(false); return kbFont(e); },
    goal: function () { kbUseFont(true); const e = kbGoal(0, 0, 500, 200, 'Décrire l’objectif chiffré\net la date visée.'); kbUseFont(false); return kbFont(e); }
  };

  /* ---------- Aides communes aux tableaux de pilotage ---------- */
  function grp(els, p) { const g = (p || 'tb') + uid(); els.forEach(function (e) { e.group = g; }); return els; }
  function fitFs(t, fs, maxW, bold, min) { while (fs > (min || 12) && AL.R.tw(t, fs, bold) > maxW) fs -= 1; return fs; }
  /* Panneau avec bandeau de couleur */
  function pnl(x, y, w, h, t, c, o) {
    o = o || {};
    const hh = o.hh || 62, els = [sh('rect', x, y, w, h, { fill: o.body || '#FFFFFF', stroke: o.line || '#E3E8EF', sw: 1.2, radius: 18, shadow: !o.body }),
      sh('rect', x, y, w, hh, { fill: c, stroke: 'none', sw: 0, radius: 18 }), sh('rect', x, y + hh - 20, w, 20, { fill: c, stroke: 'none', sw: 0, radius: 0 })];
    let tx = x + 22;
    if (o.ui) { els.push(PI(o.ui, x + 18, y + (hh - 32) / 2, 32, '#FFFFFF')); tx = x + 62; }
    if (o.icon) { els.push(I(o.icon, x + 14, y + (hh - 44) / 2, 44, 44)); tx = x + 68; }
    if (o.badge) { els.push(sh('ellipse', x + 14, y + (hh - 42) / 2, 42, 42, { text: o.badge, fill: '#FFFFFF', stroke: 'none', sw: 0, fs: 22, bold: true, color: c, pad: 0 })); tx = x + 68; }
    els.push(sh('text', tx, y, x + w - 14 - tx, hh, { text: t, fs: fitFs(t, o.fs || 27, x + w - 18 - tx, true, 18), bold: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 }));
    return els;
  }
  function chipEl(t, x, y, bg, fg, o) {
    o = o || {}; const fs = o.fs || 18, w = o.w || Math.ceil(AL.R.tw(t, fs, true)) + 26;
    return sh('rect', x, y, w, o.h || 30, { text: t, fill: bg, stroke: o.stroke || 'none', sw: o.stroke ? 1.5 : 0, radius: (o.h || 30) / 2, color: fg, fs: fs, bold: true, pad: 0 });
  }
  /* Tableau : cellules texte, ou objet { els: function (x, y, w, h) } pour un contenu dessiné */
  function tbl(x, y, cols, rh, head, rows, o) {
    o = o || {};
    const els = [], hc = o.head || KB.navy, W = cols.reduce(function (a, b) { return a + b; }, 0), hh = o.hh || rh;
    els.push(sh('rect', x, y, W, hh, { fill: hc, stroke: 'none', sw: 0, radius: 10 }), sh('rect', x, y + hh - 10, W, 10, { fill: hc, stroke: 'none', sw: 0, radius: 0 }));
    let cx = x;
    head.forEach(function (t, i) {
      if (typeof t === 'object') [].push.apply(els, t.els(cx, y, cols[i], hh));
      else if (t) els.push(sh('text', cx, y, cols[i], hh, { text: t, fs: fitFs(t, o.hfs || 18, cols[i] - 12, true, 13), bold: true, color: '#FFFFFF', align: (o.halign && o.halign[i]) || 'center', valign: 'middle', pad: 6 }));
      cx += cols[i];
    });
    rows.forEach(function (r, j) {
      const ry = y + hh + j * rh, last = o.total && j === rows.length - 1;
      els.push(sh('rect', x, ry, W, rh, { fill: last ? '#E6ECF4' : j % 2 ? '#F6F8FB' : '#FFFFFF', stroke: '#E3E8EF', sw: 1, radius: 0 }));
      cx = x;
      r.forEach(function (v, i) {
        if (v != null && v !== '') {
          if (typeof v === 'object') [].push.apply(els, v.els(cx, ry, cols[i], rh));
          else els.push(sh('text', cx, ry, cols[i], rh, { text: String(v), fs: (o.fsc && o.fsc[i]) || o.fs || 18, color: (o.colc && o.colc[i]) || KB.ink, align: (o.align && o.align[i]) || 'left', valign: 'middle', pad: 10, bold: last || !!(o.bold && o.bold[i]) }));
        }
        cx += cols[i];
      });
    });
    return els;
  }
  function chipCell(t, bg, fg) { return { els: function (x, y, w, h) { const cw = Math.min(w - 12, Math.ceil(AL.R.tw(t, 16, true)) + 24); return [chipEl(t, x + (w - cw) / 2, y + (h - 30) / 2, bg, fg, { w: cw, fs: 16 })]; } }; }
  const STATUT = { 'À faire': ['#E7EBF0', '#475569'], 'En cours': ['#E4EEFC', '#1E4FB8'], 'Fait': ['#DDF3E3', '#17803A'] };
  /* Petit histogramme avec ligne d'objectif */
  function bars(x, y, w, h, vals, max, col, target, min) {
    min = min || 0;
    const els = [sh('rect', x, y + h, w, 2, { fill: '#C9D1DC', stroke: 'none', sw: 0, radius: 0 })], n = vals.length, gap = w / n, bw = gap * 0.6;
    vals.forEach(function (v, i) {
      const bh = Math.max(3, h * (v - min) / (max - min));
      els.push(sh('rect', x + i * gap + (gap - bw) / 2, y + h - bh, bw, bh, { fill: typeof col === 'function' ? col(v, i) : col, stroke: 'none', sw: 0, radius: 4 }));
    });
    if (target != null) { const ty = y + h - h * (target - min) / (max - min); els.push(L(x - 6, ty, x + w + 6, ty, { color: '#DC2626', width: 2.5, style: 'dashed' })); }
    return els;
  }
  function infoStrip(x, y, w, h, items) {
    const els = [kbBox(x, y, w, h)], cw = (w - 24) / items.length;
    items.forEach(function (it, i) {
      const cx = x + 18 + i * cw;
      if (i) els.push(sh('rect', cx - 10, y + 18, 1.5, h - 36, { fill: '#E3E8EF', stroke: 'none', sw: 0, radius: 0 }));
      els.push(TX(it[0], cx, y + 16, cw - 20, 18, { color: '#6B7280', pad: 0 }));
      if (it[2]) { let ccx = cx; it[2].forEach(function (c) { const e = chipEl(c[0], ccx, y + 46, c[1], c[2], { stroke: c[3] }); els.push(e); ccx += e.w + 10; }); }
      else els.push(TX(it[1], cx, y + 44, cw - 20, fitFs(it[1], 23, cw - 22, true, 16), { bold: true, color: KB.ink, pad: 0 }));
    });
    return grp(els);
  }
  function kpis(list) { const out = []; list.forEach(function (k, i) { [].push.apply(out, kbKpi(806 + i * 218 + (i === 3 ? 2 : 0), 22, k[0], k[1], k[2])); }); return out; }
  function card(x, y, w, h, o) { return sh('rect', x, y, w, h, Object.assign({ fill: '#FFFFFF', stroke: '#E3E8EF', sw: 1, radius: 12, shadow: true }, o || {})); }
  function finish(els) { kbUseFont(false); return kbFont(els); }

  /* ---------- Analyse de déroulement ---------- */
  const ADS = [{ k: 'adOp', t: 'Opération', c: '#2E9E4B' }, { k: 'adTr', t: 'Transport', c: '#1F6FE5' }, { k: 'adCo', t: 'Contrôle', c: '#F28C1A' }, { k: 'adAt', t: 'Attente', c: '#DC2626' }, { k: 'adSt', t: 'Stockage', c: '#7C3AED' }];
  function tplDeroul() {
    kbUseFont(true);
    const steps = [
      ['Attente du camion à quai', 3, 0, 15, 'Créneau non respecté'], ['Déchargement des palettes', 0, 0, 12, ''], ['Transfert vers la zone de contrôle', 1, 25, 3, ''],
      ['Contrôle quantité et bon de livraison', 2, 0, 8, ''], ['Attente de l’étiquetage', 3, 0, 20, 'Étiqueteuse occupée'], ['Étiquetage des palettes', 0, 0, 6, ''],
      ['Transfert vers le magasin', 1, 60, 5, ''], ['Contrôle qualité visuel', 2, 0, 4, ''], ['Saisie dans l’ERP', 0, 0, 5, 'Double saisie papier'],
      ['Transfert vers l’emplacement', 1, 85, 6, 'Allée encombrée'], ['Attente d’un cariste', 3, 0, 7, 'Un seul cariste'], ['Mise en stock en rack', 4, 16, 3, '']];
    const nb = [0, 0, 0, 0, 0], tps = [0, 0, 0, 0, 0], dst = [0, 0, 0, 0, 0];
    steps.forEach(function (s) { nb[s[1]]++; tps[s[1]] += s[3]; dst[s[1]] += s[2]; });
    const T = tps.reduce(function (a, b) { return a + b; }, 0), D = dst.reduce(function (a, b) { return a + b; }, 0), va = Math.round(100 * tps[0] / T);
    const els = kbHead('adIcone', 'Analyse de déroulement', 'Observer • Mesurer • Simplifier');
    [].push.apply(els, kpis([['kbTaches', String(steps.length), 'Étapes'], ['adTr', D + ' m', 'Distance parcourue'], ['kbRevue', T + ' min', 'Durée totale'], ['adOp', va + ' %', 'Valeur ajoutée']]));
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Processus', 'Réception et mise en stock'], ['Lieu', 'Magasin central'], ['Observé par', 'B. Moulid'], ['Date', '24/11/2026'],
      ['Méthode', '', [['Actuelle', KB.navy, '#FFFFFF'], ['Proposée', '#FFFFFF', KB.navy, '#B9C3D1']]]]));
    const cols = [62, 420, 92, 92, 92, 92, 92, 116, 116, 340], marks = [];
    const symHead = function (s) { return { els: function (x, y, w, h) { return [I(s.k, x + (w - 34) / 2, y + 10, 34, 34), sh('text', x, y + 48, w, 30, { text: s.t, fs: 15, bold: true, color: '#FFFFFF', align: 'center', valign: 'middle', pad: 0 })]; } }; };
    const symCell = function (j, on) { return { els: function (x, y, w, h) { const e = I(ADS[j].k + (on ? '' : '0'), x + (w - 32) / 2, y + (h - 32) / 2, 32, 32); if (on) marks.push(e); return [e]; } }; };
    const rows = steps.map(function (s, i) { return [String(i + 1), s[0]].concat(ADS.map(function (q, j) { return symCell(j, j === s[1]); })).concat([s[2] ? String(s[2]) : '–', String(s[3]), s[4]]); });
    rows.push(['', 'Total'].concat(nb.map(String)).concat([String(D), String(T), va + ' % de valeur ajoutée']));
    const tb = tbl(8, 348, cols, 48, ['N°', 'Description de l’étape'].concat(ADS.map(symHead)).concat(['Distance (m)', 'Durée (min)', 'Observations']), rows,
      { hh: 84, align: ['center', 'left', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'left'], bold: [true], fsc: { 9: 16 }, colc: { 9: '#6B7280' }, total: true });
    [].push.apply(els, grp(tb, 'ad'));
    for (let i = 1; i < marks.length; i++) els.push(AL.mk.link({ id: marks[i - 1].id }, { id: marks[i].id }, { arrowEnd: false, color: '#64748B', width: 2.5 }));
    const tbBottom = 348 + 84 + rows.length * 48;
    // Récapitulatif
    const rx = 1544, rw = 388, rec = pnl(rx, 348, rw, 330, 'Récapitulatif', KB.navy, { ui: 'barChart' });
    [].push.apply(rec, tbl(rx + 14, 424, [140, 48, 82, 90], 40, ['Symbole', 'Nb', 'Durée', 'Distance'], ADS.map(function (q, j) {
      return [{ els: function (x, y, w, h) { return [I(q.k, x + 8, y + 8, 24, 24), sh('text', x + 38, y, w - 40, h, { text: q.t, fs: 17, color: KB.ink, align: 'left', valign: 'middle', pad: 0 })]; } }, String(nb[j]), tps[j] + ' min', dst[j] ? dst[j] + ' m' : '–'];
    }), { hh: 38, hfs: 16, fs: 17, align: ['left', 'center', 'center', 'center'], head: '#475569' }));
    [].push.apply(els, grp(rec));
    // Répartition du temps
    const rep = pnl(rx, 694, rw, tbBottom - 694, 'Répartition du temps', KB.navy, { ui: 'clock' });
    let bx = rx + 20; const bw = rw - 40;
    ADS.forEach(function (q, j) { const w = bw * tps[j] / T; if (w > 0) rep.push(sh('rect', bx, 772, w, 34, { fill: q.c, stroke: '#FFFFFF', sw: 1.5, radius: 0 })); bx += w; });
    ADS.forEach(function (q, j) { const ly = 826 + j * 28; rep.push(sh('rect', rx + 20, ly + 4, 16, 16, { fill: q.c, stroke: 'none', sw: 0, radius: 4 }), TX(q.t, rx + 46, ly, 180, 18, { color: KB.ink, pad: 0 }), TX(Math.round(100 * tps[j] / T) + ' %', rx + rw - 110, ly, 90, 18, { bold: true, color: KB.ink, align: 'right', pad: 0 })); });
    [].push.apply(els, grp(rep));
    // ECRS
    const Y0 = tbBottom + 16, ec = pnl(8, Y0, 1300, 224, 'Pistes d’amélioration (ECRS)', '#2E9E4B', { ui: 'bulb' });
    [['E', 'Éliminer', '#DC2626', 'L’attente de l’étiquetage : étiquettes imprimées à la commande'], ['C', 'Combiner', '#F28C1A', 'Contrôle quantité et contrôle qualité au déchargement'],
      ['R', 'Réorganiser', '#1F6FE5', 'Zone de contrôle déplacée près du quai'], ['S', 'Simplifier', '#7C3AED', 'Saisie ERP par lecture du code-barres']].forEach(function (q, i) {
      const x = 24 + i * 320;
      ec.push(card(x, Y0 + 76, 304, 134), sh('ellipse', x + 12, Y0 + 88, 40, 40, { text: q[0], fill: q[2], stroke: 'none', sw: 0, fs: 21, bold: true, color: '#FFFFFF', pad: 0 }),
        TX(q[1], x + 62, Y0 + 96, 230, 22, { bold: true, color: q[2], pad: 0 }), TX(q[3], x + 14, Y0 + 136, 280, 17, { color: KB.ink, pad: 0 }));
    });
    [].push.apply(els, grp(ec));
    [].push.apply(els, kbGoal(1324, Y0, 608, 224, 'Passer de ' + T + ' à 50 min\net réduire la distance de 30 %.'));
    els[0].h = Y0 + 224 + 12;
    return finish(els);
  }
  const AD_INS = {};
  ADS.forEach(function (q) { AD_INS[q.k] = function () { return [I(q.k, 0, 0, 48, 48)]; }; });
  AD_INS.step = function () {
    kbUseFont(true);
    const e = grp([card(0, 0, 520, 64), sh('ellipse', 12, 12, 40, 40, { text: '13', fill: KB.navy, stroke: 'none', sw: 0, fs: 18, bold: true, color: '#FFFFFF', pad: 0 }),
      I('adOp', 64, 14, 36, 36), TX('Nouvelle étape', 112, 20, 260, 21, { color: KB.ink, pad: 0 }), TX('0 m · 0 min', 380, 21, 130, 19, { color: '#6B7280', pad: 0 })]);
    return finish(e);
  };
  AD_INS.goal = function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 180, 'Décrire l’objectif chiffré\net la date visée.')); };

  /* ---------- Les 3M : Muda, Mura, Muri ---------- */
  function tpl3M() {
    kbUseFont(true);
    const els = kbHead('mm3', 'Les 3M', 'Muda • Mura • Muri');
    [].push.apply(els, kpis([['kbTaches', '18', 'Écarts relevés'], ['mmMuda', '11', 'Muda'], ['mmMura', '4', 'Mura'], ['mmMuri', '3', 'Muri']]));
    const M = [
      { n: 'Muda', fr: 'Gaspillage', icon: 'mmMuda', c: '#DC2626', body: '#FCE9E9', line: '#F4C6C6', def: 'Toute activité qui consomme des ressources sans créer de valeur pour le client.',
        ex: ['Palettes déplacées deux fois', 'Retouches en fin de ligne'], cm: ['Cartographie VSM et chasse aux gaspillages', 'Flux tiré et 5S au poste'] },
      { n: 'Mura', fr: 'Irrégularité', icon: 'mmMura', c: '#F28C1A', body: '#FCEEDD', line: '#F4D5B3', def: 'Variations de la charge, de la demande ou du flux : à-coups, pics et creux.',
        ex: ['Commandes groupées en fin de mois', 'Lancements par gros lots'], cm: ['Lissage de la charge (heijunka)', 'Petits lots et rythme régulier'] },
      { n: 'Muri', fr: 'Surcharge', icon: 'mmMuri', c: '#1F6FE5', body: '#E4EEFC', line: '#C9DAF6', def: 'Personnes ou équipements sollicités au-delà de leurs capacités.',
        ex: ['Cadence au-delà du takt au poste 3', 'Port de charges lourdes'], cm: ['Équilibrage des postes (Yamazumi)', 'Ergonomie et maintenance préventive'] }];
    const W = 636, TOP = 236, cols = [], extra = [];
    let bottom = 0;
    M.forEach(function (m, i) {
      const x = 8 + i * 644, c = [], g = 'mm' + uid();
      const def = TX(m.def, x + 24, TOP + 128, W - 48, 22, { color: KB.ink, align: 'center', pad: 0, italic: true });
      c.push(def);
      let y = def.y + def.h + 18;
      if (i === 0) {
        [['factory', 'Surproduction', 'Produire trop ou trop tôt'], ['hourglass', 'Attentes', 'Personne ou machine inactive'], ['truck', 'Transports', 'Déplacements de produits inutiles'],
          ['gear', 'Traitements inutiles', 'Plus que ce que veut le client'], ['box', 'Stocks', 'Encours et stocks excessifs'], ['user', 'Mouvements', 'Gestes et déplacements inutiles'],
          ['alert', 'Défauts', 'Rebuts, retouches, non-qualité'], ['bulb', 'Compétences inexploitées', 'Idées et savoir-faire ignorés']].forEach(function (q, k) {
          const tx = x + 16 + (k % 2) * 306, ty = y + Math.floor(k / 2) * 98;
          extra.push.apply(extra, grp([card(tx, ty, 296, 88), sh('ellipse', tx + 12, ty + 18, 52, 52, { fill: m.body, stroke: 'none', sw: 0 }), PI(q[0], tx + 24, ty + 30, 28, m.c),
            TX(q[1], tx + 76, ty + 12, 210, fitFs(q[1], 20, 210, true, 15), { bold: true, color: KB.ink, pad: 0 }), TX(q[2], tx + 76, ty + 42, 212, 16, { color: '#4B5563', pad: 0 })], 'mm'));
        });
        y += 4 * 98 + 8;
      } else {
        const ch = card(x + 16, y, W - 32, 236, { shadow: false }), lab = i === 1 ? ['Demande irrégulière', 'Charge lissée'] : ['Charge des postes', 'Capacité 100 %'];
        c.push(ch);
        if (i === 1) {
          c.push(TX(lab[0], x + 36, y + 12, 270, 19, { bold: true, color: KB.ink, pad: 0 }), TX(lab[1], x + 330, y + 12, 270, 19, { bold: true, color: KB.ink, pad: 0 }));
          [].push.apply(c, bars(x + 40, y + 52, 260, 160, [40, 95, 20, 70, 110, 30], 120, m.c));
          [].push.apply(c, bars(x + 334, y + 52, 260, 160, [62, 60, 64, 61, 63, 62], 120, '#2E9E4B'));
        } else {
          c.push(TX(lab[0], x + 36, y + 12, 300, 19, { bold: true, color: KB.ink, pad: 0 }), TX('— Capacité 100 %', x + W - 230, y + 12, 200, 17, { color: '#DC2626', pad: 0 }));
          [].push.apply(c, bars(x + 50, y + 52, W - 132, 140, [85, 92, 130, 78, 118], 140, function (v) { return v > 100 ? '#DC2626' : m.c; }, 100));
          ['P1', 'P2', 'P3', 'P4', 'P5'].forEach(function (p, k) { const gw = (W - 132) / 5; c.push(TX(p, x + 50 + k * gw, y + 200, gw, 16, { color: '#4B5563', align: 'center', pad: 0 })); });
        }
        y += 236 + 18;
      }
      [['Exemples', m.ex, 'alert', '#6B7280'], ['Contre-mesures', m.cm, 'checkCircle', '#2E9E4B']].forEach(function (blk) {
        c.push(TX(blk[0], x + 24, y, 300, 22, { bold: true, color: m.c, pad: 0 }));
        y += 34;
        blk[1].forEach(function (t) { extra.push.apply(extra, grp([card(x + 16, y, W - 32, 52), PI(blk[2], x + 30, y + 13, 26, blk[3]), TX(t, x + 68, y + 15, W - 100, 19, { color: KB.ink, pad: 0 })], 'mm')); y += 60; });
        y += 6;
      });
      bottom = Math.max(bottom, y + 6);
      cols.push({ x: x, m: m, c: c, g: g });
    });
    const H = bottom - TOP;
    cols.forEach(function (o) {
      const x = o.x, m = o.m, e = [sh('rect', x, TOP, W, H, { fill: m.body, stroke: m.line, sw: 1.5, radius: 20 }),
        sh('rect', x, TOP, W, 110, { fill: m.c, stroke: 'none', sw: 0, radius: 20 }), sh('rect', x, TOP + 70, W, 40, { fill: m.c, stroke: 'none', sw: 0, radius: 0 }),
        sh('ellipse', x + 20, TOP + 18, 74, 74, { fill: '#FFFFFF', stroke: 'none', sw: 0 }), I(m.icon, x + 25, TOP + 23, 64, 64),
        sh('text', x + 112, TOP + 14, 300, 52, { text: m.n, fs: 42, bold: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 }),
        sh('text', x + 112, TOP + 62, 400, 34, { text: m.fr, fs: 25, italic: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 })].concat(o.c);
      [].push.apply(els, grp(e, 'mm'));
    });
    [].push.apply(els, extra);
    const Y0 = bottom + 16, lk = pnl(8, Y0, 1300, 200, 'Le lien entre les 3M', KB.navy, { ui: 'refresh' }), ids = [];
    [['mmMura', 'Mura', '#F28C1A'], ['mmMuri', 'Muri', '#1F6FE5'], ['mmMuda', 'Muda', '#DC2626']].forEach(function (q, i) {
      const x = 34 + i * 190, b = I(q[0], x, Y0 + 80, 60, 60); ids.push(b); lk.push(b, TX(q[1], x - 10, Y0 + 146, 80, 20, { bold: true, color: q[2], align: 'center', pad: 0 }));
    });
    lk.push(AL.mk.link({ id: ids[0].id }, { id: ids[1].id }, { color: KB.navy, width: 3 }), AL.mk.link({ id: ids[1].id }, { id: ids[2].id }, { color: KB.navy, width: 3 }));
    lk.push(TX('L’irrégularité (Mura) provoque la surcharge (Muri), qui génère des gaspillages (Muda). On lisse d’abord, on allège ensuite : les gaspillages diminuent.', 600, Y0 + 84, 680, 21, { color: KB.ink, pad: 0 }));
    [].push.apply(els, grp(lk));
    [].push.apply(els, kbGoal(1324, Y0, 608, 200, 'Supprimer 50 % des écarts\nrelevés d’ici mars 2027.'));
    els[0].h = Y0 + 200 + 12;
    return finish(els);
  }
  const MM_INS = {
    muda: function () { return [I('mmMuda', 0, 0, 64, 64)]; }, mura: function () { return [I('mmMura', 0, 0, 64, 64)]; }, muri: function () { return [I('mmMuri', 0, 0, 64, 64)]; },
    ecart: function () { kbUseFont(true); return finish(grp([card(0, 0, 604, 52), PI('alert', 14, 13, 26, '#DC2626'), TX('Nouvel écart observé', 52, 15, 530, 19, { color: KB.ink, pad: 0 })], 'mm')); },
    mesure: function () { kbUseFont(true); return finish(grp([card(0, 0, 604, 52), PI('checkCircle', 14, 13, 26, '#2E9E4B'), TX('Nouvelle contre-mesure', 52, 15, 530, 19, { color: KB.ink, pad: 0 })], 'mm')); },
    goal: function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 180, 'Décrire l’objectif chiffré\net la date visée.')); }
  };

  /* ---------- DDMRP ---------- */
  const DDZ = { r: '#DC2626', y: '#F5B30F', g: '#2E9E4B', rl: '#FCE1E1', yl: '#FDF1CC', gl: '#DDF3E3' };
  function tplDDMRP() {
    kbUseFont(true);
    const els = kbHead('ddBuffer', 'DDMRP', 'Positionner • Protéger • Tirer');
    const refs = [['A-102', 'Tôle 2 mm', 520, 300, 700, 1000], ['B-215', 'Vis M8', 1650, 600, 1500, 2200], ['C-330', 'Joint torique', 90, 150, 400, 600],
      ['D-418', 'Carton 60×40', 900, 300, 800, 1200], ['E-507', 'Palette 80×120', 260, 200, 450, 700], ['F-620', 'Étiquette', 3100, 1000, 2500, 4000]];
    const zone = function (r) { return r[2] <= r[3] ? 'r' : r[2] <= r[4] ? 'y' : 'g'; };
    const nRed = refs.filter(function (r) { return zone(r) === 'r'; }).length;
    [].push.apply(els, kpis([['kbTaches', String(refs.length), 'Références pilotées'], ['ddAlerte', String(nRed), 'En zone rouge'], ['kbFait', '97 %', 'Taux de service'], ['ddBaisse', '−28 %', 'Stock moyen']]));
    const comp = ['Positionnement stratégique des stocks', 'Profils et niveaux des tampons', 'Ajustements dynamiques', 'Planification pilotée par la demande', 'Exécution visible et collaborative'];
    const cc = ['#1E2A4A', '#2B4C7E', '#1F6FE5', '#0E8AC9', '#14A3A0'];
    comp.forEach(function (t, i) {
      const x = 8 + i * 388;
      [].push.apply(els, grp([sh('rect', x, 236, 372, 104, { fill: cc[i], stroke: 'none', sw: 0, radius: 18, shadow: true }),
        sh('ellipse', x + 16, 262, 52, 52, { text: String(i + 1), fill: '#FFFFFF', stroke: 'none', sw: 0, fs: 26, bold: true, color: cc[i], pad: 0 }),
        sh('text', x + 82, 240, 278, 96, { text: t, fs: 23, bold: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 })], 'dd'));
      if (i < 4) els.push(sh('triangle', x + 374, 278, 12, 20, { fill: '#9AA8BC', stroke: 'none', sw: 0, rot: 90 }));
    });
    const P = 356, PH = 640;
    // Calcul du tampon
    const cb = pnl(8, P, 620, PH, 'Calcul du tampon · A-102 Tôle 2 mm', KB.navy, { ui: 'calculator', fs: 24 });
    [['CMJ (consommation moyenne / jour)', '40 u'], ['DLT (délai découplé)', '10 j'], ['Facteur délai', '0,5'], ['Facteur variabilité', '0,5'], ['Lot minimal (MOQ)', '300 u'], ['Cycle de commande', '5 j']].forEach(function (q, i) {
      const y = P + 78 + i * 34;
      cb.push(TX(q[0], 30, y, 430, 19, { color: '#4B5563', pad: 0 }), TX(q[1], 470, y, 136, 19, { bold: true, color: KB.ink, align: 'right', pad: 0 }));
    });
    [[DDZ.y, DDZ.yl, 'Zone jaune', 'CMJ × DLT = 40 × 10', '400 u'], [DDZ.r, DDZ.rl, 'Zone rouge', 'Base 40 × 10 × 0,5 = 200 + sécurité 200 × 0,5 = 100', '300 u'],
      [DDZ.g, DDZ.gl, 'Zone verte', 'max(MOQ 300 ; 40 × 5 = 200 ; 40 × 10 × 0,5 = 200)', '300 u']].forEach(function (q, i) {
      const y = P + 296 + i * 112;
      cb.push(sh('rect', 24, y, 588, 100, { fill: q[1], stroke: 'none', sw: 0, radius: 12 }), sh('rect', 24, y, 10, 100, { fill: q[0], stroke: 'none', sw: 0, radius: 5 }),
        TX(q[2], 48, y + 12, 300, 22, { bold: true, color: KB.ink, pad: 0 }), TX(q[3], 48, y + 46, 440, 18, { color: '#374151', pad: 0 }),
        sh('text', 486, y + 10, 112, 80, { text: q[4], fs: 30, bold: true, color: KB.ink, align: 'right', valign: 'middle', pad: 0 }));
    });
    [].push.apply(els, grp(cb));
    // Tampon et flux net
    const bxp = 644, bp = pnl(bxp, P, 560, PH, 'Tampon et flux net', KB.navy, { ui: 'layers' }), k = 0.44, base = P + 520, bx = bxp + 200;
    const z = [[DDZ.r, 300, 'TOR = 300'], [DDZ.y, 400, 'TOY = 700'], [DDZ.g, 300, 'TOG = 1 000']];
    let acc = 0;
    z.forEach(function (q) { const h = q[1] * k; bp.push(sh('rect', bx, base - (acc + q[1]) * k, 150, h, { fill: q[0], stroke: '#FFFFFF', sw: 2, radius: 0 })); acc += q[1]; bp.push(TX(q[2], bx + 166, base - acc * k - 10, 170, 19, { bold: true, color: KB.ink, pad: 0 })); });
    bp.push(TX('0', bx + 166, base - 10, 60, 18, { color: '#6B7280', pad: 0 }));
    const fy = base - 520 * k;
    bp.push(sh('blockarrow', bx - 92, fy - 18, 86, 36, { fill: KB.navy, stroke: 'none', sw: 0 }), TX('Flux net\n520', bxp + 18, fy - 26, 100, 19, { bold: true, color: KB.navy, align: 'center', pad: 0 }),
      L(bx - 6, fy, bx + 156, fy, { color: KB.navy, width: 3 }));
    bp.push(TX('Flux net = disponible + en commande − demande qualifiée\n= 260 + 420 − 160 = 520 u', bxp + 24, P + 536, 512, 18, { color: KB.ink, pad: 0 }),
      sh('rect', bxp + 24, P + 586, 512, 40, { text: 'Flux net ≤ TOY : commander 1 000 − 520 = 480 u', fill: DDZ.yl, stroke: DDZ.y, sw: 1.5, radius: 10, fs: 18, bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(els, grp(bp));
    // Statut des tampons
    const sx = 1220, sp = pnl(sx, P, 712, PH, 'Statut des tampons', KB.navy, { ui: 'database' });
    const ZC = { r: ['Rouge', DDZ.rl, '#A61D1D'], y: ['Jaune', DDZ.yl, '#8A5A00'], g: ['Vert', DDZ.gl, '#17803A'] };
    [].push.apply(sp, tbl(sx + 14, P + 78, [86, 160, 96, 86, 136, 120], 58, ['Réf.', 'Article', 'Flux net', 'TOG', 'Statut', 'À commander'], refs.map(function (r) {
      const zz = zone(r), q = zz === 'g' ? 0 : r[5] - r[2];
      return [r[0], r[1], r[2].toLocaleString('fr-FR'), r[5].toLocaleString('fr-FR'), chipCell(Math.round(100 * r[2] / r[5]) + ' % ' + ZC[zz][0], ZC[zz][1], ZC[zz][2]), q ? q.toLocaleString('fr-FR') : '–'];
    }), { hh: 46, hfs: 16, fs: 18, align: ['left', 'left', 'center', 'center', 'center', 'center'], bold: { 0: true, 5: true } }));
    sp.push(TX('Statut = flux net ÷ TOG. Commande proposée jusqu’au TOG quand le flux net passe sous le TOY.', sx + 20, P + 78 + 46 + 6 * 58 + 18, 672, 17, { color: '#6B7280', italic: true, pad: 0 }));
    [].push.apply(els, grp(sp));
    const Y0 = P + PH + 16, lg = pnl(8, Y0, 1300, 190, 'Lecture des zones', KB.navy, { ui: 'info' });
    [[DDZ.r, DDZ.rl, 'Rouge', 'Protection : commande prioritaire'], [DDZ.y, DDZ.yl, 'Jaune', 'Réapprovisionnement jusqu’au TOG'], [DDZ.g, DDZ.gl, 'Vert', 'Stock suffisant : pas de commande']].forEach(function (q, i) {
      const x = 24 + i * 428;
      lg.push(sh('rect', x, Y0 + 78, 412, 96, { fill: q[1], stroke: 'none', sw: 0, radius: 12 }), sh('rect', x, Y0 + 78, 10, 96, { fill: q[0], stroke: 'none', sw: 0, radius: 5 }),
        TX(q[2], x + 26, Y0 + 90, 360, 23, { bold: true, color: KB.ink, pad: 0 }), TX(q[3], x + 26, Y0 + 126, 376, 18, { color: '#374151', pad: 0 }));
    });
    [].push.apply(els, grp(lg));
    [].push.apply(els, kbGoal(1324, Y0, 608, 190, 'Taux de service ≥ 98 %\net stock moyen −30 % d’ici juin 2027.'));
    els[0].h = Y0 + 190 + 12;
    return finish(els);
  }
  const DD_INS = {
    tampon: function () {
      kbUseFont(true);
      const e = [], k = 0.3;
      [[DDZ.r, 300, 'TOR'], [DDZ.y, 400, 'TOY'], [DDZ.g, 300, 'TOG']].reduce(function (acc, q) { e.push(sh('rect', 0, 300 - (acc + q[1]) * k, 110, q[1] * k, { fill: q[0], stroke: '#FFFFFF', sw: 2, radius: 0 }), TX(q[2], 122, 300 - (acc + q[1]) * k - 10, 80, 18, { bold: true, color: KB.ink, pad: 0 })); return acc + q[1]; }, 0);
      return finish(grp(e, 'dd'));
    },
    goal: function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 180, 'Décrire l’objectif chiffré\net la date visée.')); }
  };

  /* ---------- Gemba walk ---------- */
  function tplGemba() {
    kbUseFont(true);
    const els = kbHead('gbMarche', 'Gemba Walk', 'Aller voir • Demander pourquoi • Respecter');
    [].push.apply(els, kpis([['kbAtelier', '5', 'Zones visitées'], ['kbTaches', '14', 'Observations'], ['kbFait', '6', 'Actions décidées'], ['kbRevue', '45 min', 'Durée']]));
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Date', '24/11/2026 · 9 h 00'], ['Animateur', 'B. Moulid'], ['Participants', 'Chef d’équipe, QSE, maintenance'], ['Thème', 'Sécurité et flux matières']]));
    const P = 348, PH = 540;
    // Parcours
    const pc = pnl(8, P, 640, PH, 'Parcours', KB.navy, { ui: 'route' }), stops = [];
    pc.push(sh('rect', 26, P + 80, 604, 440, { fill: '#F3F5F8', stroke: '#C9D1DC', sw: 2, radius: 12 }));
    [['Réception', 44, 98, 250, 130, '#E4EEFC'], ['Stockage', 362, 98, 250, 130, '#EDE5FD'], ['Production', 150, 262, 356, 108, '#DDF3E3'], ['Contrôle', 44, 404, 250, 100, '#FDEFD6'], ['Expédition', 362, 404, 250, 100, '#FCE9E9']].forEach(function (q, i) {
      pc.push(sh('rect', q[1], P + q[2], q[3], q[4], { fill: q[5], stroke: '#B9C3D1', sw: 1.5, radius: 10, text: q[0], fs: 21, bold: true, color: '#374151', valign: 'bottom', pad: 12 }));
      const s = sh('ellipse', q[1] + 16, P + q[2] + 14, 44, 44, { text: String(i + 1), fill: KB.navy, stroke: '#FFFFFF', sw: 3, fs: 20, bold: true, color: '#FFFFFF', pad: 0 });
      stops.push(s); pc.push(s);
    });
    for (let i = 1; i < stops.length; i++) pc.push(AL.mk.link({ id: stops[i - 1].id }, { id: stops[i].id }, { color: '#F28C1A', width: 3, style: 'dashed' }));
    [].push.apply(els, grp(pc));
    // Points à observer
    const ox = 664, op = pnl(ox, P, 620, PH, 'Points à observer', KB.navy, { ui: 'clipboard' });
    const TH = { S: '#DC2626', Q: '#1F6FE5', D: '#7C3AED', C: '#F28C1A', P: '#14A3A0' };
    [['S', 'Allées dégagées et marquage au sol visible', 1], ['S', 'Port des EPI respecté', 1], ['Q', 'Standards de travail affichés au poste', 0], ['Q', 'Produits non conformes isolés', 1],
      ['D', 'Flux sans attente entre les postes', 0], ['C', 'Pas de stock hors des emplacements', 0], ['P', 'Équipe informée des objectifs du jour', 1], ['P', 'Idées d’amélioration recueillies', 1]].forEach(function (q, i) {
      const y = P + 76 + i * 56;
      op.push(sh('rect', ox + 14, y, 592, 48, { fill: i % 2 ? '#F6F8FB' : '#FFFFFF', stroke: '#E3E8EF', sw: 1, radius: 10 }),
        sh('ellipse', ox + 24, y + 7, 34, 34, { text: q[0], fill: TH[q[0]], stroke: 'none', sw: 0, fs: 17, bold: true, color: '#FFFFFF', pad: 0 }),
        TX(q[1], ox + 72, y + 13, 460, 19, { color: KB.ink, pad: 0 }),
        sh('rect', ox + 556, y + 9, 30, 30, { text: q[2] ? '✓' : '✗', fill: q[2] ? '#22A045' : '#DC2626', stroke: 'none', sw: 0, radius: 8, fs: 18, bold: true, color: '#FFFFFF', pad: 0 }));
    });
    [].push.apply(els, grp(op));
    // Observations
    const bx = 1300, ob = pnl(bx, P, 632, PH, 'Observations', KB.navy, { ui: 'eye' });
    [].push.apply(els, grp(ob));
    [['Réception', '#1F6FE5', 'Palettes en attente dans l’allée principale'], ['Production', '#2E9E4B', 'Standard du poste 3 absent'], ['Stockage', '#7C3AED', 'Emplacements non étiquetés en rack B'], ['Expédition', '#DC2626', 'Attente de 10 min du cariste']].forEach(function (q, i) {
      const x = bx + 16 + (i % 2) * 304, y = P + 78 + Math.floor(i / 2) * 226;
      [].push.apply(els, grp([sh('rect', x, y, 292, 212, { fill: '#FFF4C2', stroke: '#F1DD8B', sw: 1, radius: 6, shadow: true }), chipEl(q[0], x + 14, y + 14, q[1], '#FFFFFF'),
        TX(q[2], x + 16, y + 60, 260, 20, { color: KB.ink, pad: 0 }), PI('camera', x + 244, y + 166, 32, '#8A96A8')], 'gb'));
    });
    // Plan d'actions
    const Y0 = P + PH + 16, pa = pnl(8, Y0, 1300, 426, 'Plan d’actions', KB.navy, { ui: 'checkSquare' });
    [].push.apply(pa, tbl(22, Y0 + 76, [500, 170, 250, 166, 186], 48, ['Action', 'Zone', 'Responsable', 'Échéance', 'Statut'], [
      ['Libérer l’allée et créer une zone tampon', 'Réception', 'Chef d’équipe', '28/11/2026', 'En cours'], ['Afficher le standard au poste 3', 'Production', 'Méthodes', '27/11/2026', 'À faire'],
      ['Étiqueter les emplacements du rack B', 'Stockage', 'Logistique', '02/12/2026', 'À faire'], ['Revoir l’affectation des caristes', 'Expédition', 'Resp. magasin', '05/12/2026', 'En cours'],
      ['Rappel EPI en réunion d’équipe', 'Toutes', 'QSE', '25/11/2026', 'Fait'], ['Boîte à idées au poste 1', 'Production', 'Chef d’équipe', '04/12/2026', 'Fait']].map(function (r) { r[4] = chipCell(r[4], STATUT[r[4]][0], STATUT[r[4]][1]); return r; }),
      { hh: 44, align: ['left', 'left', 'left', 'center', 'center'] }));
    [].push.apply(els, grp(pa));
    const pr = pnl(1324, Y0, 608, 426, 'Les 3 principes', KB.navy, { ui: 'star' });
    [['eye', 'Aller voir', 'Observer sur le terrain, là où la valeur est créée'], ['search', 'Demander pourquoi', 'Comprendre les causes avec les équipes'], ['users', 'Respecter les personnes', 'Écouter, remercier, chercher les solutions ensemble']].forEach(function (q, i) {
      const y = Y0 + 86 + i * 110;
      pr.push(card(1340, y, 576, 92), sh('ellipse', 1354, y + 15, 56, 56, { fill: '#E4EEFC', stroke: 'none', sw: 0 }), PI(q[0], 1368, y + 29, 28, '#1F6FE5'),
        TX(q[1], 1424, y + 14, 476, 21, { bold: true, color: KB.ink, pad: 0 }), TX(q[2], 1424, y + 46, 476, 17, { color: '#4B5563', pad: 0 }));
    });
    [].push.apply(els, grp(pr));
    els[0].h = Y0 + 426 + 12;
    return finish(els);
  }
  const GB_INS = {
    obs: function () { kbUseFont(true); return finish(grp([sh('rect', 0, 0, 292, 212, { fill: '#FFF4C2', stroke: '#F1DD8B', sw: 1, radius: 6, shadow: true }), chipEl('Zone', 14, 14, '#1F6FE5', '#FFFFFF'), TX('Nouvelle observation', 16, 60, 260, 20, { color: KB.ink, pad: 0 }), PI('camera', 244, 166, 32, '#8A96A8')], 'gb')); },
    stop: function () { kbUseFont(true); return finish([sh('ellipse', 0, 0, 44, 44, { text: '6', fill: KB.navy, stroke: '#FFFFFF', sw: 3, fs: 20, bold: true, color: '#FFFFFF', pad: 0 })]); },
    point: function () { kbUseFont(true); return finish(grp([sh('rect', 0, 0, 592, 48, { fill: '#FFFFFF', stroke: '#E3E8EF', sw: 1, radius: 10 }), sh('ellipse', 10, 7, 34, 34, { text: 'S', fill: '#DC2626', stroke: 'none', sw: 0, fs: 17, bold: true, color: '#FFFFFF', pad: 0 }), TX('Nouveau point à observer', 58, 13, 460, 19, { color: KB.ink, pad: 0 }), sh('rect', 542, 9, 30, 30, { text: '✓', fill: '#22A045', stroke: 'none', sw: 0, radius: 8, fs: 18, bold: true, color: '#FFFFFF', pad: 0 })], 'gb')); }
  };

  /* ---------- Management visuel (SQCDP) ---------- */
  function lights(x, y, on) { return ['#DC2626', '#F5B30F', '#22A045'].map(function (c, i) { return sh('ellipse', x + i * 40, y, 30, 30, { fill: c, stroke: on === i ? KB.navy : 'none', sw: on === i ? 3 : 0, opacity: on === i ? 1 : 0.22 }); }); }
  function calDots(x, y, red, today) {
    const els = [], cs = 44;
    ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(function (d, i) { els.push(TX(d, x + i * cs, y, cs, 15, { color: '#6B7280', align: 'center', pad: 0, bold: true })); });
    for (let d = 1; d <= 30; d++) {
      const p = d + 5, cx = x + (p % 7) * cs, cy = y + 24 + Math.floor(p / 7) * 34, past = d <= today, bad = red.indexOf(d) >= 0;
      els.push(sh('ellipse', cx + 7, cy, 30, 30, { text: String(d), fill: !past ? '#EEF1F5' : bad ? '#DC2626' : '#22A045', stroke: d === today ? KB.navy : 'none', sw: d === today ? 2.5 : 0, fs: 13, bold: true, color: past ? '#FFFFFF' : '#9CA3AF', pad: 0 }));
    }
    return els;
  }
  function tplVisuel() {
    kbUseFont(true);
    const els = kbHead('mvTableau', 'Management visuel', 'Voir • Comprendre • Agir');
    [].push.apply(els, kpis([['mvCroix', '32 j', 'Sans accident'], ['kbFait', '98,4 %', 'Qualité'], ['kbRevue', '95 %', 'Livraisons à l’heure'], ['mvHausse', '102 %', 'Productivité']]));
    const Q = [
      { l: 'S', n: 'Sécurité', c: '#DC2626', body: '#FCE9E9', line: '#F4C6C6', v: '32 j', vl: 'sans accident avec arrêt', obj: 'Objectif : 0 accident', st: 2, w: [0, 1, 0, 0, 0, 0], max: 2, min: 0, tg: null, good: function (v) { return v === 0; }, red: [], fait: 'Presqu’accident chariot signalé et traité' },
      { l: 'Q', n: 'Qualité', c: '#1F6FE5', body: '#E4EEFC', line: '#C9DAF6', v: '98,4 %', vl: 'pièces bonnes du premier coup', obj: 'Objectif : 98 %', st: 2, w: [97.2, 98.1, 97.5, 98.6, 98.9, 98.4], max: 100, min: 95, tg: 98, good: function (v) { return v >= 98; }, red: [3, 11], fait: 'Retouches peinture en baisse de 20 %' },
      { l: 'C', n: 'Coût', c: '#F28C1A', body: '#FCEEDD', line: '#F4D5B3', v: '4,2 k€', vl: 'coût des rebuts de la semaine', obj: 'Objectif : 4 k€', st: 1, w: [5.1, 4.8, 4.6, 4.4, 4.3, 4.2], max: 6, min: 0, tg: 4, good: function (v) { return v <= 4; }, red: [6, 13, 19], fait: 'Rebuts tôlerie à analyser en Ishikawa' },
      { l: 'D', n: 'Délai', c: '#7C3AED', body: '#EDE5FD', line: '#D5C6F7', v: '95 %', vl: 'livraisons à l’heure', obj: 'Objectif : 97 %', st: 1, w: [93, 96, 94, 95, 97, 95], max: 100, min: 85, tg: 97, good: function (v) { return v >= 97; }, red: [4, 10, 17, 21], fait: 'Retard fournisseur sur les joints C-330' },
      { l: 'P', n: 'Personnel', c: '#14A3A0', body: '#D9F2F1', line: '#B3E2DF', v: '3,1 %', vl: 'absentéisme', obj: 'Objectif : < 4 %', st: 2, w: [3.8, 3.5, 4.2, 3.3, 3.0, 3.1], max: 5, min: 0, tg: 4, good: function (v) { return v < 4; }, red: [14], fait: '2 opérateurs formés au poste 3' }];
    const W = 372, TOP = 236, cols = [], extra = [];
    let bottom = 0;
    Q.forEach(function (q, i) {
      const x = 8 + i * 388, c = [];
      let y = TOP + 116;
      [].push.apply(c, lights(x + W - 140, y + 4, q.st));
      c.push(TX('État', x + 20, y + 8, 120, 20, { bold: true, color: KB.ink, pad: 0 }));
      y += 50;
      c.push(sh('text', x + 16, y, W - 32, 58, { text: q.v, fs: 46, bold: true, color: q.c, align: 'center', valign: 'middle', pad: 0 }), TX(q.vl, x + 16, y + 58, W - 32, 17, { color: '#4B5563', align: 'center', pad: 0 }));
      y += 88;
      c.push(chipEl(q.obj, x + (W - (Math.ceil(AL.R.tw(q.obj, 17, true)) + 26)) / 2, y, '#FFFFFF', q.c, { fs: 17, stroke: q.line }));
      y += 46;
      extra.push.apply(extra, grp([card(x + 14, y, W - 28, 176), TX('6 dernières semaines', x + 28, y + 10, 260, 17, { bold: true, color: KB.ink, pad: 0 })].concat(bars(x + 40, y + 44, W - 80, 110, q.w, q.max, function (v) { return q.good(v) ? '#22A045' : '#DC2626'; }, q.tg, q.min)), 'mv'));
      y += 188;
      extra.push.apply(extra, grp([card(x + 14, y, W - 28, 268), TX('Novembre 2026', x + 28, y + 10, 260, 17, { bold: true, color: KB.ink, pad: 0 })].concat(calDots(x + 30, y + 40, q.red, 24)), 'mv'));
      y += 280;
      const ft = TX(q.fait, x + 54, y + 14, W - 84, 18, { color: KB.ink, pad: 0 }), fh = Math.max(56, ft.h + 28);
      extra.push.apply(extra, grp([card(x + 14, y, W - 28, fh, { fill: '#FFFDF2', stroke: '#F1DD8B' }), PI('bulb', x + 22, y + (fh - 26) / 2, 26, '#D29A06'), ft], 'mv'));
      y += fh + 16;
      bottom = Math.max(bottom, y);
      cols.push({ x: x, q: q, c: c });
    });
    const H = bottom - TOP;
    cols.forEach(function (o) {
      const x = o.x, q = o.q, e = [sh('rect', x, TOP, W, H, { fill: q.body, stroke: q.line, sw: 1.5, radius: 20 }),
        sh('rect', x, TOP, W, 100, { fill: q.c, stroke: 'none', sw: 0, radius: 20 }), sh('rect', x, TOP + 60, W, 40, { fill: q.c, stroke: 'none', sw: 0, radius: 0 }),
        sh('ellipse', x + 18, TOP + 18, 64, 64, { text: q.l, fill: '#FFFFFF', stroke: 'none', sw: 0, fs: 36, bold: true, color: q.c, pad: 0 }),
        sh('text', x + 98, TOP + 20, W - 110, 60, { text: q.n, fs: 36, bold: true, color: '#FFFFFF', align: 'left', valign: 'middle', pad: 0 })].concat(o.c);
      [].push.apply(els, grp(e, 'mv'));
    });
    [].push.apply(els, extra);
    const Y0 = bottom + 16, tp = pnl(8, Y0, 620, 280, 'Top 3 des problèmes', '#DC2626', { ui: 'alert' });
    ['Retards fournisseur sur les joints', 'Rebuts tôlerie en hausse', 'Attente cariste à l’expédition'].forEach(function (t, i) {
      const y = Y0 + 76 + i * 64;
      tp.push(card(22, y, 592, 54), sh('ellipse', 32, y + 9, 36, 36, { text: String(i + 1), fill: '#DC2626', stroke: 'none', sw: 0, fs: 18, bold: true, color: '#FFFFFF', pad: 0 }), TX(t, 82, y + 16, 520, 19, { color: KB.ink, pad: 0 }));
    });
    [].push.apply(els, grp(tp));
    const ap = pnl(644, Y0, 820, 280, 'Plan d’actions', KB.navy, { ui: 'checkSquare' });
    [].push.apply(ap, tbl(658, Y0 + 74, [372, 150, 128, 142], 44, ['Action', 'Responsable', 'Échéance', 'Statut'], [
      ['Relancer le fournisseur de joints', 'Achats', '26/11', 'En cours'], ['Ishikawa sur les rebuts tôlerie', 'Qualité', '28/11', 'À faire'], ['Deuxième cariste en renfort', 'Magasin', '02/12', 'Fait']]
      .map(function (r) { r[3] = chipCell(r[3], STATUT[r[3]][0], STATUT[r[3]][1]); return r; }), { hh: 42, align: ['left', 'left', 'center', 'center'] }));
    [].push.apply(els, grp(ap));
    const an = pnl(1480, Y0, 452, 280, 'État des lignes', KB.navy, { ui: 'factory' });
    [['Ligne A', 2, 'En marche'], ['Ligne B', 1, 'Ralentie'], ['Ligne C', 0, 'Arrêt : panne convoyeur']].forEach(function (q, i) {
      const y = Y0 + 76 + i * 64, col = ['#DC2626', '#F5B30F', '#22A045'][q[1]];
      an.push(card(1494, y, 424, 54), sh('ellipse', 1506, y + 11, 32, 32, { fill: col, stroke: 'none', sw: 0 }), TX(q[0], 1552, y + 16, 110, 19, { bold: true, color: KB.ink, pad: 0 }), TX(q[2], 1664, y + 16, 244, 18, { color: '#4B5563', pad: 0 }));
    });
    [].push.apply(els, grp(an));
    els[0].h = Y0 + 280 + 12;
    return finish(els);
  }
  const MV_INS = {
    lights: function () { kbUseFont(true); return finish(grp(lights(0, 0, 2), 'mv')); },
    chart: function () { kbUseFont(true); return finish(grp([card(0, 0, 344, 176), TX('Indicateur', 14, 10, 260, 17, { bold: true, color: KB.ink, pad: 0 })].concat(bars(26, 44, 292, 110, [3, 5, 4, 6, 5, 7], 8, '#1F6FE5', 5)), 'mv')); },
    cal: function () { kbUseFont(true); return finish(grp([card(0, 0, 344, 268), TX('Mois', 14, 10, 260, 17, { bold: true, color: KB.ink, pad: 0 })].concat(calDots(16, 40, [], 0)), 'mv')); },
    prob: function () { kbUseFont(true); return finish(grp([card(0, 0, 592, 54), sh('ellipse', 10, 9, 36, 36, { text: '4', fill: '#DC2626', stroke: 'none', sw: 0, fs: 18, bold: true, color: '#FFFFFF', pad: 0 }), TX('Nouveau problème', 60, 16, 520, 19, { color: KB.ink, pad: 0 })], 'mv')); }
  };

  /* ---------- Plan 2D (1 unité = 1 cm) : bâtiment, ouvrants, secteurs, équipements, opérateurs ---------- */
  /* c : catégorie ; w × h : emprise au sol (cm) ; z : hauteur en 3D (cm) ; a : hauteur du bas (allège, fixation murale) */
  const PLAN_CATS = [['bat', 'Bâtiment'], ['ouv', 'Ouvrants'], ['sec', 'Secteurs au sol'], ['sto', 'Stockage'], ['man', 'Manutention et levage'], ['tra', 'Transport et quais'], ['pro', 'Machines de production'], ['rob', 'Robots et automatisation'], ['pos', 'Postes de travail'], ['sec2', 'Sécurité et environnement'], ['ope', 'Personnes'],
    ['mod', 'Mes modèles 3D'], ['mob', 'Bureau'], ['sal', 'Séjour'], ['cha', 'Chambre'], ['cui', 'Cuisine'], ['sdb', 'Salle de bain'], ['ext', 'Extérieur et jardin'], ['ann', 'Annotations']];
  const PLAN_TYPES = {
    mur: { t: 'Mur', c: 'bat', w: 1000, h: 20, z: 300 }, cloison: { t: 'Cloison', c: 'bat', w: 400, h: 10, z: 250 }, vitree: { t: 'Cloison vitrée', c: 'bat', w: 400, h: 10, z: 250 },
    poteau: { t: 'Poteau', c: 'bat', w: 40, h: 40, z: 600 }, batlog: { t: 'Bâtiment logistique (modifiable)', c: 'bat', w: 4800, h: 3000, z: 1000, n: 'Bâtiment logistique', nd: 1 }, escalier: { t: 'Escalier', c: 'bat', w: 300, h: 120, z: 300 }, sol: { t: 'Pièce', c: 'bat', w: 600, h: 400, z: 0, n: 'Pièce' },
    porte: { t: 'Porte', c: 'ouv', w: 90, h: 20, z: 210 }, porte2: { t: 'Porte double', c: 'ouv', w: 180, h: 20, z: 210 }, coulissante: { t: 'Porte coulissante', c: 'ouv', w: 120, h: 20, z: 210 },
    portail: { t: 'Porte sectionnelle', c: 'ouv', w: 400, h: 30, z: 400, n: 'Quai' }, fenetre: { t: 'Fenêtre', c: 'ouv', w: 120, h: 20, z: 120, a: 100 }, ouverture: { t: 'Ouverture', c: 'ouv', w: 100, h: 20, z: 210 },
    modele3d: { t: 'Modèle 3D importé', c: 'mod', w: 100, h: 100, z: 100 },
    portefenetre: { t: 'Porte-fenêtre', c: 'ouv', w: 140, h: 20, z: 215 }, baie: { t: 'Baie vitrée coulissante', c: 'ouv', w: 240, h: 20, z: 215 }, garage: { t: 'Porte de garage', c: 'ouv', w: 250, h: 20, z: 210, n: 'Garage' }, porterapide: { t: 'Porte rapide souple', c: 'ouv', w: 300, h: 30, z: 400 },
    zone: { t: 'Zone', c: 'sec', w: 600, h: 400, z: 0, n: 'Zone' }, allee: { t: 'Allée de circulation', c: 'sec', w: 1000, h: 320, z: 0, n: 'Allée' }, pieton: { t: 'Passage piétons', c: 'sec', w: 400, h: 120, z: 0 },
    danger: { t: 'Zone de danger', c: 'sec', w: 300, h: 300, z: 0, n: 'Danger' }, quai: { t: 'Quai de chargement', c: 'sec', w: 300, h: 250, z: 0, n: 'Quai' },
    route: { t: 'Route', c: 'sec', w: 2000, h: 700, z: 0 }, parking: { t: 'Parking véhicules', c: 'sec', w: 1500, h: 1600, z: 0 }, rondpoint: { t: 'Rond-point', c: 'sec', w: 2800, h: 2800, z: 0 },
    rack: { t: 'Rack à palettes (palettier)', c: 'sto', w: 270, h: 110, z: 600, n: 'Rack' }, rack2: { t: 'Rack double (dos à dos)', c: 'sto', w: 270, h: 240, z: 600, n: 'Rack' }, rayonnage: { t: 'Rayonnage', c: 'sto', w: 200, h: 60, z: 200 }, palette: { t: 'Palette', c: 'sto', w: 120, h: 80, z: 150 },
    bac: { t: 'Bac de rétention', c: 'sto', w: 130, h: 85, z: 45 }, armoire: { t: 'Armoire', c: 'sto', w: 120, h: 60, z: 200 }, casier: { t: 'Vestiaires', c: 'sto', w: 120, h: 50, z: 180 },
    chariot: { t: 'Chariot élévateur', c: 'man', w: 340, h: 130, z: 220 }, chariotlat: { t: 'Chariot à prise latérale', c: 'man', w: 445, h: 146, z: 250 }, gerbeur: { t: 'Gerbeur', c: 'man', w: 210, h: 110, z: 220 }, transpalette: { t: 'Transpalette', c: 'man', w: 155, h: 56, z: 120 },
    convoyeur: { t: 'Convoyeur', c: 'man', w: 600, h: 80, z: 90 }, camion: { t: 'Camion', c: 'man', w: 1360, h: 250, z: 400 },
    machine: { t: 'Machine', c: 'pro', w: 250, h: 180, z: 180, n: 'Machine' }, presse: { t: 'Presse', c: 'pro', w: 200, h: 160, z: 280, n: 'Presse' }, tour: { t: 'Tour', c: 'pro', w: 300, h: 120, z: 170, n: 'Tour' },
    etabli: { t: 'Établi', c: 'pro', w: 200, h: 80, z: 90, n: 'Établi' }, poste: { t: 'Poste de travail', c: 'pro', w: 180, h: 120, z: 90, n: 'Poste' },
    bureau: { t: 'Bureau', c: 'mob', w: 160, h: 110, z: 75, n: 'Bureau' }, table: { t: 'Table', c: 'mob', w: 180, h: 90, z: 75, n: 'Table' }, chaise: { t: 'Chaise', c: 'mob', w: 50, h: 50, z: 90 },
    extincteur: { t: 'Extincteur', c: 'sec2', w: 40, h: 40, z: 70 }, ria: { t: 'Robinet d’incendie armé', c: 'sec2', w: 70, h: 30, z: 80, a: 80 }, sortie: { t: 'Sortie de secours', c: 'sec2', w: 120, h: 40, z: 30, a: 220 },
    douche: { t: 'Douche de sécurité', c: 'sec2', w: 90, h: 90, z: 230 }, barriere: { t: 'Barrière de protection', c: 'sec2', w: 300, h: 20, z: 60 }, benne: { t: 'Benne', c: 'sec2', w: 200, h: 120, z: 130, n: 'Benne' },
    poubelle: { t: 'Conteneur de tri', c: 'sec2', w: 60, h: 60, z: 100 }, personne: { t: 'Opérateur', c: 'ope', w: 60, h: 60, z: 175 },
    nord: { t: 'Nord', c: 'ann', w: 110, h: 140, z: 0, nd: 1 }, echelle: { t: 'Échelle graphique', c: 'ann', w: 500, h: 70, z: 0, nd: 1 }
  };
  AL.PLAN_TYPES = PLAN_TYPES; AL.PLAN_CATS = PLAN_CATS;
  AL.PLAN_WALL = { mur: 1, cloison: 1, vitree: 1 };
  AL.PLAN_OPEN = { porte: 1, porte2: 1, coulissante: 1, portail: 1, fenetre: 1, ouverture: 1, portefenetre: 1, baie: 1, garage: 1, porterapide: 1 };
  AL.PLAN_FLOOR = { zone: 1, allee: 1, pieton: 1, danger: 1, quai: 1, sol: 1, route: 1, parking: 1, rondpoint: 1 };
  /* Routes et parkings : marquages calculés d'après la taille (comme les travées d'un rack), en cm.
     u = le long de l'objet (grand côté), v = en travers ; k : m marquage blanc, b bordure, s butée de roue */
  /* Rond-point (cm) : anneau roulable, bande franchissable en pavés, bordure et îlot central en herbe ; deux voies à partir de 8 m d'anneau */
  AL.rondpoint = function (w, h) {
    const m = Math.min(w, h) / 2, rw = Math.min(m * 0.6, Math.max(600, Math.min(900, m * 0.35))), ap = Math.min((m - rw) * 0.4, Math.max(80, Math.min(200, m * 0.08))), cb = Math.min(25, Math.max(0, (m - rw - ap) * 0.3));
    return { rw: rw, ap: ap, cb: cb, voies: rw >= 800 ? 2 : 1 };
  };
  AL.voirieParts = function (type, L, S) {
    const out = [], P = function (k, u, v, du, dv) { if (du > 0 && dv > 0) out.push({ k: k, u: u, v: v, du: du, dv: dv }); };
    if (type === 'route') {
      const b = S >= 300 ? 15 : 0, inner = S - 2 * b, n = Math.max(1, Math.round(inner / 350)), lw = 12;
      if (b) { P('b', 0, 0, L, b); P('b', 0, S - b, L, b); }
      if (S >= 400) { P('m', 0, b + 25, L, lw); P('m', 0, S - b - 25 - lw, L, lw); }
      const tr = 300, pas = 750, d0 = (L % pas) / 2;
      for (let i = 1; i < n; i++) {
        const v = b + inner * i / n - lw / 2;
        if (n >= 4 && n % 2 === 0 && i === n / 2) { P('m', 0, v - 10, L, lw); P('m', 0, v + 10, L, lw); continue; }
        for (let u = d0; u < L; u += pas) P('m', u, v, Math.min(tr, L - u), lw);
      }
      return out;
    }
    /* parking : places de 2,50 m environ le long, rangées de 5 m et allées d'au moins 5 m en travers */
    const n = Math.max(1, Math.round(L / 250)), sw = L / n, lw = 12, rows = [];
    const cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    if (S < 800) rows.push([0, S, 0]);
    else if (S < 1350) { const r = cl(S * 0.42, 450, 550); rows.push([0, r, 0]); }
    else {
      let m = Math.max(1, Math.round(S / 1600));
      while (m > 1 && S / m - 2 * cl(S / m * 5 / 16, 450, 550) < 500) m--;
      const Hm = S / m, r = cl(Hm * 5 / 16, 450, 550);
      for (let k = 0; k < m; k++) { rows.push([k * Hm, r, 0]); rows.push([k * Hm + Hm - r, r, 1]); }
    }
    rows.forEach(function (q) {
      const v0 = q[0], d = q[1], bas = q[2];   /* bas : le fond de la place est en bas (allée au-dessus) */
      P('m', 0, bas ? v0 + d - lw : v0, L, lw);
      for (let i = 0; i <= n; i++) P('m', Math.max(0, Math.min(L - lw, i * sw - lw / 2)), v0, lw, d);
      if (d >= 400) { const ws = Math.min(180, sw * 0.7); for (let i = 0; i < n; i++) P('s', i * sw + (sw - ws) / 2, bas ? v0 + d - 75 : v0 + 60, ws, 15); }
    });
    return out;
  };
  /* Hauteur (3D) et hauteur du bas, en cm */
  AL.planZ = function (el) { return el.hz != null ? el.hz : ((PLAN_TYPES[el.ptype] || {}).z != null ? PLAN_TYPES[el.ptype].z : 100); };
  AL.planA = function (el) { return el.alt != null ? el.alt : ((PLAN_TYPES[el.ptype] || {}).a || 0); };
  AL.mk.plan = function (p, x, y, w, h, o) {
    const d = PLAN_TYPES[p] || PLAN_TYPES.zone;
    return AL.mk.widget('plan', x || 0, y || 0, w || d.w, h || d.h, Object.assign({ ptype: p, name: d.n || '' }, d.nd ? { showDim: false } : {}, o || {}));
  };
  /* Murs tracés point par point : un rectangle par segment, prolongé d'une demi-épaisseur pour fermer les angles */
  AL.planWalls = function (pts, closed, ptype, T) {
    const out = [], n = pts.length, d = PLAN_TYPES[ptype] || PLAN_TYPES.mur;
    T = Math.max(4, Math.round(T || d.h));
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = pts[i], b = pts[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < 5) continue;
      let ang = Math.atan2(dy, dx) * 180 / Math.PI;
      if (ang > 90) ang -= 180; else if (ang <= -90) ang += 180;
      ang = Math.round(((ang % 360) + 360) % 360 * 100) / 100;
      const w = Math.round(len + T), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      out.push(AL.mk.widget('plan', Math.round(mx - w / 2), Math.round(my - T / 2), w, T, { ptype: ptype, name: '', ax: 1, rot: ang }));
    }
    return out;
  };
  /* Sol d'une pièce : polygone gardé en proportions de son cadre (il suit déplacements et redimensionnements) */
  AL.planFloor = function (pts, name, o) {
    const xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    const x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), w = Math.max(1, Math.max.apply(null, xs) - x0), h = Math.max(1, Math.max.apply(null, ys) - y0);
    return AL.mk.widget('plan', Math.round(x0), Math.round(y0), Math.round(w), Math.round(h), Object.assign({ ptype: 'sol', name: name || 'Pièce', pts: pts.map(function (p) { return [+((p.x - x0) / w).toFixed(4), +((p.y - y0) / h).toFixed(4)]; }) }, o || {}));
  };
  /* Bâtiment logistique paramétrable : murs en bardage, quais, portes, poteaux et toiture,
     calculés depuis ses dimensions ; « Décomposer » les pose comme des éléments séparés.
     Coordonnées relatives au coin du bâtiment (abs : coordonnées du plan, bâtiment non tourné). */
  AL.BATLOG_ROOF = [['2', 'Deux pans (bac acier)'], ['p', 'Toit plat avec acrotère'], ['s', 'Sheds'], ['0', 'Sans toiture']];
  AL.batlogParts = function (el, abs) {
    const W = Math.max(600, el.w), D = Math.max(600, el.h), H = Math.max(300, AL.planZ(el)), T = 25, ox = abs ? el.x : 0, oy = abs ? el.y : 0, out = [];
    const id = (el.id || 'bl') + '-';
    const P = function (k, x, y, w, h, o) { const e = AL.mk.plan(k, Math.round(ox + x), Math.round(oy + y), Math.round(w), Math.round(h), Object.assign({ name: '' }, o || {})); e.id = id + out.length; out.push(e); return e; };
    const fl = AL.planFloor([{ x: ox, y: oy }, { x: ox + W, y: oy }, { x: ox + W, y: oy + D }, { x: ox, y: oy + D }], el.name || 'Bâtiment logistique', { rev: 'beton' });
    fl.id = id + 'sol'; out.push(fl);
    /* quais (à droite) et portes de plain-pied (à gauche) sur la façade avant (bas du plan) */
    const room = W - 600, nqMax = Math.max(0, Math.floor(room / 400)), nq = Math.max(0, Math.min(nqMax, el.nq != null ? Math.round(el.nq) : Math.max(1, Math.min(10, Math.round(W / 1200))))), npMax = Math.max(0, Math.floor((room - nq * 400) / 600)), np = Math.max(0, Math.min(npMax, el.np != null ? Math.round(el.np) : 1));
    for (let i = 0; i < nq; i++) {
      const cx = W - 300 - 200 - i * 400;
      P('niveleur', cx - 100, D - T - 300, 200, 300);
    }
    const nc = D > 1800 && W > 2400 ? Math.ceil(W / 1200) : 0;
    for (let i = 1; i < nc; i++) P('poteau', i * W / nc - 20, D / 2 - 20, 40, 40, { hz: H });
    const wf = { rev: el.rev || 'bardage', hz: H }; if (el.fill) wf.fill = el.fill;
    P('mur', 0, 0, W, T, wf); P('mur', 0, D - T, W, T, wf); P('mur', 0, T, T, D - 2 * T, wf); P('mur', W - T, T, T, D - 2 * T, wf);
    for (let i = 0; i < nq; i++) { const cx = W - 300 - 200 - i * 400; P('portail', cx - 150, D - T - 2, 300, T + 4, { hz: 300, name: 'Quai ' + (i + 1) }); P('sasquai', cx - 180, D, 360, 60); }
    for (let i = 0; i < np; i++) { const cx = 300 + 250 + i * 600; P('portail', cx - 200, D - T - 2, 400, T + 4, { hz: Math.min(H - 50, 450), name: '' }); }
    P('porte', 120, D - T - 2, 90, T + 4); P('porte', W - 210, -2, 90, T + 4);
    const rf = el.roof || '2', lx = W >= D, Lg = lx ? W : D, Sh = lx ? D : W, rot = lx ? 0 : 90, rx = lx ? 0 : (W - D) / 2, ry = lx ? 0 : (D - W) / 2;
    if (rf === '2') P('toit', rx, ry, Lg, Sh, { alt: H, hz: Math.max(60, Math.round(Sh / 2 * 0.08)), rev: 'bacacier', rot: rot });
    else if (rf === 'p') P('toitplat', 0, 0, W, D, { alt: H, hz: 90 });
    else if (rf === 's') P('toitshed', rx, ry, Lg, Sh, { alt: H, hz: 300, rev: 'bacacier', rot: rot });
    return out;
  };
  /* Décomposer : les éléments du bâtiment posés sur le plan, groupés, tournés comme lui */
  AL.batlogSplit = function (el) {
    const a = (el.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), cx = el.x + el.w / 2, cy = el.y + el.h / 2, g = AL.uid();
    return AL.batlogParts(el, true).map(function (p) {
      const px = p.x + p.w / 2 - cx, py = p.y + p.h / 2 - cy, nx = cx + px * c - py * s, ny = cy + px * s + py * c, q = JSON.parse(JSON.stringify(p));
      q.id = AL.uid(); q.x = Math.round(nx - p.w / 2); q.y = Math.round(ny - p.h / 2); q.group = g;
      if (a) q.rot = (((p.rot || 0) + el.rot) % 360 + 360) % 360;
      return q;
    });
  };
  /* Formes de local prêtes à l'emploi : rectangle, L, U (points de l'axe des murs) */
  const LOCALS = {
    rect: { t: 'Local rectangulaire', p: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    L: { t: 'Local en L', p: [[0, 0], [1, 0], [1, 0.45], [0.5, 0.45], [0.5, 1], [0, 1]] },
    U: { t: 'Local en U', p: [[0, 0], [0.33, 0], [0.33, 0.55], [0.67, 0.55], [0.67, 0], [1, 0], [1, 1], [0, 1]] },
    T: { t: 'Local en T', p: [[0, 0], [1, 0], [1, 0.45], [0.68, 0.45], [0.68, 1], [0.32, 1], [0.32, 0.45], [0, 0.45]] }
  };
  AL.PLAN_LOCALS = LOCALS;
  AL.planLocal = function (k, x, y, W, H, T) {
    const pts = (LOCALS[k] || LOCALS.rect).p.map(function (q) { return { x: Math.round(x + q[0] * W), y: Math.round(y + q[1] * H) }; });
    return [AL.planFloor(pts, 'Local')].concat(AL.planWalls(pts, true, 'mur', T || 20));
  };
  const PL = function (p, x, y, w, h, o) { return AL.mk.plan(p, x, y, w, h, o); };
  /* Cotes en chaîne autour du bâtiment : 1re ligne (murs intérieurs et baies), 2e ligne (dimension totale) */
  AL.planCotes = function (els) {
    const R = AL.R, plan = els.filter(function (e) { return e.type === 'widget' && e.kind === 'plan' && !(((e.rot || 0) % 90 + 90) % 90); });
    const B = function (e) { return R.elBounds(e); };
    const ext = plan.filter(function (e) { return e.ptype === 'mur'; });
    if (!ext.length) return [];
    let X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity, T = [];
    ext.forEach(function (e) { const b = B(e); X0 = Math.min(X0, b.x); Y0 = Math.min(Y0, b.y); X1 = Math.max(X1, b.x + b.w); Y1 = Math.max(Y1, b.y + b.h); T.push(Math.min(b.w, b.h)); });
    T.sort(function (a, b) { return a - b; });
    const th = T[Math.floor(T.length / 2)] || 20, band = th * 1.6 + 4, out = [];
    const walls = plan.filter(function (e) { return AL.PLAN_WALL[e.ptype]; }), opens = plan.filter(function (e) { return AL.PLAN_OPEN[e.ptype]; });
    const OPT = { route: 'straight', measure: true, tick: true, arrowStart: false, arrowEnd: false, color: '#1F2937', width: 1.2, fs: 24, auto: 'cote', label: '' };
    const side = function (hor, edge, inner, a0, a1, sgn) {
      let p = [a0, a1];
      walls.forEach(function (w) {
        const b = B(w), along = hor ? b.w < b.h : b.h < b.w; if (!along) return;
        const near = hor ? (sgn < 0 ? b.y <= inner + 2 : b.y + b.h >= inner - 2) : (sgn < 0 ? b.x <= inner + 2 : b.x + b.w >= inner - 2);
        const c = hor ? b.x + b.w / 2 : b.y + b.h / 2;
        if (near && c > a0 + th && c < a1 - th) p.push(Math.round(c));
      });
      opens.forEach(function (o) {
        const b = B(o), c = hor ? b.y + b.h / 2 : b.x + b.w / 2, lies = hor ? b.w >= b.h : b.h >= b.w;
        if (!lies || Math.abs(c - (edge - sgn * th / 2)) > band) return;
        if (hor) p.push(Math.round(b.x), Math.round(b.x + b.w)); else p.push(Math.round(b.y), Math.round(b.y + b.h));
      });
      p.sort(function (a, b) { return a - b; });
      p = p.filter(function (v, i) { return !i || v - p[i - 1] > 6; });
      const d1 = edge + sgn * 90, d2 = edge + sgn * 170;
      const seg = function (u, v, d) { out.push(AL.mk.link(hor ? { x: u, y: d } : { x: d, y: u }, hor ? { x: v, y: d } : { x: d, y: v }, OPT)); };
      if (p.length > 2) for (let i = 1; i < p.length; i++) seg(p[i - 1], p[i], d1);
      seg(a0, a1, p.length > 2 ? d2 : d1);
    };
    side(true, Y0, Y0 + band, X0, X1, -1); side(true, Y1, Y1 - band, X0, X1, 1);
    side(false, X0, X0 + band, Y0, Y1, -1); side(false, X1, X1 - band, Y0, Y1, 1);
    return out;
  };
  function cote(x1, y1, x2, y2, o) { return AL.mk.link({ x: x1, y: y1 }, { x: x2, y: y2 }, Object.assign({ route: 'straight', measure: true, arrowStart: true, arrowEnd: true, color: '#1F2937', width: 1.5, fs: 28 }, o || {})); }
  function tplPlan() {
    kbUseFont(true);
    const els = kbHead('plIcone', 'Plan 2D / 3D', 'Stockage zone F – Phase 1');
    els.splice(1, 1);
    [].push.apply(els, kpis([['kbAtelier', '576 m²', 'Surface au sol'], ['kbTaches', '32', 'Travées de racks'], ['kbFait', '384', 'Emplacements palettes'], ['adTr', '3,20 m', 'Largeur des allées']]));
    [].push.apply(els, infoStrip(1980, 22, 1320, 176, [['Projet', 'Phase 1 stockage F'], ['Échelle', '1 carreau = 1 m'], ['Auteur', 'B. Moulid'], ['Date', '24/11/2026']]));
    const x0 = 100, y0 = 330, W = 3200, H = 1800, e = [];
    // Sols : bâtiment, bureau
    e.push(AL.planFloor([{ x: x0, y: y0 }, { x: x0 + W, y: y0 }, { x: x0 + W, y: y0 + H }, { x: x0, y: y0 + H }], 'Bâtiment F', { fill: '#F3F4F6', showDim: false, fs: 40 }));
    // Zones de gauche
    e.push(PL('zone', 130, 360, 600, 420, { name: 'Bureau logistique', fill: '#EDE5FD', stroke: '#7C3AED', fs: 34 }));
    e.push(PL('zone', 130, 810, 600, 290, { name: 'Charge batteries', fill: '#FDEFD6', stroke: '#F28C1A', fs: 34 }));
    e.push(PL('zone', 130, 1120, 600, 420, { name: 'Stock au sol', fill: '#DDF3E3', stroke: '#2E9E4B', fs: 34 }));
    e.push(PL('allee', 760, 360, 310, 1220, { name: 'Allée principale', fs: 34 }));
    e.push(PL('allee', 1090, 490, 2160, 320, { name: 'Allée 1', fs: 34 }), PL('allee', 1090, 1030, 2160, 320, { name: 'Allée 2', fs: 34 }));
    e.push(PL('pieton', 760, 1440, 310, 120, { rot: 0 }));
    e.push(PL('zone', 130, 1600, 1480, 470, { name: 'Réception', fs: 40 }), PL('zone', 1640, 1600, 1610, 470, { name: 'Expédition', fill: '#FCE9E9', stroke: '#DC2626', fs: 40 }));
    e.push(PL('danger', 1730, 1700, 430, 330, { name: 'Filmeuse' }));
    // Murs extérieurs (axe), cloisons du bureau
    AL.planWalls([{ x: x0, y: y0 }, { x: x0 + W, y: y0 }, { x: x0 + W, y: y0 + H }, { x: x0, y: y0 + H }], true, 'mur', 30).forEach(function (w) { w.showDim = false; w.hz = 750; e.push(w); });
    [].push.apply(e, AL.planWalls([{ x: 745, y: y0 }, { x: 745, y: 795 }], false, 'vitree', 10));
    [].push.apply(e, AL.planWalls([{ x: 745, y: 795 }, { x: x0, y: 795 }], false, 'cloison', 10));
    // Ouvrants
    e.push(PL('fenetre', 250, y0 - 15, 160, 30), PL('fenetre', 480, y0 - 15, 160, 30), PL('fenetre', 1500, y0 - 15, 200, 30), PL('fenetre', 2300, y0 - 15, 200, 30));
    e.push(PL('porte', 600, 790, 90, 10), PL('porte2', 665, 675, 160, 10, { rot: 90 }));
    [['Quai 1', 300], ['Quai 2', 900], ['Quai 3', 2050], ['Quai 4', 2650]].forEach(function (q) { e.push(PL('portail', q[1], y0 + H - 15, 400, 30, { name: q[0] })); });
    e.push(PL('porte', 1450, y0 + H - 15, 90, 30), PL('porte', 3180, y0 + H - 15, 90, 30));
    // Bureau, batteries, stock au sol
    e.push(PL('bureau', 170, 520, 160, 110, { name: 'Bureau' }), PL('bureau', 390, 520, 160, 110, { name: 'Bureau' }), PL('armoire', 590, 380, 120, 60, { name: 'Armoire' }));
    e.push(PL('chaise', 225, 640, 50, 50), PL('chaise', 445, 640, 50, 50), PL('personne', 440, 420, 60, 60));
    e.push(PL('chariot', 150, 880, 300, 115), PL('chariot', 470, 880, 300, 115), PL('transpalette', 170, 1020, 155, 56), PL('douche', 620, 1000, 90, 90), PL('bac', 410, 1020, 130, 70));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) e.push(PL('palette', 170 + i * 170, 1230 + j * 100, 120, 80));
    // Racks et poteaux
    [['Rack A', 380], ['Rack B1', 810], ['Rack B2', 920], ['Rack C', 1350]].forEach(function (q) { e.push(PL('rack', 1090, q[1], 2160, 110, { name: q[0], fs: 30 })); });
    [1400, 2000, 2600, 3180].forEach(function (x) { e.push(PL('poteau', x, 1500, 40, 40)); });
    e.push(PL('barriere', 1090, 1470, 280, 20), PL('gerbeur', 2400, 1140, 170, 80), PL('personne', 1700, 600, 60, 60));
    // Réception et expédition
    e.push(PL('table', 220, 1760, 200, 90, { name: 'Contrôle' }), PL('personne', 290, 1870, 60, 60));
    [[600, 1740], [760, 1740], [920, 1740], [600, 1880], [760, 1880], [920, 1880], [2250, 1740], [2410, 1740], [2570, 1740], [2250, 1880], [2410, 1880]].forEach(function (q) { e.push(PL('palette', q[0], q[1], 120, 80)); });
    e.push(PL('machine', 1820, 1740, 250, 250, { name: 'Filmeuse' }), PL('benne', 2990, 1760, 200, 120, { name: 'Déchets' }), PL('poubelle', 2880, 1780, 60, 60), PL('poubelle', 2880, 1850, 60, 60, { fill: '#F5B30F' }));
    // Sécurité
    [[720, 1050], [1040, 1560], [3220, 1560], [1600, 2040]].forEach(function (q) { e.push(PL('extincteur', q[0], q[1], 40, 40)); });
    e.push(PL('ria', 3235, 700, 70, 30, { rot: 90 }), PL('sortie', 3165, 2070, 120, 40));
    // Circulation d'un chariot (longueur mesurée), cotes
    const tr = AL.mk.link({ x: 300, y: 1960 }, { x: 2200, y: 1190 }, { route: 'straight', via: [{ x: 915, y: 1960 }, { x: 915, y: 1190 }] }); AL.applyFlow(tr, 'circE'); e.push(tr);
    e.push(cote(x0, 250, x0 + W, 250), cote(25, y0, 25, y0 + H), cote(760, 1270, 1070, 1270, { fs: 24 }), cote(3010, 490, 3010, 810, { fs: 24 }), cote(3010, 1030, 3010, 1350, { fs: 24 }), cote(1090, 1475 + 60, 3250, 1475 + 60, { fs: 24 }));
    [].push.apply(els, e);
    els[0].x = -90; els[0].w = 3490; els[0].h = y0 + H + 80;
    return finish(els);
  }
  /* ---------- Exemples de plans : atelier, maintenance ferroviaire, maison, bureaux ---------- */
  function planPage(sub, kp, info) {
    kbUseFont(true);
    const els = kbHead('plIcone', 'Plan 2D / 3D', sub); els.splice(1, 1);
    [].push.apply(els, kpis(kp));
    [].push.apply(els, infoStrip(1980, 22, 1320, 176, info));
    return els;
  }
  function planEnd(els, e, x1, y1) { [].push.apply(els, e); els[0].x = -90; els[0].w = Math.max(3490, x1 + 90); els[0].h = y1 + 80; return finish(els); }
  function m2(w, h) { return Math.round(w * h / 10000).toLocaleString('fr-FR') + ' m²'; }
  function rc(x, y, w, h) { return [{ x: x, y: y }, { x: x + w, y: y }, { x: x + w, y: y + h }, { x: x, y: y + h }]; }
  /* Élément centré en (cx, cy), posé dans l'axe d'un mur vertical si v */
  function OP(t, cx, cy, len, th, v, o) { return PL(t, Math.round(cx - len / 2), Math.round(cy - th / 2), len, th, Object.assign(v ? { rot: 90 } : {}, o || {})); }
  function WL(e, pts, closed, t, T, o) { AL.planWalls(pts, closed, t, T).forEach(function (w) { Object.assign(w, { showDim: false }, o || {}); e.push(w); }); }
  function SOL(e, pts, name, o) { e.push(AL.planFloor(pts, name, Object.assign({ showDim: false, fs: 34 }, o || {}))); }
  const DATE = '27/11/2026';

  function tplAtelier() {
    const x0 = 100, y0 = 330, W = 3400, H = 1900, e = [];
    const els = planPage('Atelier d’usinage – Implantation cible', [['kbAtelier', m2(W, H), 'Surface atelier'], ['kbTaches', '14', 'Postes de travail'], ['kbFait', '5', 'Îlots de production'], ['adTr', '3,00 m', 'Allée centrale']],
      [['Projet', 'Atelier usinage – îlots'], ['Échelle', '1 carreau = 1 m'], ['Auteur', 'B. Moulid'], ['Date', DATE]]);
    SOL(e, rc(x0, y0, W, H), 'Atelier', { rev: 'resine', fill: '#EEF1F4', fs: 40 });
    e.push(PL('zone', 130, 360, 520, 660, { name: 'Stock matière', fill: '#DDF3E3', stroke: '#2E9E4B' }), PL('zone', 680, 360, 1350, 660, { name: 'Usinage', fill: '#E4EEFC', stroke: '#1F6FE5' }));
    e.push(PL('zone', 2060, 360, 640, 660, { name: 'Soudure', fill: '#FDEFD6', stroke: '#F28C1A' }), PL('zone', 2730, 360, 740, 660, { name: 'Cellule robotisée', fill: '#EDE5FD', stroke: '#7C3AED' }));
    e.push(PL('allee', 130, 1060, 3340, 300, { name: 'Allée centrale' }));
    e.push(PL('zone', 130, 1400, 520, 800, { name: 'Outillage', fill: '#F3F4F6', stroke: '#6B7280' }), PL('zone', 680, 1400, 1250, 800, { name: 'Assemblage', fill: '#E4EEFC', stroke: '#1F6FE5' }));
    e.push(PL('zone', 1960, 1400, 600, 800, { name: 'Contrôle', fill: '#D9F2F1', stroke: '#14A3A0' }), PL('zone', 2590, 1400, 880, 800, { name: 'Emballage et expédition', fill: '#FCE9E9', stroke: '#DC2626' }));
    WL(e, rc(x0, y0, W, H), true, 'mur', 30, { hz: 800, rev: 'bardage' });
    [500, 1000, 1500, 2000, 2500, 3000].forEach(function (x) { e.push(OP('fenetre', x, y0, 200, 30)); });
    e.push(OP('porterapide', x0, 1210, 300, 30, true, { name: 'Entrée matière' }), OP('portail', x0 + W, 1210, 400, 30, true, { name: 'Accès chariots' }), OP('portail', 3030, y0 + H, 400, 30, false, { name: 'Quai' }));
    e.push(OP('porte', 400, y0 + H, 90, 30), OP('porte', 1700, y0 + H, 90, 30));
    // Stock matière
    e.push(PL('canti1', 140, 380, 500, 150, { name: 'Barres acier' }), PL('canti1', 140, 560, 500, 150, { name: 'Profilés' }));
    [[160, 760], [300, 760], [440, 760], [160, 880], [300, 880]].forEach(function (q) { e.push(PL('palette', q[0], q[1], 120, 80)); });
    e.push(PL('ph_fut_rouge', 520, 900, 56, 56), PL('ph_fut_bleu', 580, 900, 49, 48));
    // Usinage
    e.push(PL('cnc', 720, 410, 300, 220, { name: 'Centre CN 1' }), PL('cnc', 1060, 410, 300, 220, { name: 'Centre CN 2' }), PL('tour', 1420, 420, 300, 120, { name: 'Tour CN' }), PL('fraiseuse', 1780, 420, 200, 180, { name: 'Fraiseuse' }));
    e.push(PL('presse', 720, 760, 200, 160, { name: 'Presse' }), PL('scie', 980, 790, 260, 120, { name: 'Scie' }), PL('etabli', 1300, 820, 200, 80), PL('ph_perceuse', 1400, 822, 35, 60), PL('compresseur', 1820, 900, 160, 70));
    e.push(PL('ph_desserte', 1560, 680, 127, 75), PL('ph_coffre_outils', 1720, 690, 69, 41));
    // Soudure et cellule robotisée
    e.push(PL('tabsoud', 2100, 420, 200, 100, { name: 'Table soudure 1' }), PL('postesoud', 2320, 430, 60, 100), PL('tabsoud', 2420, 420, 200, 100, { name: 'Table soudure 2' }), PL('postesoud', 2630, 430, 60, 100));
    e.push(PL('ph_oxy', 2110, 600, 84, 65), PL('barriere', 2080, 700, 600, 20), PL('ph_tableau_elec', 2620, 940, 51, 61));
    e.push(PL('cellule', 2790, 400, 450, 400, { name: 'Cellule de soudage' }), PL('robot', 2955, 540, 120, 120), PL('convoyeur', 2790, 860, 600, 80, { name: 'Convoyeur' }), PL('ph_coffret', 3300, 420, 52, 43));
    // Outillage
    e.push(PL('armoutils', 150, 1430, 100, 50), PL('ph_rayon_3', 270, 1430, 235, 72), PL('etabli', 150, 1640, 200, 80), PL('ph_chariot_atelier', 400, 1640, 160, 110), PL('ph_echelle', 150, 1900, 66, 18), PL('ph_groupe', 420, 2020, 82, 56));
    // Assemblage : îlot en U
    e.push(PL('assemblage', 760, 1460, 180, 90, { name: 'Montage 1' }), PL('assemblage', 980, 1460, 180, 90, { name: 'Montage 2' }), PL('assemblage', 1200, 1460, 180, 90, { name: 'Montage 3' }));
    e.push(OP('assemblage', 1480, 1640, 180, 90, true, { name: 'Montage 4' }), PL('convbande', 760, 1760, 600, 80, { name: 'Bande de transfert' }), PL('servante', 760, 1900, 70, 50), PL('servante', 900, 1900, 70, 50));
    e.push(PL('rayonmi', 1050, 2080, 250, 80, { name: 'Bord de ligne' }), PL('rollcont', 1360, 2060, 72, 81), PL('rollcont', 1450, 2060, 72, 81), PL('tableelev', 1650, 1900, 130, 80));
    // Contrôle
    e.push(PL('controle', 2000, 1460, 200, 100, { name: 'Contrôle final' }), PL('marbre', 2260, 1460, 150, 100, { name: 'Marbre' }), PL('bureau', 2000, 1700, 160, 110), PL('fauteuilbur', 2050, 1820, 65, 65), PL('armbur', 2400, 2100, 100, 45));
    // Emballage et expédition
    e.push(PL('emballage', 2640, 1460, 200, 100), PL('filmeuse', 2900, 1450, 250, 170, { name: 'Filmeuse' }), PL('ph_carton', 2660, 1600, 39, 52), PL('ph_carton', 2710, 1600, 39, 52), PL('ph_caisse', 2770, 1610, 48, 26));
    [[2640, 1760], [2780, 1760], [2920, 1760], [3060, 1760], [2640, 1880], [2780, 1880]].forEach(function (q) { e.push(PL('palette', q[0], q[1], 120, 80)); });
    e.push(PL('chariot', 3170, 1700, 300, 115), PL('transpalette', 3250, 1880, 155, 56), PL('benne', 3250, 2050, 200, 120, { name: 'Copeaux' }));
    // Opérateurs, sécurité
    [[870, 650], [1530, 590], [2210, 540], [850, 1580], [1060, 1580], [2080, 1590], [2700, 1580]].forEach(function (q) { e.push(PL('personne', q[0], q[1], 60, 60)); });
    [[660, 1030], [2040, 1030], [3440, 1030], [660, 2160], [1940, 2160], [3440, 2160]].forEach(function (q) { e.push(PL('extincteur', q[0], q[1], 40, 40)); });
    e.push(OP('ria', x0 + W - 25, 700, 70, 30, true), PL('rinceoeil', 2650, 380, 40, 40), PL('sortie', 360, 2180, 120, 40), PL('sortie', 1660, 2180, 120, 40), PL('defib', 3420, 1380, 40, 20));
    const tr = AL.mk.link({ x: 390, y: 980 }, { x: 3030, y: 1830 }, { route: 'straight', via: [{ x: 390, y: 1210 }, { x: 3030, y: 1210 }] }); AL.applyFlow(tr, 'circE'); e.push(tr);
    e.push(cote(x0, 250, x0 + W, 250), cote(25, y0, 25, y0 + H), cote(3300, 1060, 3300, 1360, { fs: 24 }));
    return planEnd(els, e, x0 + W, y0 + H);
  }

  function tplFerro() {
    const x0 = 100, y0 = 330, W = 5200, H = 2400, e = [];
    const els = planPage('Atelier de maintenance des wagons', [['kbAtelier', m2(W, H), 'Surface du bâtiment'], ['kbTaches', '2', 'Voies de maintenance'], ['kbFait', '10 t', 'Pont roulant'], ['adTr', '3,00 m', 'Allée de circulation']],
      [['Projet', 'Atelier maintenance wagons'], ['Échelle', '1 carreau = 1 m'], ['Auteur', 'B. Moulid'], ['Date', DATE]]);
    SOL(e, rc(x0, y0, W, H), 'Atelier', { rev: 'beton', fill: '#EEF1F4', fs: 40 });
    e.push(PL('pieton', 130, 360, 5140, 120, { name: 'Cheminement piéton' }));
    e.push(PL('voie', x0, 560, W, 260, { name: 'Voie 1' }), PL('voie', x0, 1060, W, 260, { name: 'Voie 2' }));
    e.push(PL('allee', 130, 1370, 5140, 300, { name: 'Allée de circulation' }));
    e.push(PL('zone', 130, 1710, 1150, 990, { name: 'Magasin pièces', fill: '#E4EEFC', stroke: '#1F6FE5' }), PL('zone', 1310, 1710, 1400, 990, { name: 'Stock rails et traverses', fill: '#DDF3E3', stroke: '#2E9E4B' }));
    e.push(PL('zone', 2740, 1710, 1180, 990, { name: 'Atelier usinage', fill: '#FDEFD6', stroke: '#F28C1A' }), PL('zone', 3950, 1710, 660, 990, { name: 'Huiles et produits', fill: '#FCE9E9', stroke: '#DC2626' }));
    e.push(PL('zone', 4640, 1710, 630, 990, { name: 'Encadrement', fill: '#EDE5FD', stroke: '#7C3AED' }));
    WL(e, rc(x0, y0, W, H), true, 'mur', 30, { hz: 1100, rev: 'bardage' });
    WL(e, [{ x: 4630, y: 1700 }, { x: 4630, y: 2730 }], false, 'vitree', 10); WL(e, [{ x: 4630, y: 1700 }, { x: 5300, y: 1700 }], false, 'vitree', 10);
    [690, 1190].forEach(function (y) { e.push(OP('portail', x0, y, 450, 30, true, { name: 'Portail voie' }), OP('portail', x0 + W, y, 450, 30, true, { name: 'Portail voie' })); });
    e.push(OP('porterapide', x0, 1520, 300, 30, true), OP('porterapide', x0 + W, 1520, 300, 30, true), OP('porte', 4630, 1800, 90, 10, true), OP('porte', 4950, y0 + H, 90, 30), OP('porte', 2000, y0 + H, 90, 30));
    [700, 1500, 2300, 3100, 3900, 4700].forEach(function (x) { e.push(OP('fenetre', x, y0, 300, 30)); });
    // Wagons, pont roulant, nacelle
    e.push(PL('wagon', 500, 545, 1950, 290, { name: 'Wagon plat' }), PL('wagon', 2900, 1045, 1950, 290, { name: 'Wagon tombereau' }));
    e.push(PL('pontroulant', 2000, 480, 1200, 1000, { name: 'Pont roulant 10 t' }), PL('nacelle', 2550, 860, 250, 120, { name: 'Nacelle' }));
    [[2560, 600], [2560, 760], [4950, 1100]].forEach(function (q) { e.push(PL('cone', q[0], q[1], 35, 35)); });
    e.push(PL('ph_echelle', 600, 870, 66, 18), PL('ph_chariot_atelier', 1200, 880, 160, 110), PL('ph_desserte', 3400, 870, 127, 75), PL('ph_coffre_outils', 3600, 890, 69, 41));
    // Magasin
    [['Rack A', 1770], ['Rack B', 2060], ['Rack C', 2350]].forEach(function (q) { e.push(PL('rack', 180, q[1], 1000, 110, { name: q[0], fs: 28 })); });
    e.push(PL('preparateur', 820, 1910, 300, 100), PL('palette', 200, 2560, 120, 80), PL('palette', 340, 2560, 120, 80), PL('ph_rayon_3', 600, 2580, 235, 72), PL('tableelev', 950, 2560, 130, 80));
    // Rails, traverses, tourets
    e.push(PL('canti2', 1360, 1760, 520, 300, { name: 'Rails 60E1' }), PL('canti2', 1950, 1760, 520, 300, { name: 'Rails 50E6' }));
    [[1380, 2200], [1540, 2200], [1700, 2200]].forEach(function (q) { e.push(PL('touret', q[0], q[1], 120, 160)); });
    [[1950, 2200], [2110, 2200], [2270, 2200], [1950, 2420], [2110, 2420]].forEach(function (q) { e.push(PL('pilepal', q[0], q[1], 120, 80, { name: 'Traverses' })); });
    e.push(PL('conteneur20', 1360, 2420, 606, 244, { name: 'Petit matériel' }));
    // Atelier usinage
    e.push(PL('tour', 2790, 1780, 300, 120, { name: 'Tour en fosse' }), PL('perceuse', 3150, 1790, 60, 80), PL('etabli', 3260, 1790, 200, 80), PL('etabli', 3500, 1790, 200, 80), PL('postesoud', 3760, 1780, 60, 100));
    e.push(PL('ph_oxy', 3800, 1940, 84, 65), PL('presse', 2800, 2050, 200, 160, { name: 'Presse 50 t' }), PL('ph_rayon_3', 3100, 2580, 235, 72), PL('armoutils', 3400, 2600, 100, 50), PL('ph_perceuse', 3290, 1800, 35, 60));
    e.push(PL('compresseur', 3700, 2580, 160, 70), PL('ph_groupe', 3100, 2300, 82, 56));
    // Huiles et produits
    e.push(PL('armsecu', 3990, 1760, 120, 60), PL('ibc', 4150, 1750, 120, 100), PL('ph_fut_rouge', 4320, 1760, 56, 56), PL('ph_fut_rouge', 4390, 1760, 56, 56), PL('ph_fut_bleu', 4460, 1765, 49, 48));
    e.push(PL('ph_jerrican', 4000, 1900, 35, 17), PL('ph_jerrican', 4045, 1900, 35, 17), PL('cagegaz', 4000, 2560, 150, 80), PL('rinceoeil', 4540, 2000, 40, 40), PL('douche', 4500, 2580, 90, 90));
    // Encadrement
    e.push(PL('bureau', 4700, 1780, 160, 110), PL('fauteuilbur', 4750, 1900, 65, 65), PL('bureau', 4960, 1780, 160, 110), PL('fauteuilbur', 5010, 1900, 65, 65), PL('reunion', 4720, 2200, 400, 120, { name: 'Table' }));
    e.push(PL('armbur', 5150, 2600, 100, 45), PL('copieur', 4700, 2600, 70, 65), PL('ph_tableau_elec', 5200, 1760, 51, 61), PL('ph_plante1', 4680, 2400, 59, 63));
    // Manutention, opérateurs, sécurité
    e.push(PL('chariot', 1700, 1440, 230, 110), PL('tracteur', 3900, 1440, 200, 110), PL('remorque', 4110, 1445, 200, 100));
    [[900, 500], [1500, 880], [3300, 980], [3900, 1000], [1000, 1980], [3300, 1950], [4780, 2000]].forEach(function (q) { e.push(PL('personne', q[0], q[1], 60, 60)); });
    [[150, 1690], [1290, 2660], [2720, 1690], [3930, 2660], [5250, 1690], [2600, 500]].forEach(function (q) { e.push(PL('extincteur', q[0], q[1], 40, 40)); });
    e.push(OP('ria', x0 + 25, 2200, 70, 30, true), OP('ria', x0 + W - 25, 2200, 70, 30, true), PL('sortie', 1940, 2690, 120, 40), PL('sortie', 4890, 2690, 120, 40), PL('defib', 4660, 1730, 40, 20));
    const tr = AL.mk.link({ x: 700, y: 1880 }, { x: 3200, y: 1000 }, { route: 'straight', via: [{ x: 700, y: 1520 }, { x: 3200, y: 1520 }] }); AL.applyFlow(tr, 'circE'); e.push(tr);
    e.push(cote(x0, 250, x0 + W, 250), cote(25, y0, 25, y0 + H), cote(2900, 1370, 2900, 1670, { fs: 24 }));
    return planEnd(els, e, x0 + W, y0 + H);
  }

  function tplMaison() {
    const x0 = 100, y0 = 330, W = 3200, H = 1900, e = [];
    const els = planPage('Maison individuelle et jardin', [['kbAtelier', '117 m²', 'Surface habitable'], ['kbTaches', '5', 'Pièces'], ['kbFait', m2(W, H), 'Terrain'], ['adTr', '2,70 m', 'Hauteur sous plafond']],
      [['Projet', 'Maison plain-pied'], ['Échelle', '1 carreau = 1 m'], ['Auteur', 'B. Moulid'], ['Date', DATE]]);
    // Terrain, allée, terrasse, sols des pièces
    SOL(e, rc(x0, y0, W, H), 'Jardin', { rev: 'herbe', fill: '#DDF3E3', fs: 40 });
    SOL(e, rc(400, 1310, 600, 920), 'Allée', { rev: 'paves', fill: '#E7E1D7' });
    SOL(e, rc(1000, 1610, 1300, 390), 'Terrasse', { rev: 'paves', fill: '#E7E1D7' });
    SOL(e, rc(400, 700, 600, 600), 'Garage', { rev: 'beton', fill: '#EEF1F4' });
    SOL(e, rc(1000, 700, 750, 350), 'Cuisine', { rev: 'carrelage', fill: '#F3F4F6' });
    SOL(e, rc(1000, 1050, 750, 550), 'Séjour', { rev: 'parquet', fill: '#F6EBDD' });
    SOL(e, rc(1750, 700, 200, 900), 'Entrée', { rev: 'parquet', fill: '#F6EBDD', fs: 26 });
    SOL(e, rc(1950, 700, 350, 350), 'Chambre 1', { rev: 'parquet', fill: '#F6EBDD', fs: 28 });
    SOL(e, rc(1950, 1050, 350, 200), 'Salle de bains', { rev: 'carrelage', fill: '#F3F4F6', fs: 24 });
    SOL(e, rc(1950, 1250, 350, 350), 'Chambre 2', { rev: 'parquet', fill: '#F6EBDD', fs: 28 });
    // Murs et cloisons
    WL(e, rc(1000, 700, 1300, 900), true, 'mur', 20, { hz: 270, rev: 'enduit' });
    WL(e, [{ x: 1000, y: 700 }, { x: 400, y: 700 }, { x: 400, y: 1300 }, { x: 1000, y: 1300 }], false, 'mur', 20, { hz: 250, rev: 'enduit' });
    WL(e, [{ x: 1750, y: 700 }, { x: 1750, y: 1600 }], false, 'cloison', 10); WL(e, [{ x: 1950, y: 700 }, { x: 1950, y: 1600 }], false, 'cloison', 10);
    WL(e, [{ x: 1950, y: 1050 }, { x: 2300, y: 1050 }], false, 'cloison', 10); WL(e, [{ x: 1950, y: 1250 }, { x: 2300, y: 1250 }], false, 'cloison', 10);
    // Ouvrants
    e.push(OP('porte', 1850, 700, 90, 20, false, { name: 'Entrée' }), OP('porte', 1750, 875, 90, 10, true), OP('porte2', 1750, 1320, 160, 10, true), OP('porte', 1950, 960, 80, 10, true));
    e.push(OP('porte', 1950, 1150, 80, 10, true), OP('porte', 1950, 1460, 80, 10, true), OP('porte', 1000, 900, 90, 20, true), OP('garage', 700, 1300, 250, 20, false, { name: 'Porte de garage' }));
    e.push(OP('baie', 1375, 1600, 240, 20), OP('portefenetre', 1640, 1600, 140, 20), OP('fenetre', 1375, 700, 120, 20), OP('fenetre', 1600, 700, 100, 20), OP('fenetre', 2125, 700, 120, 20));
    e.push(OP('fenetre', 2125, 1600, 120, 20), OP('fenetre', 2300, 1150, 80, 20, true), OP('fenetre', 1000, 1450, 120, 20, true), OP('fenetre', 400, 1000, 100, 20, true));
    // Cuisine ouverte
    e.push(PL('cuisine', 1020, 712, 300, 60), PL('frigo', 1330, 712, 70, 70), PL('ph_cuisiniere', 1420, 713, 50, 65), PL('cuishaut', 1020, 712, 300, 35));
    e.push(PL('ilot', 1220, 860, 200, 100), PL('ph_tabouret_bar', 1235, 975, 48, 49), PL('ph_tabouret_bar', 1296, 975, 48, 49), PL('ph_tabouret_bar', 1357, 975, 48, 49));
    // Séjour : salle à manger et salon
    e.push(PL('ph_table_nappe', 1460, 1110, 226, 139), PL('ph_chaise_capit', 1495, 1055, 43, 58, { rot: 180 }), PL('ph_chaise_capit', 1610, 1055, 43, 58, { rot: 180 }), PL('ph_chaise_capit', 1495, 1255, 43, 58), PL('ph_chaise_capit', 1610, 1255, 43, 58));
    e.push(PL('ph_suspension', 1551, 1158, 43, 43), PL('ph_buffet', 1495, 1540, 244, 52, { rot: 180 }));
    e.push(PL('tapis', 1080, 1330, 220, 160), OP('meubletv', 1035, 1410, 180, 45, true), PL('ph_tb_ronde', 1125, 1345, 130, 130), OP('ph_sofa_classique', 1340, 1410, 273, 92, true, { rot: 270 }));
    e.push(PL('ph_fauteuil_cuir', 1110, 1130, 82, 99), PL('ph_plante1', 1015, 1535, 59, 63), PL('ph_bout', 1300, 1250, 55, 45));
    // Entrée, chambres, salle de bains
    e.push(PL('ph_plante2', 1865, 1520, 70, 66), PL('ph_etagere', 1765, 1000, 100, 26, { rot: 90 }));
    e.push(PL('lit2', 2045, 712, 160, 200), PL('chevet', 1995, 712, 45, 40), PL('chevet', 2212, 712, 45, 40), PL('armoireh', 2110, 985, 150, 60));
    e.push(PL('baignoire', 2120, 1060, 170, 75), PL('wc', 2140, 1172, 40, 68), PL('lavabo', 2205, 1192, 80, 50), PL('radiateur', 1965, 1065, 80, 10));
    e.push(PL('ph_lit_fer', 2195, 1265, 90, 200), PL('chevet', 2140, 1265, 45, 40), PL('ph_etag_tiroirs', 1965, 1265, 114, 49), PL('ph_lampe_archi', 2000, 1530, 20, 61));
    // Garage
    e.push(OP('voiture', 700, 1000, 450, 180, true), OP('ph_rayon_3', 450, 1000, 235, 72, true), PL('etabli', 780, 712, 200, 80), PL('lavelinge', 912, 1220, 60, 60), PL('ph_echelle', 520, 720, 66, 18));
    // Extérieur
    e.push(PL('piscine', 2450, 1650, 800, 400), PL('ph_chaise_jardin', 2520, 2090, 64, 63), PL('ph_chaise_jardin', 2620, 2090, 64, 63), PL('parasol', 2020, 1680, 250, 250));
    e.push(PL('ph_bistrot', 1080, 1690, 108, 182), PL('ph_jardiniere', 1020, 1930, 91, 41), PL('ph_jardiniere', 2190, 1930, 91, 41), PL('ph_picnic', 2700, 480, 224, 302), PL('ph_banc_bois', 2450, 1300, 116, 50));
    e.push(PL('arbre', 2850, 900, 400, 400), PL('arbre', 120, 1880, 300, 300), PL('arbre', 2950, 1300, 300, 300));
    [[1100, 420], [1400, 420], [1700, 420], [2000, 420], [2300, 420]].forEach(function (q) { e.push(PL('arbuste', q[0], q[1], 100, 100)); });
    for (let x = 400; x < 3270; x += 300) e.push(PL('haie', x, 345, Math.min(300, 3270 - x), 60));
    e.push(PL('cloture', 1000, 2220, 2300, 5), PL('portailcoul', 500, 2215, 400, 20, { name: 'Portail' }), PL('ph_lampadaire_rue', 1020, 2150, 70, 39));
    e.push(PL('personne', 1300, 1150, 60, 60), PL('personne', 2350, 1800, 60, 60));
    e.push(cote(1000, 600, 2300, 600, { fs: 24 }), cote(2400, 700, 2400, 1600, { fs: 24 }), cote(x0, 250, x0 + W, 250), cote(25, y0, 25, y0 + H));
    return planEnd(els, e, x0 + W, y0 + H);
  }

  function tplBureaux() {
    const x0 = 100, y0 = 330, W = 3000, H = 1600, e = [];
    const els = planPage('Plateau de bureaux – Aménagement', [['kbAtelier', m2(W, H), 'Surface du plateau'], ['kbTaches', '20', 'Postes en open space'], ['kbFait', '8', 'Places en réunion'], ['adTr', '3', 'Bureaux fermés']],
      [['Projet', 'Aménagement du plateau'], ['Échelle', '1 carreau = 1 m'], ['Auteur', 'B. Moulid'], ['Date', DATE]]);
    SOL(e, rc(x0, y0, W, H), 'Plateau', { rev: 'parquet', fill: '#F6EBDD', fs: 40 });
    SOL(e, rc(100, 330, 600, 600), 'Accueil', { rev: 'carrelage', fill: '#F3F4F6' });
    SOL(e, rc(100, 1500, 600, 430), 'Cafétéria', { rev: 'carrelage', fill: '#F3F4F6' });
    WL(e, rc(x0, y0, W, H), true, 'mur', 25, { hz: 300, rev: 'banche' });
    WL(e, [{ x: 100, y: 930 }, { x: 700, y: 930 }, { x: 700, y: 1500 }], false, 'vitree', 10);
    WL(e, [{ x: 100, y: 1500 }, { x: 700, y: 1500 }, { x: 700, y: 1930 }], false, 'cloison', 10);
    WL(e, [{ x: 2500, y: 330 }, { x: 2500, y: 1930 }], false, 'cloison', 10); WL(e, [{ x: 2500, y: 930 }, { x: 3100, y: 930 }], false, 'cloison', 10); WL(e, [{ x: 2500, y: 1400 }, { x: 3100, y: 1400 }], false, 'cloison', 10);
    e.push(OP('porte2', x0, 630, 180, 25, true, { name: 'Entrée' }), OP('porte', 700, 1000, 90, 10, true), OP('porte', 700, 1600, 90, 10, true));
    e.push(OP('porte', 2500, 820, 90, 10, true), OP('porte', 2500, 1300, 90, 10, true), OP('porte', 2500, 1820, 90, 10, true));
    for (let x = 300; x < 3100; x += 300) { e.push(OP('fenetre', x, y0, 200, 25), OP('fenetre', x, y0 + H, 200, 25)); }
    // Accueil
    e.push(PL('table', 400, 420, 180, 90, { name: 'Accueil' }), PL('fauteuilbur', 460, 360, 65, 65), PL('ph_lounge', 130, 700, 101, 119), PL('ph_lounge', 270, 700, 101, 119), PL('ph_tb_ronde', 420, 720, 130, 130), PL('ph_plante1', 130, 360, 59, 63), PL('ph_plante2', 620, 840, 70, 66), PL('visiteur', 300, 560, 60, 60));
    // Salle de réunion
    e.push(PL('reunion', 200, 1150, 400, 120, { name: 'Réunion' }), PL('tableaublanc', 310, 945, 180, 60));
    [230, 330, 430, 520].forEach(function (x) { e.push(PL('chaise', x, 1095, 50, 50, { rot: 180 }), PL('chaise', x, 1275, 50, 50)); });
    // Cafétéria
    e.push(PL('cuisine', 120, 1515, 300, 60), PL('frigo', 430, 1515, 70, 70), PL('fontaine', 520, 1520, 35, 35), PL('table', 160, 1680, 180, 90), PL('table', 420, 1680, 180, 90), PL('ph_sofa_cuir', 300, 1830, 181, 82, { rot: 180 }));
    [190, 280, 450, 540].forEach(function (x) { e.push(PL('chaise', x, 1625, 50, 50, { rot: 180 }), PL('chaise', x, 1775, 50, 50)); });
    // Open space : 4 îlots de 5 postes face à face
    [[440, 660], [1150, 1370]].forEach(function (r) {
      for (let i = 0; i < 5; i++) {
        const x = 820 + i * 320;
        e.push(PL('bureau', x, r[0], 160, 110), PL('fauteuilbur', x + 48, r[0] - 60, 65, 65), PL('bureau', x, r[0] + 110, 160, 110), PL('fauteuilbur', x + 48, r[0] + 225, 65, 65));
        e.push(PL('caisson', x + 110, r[0] + 5, 45, 60));
      }
    });
    e.push(PL('armbur', 760, 1000, 100, 45), PL('armbur', 880, 1000, 100, 45), PL('ph_plante1', 2400, 1000, 59, 63), PL('ph_plante2', 2400, 1820, 70, 66), PL('poubelle', 1000, 1850, 60, 60));
    // Direction, bureau partagé, reprographie
    e.push(PL('bureaul', 2780, 400, 180, 160, { name: 'Direction' }), PL('fauteuilbur', 2840, 570, 65, 65, { rot: 180 }), PL('armbur', 2980, 800, 100, 45), PL('ph_sofa_cuir', 2560, 380, 181, 82), PL('ph_bout', 2560, 470, 55, 45), PL('ph_plante1', 3020, 360, 59, 63));
    e.push(PL('bureau', 2560, 1000, 160, 110), PL('fauteuilbur', 2608, 1120, 65, 65), PL('bureau', 2860, 1000, 160, 110), PL('fauteuilbur', 2908, 1120, 65, 65), PL('ph_lampe_archi', 2700, 1010, 20, 61));
    e.push(PL('copieur', 2560, 1460, 70, 65), PL('armbur', 2680, 1460, 100, 45), PL('armbur', 2800, 1460, 100, 45), PL('ph_etag_tiroirs', 2960, 1460, 114, 49), PL('ph_bureau_metal', 2700, 1720, 200, 95));
    // Opérateurs, sécurité
    [[880, 600], [1520, 830], [2160, 600], [1200, 1300], [1840, 1530], [2860, 600]].forEach(function (q) { e.push(PL('personne', q[0], q[1], 60, 60)); });
    e.push(PL('extincteur', 720, 360, 40, 40), PL('extincteur', 2460, 360, 40, 40), PL('extincteur', 720, 1880, 40, 40), PL('sortie', 2700, 1900, 120, 40), PL('defib', 120, 940, 40, 20));
    e.push(cote(x0, 250, x0 + W, 250), cote(25, y0, 25, y0 + H));
    return planEnd(els, e, x0 + W, y0 + H);
  }
  /* ---------- Plans d'habitation au style architecte : murs pleins, mobilier au trait, cotes en chaîne ---------- */
  function planPageR(sub, kp, info, W, H) {
    kbUseFont(true);
    const els = kbHead('plIcone', 'Plan 2D / 3D', sub); els.splice(1, 1);
    Object.assign(els[0], { fill: '#FFFFFF', w: W, h: H });
    [].push.apply(els, kpis(kp));
    [].push.apply(els, infoStrip(W - 940, H - 214, 900, 170, info));
    return els;
  }
  /* Pose d'un meuble par son centre (cx, cy), dimensions d'origine (w × h) et rotation : 0 dos au mur du haut, 90 à gauche, 180 en bas, 270 à droite */
  function FUR(e, ox, oy) { return function (t, cx, cy, w, h, rot, o) { e.push(PL(t, Math.round(ox + cx - w / 2), Math.round(oy + cy - h / 2), w, h, Object.assign(rot ? { rot: rot } : {}, o || {}))); }; }
  function surf(e) { let a = 0; e.forEach(function (x) { if (x.ptype === 'sol' && !x.zs && !/^(Terrasse|Garage|Jardin)/.test(x.name)) a += AL.planArea(x); }); return a.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' m²'; }
  /* Fin commune des plans prêts : surfaces affichées, cotes en chaîne, page */
  function planFinR(e, sub, kp, info, W, H, ox, oy, nx) {
    e.push(PL('nord', ox + nx, oy - 210, 110, 140), PL('echelle', 120, H - 150, 500, 70));
    const els = planPageR(sub, kp, info, W, H);
    e.forEach(function (x) { if (x.ptype === 'sol') x.showDim = true; });
    [].push.apply(e, AL.planCotes(e));
    [].push.apply(els, e);
    return finish(els);
  }
  function planKit(ox, oy) {
    const e = [];
    return { e: e, F: FUR(e, ox, oy), R: function (x, y, w, h) { return rc(ox + x, oy + y, w, h); }, P: function (l) { return l.map(function (q) { return { x: ox + q[0], y: oy + q[1] }; }); },
      C: function (pts, t) { WL(e, pts.map(function (q) { return { x: ox + q[0], y: oy + q[1] }; }), false, t || 'cloison', t === 'mur' ? 20 : 10, { hz: t === 'mur' ? 270 : 250 }); },
      O: function (t, x, y, len, th, v, o) { e.push(OP(t, ox + x, oy + y, len, th, v, o)); } };
  }
  function tplStudio() {
    const W = 1900, H = 1360, ox = 560, oy = 520, k = planKit(ox, oy), e = k.e, F = k.F;
    SOL(e, k.R(0, 0, 460, 420), 'Pièce principale', { rev: 'parquet', fs: 28 });
    SOL(e, k.R(460, 0, 240, 220), 'Salle d’eau', { rev: 'carrelage', fs: 22 });
    SOL(e, k.R(460, 220, 240, 200), 'Entrée', { rev: 'carrelage', fs: 22 });
    WL(e, k.R(0, 0, 700, 420), true, 'mur', 20, { hz: 260, rev: 'enduit' });
    k.C([[460, 0], [460, 420]]); k.C([[460, 220], [700, 220]]);
    k.O('porte', 700, 340, 90, 20, true, { name: 'Entrée', flip: 2 }); k.O('porte', 530, 220, 70, 10); k.O('ouverture', 460, 360, 80, 10, true);
    k.O('portefenetre', 330, 420, 140, 20); k.O('fenetre', 0, 200, 120, 20, true); k.O('fenetre', 600, 0, 60, 20);
    F('lit2', 100, 110, 160, 200); F('chevet', 205, 30, 45, 40); F('cuisine', 425, 160, 300, 60, 270); F('frigo', 650, 260, 70, 70);
    F('ph_bistrot', 300, 300, 108, 182); F('canape2', 140, 365, 160, 90, 180); F('meubletv', 32, 270, 180, 45, 90);
    F('douchei', 640, 55, 90, 90); F('wc', 656, 160, 40, 68, 270); F('lavabo', 490, 80, 80, 50, 90); F('armbur', 560, 388, 100, 45, 180);
    return planFinR(e, 'Studio – T1', [['kbAtelier', surf(e), 'Surface habitable'], ['kbTaches', '3', 'Pièces'], ['kbFait', '1', 'Pièce de vie'], ['adTr', '2,60 m', 'Hauteur sous plafond']],
      [['Projet', 'Studio T1'], ['Échelle', 'Cotes en m'], ['Auteur', 'B. Moulid'], ['Date', DATE]], W, H, ox, oy, 930);
  }
  function tplAppartT2() {
    const W = 2000, H = 1520, ox = 560, oy = 520, k = planKit(ox, oy), e = k.e, F = k.F;
    SOL(e, k.R(0, 0, 340, 330), 'Chambre', { rev: 'parquet', fs: 28 });
    SOL(e, k.R(340, 0, 240, 230), 'Salle de bains', { rev: 'carrelage', fs: 22 });
    SOL(e, k.R(580, 0, 220, 230), 'Entrée', { rev: 'carrelage', fs: 24 });
    SOL(e, k.R(0, 330, 340, 250), 'Cuisine', { rev: 'carrelage', fs: 26 });
    SOL(e, k.R(340, 230, 460, 350), 'Séjour', { rev: 'parquet', fs: 32 });
    WL(e, k.R(0, 0, 800, 580), true, 'mur', 20, { hz: 260, rev: 'enduit' });
    k.C([[340, 0], [340, 330]]); k.C([[0, 330], [340, 330]]); k.C([[580, 0], [580, 230]]); k.C([[340, 230], [580, 230]]);
    k.O('porte', 690, 0, 90, 20, false, { name: 'Entrée', flip: 2 }); k.O('porte', 340, 285, 80, 10, true, { flip: 2 }); k.O('porte', 580, 170, 70, 10, true, { flip: 2 });
    k.O('fenetre', 170, 0, 120, 20); k.O('fenetre', 460, 0, 60, 20); k.O('baie', 800, 420, 240, 20, true); k.O('fenetre', 690, 580, 120, 20); k.O('fenetre', 170, 580, 120, 20); k.O('fenetre', 0, 455, 100, 20, true);
    F('lit2', 110, 160, 160, 200, 90); F('chevet', 30, 57, 45, 40, 90); F('chevet', 30, 263, 45, 40, 90); F('armoireh', 305, 110, 150, 60, 270);
    F('baignoire', 430, 48, 170, 75); F('wc', 379, 160, 40, 68, 90); F('lavabo', 460, 200, 80, 50, 180); F('plante', 770, 40, 50, 50); F('armbur', 767, 170, 100, 45, 270);
    F('cuisine', 175, 540, 300, 60, 180); F('frigo', 45, 380, 70, 70, 90);
    F('tapis', 455, 410, 200, 140); F('meubletv', 455, 255, 180, 45); F('tablebasse', 455, 410, 120, 60); F('canape', 455, 525, 220, 95, 180); F('tablemanger', 690, 400, 180, 90, 90); F('lampadaire', 372, 470, 40, 40);
    return planFinR(e, 'Appartement – T2', [['kbAtelier', surf(e), 'Surface habitable'], ['kbTaches', '5', 'Pièces'], ['kbFait', '1', 'Chambre'], ['adTr', '2,60 m', 'Hauteur sous plafond']],
      [['Projet', 'Appartement T2'], ['Échelle', 'Cotes en m'], ['Auteur', 'B. Moulid'], ['Date', DATE]], W, H, ox, oy, 1030);
  }
  function tplMaisonT4() {
    const W = 2900, H = 1900, ox = 560, oy = 520, k = planKit(ox, oy), e = k.e, F = k.F;
    SOL(e, k.R(0, 0, 360, 360), 'Chambre 1', { rev: 'parquet', fs: 28 });
    SOL(e, k.R(360, 0, 240, 360), 'Salle de bains', { rev: 'carrelage', fs: 22 });
    SOL(e, k.R(600, 0, 360, 360), 'Chambre 2', { rev: 'parquet', fs: 28 });
    SOL(e, k.R(960, 0, 340, 360), 'Chambre 3', { rev: 'parquet', fs: 28 });
    SOL(e, k.R(0, 360, 1300, 120), 'Dégagement', { rev: 'parquet', fs: 24 });
    SOL(e, k.R(0, 480, 760, 480), 'Séjour', { rev: 'parquet', fs: 34 });
    SOL(e, k.R(760, 480, 540, 480), 'Cuisine', { rev: 'carrelage', fs: 30 });
    SOL(e, k.R(1300, 360, 600, 600), 'Garage', { rev: 'beton', fs: 30 });
    WL(e, k.P([[0, 0], [1300, 0], [1300, 360], [1900, 360], [1900, 960], [0, 960]]), true, 'mur', 20, { hz: 270, rev: 'enduit' });
    k.C([[1300, 360], [1300, 960]], 'mur');
    k.C([[360, 0], [360, 360]]); k.C([[600, 0], [600, 360]]); k.C([[960, 0], [960, 360]]); k.C([[0, 360], [1300, 360]]); k.C([[760, 480], [1300, 480]]); k.C([[760, 480], [760, 960]]);
    k.O('porte', 0, 420, 90, 20, true, { name: 'Entrée' }); k.O('porte', 300, 360, 80, 10); k.O('porte', 420, 360, 70, 10); k.O('porte', 660, 360, 80, 10); k.O('porte', 1020, 360, 80, 10);
    k.O('porte', 1240, 480, 80, 10, false, { flip: 2 }); k.O('porte', 1300, 420, 80, 20, true); k.O('ouverture', 760, 720, 200, 10, true); k.O('garage', 1600, 960, 250, 20, false, { name: 'Garage' });
    k.O('fenetre', 180, 0, 120, 20); k.O('fenetre', 480, 0, 60, 20); k.O('fenetre', 780, 0, 120, 20); k.O('fenetre', 1130, 0, 120, 20); k.O('fenetre', 1300, 180, 100, 20, true);
    k.O('baie', 560, 960, 240, 20); k.O('fenetre', 0, 720, 120, 20, true); k.O('fenetre', 1030, 960, 120, 20); k.O('fenetre', 1900, 660, 100, 20, true);
    F('lit2', 180, 110, 160, 200); F('chevet', 76, 30, 45, 40); F('chevet', 284, 30, 45, 40); F('armoireh', 40, 270, 150, 60, 90);
    F('baignoire', 452, 48, 170, 75); F('wc', 561, 200, 40, 68, 270); F('lavabo', 570, 290, 80, 50, 270); F('sechserv', 370, 200, 50, 10, 90);
    F('lit2', 780, 110, 160, 200); F('chevet', 676, 30, 45, 40); F('chevet', 884, 30, 45, 40); F('commode', 930, 260, 100, 50, 270);
    F('lit1', 1060, 105, 90, 190); F('chevet', 1130, 30, 45, 40); F('bureaul', 1200, 270, 180, 160, 180); F('plante', 1265, 440, 50, 50);
    F('tapis', 190, 720, 200, 140, 90); F('meubletv', 32, 720, 180, 45, 90); F('tablebasse', 190, 720, 120, 60, 90); F('canape', 350, 720, 220, 95, 270); F('fauteuil', 190, 900, 85, 85, 180);
    F('tablemanger', 580, 720, 180, 90, 90); F('lampadaire', 40, 920, 40, 40); F('plante', 720, 920, 50, 50);
    F('cuisine', 1265, 720, 300, 60, 270); F('frigo', 1260, 905, 70, 70, 270); F('ilot', 1000, 720, 200, 100);
    F('voiture', 1600, 640, 450, 180, 90); F('etabli', 1850, 500, 200, 80, 270); F('lavelinge', 1460, 400, 60, 60); F('ph_rayon_3', 1346, 720, 235, 72, 90);
    return planFinR(e, 'Maison de plain-pied – T4 avec garage', [['kbAtelier', surf(e), 'Surface habitable'], ['kbTaches', '8', 'Pièces'], ['kbFait', '3', 'Chambres'], ['adTr', '36 m²', 'Garage']],
      [['Projet', 'Maison T4'], ['Échelle', 'Cotes en m'], ['Auteur', 'B. Moulid'], ['Date', DATE]], W, H, ox, oy, 2080);
  }
  function tplMaisonT3() {
    const W = 2300, H = 1860, ox = 560, oy = 520, e = [], F = FUR(e, ox, oy);
    const R = function (x, y, w, h) { return rc(ox + x, oy + y, w, h); }, P = function (l) { return l.map(function (q) { return { x: ox + q[0], y: oy + q[1] }; }); };
    const C = function (pts) { WL(e, P(pts), false, 'cloison', 10, { hz: 250 }); }, O = function (t, x, y, len, th, v, o) { e.push(OP(t, ox + x, oy + y, len, th, v, o)); };
    SOL(e, R(0, 0, 440, 360), 'Chambre 1', { rev: 'parquet', fs: 30 });
    SOL(e, R(440, 0, 260, 240), 'Salle de bains', { rev: 'carrelage', fs: 22 });
    SOL(e, R(440, 240, 120, 120), 'WC', { rev: 'carrelage', fs: 20 });
    SOL(e, R(700, 0, 500, 360), 'Chambre 2', { rev: 'parquet', fs: 30 });
    SOL(e, P([[560, 240], [700, 240], [700, 360], [1200, 360], [1200, 480], [0, 480], [0, 360], [560, 360]]), 'Dégagement', { rev: 'parquet', fs: 24 });
    SOL(e, R(0, 480, 700, 420), 'Séjour', { rev: 'parquet', fs: 34 });
    SOL(e, R(700, 480, 500, 420), 'Cuisine', { rev: 'carrelage', fs: 30 });
    WL(e, R(0, 0, 1200, 900), true, 'mur', 20, { hz: 270, rev: 'enduit' });
    C([[440, 0], [440, 360]]); C([[700, 0], [700, 360]]); C([[440, 240], [700, 240]]); C([[560, 240], [560, 360]]);
    C([[0, 360], [560, 360]]); C([[700, 360], [1200, 360]]); C([[700, 480], [1200, 480]]); C([[700, 480], [700, 900]]);
    O('porte', 0, 420, 90, 20, true, { name: 'Entrée' }); O('porte', 380, 360, 80, 10); O('porte', 500, 360, 70, 10, false, { flip: 2 }); O('porte', 630, 240, 70, 10);
    O('porte', 760, 360, 80, 10); O('porte', 1140, 480, 80, 10, false, { flip: 2 }); O('ouverture', 700, 690, 180, 10, true);
    O('fenetre', 220, 0, 120, 20); O('fenetre', 570, 0, 60, 20); O('fenetre', 950, 0, 140, 20); O('fenetre', 1200, 180, 100, 20, true);
    O('baie', 350, 900, 240, 20); O('fenetre', 0, 690, 120, 20, true); O('fenetre', 950, 900, 120, 20); O('fenetre', 1200, 690, 100, 20, true);
    // Chambre 1
    F('lit2', 200, 110, 160, 200); F('chevet', 96, 30, 45, 40); F('chevet', 304, 30, 45, 40); F('armoireh', 405, 105, 150, 60, 270); F('commode', 35, 290, 100, 50, 90);
    // Salle de bains et WC
    F('baignoire', 532, 48, 170, 75); F('lavabo', 670, 120, 80, 50, 270); F('sechserv', 450, 170, 50, 10, 90); F('wc', 500, 279, 40, 68);
    // Chambre 2
    F('lit2', 960, 110, 160, 200); F('chevet', 856, 30, 45, 40); F('chevet', 1064, 30, 45, 40); F('armoireh', 735, 200, 150, 60, 90); F('commode', 1170, 270, 100, 50, 270);
    // Dégagement, séjour, salle à manger
    F('plante', 655, 440, 50, 50);
    F('tapis', 190, 650, 200, 140, 90); F('meubletv', 32, 650, 180, 45, 90); F('tablebasse', 200, 650, 120, 60, 90); F('canape', 345, 650, 220, 95, 270); F('fauteuil', 205, 830, 85, 85, 180);
    F('tablemanger', 535, 700, 180, 90, 90); F('lampadaire', 40, 860, 40, 40); F('plante', 655, 865, 50, 50);
    // Cuisine
    F('cuisine', 1165, 710, 300, 60, 270); F('frigo', 1055, 520, 70, 70); F('ilot', 925, 720, 200, 100, 90);
    e.push(PL('nord', ox + 1460, oy - 210, 110, 140), PL('echelle', 120, H - 150, 500, 70));
    const els = planPageR('Maison de plain-pied – T3', [['kbAtelier', surf(e), 'Surface habitable'], ['kbTaches', '7', 'Pièces'], ['kbFait', '2', 'Chambres'], ['adTr', '2,70 m', 'Hauteur sous plafond']],
      [['Projet', 'Maison T3'], ['Échelle', 'Cotes en m'], ['Auteur', 'B. Moulid'], ['Date', DATE]], W, H);
    e.forEach(function (x) { if (x.ptype === 'sol') x.showDim = true; });
    [].push.apply(e, AL.planCotes(e));
    [].push.apply(els, e);
    return finish(els);
  }
  function tplAppartT3() {
    const W = 2200, H = 1640, ox = 560, oy = 520, e = [], F = FUR(e, ox, oy);
    const R = function (x, y, w, h) { return rc(ox + x, oy + y, w, h); };
    const C = function (pts) { WL(e, pts.map(function (q) { return { x: ox + q[0], y: oy + q[1] }; }), false, 'cloison', 10, { hz: 250 }); }, O = function (t, x, y, len, th, v, o) { e.push(OP(t, ox + x, oy + y, len, th, v, o)); };
    SOL(e, R(0, 0, 340, 340), 'Chambre 1', { rev: 'parquet', fs: 28 });
    SOL(e, R(340, 0, 200, 340), 'Entrée', { rev: 'carrelage', fs: 24 });
    SOL(e, R(540, 0, 260, 340), 'Salle de bains', { rev: 'carrelage', fs: 22 });
    SOL(e, R(800, 0, 300, 340), 'Chambre 2', { rev: 'parquet', fs: 28 });
    SOL(e, R(0, 340, 340, 400), 'Cuisine', { rev: 'carrelage', fs: 28 });
    SOL(e, R(340, 340, 760, 400), 'Séjour', { rev: 'parquet', fs: 34 });
    WL(e, R(0, 0, 1100, 740), true, 'mur', 20, { hz: 260, rev: 'enduit' });
    C([[340, 0], [340, 740]]); C([[540, 0], [540, 340]]); C([[800, 0], [800, 340]]); C([[0, 340], [340, 340]]); C([[540, 340], [1100, 340]]);
    O('porte', 440, 0, 90, 20, false, { name: 'Entrée', flip: 2 }); O('porte', 340, 270, 80, 10, true, { flip: 2 }); O('porte', 540, 270, 70, 10, true); O('porte', 1050, 340, 80, 10);
    O('ouverture', 340, 540, 200, 10, true);
    O('fenetre', 150, 0, 120, 20); O('fenetre', 700, 0, 60, 20); O('fenetre', 950, 0, 120, 20); O('fenetre', 1100, 170, 100, 20, true);
    O('baie', 850, 740, 240, 20); O('portefenetre', 520, 740, 140, 20); O('fenetre', 150, 740, 120, 20);
    // Chambre 1
    F('lit2', 110, 175, 160, 200, 90); F('chevet', 30, 70, 45, 40, 90); F('chevet', 30, 280, 45, 40, 90); F('armoireh', 305, 110, 150, 60, 270);
    // Entrée, salle de bains
    F('plante', 512, 38, 50, 50);
    F('baignoire', 632, 48, 170, 75); F('wc', 761, 160, 40, 68, 270); F('lavabo', 680, 310, 80, 50, 180); F('lavelinge', 765, 290, 60, 60, 270);
    // Chambre 2
    F('lit2', 930, 110, 160, 200); F('chevet', 826, 30, 45, 40); F('chevet', 1033, 30, 45, 40); F('armoireh', 1065, 170, 150, 60, 270);
    // Cuisine
    F('cuisine', 40, 540, 300, 60, 90); F('frigo', 290, 385, 70, 70);
    // Séjour
    F('tapis', 880, 480, 200, 140); F('meubletv', 880, 370, 180, 45); F('tablebasse', 880, 480, 120, 60); F('canape', 880, 600, 220, 95, 180); F('fauteuil', 1040, 480, 85, 85, 270);
    F('tablemanger', 520, 560, 180, 90); F('lampadaire', 1068, 706, 40, 40); F('plante', 372, 706, 50, 50);
    e.push(PL('nord', ox + 1330, oy - 210, 110, 140), PL('echelle', 120, H - 150, 500, 70));
    const els = planPageR('Appartement – T3', [['kbAtelier', surf(e), 'Surface habitable'], ['kbTaches', '6', 'Pièces'], ['kbFait', '2', 'Chambres'], ['adTr', '2,60 m', 'Hauteur sous plafond']],
      [['Projet', 'Appartement T3'], ['Échelle', 'Cotes en m'], ['Auteur', 'B. Moulid'], ['Date', DATE]], W, H);
    e.forEach(function (x) { if (x.ptype === 'sol') x.showDim = true; });
    [].push.apply(e, AL.planCotes(e));
    [].push.apply(els, e);
    return finish(els);
  }
  const PLAN_EX = [{ k: 'maisont3', t: 'Maison de plain-pied T3 (style architecte)', f: tplMaisonT3, pst: 'archi' }, { k: 'maisont4', t: 'Maison T4 avec garage (style architecte)', f: tplMaisonT4, pst: 'archi' },
    { k: 'appart', t: 'Appartement T3 (style architecte)', f: tplAppartT3, pst: 'archi' }, { k: 'appart2', t: 'Appartement T2 (style architecte)', f: tplAppartT2, pst: 'archi' }, { k: 'studio', t: 'Studio T1 (style architecte)', f: tplStudio, pst: 'archi' },
    { k: 'entrepot', t: 'Entrepôt logistique', f: tplPlan }, { k: 'atelier', t: 'Atelier d’usinage', f: tplAtelier }, { k: 'ferro', t: 'Atelier de maintenance ferroviaire', f: tplFerro },
    { k: 'maison', t: 'Maison individuelle et jardin', f: tplMaison }, { k: 'bureaux', t: 'Plateau de bureaux', f: tplBureaux }];
  const PLAN_INS = {};
  Object.keys(PLAN_TYPES).forEach(function (k) { PLAN_INS[k] = function () { return [k === 'sol' ? AL.planFloor([{ x: 0, y: 0 }, { x: 600, y: 0 }, { x: 600, y: 400 }, { x: 0, y: 400 }]) : PL(k, 0, 0)]; }; });
  PLAN_INS.cote = function () { return [cote(0, 0, 500, 0)]; };
  Object.keys(LOCALS).forEach(function (k) { PLAN_INS['local' + k] = function () { return AL.planLocal(k, 0, 0, 1200, 800, 20); }; });

  /* ---------- Diagramme spaghetti ---------- */
  function plen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
  function crossings(pts) {
    const X = function (a, b, c, d) {
      const o = function (p, q, r) { return Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); };
      return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    };
    let n = 0;
    for (let i = 0; i < pts.length - 1; i++) for (let j = i + 2; j < pts.length - 1; j++) if (X(pts[i], pts[i + 1], pts[j], pts[j + 1])) n++;
    return n;
  }
  function spPlan(ox, oy, st, path, flow) {
    const e = [PL('vide', ox, oy, 880, 600, { showDim: false, name: ' ' })];
    [[ox, oy, 880, 12], [ox, oy + 588, 880, 12], [ox, oy, 12, 600], [ox + 868, oy, 12, 600]].forEach(function (q) { e.push(PL('mur', q[0], q[1], q[2], q[3], { showDim: false })); });
    st.forEach(function (q) { e.push(PL('poste', ox + q[1], oy + q[2], q[3] || 150, q[4] || 100, { name: q[0], fs: 19, showDim: false, fill: q[5] })); });
    const pts = path.map(function (p) { return [ox + p[0], oy + p[1]]; });
    const lk = AL.mk.link({ x: pts[0][0], y: pts[0][1] }, { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] }, { route: 'straight', via: pts.slice(1, -1).map(function (p) { return { x: p[0], y: p[1] }; }), fs: 22 });
    AL.applyFlow(lk, flow);
    e.push(lk);
    return { els: e, len: plen(pts) / 100, cross: crossings(pts) };
  }
  function tplSpaghetti() {
    kbUseFont(true);
    const els = kbHead('spIcone', 'Diagramme spaghetti', 'Tracer • Mesurer • Réduire');
    const ST = '#E4EEFC';
    const av = spPlan(46, 330, [['Stock MP', 40, 40, 150, 100, ST], ['1 Découpe', 650, 60], ['2 Perçage', 260, 440], ['3 Soudure', 690, 440], ['4 Assemblage', 330, 190, 170], ['5 Peinture', 50, 300], ['6 Contrôle', 560, 260], ['Expédition', 40, 470, 150, 100, ST]],
      [[115, 90], [725, 110], [330, 490], [765, 490], [415, 240], [125, 350], [635, 310], [450, 120], [115, 520]], 'spaghetti');
    const ap = spPlan(1014, 330, [['Stock MP', 40, 250, 150, 100, ST], ['1 Découpe', 220, 440], ['2 Perçage', 400, 440], ['3 Soudure', 580, 440], ['4 Assemblage', 690, 250, 160], ['5 Peinture', 580, 60], ['6 Contrôle', 400, 60], ['Expédition', 220, 60, 150, 100, ST]],
      [[190, 300], [295, 444], [475, 437], [655, 443], [692, 300], [655, 163], [475, 157], [370, 112]], 'spaghetti2');
    const gain = Math.round(100 * (1 - ap.len / av.len));
    const fr = function (v) { return v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
    [].push.apply(els, kpis([['adTr', fr(av.len) + ' m', 'Avant (par cycle)'], ['kbFait', fr(ap.len) + ' m', 'Après (par cycle)'], ['ddBaisse', '−' + gain + ' %', 'Distance parcourue'], ['ddAlerte', av.cross + ' → ' + ap.cross, 'Croisements']]));
    [].push.apply(els, grp(pnl(8, 236, 956, 730, 'Avant : implantation actuelle', '#DC2626', { ui: 'route' })));
    [].push.apply(els, av.els);
    [].push.apply(els, grp(pnl(976, 236, 956, 730, 'Après : cellule en U', '#2E9E4B', { ui: 'route' })));
    [].push.apply(els, ap.els);
    [['Trajet avant', '#DC2626', 46], ['Trajet après', '#2E9E4B', 1014]].forEach(function (q) { els.push(L(q[2] + 10, 950, q[2] + 70, 950, { color: q[1], width: 4 }), TX(q[0] + ' : longueur mesurée automatiquement', q[2] + 84, 940, 760, 18, { color: '#4B5563', pad: 0 })); });
    const Y0 = 982, ob = pnl(8, Y0, 956, 250, 'Constats', KB.navy, { ui: 'eye' });
    ['Retours en arrière entre la soudure et l’assemblage', 'Stock et expédition éloignés des postes qui les utilisent', 'Traversées de l’atelier : risque de collision avec les chariots'].forEach(function (t, i) {
      ob.push(card(24, Y0 + 76 + i * 56, 924, 48), PI('alert', 38, Y0 + 87 + i * 56, 26, '#DC2626'), TX(t, 76, Y0 + 89 + i * 56, 860, 19, { color: KB.ink, pad: 0 }));
    });
    [].push.apply(els, grp(ob));
    const ac = pnl(976, Y0, 520, 250, 'Actions', KB.navy, { ui: 'checkSquare' });
    ['Implanter les postes dans l’ordre du flux', 'Rapprocher stock et expédition', 'Marquer un chemin piéton au sol'].forEach(function (t, i) {
      ac.push(card(992, Y0 + 76 + i * 56, 488, 48), PI('checkCircle', 1004, Y0 + 87 + i * 56, 26, '#2E9E4B'), TX(t, 1042, Y0 + 89 + i * 56, 430, 18, { color: KB.ink, pad: 0 }));
    });
    [].push.apply(els, grp(ac));
    [].push.apply(els, kbGoal(1512, Y0, 420, 250, 'Diviser par deux\nla distance parcourue\nd’ici février 2027.', 23));
    els[0].h = Y0 + 250 + 12;
    return finish(els);
  }
  const SP_INS = {
    poste: function () { return [PL('poste', 0, 0, 150, 100, { name: 'Poste', fs: 19, showDim: false })]; },
    stock: function () { return [PL('poste', 0, 0, 150, 100, { name: 'Stock', fs: 19, showDim: false, fill: '#E4EEFC' })]; },
    personne: function () { return [PL('personne', 0, 0, 60, 60)]; },
    cote: function () { return [cote(0, 0, 400, 0, { fs: 22 })]; }
  };

  /* ---------- Mind map ---------- */
  function tplMindmap() {
    kbUseFont(true);
    const els = kbHead('mindIcone', 'Mind map', 'Explorer • Organiser • Décider');
    const center = sh('rect', 790, 586, 360, 150, { text: 'Projet Lean\nLigne A', fill: KB.navy, stroke: 'none', sw: 0, radius: 75, color: '#FFFFFF', bold: true, fs: 38, shadow: true });
    const B = [
      ['Objectifs', '#2E9E4B', '#DDF3E3', 'L', 400, ['Lead time −30 %', 'Zéro accident', 'Stocks −20 %']],
      ['Équipe', '#1F6FE5', '#E4EEFC', 'L', 660, ['Chef de projet : B. Moulid', 'Méthodes et logistique', 'Opérateurs de la ligne A']],
      ['Risques', '#DC2626', '#FCE9E9', 'L', 920, ['Résistance au changement', 'Disponibilité des équipes', 'Budget limité']],
      ['Outils', '#F28C1A', '#FCEEDD', 'R', 400, ['VSM', '5S', 'Kanban']],
      ['Indicateurs', '#7C3AED', '#EDE5FD', 'R', 660, ['TRS', 'Taux de service', 'Lead time']],
      ['Planning', '#14A3A0', '#D9F2F1', 'R', 920, ['Diagnostic : décembre', 'Chantiers : janvier – mars', 'Bilan : avril 2027']]];
    const nodes = [], links = [];
    B.forEach(function (b) {
      const left = b[3] === 'L', mx = left ? 340 : 1320, main = sh('rect', mx, b[4] - 43, 280, 86, { text: b[0], fill: b[1], stroke: 'none', sw: 0, radius: 43, color: '#FFFFFF', bold: true, fs: 28, shadow: true });
      nodes.push(main);
      links.push(AL.mk.link({ id: center.id }, { id: main.id }, { route: 'curve', color: b[1], width: 6, arrowEnd: false }));
      b[5].forEach(function (t, i) {
        const sub = sh('rect', left ? 20 : 1650, b[4] - 30 + (i - 1) * 80, 270, 60, { text: t, fill: b[2], stroke: b[1], sw: 2, radius: 14, color: KB.ink, fs: fitFs(t, 21, 246, false, 15) });
        nodes.push(sub);
        links.push(AL.mk.link({ id: main.id }, { id: sub.id }, { route: 'curve', color: b[1], width: 3, arrowEnd: false }));
      });
    });
    els.push(center); [].push.apply(els, nodes); [].push.apply(els, links);
    els[0].h = 1060;
    return finish(els);
  }
  const MIND_INS = {
    centre: function () { kbUseFont(true); return finish([sh('rect', 0, 0, 360, 150, { text: 'Sujet central', fill: KB.navy, stroke: 'none', sw: 0, radius: 75, color: '#FFFFFF', bold: true, fs: 34, shadow: true })]); },
    idee: function () { kbUseFont(true); return finish([sh('rect', 0, 0, 280, 86, { text: 'Idée', fill: '#1F6FE5', stroke: 'none', sw: 0, radius: 43, color: '#FFFFFF', bold: true, fs: 28, shadow: true })]); },
    sous: function () { kbUseFont(true); return finish([sh('rect', 0, 0, 270, 60, { text: 'Sous-idée', fill: '#E4EEFC', stroke: '#1F6FE5', sw: 2, radius: 14, color: KB.ink, fs: 21 })]); }
  };

  /* ---------- Outils ---------- */
  const Z = {
    sipoc: { S: [SIP.S.c, 'Ajouter un fournisseur'], I: [SIP.I.c, 'Ajouter une entrée'], P: [SIP.P.c, 'Ajouter une étape du processus'], O: [SIP.O.c, 'Ajouter une sortie'], C: [SIP.C.c, 'Ajouter un client'] },
    swot: { S: [C.G, 'Ajouter une force'], W: [C.Y, 'Ajouter une faiblesse'], O: [C.B, 'Ajouter une opportunité'], T: [C.R, 'Ajouter une menace'] },
    pdca: { P: [C.B, 'Plan : ajouter une action'], D: [C.G, 'Do : ajouter une réalisation'], C: [C.Y, 'Check : ajouter un contrôle'], A: [C.R, 'Act : ajouter une action'] }
  };
  function letters(tool) { return Object.keys(Z[tool]).map(function (k) { return { act: 'zone:' + k, letter: k, color: Z[tool][k][0], tip: Z[tool][k][1] }; }); }
  const ALLCATS = ['sites', 'drapeaux', 'transport', 'logistique', 'production', 'acteurs', 'information', 'finance', 'amelioration', 'vsm', 'picto'];
  const cats = function (first) { return first.concat(ALLCATS.filter(function (c) { return first.indexOf(c) < 0; })); };

  /* ---------- Diagramme d'Ishikawa (5M / 6M) ---------- */
  const W = C.W;
  const IK = {
    navy: '#13305F', bone: '#16365F', cline: '#1D4F91', text: '#1F2937',
    cats: {
      machine: { t: 'Machine', ui: 'gear', c: '#226AD5', f: '#E0EAF8', s: '#BFD2F0' },
      mo: { t: 'Main d’œuvre', ui: 'users', c: '#428F18', f: '#E5F3EC', s: '#C3E0CF' },
      methodes: { t: 'Méthodes', ui: 'layers', c: '#FC6F0B', f: '#FCE5D4', s: '#F4C6A2' },
      matiere: { t: 'Matière', ui: 'cube', c: '#903983', f: '#EEE4EF', s: '#D8C3DA' },
      milieu: { t: 'Milieu', ui: 'ruler', c: '#01878A', f: '#DDF0EE', s: '#B6DCD8' },
      materiel: { t: 'Matériel', ui: 'calculator', c: '#FDB400', f: '#FDE5CF', s: '#F6C99B' }
    }
  };
  AL.IK = IK;
  function ikPill(k, x, y, w, h) {
    const c = IK.cats[k];
    return [sh('rect', x, y, w, h, { text: c.t, fill: c.c, stroke: 'none', sw: 0, radius: 10, color: W, bold: true, fs: 24, align: 'left', pad: 8, padL: 70, shadow: true }),
      PI(c.ui, x + 17, y + (h - 44) / 2, 44, W)];
  }
  function ikCause(k, text, x, y, w, h) {
    const c = IK.cats[k];
    return sh('rect', x, y, w, h, { text: text, fill: c.f, stroke: c.s, sw: 1.5, radius: 7, color: IK.text, fs: 18, align: 'left', pad: 6, padL: 9, shadow: true });
  }
  function ikBranch(k, pill, bone, causes, up) {
    const c = IK.cats[k], els = ikPill(k, pill[0], pill[1], pill[2], pill[3]);
    const bx = function (y) { return bone[0] + (y - bone[1]) * (bone[2] - bone[0]) / (bone[3] - bone[1]); };
    const py = up ? bone[1] : pill[4];
    els.push(L(pill[0] + pill[2], py, Math.round(bx(py)), py, { color: c.c, width: 3 }));
    els.push(L(bone[0], bone[1], bone[2], bone[3], { color: IK.bone, width: 3.5 }));
    causes.forEach(function (q) {
      els.push(ikCause(k, q[0], q[1], q[2], q[3], q[4]));
      const cy = q[2] + q[4] / 2;
      els.push(L(q[1] + q[3], cy, Math.round(bx(cy)), cy, { color: IK.cline, width: 2.5 }));
    });
    return els;
  }
  function tplIshikawa() {
    const els = [];
    els.push(sh('rect', 412, 10, 844, 50, { text: 'Diagramme d’Ishikawa – Analyse des causes', fill: IK.navy, stroke: 'none', sw: 0, radius: 10, color: W, bold: true, fs: 30, shadow: true }));
    els.push(TX('Problème : Augmentation des temps d’arrêt sur la ligne de production', 412, 64, 844, 19, { align: 'center', color: IK.text }));
    els.push(L(12, 428, 1402, 428, { color: IK.bone, width: 5 }));
    els.push(sh('triangle', 1400, 410, 36, 36, { fill: IK.navy, stroke: 'none', sw: 0, rot: 90 }));
    els.push(sh('rect', 1436, 339, 232, 178, { fill: IK.navy, stroke: 'none', sw: 0, radius: 18, shadow: true }));
    els.push(PI('alert', 1511, 352, 84, W));
    els.push(TX('Augmentation\ndes temps d’arrêt', 1442, 437, 220, 23, { bold: true, color: W, align: 'center' }));
    [].push.apply(els, ikBranch('machine', [84, 111, 222, 62], [350, 153, 522, 428], [
      ['Usure des pièces', 135, 189, 221, 40], ['Maintenance préventive\ninsuffisante', 135, 239, 233, 49],
      ['Pannes récurrentes\n(système électrique)', 135, 297, 245, 49], ['Paramétrage inadapté', 135, 357, 250, 40]], true));
    [].push.apply(els, ikBranch('mo', [513, 109, 246, 62], [790, 152, 962, 428], [
      ['Manque de formation', 541, 187, 230, 39], ['Erreurs opérateur', 548, 241, 248, 39],
      ['Surcharge de travail', 557, 294, 251, 40], ['Turnover important', 566, 345, 254, 40]], true));
    [].push.apply(els, ikBranch('methodes', [960, 111, 214, 62], [1216, 153, 1392, 428], [
      ['Procédures non adaptées', 989, 189, 226, 40], ['Manque de standardisation', 992, 242, 238, 40],
      ['Changements fréquents\nde process', 1002, 296, 245, 48], ['Suivi insuffisant des\nindicateurs', 1010, 354, 244, 48]], true));
    [].push.apply(els, ikBranch('matiere', [83, 459, 248, 61, 496], [474, 428, 292, 708], [
      ['Qualité variable', 116, 536, 215, 40], ['Fournisseur irrégulier', 107, 585, 211, 39],
      ['Matière non conforme', 96, 633, 206, 40], ['Délai d’approvisionnement', 82, 683, 207, 39]], false));
    [].push.apply(els, ikBranch('milieu', [527, 459, 206, 61, 496], [928, 428, 757, 712], [
      ['Conditions environnementales\n(température, humidité)', 537, 538, 263, 50], ['Poussières', 525, 599, 244, 38],
      ['Environnement bruyant', 511, 645, 233, 38], ['Espace de travail limité', 497, 690, 227, 39]], false));
    [].push.apply(els, ikBranch('materiel', [959, 462, 225, 62, 496], [1362, 428, 1186, 712], [
      ['Pièces de rechange indisponibles', 957, 543, 271, 40], ['Outils inadaptés', 951, 593, 253, 40],
      ['Vieillissement du matériel', 945, 642, 233, 39], ['Conception perfectible', 938, 690, 218, 39]], false));
    // Actions envisagées
    els.push(sh('rect', 40, 766, 996, 146, { fill: '#E3EBFA', stroke: '#A9BDE6', sw: 1.5, radius: 14 }));
    els.push(sh('rect', 118, 770, 262, 38, { text: 'Actions envisagées', fill: IK.navy, stroke: 'none', sw: 0, radius: 9, color: W, bold: true, fs: 24 }));
    const box = function (x, cy) { return sh('rect', x, cy - 10, 20, 20, { text: '✓', fill: IK.navy, stroke: 'none', sw: 0, radius: 3, color: W, bold: true, fs: 15, pad: 0 }); };
    [['Renforcer la maintenance préventive', 'Améliorer la disponibilité des pièces', 829], ['Former les opérateurs', 'Optimiser l’environnement de travail', 860], ['Standardiser les procédures', 'Suivre les indicateurs de performance', 890]].forEach(function (r) {
      els.push(box(77, r[2]), TX(r[0], 108, r[2] - 15, 420, 20, { color: IK.text }), box(545, r[2]), TX(r[1], 576, r[2] - 15, 440, 20, { color: IK.text }));
    });
    els.push(sh('blockarrow', 1062, 812, 154, 60, { fill: IK.navy, stroke: 'none', sw: 0 }));
    els.push(sh('rect', 1245, 783, 410, 113, { fill: '#D8F1DE', stroke: '#7FCB8F', sw: 2, radius: 14 }));
    els.push(sh('ellipse', 1262, 798, 56, 56, { text: '✓', fill: '#1E8C3A', stroke: 'none', sw: 0, color: W, bold: true, fs: 30 }));
    els.push(TX('Objectif :', 1338, 797, 300, 22, { bold: true, color: '#1E7B34' }));
    els.push(TX('Réduire de 50% les temps d’arrêt\nd’ici 3 mois', 1338, 829, 315, 20, { color: IK.text }));
    els.forEach(function (e) { if (e.type !== 'link') e.font = 'Arial'; });
    return fitText(els);
  }
  /* Ajuste la taille du texte pour qu'aucune ligne ne déborde de sa boîte, quelle que soit la police de l'ordinateur */
  function fitText(els) {
    els.forEach(function (e) {
      if (e.type !== 'shape' || !e.text) return;
      const pad = e.pad == null ? (e.shape === 'text' ? 4 : 8) : e.pad, avail = e.w - 2 * pad - (e.padL || 0) - 2, lines = String(e.text).split('\n');
      AL.R.useFont(e);
      const widest = function (fs) { return Math.max.apply(null, lines.map(function (l) { return AL.R.tw(l, fs, e.bold); })); };
      let fs = e.fs || 16; const min = fs * 0.78;
      while (fs > min && widest(fs) > avail) fs -= 0.5;
      e.fs = fs;
      AL.R.useFont(null);
    });
    return els;
  }
  /* Éléments à insérer depuis le menu vertical de l'outil */
  const IK_INS = {
    branch: function () { return ikBranch('machine', [0, 0, 222, 62, 42], [266, 42, 438, 317], [['Cause 1', 51, 78, 221, 40], ['Cause 2', 51, 130, 233, 40], ['Cause 3', 51, 182, 245, 40], ['Cause 4', 51, 234, 250, 40]], true); },
    cat: function () { return ikPill('mo', 0, 0, 246, 62); },
    cause: function () { return [ikCause('machine', 'Nouvelle cause', 0, 0, 230, 40)]; },
    bone: function () { return [L(0, 0, 172, 275, { color: IK.bone, width: 3.5 })]; },
    effect: function () { return [sh('rect', 0, 0, 232, 178, { text: 'Effet / problème', fill: IK.navy, stroke: 'none', sw: 0, radius: 18, color: W, bold: true, fs: 23, valign: 'bottom', pad: 22, shadow: true }), PI('alert', 75, 13, 84, W)]; },
    actions: function () {
      const out = [sh('rect', 0, 0, 520, 146, { fill: '#E3EBFA', stroke: '#A9BDE6', sw: 1.5, radius: 14 }), sh('rect', 78, 4, 262, 38, { text: 'Actions envisagées', fill: IK.navy, stroke: 'none', sw: 0, radius: 9, color: W, bold: true, fs: 24 })];
      ['Action 1', 'Action 2', 'Action 3'].forEach(function (t, i) { out.push(sh('rect', 37, 54 + i * 31, 20, 20, { text: '✓', fill: IK.navy, stroke: 'none', sw: 0, radius: 3, color: W, bold: true, fs: 15, pad: 0 }), TX(t, 68, 49 + i * 31, 420, 20, { color: IK.text })); });
      return out;
    },
    goal: function () { return [sh('rect', 0, 0, 410, 113, { fill: '#D8F1DE', stroke: '#7FCB8F', sw: 2, radius: 14 }), sh('ellipse', 17, 15, 56, 56, { text: '✓', fill: '#1E8C3A', stroke: 'none', sw: 0, color: W, bold: true, fs: 30 }), TX('Objectif :', 93, 14, 300, 22, { bold: true, color: '#1E7B34' }), TX('Décrire l’objectif chiffré', 93, 46, 300, 20, { color: IK.text })]; }
  };
  AL.TOOLS = {
    vsm: {
      name: 'VSM', full: 'Value Stream Mapping', icon: 'navVsm', example: 'VSM Magasin A "Avant"',
      desc: 'Processus, stocks, flux poussés et tirés, informations et ligne de temps calculée (takt, lead time, ratio VA).',
      flows: ['vsm-physique', 'vsm-pousse', 'vsm-info', 'vsm-elec', 'vsm-system'],
      libCats: cats(['vsm', 'sites', 'drapeaux', 'transport', 'logistique', 'production']),
      libWidgets: [{ key: 'vsm-process', name: 'Processus', ui: 'process' }, { key: 'vsm-stock', name: 'Stock', ui: 'stock' }, { key: 'vsm-actor', name: 'Client', ui: 'actor' }, { key: 'vsm-supplier', name: 'Fournisseur', icon: 'fournisseur' }, { key: 'vsm-timeline', name: 'Ligne de temps', ui: 'timeline' }, { key: 'legend', name: 'Légende', ui: 'legend' }],
      side: [
        { act: 'w:vsm-process', ui: 'process', tip: 'Processus (CT, C/O, dispo…)' },
        { act: 'w:vsm-stock', ui: 'stock', tip: 'Stock (délai calculé)' },
        { act: 'w:vsm-actor', ui: 'actor', tip: 'Client (demande, takt)' },
        { fly: 'flows', flow: 'vsm-pousse', tip: 'Flux VSM (poussé, physique, informations)' },
        { fly: 'sites', icon: 'siteUsine', tip: 'Sites et bâtiments' },
        { fly: 'transport', icon: 'flatSemi', tip: 'Transport et manutention' },
        { fly: 'flags', icon: 'flagEU', tip: 'Drapeaux' },
        { fly: 'mine', ui: 'upload', tip: 'Mes icônes (PNG, SVG importés)' },
        { act: 'i:kaizen', icon: 'kaizen', tip: 'Kaizen burst' },
        { act: 'w:vsm-timeline', ui: 'timeline', tip: 'Ligne de temps (calcul automatique)' }
      ],
      template: tplVSM
    },
    flux: {
      name: 'Flux', full: 'Diagramme des flux', icon: 'navFlux', example: 'Cartographie globale des flux — TUREVOIE',
      desc: 'Flux physiques, d’information et financiers entre fournisseurs, sites, parkings, distribution et partenaires.',
      flows: ['physique', 'info', 'financier'],
      libCats: cats(['sites', 'drapeaux', 'transport', 'logistique', 'acteurs', 'finance']),
      libWidgets: [{ key: 'legend', name: 'Légende des flux', ui: 'legend' }],
      side: [
        { act: 'flow:physique', flow: 'physique', tip: 'Tracer un flux physique' },
        { act: 'flow:info', flow: 'info', tip: 'Tracer un flux d’information' },
        { act: 'flow:financier', flow: 'financier', tip: 'Tracer un flux financier' },
        { fly: 'sites', icon: 'siteUsine', tip: 'Sites et bâtiments' },
        { fly: 'transport', icon: 'flatSemi', tip: 'Transport et manutention' },
        { fly: 'flags', icon: 'flagEU', tip: 'Drapeaux' },
        { fly: 'mine', ui: 'upload', tip: 'Mes icônes (PNG, SVG importés)' },
        { act: 'w:legend', ui: 'legend', tip: 'Légende des flux' }
      ],
      template: tplFlux
    },
    sipoc: {
      name: 'SIPOC', full: 'Cartographie SIPOC', icon: 'navSipoc', example: 'SIPOC — TUREVOIE',
      desc: 'Fournisseurs, entrées, processus, sorties et clients sur cinq colonnes, étapes numérotées.',
      flows: ['physique', 'info'], zoneKind: 'card', zones: Z.sipoc,
      libCats: cats(['acteurs', 'production', 'logistique', 'picto']),
      side: letters('sipoc'),
      template: tplSIPOC
    },
    swot: {
      name: 'SWOT', full: 'Analyse SWOT', icon: 'navSwot', example: 'SWOT — TUREVOIE',
      desc: 'Forces, faiblesses, opportunités et menaces : un point par ligne, mise en avant avec un astérisque.',
      zoneKind: 'list', zones: Z.swot,
      libCats: cats(['amelioration', 'picto', 'acteurs']),
      libWidgets: [{ key: 'swot-center', name: 'Pastille SWOT', ui: 'wheel' }],
      side: letters('swot').concat([{ act: 'w:swot-center', ui: 'wheel', tip: 'Pastille SWOT' }]),
      template: tplSWOT
    },
    pdca: {
      name: 'PDCA', full: 'Roue de Deming', icon: 'navPdca', example: 'Roue PDCA',
      desc: 'Planifier, réaliser, vérifier, agir : plan d’actions en quatre phases autour de la roue PDCA.',
      zoneKind: 'list', zones: Z.pdca,
      libCats: cats(['amelioration', 'information', 'acteurs']),
      libWidgets: [{ key: 'pdca-wheel', name: 'Roue PDCA', ui: 'wheel' }],
      side: letters('pdca').concat([{ act: 'w:pdca-wheel', ui: 'wheel', tip: 'Roue PDCA' }]),
      template: tplPDCA
    },
    ishikawa: {
      name: 'Ishikawa', full: 'Diagramme d’Ishikawa', icon: 'navIshikawa', example: 'Analyse des causes',
      desc: 'Analyse des causes en 6M : machine, main d’œuvre, méthodes, matière, milieu, matériel.',
      libCats: cats(['amelioration', 'production', 'acteurs']),
      libWidgets: [],
      inserts: IK_INS,
      side: [
        { act: 'ins:branch', ui: 'fishbone', tip: 'Arête complète (catégorie + causes)' },
        { act: 'ins:cat', ui: 'tag', tip: 'Catégorie' },
        { act: 'ins:cause', ui: 'cause', tip: 'Cause' },
        { act: 'ins:bone', ui: 'line', tip: 'Arête' },
        { act: 'ins:effect', ui: 'alert', tip: 'Effet (problème)' },
        { act: 'ins:actions', ui: 'checkSquare', tip: 'Actions envisagées' },
        { act: 'ins:goal', ui: 'target', tip: 'Objectif' }
      ],
      template: tplIshikawa
    }
  };
  /* ---------- Tableau libre : toutes les bibliothèques réunies ---------- */
  AL.TOOLS.libre = {
    name: 'Nouveau tableau', full: 'Nouveau tableau', icon: 'navLibre', example: 'Tableau vide',
    desc: 'Tous les symboles, flux, éléments et modèles des outils sur un même tableau.',
    flows: ['physique', 'info', 'financier', 'vsm-physique', 'vsm-pousse', 'vsm-info', 'vsm-elec', 'vsm-system'],
    libCats: cats(['sites', 'transport', 'logistique', 'production', 'acteurs', 'information', 'finance', 'amelioration', 'vsm', 'picto', 'drapeaux']),
    libWidgets: AL.TOOLS.vsm.libWidgets.concat([{ key: 'swot-center', name: 'Pastille SWOT', ui: 'wheel' }, { key: 'pdca-wheel', name: 'Roue PDCA', ui: 'wheel' }]),
    inserts: IK_INS,
    side: [
      { fly: 'flows', flow: 'vsm-pousse', tip: 'Tous les flux' },
      { fly: 'sites', icon: 'siteUsine', tip: 'Sites et bâtiments' },
      { fly: 'transport', icon: 'flatSemi', tip: 'Transport et manutention' },
      { fly: 'flags', icon: 'flagEU', tip: 'Drapeaux' },
      { fly: 'mine', ui: 'upload', tip: 'Mes icônes (PNG, SVG importés)' }
    ],
    template: function () { return []; }
  };
  AL.TOOLS.kanban = {
    name: 'Kanban', full: 'Tableau Kanban', icon: 'navKanban', example: 'Tableau Kanban',
    desc: 'Tâches à faire, en cours, en revue et terminées, avec étiquettes, échéances, responsables et indicateurs.',
    libCats: cats(['acteurs', 'amelioration', 'production', 'picto']),
    libWidgets: [],
    inserts: KB_INS,
    side: [
      { act: 'ins:task', ui: 'card', tip: 'Tâche' },
      { act: 'ins:done', ui: 'checkCircle', tip: 'Tâche terminée' },
      { act: 'ins:column', ui: 'kanban', tip: 'Colonne' },
      { act: 'ins:kpi', ui: 'barChart', tip: 'Indicateur' },
      { act: 'ins:progress', ui: 'trendUp', tip: 'Avancement global' },
      { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' },
      { fly: 'mine', ui: 'upload', tip: 'Mes icônes (PNG, SVG importés)' }
    ],
    template: tplKanban
  };
  AL.TOOLS.cinqs = {
    name: '5S', full: 'Démarche 5S', icon: 'nav5S', example: 'Démarche 5S',
    desc: 'Trier, ranger, nettoyer, standardiser, respecter : actions, notes d’audit et photos avant / après.',
    libCats: cats(['amelioration', 'production', 'logistique', 'picto']),
    libWidgets: [],
    inserts: S5_INS,
    side: [
      { act: 'ins:action', ui: 'checkSquare', tip: 'Action' },
      { act: 'ins:photo', ui: 'camera', tip: 'Photo avant / après' },
      { act: 'ins:score', ui: 'star', tip: 'Note sur 5' },
      { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' },
      { fly: 'mine', ui: 'upload', tip: 'Mes icônes (PNG, SVG importés)' }
    ],
    template: tpl5S
  };
  function tool(key, o) { AL.TOOLS[key] = Object.assign({ libWidgets: [], flows: null }, o); }
  tool('deroulement', { name: 'Déroulement', full: 'Analyse de déroulement', icon: 'navDeroulement', example: 'Réception et mise en stock',
    desc: 'Étapes du processus (opération, transport, contrôle, attente, stockage), distances, durées et pistes ECRS.',
    libCats: cats(['amelioration', 'logistique', 'production', 'picto']), inserts: AD_INS,
    side: [{ act: 'ins:adOp', icon: 'adOp', tip: 'Opération' }, { act: 'ins:adTr', icon: 'adTr', tip: 'Transport' }, { act: 'ins:adCo', icon: 'adCo', tip: 'Contrôle' },
      { act: 'ins:adAt', icon: 'adAt', tip: 'Attente' }, { act: 'ins:adSt', icon: 'adSt', tip: 'Stockage' }, { act: 'ins:step', ui: 'list', tip: 'Étape' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tplDeroul });
  tool('troism', { name: '3M', full: 'Les 3M : Muda, Mura, Muri', icon: 'nav3M', example: 'Les 3M',
    desc: 'Gaspillages (Muda), irrégularités (Mura) et surcharges (Muri) : exemples, contre-mesures et lien entre les trois.',
    libCats: cats(['amelioration', 'production', 'logistique', 'picto']), inserts: MM_INS,
    side: [{ act: 'ins:muda', icon: 'mmMuda', tip: 'Muda' }, { act: 'ins:mura', icon: 'mmMura', tip: 'Mura' }, { act: 'ins:muri', icon: 'mmMuri', tip: 'Muri' },
      { act: 'ins:ecart', ui: 'alert', tip: 'Écart observé' }, { act: 'ins:mesure', ui: 'checkCircle', tip: 'Contre-mesure' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tpl3M });
  tool('ddmrp', { name: 'DDMRP', full: 'DDMRP', icon: 'navDdmrp', example: 'Tampons DDMRP',
    desc: 'Cinq composantes, calcul des zones rouge, jaune et verte, flux net et statut des tampons par référence.',
    libCats: cats(['amelioration', 'logistique', 'information', 'picto']), inserts: DD_INS,
    side: [{ act: 'ins:tampon', icon: 'ddBuffer', tip: 'Tampon (zones)' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tplDDMRP });
  tool('gemba', { name: 'Gemba Walk', full: 'Gemba Walk', icon: 'navGemba', example: 'Visite terrain',
    desc: 'Parcours, points à observer, observations sur le terrain, plan d’actions et principes de la visite.',
    libCats: cats(['acteurs', 'amelioration', 'production', 'picto']), inserts: GB_INS,
    side: [{ act: 'ins:obs', ui: 'note', tip: 'Observation' }, { act: 'ins:stop', ui: 'mapPin', tip: 'Arrêt du parcours' }, { act: 'ins:point', ui: 'checkSquare', tip: 'Point à observer' }],
    template: tplGemba });
  tool('visuel', { name: 'Management visuel', full: 'Management visuel', icon: 'navVisuel', example: 'Tableau SQCDP',
    desc: 'Tableau SQCDP : état, indicateur, tendance, calendrier du mois, problèmes, actions et état des lignes.',
    libCats: cats(['amelioration', 'production', 'information', 'picto']), inserts: MV_INS,
    side: [{ act: 'ins:lights', ui: 'boltCircle', tip: 'Feux d’état' }, { act: 'ins:chart', ui: 'barChart', tip: 'Histogramme' }, { act: 'ins:cal', ui: 'calendar', tip: 'Calendrier du mois' }, { act: 'ins:prob', ui: 'alert', tip: 'Problème' }],
    template: tplVisuel });
  /* Menu du plan, dans l'ordre de conception : bâtiment, ouvrants, secteurs, équipements, opérateurs, circulations */
  const PSIDE = [{ act: 'wall:piece', ui: 'room', tip: 'Créer une pièce (cliquer les angles, revenir au premier point)' },
    { act: 'wall:zone', ui: 'grassZone', tip: 'Tracer une zone de sol sans murs : herbe, gravier, béton… (cliquer les angles, revenir au premier point)' }, { act: 'wall:mur', ui: 'wall', tip: 'Tracer des murs' },
    { act: 'wall:cloison', ui: 'partition', tip: 'Tracer des cloisons' }, { act: 'wall:vitree', ui: 'glassWall', tip: 'Tracer des cloisons vitrées' }, { act: 'roof', ui: 'roof', tip: 'Ajouter un toit sur les murs' },
    { fly: 'pl-bat', ui: 'shapeRoom', tip: 'Formes de local et structure' }, { fly: 'pl-ouv', ui: 'door', tip: 'Ouvrants : portes et fenêtres' },
    { fly: 'pl-sec', ui: 'zoneP', tip: 'Secteurs au sol' }, { fly: 'pl-equ', ui: 'rack', tip: 'Équipements industriels et logistiques' }, { fly: 'pl-mai', ui: 'sofa', tip: 'Maison et bureau' }, { fly: 'pl-mod', ui: 'cube', tip: 'Mes modèles 3D (GLB, glTF, OBJ, STL)' }, { act: 'ins:personne', ui: 'user', tip: 'Opérateur' },
    { fly: 'flows', ui: 'route', tip: 'Circulations (longueur mesurée)' }, { act: 'measure', ui: 'ruler', tip: 'Coter (tracer une mesure)' },
    { act: 'cotes', ui: 'dims', tip: 'Coter tout le plan (I)' }, { act: 'ins:nord', ui: 'compass', tip: 'Nord' }, { act: 'ins:echelle', ui: 'scaleBar', tip: 'Échelle graphique' },
    { act: 'calques', ui: 'layers', tip: 'Style du plan et calques' }, { fly: 'pl-pret', ui: 'room', tip: 'Plans prêts' },
    { act: 'image', ui: 'upload', tip: 'Importer un plan à décalquer' }, { act: 'check', ui: 'shieldCheck', tip: 'Contrôle de l’implantation' }];
  tool('plan', { name: 'Plan 2D / 3D', full: 'Plan 2D / 3D', icon: 'navPlan', example: 'Stockage zone F – Phase 1', metric: true, flows: ['circE', 'circP'],
    desc: 'Plan à l’échelle : murs et pièces tracés au clic, portes et fenêtres, secteurs, équipements, opérateurs, circulations mesurées, cotes, contrôle et vue 3D avec visite.',
    libCats: cats(['logistique', 'production', 'transport', 'picto']), inserts: PLAN_INS, side: PSIDE,
    template: tplPlan, examples: PLAN_EX });
  tool('spaghetti', { name: 'Spaghetti', full: 'Diagramme spaghetti', icon: 'navSpaghetti', example: 'Avant / après', metric: true,
    desc: 'Trajets des opérateurs ou des produits sur le plan de l’atelier, longueurs mesurées automatiquement, avant et après.',
    flows: ['spaghetti', 'spaghetti2'], libCats: cats(['production', 'logistique', 'acteurs', 'picto']), inserts: Object.assign({}, PLAN_INS, SP_INS),
    side: [{ act: 'flow:spaghetti', flow: 'spaghetti', tip: 'Tracer le trajet (avant)' }, { act: 'flow:spaghetti2', flow: 'spaghetti2', tip: 'Tracer le trajet (après)' },
      { act: 'ins:poste', ui: 'station', tip: 'Poste' }, { act: 'ins:stock', ui: 'pallet', tip: 'Stock' }, { act: 'ins:machine', ui: 'machine', tip: 'Machine' }, { act: 'ins:mur', ui: 'wall', tip: 'Mur' },
      { act: 'ins:personne', ui: 'user', tip: 'Opérateur' }, { fly: 'pl-equ', ui: 'rack', tip: 'Équipements' }, { act: 'measure', ui: 'ruler', tip: 'Coter (tracer une mesure)' }],
    template: tplSpaghetti });
  tool('mindmap', { name: 'Mind map', full: 'Mind map', icon: 'navMindmap', example: 'Projet Lean – Ligne A',
    desc: 'Carte mentale : sujet central, idées principales en couleur et sous-idées reliées par des branches courbes.',
    libCats: cats(['amelioration', 'acteurs', 'picto']), inserts: MIND_INS,
    side: [{ act: 'ins:centre', ui: 'target', tip: 'Sujet central' }, { act: 'ins:idee', ui: 'roundrect', tip: 'Idée principale' }, { act: 'ins:sous', ui: 'rect', tip: 'Sous-idée' }],
    template: tplMindmap });
  /* ================= Nouveaux outils : Yamazumi, TRS, QQOQCCP, VOC, 5 Pourquoi, QSE, risques ================= */
  const fr1 = function (v) { return v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  function grpAll(list) { const out = []; list.forEach(function (a) { [].push.apply(out, grp(a)); }); return out; }

  /* ---------- Yamazumi ---------- */
  const YZ = { va: ['#22A045', '#FFFFFF', 'Valeur ajoutée'], ob: ['#F5B30F', '#1F2937', 'Obligatoire pour créer la valeur'], nv: ['#DC2626', '#FFFFFF', 'Non-valeur ajoutée'] };
  function yzSeg(k, t, s, x, y, w, h) {
    const c = YZ[k], txt = h >= 44 ? t + '\n' + s + ' s' : h >= 24 ? t + ' · ' + s + ' s' : '';
    return sh('rect', x, y, w, h, { text: txt, fill: c[0], stroke: '#FFFFFF', sw: 2, radius: 0, color: c[1], fs: h >= 44 ? 16 : fitFs(txt, 14, w - 10, true, 10), bold: true, pad: 2 });
  }
  function tplYamazumi() {
    kbUseFont(true);
    const takt = 60, PX = 7;
    const P = [
      ['Découpe', [['va', 'Découpe', 18], ['ob', 'Réglage', 8], ['va', 'Ébavurage', 12], ['ob', 'Contrôle', 6], ['nv', 'Attente pièce', 10]]],
      ['Perçage', [['va', 'Perçage', 22], ['nv', 'Recherche outil', 9], ['va', 'Taraudage', 10], ['ob', 'Contrôle', 6], ['va', 'Chanfrein', 8], ['ob', 'Étiquetage', 5], ['nv', 'Attente', 6]]],
      ['Soudure', [['nv', 'Manutention', 12], ['va', 'Pointage', 9], ['ob', 'Préparation', 10], ['va', 'Soudure', 14], ['ob', 'Contrôle', 4], ['va', 'Meulage', 6]]],
      ['Assemblage', [['va', 'Assemblage', 16], ['nv', 'Retouche', 4], ['va', 'Vissage', 6], ['nv', 'Déplacement', 4], ['va', 'Montage', 8], ['ob', 'Réglage', 10], ['va', 'Test', 6], ['ob', 'Emballage', 14], ['ob', 'Contrôle final', 4]]],
      ['Contrôle', [['va', 'Contrôle', 14], ['ob', 'Saisie', 8], ['nv', 'Attente', 6], ['ob', 'Emballage', 12]]]];
    const sum = function (p, k) { return p[1].reduce(function (a, t) { return a + (!k || t[0] === k ? t[2] : 0); }, 0); };
    const tot = P.map(function (p) { return sum(p); }), all = tot.reduce(function (a, b) { return a + b; }, 0), mx = Math.max.apply(null, tot), gi = tot.indexOf(mx);
    const va = P.reduce(function (a, p) { return a + sum(p, 'va'); }, 0);
    const els = kbHead('yzIcone', 'Yamazumi', 'Équilibrer la charge des postes');
    [].push.apply(els, kpis([['kbJauge', takt + ' s', 'Takt time'], ['ddAlerte', 'Poste ' + (gi + 1), 'Goulot · ' + mx + ' s'], ['kbCible', Math.round(100 * all / (P.length * mx)) + ' %', 'Équilibrage'], ['kbFait', Math.round(100 * va / all) + ' %', 'Valeur ajoutée']]));
    const ch = pnl(8, 236, 1262, 860, 'Charge par poste', KB.navy, { ui: 'barChart' }), yb = 960, ax = 150, gap = 206, bw = 140;
    for (let v = 0; v <= 80; v += 10) {
      const y = yb - v * PX;
      if (v) ch.push(sh('rect', ax, y, 1090, 1.5, { fill: '#E3E8EF', stroke: 'none', sw: 0, radius: 0 }));
      ch.push(sh('text', 80, y - 12, 60, 24, { text: String(v), fs: 16, color: '#6B7280', align: 'right', valign: 'middle', pad: 0 }));
    }
    ch.push(L(ax, yb + 12, ax, 380, { arrowEnd: true, color: '#1F2937', width: 3 }), L(ax - 12, yb, 1248, yb, { arrowEnd: true, color: '#1F2937', width: 3 }));
    ch.push(TX('Temps (s)', 70, 330, 160, 18, { bold: true, color: '#374151', pad: 0 }));
    const tops = [];
    P.forEach(function (p, i) {
      const x = 200 + i * gap + (gap - bw) / 2; let y = yb;
      p[1].forEach(function (t) { const h = t[2] * PX; y -= h; ch.push(yzSeg(t[0], t[1], t[2], x, y, bw, h)); });
      tops.push([x, y]);
      ch.push(sh('text', x - 10, y - 36, bw + 20, 30, { text: tot[i] + ' s', fs: 22, bold: true, color: tot[i] > takt ? '#B91C1C' : KB.ink, align: 'center', valign: 'middle', pad: 0 }));
      ch.push(sh('ellipse', x + bw / 2 - 19, yb + 16, 38, 38, { text: String(i + 1), fill: KB.navy, stroke: 'none', sw: 0, fs: 19, bold: true, color: '#FFFFFF', pad: 0 }));
      ch.push(sh('text', x - 20, yb + 58, bw + 40, 26, { text: p[0], fs: 18, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }));
    });
    const ty = yb - takt * PX;
    ch.push(L(ax, ty, 1236, ty, { color: '#111827', width: 3.5, style: 'dotted' }));
    ch.push(sh('rect', 1052, ty - 44, 178, 36, { text: 'Takt time ' + takt + ' s', fill: '#111827', stroke: 'none', sw: 0, radius: 8, color: '#FFFFFF', fs: 17, bold: true, pad: 0 }));
    tot.forEach(function (v, i) {
      if (v <= takt) return;
      const g = i === gi, t = tops[i], bx = t[0] + bw / 2 - 105, by = 318;
      const box = sh('rect', bx, by, 210, 44, { text: g ? 'Goulot' : 'Contrainte', fill: '#FFFFFF', stroke: '#F5B30F', sw: 3, radius: 10, color: KB.ink, fs: 22, bold: true, pad: 0 });
      ch.push(box, TX(g ? 'Le plus long : cadence le processus' : 'Au-dessus du takt time', bx - 20, by + 48, 250, 14, { color: '#4B5563', align: 'center', pad: 0 }));
      ch.push(L(t[0] + bw / 2, by + 70, t[0] + bw / 2, t[1] - 42, { arrowEnd: true, color: '#F5B30F', width: 3.5, route: 'straight' }));
    });
    let lx = 40;
    ['va', 'ob', 'nv'].forEach(function (k) {
      ch.push(sh('rect', lx, 1058, 26, 22, { fill: YZ[k][0], stroke: 'none', sw: 0, radius: 4 }));
      const t = TX(YZ[k][2], lx + 36, 1058, 360, 18, { color: KB.ink, pad: 0 }); ch.push(t);
      lx += 36 + Math.ceil(AL.R.tw(YZ[k][2], 18, false)) + 44;
    });
    [].push.apply(els, grp(ch, 'yz'));
    // Synthèse
    const sy = pnl(1286, 236, 646, 400, 'Synthèse par poste', KB.navy, { ui: 'clock' });
    const rows = P.map(function (p, i) {
      const d = tot[i] - takt;
      return ['Poste ' + (i + 1), sum(p, 'va') + ' s', sum(p, 'ob') + ' s', sum(p, 'nv') + ' s', tot[i] + ' s', d > 0 ? chipCell('+' + d + ' s', '#FCE9E9', '#B91C1C') : chipCell('−' + (-d) + ' s', '#DDF3E3', '#17803A')];
    });
    rows.push(['Total', va + ' s', P.reduce(function (a, p) { return a + sum(p, 'ob'); }, 0) + ' s', P.reduce(function (a, p) { return a + sum(p, 'nv'); }, 0) + ' s', all + ' s', '']);
    [].push.apply(sy, tbl(1300, 312, [118, 92, 124, 92, 90, 102], 44, ['Poste', 'VA', 'Obligatoire', 'NVA', 'Total', 'Écart'], rows, { hh: 44, hfs: 17, fs: 17, align: ['left', 'center', 'center', 'center', 'center', 'center'], bold: [true], total: true }));
    [].push.apply(els, grp(sy));
    const ac = pnl(1286, 652, 646, 300, 'Pistes d’équilibrage', '#2E9E4B', { ui: 'bulb' });
    [['Transférer l’emballage du poste 4 au poste 5', '#F5B30F'], ['Outils au poste (5S) : supprimer la recherche', '#DC2626'], ['Alimenter la soudure en bord de ligne', '#DC2626']].forEach(function (q, i) {
      const y = 730 + i * 72;
      ac.push(card(1302, y, 614, 60), sh('rect', 1302, y, 8, 60, { fill: q[1], stroke: 'none', sw: 0, radius: 4 }), PI('checkCircle', 1324, y + 15, 30, '#2E9E4B'), TX(q[0], 1366, y + 18, 540, 19, { color: KB.ink, pad: 0 }));
    });
    [].push.apply(els, grp(ac));
    [].push.apply(els, kbGoal(1286, 968, 646, 128, 'Tous les postes sous le takt time\net un équilibrage ≥ 90 %.', 22));
    els[0].h = 1112;
    return finish(els);
  }
  const YZ_INS = {
    va: function () { kbUseFont(true); return finish([yzSeg('va', 'Tâche', 10, 0, 0, 140, 70)]); },
    ob: function () { kbUseFont(true); return finish([yzSeg('ob', 'Tâche', 10, 0, 0, 140, 70)]); },
    nv: function () { kbUseFont(true); return finish([yzSeg('nv', 'Tâche', 10, 0, 0, 140, 70)]); },
    takt: function () { kbUseFont(true); return finish(grp([L(0, 44, 1000, 44, { color: '#111827', width: 3.5, style: 'dotted' }), sh('rect', 820, 0, 178, 36, { text: 'Takt time 60 s', fill: '#111827', stroke: 'none', sw: 0, radius: 8, color: '#FFFFFF', fs: 17, bold: true, pad: 0 })])); },
    poste: function () { kbUseFont(true); return finish(grp([sh('ellipse', 51, 0, 38, 38, { text: '6', fill: KB.navy, stroke: 'none', sw: 0, fs: 19, bold: true, color: '#FFFFFF', pad: 0 }), sh('text', 0, 42, 140, 26, { text: 'Nouveau poste', fs: 18, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 })])); },
    goal: function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 150, 'Décrire l’objectif chiffré\net la date visée.')); }
  };

  /* ---------- TRS / OEE ---------- */
  function tplTRS() {
    kbUseFont(true);
    const TO = 480, TR = 450, TF = 380, TN = 300, TU = 285, D = TF / TR, Pf = TN / TF, Q = TU / TN, T = TU / TR;
    const pc = function (v) { return fr1(v * 100) + ' %'; };
    const els = kbHead('trsIcone', 'TRS', 'Disponibilité × Performance × Qualité');
    [].push.apply(els, kpis([['kbJauge', pc(T), 'TRS'], ['kbEnCours', pc(D), 'Disponibilité'], ['kbRevue', pc(Pf), 'Performance'], ['kbFait', pc(Q), 'Qualité']]));
    const dc = pnl(8, 236, 1150, 600, 'Décomposition des temps', KB.navy, { ui: 'clock' }), x0 = 330, K = 1.6;
    const R = [['Temps d’ouverture', TO, '#1E2A4A', '', 0, ''], ['Temps requis', TR, '#1F6FE5', 'Arrêts planifiés', TO - TR, '#94A3B8'], ['Temps de fonctionnement', TF, '#2E9E4B', 'Pannes et réglages', TR - TF, '#DC2626'],
      ['Temps net', TN, '#0EA5E9', 'Micro-arrêts et ralentissements', TF - TN, '#F28C1A'], ['Temps utile', TU, '#15803D', 'Rebuts et retouches', TN - TU, '#7C3AED']];
    R.forEach(function (r, i) {
      const y = 324 + i * 100, w = r[1] * K;
      dc.push(TX(r[0], 24, y + 4, 296, 19, { bold: true, color: KB.ink, pad: 0 }), TX(r[1] + ' min', 24, y + 30, 296, 18, { color: '#4B5563', pad: 0 }));
      dc.push(sh('rect', x0, y, w, 54, { text: r[1] + ' min', fill: r[2], stroke: 'none', sw: 0, radius: 6, color: '#FFFFFF', fs: 19, bold: true, pad: 0 }));
      if (r[4]) {
        dc.push(sh('rect', x0 + w + 3, y, r[4] * K - 3, 54, { fill: r[5], stroke: 'none', sw: 0, radius: 6 }));
        dc.push(sh('text', x0 + w + r[4] * K - 420, y + 58, 420, 24, { text: r[3] + ' : ' + r[4] + ' min', fs: 15, color: r[5] === '#94A3B8' ? '#475569' : r[5], bold: true, align: 'right', valign: 'middle', pad: 0 }));
      }
    });
    [].push.apply(els, grp(dc));
    const cf = pnl(8, 852, 1150, 346, 'Calcul du TRS', '#2E9E4B', { ui: 'calculator' });
    [['D', 'Disponibilité', 'Temps de fonctionnement\n÷ Temps requis', TF + ' / ' + TR, D, '#1F6FE5'], ['P', 'Performance', 'Temps net\n÷ Temps de fonctionnement', TN + ' / ' + TF, Pf, '#F28C1A'],
      ['Q', 'Qualité', 'Temps utile\n÷ Temps net', TU + ' / ' + TN, Q, '#7C3AED'], ['TRS', 'D × P × Q', 'Temps utile\n÷ Temps requis', TU + ' / ' + TR, T, '#15803D']].forEach(function (q, i) {
      const x = 24 + i * 280;
      cf.push(card(x, 930, 264, 252), sh('ellipse', x + 16, 944, 54, 54, { text: q[0], fill: q[5], stroke: 'none', sw: 0, fs: q[0].length > 1 ? 16 : 24, bold: true, color: '#FFFFFF', pad: 0 }),
        TX(q[1], x + 80, 958, 176, 20, { bold: true, color: q[5], pad: 0 }), TX(q[2], x + 16, 1012, 240, 17, { color: '#4B5563', pad: 0 }), TX(q[3] + ' min', x + 16, 1068, 240, 18, { color: KB.ink, pad: 0 }),
        sh('text', x + 16, 1110, 232, 56, { text: pc(q[4]), fs: 40, bold: true, color: q[5], align: 'left', valign: 'middle', pad: 0 }));
    });
    [].push.apply(els, grp(cf));
    const pt = pnl(1174, 236, 758, 500, 'Les 6 grandes pertes', '#DC2626', { ui: 'alert' });
    const CAT = { Disponibilité: ['#E4EEFC', '#1E4FB8'], Performance: ['#FDEFD6', '#A86400'], Qualité: ['#EDE5FD', '#5B21B6'] };
    const L6 = [['Pannes', 'Disponibilité', 40], ['Changements de série, réglages', 'Disponibilité', 30], ['Micro-arrêts', 'Performance', 28], ['Ralentissements', 'Performance', 52], ['Rebuts', 'Qualité', 9], ['Retouches, démarrage', 'Qualité', 6]];
    [].push.apply(pt, tbl(1188, 312, [330, 230, 170], 52, ['Perte', 'Catégorie', 'Minutes'], L6.map(function (r) { return [r[0], chipCell(r[1], CAT[r[1]][0], CAT[r[1]][1]), r[2] + ' min']; }).concat([['Total des pertes', '', (TR - TU) + ' min']]),
      { hh: 46, fs: 18, align: ['left', 'center', 'center'], total: true }));
    [].push.apply(els, grp(pt));
    const wk = pnl(1174, 752, 758, 300, 'TRS de la semaine', '#1F6FE5', { ui: 'trendUp' }), vals = [58, 61, 63, 66, 63];
    [].push.apply(wk, bars(1230, 850, 540, 150, vals, 80, function (v) { return v >= 65 ? '#22A045' : '#F5B30F'; }, 75, 40));
    ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'].forEach(function (d, i) {
      const cx = 1230 + (i + 0.5) * 108;
      wk.push(sh('text', cx - 50, 1008, 100, 22, { text: d, fs: 16, color: '#4B5563', align: 'center', valign: 'middle', pad: 0 }), sh('text', cx - 50, 1000 - 150 * (vals[i] - 40) / 40 - 28, 100, 24, { text: vals[i] + ' %', fs: 16, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }));
    });
    wk.push(sh('rect', 1790, 855, 124, 28, { text: 'Objectif 75 %', fill: '#FCE9E9', stroke: 'none', sw: 0, radius: 6, color: '#B91C1C', fs: 14, bold: true, pad: 0 }));
    [].push.apply(els, grp(wk));
    [].push.apply(els, kbGoal(1174, 1068, 758, 130, 'Passer le TRS de ' + Math.round(T * 100) + ' % à 75 %\nd’ici la fin du trimestre.', 22));
    els[0].h = 1214;
    return finish(els);
  }
  const TRS_INS = {
    kpi: function () { kbUseFont(true); return finish(kbKpi(0, 0, 'kbJauge', '75 %', 'Indicateur')); },
    perte: function () { kbUseFont(true); return finish(grp([card(0, 0, 420, 64), sh('rect', 0, 0, 8, 64, { fill: '#DC2626', stroke: 'none', sw: 0, radius: 4 }), PI('alert', 22, 17, 30, '#DC2626'), TX('Nouvelle perte · 0 min', 64, 21, 340, 19, { color: KB.ink, pad: 0 })])); },
    goal: function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 150, 'Décrire l’objectif chiffré\net la date visée.')); }
  };

  /* ---------- QQOQCCP ---------- */
  const QQ = [['Qui ?', '#1F6FE5', 'Qui est concerné, qui constate, qui subit ?'], ['Quoi ?', '#2E9E4B', 'De quoi s’agit-il ? Quel est le problème ?'], ['Où ?', '#F28C1A', 'Où le problème apparaît-il ?'],
    ['Quand ?', '#7C3AED', 'Depuis quand, à quel moment, à quelle fréquence ?'], ['Comment ?', '#DC2626', 'Comment le problème se manifeste-t-il ?'], ['Combien ?', '#14A3A0', 'Combien de fois, quel coût, quelle ampleur ?'], ['Pourquoi ?', '#D99A00', 'Pourquoi est-ce important de le résoudre ?']];
  function qqCard(i, x, y, w, h, lines) {
    const q = QQ[i], e = pnl(x, y, w, h, q[0], q[1], { badge: String(i + 1) });
    e.push(TX(q[2], x + 20, y + 78, w - 40, 17, { color: '#6B7280', pad: 0 }));
    e.push(TX(lines.map(function (l) { return '•  ' + l; }).join('\n'), x + 20, y + 128, w - 40, 22, { color: KB.ink, pad: 0 }));
    return grp(e);
  }
  function tplQQOQCCP() {
    kbUseFont(true);
    const els = kbHead('qqIcone', 'QQOQCCP', 'Décrire le problème sous tous ses angles');
    [].push.apply(els, kpis([['ddAlerte', '14', 'Retards / semaine'], ['kbCible', '87 %', 'Taux de service'], ['kbTaches', '6', 'Clients touchés'], ['kbRevue', '3 200 €', 'Pénalités / mois']]));
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Problème étudié', 'Retards de livraison des palettes à l’expédition'], ['Pilote', 'B. Moulid'], ['Date', '26/11/2026']]));
    const A = [['Préparateurs de l’équipe B', 'Six clients grands comptes', 'Constaté par le service client'], ['Palettes expédiées après l’heure prévue', 'Camions qui partent incomplets'], ['Zone d’expédition, quais 3 et 4', 'Jamais sur les quais 1 et 2'],
      ['Depuis le 3 novembre', 'Surtout le lundi et en fin de mois', 'Entre 14 h et 16 h'], ['Préparation terminée en retard', 'Attente du filmage et de l’étiquetage'], ['14 retards par semaine', '3 200 € de pénalités par mois'], ['Pénalités et clients mécontents', 'Risque de perte du contrat']];
    const w = 469;
    A.forEach(function (a, i) { [].push.apply(els, qqCard(i, 8 + (i % 4) * (w + 16), i < 4 ? 348 : 664, w, 300, a)); });
    const sx = 8 + 3 * (w + 16), sy = 664;
    [].push.apply(els, grp([sh('rect', sx, sy, w, 300, { fill: KB.navy, stroke: 'none', sw: 0, radius: 18, shadow: true }), PI('target', sx + 22, sy + 22, 40, '#FBBF24'),
      TX('Énoncé du problème', sx + 76, sy + 28, w - 96, 24, { bold: true, color: '#FFFFFF', pad: 0 }),
      TX('Depuis le 3 novembre, 14 palettes par semaine partent en retard des quais 3 et 4, surtout le lundi entre 14 h et 16 h, faute de filmage à temps : 3 200 € de pénalités par mois.', sx + 22, sy + 86, w - 44, 21, { color: '#FFFFFF', pad: 0 })]));
    els[0].h = 980;
    return finish(els);
  }
  const QQ_INS = { synthese: function () { kbUseFont(true); return finish(grp([sh('rect', 0, 0, 469, 300, { fill: KB.navy, stroke: 'none', sw: 0, radius: 18, shadow: true }), TX('Énoncé du problème', 24, 28, 420, 24, { bold: true, color: '#FFFFFF', pad: 0 }), TX('Rédiger l’énoncé en une ou deux phrases.', 24, 90, 420, 21, { color: '#FFFFFF', pad: 0 })])); } };
  QQ.forEach(function (q, i) { QQ_INS['q' + i] = function () { kbUseFont(true); return finish(qqCard(i, 0, 0, 469, 300, ['Réponse'])); }; });

  /* ---------- Voix du client (VOC) ---------- */
  const KANO = { Basique: ['#E7EBF0', '#475569'], Performance: ['#E4EEFC', '#1E4FB8'], Attractif: ['#DDF3E3', '#17803A'] };
  function vocVerb(t, c, x, y, w) { return [card(x, y, w, 80), sh('rect', x, y, 8, 80, { fill: c, stroke: 'none', sw: 0, radius: 4 }), PI('mail', x + 20, y + 24, 30, c), TX(t, x + 62, y + 14, w - 76, 19, { color: KB.ink, pad: 0 })]; }
  function vocNeed(t, c, x, y, w, h) { return sh('rect', x, y, w, h, { text: t, fill: c, stroke: 'none', sw: 0, radius: 14, color: '#FFFFFF', fs: 24, bold: true, pad: 12, shadow: true }); }
  function vocCtq(q, x, y, w) {
    const k = KANO[q[2]];
    return [card(x, y, w, 80), TX(q[0], x + 18, y + 12, w - 36, 19, { bold: true, color: KB.ink, pad: 0 }), chipEl(q[1], x + 18, y + 42, '#FDEFD6', '#A86400', { fs: 16, h: 28 }), chipEl(q[2], x + w - 18 - Math.ceil(AL.R.tw(q[2], 16, true)) - 26, y + 42, k[0], k[1], { fs: 16, h: 28 })];
  }
  function tplVOC() {
    kbUseFont(true);
    const els = kbHead('vocIcone', 'Voix du client', 'Verbatim • Besoins • Exigences (CTQ)');
    [].push.apply(els, kpis([['kbTaches', '24', 'Clients interrogés'], ['kbRevue', '58', 'Verbatims'], ['kbCible', '4', 'Besoins clés'], ['kbFait', '6', 'Exigences (CTQ)']]));
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Produit / service', 'Livraison des pièces de rechange'], ['Sources', '', [['Enquête', '#E4EEFC', '#1E4FB8'], ['Réclamations', '#FCE9E9', '#B91C1C'], ['Visites', '#DDF3E3', '#17803A'], ['SAV', '#FDEFD6', '#A86400']]], ['Période', 'Octobre – novembre 2026']]));
    const C1 = [8, 620], C2 = [668, 560], C3 = [1268, 664];
    [['Ce que dit le client', C1, 'mail'], ['Besoin clé', C2, 'users'], ['Exigence mesurable (CTQ)', C3, 'target']].forEach(function (c) { [].push.apply(els, grp(pnl(c[1][0], 348, c[1][1], 692, c[0], KB.navy, { ui: c[2] }))); });
    const G = [['Être livré à temps', '#1F6FE5', ['« Les pièces arrivent souvent après la date promise. »', '« On ne sait jamais quand le camion passe. »'], [['Livraison à la date promise', '≥ 98 %', 'Basique'], ['Créneau de livraison annoncé', '± 1 h', 'Performance']]],
      ['Recevoir la bonne pièce', '#2E9E4B', ['« Il manque parfois une référence dans le colis. »'], [['Commandes complètes et conformes', '≥ 99,5 %', 'Basique']]],
      ['Être informé', '#F28C1A', ['« J’aimerais suivre ma commande sans appeler. »'], [['Suivi en ligne de la commande', '100 % des envois', 'Attractif']]],
      ['Obtenir une réponse rapide', '#7C3AED', ['« Le SAV met trop longtemps à répondre. »', '« Il faut relancer plusieurs fois. »'], [['Délai de réponse du SAV', '< 4 h ouvrées', 'Performance'], ['Réclamations réglées au 1er contact', '≥ 80 %', 'Performance']]]];
    let y = 430;
    G.forEach(function (g) {
      const n = Math.max(g[2].length, g[3].length), h = n * 80 + (n - 1) * 12, out = [];
      const need = vocNeed(g[0], g[1], C2[0] + 40, y + (h - 80) / 2, C2[1] - 80, 80); out.push(need);
      g[2].forEach(function (t, i) { const v = grp(vocVerb(t, g[1], C1[0] + 16, y + i * 92 + (h - (g[2].length * 92 - 12)) / 2, C1[1] - 32)); [].push.apply(out, v); els.push(AL.mk.link({ id: v[0].id }, { id: need.id }, { route: 'curve', color: g[1], width: 2.5 })); });
      g[3].forEach(function (q, i) { const c = grp(vocCtq(q, C3[0] + 16, y + i * 92 + (h - (g[3].length * 92 - 12)) / 2, C3[1] - 32)); [].push.apply(out, c); els.push(AL.mk.link({ id: need.id }, { id: c[0].id }, { route: 'curve', color: g[1], width: 2.5 })); });
      [].push.apply(els, out);
      y += h + 28;
    });
    const lg = [kbBox(8, 1056, 1300, 150), TX('Priorité (modèle de Kano)', 32, 1076, 600, 22, { bold: true, color: KB.ink, pad: 0 })];
    [['Basique', 'attendu, son absence mécontente'], ['Performance', 'plus il est élevé, plus le client est satisfait'], ['Attractif', 'surprend et fidélise']].forEach(function (q, i) {
      const yy = 1112 + i * 30, k = KANO[q[0]];
      lg.push(chipEl(q[0], 32, yy, k[0], k[1], { fs: 15, h: 26, w: 130 }), TX(q[1], 178, yy + 3, 1100, 17, { color: '#374151', pad: 0 }));
    });
    [].push.apply(els, grp(lg));
    [].push.apply(els, kbGoal(1324, 1056, 608, 150, 'Taux de service ≥ 98 %\net réponse du SAV < 4 h d’ici mars.', 22));
    els[0].h = 1222;
    return finish(els);
  }
  const VOC_INS = {
    verbatim: function () { kbUseFont(true); return finish(grp(vocVerb('« Ce que dit le client »', '#1F6FE5', 0, 0, 588))); },
    besoin: function () { kbUseFont(true); return finish([vocNeed('Besoin clé', '#1F6FE5', 0, 0, 480, 80)]); },
    ctq: function () { kbUseFont(true); return finish(grp(vocCtq(['Exigence mesurable', 'Cible', 'Performance'], 0, 0, 632))); }
  };

  /* ---------- 5 Pourquoi ---------- */
  const WHY = ['#1F6FE5', '#2563EB', '#4F46E5', '#7C3AED', '#9333EA'];
  function whyCard(i, q, a, x, y, w) {
    return grp([card(x, y, w, 92), sh('ellipse', x + 18, y + 16, 60, 60, { text: String(i + 1), fill: WHY[i % 5], stroke: 'none', sw: 0, fs: 26, bold: true, color: '#FFFFFF', pad: 0 }),
      TX(q, x + 96, y + 14, w - 116, 20, { bold: true, color: WHY[i % 5], pad: 0 }), TX(a, x + 96, y + 48, w - 116, 21, { color: KB.ink, pad: 0 })]);
  }
  function tplCinqP() {
    kbUseFont(true);
    const els = kbHead('cpIcone', '5 Pourquoi', 'Remonter jusqu’à la cause racine');
    [].push.apply(els, kpis([['ddAlerte', '6', 'Arrêts / semaine'], ['kbRevue', '45 min', 'Durée moyenne'], ['kbCible', '1', 'Cause racine'], ['kbTaches', '4', 'Actions']]));
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Problème', 'La ligne 3 s’arrête plusieurs fois par semaine'], ['Lieu', 'Atelier usinage, ligne 3'], ['Équipe', 'Production et maintenance'], ['Date', '26/11/2026']]));
    const X = 8, W = 1000, chain = [];
    const pb = grp([sh('rect', X, 348, W, 92, { fill: '#FCE9E9', stroke: '#F4C6C6', sw: 1.5, radius: 14 }), PI('alert', X + 30, 374, 40, '#DC2626'), TX('Problème', X + 96, 360, 300, 20, { bold: true, color: '#B91C1C', pad: 0 }), TX('La ligne 3 s’arrête : le moteur du convoyeur disjoncte.', X + 96, 392, W - 116, 21, { color: KB.ink, pad: 0 })]);
    [].push.apply(els, pb); chain.push(pb[0]);
    [['Pourquoi le moteur disjoncte-t-il ?', 'Il surchauffe.'], ['Pourquoi surchauffe-t-il ?', 'Le roulement est grippé et force le moteur.'], ['Pourquoi le roulement est-il grippé ?', 'Il n’est plus graissé.'],
      ['Pourquoi n’est-il plus graissé ?', 'Le graisseur automatique est vide depuis plusieurs semaines.'], ['Pourquoi le graisseur est-il vide ?', 'Son remplissage ne figure dans aucune gamme de maintenance préventive.']].forEach(function (q, i) {
      const c = whyCard(i, q[0], q[1], X, 470 + i * 122, W); [].push.apply(els, c); chain.push(c[0]);
    });
    const rc = grp([sh('rect', X, 1080, W, 100, { fill: '#DC2626', stroke: 'none', sw: 0, radius: 14, shadow: true }), PI('target', X + 28, 1110, 40, '#FFFFFF'), TX('Cause racine', X + 96, 1094, 400, 22, { bold: true, color: '#FFFFFF', pad: 0 }), TX('Le graissage n’est pas prévu dans le plan de maintenance préventive.', X + 96, 1128, W - 116, 21, { color: '#FFFFFF', pad: 0 })]);
    [].push.apply(els, rc); chain.push(rc[0]);
    for (let i = 1; i < chain.length; i++) els.push(AL.mk.link({ id: chain[i - 1].id, s: 'b' }, { id: chain[i].id, s: 't' }, { route: 'straight', color: '#94A3B8', width: 3 }));
    const ap = pnl(1024, 348, 908, 400, 'Plan d’actions', '#2E9E4B', { ui: 'checkSquare' });
    [].push.apply(ap, tbl(1038, 424, [360, 170, 160, 190], 62, ['Action', 'Responsable', 'Échéance', 'Statut'], [
      ['Ajouter le graissage à la gamme préventive', 'Maintenance', '05/12/2026', chipCell('En cours', STATUT['En cours'][0], STATUT['En cours'][1])],
      ['Remplacer le roulement du convoyeur', 'Maintenance', '28/11/2026', chipCell('Fait', STATUT.Fait[0], STATUT.Fait[1])],
      ['Contrôler le graisseur au démarrage', 'Chef d’équipe', '02/12/2026', chipCell('À faire', STATUT['À faire'][0], STATUT['À faire'][1])],
      ['Étendre aux autres convoyeurs', 'Méthodes', '15/12/2026', chipCell('À faire', STATUT['À faire'][0], STATUT['À faire'][1])]], { hh: 48, fs: 17, align: ['left', 'left', 'center', 'center'] }));
    [].push.apply(els, grp(ap));
    const vf = pnl(1024, 764, 908, 230, 'Vérification de l’efficacité', '#1F6FE5', { ui: 'trendDown' }), av = [6, 7, 5, 6, 2, 1, 0];
    [].push.apply(vf, bars(1070, 846, 700, 104, av, 8, function (v, i) { return i < 4 ? '#DC2626' : '#22A045'; }, 1, 0));
    ['S44', 'S45', 'S46', 'S47', 'S48', 'S49', 'S50'].forEach(function (s, i) { vf.push(sh('text', 1070 + i * 100, 954, 100, 22, { text: s, fs: 15, color: '#4B5563', align: 'center', valign: 'middle', pad: 0 })); });
    vf.push(TX('Arrêts par semaine', 1790, 846, 130, 16, { bold: true, color: KB.ink, pad: 0 }));
    [['#DC2626', 'Avant'], ['#22A045', 'Après']].forEach(function (q, i) { vf.push(sh('rect', 1790, 906 + i * 30, 18, 18, { fill: q[0], stroke: 'none', sw: 0, radius: 4 }), TX(q[1], 1816, 905 + i * 30, 100, 16, { color: KB.ink, pad: 0 })); });
    [].push.apply(els, grp(vf));
    [].push.apply(els, kbGoal(1024, 1010, 908, 170, 'Zéro arrêt de la ligne 3 lié au convoyeur\nd’ici fin décembre.', 23));
    els[0].h = 1196;
    return finish(els);
  }
  const CP_INS = {
    pourquoi: function () { kbUseFont(true); return finish(whyCard(0, 'Pourquoi … ?', 'Réponse constatée sur le terrain.', 0, 0, 1000)); },
    racine: function () { kbUseFont(true); return finish(grp([sh('rect', 0, 0, 1000, 100, { fill: '#DC2626', stroke: 'none', sw: 0, radius: 14, shadow: true }), PI('target', 28, 30, 40, '#FFFFFF'), TX('Cause racine', 96, 14, 400, 22, { bold: true, color: '#FFFFFF', pad: 0 }), TX('Décrire la cause racine.', 96, 48, 880, 21, { color: '#FFFFFF', pad: 0 })])); },
    goal: function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 150, 'Décrire l’objectif chiffré\net la date visée.')); }
  };

  /* ---------- Tableau de bord QSE ---------- */
  function qseTiles(x, y, w, list) {
    const out = [], tw2 = (w - (list.length - 1) * 12) / list.length;
    list.forEach(function (t, i) { const tx = x + i * (tw2 + 12); out.push(card(tx, y, tw2, 110), sh('text', tx, y + 12, tw2, 50, { text: t[0], fs: fitFs(t[0], 34, tw2 - 16, true, 20), bold: true, color: t[2] || KB.ink, align: 'center', valign: 'middle', pad: 0 }), sh('text', tx + 6, y + 64, tw2 - 12, 36, { text: t[1], fs: fitFs(t[1], 16, tw2 - 16, false, 12), color: '#4B5563', align: 'center', valign: 'middle', pad: 0 })); });
    return out;
  }
  function croix(x, y, sz, days, today) {
    const out = [], g = 6, cells = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if ((r < 2 || r > 4) ? (c >= 2 && c <= 4) : true) cells.push([r, c]);
    const COL = { v: '#22A045', j: '#F5B30F', o: '#F28C1A', r: '#DC2626' };
    cells.forEach(function (rc, i) {
      const d = i + 1, cx = x + rc[1] * (sz + g), cy = y + rc[0] * (sz + g);
      if (d > 30) out.push(sh('rect', cx, cy, sz, sz, { fill: '#F3F4F6', stroke: 'none', sw: 0, radius: 8 }));
      else if (d > today) out.push(sh('rect', cx, cy, sz, sz, { text: String(d), fill: '#FFFFFF', stroke: '#D1D5DB', sw: 1.5, radius: 8, color: '#6B7280', fs: 18, bold: true, pad: 0 }));
      else out.push(sh('rect', cx, cy, sz, sz, { text: String(d), fill: COL[days[d] || 'v'], stroke: 'none', sw: 0, radius: 8, color: days[d] === 'j' ? '#1F2937' : '#FFFFFF', fs: 18, bold: true, pad: 0 }));
    });
    return out;
  }
  function tplQSE() {
    kbUseFont(true);
    const els = kbHead('qseIcone', 'Tableau de bord QSE', 'Qualité • Sécurité • Environnement');
    [].push.apply(els, kpis([['mvCroix', '128', 'Jours sans accident'], ['ddAlerte', '7', 'Non-conformités'], ['kbFait', '96 %', 'Satisfaction client'], ['ddBaisse', '82 %', 'Déchets valorisés']]));
    const q = pnl(8, 236, 632, 640, 'Qualité', '#1F6FE5', { ui: 'award' }), nc = [12, 10, 9, 11, 8, 7], mo = ['Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.'];
    [].push.apply(q, qseTiles(24, 316, 600, [['7', 'Non-conformités internes'], ['2', 'Réclamations clients'], ['1,8 %', 'Taux de rebut']]));
    q.push(TX('Non-conformités par mois', 24, 450, 400, 19, { bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(q, bars(48, 530, 552, 250, nc, 14, function (v) { return v <= 8 ? '#22A045' : '#1F6FE5'; }, 8, 0));
    nc.forEach(function (v, i) { const cx = 48 + (i + 0.5) * 92; q.push(sh('text', cx - 40, 790, 80, 22, { text: mo[i], fs: 15, color: '#4B5563', align: 'center', valign: 'middle', pad: 0 }), sh('text', cx - 40, 748, 80, 24, { text: String(v), fs: 17, bold: true, color: '#FFFFFF', align: 'center', valign: 'middle', pad: 0 })); });
    q.push(chipEl('Objectif ≤ 8', 488, 480, '#FCE9E9', '#B91C1C', { fs: 14, h: 26 }));
    [].push.apply(els, grp(q));
    const s = pnl(656, 236, 628, 640, 'Sécurité : novembre', '#15803D', { ui: 'shieldCheck' });
    [].push.apply(s, croix(774, 316, 52, { 7: 'j', 12: 'o', 19: 'j' }, 26));
    [['#22A045', 'Aucun événement'], ['#F5B30F', 'Presque accident'], ['#F28C1A', 'Accident sans arrêt'], ['#DC2626', 'Accident avec arrêt']].forEach(function (l, i) {
      const lx = 680 + (i % 2) * 300, ly = 742 + Math.floor(i / 2) * 40;
      s.push(sh('rect', lx, ly, 24, 24, { fill: l[0], stroke: 'none', sw: 0, radius: 5 }), TX(l[1], lx + 34, ly + 2, 250, 18, { color: KB.ink, pad: 0 }));
    });
    s.push(TX('Taux de fréquence : 4,2 · Taux de gravité : 0,08', 680, 830, 580, 17, { bold: true, color: '#15803D', pad: 0 }));
    [].push.apply(els, grp(s));
    const e = pnl(1300, 236, 632, 640, 'Environnement', '#0F766E', { ui: 'leaf' }), en = [52, 50, 49, 47, 46, 44];
    [].push.apply(e, qseTiles(1316, 316, 600, [['82 %', 'Déchets valorisés', '#0F766E'], ['−6 %', 'Énergie sur un an', '#0F766E'], ['1 240 m³', 'Eau consommée']]));
    e.push(TX('Électricité consommée (MWh)', 1316, 450, 420, 19, { bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(e, bars(1340, 530, 552, 250, en, 60, '#14A3A0', 45, 30));
    en.forEach(function (v, i) { const cx = 1340 + (i + 0.5) * 92; e.push(sh('text', cx - 40, 790, 80, 22, { text: mo[i], fs: 15, color: '#4B5563', align: 'center', valign: 'middle', pad: 0 }), sh('text', cx - 40, 748, 80, 24, { text: String(v), fs: 17, bold: true, color: '#FFFFFF', align: 'center', valign: 'middle', pad: 0 })); });
    e.push(chipEl('Objectif 45', 1786, 480, '#FCE9E9', '#B91C1C', { fs: 14, h: 26 }));
    [].push.apply(els, grp(e));
    const D = { Q: ['#E4EEFC', '#1E4FB8'], S: ['#DDF3E3', '#17803A'], E: ['#D9F2F1', '#0E7C79'] };
    const a = pnl(8, 892, 1300, 346, 'Actions QSE', KB.navy, { ui: 'checkSquare' });
    [].push.apply(a, tbl(22, 968, [110, 560, 220, 170, 212], 54, ['Domaine', 'Action', 'Responsable', 'Échéance', 'Statut'], [
      [chipCell('Q', D.Q[0], D.Q[1]), 'Poka-yoke sur le montage du carter', 'Méthodes', '12/12/2026', chipCell('En cours', STATUT['En cours'][0], STATUT['En cours'][1])],
      [chipCell('S', D.S[0], D.S[1]), 'Marquage des allées piétonnes du magasin', 'Logistique', '05/12/2026', chipCell('Fait', STATUT.Fait[0], STATUT.Fait[1])],
      [chipCell('S', D.S[0], D.S[1]), 'Causerie sécurité : port de charges', 'Chef d’équipe', '28/11/2026', chipCell('À faire', STATUT['À faire'][0], STATUT['À faire'][1])],
      [chipCell('E', D.E[0], D.E[1]), 'Tri des cartons et du film plastique', 'Environnement', '19/12/2026', chipCell('En cours', STATUT['En cours'][0], STATUT['En cours'][1])]], { hh: 46, fs: 17, align: ['center', 'left', 'left', 'center', 'center'] }));
    [].push.apply(els, grp(a));
    [].push.apply(els, kbGoal(1324, 892, 608, 346, 'Zéro accident avec arrêt\net 90 % de déchets valorisés\nen 2027.', 24));
    els[0].h = 1254;
    return finish(els);
  }
  const QSE_INS = {
    croix: function () { kbUseFont(true); return finish(grp(croix(0, 0, 52, {}, 30))); },
    tuiles: function () { kbUseFont(true); return finish(grp(qseTiles(0, 0, 600, [['0', 'Indicateur 1'], ['0', 'Indicateur 2'], ['0', 'Indicateur 3']]))); },
    goal: function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 150, 'Décrire l’objectif chiffré\net la date visée.')); }
  };

  /* ---------- Évaluation des risques ---------- */
  function crit(v) { return v >= 12 ? ['#DC2626', '#FCE2E2', '#B91C1C'] : v >= 8 ? ['#F28C1A', '#FDE9D5', '#A85A00'] : v >= 4 ? ['#F5B30F', '#FEF4D3', '#8A6500'] : ['#22A045', '#DDF3E3', '#17803A']; }
  function matrice(x0, y0, cs, risks) {
    const out = [], GN = ['Faible', 'Moyenne', 'Grave', 'Très grave'], PN = ['Rare', 'Possible', 'Probable', 'Fréquente'];
    for (let g = 4; g >= 1; g--) for (let p = 1; p <= 4; p++) {
      const c = crit(g * p), x = x0 + (p - 1) * cs, y = y0 + (4 - g) * cs;
      out.push(sh('rect', x, y, cs - 4, cs - 4, { fill: c[1], stroke: c[0], sw: 2, radius: 10 }));
      out.push(sh('text', x + cs - 46, y + 6, 36, 22, { text: String(g * p), fs: 15, bold: true, color: c[2], align: 'right', valign: 'middle', pad: 0 }));
    }
    for (let g = 4; g >= 1; g--) out.push(sh('text', x0 - 140, y0 + (4 - g) * cs, 130, cs - 4, { text: g + ' · ' + GN[g - 1], fs: 17, bold: true, color: KB.ink, align: 'right', valign: 'middle', pad: 0 }));
    for (let p = 1; p <= 4; p++) out.push(sh('text', x0 + (p - 1) * cs, y0 + 4 * cs + 4, cs - 4, 30, { text: p + ' · ' + PN[p - 1], fs: 17, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }));
    out.push(TX('Gravité', x0 - 140, y0 - 40, 130, 20, { bold: true, color: '#4B5563', align: 'right', pad: 0 }), TX('Probabilité', x0, y0 + 4 * cs + 40, 4 * cs, 20, { bold: true, color: '#4B5563', align: 'center', pad: 0 }));
    const per = {};
    risks.forEach(function (r) {
      const k = r[3] + '-' + r[4], n = per[k] = (per[k] || 0) + 1, x = x0 + (r[4] - 1) * cs + 14 + (n - 1) * 48, y = y0 + (4 - r[3]) * cs + cs - 62;
      out.push(sh('ellipse', x, y, 42, 42, { text: 'R' + r[0], fill: KB.navy, stroke: '#FFFFFF', sw: 2, fs: 15, bold: true, color: '#FFFFFF', pad: 0 }));
    });
    return out;
  }
  function tplRisques() {
    kbUseFont(true);
    const R = [[1, 'Circulation des chariots', 'Collision piéton / chariot', 4, 3, 'Allées piétonnes marquées et séparées'], [2, 'Port de charges', 'TMS (dos, épaules)', 3, 4, 'Aides à la manutention, rotation des postes'],
      [3, 'Stockage en hauteur', 'Chute d’objets', 4, 2, 'Grilles anti-chute sur les racks'], [4, 'Quais de chargement', 'Chute de hauteur', 4, 2, 'Cales de roues et feux de quai'],
      [5, 'Charge des batteries', 'Incendie, brûlure chimique', 3, 2, 'Local ventilé, extincteur, lave-œil'], [6, 'Sols encombrés', 'Glissade, trébuchement', 2, 3, '5S et nettoyage quotidien'],
      [7, 'Bruit des machines', 'Atteinte auditive', 2, 2, 'Bouchons moulés, capotage'], [8, 'Travail sur écran', 'Fatigue visuelle', 1, 3, 'Pauses, réglage des écrans'],
      [9, 'Filmeuse', 'Écrasement, happement', 4, 3, 'Carter de protection et arrêt d’urgence'], [10, 'Froid en hiver', 'Inconfort thermique', 1, 2, 'Rideaux d’air aux quais']];
    const nCrit = R.filter(function (r) { return r[3] * r[4] >= 12; }).length;
    const els = kbHead('rqIcone', 'Évaluation des risques', 'Gravité × Probabilité');
    [].push.apply(els, kpis([['kbTaches', String(R.length), 'Risques évalués'], ['ddAlerte', String(nCrit), 'Risques critiques'], ['kbEnCours', '6', 'Actions en cours'], ['ddBaisse', '−42 %', 'Criticité après actions']]));
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Unité de travail', 'Atelier logistique'], ['Évaluateur', 'B. Moulid'], ['Date', '26/11/2026'], ['Échelle', 'Gravité 1 à 4 × Probabilité 1 à 4']]));
    const m = pnl(8, 348, 700, 720, 'Matrice de criticité', KB.navy, { ui: 'shield' });
    [].push.apply(m, matrice(168, 470, 128, R));
    [].push.apply(els, grp(m));
    const t = pnl(724, 348, 1208, 720, 'Inventaire des risques', '#DC2626', { ui: 'alert' });
    [].push.apply(t, tbl(738, 424, [64, 236, 250, 50, 50, 112, 418], 58, ['N°', 'Situation', 'Risque', 'G', 'P', 'Criticité', 'Mesure de prévention'], R.map(function (r) {
      const v = r[3] * r[4], c = crit(v);
      return ['R' + r[0], r[1], r[2], String(r[3]), String(r[4]), chipCell(String(v), c[1], c[2]), r[5]];
    }), { hh: 48, fs: 16, align: ['center', 'left', 'left', 'center', 'center', 'center', 'left'], bold: [true] }));
    [].push.apply(els, grp(t));
    const lg = [kbBox(8, 1084, 1300, 150), TX('Niveaux de criticité', 32, 1104, 600, 22, { bold: true, color: KB.ink, pad: 0 })];
    [['Critique', '12 à 16', 12], ['Élevé', '8 et 9', 8], ['Moyen', '4 à 6', 4], ['Faible', '1 à 3', 1]].forEach(function (q, i) {
      const c = crit(q[2]), x = 32 + i * 316;
      lg.push(sh('rect', x, 1150, 300, 56, { text: q[0] + ' · ' + q[1], fill: c[1], stroke: c[0], sw: 2, radius: 12, color: c[2], fs: 19, bold: true, pad: 0 }));
    });
    [].push.apply(els, grp(lg));
    [].push.apply(els, kbGoal(1324, 1084, 608, 150, 'Aucun risque critique\nd’ici juin 2027.', 23));
    els[0].h = 1250;
    return finish(els);
  }
  const RQ_INS = {
    risque: function () { kbUseFont(true); return finish([sh('ellipse', 0, 0, 42, 42, { text: 'R11', fill: KB.navy, stroke: '#FFFFFF', sw: 2, fs: 14, bold: true, color: '#FFFFFF', pad: 0 })]); },
    matrice: function () { kbUseFont(true); return finish(grp(matrice(150, 40, 128, []))); },
    goal: function () { kbUseFont(true); return finish(kbGoal(0, 0, 608, 150, 'Décrire l’objectif chiffré\net la date visée.')); }
  };

  tool('yamazumi', { name: 'Yamazumi', full: 'Diagramme Yamazumi', icon: 'navYamazumi', example: 'Ligne d’usinage',
    desc: 'Tâches empilées par poste : valeur ajoutée, obligatoire, non-valeur, takt time, contrainte et goulot.',
    libCats: cats(['amelioration', 'production', 'picto']), inserts: YZ_INS,
    side: [{ act: 'ins:va', ui: 'rect', tip: 'Tâche à valeur ajoutée' }, { act: 'ins:ob', ui: 'roundrect', tip: 'Tâche obligatoire' }, { act: 'ins:nv', ui: 'alert', tip: 'Tâche sans valeur ajoutée' },
      { act: 'ins:takt', ui: 'clock', tip: 'Ligne du takt time' }, { act: 'ins:poste', ui: 'station', tip: 'Poste' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tplYamazumi });
  tool('trs', { name: 'TRS', full: 'TRS (OEE)', icon: 'navTRS', example: 'Ligne 2 – semaine 48',
    desc: 'Temps d’ouverture, requis, de fonctionnement, net et utile, les 6 grandes pertes et le calcul D × P × Q.',
    libCats: cats(['amelioration', 'production', 'picto']), inserts: TRS_INS,
    side: [{ act: 'ins:kpi', ui: 'gauge', tip: 'Indicateur' }, { act: 'ins:perte', ui: 'alert', tip: 'Perte' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tplTRS });
  tool('qqoqccp', { name: 'QQOQCCP', full: 'QQOQCCP', icon: 'navQQOQCCP', example: 'Retards à l’expédition',
    desc: 'Qui, quoi, où, quand, comment, combien, pourquoi : décrire un problème avant de chercher ses causes.',
    libCats: cats(['amelioration', 'acteurs', 'picto']), inserts: QQ_INS,
    side: QQ.map(function (q, i) { return { act: 'ins:q' + i, letter: q[0].charAt(0), color: q[1], tip: q[0] }; }).concat([{ act: 'ins:synthese', ui: 'target', tip: 'Énoncé du problème' }]),
    template: tplQQOQCCP });
  tool('voc', { name: 'VOC', full: 'Voix du client (VOC)', icon: 'navVOC', example: 'Livraison des pièces',
    desc: 'Verbatims des clients, besoins clés et exigences mesurables (CTQ) classées selon le modèle de Kano.',
    libCats: cats(['acteurs', 'amelioration', 'picto']), inserts: VOC_INS,
    side: [{ act: 'ins:verbatim', ui: 'mail', tip: 'Verbatim client' }, { act: 'ins:besoin', ui: 'users', tip: 'Besoin clé' }, { act: 'ins:ctq', ui: 'target', tip: 'Exigence (CTQ)' }],
    template: tplVOC });
  tool('cinqp', { name: '5 Pourquoi', full: '5 Pourquoi', icon: 'nav5P', example: 'Arrêts de la ligne 3',
    desc: 'Chaîne de pourquoi jusqu’à la cause racine, plan d’actions et vérification de l’efficacité.',
    libCats: cats(['amelioration', 'production', 'picto']), inserts: CP_INS,
    side: [{ act: 'ins:pourquoi', ui: 'info', tip: 'Pourquoi' }, { act: 'ins:racine', ui: 'target', tip: 'Cause racine' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tplCinqP });
  tool('qse', { name: 'QSE', full: 'Tableau de bord QSE', icon: 'navQSE', example: 'Atelier – novembre',
    desc: 'Qualité, sécurité et environnement : indicateurs, croix de sécurité du mois, tendances et actions.',
    libCats: cats(['amelioration', 'picto', 'production']), inserts: QSE_INS,
    side: [{ act: 'ins:croix', ui: 'shieldCheck', tip: 'Croix de sécurité' }, { act: 'ins:tuiles', ui: 'barChart', tip: 'Indicateurs' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tplQSE });
  tool('risques', { name: 'Risques', full: 'Évaluation des risques', icon: 'navRisques', example: 'Atelier logistique',
    desc: 'Inventaire des risques, gravité × probabilité, matrice de criticité et mesures de prévention.',
    libCats: cats(['amelioration', 'picto', 'logistique']), inserts: RQ_INS,
    side: [{ act: 'ins:risque', ui: 'mapPin', tip: 'Risque (repère)' }, { act: 'ins:matrice', ui: 'grid', tip: 'Matrice de criticité' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }],
    template: tplRisques });

  /* ---------- Outils ajoutés : A3, Pareto, SMED, gain / effort, Gantt, RACI, AMDEC, polyvalence, chargement, tournée, ABC / XYZ, Kraljic ---------- */
  function head2(icon, title, sub, kp) { kbUseFont(true); const els = kbHead(icon, title, sub); [].push.apply(els, kpis(kp)); return els; }
  function goalIns(w) { return function () { kbUseFont(true); return finish(kbGoal(0, 0, w || 608, 150, 'Décrire l’objectif chiffré\net la date visée.')); }; }
  function frn(v, d) { return v.toLocaleString('fr-FR', { maximumFractionDigits: d == null ? 1 : d }); }
  function axT(t, x, y, w, al) { return sh('text', x, y, w, 22, { text: t, fs: 15, color: '#4B5563', align: al || 'right', valign: 'middle', pad: 0 }); }
  function hl(x, y, w, c) { return sh('rect', x, y, w, 1.5, { fill: c || '#E3E8EF', stroke: 'none', sw: 0, radius: 0 }); }
  function checks(x, y, w, list, col) {
    const out = [];
    list.forEach(function (t, i) { out.push(PI('checkCircle', x, y + i * 40, 26, col || '#15803D'), TX(t, x + 38, y + i * 40 + 2, w - 38, 19, { color: KB.ink, pad: 0 })); });
    return out;
  }
  function dot(n, x, y, d, bg, fg) { return sh('ellipse', x - d / 2, y - d / 2, d, d, { text: String(n), fill: bg || KB.navy, stroke: '#FFFFFF', sw: 2, fs: Math.round(d * 0.4), bold: true, color: fg || '#FFFFFF', pad: 0 }); }
  /* Matrice à quatre cadrans : q = [[titre, fond, trait], …] dans l'ordre haut-gauche, haut-droite, bas-gauche, bas-droite */
  function quad(x0, y0, W, H, q, ax, ay) {
    const out = [], w = W / 2, h = H / 2;
    q.forEach(function (c, i) {
      const x = x0 + (i % 2) * w, y = y0 + Math.floor(i / 2) * h;
      out.push(sh('rect', x + 3, y + 3, w - 6, h - 6, { fill: c[1], stroke: c[2], sw: 2, radius: 14 }), TX(c[0], x + 22, y + 18, w - 44, 24, { bold: true, color: c[2], pad: 0 }));
    });
    out.push(L(x0 - 14, y0 + H + 10, x0 + W + 20, y0 + H + 10, { color: KB.navy, width: 3, arrowEnd: true }), L(x0 - 10, y0 + H + 14, x0 - 10, y0 - 20, { color: KB.navy, width: 3, arrowEnd: true }),
      TX(ax, x0 + W - 400, y0 + H + 22, 400, 19, { bold: true, color: '#4B5563', align: 'right', pad: 0 }), TX(ay, x0 - 96, y0 - 52, 400, 19, { bold: true, color: '#4B5563', pad: 0 }));
    return out;
  }

  /* ---------- Rapport A3 ---------- */
  function tplA3() {
    const els = head2('a3Icone', 'Rapport A3', 'Un problème, une page, une équipe', [['kbTaches', '7', 'Étapes'], ['ddAlerte', '4,8 %', 'Rebut actuel'], ['kbCible', '1,5 %', 'Rebut visé'], ['kbEnCours', '62 %', 'Avancement']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Sujet', 'Rebuts de la ligne d’emboutissage'], ['Responsable', 'B. Moulid'], ['Équipe', 'Méthodes · Qualité · Production'], ['Date', DATE]]));
    const LX = 8, LW = 950, RX = 974, RW = 958;
    const c1 = pnl(LX, 348, LW, 176, 'Contexte', '#1F6FE5', { badge: '1' });
    c1.push(TX('La ligne produit 12 000 pièces par semaine. Le rebut a doublé depuis juin et coûte 9 400 € par mois. Le client a signalé deux lots non conformes en octobre.', LX + 22, 428, LW - 44, 20, { color: KB.text, pad: 0 }));
    [].push.apply(els, grp(c1));
    const c2 = pnl(LX, 540, LW, 300, 'État actuel', '#1F6FE5', { badge: '2' }), rb = [2.6, 3.1, 3.9, 4.4, 4.8, 4.6], wk = ['S41', 'S42', 'S43', 'S44', 'S45', 'S46'];
    c2.push(TX('Taux de rebut par semaine (%)', LX + 22, 618, 400, 18, { bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(c2, bars(LX + 30, 660, 500, 140, rb, 6, function (v) { return v > 4 ? '#DC2626' : '#F28C1A'; }, 1.5, 0));
    rb.forEach(function (v, i) {
      const cx = LX + 30 + (i + 0.5) * 500 / 6;
      c2.push(sh('text', cx - 40, 806, 80, 20, { text: wk[i], fs: 14, color: '#4B5563', align: 'center', valign: 'middle', pad: 0 }), sh('text', cx - 40, 800 - 140 * v / 6 - 26, 80, 22, { text: frn(v), fs: 15, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }));
    });
    c2.push(TX('Répartition des défauts', LX + 580, 618, 340, 18, { bold: true, color: KB.ink, pad: 0 }));
    [['Rayures', 48, '#DC2626'], ['Cotes hors tolérance', 31, '#F28C1A'], ['Bavures', 21, '#F5B30F']].forEach(function (q, i) {
      const y = 660 + i * 50;
      c2.push(TX(q[0], LX + 580, y, 240, 17, { color: KB.ink, pad: 0 }), sh('rect', LX + 580, y + 24, 260, 14, { fill: '#E2E6EC', stroke: 'none', sw: 0, radius: 7 }),
        sh('rect', LX + 580, y + 24, 260 * q[1] / 100, 14, { fill: q[2], stroke: 'none', sw: 0, radius: 7 }), sh('text', LX + 850, y + 14, 70, 30, { text: q[1] + ' %', fs: 17, bold: true, color: KB.ink, align: 'right', valign: 'middle', pad: 0 }));
    });
    [].push.apply(els, grp(c2));
    const c3 = pnl(LX, 856, LW, 140, 'Objectif', '#15803D', { badge: '3' });
    c3.push(TX('Ramener le rebut de 4,8 % à 1,5 % d’ici fin mars 2027, soit 7 000 € économisés par mois.', LX + 22, 936, LW - 44, 21, { bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(els, grp(c3));
    const c4 = pnl(LX, 1012, LW, 270, 'Analyse des causes', '#7C3AED', { badge: '4' });
    [['Matière', 'Tôles plus dures sur le lot du fournisseur B', 0], ['Machine', 'Usure du poinçon au-delà de 40 000 coups', 1], ['Méthode', 'Lubrification non standardisée', 1], ['Milieu', 'Poussière sur le tapis d’entrée', 0]].forEach(function (q, i) {
      const y = 1092 + i * 44;
      c4.push(chipEl(q[0], LX + 22, y, '#EDE5FD', '#5B21B6', { w: 120, fs: 16 }), TX(q[1], LX + 160, y + 4, 560, 18, { color: KB.ink, pad: 0 }));
      if (q[2]) c4.push(chipEl('Cause racine', LX + 760, y, '#FCE2E2', '#B91C1C', { w: 166, fs: 15 }));
    });
    [].push.apply(els, grp(c4));
    const c5 = pnl(RX, 348, RW, 236, 'Contre-mesures', '#F28C1A', { badge: '5' });
    [].push.apply(c5, checks(RX + 22, 426, RW - 44, ['Changer le poinçon tous les 35 000 coups (préventif)', 'Standardiser la lubrification : quantité, fréquence, fiche au poste', 'Contrôler la dureté des tôles du fournisseur B à réception', 'Capoter et nettoyer le tapis d’entrée chaque poste'], '#F28C1A'));
    [].push.apply(els, grp(c5));
    const c6 = pnl(RX, 600, RW, 340, 'Plan d’actions', KB.navy, { badge: '6' });
    const st = function (s) { return chipCell(s, STATUT[s][0], STATUT[s][1]); };
    [].push.apply(c6, tbl(RX + 14, 676, [380, 190, 170, 190], 52, ['Action', 'Responsable', 'Échéance', 'Statut'], [
      ['Gamme préventive du poinçon', 'Maintenance', '06/12/2026', st('Fait')], ['Fiche de lubrification au poste', 'Méthodes', '13/12/2026', st('En cours')],
      ['Contrôle dureté à réception', 'Qualité', '20/12/2026', st('En cours')], ['Capotage du tapis d’entrée', 'Maintenance', '10/01/2027', st('À faire')]], { hh: 44, fs: 16, align: ['left', 'left', 'center', 'center'] }));
    [].push.apply(els, grp(c6));
    const c7 = pnl(RX, 956, RW, 326, 'Suivi des résultats', '#15803D', { badge: '7' }), ap = [4.5, 3.8, 2.9, 2.4, 2.0, 1.7], wk2 = ['S47', 'S48', 'S49', 'S50', 'S51', 'S52'];
    c7.push(TX('Taux de rebut après actions (%)', RX + 22, 1034, 420, 18, { bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(c7, bars(RX + 30, 1076, 520, 150, ap, 6, function (v) { return v <= 2 ? '#22A045' : '#F28C1A'; }, 1.5, 0));
    ap.forEach(function (v, i) {
      const cx = RX + 30 + (i + 0.5) * 520 / 6;
      c7.push(sh('text', cx - 40, 1232, 80, 20, { text: wk2[i], fs: 14, color: '#4B5563', align: 'center', valign: 'middle', pad: 0 }), sh('text', cx - 40, 1226 - 150 * v / 6 - 26, 80, 22, { text: frn(v), fs: 15, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }));
    });
    c7.push(TX('Prochaines étapes', RX + 600, 1034, 330, 18, { bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(c7, checks(RX + 600, 1072, 340, ['Étendre le standard à la ligne 2', 'Audit du standard en S04', 'Clore l’A3 après 3 semaines sous 1,5 %'], '#15803D'));
    [].push.apply(els, grp(c7));
    els[0].h = 1300;
    return finish(els);
  }
  const A3_INS = {
    section: function () { kbUseFont(true); const e = pnl(0, 0, 950, 260, 'Nouvelle section', '#1F6FE5', { badge: '8' }); e.push(TX('Texte de la section', 22, 82, 900, 20, { color: KB.text, pad: 0 })); return finish(grp(e)); },
    goal: goalIns()
  };

  /* ---------- Diagramme de Pareto ---------- */
  const PAR = [['Rayures', 142], ['Cotes hors tolérance', 96], ['Bavures', 61], ['Manque matière', 38], ['Mauvais marquage', 24], ['Fissures', 15], ['Autres', 12]];
  function parCls(pc) { return pc <= 80.5 ? ['A', '#DC2626', '#FCE2E2', '#B91C1C'] : pc <= 95 ? ['B', '#F28C1A', '#FDE9D5', '#A85A00'] : ['C', '#9AA8BC', '#E7EBF0', '#475569']; }
  function paretoChart(x0, y0, W, H, data, max) {
    const out = [], tot = data.reduce(function (a, d) { return a + d[1]; }, 0), n = data.length, gap = W / n, bw = gap * 0.62, pts = [];
    for (let i = 0; i <= 5; i++) { const y = y0 + H - H * i / 5; out.push(hl(x0, y, W), axT(frn(max * i / 5, 0), x0 - 70, y - 11, 60), axT(i * 20 + ' %', x0 + W + 10, y - 11, 60, 'left')); }
    let cum = 0;
    data.forEach(function (d, i) {
      cum += d[1];
      const pc = cum / tot * 100, c = parCls(pc), bh = Math.max(4, H * d[1] / max), bx = x0 + i * gap + (gap - bw) / 2;
      out.push(sh('rect', bx, y0 + H - bh, bw, bh, { fill: c[1], stroke: 'none', sw: 0, radius: 6 }),
        sh('text', bx, y0 + H - bh - 30, bw, 26, { text: String(d[1]), fs: 18, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }),
        sh('text', x0 + i * gap, y0 + H + 8, gap, 46, { text: d[0], fs: 15, color: KB.ink, align: 'center', valign: 'top', pad: 2 }));
      pts.push([x0 + i * gap + gap / 2, y0 + H - H * pc / 100]);
    });
    const y80 = y0 + H - H * 0.8;
    out.push(L(x0, y80, x0 + W, y80, { color: '#DC2626', width: 2.5, style: 'dashed' }), chipEl('80 %', x0 + W - 86, y80 - 36, '#FCE9E9', '#B91C1C', { fs: 15, h: 28 }));
    out.push(P(pts, { color: KB.navy, width: 3.5 }));
    pts.forEach(function (p) { out.push(sh('ellipse', p[0] - 8, p[1] - 8, 16, 16, { fill: KB.navy, stroke: '#FFFFFF', sw: 2.5 })); });
    out.push(TX('Nombre de défauts', x0 - 76, y0 - 44, 300, 16, { bold: true, color: '#4B5563', pad: 0 }), TX('Cumul', x0 + W + 10, y0 - 44, 120, 16, { bold: true, color: '#4B5563', pad: 0 }));
    return out;
  }
  function tplPareto() {
    const tot = PAR.reduce(function (a, d) { return a + d[1]; }, 0);
    const els = head2('parIcone', 'Diagramme de Pareto', 'Concentrer l’effort sur les causes majeures', [['kbTaches', String(tot), 'Défauts relevés'], ['ddAlerte', String(PAR.length), 'Causes'], ['kbCible', '77 %', 'Part des 3 premières'], ['ddBaisse', '−50 %', 'Objectif rayures']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Périmètre', 'Contrôle final – ligne 2'], ['Période', 'Octobre et novembre 2026'], ['Source', 'Fiches de non-conformité'], ['Classes', '', [['A ≤ 80 %', '#FCE2E2', '#B91C1C'], ['B ≤ 95 %', '#FDE9D5', '#A85A00'], ['C', '#E7EBF0', '#475569']]]]));
    const g = pnl(8, 348, 1240, 760, 'Défauts par cause', KB.navy, { ui: 'barChart' });
    [].push.apply(g, paretoChart(120, 478, 1010, 500, PAR, 150));
    [].push.apply(els, grp(g));
    const t = pnl(1264, 348, 668, 760, 'Tableau de Pareto', '#DC2626', { ui: 'list' });
    let cum = 0;
    const rows = PAR.map(function (d, i) { cum += d[1]; const pc = cum / tot * 100, c = parCls(pc); return [String(i + 1), d[0], String(d[1]), frn(d[1] / tot * 100) + ' %', chipCell(frn(pc) + ' %', c[2], c[3])]; });
    rows.push(['', 'Total', String(tot), '100 %', '']);
    [].push.apply(t, tbl(1278, 424, [56, 250, 92, 92, 150], 62, ['N°', 'Cause', 'Nb', '%', 'Cumul'], rows, { hh: 48, fs: 17, align: ['center', 'left', 'center', 'center', 'center'], bold: [true], total: true }));
    t.push(TX('Les trois premières causes font 77 % des défauts : le plan d’actions porte sur elles.', 1288, 992, 620, 19, { color: KB.text, pad: 0 }));
    [].push.apply(els, grp(t));
    const a = [kbBox(8, 1124, 1300, 150), TX('Actions sur les causes A', 32, 1142, 600, 22, { bold: true, color: KB.ink, pad: 0 })];
    [['Rayures', 'Protections sur les bacs'], ['Cotes', 'Contrôle 1re pièce'], ['Bavures', 'Affûtage préventif']].forEach(function (q, i) {
      const x = 32 + i * 424;
      a.push(chipEl('A', x, 1196, '#FCE2E2', '#B91C1C', { w: 44, fs: 17 }), TX(q[0], x + 56, 1188, 340, 17, { bold: true, color: KB.ink, pad: 0 }), TX(q[1], x + 56, 1214, 340, 16, { color: KB.text, pad: 0 }));
    });
    [].push.apply(els, grp(a));
    [].push.apply(els, kbGoal(1324, 1124, 608, 150, 'Diviser par deux les rayures\nd’ici mars 2027.', 24));
    els[0].h = 1290;
    return finish(els);
  }
  const PAR_INS = {
    graphe: function () { kbUseFont(true); return finish(grp(paretoChart(80, 50, 760, 380, [['Cause 1', 50], ['Cause 2', 28], ['Cause 3', 12], ['Cause 4', 6], ['Autres', 4]], 50))); },
    goal: goalIns()
  };

  /* ---------- SMED ---------- */
  const SMT = { I: ['Interne', '#FCE2E2', '#B91C1C'], E: ['Externe', '#DDF3E3', '#17803A'], R: ['Réduite', '#E4EEFC', '#1E4FB8'], X: ['Supprimée', '#E7EBF0', '#475569'] };
  const SMD = [[1, 'Préparer l’outil B et les brides', 6, 'I', 'E', 6], [2, 'Chercher les clés et la visserie', 4, 'I', 'X', 0], [3, 'Arrêter la presse et consigner', 2, 'I', 'I', 2],
    [4, 'Démonter l’outil A', 7, 'I', 'R', 3], [5, 'Ramener l’outil A au magasin', 5, 'I', 'E', 5], [6, 'Amener l’outil B au pont roulant', 5, 'I', 'E', 5],
    [7, 'Monter et brider l’outil B', 9, 'I', 'R', 4], [8, 'Régler la hauteur du coulisseau', 6, 'I', 'R', 2], [9, 'Premières pièces et contrôle', 3, 'I', 'I', 3], [10, 'Ranger le poste', 6, 'E', 'E', 6]];
  function tplSMED() {
    const sum = function (f) { return SMD.reduce(function (a, r) { return a + (f(r) || 0); }, 0); };
    const av = sum(function (r) { return r[3] === 'I' ? r[2] : 0; }), ap = sum(function (r) { return r[4] === 'I' || r[4] === 'R' ? r[5] : 0; });
    const avE = sum(function (r) { return r[3] === 'E' ? r[2] : 0; }), apE = sum(function (r) { return r[4] === 'E' ? r[5] : 0; });
    const els = head2('smedIcone', 'SMED', 'Changement rapide d’outil', [['kbJauge', av + ' min', 'Changement actuel'], ['kbCible', ap + ' min', 'Changement visé'], ['kbTaches', String(SMD.length), 'Opérations'], ['ddBaisse', '−' + Math.round((1 - ap / av) * 100) + ' %', 'Arrêt machine']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Machine', 'Presse P12 – 250 t'], ['Changement', 'Outil A → outil B'], ['Fréquence', '6 changements par jour'], ['Date', DATE]]));
    const t = pnl(8, 348, 1100, 660, 'Opérations du changement', KB.navy, { ui: 'list' });
    const ch = function (k) { return chipCell(SMT[k][0], SMT[k][1], SMT[k][2]); };
    [].push.apply(t, tbl(22, 424, [60, 470, 110, 150, 170, 110], 52, ['N°', 'Opération', 'Avant', 'Type', 'Après', 'Durée'], SMD.map(function (r) {
      return [String(r[0]), r[1], r[2] + ' min', ch(r[3]), ch(r[4]), r[4] === 'X' ? '—' : r[5] + ' min'];
    }), { hh: 46, fs: 16, align: ['center', 'left', 'center', 'center', 'center', 'center'], bold: [true] }));
    [].push.apply(els, grp(t));
    const b = pnl(1124, 348, 808, 312, 'Avant / après', '#DC2626', { ui: 'clock' }), sc = 600 / 60;
    [['Avant', av, avE], ['Après', ap, apE]].forEach(function (q, i) {
      const y = 444 + i * 92;
      b.push(TX(q[0], 1146, y + 10, 100, 19, { bold: true, color: KB.ink, pad: 0 }),
        sh('rect', 1250, y, q[1] * sc, 44, { text: q[1] + ' min', fill: '#DC2626', stroke: 'none', sw: 0, radius: 8, color: '#FFFFFF', fs: 17, bold: true, pad: 0 }),
        sh('rect', 1250 + q[1] * sc + 4, y, q[2] * sc, 44, { text: q[2] + ' min', fill: '#22A045', stroke: 'none', sw: 0, radius: 8, color: '#FFFFFF', fs: 16, bold: true, pad: 0 }));
    });
    b.push(sh('rect', 1146, 626, 18, 18, { fill: '#DC2626', stroke: 'none', sw: 0, radius: 4 }), TX('Machine arrêtée', 1172, 624, 200, 16, { color: KB.ink, pad: 0 }),
      sh('rect', 1370, 626, 18, 18, { fill: '#22A045', stroke: 'none', sw: 0, radius: 4 }), TX('Machine en marche', 1396, 624, 220, 16, { color: KB.ink, pad: 0 }));
    [].push.apply(els, grp(b));
    const m = pnl(1124, 676, 808, 332, 'Démarche SMED', '#1F6FE5', { ui: 'refresh' });
    [['Observer et chronométrer', 'Filmer le changement complet'], ['Séparer interne et externe', 'Ce qui se fait machine en marche'], ['Convertir l’interne en externe', 'Préparer avant l’arrêt'], ['Réduire l’interne restant', 'Brides rapides, cales étalonnées']].forEach(function (q, i) {
      const y = 752 + i * 62;
      m.push(dot(i + 1, 1166, y + 22, 40, '#1F6FE5'), TX(q[0], 1200, y + 2, 700, 18, { bold: true, color: KB.ink, pad: 0 }), TX(q[1], 1200, y + 26, 700, 16, { color: KB.text, pad: 0 }));
    });
    [].push.apply(els, grp(m));
    const gn = pnl(8, 1024, 1300, 214, 'Gains attendus', '#15803D', { ui: 'trendUp' });
    [].push.apply(gn, qseTiles(24, 1102, 1268, [[(av - ap) + ' min', 'Gagnées par changement', '#15803D'], [Math.floor((av - ap) * 6 / 60) + ' h ' + String((av - ap) * 6 % 60).padStart(2, '0'), 'De production en plus par jour', '#15803D'], ['+ 4 pts', 'De TRS'], ['× 2', 'Changements possibles : lots plus petits']]));
    [].push.apply(els, grp(gn));
    [].push.apply(els, kbGoal(1324, 1024, 608, 214, 'Changement de série\nen moins de 15 minutes\nd’ici février 2027.', 24));
    els[0].h = 1254;
    return finish(els);
  }
  const SMED_INS = {
    interne: function () { kbUseFont(true); return finish([chipEl('Interne', 0, 0, SMT.I[1], SMT.I[2], { fs: 18, h: 34 })]); },
    externe: function () { kbUseFont(true); return finish([chipEl('Externe', 0, 0, SMT.E[1], SMT.E[2], { fs: 18, h: 34 })]); },
    goal: goalIns()
  };

  /* ---------- Matrice gain / effort ---------- */
  const GEQ = [['Gains rapides', '#DDF3E3', '#17803A'], ['Grands projets', '#E4EEFC', '#1E4FB8'], ['Petites améliorations', '#FEF4D3', '#8A6500'], ['À écarter', '#FCE2E2', '#B91C1C']];
  const GED = [[1, 'Étiquetage couleur des emplacements', 8, 2], [2, 'Kit de changement d’outil', 7, 3], [3, 'Supermarché bord de ligne', 9, 7], [4, 'Logiciel de planification', 6, 9],
    [5, 'Tableau de suivi horaire', 6, 2], [6, 'Robot de palettisation', 8, 9], [7, 'Repeindre le sol de l’atelier', 2, 6], [8, 'Rangement des chiffons', 2, 1],
    [9, 'Check-list de démarrage', 4, 1], [10, 'Tapis anti-fatigue', 3, 2], [11, 'Nouvelle allée piétonne', 7, 5], [12, 'Changer le fournisseur de cartons', 2, 8]];
  function geQ(g, e) { return g >= 5.5 ? (e <= 5 ? 0 : 1) : (e <= 5 ? 2 : 3); }
  function tplGainEffort() {
    const nq = [0, 0, 0, 0]; GED.forEach(function (r) { nq[geQ(r[2], r[3])]++; });
    const els = head2('geIcone', 'Matrice gain / effort', 'Prioriser les idées d’amélioration', [['kbTaches', String(GED.length), 'Idées'], ['kbFait', String(nq[0]), 'Gains rapides'], ['kbEnCours', String(nq[1]), 'Grands projets'], ['ddAlerte', String(nq[3]), 'À écarter']]);
    const m = pnl(8, 236, 1100, 1040, 'Matrice', KB.navy, { ui: 'grid' }), x0 = 110, y0 = 370, W = 960, H = 820;
    [].push.apply(m, quad(x0, y0, W, H, GEQ, 'Effort →', 'Gain ↑'));
    GED.forEach(function (r) { const q = GEQ[geQ(r[2], r[3])]; m.push(dot(r[0], x0 + W / 2 + (r[3] - 5.5) / 4.5 * (W / 2 - 50), y0 + H / 2 - (r[2] - 5.5) / 4.5 * (H / 2 - 60), 46, q[2])); });
    [].push.apply(els, grp(m));
    const t = pnl(1124, 236, 808, 870, 'Idées classées', '#15803D', { ui: 'bulb' });
    [].push.apply(t, tbl(1138, 312, [56, 380, 80, 80, 184], 56, ['N°', 'Idée', 'Gain', 'Effort', 'Choix'], GED.slice().sort(function (a, b) { return geQ(a[2], a[3]) - geQ(b[2], b[3]) || b[2] - a[2]; }).map(function (r) {
      const q = GEQ[geQ(r[2], r[3])];
      return [String(r[0]), r[1], String(r[2]), String(r[3]), chipCell(q[0], q[1], q[2])];
    }), { hh: 46, fs: 16, align: ['center', 'left', 'center', 'center', 'center'], bold: [true] }));
    [].push.apply(els, grp(t));
    [].push.apply(els, kbGoal(1124, 1122, 808, 154, 'Lancer les 4 gains rapides\navant fin décembre.', 24));
    els[0].h = 1294;
    return finish(els);
  }
  const GE_INS = {
    idee: function () { kbUseFont(true); return finish([dot(13, 23, 23, 46, '#17803A')]); },
    matrice: function () { kbUseFont(true); return finish(grp(quad(110, 80, 800, 600, GEQ, 'Effort →', 'Gain ↑'))); },
    goal: goalIns()
  };

  /* ---------- Planning Gantt ---------- */
  const GTP = [['Préparer', '#1F6FE5', '#C9DCF8', [['Cadrage et charte projet', 'B. Moulid', 0, 1, 100], ['Diagnostic terrain et VSM', 'Méthodes', 0.5, 2, 100], ['État futur et plan d’actions', 'Méthodes', 2, 1.5, 60]], [3.5, 'Revue de lancement']],
    ['Réaliser', '#15803D', '#C4E6CD', [['Implantation du supermarché', 'Logistique', 3.5, 3, 25], ['Formation des opérateurs', 'Production', 5, 2, 0], ['Standards et fiches de poste', 'Qualité', 5.5, 2.5, 0]], [7, 'Démarrage du pilote']],
    ['Déployer', '#F28C1A', '#FBDDBF', [['Pilote sur la ligne 2', 'Production', 7, 2, 0], ['Extension aux lignes 1 et 3', 'Production', 9, 2.5, 0], ['Bilan et clôture', 'B. Moulid', 11, 1, 0]], [12, 'Clôture']]];
  const GTW = ['S49', 'S50', 'S51', 'S52', 'S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08'];
  function tplGantt() {
    let n = 0, fait = 0, enc = 0;
    GTP.forEach(function (p) { p[3].forEach(function (t) { n++; if (t[4] >= 100) fait++; else if (t[4] > 0) enc++; }); });
    const els = head2('ganttIcone', 'Planning Gantt', 'Tâches, jalons et avancement', [['kbTaches', String(n), 'Tâches'], ['kbFait', String(fait), 'Terminées'], ['kbEnCours', String(enc), 'En cours'], ['kbCalendrier', String(GTP.length), 'Jalons']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Projet', 'Supermarché bord de ligne'], ['Chef de projet', 'B. Moulid'], ['Période', 'Décembre 2026 à février 2027'], ['Mise à jour', DATE]]));
    const g = pnl(8, 348, 1924, 830, 'Planning du projet', KB.navy, { ui: 'calendar' });
    const TX0 = 760, WW = 1150, cw = WW / 12, ty = 424, rh = 50, xw = function (w) { return TX0 + w * cw; };
    g.push(sh('rect', 22, ty, 730, 86, { fill: '#EEF3F8', stroke: 'none', sw: 0, radius: 10 }));
    [['Tâche', 22, 400], ['Responsable', 432, 170], ['Avancement', 612, 140]].forEach(function (c) { g.push(sh('text', c[1] + 10, ty, c[2], 86, { text: c[0], fs: 18, bold: true, color: KB.navy, align: 'left', valign: 'middle', pad: 0 })); });
    [['Décembre 2026', 0, 4], ['Janvier 2027', 4, 4], ['Février 2027', 8, 4]].forEach(function (m, i) { g.push(sh('rect', xw(m[1]) + 2, ty, m[2] * cw - 4, 40, { text: m[0], fill: i % 2 ? '#2F3B5C' : KB.navy, stroke: 'none', sw: 0, radius: 8, color: '#FFFFFF', fs: 17, bold: true, pad: 0 })); });
    GTW.forEach(function (w, i) { g.push(sh('rect', xw(i) + 2, ty + 44, cw - 4, 40, { text: w, fill: '#EEF3F8', stroke: 'none', sw: 0, radius: 6, color: KB.navy, fs: 16, bold: true, pad: 0 })); });
    let y = ty + 96;
    const top = y, bg = [], fg = [];
    GTP.forEach(function (p) {
      bg.push(sh('rect', 22, y, 1888, rh, { fill: '#EEF3F8', stroke: 'none', sw: 0, radius: 8 }), sh('rect', 22, y, 8, rh, { fill: p[1], stroke: 'none', sw: 0, radius: 4 }),
        sh('text', 42, y, 380, rh, { text: p[0], fs: 19, bold: true, color: KB.ink, align: 'left', valign: 'middle', pad: 0 }));
      const mx = Math.min(xw(p[4][0]), TX0 + WW - 18), lft = mx + 260 > TX0 + WW;
      fg.push(sh('diamond', mx - 15, y + 10, 30, 30, { fill: '#FBBF24', stroke: KB.navy, sw: 2 }), sh('text', lft ? mx - 250 : mx + 22, y + 6, 228, 38, { text: p[4][1], fs: 15, bold: true, color: KB.ink, align: lft ? 'right' : 'left', valign: 'middle', pad: 0 }));
      y += rh;
      p[3].forEach(function (t, j) {
        bg.push(sh('rect', 22, y, 1888, rh, { fill: j % 2 ? '#F6F8FB' : '#FFFFFF', stroke: 'none', sw: 0, radius: 0 }),
          sh('text', 52, y, 370, rh, { text: t[0], fs: 17, color: KB.ink, align: 'left', valign: 'middle', pad: 0 }), sh('text', 442, y, 160, rh, { text: t[1], fs: 16, color: KB.text, align: 'left', valign: 'middle', pad: 0 }));
        const pc = t[4], c = pc >= 100 ? STATUT.Fait : pc > 0 ? STATUT['En cours'] : STATUT['À faire'];
        bg.push(chipEl(pc + ' %', 640, y + 10, c[0], c[1], { w: 84, fs: 15 }));
        const bx = xw(t[2]) + 3, bw = t[3] * cw - 6;
        fg.push(sh('rect', bx, y + 11, bw, 28, { fill: p[2], stroke: 'none', sw: 0, radius: 8 }));
        if (pc > 0) fg.push(sh('rect', bx, y + 11, Math.max(16, bw * pc / 100), 28, { fill: p[1], stroke: 'none', sw: 0, radius: 8 }));
        y += rh;
      });
    });
    [].push.apply(g, bg);
    for (let i = 1; i < 12; i++) g.push(sh('rect', xw(i) - 0.75, top, 1.5, y - top, { fill: '#E3E8EF', stroke: 'none', sw: 0, radius: 0 }));
    [].push.apply(g, fg);
    const tx = xw(1.6);
    g.push(L(tx, top - 6, tx, y + 4, { color: '#DC2626', width: 2.5, style: 'dashed' }), chipEl('Aujourd’hui', tx - 66, y + 10, '#FCE9E9', '#B91C1C', { w: 132, fs: 15, h: 28 }));
    [].push.apply(els, grp(g));
    const lg = [kbBox(8, 1194, 1300, 110), TX('Légende', 32, 1210, 300, 20, { bold: true, color: KB.ink, pad: 0 })];
    lg.push(sh('rect', 32, 1252, 70, 24, { fill: '#C9DCF8', stroke: 'none', sw: 0, radius: 8 }), sh('rect', 32, 1252, 36, 24, { fill: '#1F6FE5', stroke: 'none', sw: 0, radius: 8 }), TX('Tâche et avancement', 114, 1254, 260, 17, { color: KB.ink, pad: 0 }),
      sh('diamond', 400, 1250, 28, 28, { fill: '#FBBF24', stroke: KB.navy, sw: 2 }), TX('Jalon', 440, 1254, 120, 17, { color: KB.ink, pad: 0 }),
      L(600, 1248, 600, 1282, { color: '#DC2626', width: 2.5, style: 'dashed' }), TX('Date du jour', 616, 1254, 200, 17, { color: KB.ink, pad: 0 }));
    [].push.apply(els, grp(lg));
    [].push.apply(els, kbGoal(1324, 1194, 608, 110, 'Pilote démarré le 15 février 2027.', 22));
    els[0].h = 1322;
    return finish(els);
  }
  const GT_INS = {
    tache: function () { kbUseFont(true); return finish([sh('rect', 0, 0, 300, 28, { fill: '#C9DCF8', stroke: 'none', sw: 0, radius: 8 }), sh('rect', 0, 0, 120, 28, { fill: '#1F6FE5', stroke: 'none', sw: 0, radius: 8 })]); },
    jalon: function () { kbUseFont(true); return finish([sh('diamond', 0, 0, 30, 30, { fill: '#FBBF24', stroke: KB.navy, sw: 2 })]); },
    goal: goalIns()
  };

  /* ---------- Matrice RACI ---------- */
  const RCL = { R: ['#1F6FE5', '#FFFFFF', 'Réalise', 'Fait le travail'], A: ['#DC2626', '#FFFFFF', 'Approuve', 'Rend des comptes, un seul par activité'], C: ['#F5B30F', '#1F2937', 'Consulté', 'Donne son avis avant la décision'], I: ['#CBD5E1', '#1F2937', 'Informé', 'Est tenu au courant après'] };
  const RCR = ['Chef de projet', 'Méthodes', 'Production', 'Qualité', 'Maintenance', 'Logistique'];
  const RCD = [['Définir le périmètre et les objectifs', 'ARCCII'], ['Cartographier l’état actuel (VSM)', 'ARRCCC'], ['Analyser les causes de pertes', 'ARCRCI'], ['Choisir les solutions', 'ARCCCC'], ['Chiffrer le budget', 'ARIICC'],
    ['Implanter les nouveaux postes', 'ACRIRC'], ['Former les opérateurs', 'IRACII'], ['Mettre à jour les standards', 'IRCAII'], ['Suivre les indicateurs', 'ACRCII'], ['Clôturer et capitaliser', 'ARCCII']];
  function raciCell(k) { return { els: function (x, y, w, h) { const c = RCL[k]; return [sh('ellipse', x + (w - 40) / 2, y + (h - 40) / 2, 40, 40, { text: k, fill: c[0], stroke: 'none', sw: 0, fs: 20, bold: true, color: c[1], pad: 0 })]; } }; }
  function tplRACI() {
    let ra = 0, okA = 0;
    RCD.forEach(function (r) { ra += r[1].replace(/[CI]/g, '').length; if (r[1].split('A').length === 2) okA++; });
    const els = head2('raciIcone', 'Matrice RACI', 'Qui fait quoi dans le projet', [['kbTaches', String(RCD.length), 'Activités'], ['kbCible', String(RCR.length), 'Rôles'], ['kbFait', okA + ' / ' + RCD.length, 'Un seul A par activité'], ['kbEnCours', String(ra), 'Responsabilités R et A']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Projet', 'Supermarché bord de ligne'], ['Chef de projet', 'B. Moulid'], ['Version', 'V2 – validée en comité'], ['Date', DATE]]));
    const t = pnl(8, 348, 1500, 732, 'Répartition des rôles', KB.navy, { ui: 'users' });
    [].push.apply(t, tbl(22, 424, [56, 516].concat(RCR.map(function () { return 150; })), 58, ['N°', 'Activité'].concat(RCR), RCD.map(function (r, i) {
      return [String(i + 1), r[0]].concat(r[1].split('').map(function (k) { return raciCell(k); }));
    }), { hh: 56, fs: 17, align: ['center', 'left'], bold: [true] }));
    [].push.apply(els, grp(t));
    const lg = pnl(1524, 348, 408, 452, 'Légende', '#1F6FE5', { ui: 'info' });
    ['R', 'A', 'C', 'I'].forEach(function (k, i) {
      const c = RCL[k], y = 428 + i * 90;
      lg.push(sh('ellipse', 1546, y, 46, 46, { text: k, fill: c[0], stroke: 'none', sw: 0, fs: 22, bold: true, color: c[1], pad: 0 }), TX(c[2], 1608, y, 300, 19, { bold: true, color: KB.ink, pad: 0 }), TX(c[3], 1608, y + 28, 304, 16, { color: KB.text, pad: 0 }));
    });
    [].push.apply(els, grp(lg));
    const ch = pnl(1524, 816, 408, 264, 'Charge par rôle (R + A)', '#15803D', { ui: 'barChart' });
    RCR.forEach(function (r, i) {
      const v = RCD.reduce(function (a, d) { return a + (/[RA]/.test(d[1][i]) ? 1 : 0); }, 0), y = 890 + i * 30;
      ch.push(sh('text', 1540, y, 150, 24, { text: r, fs: 15, color: KB.ink, align: 'left', valign: 'middle', pad: 0 }), sh('rect', 1694, y + 5, 190 * v / 10, 14, { fill: v > 6 ? '#DC2626' : '#22A045', stroke: 'none', sw: 0, radius: 7 }),
        sh('text', 1694 + 190 * v / 10 + 6, y, 40, 24, { text: String(v), fs: 15, bold: true, color: KB.ink, align: 'left', valign: 'middle', pad: 0 }));
    });
    [].push.apply(els, grp(ch));
    [].push.apply(els, kbGoal(8, 1096, 1924, 150, 'Chaque activité a un seul responsable « A » et tous les rôles valident la matrice au comité de janvier.', 24));
    els[0].h = 1262;
    return finish(els);
  }
  const RC_INS = {
    r: function () { kbUseFont(true); return finish([raciCell('R').els(0, 0, 40, 40)[0]]); },
    a: function () { kbUseFont(true); return finish([raciCell('A').els(0, 0, 40, 40)[0]]); },
    c: function () { kbUseFont(true); return finish([raciCell('C').els(0, 0, 40, 40)[0]]); },
    i: function () { kbUseFont(true); return finish([raciCell('I').els(0, 0, 40, 40)[0]]); },
    goal: goalIns()
  };

  /* ---------- AMDEC ---------- */
  const AMD = [[1, 'Moteur', 'Surchauffe', 'Arrêt de la ligne', 'Ventilation encrassée', 7, 5, 4, 'Nettoyage mensuel du ventilateur', 7, 2, 3],
    [2, 'Courroie', 'Rupture', 'Arrêt, bacs bloqués', 'Usure non détectée', 8, 4, 6, 'Contrôle hebdomadaire et courroie de rechange', 8, 2, 3],
    [3, 'Rouleaux', 'Grippage', 'Bacs mal positionnés', 'Roulements non graissés', 5, 6, 5, 'Graissage intégré au TPM niveau 1', 5, 3, 3],
    [4, 'Capteur de présence', 'Faux signal', 'Bourrage en sortie', 'Cellule sale ou désalignée', 6, 4, 3, 'Support indexé, nettoyage quotidien', 6, 2, 2],
    [5, 'Variateur', 'Défaut électrique', 'Arrêt complet', 'Surtension du réseau', 8, 2, 5, 'Parafoudre sur l’armoire', 8, 1, 5],
    [6, 'Arrêt d’urgence', 'Inopérant', 'Risque pour l’opérateur', 'Câblage endommagé', 10, 2, 4, 'Test de l’arrêt d’urgence à chaque prise de poste', 10, 1, 2],
    [7, 'Guides latéraux', 'Desserrage', 'Chute de bacs', 'Vibrations', 4, 5, 3, '', 4, 5, 3],
    [8, 'Bande de transfert', 'Déchirure', 'Arrêt long', 'Objets tranchants', 6, 3, 6, 'Protection d’entrée et inspection', 6, 2, 3]];
  function ipr(v) { return v >= 100 ? ['#FCE2E2', '#B91C1C'] : v >= 50 ? ['#FDE9D5', '#A85A00'] : ['#DDF3E3', '#17803A']; }
  function tplAMDEC() {
    let s0 = 0, s1 = 0, crit = 0, act = 0;
    AMD.forEach(function (r) { const a = r[5] * r[6] * r[7], b = r[9] * r[10] * r[11]; s0 += a; s1 += b; if (a >= 100) crit++; if (r[8]) act++; });
    const els = head2('amdecIcone', 'AMDEC', 'Modes de défaillance, effets et criticité', [['kbTaches', String(AMD.length), 'Modes analysés'], ['ddAlerte', String(crit), 'IPR ≥ 100'], ['kbEnCours', String(act), 'Actions'], ['ddBaisse', '−' + Math.round((1 - s1 / s0) * 100) + ' %', 'IPR après actions']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Système', 'Convoyeur à rouleaux – ligne 2'], ['Type', 'AMDEC moyen'], ['Équipe', 'Maintenance · Méthodes · Production'], ['Date', DATE]]));
    const t = pnl(8, 348, 1924, 660, 'Analyse', KB.navy, { ui: 'gear' });
    [].push.apply(t, tbl(22, 424, [52, 200, 200, 250, 270, 56, 56, 56, 110, 530, 116], 64, ['N°', 'Composant', 'Mode de défaillance', 'Effet', 'Cause', 'G', 'O', 'D', 'IPR', 'Action', 'IPR après'], AMD.map(function (r) {
      const a = r[5] * r[6] * r[7], b = r[9] * r[10] * r[11], ca = ipr(a), cb = ipr(b);
      return [String(r[0]), r[1], r[2], r[3], r[4], String(r[5]), String(r[6]), String(r[7]), chipCell(String(a), ca[0], ca[1]), r[8] || '—', chipCell(String(b), cb[0], cb[1])];
    }), { hh: 52, fs: 16, align: ['center', 'left', 'left', 'left', 'left', 'center', 'center', 'center', 'center', 'left', 'center'], bold: [true, true] }));
    [].push.apply(els, grp(t));
    const lg = [kbBox(8, 1024, 1300, 190), TX('Cotation', 32, 1042, 400, 22, { bold: true, color: KB.ink, pad: 0 })];
    [['G', 'Gravité', '1 = sans effet · 10 = danger'], ['O', 'Occurrence', '1 = improbable · 10 = permanente'], ['D', 'Détection', '1 = certaine · 10 = impossible']].forEach(function (q, i) {
      const x = 32 + i * 420;
      lg.push(dot(q[0], x + 22, 1104, 44, KB.navy), TX(q[1], x + 56, 1084, 350, 18, { bold: true, color: KB.ink, pad: 0 }), TX(q[2], x + 56, 1110, 350, 16, { color: KB.text, pad: 0 }));
    });
    lg.push(TX('IPR = G × O × D', 32, 1160, 250, 19, { bold: true, color: KB.ink, pad: 0 }));
    [['≥ 100 : action obligatoire', ipr(100)], ['50 à 99 : à surveiller', ipr(50)], ['< 50 : acceptable', ipr(10)]].forEach(function (q, i) { lg.push(chipEl(q[0], 300 + i * 330, 1156, q[1][0], q[1][1], { fs: 15, h: 30 })); });
    [].push.apply(els, grp(lg));
    [].push.apply(els, kbGoal(1324, 1024, 608, 190, 'Aucun IPR au-dessus de 100\nd’ici fin janvier 2027.', 24));
    els[0].h = 1230;
    return finish(els);
  }
  const AM_INS = {
    ipr: function () { kbUseFont(true); const c = ipr(120); return finish([chipEl('120', 0, 0, c[0], c[1], { fs: 18, h: 32, w: 80 })]); },
    goal: goalIns()
  };

  /* ---------- Matrice de polyvalence ---------- */
  const PVC = ['#FFFFFF', '#F5B30F', '#F28C1A', '#1F6FE5', '#15803D'];
  const PVN = ['Non formé', 'En formation', 'Sous contrôle', 'Autonome', 'Formateur'];
  function pieUri(l) {
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/>';
    if (l >= 4) s += '<circle cx="32" cy="32" r="26.5" fill="' + PVC[4] + '"/>';
    else if (l > 0) { const a = (-90 + l * 90) * Math.PI / 180; s += '<path d="M32 32L32 5.5A26.5 26.5 0 ' + (l > 2 ? 1 : 0) + ' 1 ' + (32 + 26.5 * Math.cos(a)).toFixed(2) + ' ' + (32 + 26.5 * Math.sin(a)).toFixed(2) + 'Z" fill="' + PVC[l] + '"/>'; }
    s += '<path d="M32 4V60M4 32H60" stroke="#1E2A4A" stroke-opacity=".35" stroke-width="1.5"/></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(s);
  }
  function pie(l, x, y, d) { return AL.mk.image(pieUri(l), x, y, d, d, { name: PVN[l] }); }
  const PVP = ['Découpe', 'Pliage', 'Soudure', 'Peinture', 'Montage', 'Contrôle', 'Emballage'];
  const PVO = [['Karim B.', 'avatarHomme1', [4, 3, 2, 0, 1, 3, 2]], ['Sophie L.', 'avatarFemme1', [3, 4, 0, 1, 3, 4, 2]], ['Julien M.', 'avatarHomme2', [2, 1, 4, 0, 2, 1, 3]], ['Nadia T.', 'avatarFemme2', [0, 2, 1, 4, 3, 2, 4]],
    ['Lucas R.', 'avatarHomme1', [1, 0, 3, 2, 4, 1, 3]], ['Emma D.', 'avatarFemme1', [3, 2, 0, 1, 2, 4, 4]], ['Hugo P.', 'avatarHomme2', [0, 1, 2, 2, 1, 0, 4]], ['Inès K.', 'avatarFemme2', [2, 3, 1, 0, 4, 3, 1]]];
  function tplPoly() {
    const parP = PVP.map(function (p, j) { return PVO.reduce(function (a, o) { return a + (o[2][j] >= 3 ? 1 : 0); }, 0); });
    const auto = parP.reduce(function (a, b) { return a + b; }, 0), risk = parP.filter(function (v) { return v < 3; }).length;
    const els = head2('polyIcone', 'Matrice de polyvalence', 'Compétences de l’équipe par poste', [['kbTaches', String(PVO.length), 'Opérateurs'], ['kbCible', String(PVP.length), 'Postes'], ['kbFait', Math.round(auto / (PVO.length * PVP.length) * 100) + ' %', 'Taux de polyvalence'], ['ddAlerte', String(risk), 'Postes à risque']]);
    const t = pnl(8, 236, 1500, 1030, 'Compétences', KB.navy, { ui: 'users' });
    const ccell = function (l) { return { els: function (x, y, w, h) { return [pie(l, x + (w - 54) / 2, y + (h - 54) / 2, 54)]; } }; };
    const op = function (o) { return { els: function (x, y, w, h) { return [I(o[1], x + 12, y + (h - 52) / 2, 52, 52), sh('text', x + 74, y, w - 80, h, { text: o[0], fs: 18, bold: true, color: KB.ink, align: 'left', valign: 'middle', pad: 0 })]; } }; };
    const rows = PVO.map(function (o) { const n = o[2].filter(function (l) { return l >= 3; }).length; return [op(o)].concat(o[2].map(ccell)).concat([chipCell(String(n), '#E4EEFC', '#1E4FB8')]); });
    rows.push(['Autonomes'].concat(parP.map(function (v) { return chipCell(String(v), v < 3 ? '#FCE2E2' : '#DDF3E3', v < 3 ? '#B91C1C' : '#17803A'); })).concat(['']));
    [].push.apply(t, tbl(22, 312, [262].concat(PVP.map(function () { return 150; })).concat([160]), 98, ['Opérateur'].concat(PVP).concat(['Postes tenus']), rows, { hh: 56, fs: 18, align: ['left'], total: true }));
    [].push.apply(els, grp(t));
    const lg = pnl(1524, 236, 408, 440, 'Niveaux', '#1F6FE5', { ui: 'info' });
    PVN.forEach(function (nm, l) { const y = 314 + l * 70; lg.push(pie(l, 1546, y, 50), TX(l + ' · ' + nm, 1612, y + 13, 300, 19, { bold: true, color: KB.ink, pad: 0 })); });
    [].push.apply(els, grp(lg));
    const pf = pnl(1524, 692, 408, 384, 'Plan de formation', '#F28C1A', { ui: 'calendar' });
    [['Soudure', 'Hugo P. : niveau 2 → 3', 'Janvier'], ['Peinture', 'Lucas R. : niveau 2 → 3', 'Janvier'], ['Peinture', 'Hugo P. : niveau 2 → 3', 'Février'], ['Soudure', 'Karim B. : niveau 2 → 3', 'Mars']].forEach(function (q, i) {
      const y = 772 + i * 72;
      pf.push(chipEl(q[0], 1544, y, '#FDE9D5', '#A85A00', { w: 116, fs: 15, h: 28 }), TX(q[2], 1820, y + 4, 92, 16, { color: KB.text, align: 'right', pad: 0 }), TX(q[1], 1544, y + 36, 360, 17, { color: KB.ink, pad: 0 }));
    });
    [].push.apply(els, grp(pf));
    [].push.apply(els, kbGoal(1524, 1092, 408, 174, '3 autonomes\npar poste en mars.', 22));
    els[0].h = 1284;
    return finish(els);
  }
  const PV_INS = { n0: function () { return [pie(0, 0, 0, 54)]; }, n1: function () { return [pie(1, 0, 0, 54)]; }, n2: function () { return [pie(2, 0, 0, 54)]; }, n3: function () { return [pie(3, 0, 0, 54)]; }, n4: function () { return [pie(4, 0, 0, 54)]; }, goal: goalIns(408) };

  /* ---------- Plan de chargement ---------- */
  const CHC = { A: ['Client A', '#DBEAFE', '#1F6FE5', 700, 'Beaune', '07:30'], B: ['Client B', '#DDF3E3', '#15803D', 650, 'Chalon-sur-Saône', '09:15'], C: ['Client C', '#FEF3C7', '#B45309', 720, 'Mâcon', '11:00'] };
  function palette(k, n, x, y) { const c = CHC[k]; return sh('rect', x, y, 120, 80, { text: k + n, fill: c[1], stroke: c[2], sw: 2.5, radius: 6, color: c[2], fs: 20, bold: true, pad: 0 }); }
  function tplChargement() {
    const seq = [], cnt = { C: 12, B: 10, A: 9 };
    ['C', 'B', 'A'].forEach(function (k) { for (let i = 1; i <= cnt[k]; i++) seq.push([k, i]); });
    const kg = seq.reduce(function (a, s) { return a + CHC[s[0]][3]; }, 0);
    const els = head2('chgIcone', 'Plan de chargement', 'Semi-remorque 13,60 m – 33 places palettes', [['kbTaches', String(seq.length), 'Palettes'], ['kbJauge', Math.round(seq.length / 33 * 100) + ' %', 'Plancher occupé'], ['kbCible', frn(kg / 1000) + ' t', 'Charge (24 t max.)'], ['kbFait', '3', 'Arrêts']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Véhicule', 'Semi-remorque bâchée 13,60 m'], ['Départ', 'Quai 4 – 06:30'], ['Sens de livraison', 'A puis B puis C'], ['Date', DATE]]));
    const v = pnl(8, 348, 1924, 650, 'Vue de dessus', KB.navy, { ui: 'truck' }), X = 330, Y = 466;
    v.push(sh('rect', 176, Y + 12, 144, 232, { fill: KB.navy, stroke: 'none', sw: 0, radius: 22 }), sh('rect', 184, Y + 34, 24, 188, { fill: '#93C5FD', stroke: 'none', sw: 0, radius: 6 }),
      sh('rect', 196, Y - 2, 18, 14, { fill: KB.navy, stroke: 'none', sw: 0, radius: 3 }), sh('rect', 196, Y + 244, 18, 14, { fill: KB.navy, stroke: 'none', sw: 0, radius: 3 }));
    [1020, 1150, 1280].forEach(function (ax) { v.push(sh('rect', X + ax - 26, Y - 12, 52, 12, { fill: '#374151', stroke: 'none', sw: 0, radius: 3 }), sh('rect', X + ax - 26, Y + 256, 52, 12, { fill: '#374151', stroke: 'none', sw: 0, radius: 3 })); });
    v.push(sh('rect', X, Y, 1368, 256, { fill: '#FFFFFF', stroke: KB.navy, sw: 4, radius: 6 }));
    seq.forEach(function (s, i) { const r = Math.floor(i / 3), k = i % 3; v.push(palette(s[0], s[1], X + 4 + r * 123, Y + 6 + k * 82)); });
    for (let i = seq.length; i < 33; i++) { const r = Math.floor(i / 3), k = i % 3; v.push(sh('rect', X + 4 + r * 123, Y + 6 + k * 82, 120, 80, { text: 'Vide', fill: '#F8FAFC', stroke: '#B9C3D1', sw: 2, dash: 'dashed', radius: 6, color: '#6B7280', fs: 16, pad: 0 })); }
    v.push(TX('Avant', 196, Y + 270, 120, 17, { bold: true, color: '#4B5563', align: 'center', pad: 0 }), TX('Portes', X + 1268, Y + 270, 100, 17, { bold: true, color: '#4B5563', align: 'right', pad: 0 }),
      L(X, Y + 296, X + 1368, Y + 296, { color: '#4B5563', width: 1.5, arrowStart: true, arrowEnd: true }), sh('text', X + 584, Y + 280, 200, 32, { text: '13,60 m', fill: '#FFFFFF', fs: 17, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }),
      L(X + 1392, Y, X + 1392, Y + 256, { color: '#4B5563', width: 1.5, arrowStart: true, arrowEnd: true }), sh('text', X + 1400, Y + 112, 120, 32, { text: '2,48 m', fs: 17, bold: true, color: KB.ink, align: 'left', valign: 'middle', pad: 0 }));
    let lx = 1400;
    ['A', 'B', 'C'].forEach(function (k) { const c = CHC[k], e = chipEl(c[0], lx, 362, c[1], c[2], { stroke: c[2], fs: 16, h: 32 }); v.push(e); lx += e.w + 10; });
    const rw = [];
    for (let r = 0; r < 11; r++) rw.push(seq.slice(r * 3, r * 3 + 3).reduce(function (a, s) { return a + CHC[s[0]][3]; }, 0));
    v.push(TX('Charge par rangée (kg)', 22, Y + 340, 290, 18, { bold: true, color: KB.ink, pad: 0 }));
    [].push.apply(v, bars(X + 4, Y + 340, 1353, 120, rw, 2400, function (w) { return w > 2100 ? '#F28C1A' : '#1F6FE5'; }, null, 0));
    rw.forEach(function (w, r) { v.push(sh('text', X + 4 + r * 123, Y + 460 - 120 * w / 2400 - 26, 123, 22, { text: frn(w, 0), fs: 15, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 })); });
    [].push.apply(els, grp(v));
    const o = pnl(8, 1014, 1100, 270, 'Ordre de chargement', '#1F6FE5', { ui: 'list' });
    [].push.apply(o, tbl(22, 1082, [80, 230, 260, 140, 160, 202], 36, ['Arrêt', 'Client', 'Ville', 'Palettes', 'Poids', 'Livraison'], ['A', 'B', 'C'].map(function (k, i) {
      const c = CHC[k]; return [String(i + 1), chipCell(c[0], c[1], c[2]), c[4], String(cnt[k]), frn(cnt[k] * c[3], 0) + ' kg', c[5]];
    }).concat([['', 'Total', '', String(seq.length), frn(kg, 0) + ' kg', '']]), { hh: 40, fs: 16, align: ['center', 'center', 'left', 'center', 'center', 'center'], total: true }));
    [].push.apply(els, grp(o));
    const k = pnl(1124, 1014, 808, 270, 'Contrôles avant départ', '#15803D', { ui: 'checkSquare' });
    [].push.apply(k, checks(1146, 1090, 380, ['Palettes filmées et étiquetées', 'Une sangle par rangée', 'Tapis anti-glisse'], '#15803D'));
    [].push.apply(k, checks(1530, 1090, 380, ['Charge par essieu vérifiée', 'Bâche fermée et plombée', 'Documents de transport'], '#15803D'));
    [].push.apply(els, grp(k));
    els[0].h = 1302;
    return finish(els);
  }
  const CH_INS = {
    palA: function () { kbUseFont(true); return finish([palette('A', '', 0, 0)]); },
    palB: function () { kbUseFont(true); return finish([palette('B', '', 0, 0)]); },
    palC: function () { kbUseFont(true); return finish([palette('C', '', 0, 0)]); },
    goal: goalIns()
  };

  /* ---------- Tournée de livraison ---------- */
  const TRD = [[1, 'Atelier Durand', 300, 780, '06:55', '07:15', 18, 4, 2, 'l'], [2, 'Garage du Centre', 400, 580, '07:35', '07:50', 16, 2, 1, 'l'], [3, 'Menuiserie Petit', 650, 530, '08:20', '08:45', 27, 6, 3, 't'],
    [4, 'Pharmacie Leroy', 830, 660, '09:05', '09:15', 14, 1, 0, 'r'], [5, 'Supérette du Lac', 800, 940, '09:45', '10:10', 22, 5, 4, 'r'], [6, 'Boulangerie Moulin', 520, 1070, '10:35', '10:50', 19, 3, 2, 'b']];
  function tplTournee() {
    const DX = 115, DY = 1000, back = 32, km = TRD.reduce(function (a, s) { return a + s[6]; }, back), liv = TRD.reduce(function (a, s) { return a + s[7]; }, 0), rep = TRD.reduce(function (a, s) { return a + s[8]; }, 0);
    const els = head2('tourIcone', 'Tournée de livraison', 'Milk run : arrêts, horaires et distances', [['kbTaches', String(TRD.length), 'Arrêts'], ['kbJauge', km + ' km', 'Distance'], ['kbCalendrier', '4 h 50', 'Durée'], ['kbFait', '95 %', 'Remplissage au départ']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Véhicule', 'Porteur 19 t avec hayon'], ['Chauffeur', 'M. Girard'], ['Départ', '06:30 – quai 2'], ['Date', DATE]]));
    const m = pnl(8, 348, 1100, 880, 'Itinéraire', KB.navy, { ui: 'route' });
    m.push(sh('rect', 22, 424, 1072, 790, { fill: '#F3F6FA', stroke: 'none', sw: 0, radius: 12 }));
    [[22, 594, 1072, 12], [22, 964, 1072, 12], [374, 424, 12, 790], [814, 424, 12, 790]].forEach(function (r) { m.push(sh('rect', r[0], r[1], r[2], r[3], { fill: '#E2E8F0', stroke: 'none', sw: 0, radius: 0 })); });
    const pts = [[DX + 35, DY]].concat(TRD.map(function (s) { return [s[2], s[3]]; })).concat([[DX + 35, DY]]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy), ux = dx / d, uy = dy / d, ta = i ? 30 : 40, tb = i === pts.length - 2 ? 40 : 32;
      m.push(L(a[0] + ux * ta, a[1] + uy * ta, b[0] - ux * tb, b[1] - uy * tb, Object.assign({ color: '#1F6FE5', width: 4, arrowEnd: true }, i === pts.length - 2 ? { style: 'dashed' } : {})));
    }
    m.push(sh('rect', DX, DY - 30, 70, 60, { fill: KB.navy, stroke: '#FFFFFF', sw: 3, radius: 10 }), PI('warehouse', DX + 17, DY - 18, 36, '#FFFFFF'), card(DX - 40, DY + 40, 150, 46), TX('Dépôt · 06:30', DX - 28, DY + 52, 130, 16, { bold: true, color: KB.ink, align: 'center', pad: 0 }));
    TRD.forEach(function (s) {
      const cx = s[9] === 'l' ? s[2] - 254 : s[9] === 'r' ? s[2] + 34 : s[2] - 110, cy = s[9] === 't' ? s[3] - 96 : s[9] === 'b' ? s[3] + 36 : s[3] - 30;
      m.push(dot(s[0], s[2], s[3], 54, '#DC2626'), card(cx, cy, 220, 60), TX(s[1], cx + 14, cy + 6, 196, 17, { bold: true, color: KB.ink, pad: 0 }), TX(s[4] + ' – ' + s[5], cx + 14, cy + 32, 196, 15, { color: KB.text, pad: 0 }));
    });
    [].push.apply(els, grp(m));
    const t = pnl(1124, 348, 808, 680, 'Feuille de route', '#1F6FE5', { ui: 'list' });
    [].push.apply(t, tbl(1138, 424, [50, 268, 100, 100, 80, 90, 92], 58, ['N°', 'Client', 'Arrivée', 'Départ', 'Km', 'Livr.', 'Rep.'], TRD.map(function (s) {
      return [String(s[0]), s[1], s[4], s[5], String(s[6]), String(s[7]), String(s[8])];
    }).concat([['', 'Retour au dépôt', '11:20', '', String(back), '', ''], ['', 'Total', '', '', String(km), String(liv), String(rep)]]), { hh: 46, fs: 16, align: ['center', 'left', 'center', 'center', 'center', 'center', 'center'], bold: [true], total: true }));
    t.push(TX('Livr. : palettes livrées · Rep. : palettes vides reprises', 1146, 968, 760, 16, { color: KB.text, pad: 0 }));
    [].push.apply(els, grp(t));
    [].push.apply(els, kbGoal(1124, 1044, 808, 184, 'Passer sous 140 km par tournée\nen regroupant les arrêts 4 et 5.', 24));
    els[0].h = 1246;
    return finish(els);
  }
  const TR_INS = {
    arret: function () { kbUseFont(true); return finish([dot(7, 27, 27, 54, '#DC2626')]); },
    depot: function () { kbUseFont(true); return finish(grp([sh('rect', 0, 0, 70, 60, { fill: KB.navy, stroke: '#FFFFFF', sw: 3, radius: 10 }), PI('warehouse', 17, 12, 36, '#FFFFFF')])); },
    goal: goalIns()
  };

  /* ---------- Classification ABC / XYZ ---------- */
  const ABCV = [[0, 0], [5, 42], [10, 62], [15, 73], [20, 80], [30, 88], [40, 92.5], [50, 95], [60, 96.8], [70, 98], [80, 98.9], [90, 99.6], [100, 100]];
  const ABCM = { A: [68, 92, 88], B: [104, 152, 116], C: [160, 364, 96] };
  const ABCP = { A: ['Kanban, flux tiré', 'Réappro. fréquent', 'Sur prévision'], B: ['Kanban', 'Point de commande', 'Stock de sécurité'], C: ['Recomplètement', 'Commande groupée', 'À la commande'] };
  const ABCC = [['#DDF3E3', '#17803A'], ['#FEF4D3', '#8A6500'], ['#FCE2E2', '#B91C1C']];
  function tplABC() {
    const tot = Object.keys(ABCM).reduce(function (a, k) { return a + ABCM[k].reduce(function (x, y) { return x + y; }, 0); }, 0);
    const els = head2('abcIcone', 'Classification ABC / XYZ', 'Valeur de consommation et régularité de la demande', [['kbTaches', frn(tot, 0), 'Références'], ['kbCible', '20 %', 'Des réf. = 80 % valeur'], ['kbJauge', '2,4 M€', 'Consommation annuelle'], ['ddAlerte', String(ABCM.C[2]), 'Références CZ']]);
    const g = pnl(8, 236, 1000, 792, 'Courbe ABC', KB.navy, { ui: 'trendUp' }), x0 = 110, y0 = 360, W = 840, H = 540;
    [[0, 20, '#FCE2E2', 'A', '#B91C1C'], [20, 50, '#FEF4D3', 'B', '#8A6500'], [50, 100, '#DDF3E3', 'C', '#17803A']].forEach(function (z) {
      g.push(sh('rect', x0 + W * z[0] / 100, y0, W * (z[1] - z[0]) / 100, H, { fill: z[2], stroke: 'none', sw: 0, radius: 0 }), sh('text', x0 + W * z[0] / 100, y0 + 10, W * (z[1] - z[0]) / 100, 44, { text: z[3], fs: 36, bold: true, color: z[4], align: 'center', valign: 'middle', pad: 0 }));
    });
    for (let i = 0; i <= 5; i++) { const y = y0 + H - H * i / 5; g.push(hl(x0, y, W, '#D5DCE5'), axT(i * 20 + ' %', x0 - 70, y - 11, 60), axT(i * 20 + ' %', x0 + W * i / 5 - 30, y0 + H + 12, 60, 'center')); }
    [[20, 80], [50, 95]].forEach(function (q) { const x = x0 + W * q[0] / 100, y = y0 + H - H * q[1] / 100; g.push(L(x0, y, x, y, { color: '#4B5563', width: 1.5, style: 'dashed' }), L(x, y, x, y0 + H, { color: '#4B5563', width: 1.5, style: 'dashed' }), chipEl(q[1] + ' %', x + 12, y + 8, '#FFFFFF', KB.navy, { stroke: KB.navy, fs: 15, h: 28 })); });
    g.push(P(ABCV.map(function (p) { return [x0 + W * p[0] / 100, y0 + H - H * p[1] / 100]; }), { color: KB.navy, width: 4 }));
    g.push(TX('Part de la valeur', x0 - 76, y0 - 40, 300, 16, { bold: true, color: '#4B5563', pad: 0 }), TX('Part des références', x0 + W - 300, y0 + H + 44, 300, 16, { bold: true, color: '#4B5563', align: 'right', pad: 0 }));
    [].push.apply(els, grp(g));
    const m = pnl(1024, 236, 908, 792, 'Matrice ABC × XYZ', '#7C3AED', { ui: 'grid' }), mx = 1150, cw = 256, chh = 196;
    [['X', 'Régulière'], ['Y', 'Variable'], ['Z', 'Erratique']].forEach(function (c, j) { m.push(sh('rect', mx + j * cw + 4, 314, cw - 8, 64, { text: c[0] + ' · ' + c[1], fill: '#EEF3F8', stroke: 'none', sw: 0, radius: 10, color: KB.navy, fs: 19, bold: true, pad: 0 })); });
    ['A', 'B', 'C'].forEach(function (r, i) {
      const y = 388 + i * chh;
      m.push(sh('rect', 1040, y + 4, 102, chh - 8, { text: r, fill: KB.navy, stroke: 'none', sw: 0, radius: 12, color: '#FFFFFF', fs: 36, bold: true, pad: 0 }));
      ABCM[r].forEach(function (n, j) {
        const c = ABCC[i + j <= 1 ? 0 : i + j === 2 ? 1 : 2], x = mx + j * cw;
        m.push(sh('rect', x + 4, y + 4, cw - 8, chh - 8, { fill: c[0], stroke: c[1], sw: 1.5, radius: 12 }), sh('text', x + 4, y + 30, cw - 8, 60, { text: String(n), fs: 40, bold: true, color: c[1], align: 'center', valign: 'middle', pad: 0 }),
          sh('text', x + 14, y + 104, cw - 28, 60, { text: ABCP[r][j], fs: 17, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }));
      });
    });
    [].push.apply(els, grp(m));
    const s = pnl(8, 1044, 1300, 274, 'Règles de gestion par classe', '#15803D', { ui: 'sliders' });
    [].push.apply(s, tbl(22, 1120, [120, 180, 170, 170, 300, 312], 50, ['Classe', 'Références', '% réf.', '% valeur', 'Inventaire tournant', 'Revue des paramètres'], [
      [chipCell('A', '#FCE2E2', '#B91C1C'), '248', '20 %', '80 %', 'Mensuel', 'Chaque mois'], [chipCell('B', '#FEF4D3', '#8A6500'), '372', '30 %', '15 %', 'Trimestriel', 'Chaque trimestre'], [chipCell('C', '#DDF3E3', '#17803A'), '620', '50 %', '5 %', 'Annuel', 'Chaque année']], { hh: 46, fs: 17, align: ['center', 'center', 'center', 'center', 'left', 'left'] }));
    [].push.apply(els, grp(s));
    [].push.apply(els, kbGoal(1324, 1044, 608, 274, 'Réduire de 15 % la valeur\ndu stock des classes B et C\nen 2027.', 24));
    els[0].h = 1336;
    return finish(els);
  }
  const ABC_INS = {
    classe: function () { kbUseFont(true); return finish([chipEl('A', 0, 0, '#FCE2E2', '#B91C1C', { w: 60, fs: 20, h: 36 })]); },
    goal: goalIns()
  };

  /* ---------- Matrice de Kraljic ---------- */
  const KRQ = [['Leviers', '#E4EEFC', '#1E4FB8', 'Mettre en concurrence : appels d’offres, volumes regroupés, négociation annuelle.'], ['Stratégiques', '#FCE2E2', '#B91C1C', 'Partenariat : contrats longs, double source, revues de performance.'],
    ['Simples', '#DDF3E3', '#17803A', 'Simplifier : catalogue, commandes groupées, carte achats.'], ['Critiques', '#FDE9D5', '#A85A00', 'Sécuriser : stock de sécurité, fournisseurs de secours.']];
  const KRD = [['Acier et tôles', 9, 7, 820], ['Composants électroniques', 8, 9, 640], ['Moteurs et réducteurs', 7, 6.5, 410], ['Transport routier', 8, 3, 380], ['Emballages carton', 6.5, 2, 210], ['Énergie', 7, 4.5, 300],
    ['Fournitures de bureau', 1.5, 1.5, 40], ['EPI', 3, 3, 60], ['Visserie standard', 3, 2, 90], ['Joints spécifiques', 3, 8, 70], ['Pièces de rechange', 4, 9.5, 150], ['Peinture technique', 4, 6.5, 110]];
  function krQ(imp, rk) { return imp >= 5.5 ? (rk < 5.5 ? 0 : 1) : (rk < 5.5 ? 2 : 3); }
  function tplKraljic() {
    const sp = KRD.reduce(function (a, d) { return a + d[3]; }, 0), nq = [0, 0, 0, 0], sq = [0, 0, 0, 0];
    KRD.forEach(function (d) { const q = krQ(d[1], d[2]); nq[q]++; sq[q] += d[3]; });
    const els = head2('kraIcone', 'Matrice de Kraljic', 'Segmenter les achats : impact et risque', [['kbTaches', String(KRD.length), 'Familles d’achat'], ['ddAlerte', String(nq[1]), 'Familles stratégiques'], ['kbJauge', frn(sp / 1000) + ' M€', 'Dépenses annuelles'], ['kbCible', String(nq[3]), 'Familles critiques']]);
    [].push.apply(els, infoStrip(8, 236, 1924, 96, [['Périmètre', 'Achats de production 2026'], ['Acheteur', 'B. Moulid'], ['Source', 'ERP – 12 derniers mois'], ['Date', DATE]]));
    const m = pnl(8, 348, 1100, 936, 'Portefeuille achats', KB.navy, { ui: 'grid' }), x0 = 110, y0 = 480, W = 960, H = 720;
    [].push.apply(m, quad(x0, y0, W, H, KRQ, 'Risque fournisseur →', 'Impact financier ↑'));
    KRD.forEach(function (d) {
      const q = KRQ[krQ(d[1], d[2])], s = Math.round(34 + Math.sqrt(d[3]) * 2), cx = x0 + W / 2 + (d[2] - 5.5) / 4.5 * (W / 2 - 70), cy = y0 + H / 2 - (d[1] - 5.5) / 4.5 * (H / 2 - 80);
      m.push(sh('ellipse', cx - s / 2, cy - s / 2, s, s, { fill: q[2], stroke: '#FFFFFF', sw: 3 }), sh('text', cx - 110, cy + s / 2 + 2, 220, 24, { text: d[0], fs: 15, bold: true, color: KB.ink, align: 'center', valign: 'middle', pad: 0 }));
    });
    m.push(TX('Taille du cercle : dépense annuelle', 32, 1250, 500, 15, { color: KB.text, pad: 0 }));
    [].push.apply(els, grp(m));
    const r = pnl(1124, 348, 808, 936, 'Stratégie par segment', '#15803D', { ui: 'target' });
    [1, 0, 3, 2].forEach(function (qi, i) {
      const q = KRQ[qi], y = 426 + i * 212;
      r.push(card(1140, y, 776, 196), sh('rect', 1140, y, 10, 196, { fill: q[2], stroke: 'none', sw: 0, radius: 5 }), TX(q[0], 1170, y + 18, 400, 23, { bold: true, color: q[2], pad: 0 }),
        chipEl(nq[qi] + ' familles', 1580, y + 16, q[1], q[2], { fs: 15, h: 30 }), chipEl(frn(sq[qi], 0) + ' k€', 1730, y + 16, '#FFFFFF', q[2], { stroke: q[2], fs: 15, h: 30 }),
        TX(q[3], 1170, y + 62, 720, 19, { color: KB.ink, pad: 0 }),
        TX(KRD.filter(function (d) { return krQ(d[1], d[2]) === qi; }).map(function (d) { return d[0]; }).join(' · '), 1170, y + 132, 720, 16, { color: KB.text, pad: 0 }));
    });
    [].push.apply(els, grp(r));
    els[0].h = 1302;
    return finish(els);
  }
  const KR_INS = {
    famille: function () { kbUseFont(true); return finish([sh('ellipse', 0, 0, 70, 70, { fill: '#B91C1C', stroke: '#FFFFFF', sw: 3 })]); },
    matrice: function () { kbUseFont(true); return finish(grp(quad(110, 80, 800, 600, KRQ, 'Risque fournisseur →', 'Impact financier ↑'))); },
    goal: goalIns()
  };

  tool('a3', { name: 'A3', full: 'Rapport A3', icon: 'navA3', example: 'Rebuts de l’emboutissage',
    desc: 'Contexte, état actuel, objectif, causes, contre-mesures, plan d’actions et suivi sur une seule page.',
    libCats: cats(['amelioration', 'production', 'picto']), inserts: A3_INS,
    side: [{ act: 'ins:section', ui: 'fileText', tip: 'Section' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplA3 });
  tool('pareto', { name: 'Pareto', full: 'Diagramme de Pareto', icon: 'navPareto', example: 'Défauts du contrôle final',
    desc: 'Causes classées par fréquence, courbe des cumuls, seuil des 80 % et classes A, B, C.',
    libCats: cats(['amelioration', 'production', 'picto']), inserts: PAR_INS,
    side: [{ act: 'ins:graphe', ui: 'barChart', tip: 'Graphique de Pareto' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplPareto });
  tool('smed', { name: 'SMED', full: 'SMED', icon: 'navSMED', example: 'Presse P12',
    desc: 'Opérations du changement de série, interne ou externe, avant / après et gains de production.',
    libCats: cats(['production', 'amelioration', 'picto']), inserts: SMED_INS,
    side: [{ act: 'ins:interne', ui: 'alert', tip: 'Opération interne' }, { act: 'ins:externe', ui: 'checkCircle', tip: 'Opération externe' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplSMED });
  tool('gaineffort', { name: 'Gain / effort', full: 'Matrice gain / effort', icon: 'navGainEffort', example: 'Idées de l’atelier',
    desc: 'Idées placées selon le gain et l’effort : gains rapides, grands projets, petites améliorations, à écarter.',
    libCats: cats(['amelioration', 'picto', 'acteurs']), inserts: GE_INS,
    side: [{ act: 'ins:idee', ui: 'bulb', tip: 'Idée' }, { act: 'ins:matrice', ui: 'grid', tip: 'Matrice' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplGainEffort });
  tool('gantt', { name: 'Gantt', full: 'Planning Gantt', icon: 'navGantt', example: 'Supermarché bord de ligne',
    desc: 'Phases, tâches, responsables, avancement, jalons et date du jour sur un calendrier hebdomadaire.',
    libCats: cats(['acteurs', 'amelioration', 'picto']), inserts: GT_INS,
    side: [{ act: 'ins:tache', ui: 'timeline', tip: 'Tâche' }, { act: 'ins:jalon', ui: 'diamond', tip: 'Jalon' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplGantt });
  tool('raci', { name: 'RACI', full: 'Matrice RACI', icon: 'navRACI', example: 'Supermarché bord de ligne',
    desc: 'Activités du projet et rôles : qui réalise, approuve, est consulté ou informé.',
    libCats: cats(['acteurs', 'amelioration', 'picto']), inserts: RC_INS,
    side: ['R', 'A', 'C', 'I'].map(function (k) { return { act: 'ins:' + k.toLowerCase(), letter: k, color: RCL[k][0], tip: RCL[k][2] }; }).concat([{ act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }]), template: tplRACI });
  tool('amdec', { name: 'AMDEC', full: 'AMDEC', icon: 'navAMDEC', example: 'Convoyeur de la ligne 2',
    desc: 'Modes de défaillance, effets et causes, cotation gravité × occurrence × détection, actions et IPR après.',
    libCats: cats(['production', 'amelioration', 'picto']), inserts: AM_INS,
    side: [{ act: 'ins:ipr', ui: 'gauge', tip: 'IPR' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplAMDEC });
  tool('polyvalence', { name: 'Polyvalence', full: 'Matrice de polyvalence', icon: 'navPoly', example: 'Équipe de l’atelier',
    desc: 'Niveau de chaque opérateur par poste, autonomes par poste, postes à risque et plan de formation.',
    libCats: cats(['acteurs', 'production', 'picto']), inserts: PV_INS,
    side: PVN.map(function (n, l) { return { act: 'ins:n' + l, letter: String(l), color: l ? PVC[l] : '#9AA8BC', tip: n }; }).concat([{ act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }]), template: tplPoly });
  tool('chargement', { name: 'Chargement', full: 'Plan de chargement', icon: 'navChargement', example: 'Semi-remorque – 3 clients',
    desc: 'Palettes placées dans la remorque selon l’ordre de livraison, charge par rangée et contrôles avant départ.',
    libCats: cats(['transport', 'logistique', 'picto']), inserts: CH_INS,
    side: [{ act: 'ins:palA', letter: 'A', color: '#1F6FE5', tip: 'Palette client A' }, { act: 'ins:palB', letter: 'B', color: '#15803D', tip: 'Palette client B' }, { act: 'ins:palC', letter: 'C', color: '#B45309', tip: 'Palette client C' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplChargement });
  tool('tournee', { name: 'Tournée', full: 'Tournée de livraison', icon: 'navTournee', example: 'Milk run du matin',
    desc: 'Itinéraire, arrêts, horaires, kilomètres, palettes livrées et reprises.',
    libCats: cats(['transport', 'logistique', 'sites', 'picto']), inserts: TR_INS,
    side: [{ act: 'ins:arret', ui: 'mapPin', tip: 'Arrêt' }, { act: 'ins:depot', ui: 'warehouse', tip: 'Dépôt' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplTournee });
  tool('abc', { name: 'ABC / XYZ', full: 'Classification ABC / XYZ', icon: 'navABC', example: 'Magasin de pièces',
    desc: 'Courbe ABC de la valeur consommée, matrice ABC × XYZ et règles de gestion des stocks par classe.',
    libCats: cats(['logistique', 'finance', 'picto']), inserts: ABC_INS,
    side: [{ act: 'ins:classe', ui: 'tag', tip: 'Classe' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplABC });
  tool('kraljic', { name: 'Kraljic', full: 'Matrice de Kraljic', icon: 'navKraljic', example: 'Achats de production',
    desc: 'Familles d’achat selon l’impact financier et le risque fournisseur, avec la stratégie de chaque segment.',
    libCats: cats(['finance', 'acteurs', 'picto']), inserts: KR_INS,
    side: [{ act: 'ins:famille', ui: 'ellipse', tip: 'Famille d’achat' }, { act: 'ins:matrice', ui: 'grid', tip: 'Matrice' }, { act: 'ins:goal', ui: 'trophy', tip: 'Objectif' }], template: tplKraljic });

  AL.TOOL_ORDER = ['libre', 'vsm', 'flux', 'sipoc', 'swot', 'pdca', 'a3', 'ishikawa', 'cinqp', 'qqoqccp', 'pareto', 'amdec', 'kanban', 'gantt', 'raci', 'gaineffort', 'cinqs', 'deroulement', 'troism', 'yamazumi', 'trs', 'smed', 'polyvalence', 'ddmrp', 'abc', 'kraljic', 'chargement', 'tournee', 'gemba', 'visuel', 'qse', 'risques', 'voc', 'spaghetti', 'plan', 'mindmap'];
  /* Nouveau tableau : tous les flux de tous les outils */
  AL.TOOL_ORDER.forEach(function (t) { (AL.TOOLS[t] && AL.TOOLS[t].flows || []).forEach(function (f) { if (AL.TOOLS.libre.flows.indexOf(f) < 0) AL.TOOLS.libre.flows.push(f); }); });
})(window.AL);
