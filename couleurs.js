/* Atelier BMH — Couleur des modèles 3D réalistes : la peinture (ou le tissu) du modèle est repérée par sa teinte,
   puis remplacée par la couleur choisie ; ombres, reflets, vitres, pneus et logos restent ceux du modèle. */
(function () {
  'use strict';
  const AL = window.AL = window.AL || {};
  /* espace OKLab : L clarté, a et b couleur (écarts proches de ceux que voit l'œil) */
  const LIN = new Float32Array(256), SRG = new Uint8ClampedArray(4097);
  for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  for (let i = 0; i <= 4096; i++) { const c = i / 4096; SRG[i] = Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); }
  const out = [0, 0, 0];
  function lab(r, g, b) {
    const R = LIN[r], G = LIN[g], B = LIN[b];
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    out[0] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s; out[1] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s; out[2] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return out;
  }
  const q8 = function (v) { return SRG[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096 + 0.5) | 0]; };
  function rgb(L, a, b, o) {
    const l = L + 0.3963377774 * a + 0.2158037573 * b, m = L - 0.1055613458 * a - 0.0638541728 * b, s = L - 0.0894841775 * a - 1.291485548 * b, l3 = l * l * l, m3 = m * m * m, s3 = s * s * s;
    o[0] = q8(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3); o[1] = q8(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3); o[2] = q8(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3);
  }
  const ss = function (a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dA = function (a, b) { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  /* Peinture de chaque modèle livré : k famille (h teinte vive, n clair, g gris, s foncé), h teinte, L clarté et C vivacité de référence ;
     tete : au-dessus de cette part de la hauteur, visage et cheveux protégés ; av : cabine protégée sur cette part de la longueur */
  const TAB = {
    'ph-arrosoir':{k:'n',L:0.673,C:0.004},'ph-bac-bleu':{k:'h',h:-1.66,L:0.403,C:0.18},'ph-banc-bois':{k:'h',h:0.61,L:0.361,C:0.065},
    'ph-banc-public':{k:'h',h:0.79,L:0.387,C:0.062},'ph-banquette':{k:'h',h:1.13,L:0.506,C:0.069},'ph-bistrot':{k:'h',h:0.96,L:0.61,C:0.103},
    'ph-bout':{k:'h',h:1.13,L:0.524,C:0.083},'ph-bouteille-gaz':{k:'h',h:0.44,L:0.445,C:0.105},'ph-buffet':{k:'s',L:0.271,C:0.041},
    'ph-bureau-metal':{k:'g',L:0.461,C:0.005},'ph-caisse-bois':{k:'h',h:0.96,L:0.456,C:0.074},'ph-caisse-outils':{k:'g',L:0.539,C:0.022},
    'ph-caisse':{k:'h',h:0.61,L:0.525,C:0.094},'ph-carton':{k:'h',h:1.48,L:0.647,C:0.065},'ph-chaise-capit':{k:'s',L:0.243,C:0.027},
    'ph-chaise-formation':{k:'s',L:0.286,C:0.046},'ph-chaise-jardin':{k:'n',L:0.784,C:0.005},'ph-chariot-atelier':{k:'g',L:0.416,C:0.03},'ph-clim':{k:'n',L:0.801,C:0.004},
    'ph-coffre-outils':{k:'h',h:0.44,L:0.477,C:0.138},'ph-coffret':{k:'g',L:0.532,C:0.023},'ph-compresseur':{k:'h',h:1.13,L:0.577,C:0.057},
    'ph-cuisiniere':{k:'n',L:0.872,C:0.006},'ph-desserte':{k:'h',h:2.53,L:0.5,C:0.059},'ph-diable':{k:'h',h:0.61,L:0.427,C:0.082},'ph-echelle':{k:'g',L:0.599,C:0.002},
    'ph-ecran-projection':{k:'n',L:0.91,C:0.003},'ph-escabeau':{k:'g',L:0.435,C:0.038},'ph-etag-tiroirs':{k:'h',h:1.13,L:0.633,C:0.08},
    'ph-etagere-metal':{k:'g',L:0.488,C:0.02},'ph-etagere':{k:'n',L:0.722,C:0.003},'ph-etau':{k:'g',L:0.496,C:0.019},'ph-extincteur':{k:'h',h:0.61,L:0.422,C:0.139},
    'ph-fauteuil-classique':{k:'n',L:0.691,C:0.004},'ph-fauteuil-cuir':{k:'s',L:0.213,C:0.009},'ph-fauteuil-roulant':{k:'g',L:0.529,C:0.02},
    'ph-fougere':{k:'h',h:2.01,L:0.451,C:0.082},'ph-fut-bleu':{k:'h',h:-1.83,L:0.462,C:0.129},'ph-fut-rouge':{k:'h',h:0.61,L:0.425,C:0.149},
    'ph-groupe':{k:'h',h:1.48,L:0.519,C:0.089},'ph-gueridon':{k:'h',h:0.61,L:0.267,C:0.061},'ph-jardiniere-2':{k:'s',L:0.305,C:0.024},
    'ph-jardiniere-3':{k:'s',L:0.309,C:0.023},'ph-jardiniere':{k:'s',L:0.293,C:0.022},'ph-jerrican':{k:'h',h:0.79,L:0.434,C:0.105},
    'ph-lampadaire-rue':{k:'s',L:0.255,C:0.003},'ph-lampe-archi':{k:'h',h:0.79,L:0.617,C:0.166},'ph-lit-fer':{k:'n',L:0.68,C:0.018},
    'ph-lounge':{k:'h',h:1.13,L:0.443,C:0.067},'ph-nain-jardin':{k:'h',h:2.18,L:0.704,C:0.179},'ph-oxy':{k:'h',h:0.44,L:0.415,C:0.087},
    'ph-perceuse':{k:'g',L:0.446,C:0.031},'ph-picnic':{k:'g',L:0.431,C:0.045},'ph-plante-grasse':{k:'n',L:0.824,C:0.014},'ph-plante1':{k:'h',h:0.96,L:0.582,C:0.094},
    'ph-plante2':{k:'h',h:0.85,d:0.3,L:0.597,C:0.096},'ph-pont-roulant':{k:'g',L:0.51,C:0.008},'ph-portable':{k:'n',L:0.794,C:0.017},
    'ph-pot-terre':{k:'h',h:0.79,L:0.539,C:0.067},'ph-poteau-inc':{k:'h',h:0.61,L:0.505,C:0.113},'ph-poubelles':{k:'g',L:0.49,C:0.014},'ph-pouf':{k:'s',L:0.284,C:0.016},
    'ph-projecteurs':{k:'h',h:1.48,L:0.637,C:0.118},'ph-pupitre':{k:'h',h:1.13,L:0.485,C:0.067},'ph-rayon-1':{k:'h',h:1.13,L:0.731,C:0.097},
    'ph-rayon-2':{k:'h',h:1.13,L:0.711,C:0.097},'ph-rayon-3':{k:'h',h:0.96,L:0.44,C:0.064},'ph-rideau':{k:'n',L:0.833,C:0.007},'ph-separateur':{k:'g',L:0.516,C:0.031},
    'ph-sofa-classique':{k:'g',L:0.419,C:0.043},'ph-sofa-cuir':{k:'s',L:0.175,C:0.019},'ph-sol-glissant':{k:'h',h:1.66,L:0.777,C:0.148},
    'ph-souche':{k:'g',L:0.449,C:0.041},'ph-suspension-indus':{k:'n',L:0.781,C:0.015},'ph-suspension':{k:'n',L:0.804,C:0.013},
    'ph-table-nappe':{k:'h',h:1.13,L:0.656,C:0.094},'ph-tableau-elec':{k:'g',L:0.641,C:0.002},'ph-tableau-pied':{k:'h',h:0.96,L:0.442,C:0.073},
    'ph-tabouret-bar':{k:'h',h:0.96,L:0.346,C:0.053},'ph-tabouret':{k:'h',h:0.61,L:0.298,C:0.061},'ph-tb-beton':{k:'h',h:1.13,L:0.578,C:0.081},
    'ph-tb-ronde':{k:'n',L:0.791,C:0.023},'r-agv':{k:'n',L:0.759,C:0.004},'r-agvfourche':{k:'n',L:0.835,C:0.005},'r-bac':{k:'h',h:-1.83,L:0.48,C:0.117},
    'r-benne-orange':{k:'h',h:0.79,L:0.608,C:0.159},'r-chariot':{k:'h',h:1.31,L:0.649,C:0.129},'r-chariot5':{k:'h',h:0.26,L:0.494,C:0.122},
    'r-cobot':{k:'n',L:0.75,C:0.002},'r-diable':{k:'h',h:0.44,L:0.512,C:0.181},'r-fourgon':{k:'n',L:0.848,C:0.002},'r-gerbeur':{k:'h',h:0.79,L:0.695,C:0.175},
    'r-palette':{k:'h',h:1.13,L:0.601,C:0.071},'r-personne-vert':{k:'h',h:2.36,L:0.669,C:0.174},'r-piscine':{k:'h',h:1.13,L:0.569,C:0.066},
    'r-piscinebois':{k:'h',h:1.31,L:0.567,C:0.077},'r-plateau':{k:'h',h:-1.83,L:0.51,C:0.103},'r-porteur':{k:'n',L:0.915,C:0.004},
    'r-portique':{k:'h',h:1.31,L:0.723,C:0.146},'r-portiqueroul':{k:'h',h:1.31,L:0.678,C:0.138},'r-preparateur':{k:'h',h:0.96,L:0.639,C:0.152},
    'r-priselat':{k:'h',h:1.48,L:0.772,C:0.146},'r-remorque':{k:'h',h:-1.83,L:0.453,C:0.151},'r-retract':{k:'h',h:1.48,L:0.794,C:0.16},'r-robot':{k:'n',L:0.72,C:0.01},
    'r-semi':{k:'n',L:0.734,C:0.009,av:0.165},'r-spa':{k:'n',L:0.803,C:0.012},'r-suv-rouge':{k:'h',h:0.26,L:0.431,C:0.153},'r-tpelec':{k:'h',h:0.96,L:0.683,C:0.159},
    'r-tracteur':{k:'h',h:-1.66,L:0.358,C:0.061},'r-transpalette':{k:'h',h:0.44,L:0.461,C:0.171},'r-voiture-rouge':{k:'h',h:0.44,L:0.472,C:0.124},
    'rb-agent-securite':{k:'s',L:0.264,C:0.004},'rb-agente-securite':{k:'s',L:0.209,C:0.002},'rb-animateur':{k:'s',tete:0.87,L:0.266,C:0.013},
    'rb-animatrice':{k:'s',tete:0.87,L:0.2,C:0.004},'rb-artisan':{k:'n',L:0.703,C:0.022},'rb-auditrice':{k:'h',h:0.38,d:0.25,lx:0.55,tete:0.85,L:0.316,C:0.061},
    'rb-bureau-f-tailleur':{k:'s',tete:0.82,L:0.2,C:0.004},'rb-bureau-h-costume':{k:'s',tete:0.82,L:0.225,C:0.007},'rb-cadre-debout':{k:'s',tete:0.87,L:0.224,C:0.007},
    'rb-f-bureau':{k:'h',h:0.26,L:0.613,C:0.106},'rb-f-marche':{k:'h',h:-0.61,L:0.438,C:0.127},'rb-f-telephone':{k:'s',tete:0.85,L:0.223,C:0.009},
    'rb-h-capuche-marche':{k:'s',tete:0.85,L:0.272,C:0.017},'rb-h-chemise-marche':{k:'n',L:0.886,C:0},'rb-h-keffieh':{k:'n',L:0.814,C:0.007},
    'rb-h-lecture':{k:'g',tete:0.86,L:0.5,C:0.02},'rb-h-qamis':{k:'n',L:0.789,C:0.02},'rb-h-senior':{k:'s',tete:0.86,L:0.308,C:0.01},
    'rb-h-survetement-bureau':{k:'h',h:0.44,L:0.375,C:0.104},'rb-h-telephone':{k:'h',h:-1.83,L:0.301,C:0.111},'rb-h-tshirt-noir':{k:'s',tete:0.83,L:0.29,C:0.013},
    'rb-infirmiere':{k:'n',L:0.833,C:0.009},'rb-livreur':{k:'h',h:0.5,d:0.2,tete:0.86,L:0.405,C:0.122},'rb-op-accroupi':{k:'h',h:-1.83,L:0.356,C:0.101},
    'rb-op-casque-jaune-f-orange':{k:'h',h:-1.83,L:0.346,C:0.099},'rb-op-casque-jaune-f-vert':{k:'h',h:-1.83,L:0.346,C:0.099},
    'rb-op-casque-jaune-f':{k:'h',h:-1.83,L:0.346,C:0.099},'rb-op-combinaison':{k:'h',h:-1.83,L:0.356,C:0.101},'rb-op-controle-orange':{k:'h',h:-1.83,L:0.347,C:0.099},
    'rb-op-controle-vert':{k:'h',h:-1.83,L:0.347,C:0.099},'rb-op-controle':{k:'h',h:-1.83,L:0.347,C:0.1},'rb-op-gilet-orange-jaune':{k:'h',h:-1.83,L:0.414,C:0.096},
    'rb-op-gilet-orange-vert':{k:'h',h:-1.83,L:0.413,C:0.096},'rb-op-gilet-orange':{k:'h',h:-1.83,L:0.413,C:0.096},'rb-op-marche':{k:'h',h:-1.83,L:0.353,C:0.096},
    'rb-op-outils':{k:'g',L:0.539,C:0.033},'rb-op-poste-f':{k:'h',h:-1.83,L:0.346,C:0.1},'rb-op-poste-m':{k:'h',h:-1.83,L:0.346,C:0.082},
    'rb-op-salopette':{k:'h',h:-1.83,L:0.369,C:0.106},'rb-responsable-chaise':{k:'s',L:0.271,C:0.01},'rb-voilee-assise':{k:'s',L:0.193,C:0.001},
    'rb-voilee-debout':{k:'h',h:1.6,d:0.3,tete:0.8,L:0.463,C:0.057},'rb-voilee-marche':{k:'h',h:1.6,d:0.3,tete:0.8,L:0.463,C:0.057},
    'rb-voilee-noir':{k:'s',L:0.193,C:0.001},'tv-entrepot':{k:'n',L:0.837,C:0.004}
  };
  /* variantes d'un même modèle : repeintes à partir de celle dont la peinture se sépare le mieux du reste */
  const BASE = {'r-benne-bleu':'r-benne-orange','r-benne-gris':'r-benne-orange','r-benne-jaune':'r-benne-orange','r-benne-rouge':'r-benne-orange','r-benne':'r-benne-orange','r-personne-jaune':'r-personne-vert','r-personne':'r-personne-vert','r-suv-beige':'r-suv-rouge','r-suv-bleu':'r-suv-rouge','r-suv-gris':'r-suv-rouge','r-suv-noir':'r-suv-rouge','r-suv':'r-suv-rouge','r-voiture-blanc':'r-voiture-rouge','r-voiture-bleu':'r-voiture-rouge','r-voiture-noir':'r-voiture-rouge','r-voiture-vert':'r-voiture-rouge','r-voiture':'r-voiture-rouge'};
  AL.couleurOk = function (c) { return /^#[0-9a-f]{6}$/i.test(c || ''); };
  AL.fichierPeint = function (f) { const b = BASE[String(f).replace(/\.glb$/, '')]; return b ? b + '.glb' : f; };
  AL.peintureDe = function (f) { return TAB[String(f).replace(/\.glb$/, '')] || null; };

  /* ---------- Plan 2D : vue de dessus repeinte de la même façon ---------- */
  const DESSUS = new Map(), VUES = {};
  AL.vueDessus = function (f, url) { VUES[f] = url; };
  AL.dessusPeint = function (f, url, hex) {
    if (!AL.couleurOk(hex)) return url;
    const f2 = AL.fichierPeint(f), src = VUES[f2] || url, P0 = AL.peintureDe(f2), key = f2 + '|' + hex.toLowerCase(), c0 = DESSUS.get(key);
    if (c0) return c0.u || url;
    const q = { u: '' }; if (DESSUS.size > 150) DESSUS.delete(DESSUS.keys().next().value); DESSUS.set(key, q);
    const im = new Image();
    im.onload = function () {
      try {
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height), S = [];
        for (let i = 0; i < d.data.length; i += 4 * 7) if (d.data[i + 3] > 200) S.push(d.data[i], d.data[i + 1], d.data[i + 2], 1);
        const P = P0 ? AL.peintureRef(S, Object.assign({}, P0)) : AL.peinture(S); if (!P) return;
        let garde = null;
        if (P.tete) { const g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const y = g.getContext('2d'); y.beginPath(); y.ellipse(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.2, Math.min(c.width, c.height) * 0.26, 0, 0, 6.3); y.fill(); garde = y.getImageData(0, 0, c.width, c.height).data; }
        if (P.av) { const g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const y = g.getContext('2d'); y.fillRect(0, 0, c.width * P.av, c.height); garde = y.getImageData(0, 0, c.width, c.height).data; }
        AL.peindre(d.data, P, hex, garde); x.putImageData(d, 0, 0); q.u = c.toDataURL('image/webp', 0.9);
      } catch (e) { return; }
      if (AL.R && AL.R.clearCache) AL.R.clearCache();
      if (AL.E && AL.E.board && AL.E.queueRender) AL.E.queueRender();
    };
    im.src = src;
    return url;
  };

  /* Peinture d'un modèle, à partir de points pris sur ses surfaces [r, g, b, aire, …] :
     teinte vive la plus présente (h), sinon gris-blanc clair (n), sinon foncé (s) */
  AL.peinture = function (S) {
    const N = 36, H = new Float64Array(N); let tot = 0, clair = 0, moyen = 0, fonce = 0;
    for (let i = 0; i < S.length; i += 4) {
      const v = lab(S[i], S[i + 1], S[i + 2]), C = Math.hypot(v[1], v[2]), w = S[i + 3]; tot += w;
      if (C > 0.055 && v[0] > 0.18) H[Math.floor((Math.atan2(v[2], v[1]) + Math.PI) / (2 * Math.PI) * N) % N] += w * Math.min(1, C / 0.12);
      else if (v[0] > 0.68) clair += w; else if (v[0] > 0.38) moyen += w; else fonce += w;
    }
    if (!tot) return null;
    let bi = 0, bv = -1; for (let i = 0; i < N; i++) { const v = H[i] + H[(i + 1) % N] + H[(i + N - 1) % N]; if (v > bv) { bv = v; bi = i; } }
    const part = [bv / tot, clair / tot, moyen / tot, fonce / tot].map(function (x) { return Math.round(x * 100); });
    const h = (bi + 0.5) / N * 2 * Math.PI - Math.PI;
    const k = part[0] >= 14 ? 'h' : part[1] >= 18 ? 'n' : part[0] >= 7 ? 'h' : part[2] >= part[3] ? 'g' : 's';
    return AL.peintureRef(S, { k: k, h: h, part: part });
  };
  /* poids d'une couleur dans la peinture P : 1 dedans, 0 dehors, dégradé au bord */
  function poids(P, L, C, h) {
    if (P.k === 'h') return ss(0.028, 0.06, C) * (1 - ss(P.d || 0.42, (P.d || 0.42) + 0.22, dA(h, P.h))) * (P.lx ? 1 - ss(P.lx, P.lx + 0.08, L) : 1);
    const c = 1 - ss(P.c || 0.045, P.c ? P.c + 0.012 : 0.08, C);
    if (P.k === 'n') return c * ss(P.lo || 0.56, (P.lo || 0.56) + 0.1, L);
    if (P.k === 'g') return c * ss(0.3, 0.38, L) * (1 - ss(0.82, 0.92, L));
    return c * (1 - ss(P.hi || 0.42, (P.hi || 0.42) + 0.1, L));
  }
  AL.peintureRef = function (S, P) {
    let w0 = 0, L0 = 0, C0 = 0;
    for (let i = 0; i < S.length; i += 4) { const v = lab(S[i], S[i + 1], S[i + 2]), C = Math.hypot(v[1], v[2]), w = S[i + 3] * poids(P, v[0], C, Math.atan2(v[2], v[1])); w0 += w; L0 += w * v[0]; C0 += w * C; }
    P.L = w0 ? Math.round(L0 / w0 * 1000) / 1000 : 0.6; P.C = w0 ? Math.round(C0 / w0 * 1000) / 1000 : 0.1; if (P.h != null) P.h = Math.round(P.h * 100) / 100;
    return P;
  };
  /* pixels (rgba) repeints à la couleur hex : la clarté suit les ombres du modèle */
  AL.peindre = function (d, P, hex, garde) {
    const n = parseInt(hex.slice(1), 16), t = lab(n >> 16, (n >> 8) & 255, n & 255), Lt = t[0], at = t[1], bt = t[2], o = [0, 0, 0], memo = new Map();
    /* couleur très claire ou très foncée : relief un peu resserré pour ne pas brûler ni boucher */
    const k = 0.9 - 0.25 * ss(0.8, 1, Lt) - 0.2 * (1 - ss(0.15, 0.35, Lt));
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3] || (garde && garde[i + 3] > 127)) continue;   /* garde : zone protégée (visage, cheveux) */
      const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; let r = memo.get(key);
      if (r === undefined) {
        const v = lab(d[i], d[i + 1], d[i + 2]), L = v[0], C = Math.hypot(v[1], v[2]), w = poids(P, L, C, Math.atan2(v[2], v[1]));
        if (w < 0.004) r = -1;
        else {
          const q = Math.max(0.02, Math.min(0.995, Lt + (L - P.L) * k)), f = (P.k === 'h' ? Math.max(0.35, Math.min(1.15, C / Math.max(0.02, P.C))) : 1) * (1 - ss(0.9, 1, q) * 0.7) * Math.min(1, q / Math.max(0.05, Lt) * 0.35 + 0.65);
          rgb(q, at * f, bt * f, o);
          r = (Math.round(d[i] + (o[0] - d[i]) * w) << 16) | (Math.round(d[i + 1] + (o[1] - d[i + 1]) * w) << 8) | Math.round(d[i + 2] + (o[2] - d[i + 2]) * w);
        }
        if (memo.size < 400000) memo.set(key, r);
      }
      if (r >= 0) { d[i] = r >> 16; d[i + 1] = (r >> 8) & 255; d[i + 2] = r & 255; }
    }
    return d;
  };

  /* ---------- Vue 3D (three.js) ---------- */
  function image(tex, max) {
    const im = tex && tex.image; if (!im || !(im.width > 0)) return null;
    const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const x = c.getContext('2d', { willReadFrequently: true });
    try { x.drawImage(im, 0, 0, c.width, c.height); return { c: c, x: x, d: x.getImageData(0, 0, c.width, c.height) }; } catch (e) { return null; }
  }
  function mats(m) { return Array.isArray(m) ? m : [m]; }
  const hexOf = function (c) { const h = c.getHex(); return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; };
  /* couleurs vues sur les surfaces du modèle : un point par triangle, pesé par son aire */
  AL.pointsModele = function (root) {
    const T = window.THREE, S = [], imgs = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry.attributes.position) return;
      const g = o.geometry, P = g.attributes.position, uv = g.attributes.uv, ix = g.index, n = (ix ? ix.count : P.count) / 3, st = Math.max(1, Math.floor(n / 9000)), ml = mats(o.material);
      const grp = g.groups && g.groups.length && ml.length > 1 ? g.groups : [{ start: 0, count: n * 3, materialIndex: 0 }];
      grp.forEach(function (q) {
        const m = ml[q.materialIndex] || ml[0]; if (!m || (m.transparent && m.opacity < 0.7)) return;
        let im = null; if (m.map) { if (!imgs.has(m.map)) imgs.set(m.map, image(m.map, 256)); im = imgs.get(m.map); }
        const cf = m.color ? hexOf(m.color) : [255, 255, 255];
        for (let t = q.start / 3; t < (q.start + q.count) / 3; t += st) {
          const i0 = ix ? ix.getX(t * 3) : t * 3, i1 = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, i2 = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
          a.fromBufferAttribute(P, i0).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, i1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(P, i2).applyMatrix4(o.matrixWorld);
          const w = b.sub(a).cross(c.sub(a)).length(); if (!(w > 0)) continue;
          let r = 255, v = 255, u = 255;
          if (im && uv) {
            let x = (uv.getX(i0) + uv.getX(i1) + uv.getX(i2)) / 3, y = (uv.getY(i0) + uv.getY(i1) + uv.getY(i2)) / 3; x -= Math.floor(x); y -= Math.floor(y);
            const W = im.c.width, H = im.c.height, k = (Math.min(H - 1, Math.floor(y * H)) * W + Math.min(W - 1, Math.floor(x * W))) * 4; r = im.d.data[k]; v = im.d.data[k + 1]; u = im.d.data[k + 2];
          }
          S.push(Math.round(r * cf[0] / 255), Math.round(v * cf[1] / 255), Math.round(u * cf[2] / 255), w);
        }
      });
    });
    return S;
  };
  /* personnes : le visage et les cheveux (haut du modèle) gardent leurs couleurs ; zone de la texture qu'ils occupent */
  function teteMasque(root, mat, W, H, part, avant) {
    const T = window.THREE, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), v = new T.Vector3(), bx = new T.Box3().setFromObject(root), y0 = bx.min.y + (bx.max.y - bx.min.y) * (part || 9), x1 = bx.min.x + (bx.max.x - bx.min.x) * (avant || -1);
    x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = 2;
    root.traverse(function (o) {
      if (!o.isMesh || mats(o.material).indexOf(mat) < 0 || !o.geometry.attributes.uv) return;
      const g = o.geometry, P = g.attributes.position, uv = g.attributes.uv, ix = g.index, n = (ix ? ix.count : P.count) / 3;
      for (let t = 0; t < n; t++) {
        const k = [0, 1, 2].map(function (q) { return ix ? ix.getX(t * 3 + q) : t * 3 + q; });
        if (!k.every(function (q) { v.fromBufferAttribute(P, q).applyMatrix4(o.matrixWorld); return v.y >= y0 || v.x <= x1; })) continue;
        /* texture répétée : coordonnées ramenées dans l'image */
        const U = k.map(function (q) { return uv.getX(q); }), V = k.map(function (q) { return uv.getY(q); }), du = Math.floor(Math.min(U[0], U[1], U[2]) + 1e-4), dv = Math.floor(Math.min(V[0], V[1], V[2]) + 1e-4);
        x.beginPath(); x.moveTo((U[0] - du) * W, (V[0] - dv) * H); x.lineTo((U[1] - du) * W, (V[1] - dv) * H); x.lineTo((U[2] - du) * W, (V[2] - dv) * H); x.closePath(); x.fill(); x.stroke();
      }
    });
    return x.getImageData(0, 0, W, H).data;
  }
  /* matières du modèle repeintes (original → copie) ; les originaux ne changent pas */
  AL.teinteMat = function (root, P, hex) {
    const T = window.THREE, out = new Map(); root.updateMatrixWorld(true);
    root.traverse(function (o) {
      if (!o.isMesh) return;
      mats(o.material).forEach(function (m) {
        if (!m || out.has(m) || (m.transparent && m.opacity < 0.7)) return;
        const im = m.map ? image(m.map, 1024) : null, cf = m.color ? hexOf(m.color) : [255, 255, 255], c = m.clone();
        if (im) {
          const blanc = cf[0] > 250 && cf[1] > 250 && cf[2] > 250, d = im.d.data;
          if (!blanc) { for (let i = 0; i < d.length; i += 4) { d[i] = d[i] * cf[0] / 255; d[i + 1] = d[i + 1] * cf[1] / 255; d[i + 2] = d[i + 2] * cf[2] / 255; } c.color.setHex(0xFFFFFF); }
          AL.peindre(d, P, hex, P.tete || P.av ? teteMasque(root, m, im.c.width, im.c.height, P.tete, P.av) : null); im.x.putImageData(im.d, 0, 0);
          const t = new T.CanvasTexture(im.c); ['wrapS', 'wrapT', 'flipY', 'colorSpace', 'magFilter', 'minFilter', 'anisotropy', 'channel'].forEach(function (k) { if (m.map[k] != null) t[k] = m.map[k]; });
          t.offset.copy(m.map.offset); t.repeat.copy(m.map.repeat); t.rotation = m.map.rotation; t.center.copy(m.map.center); t.needsUpdate = true; c.map = t;
        } else {
          const d = new Uint8ClampedArray([cf[0], cf[1], cf[2], 255]); AL.peindre(d, P, hex); c.color.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, T.SRGBColorSpace);
        }
        out.set(m, c);
      });
    });
    return out;
  };
})();
