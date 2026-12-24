/* Atelier BMH — palette, icônes de l'interface, pictogrammes et symboles couleur
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles */
window.AL = window.AL || {};
(function (AL) {
  'use strict';

  /* ---------- Palette imposée (+ teintes claires dérivées) ---------- */
  const C = AL.C = {
    Y: '#FBBF24', R: '#DC2626', G: '#15803D', B: '#0F4C81', K: '#1F2937', W: '#FFFFFF',
    BL: '#DBE4EC', BM: '#87A6C0', YL: '#FEF2D3', YM: '#FDDF92', RL: '#FADEDE', RM: '#EE9393',
    GL: '#DCECE2', GM: '#8AC09E', KL: '#EDEEEF', KM: '#B3B6BB', K2: '#636A73',
    BD: '#0B3A63', GD: '#0F5C2C', RD: '#A61D1D', YD: '#D39A12'
  };
  function lum(hex) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return 1;
    const v = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  AL.fgOn = function (c) { return lum(c) > 0.6 ? C.K : C.W; };   // texte posé SUR la couleur
  AL.ink = function (c) { return lum(c) > 0.6 ? C.K : c; };      // texte de cette couleur sur fond blanc

  /* ---------- Icônes au trait (interface + pictogrammes) ---------- */
  const UI = {
    // interface
    select: '<path d="M5 3.5l13 7.2-5.6 1.6-2.4 5.4z"/><path d="M12.6 12.4l4.6 4.6"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 013 0V11"/><path d="M11 10.5V4a1.5 1.5 0 013 0v6.5"/><path d="M14 10.5V5.5a1.5 1.5 0 013 0V14"/><path d="M8 13l-1.6-1.8a1.6 1.6 0 00-2.4 2.1L7.5 18a6 6 0 005 3h.5a5 5 0 005-5v-4"/>',
    text: '<path d="M5 7V4h14v3"/><path d="M12 4v16"/><path d="M9 20h6"/>',
    note: '<path d="M5 4h14v10l-6 6H5z"/><path d="M13 20v-6h6"/>',
    shapes: '<rect x="3" y="13" width="8" height="8" rx="1"/><circle cx="17" cy="7" r="4"/><path d="M13.5 21l3.5-7 3.5 7z"/>',
    smartart: '<rect x="8.5" y="3" width="7" height="5" rx="1"/><rect x="2.5" y="16" width="7" height="5" rx="1"/><rect x="14.5" y="16" width="7" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
    roundrect: '<rect x="3" y="6" width="18" height="12" rx="6"/>',
    ellipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
    diamond: '<path d="M12 3l9 9-9 9-9-9z"/>',
    triangle: '<path d="M12 4l9 16H3z"/>',
    hexagon: '<path d="M7 4h10l5 8-5 8H7l-5-8z"/>',
    parallelogram: '<path d="M7 6h14l-4 12H3z"/>',
    arrowR: '<path d="M3 9h11V5l7 7-7 7v-4H3z"/>',
    card: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 10.5h10M7 14h6"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    badge: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9l2-1.5V16"/>',
    databox: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M4 9h16M4 15h16"/>',
    line: '<path d="M5 19L19 5"/>',
    arrow: '<path d="M5 19L19 5"/><path d="M10 5h9v9"/>',
    elbow: '<path d="M4 19h7V7h8"/><path d="M15.5 3.5L19 7l-3.5 3.5"/>',
    curve: '<path d="M4 19c0-9 6-13 14-13"/><path d="M14.5 2.5L18 6l-3.5 3.5"/>',
    double: '<path d="M6 18L18 6"/><path d="M11 6h7v7"/><path d="M13 18H6v-7"/>',
    frame: '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>',
    library: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><circle cx="17.5" cy="17.5" r="3.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    template: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    grid: '<path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
    send: '<path d="M21 3L10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 007 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/>',
    webSearch: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M3 10.5h15M10.5 3c1.9 2 2.9 4.5 2.9 7.5s-1 5.5-2.9 7.5c-1.9-2-2.9-4.5-2.9-7.5s1-5.5 2.9-7.5z"/><path d="M16.2 16.2L21 21" stroke-width="2.4"/>',
    chevronLeft: '<path d="M15 18l-6-6 6-6"/>',
    grassZone: '<path d="M4 18L6 6l9-2 5 8-5 6z" stroke-dasharray="3 2"/><path d="M9 15v-2.5M11.5 15v-4M14 15v-2.5"/>',
    navBack: '<path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/>',
    navFwd: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    logout: '<path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
    extLink: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
    history: '<path d="M3 12a9 9 0 103-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    folder: '<path d="M3 6a1 1 0 011-1h5l2 2h9a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    alignL: '<path d="M4 3v18"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="8" height="4" rx="1"/>',
    alignCH: '<path d="M12 3v18"/><rect x="5" y="6" width="14" height="4" rx="1"/><rect x="7" y="14" width="10" height="4" rx="1"/>',
    alignR: '<path d="M20 3v18"/><rect x="5" y="6" width="12" height="4" rx="1"/><rect x="9" y="14" width="8" height="4" rx="1"/>',
    alignT: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="12" rx="1"/><rect x="14" y="7" width="4" height="8" rx="1"/>',
    alignCV: '<path d="M3 12h18"/><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="7" width="4" height="10" rx="1"/>',
    alignB: '<path d="M3 20h18"/><rect x="6" y="5" width="4" height="12" rx="1"/><rect x="14" y="9" width="4" height="8" rx="1"/>',
    distH: '<path d="M4 3v18M20 3v18"/><rect x="9" y="7" width="6" height="10" rx="1"/>',
    distV: '<path d="M3 4h18M3 20h18"/><rect x="7" y="9" width="10" height="6" rx="1"/>',
    group: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 3"/><rect x="7" y="7" width="5" height="5" rx="1"/><rect x="12" y="12" width="5" height="5" rx="1"/>',
    ungroup: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
    roof: '<path d="M2 12 12 4l10 8"/><path d="M5 10.5V20h14v-9.5"/><path d="M9 20v-5h6v5"/>',
    front: '<rect x="9" y="9" width="11" height="11" rx="1.5" fill="currentColor" fill-opacity=".25"/><path d="M15 9V4H4v11h5"/>',
    back: '<rect x="4" y="4" width="11" height="11" rx="1.5" fill="currentColor" fill-opacity=".25"/><path d="M9 15v5h11V9h-5"/>',
    process: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18M7 13h10M7 16.5h6"/>',
    stock: '<path d="M12 4l9 16H3z"/><path d="M12 10v6"/>',
    actor: '<path d="M3 20V9l5.5 4V9l5.5 4V9l7 4v7z"/>',
    timeline: '<path d="M3 8h5v8h5V8h5v8h3"/>',
    legend: '<path d="M4 7h7M4 12h7M4 17h7"/><path d="M14 7h6M14 12h6M14 17h6" stroke-dasharray="2 2.2"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    heart: '<path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/>',
    message: '<path d="M20.5 11.6c0 4.4-3.8 7.9-8.5 7.9-1.4 0-2.7-.3-3.9-.8L3.5 20l1.4-3.7c-.9-1.3-1.4-2.9-1.4-4.7 0-4.4 3.8-7.9 8.5-7.9s8.5 3.5 8.5 7.9z"/>',
    paperclip: '<path d="M20.5 11.5l-8.3 8.3a5 5 0 0 1-7.1-7.1l8.7-8.7a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/>',
    news: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 8.5h6M7 12h10M7 15.5h10"/><path d="M15.5 8.5h1.5"/>',
    menuAdd: '<path d="M4 6h16M4 12h9M4 18h9"/><path d="M18 14v6M15 17h6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    image2: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15l3-3 2 2 3-4 2 5"/>',
    vector: '<path d="M4 18L12 5l8 13z"/><circle cx="12" cy="5" r="1.6"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="18" r="1.6"/>',
    pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M9 13h6M9 17h4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    // pictogrammes
    car: '<path d="M5 17H3v-4l2-5a2 2 0 012-1.5h10A2 2 0 0119 8l2 5v4h-2"/><path d="M3 13h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/>',
    carElec: '<path d="M5 17H3v-4l2-5a2 2 0 012-1.5h10A2 2 0 0119 8l2 5v4h-2"/><path d="M3 13h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M12.5 7.5L11 10h2.5L12 12.5"/>',
    carPlus: '<path d="M5 18H3v-4l2-5a2 2 0 012-1.5h6"/><path d="M3 14h13v4h-2"/><circle cx="7" cy="18" r="2"/><path d="M19 3v7M15.5 6.5h7"/>',
    truck: '<path d="M2 6h12v10H2z"/><path d="M14 9h4l3 3.5V16h-7"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    ship: '<path d="M3 15l1.5 4h15L21 15z"/><path d="M6 15v-5h12v5"/><path d="M9 10V6h6v4"/><path d="M2 21.5c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/>',
    plane: '<path d="M10.5 3.5c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.5V9l7 4v2l-7-2v4.5l2 1.5v1.5L12 20l-3.5 1.5V20l2-1.5V13l-7 2v-2l7-4z"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14"/><circle cx="9" cy="13.5" r=".8"/><circle cx="15" cy="13.5" r=".8"/><path d="M8 17l-2 4M16 17l2 4"/>',
    forklift: '<path d="M3 17V9h6l3 5v3"/><path d="M15 5v13h6"/><circle cx="6" cy="18" r="2"/><circle cx="11" cy="18" r="1.5"/>',
    pallet: '<rect x="6" y="7" width="12" height="8"/><path d="M3 15h18M3 19h18M5 15v4M12 15v4M19 15v4"/>',
    box: '<path d="M4 8h16v12H4z"/><path d="M3 4h18v4H3zM10 12h4"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>',
    warehouse: '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8M7 16h10"/>',
    factory: '<path d="M3 21V10l5 3v-3l5 3v-3l5 3V5h3v16z"/><path d="M7 17h2M12 17h2M17 17h2"/>',
    building: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M11 21v-3h2v3"/>',
    store: '<path d="M4 10v10h16V10"/><path d="M3 4h18l-1 6H4z"/><path d="M10 20v-5h4v5"/>',
    cart: '<path d="M3 4h2l2.5 11h11L21 7H6.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
    container: '<rect x="2" y="7" width="20" height="11" rx="1"/><path d="M6 7v11M10 7v11M14 7v11M18 7v11"/>',
    crane: '<path d="M6 21V3M3 21h6M6 4h15M6 4l5-1M17 4v7"/><rect x="15" y="11" width="4" height="3"/>',
    anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M4 14a8 8 0 0016 0"/>',
    drone: '<rect x="9" y="10" width="6" height="4" rx="1"/><path d="M9 10L5.5 6.5M15 10l3.5-3.5M9 14l-3.5 3.5M15 14l3.5 3.5"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/>',
    fuel: '<path d="M4 21V5a2 2 0 012-2h6a2 2 0 012 2v16M3 21h12M4 10h10"/><path d="M14 8h2l3 3v7a1.5 1.5 0 003 0v-8l-3-3"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 000-7h-9a3.5 3.5 0 010-7H16"/>',
    mapPin: '<path d="M12 21s7-6 7-11.5A7 7 0 005 9.5C5 15 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    hourglass: '<path d="M6 3h12M6 21h12"/><path d="M7 3c0 4.5 4 6 5 9 1-3 5-4.5 5-9"/><path d="M7 21c0-4.5 4-6 5-9 1 3 5 4.5 5 9"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M8.5 10l1.5 1.5 3-3M8.5 16h7"/>',
    fileText: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15.5h6M9 8.5h2"/>',
    barcode: '<path d="M4 5v14M6.5 5v14M9 5v14M11 5v14M14 5v14M16.5 5v14M20 5v14"/>',
    scanner: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M4 12h16"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.5"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    present: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M10.5 7.6l4 2.4-4 2.4z"/><path d="M8 20h8M12 16v4"/>',
    slides: '<rect x="2.5" y="8" width="14.5" height="10.5" rx="1.5"/><path d="M6.5 5h13a2 2 0 0 1 2 2v9"/><path d="M6.2 11.6h2.2v3.6"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1"/><path d="M3 19h18l-2-4H5z"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5.5M12 12l6 5.5"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    maquette: '<path d="M3 17.5l9 4.5 9-4.5"/><path d="M3 13.5l9 4.5 9-4.5-9-4.5z"/><path d="M7 11.5V7.5l5-2.5 5 2.5v4"/>',
    cutWall: '<path d="M4 20V11h16v9z"/><path d="M4 7h2.5M9 7h2.5M14 7h2.5M19 7h1"/><path d="M8 20v-5h4v5"/>',
    iso: '<path d="M12 3l8.5 4.8v8.4L12 21l-8.5-4.8V7.8z"/><path d="M12 12l8.5-4.2M12 12v9M12 12L3.5 7.8"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M12 4.5l3.2 8.5H8.8z" fill="currentColor" stroke="none"/><path d="M8.8 13L12 19.5 15.2 13"/>',
    dims: '<path d="M3 6v12M21 6v12M3 12h18"/><path d="M6.5 9.5L3 12l3.5 2.5M17.5 9.5L21 12l-3.5 2.5"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.9M6.6 7.6A17 17 0 0 0 2.5 12s3.5 6 9.5 6a9.6 9.6 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    scaleBar: '<path d="M3 16h18M3 12v8M9 14v4M15 14v4M21 12v8"/>',
    panelR: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/>',
    panelL: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>',
    passage: '<path d="M4 20V5h4M20 20V5h-4"/><path d="M10 12h4M12.5 10l2 2-2 2"/>',
    layers: '<path d="M12 2.5l9.5 5-9.5 5-9.5-5z"/><path d="M2.5 12l9.5 5 9.5-5"/><path d="M2.5 16.5l9.5 5 9.5-5"/>',
    ruler: '<g transform="rotate(-45 12 12)"><rect x="1.5" y="8" width="21" height="8" rx="1.5"/><path d="M5.5 8v3M9 8v4.2M12.5 8v3M16 8v4.2M19.5 8v3"/></g>',
    calculator: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><rect x="8" y="5.5" width="8" height="4" rx="1"/><path d="M8.6 13.2h.01M12 13.2h.01M15.4 13.2h.01M8.6 17h.01M12 17h.01M15.4 17h.01"/>',
    checkSquare: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 12.2l3 3 6-6.4"/>',
    fishbone: '<path d="M2 12h16"/><path d="M18 8.5l4 3.5-4 3.5z"/><path d="M6 5l3 7M11 5l3 7M6 19l3-7M11 19l3-7"/>',
    cause: '<rect x="3" y="7" width="18" height="10" rx="2.5"/><path d="M7 12h8"/>',
    gear: '<path d="M10.33 4.79L10.59 2.1A10 10 0 0 1 13.41 2.1L13.67 4.79A7.4 7.4 0 0 1 15.92 5.72L18 4A10 10 0 0 1 20 6L18.28 8.08A7.4 7.4 0 0 1 19.21 10.33L21.9 10.59A10 10 0 0 1 21.9 13.41L19.21 13.67A7.4 7.4 0 0 1 18.28 15.92L20 18A10 10 0 0 1 18 20L15.92 18.28A7.4 7.4 0 0 1 13.67 19.21L13.41 21.9A10 10 0 0 1 10.59 21.9L10.33 19.21A7.4 7.4 0 0 1 8.08 18.28L6 20A10 10 0 0 1 4 18L5.72 15.92A7.4 7.4 0 0 1 4.79 13.67L2.1 13.41A10 10 0 0 1 2.1 10.59L4.79 10.33A7.4 7.4 0 0 1 5.72 8.08L4 6A10 10 0 0 1 6 4L8.08 5.72A7.4 7.4 0 0 1 10.33 4.79Z"/><circle cx="12" cy="12" r="3.2"/>',
    wrench: '<path d="M21 7a5 5 0 01-7 4.6L6 19.6a2 2 0 01-2.8-2.8L11.2 9A5 5 0 0118 3l-3 3 1 2 2 1z"/>',
    hammer: '<path d="M13 9L4 18a1.5 1.5 0 002 2l9-9"/><path d="M12 6l3-3 6 6-3 3z"/>',
    roller: '<rect x="4" y="3" width="14" height="5" rx="1"/><path d="M18 5.5h2v5h-8V14"/><rect x="10.5" y="14" width="3" height="7" rx="1"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    gauge: '<path d="M4 18a9 9 0 1116 0z"/><path d="M12 14l4-5"/><circle cx="12" cy="14" r="1.5"/>',
    engine: '<path d="M4 10h3l2-2h5l2 2h2v3h2v-2h1v6h-1v-2h-2v3h-3l-2 2H8l-2-2H4z"/><path d="M9 5h5M11.5 5v3"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>',
    seat: '<path d="M8 3h3a2 2 0 012 2v8H9a2 2 0 01-2-2V4a1 1 0 011-1z"/><path d="M7 13l-1 4h10l3-4z"/><path d="M8 17v4M15 17v4"/>',
    inbound: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 15v5h16v-5"/>',
    outbound: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 15v5h16v-5"/>',
    weight: '<path d="M7 8h10l3 13H4z"/><circle cx="12" cy="5" r="2.5"/>',
    conveyor: '<rect x="3" y="14" width="18" height="4" rx="2"/><rect x="5" y="7" width="5" height="7"/><rect x="13" y="9" width="5" height="5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c3 0 5 2.3 5 5"/>',
    handshake: '<path d="M2 10l4-3 4 1.5L13 7l4 1 5 3"/><path d="M6 7v6l5 5 1.5-1 1.5 1 3.5-3.5V8.5"/><path d="M9.5 12l2.5 2.5M12 10.5l3 3"/>',
    helmet: '<path d="M4 16a8 8 0 0116 0"/><path d="M2 16h20v2H2zM12 8V5"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 13.5L7 21l5-3 5 3-1.5-7.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.8.6 1.5 1.6 1.5 2.6v1h4v-1c0-1 .7-2 1.5-2.6A6 6 0 0012 3z"/>',
    trendUp: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    trendDown: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    barChart: '<path d="M3 21h18"/><path d="M5 18v-6M10 18V5M15 18v-8M20 18V9"/>',
    percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    euro: '<path d="M17 6a7 7 0 100 12"/><path d="M4 10h9M4 14h9"/>',
    coins: '<ellipse cx="9" cy="6" rx="6" ry="2.5"/><path d="M3 6v4c0 1.4 2.7 2.5 6 2.5S15 11.4 15 10V6"/><path d="M3 10v4c0 1.4 2.7 2.5 6 2.5"/><ellipse cx="15" cy="14" rx="6" ry="2.5"/><path d="M9 14v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4"/>',
    landmark: '<path d="M3 10l9-6 9 6z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
    shieldCheck: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
    leaf: '<path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 20l8-8"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    boltCircle: '<circle cx="12" cy="12" r="9"/><path d="M13 6l-4 7h4l-1 5 4-7h-4z"/>',
    co2: '<path d="M7 18a4 4 0 01-.6-8A6 6 0 0118 9a4 4 0 010 9z"/><text x="12.3" y="15.6" font-size="5.6" font-family="Arial, sans-serif" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">CO2</text>',
    refresh: '<path d="M20 11a8 8 0 00-14.5-4.5L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0014.5 4.5L20 16"/><path d="M20 21v-5h-5"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
    playCircle: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>',
    filter: '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
    shelves: '<path d="M4 3v18M20 3v18M4 8h16M4 14h16M4 20h16"/><rect x="7" y="10" width="4" height="4"/><rect x="13" y="16" width="5" height="4"/><rect x="12" y="4.5" width="4" height="3.5"/>',
    broom: '<path d="M19 3l-7.5 9"/><path d="M11.5 12l-5 1.5L3 21l8-3.5 2-5.5z"/><path d="M6.5 16.5l2 1M8 14.5l2 1.5"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4"/><path d="M12 13v4M8.5 21h7M9.5 17h5v4h-5z"/>',
    kanban: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M9 3v18M15 3v18"/><path d="M5 7h2M11 7h2M17 7h2M5 11h2M11 11h2"/>',
    wall: '<rect x="3" y="9" width="18" height="6" fill="currentColor" fill-opacity=".35"/>',
    sofa: '<path d="M5 10V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M5 17v2M19 17v2"/>',
    room: '<path d="M4 4h16v16H4z" stroke-width="3"/><circle cx="4" cy="4" r="1.6" fill="currentColor"/><circle cx="20" cy="4" r="1.6" fill="currentColor"/><circle cx="20" cy="20" r="1.6" fill="currentColor"/><circle cx="4" cy="20" r="1.6" fill="currentColor"/>',
    partition: '<path d="M3 12h18" stroke-width="3.2"/><path d="M3 7v10M21 7v10" stroke-width="1.4"/>',
    glassWall: '<rect x="3" y="9.5" width="18" height="5" rx="1"/><path d="M3 12h18" stroke-width="1"/><path d="M7 9.5v5M12 9.5v5M17 9.5v5" stroke-width="1"/>',
    shapeRoom: '<path d="M4 4h16v8h-8v8H4z" stroke-width="2.6"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="M11 21l2-6-3-3 1-5 4 3 3 1"/><path d="M10 12l-3 2-1 3M13 15l3 2 1 4"/>',
    expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
    sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/><path d="M5 3l.6 1.4L7 5l-1.4.6L5 7l-.6-1.4L3 5l1.4-.6z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M18 5l2 2"/>',
        visite: '<path d="M5.2 14C4.2 11.8 3.8 10 4.1 8.4 4.5 6.6 5.7 5.8 7 5.8c1.6 0 2.6 1.2 2.6 3 0 2-1 3.5-1 5.2z"/><path d="M5.2 16.4h3.4v1.4a1.7 1.7 0 0 1-3.4 0z"/><path d="M18.8 10.4c1-2.2 1.4-4 1.1-5.6-.4-1.8-1.6-2.6-2.9-2.6-1.6 0-2.6 1.2-2.6 3 0 2 1 3.5 1 5.2z"/><path d="M15.4 12.8h3.4v1.4a1.7 1.7 0 0 1-3.4 0z"/>',
    chevUp: '<path d="M6 15l6-6 6 6"/>', chevDown: '<path d="M6 9l6 6 6-6"/>', chevRight: '<path d="M9 6l6 6-6 6"/>',
    rotL: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>', rotR: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
    crosshair: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    view2d: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 12h17M12 3.5v17" stroke-width="1.2"/>',
    xray: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" stroke-dasharray="2.6 2"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    mapMini: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h6v5H7zM15 7h2M15 11h2M7 15h10"/>',
    zoneP: '<rect x="3.5" y="5" width="17" height="14" rx="1.5" stroke-dasharray="3 2.5"/>',
    aisle: '<path d="M3 6h18M3 18h18" stroke-dasharray="4 3"/><path d="M7 12h9M13 9l3 3-3 3"/>',
    door: '<path d="M5 20V5"/><path d="M5 5a15 15 0 0115 15" stroke-dasharray="2.5 2.5"/><path d="M3 20h18"/>',
    gate: '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M3 9h18M3 12h18M3 15h18"/>',
    window: '<rect x="3" y="9" width="18" height="6"/><path d="M3 12h18"/>',
    column: '<rect x="7" y="7" width="10" height="10" fill="currentColor"/>',
    rack: '<rect x="2.5" y="8" width="19" height="8"/><path d="M8.8 8v8M15.2 8v8M2.5 8l6.3 8M8.8 8l-6.3 8M8.8 8l6.4 8M15.2 8l-6.4 8M15.2 8l6.3 8M21.5 8l-6.3 8" stroke-width="1"/>',
    bench: '<rect x="3" y="8" width="18" height="8" rx="1"/><rect x="5.5" y="10.5" width="13" height="3" rx=".5"/>',
    machine: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="14" y="7.5" width="4.5" height="3" rx=".5" fill="currentColor"/><path d="M6 15h8"/>',
    station: '<rect x="3" y="5" width="18" height="10" rx="1.5"/><circle cx="12" cy="19.5" r="2"/><path d="M8 10h8"/>',
    cabinet: '<rect x="5" y="4" width="14" height="16" rx="1"/><path d="M12 4v16M10 11v2M14 11v2"/>',
    desk: '<rect x="3" y="5" width="18" height="9" rx="1"/><rect x="9" y="16" width="6" height="4" rx="1.5"/>',
    palletJack: '<path d="M3 9h11M3 15h11"/><rect x="14" y="6.5" width="5" height="11" rx="1.5"/><path d="M19 12h2.5"/>',
    stairs: '<rect x="3" y="6" width="18" height="12"/><path d="M7 6v12M11 6v12M15 6v12"/>',
    dock: '<path d="M3 5h18v10H3z"/><path d="M5 15v4M9 15v4M15 15v4M19 15v4"/>',
    bin: '<path d="M4.5 8h15l-1.5 11h-12z"/><path d="M3 8h18M9 5h6"/>',
    extinguisher: '<rect x="8" y="8" width="8" height="13" rx="3"/><path d="M12 8V5h3l3 2M9.5 5H12"/>',
    exit: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M8 12h8M13 9l3 3-3 3"/>',
    mindmap: '<circle cx="12" cy="12" r="3"/><circle cx="4.5" cy="5.5" r="2"/><circle cx="19.5" cy="5.5" r="2"/><circle cx="4.5" cy="18.5" r="2"/><circle cx="19.5" cy="18.5" r="2"/><path d="M9.6 10.2L6 7M14.4 10.2L18 7M9.6 13.8L6 17M14.4 13.8L18 17"/>'
  };
  AL.UIP = UI;
  AL.ui = function (name, size) {
    size = size || 20;
    return '<svg class="ui-ico" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (UI[name] || '') + '</svg>';
  };
  AL.PICTOS = [
    ['truck', 'Camion'], ['ship', 'Bateau'], ['plane', 'Avion'], ['train', 'Train'], ['car', 'Voiture'], ['carElec', 'Voiture électrique'], ['carPlus', 'Nouveau véhicule'],
    ['forklift', 'Chariot élévateur'], ['pallet', 'Palette'], ['box', 'Colis'], ['cube', 'Carton'], ['container', 'Conteneur'], ['crane', 'Grue'], ['anchor', 'Port'],
    ['drone', 'Drone'], ['fuel', 'Carburant'], ['route', 'Itinéraire'], ['mapPin', 'Localisation'], ['globe', 'Monde'], ['warehouse', 'Entrepôt'], ['factory', 'Usine'],
    ['building', 'Bâtiment'], ['store', 'Point de vente'], ['cart', 'Chariot'], ['inbound', 'Réception'], ['outbound', 'Expédition'], ['conveyor', 'Convoyeur'], ['weight', 'Poids'],
    ['clock', 'Horloge'], ['calendar', 'Calendrier'], ['hourglass', 'Sablier'], ['clipboard', 'Check-list'], ['fileText', 'Document'], ['barcode', 'Code-barres'], ['scanner', 'Scan'],
    ['tag', 'Étiquette'], ['database', 'Base de données'], ['monitor', 'Écran'], ['laptop', 'Ordinateur portable'], ['phone', 'Téléphone'], ['mail', 'E-mail'], ['network', 'Réseau'],
    ['chip', 'Électronique'], ['gear', 'Engrenage'], ['wrench', 'Maintenance'], ['hammer', 'Ferrage'], ['roller', 'Peinture'], ['sliders', 'Réglages'], ['gauge', 'Mesure'],
    ['engine', 'Moteur'], ['wheel', 'Roue'], ['seat', 'Siège'], ['user', 'Personne'], ['users', 'Équipe'], ['handshake', 'Partenariat'], ['helmet', 'Casque'], ['award', 'Récompense'],
    ['target', 'Objectif'], ['bulb', 'Idée'], ['trendUp', 'Hausse'], ['trendDown', 'Baisse'], ['barChart', 'Graphique'], ['percent', 'Pourcentage'], ['euro', 'Euro'], ['coins', 'Pièces'],
    ['landmark', 'Banque'], ['shield', 'Sécurité'], ['shieldCheck', 'Qualité'], ['lock', 'Verrou'], ['alert', 'Alerte'], ['flag', 'Drapeau'], ['leaf', 'Environnement'], ['bolt', 'Énergie'],
    ['boltCircle', 'Électrique'], ['co2', 'CO2'], ['refresh', 'Cycle'], ['link', 'Lien'], ['star', 'Étoile'], ['checkCircle', 'Validé'],
    ['playCircle', 'En cours'], ['filter', 'Trier'], ['shelves', 'Ranger'], ['broom', 'Nettoyer'], ['trophy', 'Trophée'], ['kanban', 'Kanban']
  ];

  /* ---------- Symboles couleur (style « lineal color », palette imposée) ---------- */
  const B = C.B, Y = C.Y, R = C.R, G = C.G, K = C.K, W = C.W, BL = C.BL, BM = C.BM, YL = C.YL, YM = C.YM, RL = C.RL, RM = C.RM, GL = C.GL, GM = C.GM, KL = C.KL, KM = C.KM, K2 = C.K2;
  const S = 'stroke="' + K + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const F = function (c) { return 'fill="' + c + '" ' + S; };
  const ST = function (c, w) { return 'fill="none" stroke="' + c + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"'; };
  const txt = function (x, y, t, s, c) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="' + s + '" fill="' + (c || W) + '">' + t + '</text>'; };
  const factory = function (c, c2) {
    return '<path d="M42 30V10h8v20" ' + F(KM) + '/><path d="M6 56V28l12 8v-8l12 8v-8l12 8h16v20z" ' + F(c) + '/>' +
      '<path d="M12 46h8v10h-8zM26 46h8v10h-8zM40 46h8v10h-8z" ' + F(c2) + '/><path d="M43 6c1.5-3 5.5-3 7 0" ' + ST(KM) + '/>';
  };
  const gear = function (cx, cy, r, col, hole) {
    let t = '';
    for (let a = 0; a < 360; a += 45) t += '<rect x="' + (cx - r * 0.24) + '" y="' + (cy - r * 1.32) + '" width="' + (r * 0.48) + '" height="' + (r * 0.6) + '" rx="1.5" transform="rotate(' + a + ' ' + cx + ' ' + cy + ')"/>';
    return '<g ' + F(col) + '>' + t + '</g><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + F(col) + '/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.4) + '" ' + F(hole || W) + '/>';
  };
  const wheels = function (xs, y, r) { return xs.map(function (x) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 5) + '" ' + F(K) + '/>'; }).join(''); };
  const burst = (function () { const p = []; for (let i = 0; i < 24; i++) { const r = i % 2 ? 15 : 29, a = Math.PI * 2 * i / 24 - Math.PI / 2; p.push((32 + r * Math.cos(a)).toFixed(1) + ',' + (32 + r * Math.sin(a)).toFixed(1)); } return p.join(' '); })();
  const euStars = (function () { let s = ''; for (let i = 0; i < 12; i++) { const a = Math.PI * 2 * i / 12; s += '<circle cx="' + (32 + 17 * Math.cos(a)).toFixed(1) + '" cy="' + (32 + 17 * Math.sin(a)).toFixed(1) + '" r="2.6" fill="' + Y + '"/>'; } return s; })();
  const person = function (cx, cy, s, col) { return '<circle cx="' + cx + '" cy="' + (cy - s * 0.55) + '" r="' + (s * 0.42) + '" fill="' + col + '"/><path d="M' + (cx - s) + ' ' + (cy + s * 1.35) + 'c0-' + (s * 0.95) + ' ' + (s * 0.45) + '-' + (s * 1.5) + ' ' + s + '-' + (s * 1.5) + 's' + s + ' ' + (s * 0.55) + ' ' + s + ' ' + (s * 1.5) + 'z" fill="' + col + '"/>'; };

  const ICONS = {};
  function def(key, name, cat, svg) { ICONS[key] = { key: key, name: name, cat: cat, svg: svg }; }

  // --- Acteurs et sites
  def('usine', 'Usine / entreprise', 'acteurs', factory(B, BL));
  def('fournisseur', 'Fournisseur', 'acteurs', factory(G, GL));
  def('usineSilo', 'Site industriel', 'acteurs',
    '<path d="M6 14v42h20V14" fill="' + B + '"/><ellipse cx="16" cy="14" rx="10" ry="4.5" fill="' + BM + '"/><path d="M6 24c0 2.5 4.5 4.5 10 4.5s10-2 10-4.5" ' + ST(BM, 2) + '/>' +
    '<path d="M26 56V34l10 7v-7l10 7v-7l12 8v22z" fill="' + B + '"/><path d="M31 47h5v5h-5zM41 47h5v5h-5zM51 47h5v5h-5z" fill="' + W + '"/>');
  def('client', 'Client / point de vente', 'acteurs',
    '<path d="M10 28h44v28H10z" ' + F(W) + '/><path d="M6 14h52l-3 14H9z" ' + F(R) + '/><path d="M19 14l-2 14M32 14v14M45 14l2 14" ' + ST(K) + '/>' +
    '<path d="M26 40h12v16H26z" ' + F(B) + '/><path d="M14 34h8v8h-8zM42 34h8v8h-8z" ' + F(BL) + '/>');
  def('bureau', 'Service / bureau', 'acteurs',
    '<path d="M14 8h36v48H14z" ' + F(B) + '/><path d="M20 15h6v6h-6zM29 15h6v6h-6zM38 15h6v6h-6zM20 26h6v6h-6zM29 26h6v6h-6zM38 26h6v6h-6zM20 37h6v6h-6zM38 37h6v6h-6z" fill="' + BL + '"/>' +
    '<path d="M28 44h8v12h-8z" ' + F(Y) + '/><path d="M8 56h48" ' + S + '/>');
  def('personne', 'Personne', 'acteurs', person(32, 32, 20, B) + '<path d="M25 9a10 10 0 0113 1" ' + ST(BM, 3) + '/>');
  def('binome', 'Binôme / équipe', 'acteurs', person(43, 30, 15, BM) + person(24, 34, 18, B));
  def('operateur', 'Opérateur', 'acteurs',
    '<path d="M12 58c0-12 9-20 20-20s20 8 20 20z" ' + F(B) + '/><path d="M22 48h20" stroke="' + Y + '" stroke-width="4"/>' +
    '<circle cx="32" cy="24" r="11" ' + F(YL) + '/><path d="M20 22a12 12 0 0124 0z" ' + F(Y) + '/><path d="M17 22h30" ' + S + '/>');
  def('equipe', 'Équipe', 'acteurs',
    '<circle cx="16" cy="24" r="7" ' + F(YL) + '/><path d="M4 50c0-9 5-14 12-14s12 5 12 14z" ' + F(G) + '/>' +
    '<circle cx="48" cy="24" r="7" ' + F(YL) + '/><path d="M36 50c0-9 5-14 12-14s12 5 12 14z" ' + F(R) + '/>' +
    '<circle cx="32" cy="21" r="8" ' + F(YL) + '/><path d="M18 57c0-10 6-16 14-16s14 6 14 16z" ' + F(B) + '/>');
  def('poignee', 'Partenariat', 'acteurs',
    '<path d="M2 22l12-4 7 17-12 4z" ' + F(B) + '/><path d="M62 22l-12-4-7 17 12 4z" ' + F(G) + '/>' +
    '<path d="M19 25l11-4 7 3 9-3 7 15-14 12-6-2-8-6z" ' + F(YL) + '/><path d="M28 35l7 6M25 39l7 6M31 31l7 6" ' + ST(K, 2.2) + '/>');

  // --- Production
  def('poste', 'Poste de production', 'production',
    '<path d="M20 22v-8h24v8" ' + F(BL) + '/><rect x="8" y="22" width="48" height="26" rx="3" ' + F(B) + '/><rect x="14" y="28" width="16" height="12" rx="1.5" ' + F(BL) + '/>' +
    '<circle cx="44" cy="35" r="6" ' + F(Y) + '/><path d="M6 48h52v8H6z" ' + F(K) + '/>');
  def('engrenage', 'Processus', 'production', gear(32, 32, 17, B));
  def('assemblage', 'Assemblage', 'production', gear(24, 38, 14, B) + gear(46, 20, 9, Y));
  def('controle', 'Contrôle qualité', 'production',
    '<path d="M32 6l22 8v14c0 14-9 24-22 30C19 52 10 42 10 28V14z" ' + F(G) + '/><path d="M22 32l7 7 14-14" ' + ST(W, 5) + '/>');
  def('operateurPoste', 'Poste manuel', 'production',
    '<circle cx="22" cy="16" r="8" ' + F(YL) + '/><path d="M10 44c0-10 5-17 12-17s12 7 12 17z" ' + F(B) + '/>' +
    '<path d="M4 44h56v6H4z" ' + F(KM) + '/><path d="M10 50v8M54 50v8" ' + S + '/><rect x="38" y="32" width="16" height="12" ' + F(Y) + '/>');
  def('robot', 'Robot / automatisation', 'production',
    '<rect x="8" y="50" width="22" height="8" rx="2" ' + F(K) + '/><path d="M19 50V38l14-16" ' + ST(Y, 7) + '/><path d="M33 22l14 6" ' + ST(Y, 6) + '/>' +
    '<circle cx="19" cy="38" r="4.5" ' + F(K) + '/><circle cx="33" cy="22" r="4.5" ' + F(K) + '/><path d="M47 28l9-4M47 28l7 7" ' + ST(K, 3) + '/>');
  def('convoyeur', 'Convoyeur', 'production',
    '<rect x="10" y="20" width="16" height="16" ' + F(Y) + '/><rect x="34" y="24" width="14" height="12" ' + F(YM) + '/>' +
    '<rect x="4" y="36" width="56" height="10" rx="5" ' + F(K) + '/><circle cx="12" cy="41" r="2" fill="' + W + '"/><circle cx="32" cy="41" r="2" fill="' + W + '"/><circle cx="52" cy="41" r="2" fill="' + W + '"/><path d="M10 46v12M54 46v12" ' + S + '/>');
  def('presse', 'Presse / emboutissage', 'production',
    '<rect x="12" y="6" width="40" height="10" ' + F(B) + '/><path d="M16 16v34M48 16v34" ' + S + '/><rect x="22" y="16" width="20" height="12" ' + F(BM) + '/>' +
    '<rect x="20" y="38" width="24" height="6" ' + F(Y) + '/><rect x="8" y="50" width="48" height="8" ' + F(K) + '/>');
  def('marteau', 'Ferrage / tôlerie', 'production', '<path d="M30 26L10 50a4 4 0 006 6l20-24" ' + F(Y) + '/><path d="M26 12l10-7 22 20-7 10z" ' + F(K) + '/>');
  def('peinture', 'Peinture', 'production', '<rect x="8" y="8" width="38" height="14" rx="3" ' + F(R) + '/><path d="M46 15h8v14H30v8" ' + ST(K) + '/><rect x="26" y="37" width="8" height="21" rx="2" ' + F(K) + '/>');
  def('reception', 'Réception', 'production',
    '<path d="M10 30h44v26H10z" ' + F(YM) + '/><path d="M10 30l6-10h32l6 10" ' + F(Y) + '/><path d="M32 4v20" ' + ST(B, 5) + '/><path d="M24 16l8 9 8-9" ' + ST(B, 5) + '/>');
  def('expedition2', 'Préparation / expédition', 'production',
    '<path d="M10 30h44v26H10z" ' + F(YM) + '/><path d="M10 30l6-10h32l6 10" ' + F(Y) + '/><path d="M32 26V4" ' + ST(G, 5) + '/><path d="M24 12l8-9 8 9" ' + ST(G, 5) + '/>');
  def('maintenance', 'Maintenance', 'production', gear(24, 40, 13, KM) + '<path d="M58 14a10 10 0 01-13 9L30 38l-5-5 15-15a10 10 0 019-13l-6 6 2 5 5 2z" ' + F(R) + '/>');
  def('boiteOutils', 'Boîte à outils', 'production',
    '<path d="M24 24v-8h16v8" ' + ST(K) + '/><rect x="6" y="24" width="52" height="30" rx="3" ' + F(R) + '/><path d="M6 36h52" ' + S + '/><rect x="28" y="32" width="8" height="8" ' + F(Y) + '/>');
  def('casque', 'Casque EPI', 'production', '<path d="M8 42a24 24 0 0148 0z" ' + F(Y) + '/><path d="M4 42h56v8H4z" ' + F(Y) + '/><path d="M32 18v24M22 22v20M42 22v20" ' + ST(K, 2) + '/>');
  def('gilet', 'Gilet haute visibilité', 'production', '<path d="M16 8h10l6 10 6-10h10l8 12v38H8V20z" ' + F(Y) + '/><path d="M8 40h48M8 48h48" ' + ST(W, 4) + '/><path d="M32 18v40" ' + ST(K, 2) + '/>');

  // --- Transport
  def('camion', 'Camion', 'transport',
    '<rect x="4" y="16" width="34" height="26" rx="2" ' + F(B) + '/><path d="M38 24h12l8 9v9H38z" ' + F(BL) + '/><path d="M42 28h7l4 5H42z" ' + F(W) + '/>' + wheels([16, 48], 46, 5.5));
  def('camionnette', 'Camionnette', 'transport',
    '<path d="M4 18h36l14 12v14H4z" ' + F(W) + '/><path d="M40 18v12h14" ' + F(BL) + '/><path d="M5 35h48" ' + ST(B, 4) + '/>' + wheels([16, 44], 46, 5.5));
  def('semiRemorque', 'Semi-remorque', 'transport',
    '<rect x="2" y="16" width="40" height="26" ' + F(KL) + '/><path d="M42 24h10l8 9v9H42z" ' + F(R) + '/><path d="M46 27h6l4 5H46z" ' + F(BL) + '/>' + wheels([11, 22, 51], 46, 4.5));
  def('camionFrigo', 'Camion frigorifique', 'transport',
    '<rect x="4" y="16" width="34" height="26" rx="2" ' + F(W) + '/><path d="M21 21v16M14 25l14 8M28 25l-14 8" ' + ST(B, 2.5) + '/><path d="M38 24h12l8 9v9H38z" ' + F(B) + '/><path d="M42 28h7l4 5H42z" ' + F(BL) + '/>' + wheels([16, 48], 46, 5.5));
  def('train', 'Train de fret', 'transport',
    '<rect x="5" y="18" width="26" height="24" rx="3" ' + F(R) + '/><rect x="10" y="23" width="9" height="8" ' + F(BL) + '/><rect x="34" y="24" width="25" height="18" rx="2" ' + F(KM) + '/><path d="M31 36h3" ' + S + '/>' +
    wheels([13, 24, 40, 53], 46, 4) + '<path d="M3 53h58" ' + S + '/>');
  def('wagon', 'Wagon', 'transport', '<path d="M12 22l4-8h32l4 8" ' + F(Y) + '/><rect x="6" y="22" width="52" height="20" rx="2" ' + F(KM) + '/>' + wheels([16, 26, 38, 48], 46, 4) + '<path d="M2 53h60" ' + S + '/>');
  def('voiture', 'Voiture', 'transport',
    '<path d="M6 40l6-14a6 6 0 016-4h28a6 6 0 016 4l6 14v10H6z" ' + F(B) + '/><path d="M16 26h32l4 10H12z" ' + F(BL) + '/>' + wheels([18, 46], 50, 6) + '<path d="M8 40h6M50 40h6" ' + ST(Y, 3) + '/>');
  def('voitureElec', 'Voiture électrique', 'transport',
    '<path d="M6 40l6-14a6 6 0 016-4h28a6 6 0 016 4l6 14v10H6z" ' + F(G) + '/><path d="M16 26h32l4 10H12z" ' + F(GL) + '/>' + wheels([18, 46], 50, 6) + '<path d="M34 6L26 18h7l-3 10 9-13h-7z" ' + F(Y) + '/>');
  def('bateau', 'Bateau / conteneurs', 'transport',
    '<rect x="22" y="12" width="14" height="12" ' + F(Y) + '/><rect x="14" y="24" width="14" height="14" ' + F(R) + '/><rect x="30" y="24" width="14" height="14" ' + F(G) + '/>' +
    '<path d="M6 38h52l-7 14H13z" ' + F(B) + '/><path d="M4 58c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" ' + ST(BM) + '/>');
  def('port', 'Port / grue', 'transport',
    '<path d="M14 58V10h6v48" ' + F(Y) + '/><path d="M20 12h36" ' + ST(K, 4) + '/><path d="M44 12v14" ' + ST(K, 2) + '/><rect x="36" y="26" width="16" height="10" ' + F(B) + '/>' +
    '<rect x="30" y="44" width="28" height="14" ' + F(R) + '/><path d="M6 58h54" ' + S + '/>');
  def('conteneur', 'Conteneur', 'transport', '<rect x="4" y="16" width="56" height="32" rx="2" ' + F(R) + '/><path d="M12 20v24M20 20v24M28 20v24M36 20v24M44 20v24M52 20v24" ' + ST(RM, 2.5) + '/>');
  def('avion', 'Avion', 'transport', '<path d="M32 6c2 0 4 2 4 5v14l20 12v6l-20-6v10l6 5v4l-10-3-10 3v-4l6-5V37L8 43v-6l20-12V11c0-3 2-5 4-5z" ' + F(BL) + '/>');
  def('drone', 'Drone', 'transport',
    '<path d="M24 28L12 18M40 28l12-10M24 36L12 46M40 36l12 10" ' + ST(K, 3) + '/><rect x="24" y="24" width="16" height="16" rx="3" ' + F(B) + '/>' +
    '<ellipse cx="12" cy="16" rx="9" ry="3" ' + F(KM) + '/><ellipse cx="52" cy="16" rx="9" ry="3" ' + F(KM) + '/><ellipse cx="12" cy="48" rx="9" ry="3" ' + F(KM) + '/><ellipse cx="52" cy="48" rx="9" ry="3" ' + F(KM) + '/><rect x="28" y="40" width="8" height="8" ' + F(Y) + '/>');
  def('carburant', 'Carburant', 'transport',
    '<rect x="8" y="10" width="28" height="48" rx="3" ' + F(R) + '/><rect x="13" y="16" width="18" height="12" ' + F(W) + '/><path d="M36 22h6l8 8v20a4 4 0 008 0V24l-6-6" ' + ST(K) + '/><path d="M4 58h36" ' + S + '/>');
  def('borne', 'Borne de recharge', 'transport',
    '<rect x="14" y="6" width="28" height="52" rx="4" ' + F(G) + '/><rect x="19" y="12" width="18" height="12" ' + F(W) + '/><path d="M30 28l-7 11h6l-2 9 9-13h-6l2-7z" fill="' + Y + '"/>' +
    '<path d="M42 28h6v20a4 4 0 008 0V36" ' + ST(K) + '/><path d="M8 58h40" ' + S + '/>');
  def('localisation', 'Localisation', 'transport', '<path d="M32 60S12 40 12 26a20 20 0 0140 0c0 14-20 34-20 34z" ' + F(R) + '/><circle cx="32" cy="26" r="8" ' + F(W) + '/>');
  def('itineraire', 'Itinéraire', 'transport',
    '<path d="M18 52h26a8 8 0 000-16h-6" fill="none" stroke="' + K + '" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/><circle cx="12" cy="52" r="6" ' + F(G) + '/>' +
    '<path d="M32 4c-6 0-11 5-11 11 0 8 11 18 11 18s11-10 11-18c0-6-5-11-11-11z" ' + F(R) + '/><circle cx="32" cy="15" r="4" fill="' + W + '"/>');
  def('globe', 'Monde / international', 'transport',
    '<circle cx="32" cy="32" r="26" fill="' + B + '"/><path d="M15 19c8-5 15-1 13 6s-9 4-7 11-5 9-9 5-5-16 3-22z" fill="' + G + '"/>' +
    '<path d="M38 9c7 2 13 7 15 13-7 0-11-2-13 2s5 9 0 11-7-6-7-13 1-11 5-13z" fill="' + G + '"/><path d="M41 44c4-2 9 0 9 4s-4 8-9 6-3-8 0-10z" fill="' + G + '"/><circle cx="32" cy="32" r="26" ' + ST(K) + '/>');
  def('douane', 'Douane', 'transport',
    '<path d="M22 30h20v-8a10 10 0 10-20 0z" ' + F(B) + '/><rect x="12" y="30" width="40" height="10" ' + F(BM) + '/><rect x="8" y="40" width="48" height="8" rx="2" ' + F(B) + '/><path d="M14 56h36" ' + ST(R, 4) + '/>');

  // --- Logistique et stockage
  def('entrepot', 'Entrepôt', 'logistique',
    '<path d="M6 26L32 10l26 16v30H6z" ' + F(Y) + '/><path d="M16 32h32v24H16z" ' + F(W) + '/><path d="M16 38h32M16 44h32M16 50h32" ' + ST(K, 2) + '/>');
  def('quai', 'Quai de chargement', 'logistique',
    '<rect x="4" y="10" width="56" height="44" ' + F(KL) + '/><rect x="14" y="20" width="36" height="34" ' + F(K2) + '/><path d="M14 28h36M14 36h36" ' + ST(KM, 2) + '/><rect x="22" y="40" width="20" height="14" ' + F(Y) + '/><path d="M4 54h56" ' + S + '/>');
  def('chariot', 'Chariot élévateur', 'logistique',
    '<path d="M8 22h16l7 12v12H8z" ' + F(Y) + '/><path d="M12 26h9l4 8H12z" ' + F(BL) + '/><path d="M36 10v36h20" ' + ST(K) + '/><rect x="41" y="30" width="15" height="12" ' + F(YM) + '/>' + wheels([15], 48, 5.5) + wheels([29], 49, 4));
  def('transpalette', 'Transpalette', 'logistique',
    '<path d="M16 10l5 28" ' + ST(K, 4) + '/><path d="M10 9h12" ' + ST(K, 5) + '/><path d="M20 38h38v8H18z" ' + F(R) + '/>' + wheels([23, 53], 51, 4));
  def('palette', 'Palette', 'logistique',
    '<rect x="12" y="14" width="40" height="24" ' + F(YM) + '/><path d="M12 26h40M32 14v24" ' + ST(K, 2) + '/><rect x="6" y="38" width="52" height="6" ' + F(Y) + '/><rect x="6" y="50" width="52" height="6" ' + F(Y) + '/><path d="M11 44v6M32 44v6M53 44v6" ' + S + '/>');
  def('cartons', 'Colis / stockage', 'logistique',
    '<path d="M5 55h54" ' + S + '/><rect x="8" y="32" width="23" height="20" ' + F(Y) + '/><rect x="33" y="32" width="23" height="20" ' + F(YM) + '/>' +
    '<rect x="20" y="12" width="24" height="20" ' + F(Y) + '/><path d="M19.5 32v7M44.5 32v7M32 12v7" ' + ST(W, 3) + '/>');
  def('carton', 'Carton', 'logistique', '<path d="M8 22l24-10 24 10v28L32 60 8 50z" ' + F(YM) + '/><path d="M8 22l24 10 24-10M32 32v28" ' + ST(K) + '/><path d="M20 17l24 10" ' + ST(Y, 4) + '/>');
  def('colisCode', 'Colis étiqueté', 'logistique',
    '<rect x="8" y="12" width="48" height="40" rx="2" ' + F(YM) + '/><rect x="16" y="24" width="32" height="18" ' + F(W) + '/><path d="M20 27v12M24 27v12M27 27v12M31 27v12M35 27v12M39 27v12M43 27v12" ' + ST(K, 1.8) + '/>');
  def('rayonnage', 'Rayonnage', 'logistique',
    '<path d="M8 6v52M56 6v52" ' + S + '/><path d="M8 22h48M8 40h48M8 56h48" ' + S + '/><rect x="13" y="10" width="14" height="12" ' + F(Y) + '/><rect x="31" y="13" width="11" height="9" ' + F(YM) + '/>' +
    '<rect x="13" y="28" width="11" height="12" ' + F(B) + '/><rect x="28" y="28" width="22" height="12" ' + F(Y) + '/><rect x="16" y="45" width="16" height="11" ' + F(G) + '/><rect x="36" y="47" width="13" height="9" ' + F(R) + '/>');
  def('stockVSM', 'Stock (triangle VSM)', 'logistique', '<path d="M32 5l29 52H3z" fill="' + B + '"/><path d="M32 23l14 26H18z" fill="' + W + '"/><path d="M32 5l29 52H3z" ' + ST(BM, 1.5) + '/>');
  def('picking', 'Préparation de commande', 'logistique',
    '<rect x="24" y="6" width="22" height="18" ' + F(Y) + '/><path d="M35 6v6" ' + ST(K, 2) + '/><path d="M4 42l12-8h14l6 4H26M4 42v14h8l8-4h18l18-14-4-4-16 9" ' + F(YL) + '/>');
  def('inventaire', 'Inventaire / check-list', 'logistique',
    '<rect x="12" y="10" width="40" height="50" rx="4" ' + F(W) + '/><rect x="22" y="4" width="20" height="10" rx="2" ' + F(B) + '/>' +
    '<path d="M19 26l3 3 6-6M19 38l3 3 6-6M19 50l3 3 6-6" ' + ST(G, 3) + '/><path d="M34 27h12M34 39h12M34 51h12" ' + ST(K, 3) + '/>');
  def('etiquette', 'Étiquette', 'logistique', '<path d="M6 30V8h22l30 30-22 22z" ' + F(Y) + '/><circle cx="17" cy="19" r="4" ' + F(W) + '/>');
  def('scanner', 'Scanner code-barres', 'logistique',
    '<path d="M6 10h44a6 6 0 016 6v6a6 6 0 01-6 6H30l-6 26H12l4-26H6z" ' + F(K) + '/><rect x="40" y="14" width="10" height="10" rx="2" fill="' + R + '"/><path d="M58 6l4-3M58 32l4 3" ' + ST(R, 2.5) + '/>');
  def('balance', 'Poids / pesée', 'logistique', '<circle cx="32" cy="12" r="6" ' + ST(K) + '/><path d="M18 18h28l10 40H8z" ' + F(K) + '/>' + txt(32, 46, 'kg', 14, W));
  def('parking', 'Parking', 'logistique', '<rect x="8" y="8" width="48" height="48" rx="8" ' + F(B) + '/><path d="M25 46V18h10a8 8 0 010 16H25" ' + ST(W, 6) + '/>');
  def('parkingRouge', 'Parking (rouge)', 'logistique', '<rect x="8" y="8" width="48" height="48" rx="8" ' + F(R) + '/><path d="M25 46V18h10a8 8 0 010 16H25" ' + ST(W, 6) + '/>');
  def('hub', 'Hub / plateforme', 'logistique',
    '<path d="M32 32L12 12M32 32l20-20M32 32L12 52M32 32l20 20" ' + ST(K, 3) + '/><circle cx="32" cy="32" r="10" ' + F(B) + '/>' +
    '<circle cx="12" cy="12" r="6" ' + F(G) + '/><circle cx="52" cy="12" r="6" ' + F(Y) + '/><circle cx="12" cy="52" r="6" ' + F(R) + '/><circle cx="52" cy="52" r="6" ' + F(G) + '/>');

  // --- Information
  def('ordinateur', 'Système / ERP', 'information',
    '<rect x="6" y="10" width="52" height="34" rx="3" ' + F(K) + '/><rect x="11" y="15" width="42" height="24" rx="1" fill="' + B + '"/>' +
    '<path d="M18 33v-6M26 33v-10M34 33v-4M42 33v-12" ' + ST(W, 3) + '/><path d="M32 44v8M22 54h20" ' + S + '/>');
  def('erp', 'ERP', 'information',
    '<path d="M6 8h14v14H6zM24 8h14v14H24zM42 8h14v14H42zM6 26h14v14H6zM24 26h14v14H24zM42 26h14v14H42zM6 44h14v14H6zM24 44h14v14H24z" fill="' + B + '"/>' +
    '<circle cx="48" cy="50" r="11" fill="' + G + '" stroke="' + W + '" stroke-width="2"/><path d="M37 50h22M48 39c4 4 4 18 0 22M48 39c-4 4-4 18 0 22" fill="none" stroke="' + W + '" stroke-width="1.8"/>');
  def('posteInfo', 'Poste informatique', 'information',
    '<rect x="4" y="6" width="56" height="38" rx="3" fill="' + B + '"/><rect x="8" y="10" width="48" height="30" fill="' + BM + '"/>' + gear(32, 25, 8, W, BM).replace(/stroke="#1F2937"/g, 'stroke="' + B + '"') +
    '<path d="M28 44h8l2 9H26z" fill="' + KM + '"/><rect x="18" y="53" width="28" height="5" rx="2" fill="' + KM + '"/>');
  def('laptop', 'Ordinateur portable', 'information', '<rect x="12" y="12" width="40" height="28" rx="2" ' + F(K) + '/><rect x="16" y="16" width="32" height="20" fill="' + BL + '"/><path d="M4 46h56l-4 6H8z" ' + F(KM) + '/>');
  def('tablette', 'Tablette', 'information', '<rect x="12" y="4" width="40" height="56" rx="5" ' + F(K) + '/><rect x="16" y="10" width="32" height="42" fill="' + BL + '"/><path d="M20 40l6-8 6 4 8-12" ' + ST(G, 3) + '/>');
  def('document', 'Document', 'information',
    '<path d="M14 6h26l12 12v40H14z" ' + F(W) + '/><path d="M40 6v12h12" ' + F(KL) + '/><path d="M20 28h24M20 36h24M20 44h16" ' + ST(B, 3) + '/>');
  def('email', 'E-mail / EDI', 'information', '<rect x="6" y="14" width="52" height="36" rx="3" ' + F(Y) + '/><path d="M6 17l26 19 26-19" ' + ST(K) + '/>');
  def('planning', 'Planning', 'information',
    '<rect x="8" y="12" width="48" height="44" rx="4" ' + F(W) + '/><path d="M8 24v-8a4 4 0 014-4h40a4 4 0 014 4v8z" ' + F(R) + '/><path d="M20 7v9M44 7v9" ' + S + '/>' +
    '<path d="M15 31h7v6h-7zM28.5 31h7v6h-7zM42 31h7v6h-7zM15 43h7v6h-7zM28.5 43h7v6h-7z" fill="' + BL + '"/><path d="M42 43h7v6h-7z" fill="' + G + '"/>');
  def('horloge', 'Délai / temps', 'information',
    '<circle cx="32" cy="32" r="25" ' + F(W) + '/><circle cx="32" cy="32" r="19" fill="' + RL + '"/><path d="M32 18v14l9 6" ' + ST(R, 3.5) + '/><circle cx="32" cy="32" r="2.5" fill="' + K + '"/>');
  def('telephone', 'Téléphone', 'information', '<rect x="18" y="4" width="28" height="56" rx="5" ' + F(K) + '/><rect x="22" y="11" width="20" height="38" rx="1" fill="' + BL + '"/><circle cx="32" cy="54" r="2.5" fill="' + KL + '"/>');
  def('baseDonnees', 'Base de données', 'information',
    '<path d="M12 12v40c0 4 9 8 20 8s20-4 20-8V12" fill="' + B + '"/><ellipse cx="32" cy="12" rx="20" ry="7" fill="' + BM + '"/>' +
    '<path d="M12 26c0 4 9 8 20 8s20-4 20-8M12 39c0 4 9 8 20 8s20-4 20-8" ' + ST(BM, 2.5) + '/>');
  def('imprimante', 'Imprimante', 'information',
    '<rect x="16" y="6" width="32" height="14" ' + F(W) + '/><rect x="6" y="20" width="52" height="24" rx="3" ' + F(KM) + '/><rect x="16" y="36" width="32" height="22" ' + F(W) + '/>' +
    '<path d="M22 44h20M22 50h14" ' + ST(K, 2) + '/><circle cx="50" cy="28" r="2.5" fill="' + G + '"/>');
  def('reseau', 'Réseau', 'information',
    '<path d="M32 16v14M32 30L14 46M32 30l18 16" ' + ST(K, 3) + '/><rect x="22" y="4" width="20" height="14" rx="2" ' + F(B) + '/><rect x="4" y="44" width="20" height="14" rx="2" ' + F(G) + '/><rect x="40" y="44" width="20" height="14" rx="2" ' + F(Y) + '/>');

  // --- Finance
  def('banque', 'Banque', 'finance',
    '<path d="M6 24L32 8l26 16z" ' + F(G) + '/><rect x="10" y="24" width="44" height="5" ' + F(GM) + '/><path d="M14 29h6v18h-6zM26 29h6v18h-6zM38 29h6v18h-6z" ' + F(GL) + '/>' +
    '<path d="M47 29h4v18h-4z" ' + F(GL) + '/><rect x="8" y="47" width="48" height="7" ' + F(G) + '/>');
  def('facture', 'Facture', 'finance', '<path d="M14 6h26l12 12v40H14z" ' + F(YL) + '/><path d="M40 6v12h12" ' + F(YM) + '/>' + txt(32, 47, '€', 26, G));
  def('paiement', 'Paiement', 'finance',
    '<rect x="5" y="14" width="40" height="24" rx="3" ' + F(G) + '/><circle cx="25" cy="26" r="6" ' + F(GL) + '/><path d="M32 42v8c0 3 5 5 12 5s12-2 12-5v-8" ' + F(Y) + '/><ellipse cx="44" cy="42" rx="12" ry="5" ' + F(YM) + '/>');
  def('caisse', 'Coût / budget', 'finance', '<circle cx="32" cy="32" r="25" ' + F(Y) + '/><circle cx="32" cy="32" r="18" fill="' + YM + '"/>' + txt(32, 41, '€', 24, K));
  def('billets', 'Billets', 'finance', '<rect x="6" y="22" width="44" height="26" rx="3" ' + F(GM) + '/><rect x="13" y="15" width="44" height="26" rx="3" ' + F(G) + '/><circle cx="35" cy="28" r="6" ' + F(GL) + '/>');
  def('carte', 'Carte de paiement', 'finance', '<rect x="6" y="14" width="52" height="36" rx="4" ' + F(B) + '/><path d="M7 24h50" ' + ST(K, 6) + '/><rect x="12" y="34" width="12" height="8" rx="1.5" fill="' + Y + '"/>');

  // --- Amélioration continue
  def('graphique', 'Indicateur en hausse', 'amelioration',
    '<rect x="6" y="6" width="52" height="52" rx="6" ' + F(W) + '/><rect x="14" y="34" width="9" height="16" ' + F(B) + '/><rect x="28" y="24" width="9" height="26" ' + F(G) + '/><rect x="42" y="14" width="9" height="36" ' + F(Y) + '/>');
  def('graphiqueBaisse', 'Indicateur en baisse', 'amelioration',
    '<rect x="6" y="6" width="52" height="52" rx="6" ' + F(W) + '/><rect x="14" y="14" width="9" height="36" ' + F(B) + '/><rect x="28" y="26" width="9" height="24" ' + F(Y) + '/><rect x="42" y="36" width="9" height="14" ' + F(R) + '/>');
  def('idee', 'Idée', 'amelioration',
    '<path d="M32 5a17 17 0 00-10 30.5c2 1.8 3 4 3 7.5h14c0-3.5 1-5.7 3-7.5A17 17 0 0032 5z" ' + F(Y) + '/><rect x="25" y="43" width="14" height="9" rx="2" ' + F(KM) + '/><path d="M28 57h8" ' + S + '/>');
  def('cible', 'Objectif', 'amelioration',
    '<circle cx="30" cy="34" r="24" ' + F(R) + '/><circle cx="30" cy="34" r="16" ' + F(W) + '/><circle cx="30" cy="34" r="8" ' + F(R) + '/><path d="M30 34L55 9" ' + S + '/><path d="M47 7l8 2 2 8" ' + ST(K) + '/>');
  def('alerte', 'Alerte / point d’attention', 'amelioration', '<path d="M32 6l28 50H4z" ' + F(Y) + '/><path d="M32 24v15" ' + ST(K, 5) + '/><circle cx="32" cy="47" r="3" fill="' + K + '"/>');
  def('etoile', 'Quick win', 'amelioration', '<path d="M32 5l8 17 18.5 2.2-13.6 12.8 3.6 18.3L32 46.2l-16.5 9.1 3.6-18.3L5.5 24.2 24 22z" ' + F(R) + '/>');
  def('validation', 'Validé', 'amelioration', '<circle cx="32" cy="32" r="25" ' + F(G) + '/><path d="M20 33l8 8 16-17" ' + ST(W, 5.5) + '/>');
  def('refus', 'Non conforme', 'amelioration', '<circle cx="32" cy="32" r="25" ' + F(R) + '/><path d="M23 23l18 18M41 23L23 41" ' + ST(W, 5.5) + '/>');
  def('loupe', 'Analyse', 'amelioration', '<circle cx="26" cy="26" r="17" ' + F(BL) + '/><path d="M38 38l18 18" ' + ST(K, 7) + '/>');
  def('medaille', 'Performance', 'amelioration',
    '<path d="M20 4l12 18 12-18" ' + ST(B, 6) + '/><circle cx="32" cy="38" r="18" ' + F(Y) + '/><path d="M32 28l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="' + W + '"/>');
  def('feuille', 'Environnement', 'amelioration', '<path d="M10 54c0-26 16-44 44-46 0 28-18 46-44 46z" ' + F(G) + '/><path d="M10 54l24-24" ' + ST(W, 3) + '/>');
  def('eclair', 'Énergie', 'amelioration', '<path d="M36 4L12 36h16l-4 24 26-34H34z" ' + F(Y) + '/>');
  def('co2', 'Empreinte carbone', 'amelioration', '<path d="M16 48a11 11 0 01-1-22 16 16 0 0130-3 12 12 0 01-1 25z" ' + F(KL) + '/>' + txt(32, 43, 'CO₂', 15, K));
  def('sablier', 'Délai', 'amelioration',
    '<path d="M14 6h36M14 58h36" ' + S + '/><path d="M18 6c0 14 14 18 14 26S18 44 18 58h28c0-14-14-18-14-26S46 20 46 6z" ' + F(BL) + '/><path d="M24 50h16l-8-8z" fill="' + Y + '"/>');
  def('adminIcone', 'Administration', 'amelioration', (function () {
    const gear = function (st) {
      let g = '<g' + st + '>';
      for (let k = 0; k < 8; k++) g += '<rect x="43.4" y="28.2" width="7.2" height="9" rx="1.4" transform="rotate(' + k * 45 + ' 47 46)"/>';
      return g + '<circle cx="47" cy="46" r="12.6"/></g>';
    };
    return '<circle cx="24" cy="17" r="12" fill="#1F6FE5"/><path d="M2 60c0-14.4 9.8-24 22-24s22 9.6 22 24z" fill="#1E2A4A"/>' +
      gear(' fill="#FFFFFF" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"') + gear(' fill="#FBBF24"') + '<circle cx="47" cy="46" r="5.2" fill="#1E2A4A"/>';
  })());
  def('bouclier', 'Sécurité', 'amelioration', '<path d="M32 6l22 8v14c0 14-9 24-22 30C19 52 10 42 10 28V14z" ' + F(B) + '/><path d="M32 16v32M20 28h24" ' + ST(W, 4) + '/>');
  def('arrierePlan', 'Photos d’arrière-plan', 'amelioration',
    '<rect x="6" y="12" width="46" height="36" rx="5" ' + F(BL) + '/><rect x="12" y="16" width="46" height="36" rx="5" ' + F(W) + ' stroke="' + B + '" stroke-width="3"/>' +
    '<circle cx="24" cy="27" r="4.5" ' + F(Y) + '/><path d="M15 49l13-14 9 9 7-7 11 12z" ' + F(G) + '/><path d="M15 49l13-14 9 9" fill="none" stroke="' + GM + '" stroke-width="1.5"/>');
  def('cadenas', 'Verrouillage', 'amelioration', '<path d="M20 28V20a12 12 0 0124 0v8" ' + ST(K, 4) + '/><rect x="12" y="28" width="40" height="30" rx="4" ' + F(Y) + '/><circle cx="32" cy="42" r="4" fill="' + K + '"/>');
  def('drapeauUE', 'Europe (rond)', 'drapeaux', '<circle cx="32" cy="32" r="28" fill="' + B + '"/>' + euStars);
  def('drapeauFR', 'France (rond)', 'drapeaux',
    '<rect x="4" y="14" width="56" height="36" rx="2" fill="' + W + '" stroke="' + KM + '" stroke-width="1.5"/><rect x="4" y="14" width="19" height="36" fill="' + B + '"/><rect x="41" y="14" width="19" height="36" fill="' + R + '"/>');

  // --- Symboles VSM
  def('supermarche', 'Supermarché', 'vsm', '<rect x="10" y="10" width="44" height="44" fill="' + BL + '"/><path d="M10 10h44v44H10M10 25h44M10 39h44" ' + ST(B, 4) + '/>');
  def('fifo', 'Couloir FIFO', 'vsm', '<path d="M3 18h58M3 46h58" ' + ST(K) + '/>' + txt(28, 38, 'FIFO', 15, K) + '<path d="M48 32h10M54 27l5 5-5 5" ' + ST(B, 3) + '/>');
  def('kaizen', 'Kaizen burst', 'vsm', '<polygon points="' + burst + '" ' + F(Y) + '/><circle cx="32" cy="32" r="8" fill="' + R + '"/>');
  def('kanbanProd', 'Kanban de production', 'vsm', '<path d="M8 14h40l8 8v28H8z" ' + F(YM) + '/><path d="M48 14v8h8" ' + ST(K) + '/><path d="M16 30h24M16 38h16" ' + ST(K) + '/>');
  def('kanbanRetrait', 'Kanban de retrait', 'vsm', '<path d="M8 14h40l8 8v28H8z" ' + F(BL) + '/><path d="M48 14v8h8" ' + ST(K) + '/><circle cx="20" cy="26" r="4" ' + F(W) + '/><path d="M16 38h28" ' + ST(K) + '/>');
  def('kanbanSignal', 'Kanban signal', 'vsm', '<path d="M8 12h48L32 54z" ' + F(R) + '/>');
  def('tire', 'Flux tiré (retrait)', 'vsm', '<path d="M47 19A19 19 0 1 0 51 35" ' + ST(K, 5) + '/><path d="M38 12l12 5-3 12z" fill="' + K + '"/>');
  def('goSee', 'Go and see', 'vsm', '<circle cx="18" cy="36" r="10" ' + F(BL) + '/><circle cx="46" cy="36" r="10" ' + F(BL) + '/><path d="M28 34q4-4 8 0M8 34L4 22M56 34l4-12" ' + ST(K) + '/>');
  def('securite', 'Stock de sécurité', 'vsm', '<rect x="16" y="8" width="32" height="48" ' + F(W) + '/><path d="M16 44h32v12H16z" ' + F(RM) + '/><path d="M16 20h32M16 32h32" ' + S + '/>');
  def('mixage', 'Lissage de charge', 'vsm', '<rect x="6" y="14" width="52" height="36" rx="3" ' + F(W) + '/>' + txt(32, 40, 'OXOX', 15, K));
  def('expedition', 'Expédition', 'vsm',
    '<path d="M4 40h40" ' + ST(G, 5) + '/><path d="M42 30l14 10-14 10z" ' + F(G) + '/><rect x="8" y="14" width="22" height="18" ' + F(B) + '/><path d="M30 20h7l5 6v6H30z" ' + F(BL) + '/>');

  /* ---------- Illustrations « flat » : sites et bâtiments, véhicules ---------- */
  const BD = C.BD, GD = C.GD, RD = C.RD, YD = C.YD;
  const shadow = '';
  const wheel = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + K + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.42) + '" fill="' + KM + '"/>'; };
  const siteFactory = function (c, cd, cl) {
    return shadow + '<rect x="40" y="8" width="7" height="22" fill="' + R + '"/><rect x="40" y="12" width="7" height="3" fill="' + W + '"/><rect x="40" y="19" width="7" height="3" fill="' + W + '"/>' +
      '<circle cx="45" cy="5" r="2.8" fill="' + KL + '"/><circle cx="50" cy="3" r="2" fill="' + KL + '"/>' +
      '<path d="M4 56V30l12-8v8l12-8v8l12-8v8h20v26z" fill="' + c + '"/><path d="M4 30l12-8v8zM16 30l12-8v8zM28 30l12-8v8z" fill="' + cd + '"/>' +
      '<path d="M9 35h6v6H9zM20 35h6v6h-6zM31 35h6v6h-6zM42 35h6v6h-6z" fill="' + cl + '"/><rect x="46" y="44" width="10" height="12" fill="' + Y + '"/><path d="M51 44v12" stroke="' + YD + '" stroke-width="1.5"/>' +
      '<rect x="4" y="53" width="56" height="3" fill="' + cd + '"/>';
  };
  const shop = function (aw, awd) {
    return shadow + '<rect x="6" y="26" width="52" height="30" fill="' + KL + '"/><rect x="16" y="6" width="32" height="10" rx="2" fill="' + B + '"/><path d="M21 11h22" stroke="' + W + '" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M4 16h56v10H4z" fill="' + aw + '"/><path d="M11 16h7v10h-7zM25 16h7v10h-7zM39 16h7v10h-7zM53 16h7v10h-7z" fill="' + W + '"/>' +
      '<path d="M4 26a3.5 3.5 0 007 0 3.5 3.5 0 007 0 3.5 3.5 0 007 0 3.5 3.5 0 007 0 3.5 3.5 0 007 0 3.5 3.5 0 007 0 3.5 3.5 0 007 0 3.5 3.5 0 007 0z" fill="' + awd + '"/>' +
      '<rect x="10" y="33" width="22" height="16" fill="' + BL + '"/><path d="M13 46l7-8M19 47l8-9" stroke="' + W + '" stroke-width="1.5"/><rect x="38" y="33" width="14" height="23" fill="' + B + '"/><circle cx="41" cy="45" r="1.2" fill="' + Y + '"/>';
  };
  def('siteUsine', 'Usine', 'sites', siteFactory(B, BD, BL));
  def('siteFournisseur', 'Fournisseur', 'sites', siteFactory(G, GD, GL));
  def('siteSousTraitant', 'Sous-traitant', 'sites', siteFactory(K2, K, KL));
  def('siteEntrepot', 'Entrepôt', 'sites', shadow +
    '<path d="M4 27L32 11l28 16v29H4z" fill="' + BL + '"/><path d="M1 28L32 9l31 19-3 3L32 14 4 31z" fill="' + B + '"/><rect x="25" y="20" width="14" height="5" rx="1" fill="' + Y + '"/>' +
    '<rect x="9" y="34" width="19" height="22" fill="' + K2 + '"/><rect x="36" y="34" width="19" height="22" fill="' + K2 + '"/>' +
    '<path d="M9 38h19M9 42h19M9 46h19M9 50h19M36 38h19M36 42h19M36 46h19M36 50h19" stroke="' + KM + '" stroke-width="1.4"/>');
  def('sitePlateforme', 'Plateforme / cross-dock', 'sites', shadow +
    '<rect x="4" y="22" width="56" height="28" fill="' + BL + '"/><rect x="2" y="17" width="60" height="6" fill="' + B + '"/>' +
    '<path d="M8 30h9v20H8zM21 30h9v20h-9zM34 30h9v20h-9zM47 30h9v20h-9z" fill="' + K2 + '"/><path d="M8 34h9M21 34h9M34 34h9M47 34h9" stroke="' + KM + '" stroke-width="1.2"/>' +
    '<rect x="2" y="50" width="60" height="3" fill="' + K + '"/><rect x="20" y="40" width="12" height="13" fill="' + R + '"/><rect x="46" y="42" width="12" height="11" fill="' + G + '"/>' + wheel(24, 55, 2.6) + wheel(52, 55, 2.6));
  def('siteCentreTri', 'Centre de tri', 'sites', shadow +
    '<rect x="4" y="16" width="56" height="26" fill="' + BL + '"/><rect x="2" y="11" width="60" height="6" fill="' + B + '"/><rect x="16" y="24" width="32" height="18" fill="' + K2 + '"/>' +
    '<rect x="10" y="35" width="9" height="8" fill="' + Y + '"/><rect x="26" y="32" width="11" height="11" fill="' + YD + '"/><rect x="44" y="36" width="8" height="7" fill="' + Y + '"/><path d="M26 37h11" stroke="' + W + '" stroke-width="1.5"/>' +
    '<rect x="4" y="43" width="56" height="6" rx="3" fill="' + K + '"/><circle cx="10" cy="46" r="1.3" fill="' + W + '"/><circle cx="22" cy="46" r="1.3" fill="' + W + '"/><circle cx="34" cy="46" r="1.3" fill="' + W + '"/><circle cx="46" cy="46" r="1.3" fill="' + W + '"/><circle cx="56" cy="46" r="1.3" fill="' + W + '"/>' +
    '<path d="M10 49v7M54 49v7" stroke="' + K + '" stroke-width="2.5"/>');
  def('siteQuai', 'Quai de chargement', 'sites', shadow +
    '<rect x="4" y="14" width="34" height="42" fill="' + BL + '"/><rect x="2" y="10" width="38" height="6" fill="' + B + '"/><rect x="11" y="26" width="20" height="22" fill="' + K2 + '"/>' +
    '<path d="M11 30h20M11 34h20" stroke="' + KM + '" stroke-width="1.2"/><rect x="9" y="48" width="24" height="4" fill="' + Y + '"/>' +
    '<rect x="31" y="30" width="22" height="19" fill="' + R + '"/><path d="M53 34h5l4 6v9h-9z" fill="' + RD + '"/><path d="M55 36h3l2.5 4H55z" fill="' + BL + '"/>' + wheel(37, 51, 3.2) + wheel(56, 51, 3.2));
  def('siteMagasin', 'Magasin / point de vente', 'sites', shop(R, RD));
  def('siteConcession', 'Concession / client', 'sites', shop(B, BD));
  def('siteMaison', 'Client final', 'sites', shadow +
    '<path d="M10 30L32 12l22 18v26H10z" fill="' + YL + '"/><path d="M6 32L32 9l26 23-3 3L32 15 9 35z" fill="' + R + '"/><rect x="42" y="12" width="6" height="10" fill="' + RD + '"/>' +
    '<rect x="17" y="36" width="12" height="10" fill="' + BL + '"/><path d="M23 36v10M17 41h12" stroke="' + W + '" stroke-width="1.5"/><rect x="35" y="38" width="11" height="18" fill="' + B + '"/>');
  def('siteBureaux', 'Siège / bureaux', 'sites', shadow +
    '<rect x="18" y="4" width="8" height="6" fill="' + BD + '"/><rect x="10" y="10" width="24" height="46" fill="' + B + '"/><rect x="34" y="24" width="22" height="32" fill="' + BM + '"/>' +
    '<path d="M14 15h4v4h-4zM20 15h4v4h-4zM26 15h4v4h-4zM14 23h4v4h-4zM20 23h4v4h-4zM26 23h4v4h-4zM14 31h4v4h-4zM20 31h4v4h-4zM26 31h4v4h-4zM14 39h4v4h-4zM26 39h4v4h-4z" fill="' + W + '"/>' +
    '<path d="M38 29h5v4h-5zM46 29h5v4h-5zM38 37h5v4h-5zM46 37h5v4h-5zM38 45h5v4h-5zM46 45h5v4h-5z" fill="' + BL + '"/><rect x="19" y="47" width="6" height="9" fill="' + Y + '"/>');
  def('siteBanque', 'Banque', 'sites', shadow +
    '<path d="M4 22L32 8l28 14z" fill="' + G + '"/><circle cx="32" cy="17" r="3" fill="' + Y + '"/><rect x="6" y="22" width="52" height="5" fill="' + GD + '"/>' +
    '<path d="M10 27h6v22h-6zM22 27h6v22h-6zM36 27h6v22h-6zM48 27h6v22h-6z" fill="' + GL + '"/><rect x="4" y="49" width="56" height="7" fill="' + G + '"/>');
  def('sitePort', 'Port / terminal', 'sites',
    '<path d="M2 50c5-2.5 9-2.5 14 0s9 2.5 14 0 9-2.5 14 0 9 2.5 14 0v10H2z" fill="' + BL + '"/>' +
    '<path d="M52 6v38M30 9h28" stroke="' + Y + '" stroke-width="4"/><path d="M36 9v12" stroke="' + K + '" stroke-width="1.5"/><rect x="32" y="21" width="9" height="6" fill="' + B + '"/>' +
    '<rect x="12" y="33" width="10" height="9" fill="' + R + '"/><rect x="22" y="33" width="10" height="9" fill="' + G + '"/><rect x="17" y="25" width="10" height="8" fill="' + Y + '"/>' +
    '<path d="M6 42h44l-6 9H12z" fill="' + B + '"/><path d="M8 45h40" stroke="' + R + '" stroke-width="2.5"/>');
  def('siteAeroport', 'Aéroport / fret aérien', 'sites',
    '<rect x="2" y="53" width="60" height="5" fill="' + K2 + '"/><path d="M8 55.5h6M22 55.5h6M36 55.5h6M50 55.5h6" stroke="' + W + '" stroke-width="1.5"/>' +
    '<rect x="11" y="24" width="7" height="29" fill="' + KM + '"/><path d="M6 14h17l-2 10H8z" fill="' + B + '"/><rect x="8" y="17" width="13" height="4" fill="' + BL + '"/><path d="M14.5 14V9" stroke="' + K2 + '" stroke-width="2"/>' +
    '<path d="M28 38h22l7-8h4l-2 10-2 4H28a3 3 0 010-6z" fill="' + BL + '" stroke="' + BM + '" stroke-width="1.2"/>' +
    '<path d="M38 41l-6 8h5l9-8z" fill="' + B + '"/><path d="M33 39.5h2M37 39.5h2M41 39.5h2M45 39.5h2" stroke="' + B + '" stroke-width="1.6"/><path d="M55 32l3-2h3l-2 4z" fill="' + R + '"/>');
  def('siteGare', 'Gare / terminal ferroviaire', 'sites',
    '<path d="M2 54h60" stroke="' + K + '" stroke-width="2"/><path d="M6 54v3M14 54v3M22 54v3M30 54v3M38 54v3M46 54v3M54 54v3" stroke="' + K2 + '" stroke-width="2"/>' +
    '<path d="M3 18l29-10 29 10v4H3z" fill="' + B + '"/><path d="M8 22v14M32 22v14M56 22v14" stroke="' + K2 + '" stroke-width="3"/>' +
    '<path d="M6 36h20v14H6z" fill="' + R + '"/><path d="M8 39h7v5H8z" fill="' + BL + '"/><path d="M26 40h3v8h-3z" fill="' + K + '"/>' +
    '<rect x="29" y="38" width="15" height="12" fill="' + Y + '"/><rect x="45" y="38" width="15" height="12" fill="' + G + '"/><path d="M33 38v12M37 38v12M41 38v12M49 38v12M53 38v12M57 38v12" stroke="' + C.W + '" stroke-opacity=".45" stroke-width="1"/>' +
    wheel(11, 51.5, 2.4) + wheel(21, 51.5, 2.4) + wheel(33, 51.5, 2.4) + wheel(40, 51.5, 2.4) + wheel(49, 51.5, 2.4) + wheel(56, 51.5, 2.4));
  def('siteChantier', 'Chantier / voie ferrée', 'sites',
    '<path d="M12 60L26 10M52 60L38 10" stroke="' + K2 + '" stroke-width="3"/><path d="M25 16h14M23 24h18M21 32h22M19 40h26M16 49h32M14 57h36" stroke="' + KM + '" stroke-width="3"/>' +
    '<path d="M47 58l6-22 6 22z" fill="' + R + '"/><path d="M50 47h6" stroke="' + W + '" stroke-width="3"/><rect x="44" y="57" width="18" height="3" fill="' + K + '"/>' +
    '<rect x="2" y="38" width="20" height="6" fill="' + Y + '"/><path d="M5 38l-1 6M10 38l-3 6M15 38l-3 6M20 38l-3 6" stroke="' + K + '" stroke-width="2"/><path d="M5 44v14M19 44v14" stroke="' + K2 + '" stroke-width="2"/>');
  def('siteBenne', 'Zone de stockage / bennes', 'sites', shadow +
    '<path d="M5 38l5-8 6 4 6-7 5 6 6-6 4 8" fill="' + KM + '"/><path d="M33 36l6-9 5 5 6-6 5 8 4 2" fill="' + K2 + '"/>' +
    '<path d="M3 36h28l-3 18H6z" fill="' + G + '"/><path d="M33 36h28l-3 18H36z" fill="' + B + '"/><path d="M8 42h18M38 42h18" stroke="' + W + '" stroke-opacity=".5" stroke-width="2"/>' +
    wheel(9, 56, 2.2) + wheel(25, 56, 2.2) + wheel(39, 56, 2.2) + wheel(55, 56, 2.2));
  def('siteSilo', 'Silos / vrac', 'sites', shadow +
    '<path d="M36 50L52 12" stroke="' + Y + '" stroke-width="3"/><rect x="6" y="18" width="16" height="38" fill="' + KM + '"/><path d="M6 18a8 7 0 0116 0z" fill="' + K2 + '"/>' +
    '<rect x="26" y="12" width="18" height="44" fill="' + BM + '"/><path d="M26 12a9 8 0 0118 0z" fill="' + B + '"/><path d="M6 30h16M6 42h16M26 26h18M26 40h18" stroke="' + W + '" stroke-opacity=".6" stroke-width="2"/>' +
    '<rect x="46" y="34" width="14" height="22" fill="' + BL + '"/><rect x="50" y="44" width="6" height="12" fill="' + B + '"/>');
  def('siteParking', 'Parking véhicules', 'sites',
    '<rect x="2" y="30" width="60" height="28" rx="2" fill="' + KM + '"/><path d="M14 30v12M28 30v12M42 30v12M14 46v12M28 46v12M42 46v12" stroke="' + W + '" stroke-width="1.6"/>' +
    '<rect x="4" y="33" width="8" height="7" rx="2" fill="' + R + '"/><rect x="17" y="33" width="8" height="7" rx="2" fill="' + B + '"/><rect x="31" y="49" width="8" height="7" rx="2" fill="' + G + '"/><rect x="45" y="49" width="8" height="7" rx="2" fill="' + Y + '"/>' +
    '<path d="M54 30V18" stroke="' + K2 + '" stroke-width="2"/><rect x="45" y="3" width="17" height="17" rx="3" fill="' + B + '"/><path d="M50.5 16V7h4a3 3 0 010 6h-4" fill="none" stroke="' + W + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>');
  def('siteDouane', 'Douane / contrôle', 'sites', shadow +
    '<rect x="6" y="22" width="20" height="34" fill="' + B + '"/><path d="M3 22h26l-3-7H6z" fill="' + BD + '"/><rect x="10" y="28" width="12" height="10" fill="' + BL + '"/><rect x="12" y="44" width="8" height="12" fill="' + BD + '"/>' +
    '<rect x="27" y="38" width="5" height="18" fill="' + K2 + '"/><path d="M32 41h29" stroke="' + R + '" stroke-width="4.5"/><path d="M38 41h6M50 41h6" stroke="' + W + '" stroke-width="4.5"/>');
  def('siteAtelier', 'Atelier / maintenance', 'sites', shadow +
    '<path d="M5 56V26l27-14 27 14v30z" fill="' + KL + '"/><path d="M2 27L32 10l30 17-3 3L32 15 5 30z" fill="' + B + '"/><rect x="18" y="34" width="28" height="22" fill="' + K2 + '"/>' +
    '<path d="M18 38h28M18 42h28" stroke="' + KM + '" stroke-width="1.2"/>' + gear(32, 26, 4.5, Y).replace(/stroke="#1F2937"/g, 'stroke="' + YD + '"'));
  def('siteDataCenter', 'Système d’information', 'sites', shadow +
    '<rect x="7" y="8" width="22" height="48" rx="2" fill="' + K + '"/><rect x="35" y="8" width="22" height="48" rx="2" fill="' + B + '"/>' +
    '<path d="M10 12h16v6H10zM10 21h16v6H10zM10 30h16v6H10zM10 39h16v6H10z" fill="' + K2 + '"/><path d="M38 12h16v6H38zM38 21h16v6H38zM38 30h16v6H38zM38 39h16v6H38z" fill="' + BD + '"/>' +
    '<path d="M23 15h1.5M23 24h1.5M23 33h1.5M51 15h1.5M51 24h1.5M51 33h1.5" stroke="' + G + '" stroke-width="2.2" stroke-linecap="round"/><path d="M23 42h1.5M51 42h1.5" stroke="' + Y + '" stroke-width="2.2" stroke-linecap="round"/>');
  def('siteHub', 'Hub / nœud de réseau', 'sites',
    '<path d="M32 32L8 8M32 32L56 8M32 32L8 56M32 32l24 24" stroke="' + KM + '" stroke-width="6" stroke-linecap="round"/><path d="M32 32L8 8M32 32L56 8M32 32L8 56M32 32l24 24" stroke="' + W + '" stroke-width="1.2" stroke-dasharray="3 3"/>' +
    '<rect x="20" y="20" width="24" height="24" rx="5" fill="' + B + '"/><path d="M25 28h14M25 33h14M25 38h9" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="8" cy="8" r="5.5" fill="' + Y + '"/><circle cx="56" cy="8" r="5.5" fill="' + G + '"/><circle cx="8" cy="56" r="5.5" fill="' + R + '"/><circle cx="56" cy="56" r="5.5" fill="' + G + '"/>');

  def('flatSemi', 'Semi-remorque', 'transport',
    '<rect x="2.5" y="16.5" width="39" height="24" rx="1.5" fill="' + KL + '" stroke="' + KM + '" stroke-width="1.2"/><rect x="2" y="33" width="40" height="4" fill="' + B + '"/><path d="M8 22h14" stroke="' + B + '" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M43 21h10l7 9v12H43z" fill="' + R + '"/><path d="M46 24h6l4.5 6H46z" fill="' + BL + '"/><rect x="2" y="41" width="58" height="3" fill="' + K + '"/>' + wheel(10, 46, 4.6) + wheel(21, 46, 4.6) + wheel(52, 46, 4.6));
  def('flatPorteur', 'Porteur caisse', 'transport',
    '<rect x="2" y="14" width="38" height="28" rx="1.5" fill="' + B + '"/><path d="M8 20h18" stroke="' + W + '" stroke-width="3" stroke-linecap="round"/><path d="M8 26h12" stroke="' + BM + '" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M41 22h11l8 9v11H41z" fill="' + Y + '"/><path d="M44 25h7l5 6H44z" fill="' + BL + '"/><rect x="2" y="42" width="58" height="3" fill="' + K + '"/>' + wheel(12, 47, 5) + wheel(50, 47, 5));
  def('flatUtilitaire', 'Véhicule utilitaire', 'transport',
    '<path d="M3.6 20a4 4 0 014-4h29.4l12 10h8a4 4 0 014 4v13.4H3.6z" fill="' + KL + '" stroke="' + KM + '" stroke-width="1.2"/><path d="M39 18.5l8.4 7.5H39z" fill="' + B + '"/><rect x="3" y="33" width="58" height="4" fill="' + B + '"/>' +
    '<path d="M8 22h14v6H8z" fill="' + BL + '"/>' + wheel(15, 45, 5) + wheel(49, 45, 5));
  def('flatTrain', 'Train de fret', 'transport',
    '<path d="M2 52h60" stroke="' + K + '" stroke-width="2"/><path d="M4 24h16l3 6v14H4z" fill="' + Y + '"/><rect x="7" y="27" width="7" height="6" fill="' + BL + '"/><rect x="4" y="38" width="19" height="3" fill="' + YD + '"/>' +
    '<rect x="25" y="26" width="17" height="16" fill="' + R + '"/><rect x="44" y="26" width="17" height="16" fill="' + G + '"/><path d="M29 26v16M33 26v16M37 26v16M48 26v16M52 26v16M56 26v16" stroke="' + W + '" stroke-opacity=".4" stroke-width="1"/>' +
    wheel(9, 46, 3.4) + wheel(18, 46, 3.4) + wheel(29, 46, 3.4) + wheel(38, 46, 3.4) + wheel(48, 46, 3.4) + wheel(57, 46, 3.4));
  def('flatNavire', 'Porte-conteneurs', 'transport',
    '<path d="M2 54c5-2.5 9-2.5 14 0s9 2.5 14 0 9-2.5 14 0 9 2.5 14 0v6H2z" fill="' + BL + '"/>' +
    '<rect x="44" y="16" width="10" height="20" fill="' + W + '"/><path d="M44 16h10v20H44z" fill="none" stroke="' + KM + '"/><path d="M46 20h6M46 25h6" stroke="' + B + '" stroke-width="2"/>' +
    '<path d="M8 28h9v8H8zM18 28h9v8h-9zM28 28h9v8h-9z" fill="' + R + '"/><path d="M8 20h9v8H8zM28 20h9v8h-9z" fill="' + G + '"/><path d="M18 20h9v8h-9z" fill="' + Y + '"/><path d="M13 12h9v8h-9z" fill="' + B + '"/>' +
    '<path d="M2 36h58l-6 14H8z" fill="' + B + '"/><path d="M5 44h52l-3 6H8z" fill="' + R + '"/>');
  def('flatAvion', 'Avion cargo', 'transport',
    '<path d="M4 34c0-4 4-7 9-7h34l10-11h4l-3 14 2 3H13c-5 0-9-2-9-6z" fill="' + BL + '" stroke="' + BM + '" stroke-width="1.2"/><path d="M57 16h4l-3 14h-6z" fill="' + B + '"/><path d="M5 35h52" stroke="' + BM + '" stroke-width="1.2"/>' +
    '<path d="M26 34l-9 14h7l15-14z" fill="' + B + '"/><path d="M12 29h4M19 29h3M25 29h3M31 29h3M37 29h3M43 29h3" stroke="' + B + '" stroke-width="2.2" stroke-linecap="round"/>' +
    '<rect x="22" y="38" width="10" height="5" rx="2.5" fill="' + K2 + '"/><path d="M6 31a4 3 0 014-3h2v4H6z" fill="' + BL + '"/>');
  def('flatChariot', 'Chariot élévateur', 'transport',
    '<path d="M6 22h18l8 13v12H6z" fill="' + Y + '"/><path d="M10 25h10l5 9H10z" fill="' + BL + '"/><rect x="6" y="40" width="26" height="5" fill="' + YD + '"/>' +
    '<path d="M38 8v40" stroke="' + K + '" stroke-width="4"/><path d="M36 46h22" stroke="' + K + '" stroke-width="3"/><rect x="42" y="38" width="16" height="4" fill="' + YD + '"/>' +
    '<rect x="43" y="26" width="14" height="12" fill="' + Y + '"/><path d="M50 26v12" stroke="' + YD + '" stroke-width="1.5"/>' + wheel(13, 48, 5.5) + wheel(29, 49, 4));
  def('flatVoiture', 'Véhicule neuf', 'transport',
    '<path d="M3 38c0-3 2-5 5-6l8-9a6 6 0 014-2h20a6 6 0 014 2l8 9c3 1 9 2 9 6v6H3z" fill="' + R + '"/><path d="M19 24h11v8H12zM33 24h9l7 8H33z" fill="' + BL + '"/>' +
    '<path d="M3 40h58" stroke="' + RD + '" stroke-width="2"/>' + wheel(16, 45, 5.5) + wheel(48, 45, 5.5));
  def('flatConteneur', 'Conteneur maritime', 'transport',
    '<path d="M4 22l10-8h46l-10 8z" fill="' + RM + '"/><path d="M50 22l10-8v30l-10 8z" fill="' + RD + '"/><rect x="4" y="22" width="46" height="30" fill="' + R + '"/>' +
    '<path d="M10 26v22M16 26v22M22 26v22M28 26v22M34 26v22M40 26v22M46 26v22" stroke="' + RD + '" stroke-width="2"/>');
  def('flatColis', 'Colis', 'transport',
    '<path d="M8 22l24-12 24 12-24 12z" fill="' + YM + '"/><path d="M8 22v26l24 12V34z" fill="' + Y + '"/><path d="M56 22v26L32 60V34z" fill="' + YD + '"/>' +
    '<path d="M20 16l24 12v8" fill="none" stroke="' + W + '" stroke-width="3"/><rect x="38" y="44" width="10" height="6" fill="' + W + '" transform="rotate(-27 43 47)"/>');


  /* ---------- Personnes (avatars illustrés) ---------- */
  function avatar(o) {
    const st = o.st, voile = st === 'voile', fonce = lum(o.skin) < 0.3;
    let s = '<circle cx="32" cy="32" r="30" fill="' + o.bg + '"/>';
    if (st === 'long') s += '<path d="M18 30C17 14 25 9 32 9C40 9 47 14 46 30L48.5 50C40 53.5 24 53.5 15.5 50Z" fill="' + o.hair + '"/>';
    if (st === 'carre') s += '<path d="M19.5 31C18.5 15 25 10 32 10C39 10 45.5 15 44.5 31L45.5 41C39.5 43 24.5 43 18.5 41Z" fill="' + o.hair + '"/>';
    if (st === 'frange') s += '<path d="M19.5 31C18.5 15 25 10 32 10C39 10 45.5 15 44.5 31L45 39.5C39.5 41.2 24.5 41.2 19 39.5Z" fill="' + o.hair + '"/>';
    if (st === 'tresses') s += '<path d="M19 30C18 15 25 10 32 10C39 10 46 15 45 30L46.5 50C41 52 23 52 17.5 50Z" fill="' + o.hair + '"/>' +
      '<g fill="none" stroke="#FFFFFF" stroke-opacity=".22" stroke-width="1.1" stroke-dasharray="2.2 1.6"><path d="M20 31V49M23.2 33V50M40.8 33V50M44 31V49"/></g>';
    if (st === 'queue') s += '<path d="M40 15C49.5 14 53.5 22.5 50.5 37C48.6 30 45.8 24.8 40.6 22.6Z" fill="' + o.hair + '"/>';
    if (st === 'afro') s += '<ellipse cx="32" cy="23" rx="17" ry="15" fill="' + o.hair + '"/>';
    s += '<path d="M14 56C15.5 47.5 22 43.5 32 43.5C42 43.5 48.5 47.5 50 56A30 30 0 0 1 14 56Z" fill="' + o.shirt + '"/>';
    if (voile) {
      /* voile : couvre les cheveux, les oreilles et le cou, encadre le visage */
      s += '<path d="M32 7C20.5 7 14.6 16 15 28C15.3 36 17.2 41 20.5 44C15 46.6 12.6 50.4 12.2 56A30 30 0 0 0 51.8 56C51.4 50.4 49 46.6 43.5 44C46.8 41 48.7 36 49 28C49.4 16 43.5 7 32 7Z" fill="' + o.voile + '"/>';
      s += '<path d="M20.5 44C25 47.2 39 47.2 43.5 44" fill="none" stroke="#000000" stroke-opacity=".18" stroke-width="1.3"/>';
      s += '<ellipse cx="32" cy="28" rx="11.6" ry="13.6" fill="#000000" fill-opacity=".16"/>';
    } else {
      s += '<path d="M28 35H36V44.2C34 45.8 30 45.8 28 44.2Z" fill="' + o.skinD + '"/>';
      s += '<path d="M27.2 44.2L32 49.2L36.8 44.2" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" opacity=".9"/>';
      s += '<ellipse cx="22.2" cy="28.5" rx="1.9" ry="2.9" fill="' + o.skinD + '"/><ellipse cx="41.8" cy="28.5" rx="1.9" ry="2.9" fill="' + o.skinD + '"/>';
    }
    s += '<ellipse cx="32" cy="27.5" rx="10" ry="12" fill="' + o.skin + '"/>';
    if (st === 'court' || st === 'barbe' || st === 'lunettes') s += '<path d="M21.6 27C20.4 15.5 26 11 32.5 11C39.5 11 44.2 15.6 42.5 27C41.6 21 38 18.4 32 18.8C26.6 19 23.2 21.6 21.6 27Z" fill="' + o.hair + '"/>';
    if (st === 'long' || st === 'carre' || st === 'tresses') s += '<path d="M21.8 27.5C21 16.5 26 12 32 12C38.6 12 43.6 16.4 42.4 27.5C39.8 21 35.5 19 29.5 19.6C25.8 20 23.2 23 21.8 27.5Z" fill="' + o.hair + '"/>';
    if (st === 'chignon') s += '<circle cx="32" cy="10" r="5.6" fill="' + o.hair + '"/><path d="M21.8 27C21 16.5 26 12.5 32 12.5C38.6 12.5 43.4 16.6 42.3 27C40.4 21.5 36.6 18.6 32 18.8C27.2 18.8 23.4 21.6 21.8 27Z" fill="' + o.hair + '"/>';
    if (st === 'boucles') s += '<g fill="' + o.hair + '"><circle cx="22.5" cy="22" r="5"/><circle cx="26.5" cy="16" r="5.6"/><circle cx="32.5" cy="13.5" r="6"/><circle cx="38.5" cy="16" r="5.6"/><circle cx="42" cy="22.5" r="4.8"/><circle cx="21.5" cy="28" r="3.4"/><circle cx="42.6" cy="28.4" r="3.2"/></g>';
    if (st === 'afro') s += '<path d="M21.6 26C21 16.5 25.8 12.4 32 12.4C38.2 12.4 43 16.5 42.4 26C40.4 20.6 36.6 18.4 32 18.4C27.4 18.4 23.6 20.6 21.6 26Z" fill="' + o.hair + '"/>';
    if (st === 'ras' || st === 'kufi') s += '<path d="M22 24.5C22 16 26.5 13.2 32 13.2C37.5 13.2 42 16 42 24.5C40.2 20 36.6 18 32 18C27.4 18 23.8 20 22 24.5Z" fill="' + o.hair + '"/>';
    if (st === 'raie') s += '<path d="M21.6 27C20.5 15 26 10.8 32.5 10.8C39.6 10.8 44.4 15.4 42.6 27C41.8 22.6 40.4 19.8 37.8 18.2C33 21.4 26.4 21.6 21.6 27Z" fill="' + o.hair + '"/>';
    if (st === 'frange') s += '<path d="M21.6 27.5C20.8 16 25.8 11.6 32 11.6C38.2 11.6 43.2 16 42.4 27.5L42 23.2C35.4 24.2 28.6 24.2 22 23.2Z" fill="' + o.hair + '"/>';
    if (st === 'queue') s += '<path d="M21.8 27C21 16.5 26 12 32 12C38.6 12 43.6 16.4 42.4 27C40.6 20.4 36.6 17.8 32 17.8C27.4 17.8 23.6 20.4 21.8 27Z" fill="' + o.hair + '"/><circle cx="42.2" cy="19.6" r="1.9" fill="' + o.tie + '"/>';
    if (st === 'turban') s += '<path d="M20.6 24.5C19.4 14.5 24.6 8 32 6.8C39.4 8 44.6 14.5 43.4 24.5C40.2 21.4 36.2 20.4 32 20.4C27.8 20.4 23.8 21.4 20.6 24.5Z" fill="' + o.turban + '"/>' +
      '<g fill="none" stroke="#000000" stroke-opacity=".2" stroke-width="1.2" stroke-linecap="round"><path d="M22.2 22.2C25.2 16.6 29.2 13 33.6 11.2M41.8 22.2C38.8 16.6 34.8 13 30.4 11.2"/></g>';
    if (st === 'kufi') s += '<path d="M22 21.2C22.2 13.8 26.8 10.6 32 10.6C37.2 10.6 41.8 13.8 42 21.2C37.6 19.8 26.4 19.8 22 21.2Z" fill="' + o.cap + '"/><path d="M22.6 18.4C27.4 17.2 36.6 17.2 41.4 18.4" fill="none" stroke="#000000" stroke-opacity=".14" stroke-width="1.1" stroke-dasharray="1.4 1.4"/>';
    if (fonce) s += '<ellipse cx="28" cy="27.6" rx="2.1" ry="1.6" fill="#FFFFFF" fill-opacity=".85"/><ellipse cx="36" cy="27.6" rx="2.1" ry="1.6" fill="#FFFFFF" fill-opacity=".85"/>';
    s += '<circle cx="28" cy="27.6" r="1.3" fill="#1F2937"/><circle cx="36" cy="27.6" r="1.3" fill="#1F2937"/>';
    if (st === 'barbe' || o.beard) s += '<path d="M22.2 28.5C22.6 37.5 27 41 32 41C37 41 41.4 37.5 41.8 28.5C40.4 33.5 37.4 35.8 32 35.8C26.6 35.8 23.6 33.5 22.2 28.5Z" fill="' + o.hair + '"/><path d="M28 32.2Q32 30.4 36 32.2Q32 33.4 28 32.2Z" fill="' + o.hair + '"/>';
    s += '<path d="M29 33.4Q32 35.6 35 33.4" fill="none" stroke="' + (st === 'barbe' || o.beard ? '#F3E3D6' : fonce ? '#D9A08A' : '#8A4B36') + '" stroke-width="1.3" stroke-linecap="round"/>';
    if (st === 'lunettes' || o.glasses) s += '<g fill="none" stroke="' + (fonce ? '#0B0F14' : '#1F2937') + '" stroke-width="1.4"><circle cx="27.6" cy="27.6" r="3.7"/><circle cx="36.4" cy="27.6" r="3.7"/><path d="M31.3 27.4H32.7M23.9 27.2L22.2 26.6M40.1 27.2L41.8 26.6"/></g>';
    return s;
  }
  function lum(h) { const n = parseInt(String(h).slice(1, 7), 16); return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; }
  [['avatarHomme1', 'Personne 1', { bg: '#DCE7F5', skin: '#F2C9A7', skinD: '#E2B08C', hair: '#3B2A20', shirt: '#2F5D9A', st: 'barbe' }],
    ['avatarFemme1', 'Personne 2', { bg: '#F3E1DA', skin: '#F4CDB0', skinD: '#E4B594', hair: '#4A2E22', shirt: '#E9EDF2', st: 'long' }],
    ['avatarHomme2', 'Personne 3', { bg: '#E1E8EF', skin: '#EFC5A3', skinD: '#DDAE8A', hair: '#5A3B26', shirt: '#1F3B63', st: 'court' }],
    ['avatarFemme2', 'Personne 4', { bg: '#F1E4D8', skin: '#D9A47C', skinD: '#C68F67', hair: '#2B1B14', shirt: '#B8483E', st: 'long' }],
    ['avatarHomme3', 'Personne 5', { bg: '#E3E6EA', skin: '#8D5A3B', skinD: '#7A4A2F', hair: '#1A1311', shirt: '#2D2F36', st: 'barbe' }],
    ['avatarFemme3', 'Personne 6', { bg: '#EFE3DC', skin: '#F0C6A6', skinD: '#DFAF8C', hair: '#7A4B2C', shirt: '#5F7FA8', st: 'carre' }],
    ['avatarHomme4', 'Personne 7', { bg: '#DDE6EE', skin: '#F1CBAC', skinD: '#E0B392', hair: '#2E2A28', shirt: '#405A78', st: 'lunettes' }],
    ['avatarFemme4', 'Personne 8', { bg: '#EADFD6', skin: '#7E4E33', skinD: '#6C4029', hair: '#1D1512', shirt: '#C9A227', st: 'boucles' }],
    ['avatarHomme5', 'Personne 9', { bg: '#E4E7EB', skin: '#C68B62', skinD: '#B2784F', hair: '#231A16', shirt: '#3E6B4A', st: 'court', beard: true }],
    ['avatarFemme5', 'Personne 10', { bg: '#F2E2E2', skin: '#F2CFB4', skinD: '#E2B898', hair: '#B07A3E', shirt: '#7A5AA6', st: 'chignon' }],
    /* toutes les origines, avec ou sans voile, tous les âges */
    ['avatarFemme6', 'Personne 11', { bg: '#E3EAF3', skin: '#F2CBAA', skinD: '#E0B290', shirt: '#E9EDF2', st: 'voile', voile: '#1F3B63' }],
    ['avatarFemme7', 'Personne 12', { bg: '#F3E3E6', skin: '#6B4229', skinD: '#5A3621', shirt: '#2D2F36', st: 'voile', voile: '#7A1F3D' }],
    ['avatarFemme8', 'Personne 13', { bg: '#E2EEE6', skin: '#C68B62', skinD: '#B2784F', shirt: '#F4EFE6', st: 'voile', voile: '#2F6B4F' }],
    ['avatarFemme9', 'Personne 14', { bg: '#F1E9DC', skin: '#8D5A3B', skinD: '#7A4A2F', shirt: '#1F3B63', st: 'voile', voile: '#C8B08A' }],
    ['avatarFemme10', 'Personne 15', { bg: '#ECE6F3', skin: '#F7DCC8', skinD: '#E8C4AA', shirt: '#5B4A8A', st: 'voile', voile: '#2D2F36' }],
    ['avatarHomme6', 'Personne 16', { bg: '#E1E8EF', skin: '#5A3825', skinD: '#4A2D1D', hair: '#14100E', shirt: '#2F5D9A', st: 'ras' }],
    ['avatarFemme11', 'Personne 17', { bg: '#F3E6DA', skin: '#4E301F', skinD: '#3F2618', hair: '#16110F', shirt: '#D97706', st: 'afro' }],
    ['avatarFemme12', 'Personne 18', { bg: '#E6EEF0', skin: '#6E452C', skinD: '#5E3A24', hair: '#1A1311', shirt: '#0F766E', st: 'tresses' }],
    ['avatarHomme7', 'Personne 19', { bg: '#E4E7EB', skin: '#F1D2B0', skinD: '#E2BC96', hair: '#15161A', shirt: '#334155', st: 'raie' }],
    ['avatarFemme13', 'Personne 20', { bg: '#F2E4EA', skin: '#F3D5B5', skinD: '#E5BF9C', hair: '#121316', shirt: '#BE3A5A', st: 'frange' }],
    ['avatarFemme14', 'Personne 21', { bg: '#E3ECF4', skin: '#EBCBA8', skinD: '#DAB48F', hair: '#1B1A1D', shirt: '#2563EB', st: 'queue', tie: '#DC2626' }],
    ['avatarHomme8', 'Personne 22', { bg: '#EFE6DD', skin: '#F7DCC8', skinD: '#E8C3A8', hair: '#B5562B', shirt: '#15803D', st: 'barbe' }],
    ['avatarFemme15', 'Personne 23', { bg: '#F4EEDC', skin: '#F8DDC9', skinD: '#EAC6AD', hair: '#D9B56A', shirt: '#0F4C81', st: 'long' }],
    ['avatarHomme9', 'Personne 24', { bg: '#F3E8DC', skin: '#B57A55', skinD: '#A06846', hair: '#1D1512', shirt: '#E9EDF2', st: 'turban', turban: '#E07B2A', beard: true }],
    ['avatarHomme10', 'Personne 25', { bg: '#E6EBE4', skin: '#6E452C', skinD: '#5E3A24', hair: '#16110F', shirt: '#E9EDF2', st: 'kufi', cap: '#F8FAFC', beard: true }],
    ['avatarHomme11', 'Personne 26', { bg: '#E4E7EB', skin: '#F1CBAC', skinD: '#E0B392', hair: '#D9DCDF', shirt: '#6B7280', st: 'court', glasses: true }],
    ['avatarFemme16', 'Personne 27', { bg: '#EFE6DF', skin: '#C9946C', skinD: '#B6815A', hair: '#BFC3C7', shirt: '#9F1239', st: 'chignon' }],
    ['avatarHomme12', 'Personne 28', { bg: '#E7E3EF', skin: '#D9A47C', skinD: '#C68F67', hair: '#201815', shirt: '#1F2937', st: 'court', beard: true, glasses: true }]
  ].forEach(function (a) { def(a[0], a[1], 'acteurs', avatar(a[2])); });

  /* ---------- Kanban et 5S ---------- */
  def('kbCible', 'Cible', 'amelioration', '<circle cx="30" cy="34" r="27" fill="#1E2A4A"/><circle cx="30" cy="34" r="20.5" fill="#FFFFFF"/><circle cx="30" cy="34" r="14.5" fill="#1E2A4A"/><circle cx="30" cy="34" r="8.5" fill="#FFFFFF"/><circle cx="30" cy="34" r="3.6" fill="#1E2A4A"/>' +
    '<path d="M30.5 33.5L55 9" stroke="#1E2A4A" stroke-width="3.2" stroke-linecap="round"/><path d="M50.5 6.5L56.5 2.5L57.5 8.5L61.5 10.5L56 13.5L51 13Z" fill="#E4572E"/><path d="M53 11L60 4" stroke="#B83A1A" stroke-width="1.4"/>');
  def('kbTaches', 'Tâches', 'amelioration', '<rect x="12" y="8" width="40" height="50" rx="6" fill="#2563EB"/><rect x="17" y="15" width="30" height="38" rx="3" fill="#FFFFFF"/><rect x="23" y="4" width="18" height="10" rx="4" fill="#1D4ED8"/><path d="M22 27l4 4 7-8M22 42h12" stroke="#2563EB" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M41 44l9-15 4 2.4-9 15-5 2.4z" fill="#1D4ED8"/>');
  def('kbEnCours', 'En cours', 'amelioration', '<path d="M16 9.5C16 6 19.8 4 22.8 5.9L55.6 27.7C58.4 29.6 58.4 34.4 55.6 36.3L22.8 58.1C19.8 60 16 58 16 54.5Z" fill="#1F6FE5"/>');
  def('kbRevue', 'En revue', 'amelioration', '<circle cx="32" cy="32" r="27" fill="#F5B30F"/><path d="M32 15V32L43 39" stroke="#FFFFFF" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  def('kbFait', 'Terminé', 'amelioration', '<circle cx="32" cy="32" r="27" fill="#22A045"/><path d="M19.5 33L28 41.5L45 23.5" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  def('kbListe', 'Liste', 'interne', '<g fill="#FFFFFF"><rect x="6" y="12" width="9" height="9" rx="2"/><rect x="6" y="27.5" width="9" height="9" rx="2"/><rect x="6" y="43" width="9" height="9" rx="2"/><rect x="21" y="13.5" width="37" height="6" rx="3"/><rect x="21" y="29" width="37" height="6" rx="3"/><rect x="21" y="44.5" width="37" height="6" rx="3"/></g>');
  def('kbPlay', 'Lecture', 'interne', '<circle cx="32" cy="32" r="28" fill="#FFFFFF"/><path d="M25.5 19.5C25.5 17.5 27.6 16.3 29.3 17.4L46.2 29.6C47.7 30.7 47.7 33.3 46.2 34.4L29.3 46.6C27.6 47.7 25.5 46.5 25.5 44.5Z" fill="#1F6FE5"/>');
  def('kbLoupe', 'Loupe', 'interne', '<circle cx="27" cy="27" r="17" fill="none" stroke="#FFFFFF" stroke-width="7"/><path d="M40 40L56 56" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>');
  def('kbCheck', 'Validé', 'interne', '<circle cx="32" cy="32" r="28" fill="#FFFFFF"/><path d="M19.5 33L28 41.5L45 23.5" stroke="#2E9E4B" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  def('kbTrophee', 'Trophée', 'amelioration', '<path d="M18 8H46V24C46 33 40 40 32 40C24 40 18 33 18 24Z" fill="#F5B30F"/><path d="M18 13H8C8 24 13 30 21 31" fill="none" stroke="#E09A06" stroke-width="4.5" stroke-linejoin="round"/><path d="M46 13H56C56 24 51 30 43 31" fill="none" stroke="#E09A06" stroke-width="4.5" stroke-linejoin="round"/>' +
    '<path d="M27 39H37L36 47H28Z" fill="#E09A06"/><rect x="19" y="47" width="26" height="9" rx="2.5" fill="#B7791F"/><rect x="15" y="55" width="34" height="5" rx="2" fill="#8A5A12"/><path d="M25 12V24C25 29 28 32.5 31 33.5" stroke="#FFE7A3" stroke-width="3" fill="none" stroke-linecap="round"/>');
  def('kbCalendrier', 'Calendrier', 'amelioration', '<rect x="7" y="11" width="50" height="46" rx="7" fill="#FFFFFF" stroke="#1F6FE5" stroke-width="4"/><path d="M7 25H57" stroke="#1F6FE5" stroke-width="4"/><rect x="7" y="11" width="50" height="14" rx="7" fill="#1F6FE5"/><path d="M20 6V16M44 6V16" stroke="#1E2A4A" stroke-width="4.5" stroke-linecap="round"/><g fill="#1F6FE5"><rect x="15" y="32" width="8" height="7" rx="1.5"/><rect x="28" y="32" width="8" height="7" rx="1.5"/><rect x="41" y="32" width="8" height="7" rx="1.5"/><rect x="15" y="44" width="8" height="7" rx="1.5"/><rect x="28" y="44" width="8" height="7" rx="1.5"/></g>');
  def('kbJauge', 'Jauge', 'amelioration', '<path d="M8 44A24 24 0 0 1 56 44" fill="none" stroke="#E5E7EB" stroke-width="10" stroke-linecap="round"/><path d="M8 44A24 24 0 0 1 47 26" fill="none" stroke="#22A045" stroke-width="10" stroke-linecap="round"/><path d="M32 44L45 28" stroke="#1E2A4A" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="44" r="5.5" fill="#1E2A4A"/>');
  def('kbAtelier', 'Atelier', 'amelioration', '<path d="M5 56V26L19 18V26L33 18V26L47 18V12H57V56Z" fill="#5C6B86"/><rect x="11" y="36" width="10" height="9" rx="1.5" fill="#FFFFFF"/><rect x="27" y="36" width="10" height="9" rx="1.5" fill="#FFFFFF"/><rect x="43" y="36" width="9" height="20" rx="1.5" fill="#F5B30F"/><path d="M50 8C50 5 53 4 54 6" stroke="#9CA3AF" stroke-width="2.5" fill="none" stroke-linecap="round"/>');
  def('cs5S', 'Pastille 5S', 'amelioration', '<circle cx="32" cy="32" r="29" fill="#1E2A4A"/>' +
    [[0, '#DC2626'], [72, '#F28C1A'], [144, '#E9B10A'], [216, '#2E9E4B'], [288, '#1F6FE5']].map(function (q) { const a = (q[0] - 90) * Math.PI / 180; return '<circle cx="' + (32 + 20 * Math.cos(a)).toFixed(1) + '" cy="' + (32 + 20 * Math.sin(a)).toFixed(1) + '" r="6.2" fill="' + q[1] + '" stroke="#FFFFFF" stroke-width="1.6"/>'; }).join('') +
    '<text x="32" y="38" font-family="Arial, sans-serif" font-size="17" font-weight="700" text-anchor="middle" fill="#FFFFFF">5S</text>');
  /* ---------- Analyse de déroulement, 3M, DDMRP, Gemba, management visuel ---------- */
  const AD = { op: '#2E9E4B', tr: '#1F6FE5', co: '#F28C1A', at: '#DC2626', st: '#7C3AED', vide: '#C7CED8' };
  const adShape = {
    Op: function (f) { return '<circle cx="32" cy="32" r="22" ' + f + '/>'; },
    Tr: function (f) { return '<path d="M7 23H35V11L58 32L35 53V41H7Z" ' + f + ' stroke-linejoin="round"/>'; },
    Co: function (f) { return '<rect x="11" y="11" width="42" height="42" rx="3" ' + f + '/>'; },
    At: function (f) { return '<path d="M13 10H31C45 10 55 20 55 32C55 44 45 54 31 54H13Z" ' + f + '/>'; },
    St: function (f) { return '<path d="M7 12H57L32 55Z" ' + f + ' stroke-linejoin="round"/>'; }
  };
  [['Op', 'Opération', AD.op], ['Tr', 'Transport', AD.tr], ['Co', 'Contrôle', AD.co], ['At', 'Attente', AD.at], ['St', 'Stockage', AD.st]].forEach(function (q) {
    def('ad' + q[0], q[1], 'amelioration', adShape[q[0]]('fill="' + q[2] + '"'));
    def('ad' + q[0] + '0', q[1] + ' (vide)', 'interne', adShape[q[0]]('fill="none" stroke="' + AD.vide + '" stroke-width="3.5"'));
  });
  const sym = function (k, cx, cy, s, c) { return '<g transform="translate(' + (cx - s / 2) + ' ' + (cy - s / 2) + ') scale(' + (s / 64) + ')">' + adShape[k]('fill="' + c + '" stroke="#FFFFFF" stroke-width="5"') + '</g>'; };
  def('adIcone', 'Analyse de déroulement', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#1E2A4A"/><path d="M19 13L45 24L19 37L45 50" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="3 3"/>' +
    sym('Op', 19, 13, 17, AD.op) + sym('Tr', 45, 24, 18, AD.tr) + sym('Co', 19, 37, 16, AD.co) + sym('St', 45, 50, 17, AD.st));
  def('mmMuda', 'Muda (gaspillage)', 'amelioration', '<circle cx="32" cy="32" r="28" fill="#DC2626"/><path d="M20 22H44M28 22V18H36V22M23 22L25 47H39L41 22" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 28V41M34 28V41" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>');
  def('mmMura', 'Mura (irrégularité)', 'amelioration', '<circle cx="32" cy="32" r="28" fill="#F28C1A"/><path d="M12 38L20 22L28 42L36 18L44 40L52 28" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>');
  def('mmMuri', 'Muri (surcharge)', 'amelioration', '<circle cx="32" cy="32" r="28" fill="#1F6FE5"/><path d="M25 22A7 7 0 1 1 39 22" fill="none" stroke="#FFFFFF" stroke-width="4"/><path d="M19 26H45L49 48H15Z" fill="#FFFFFF"/><path d="M27 39H37" stroke="#1F6FE5" stroke-width="3.5" stroke-linecap="round"/>');
  def('mm3', 'Les 3M', 'amelioration', '<circle cx="21" cy="23" r="16" fill="#DC2626" opacity=".92"/><circle cx="43" cy="23" r="16" fill="#F28C1A" opacity=".92"/><circle cx="32" cy="42" r="16" fill="#1F6FE5" opacity=".92"/>' +
    '<g font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle"><text x="16" y="22">M</text><text x="48" y="22">M</text><text x="32" y="51">M</text></g>');
  def('ddBuffer', 'Tampon DDMRP', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#1E2A4A"/><rect x="15" y="9" width="24" height="15" rx="3" fill="#2E9E4B"/><rect x="15" y="24" width="24" height="16" fill="#F5B30F"/><rect x="15" y="40" width="24" height="15" rx="3" fill="#DC2626"/>' +
    '<path d="M15 24H39M15 40H39" stroke="#1E2A4A" stroke-width="1.5"/><path d="M55 31L45 26V36Z" fill="#FFFFFF"/><path d="M41 31H50" stroke="#FFFFFF" stroke-width="2.5"/>');
  def('ddAlerte', 'Alerte', 'amelioration', '<circle cx="32" cy="32" r="27" fill="#DC2626"/><path d="M32 17V36" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="46" r="3.8" fill="#FFFFFF"/>');
  def('ddBaisse', 'Baisse', 'amelioration', '<circle cx="32" cy="32" r="27" fill="#22A045"/><path d="M32 16V45M21 35L32 46L43 35" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>');
  def('gbMarche', 'Gemba walk', 'amelioration', '<circle cx="32" cy="32" r="30" fill="#1E2A4A"/><path d="M14 50C24 46 28 36 22 28C17 21 26 14 34 18C42 22 39 32 46 36C51 39 52 44 50 50" fill="none" stroke="#7FA7D9" stroke-width="2.5" stroke-dasharray="3.5 3"/>' +
    '<g fill="#FFFFFF"><ellipse cx="21" cy="41" rx="4.6" ry="7" transform="rotate(-18 21 41)"/><circle cx="17.5" cy="31.5" r="1.7"/><circle cx="20.5" cy="30.5" r="1.7"/><circle cx="23.5" cy="31" r="1.6"/><ellipse cx="39" cy="27" rx="4.6" ry="7" transform="rotate(18 39 27)"/><circle cx="36.5" cy="17.5" r="1.7"/><circle cx="39.6" cy="17" r="1.7"/><circle cx="42.6" cy="18.2" r="1.6"/></g>' +
    '<path d="M48 9C44.7 9 42 11.6 42 15C42 19.5 48 26 48 26C48 26 54 19.5 54 15C54 11.6 51.3 9 48 9Z" fill="#DC2626"/><circle cx="48" cy="15" r="2.4" fill="#FFFFFF"/>');
  def('mvTableau', 'Management visuel', 'amelioration', '<rect x="2" y="6" width="60" height="44" rx="6" fill="#1E2A4A"/><rect x="6" y="10" width="52" height="36" rx="3" fill="#FFFFFF"/><path d="M28 50L24 60M36 50L40 60" stroke="#1E2A4A" stroke-width="3.5" stroke-linecap="round"/>' +
    '<circle cx="14" cy="18" r="4" fill="#DC2626"/><circle cx="14" cy="28" r="4" fill="#F5B30F"/><circle cx="14" cy="38" r="4" fill="#22A045"/><g fill="#1F6FE5"><rect x="24" y="30" width="5" height="11" rx="1"/><rect x="31" y="24" width="5" height="17" rx="1"/><rect x="38" y="27" width="5" height="14" rx="1"/><rect x="45" y="19" width="5" height="22" rx="1"/></g><path d="M23 20L33 15L42 18L52 12" fill="none" stroke="#22A045" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>');
  def('mvCroix', 'Sécurité', 'amelioration', '<circle cx="32" cy="32" r="27" fill="#22A045"/><path d="M26 14H38V26H50V38H38V50H26V38H14V26H26Z" fill="#FFFFFF"/>');
  def('mvHausse', 'Hausse', 'amelioration', '<circle cx="32" cy="32" r="27" fill="#1F6FE5"/><path d="M15 42L27 30L35 37L49 22" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 21H50V31" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>');
  def('plIcone', 'Plan 2D', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#1F4E79"/><g stroke="#FFFFFF" stroke-opacity=".18" stroke-width="1"><path d="M2 14H62M2 26H62M2 38H62M2 50H62M14 2V62M26 2V62M38 2V62M50 2V62"/></g>' +
    '<path d="M10 12H54V46H10Z" fill="none" stroke="#FFFFFF" stroke-width="3.5"/><path d="M30 12V30H10M30 30H40V46" fill="none" stroke="#FFFFFF" stroke-width="2.2"/><rect x="35" y="16" width="15" height="5" fill="#93C5FD"/><rect x="35" y="23" width="15" height="5" fill="#93C5FD"/>' +
    '<path d="M10 54H54" stroke="#FBBF24" stroke-width="3"/><path d="M10 50V58M54 50V58M21 52V56M32 52V56M43 52V56" stroke="#FBBF24" stroke-width="2"/>');
  def('spIcone', 'Diagramme spaghetti', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/><g fill="#B9C3D1"><rect x="9" y="9" width="14" height="10" rx="2"/><rect x="41" y="9" width="14" height="10" rx="2"/><rect x="9" y="45" width="14" height="10" rx="2"/><rect x="41" y="45" width="14" height="10" rx="2"/><rect x="25" y="27" width="14" height="10" rx="2"/></g>' +
    '<path d="M16 14C30 10 46 8 48 14S20 30 32 32 52 44 48 50 14 56 16 50 34 24 48 18" fill="none" stroke="#DC2626" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>');
  def('mindIcone', 'Mind map', 'amelioration', '<path d="M32 32L12 14M32 32L52 14M32 32L10 44M32 32L54 46M32 32L32 56" stroke="#9AA8BC" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="12" cy="13" r="8" fill="#2E9E4B"/><circle cx="52" cy="13" r="8" fill="#F28C1A"/><circle cx="9" cy="45" r="8" fill="#1F6FE5"/><circle cx="55" cy="46" r="8" fill="#7C3AED"/><circle cx="32" cy="56" r="7" fill="#14A3A0"/><circle cx="32" cy="32" r="13" fill="#1E2A4A"/><circle cx="32" cy="32" r="5" fill="#FFFFFF"/>');
  def('yzIcone', 'Yamazumi', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/>' +
    '<rect x="9" y="38" width="10" height="16" fill="#22A045"/><rect x="9" y="30" width="10" height="8" fill="#F5B30F"/><rect x="9" y="24" width="10" height="6" fill="#DC2626"/>' +
    '<rect x="21" y="34" width="10" height="20" fill="#22A045"/><rect x="21" y="26" width="10" height="8" fill="#F5B30F"/><rect x="21" y="18" width="10" height="8" fill="#22A045"/>' +
    '<rect x="33" y="40" width="10" height="14" fill="#22A045"/><rect x="33" y="34" width="10" height="6" fill="#DC2626"/><rect x="33" y="28" width="10" height="6" fill="#F5B30F"/>' +
    '<rect x="45" y="36" width="10" height="18" fill="#22A045"/><rect x="45" y="30" width="10" height="6" fill="#DC2626"/><rect x="45" y="22" width="10" height="8" fill="#22A045"/><rect x="45" y="12" width="10" height="10" fill="#F5B30F"/>' +
    '<path d="M6 21H58" stroke="#1E2A4A" stroke-width="2.2" stroke-dasharray="3 2.5"/><path d="M6 55H58" stroke="#1E2A4A" stroke-width="2.5"/>');
  def('trsIcone', 'TRS', 'amelioration', '<circle cx="32" cy="32" r="30" fill="#1E2A4A"/>' +
    '<path d="M12 38A20 20 0 0 1 22 20.68" fill="none" stroke="#DC2626" stroke-width="7"/><path d="M22 20.68A20 20 0 0 1 42 20.68" fill="none" stroke="#F5B30F" stroke-width="7"/><path d="M42 20.68A20 20 0 0 1 52 38" fill="none" stroke="#22A045" stroke-width="7"/>' +
    '<path d="M32 38L44.3 27.7" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="38" r="3.8" fill="#FFFFFF"/>' +
    '<text x="32" y="55" font-family="Arial, sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#FFFFFF">TRS</text>');
  def('qqIcone', 'QQOQCCP', 'amelioration', ['#1F6FE5', '#2E9E4B', '#F28C1A', '#7C3AED', '#DC2626', '#14A3A0', '#E9B10A'].map(function (c, i) {
    const a = (-90 + i * 360 / 7) * Math.PI / 180;
    return '<path d="M32 32L' + (32 + 23 * Math.cos(a)).toFixed(1) + ' ' + (32 + 23 * Math.sin(a)).toFixed(1) + '" stroke="#B9C3D1" stroke-width="2.5"/><circle cx="' + (32 + 23 * Math.cos(a)).toFixed(1) + '" cy="' + (32 + 23 * Math.sin(a)).toFixed(1) + '" r="7" fill="' + c + '"/>';
  }).join('') + '<circle cx="32" cy="32" r="14" fill="#1E2A4A"/><text x="32" y="39" font-family="Arial, sans-serif" font-size="20" font-weight="700" text-anchor="middle" fill="#FFFFFF">?</text>');
  def('vocIcone', 'Voix du client', 'amelioration', '<path d="M9 5H43A6 6 0 0 1 49 11V31A6 6 0 0 1 43 37H24L14 46V37H9A6 6 0 0 1 3 31V11A6 6 0 0 1 9 5Z" fill="#1F6FE5"/>' +
    '<path d="M11 15H41M11 22H35M11 29H25" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="44" r="7" fill="#F28C1A"/><path d="M39 62A12 12 0 0 1 63 62Z" fill="#F28C1A"/>');
  def('cpIcone', '5 Pourquoi', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#1E2A4A"/>' +
    '<text x="22" y="45" font-family="Arial, sans-serif" font-size="34" font-weight="700" text-anchor="middle" fill="#FFFFFF">5</text><text x="44" y="45" font-family="Arial, sans-serif" font-size="34" font-weight="700" text-anchor="middle" fill="#FBBF24">?</text>' +
    '<path d="M10 53H54" stroke="#DC2626" stroke-width="3.5" stroke-linecap="round"/>');
  def('qseIcone', 'QSE', 'amelioration', '<path d="M32 3L56 12V30C56 46 45 56 32 61C19 56 8 46 8 30V12Z" fill="#1E2A4A"/>' +
    '<text x="32" y="29" font-family="Arial, sans-serif" font-size="14" font-weight="700" text-anchor="middle" fill="#FFFFFF">QSE</text>' +
    '<path d="M21 39L29 47L44 32" fill="none" stroke="#22A045" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>');
  def('rqIcone', 'Évaluation des risques', 'amelioration', (function () {
    let o = '';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = (4 - i) * (j + 1), c = v >= 12 ? '#DC2626' : v >= 8 ? '#F28C1A' : v >= 4 ? '#F5B30F' : '#22A045'; o += '<rect x="' + (3 + j * 14.6) + '" y="' + (3 + i * 14.6) + '" width="13.2" height="13.2" rx="2.5" fill="' + c + '"/>'; }
    return o + '<circle cx="46.8" cy="17.6" r="4.2" fill="#FFFFFF"/><circle cx="17.6" cy="46.8" r="4.2" fill="#FFFFFF"/>';
  })());
  def('a3Icone', 'Rapport A3', 'amelioration', '<rect x="2" y="7" width="60" height="50" rx="8" fill="#1E2A4A"/><rect x="7" y="12" width="24" height="40" rx="3" fill="#FFFFFF"/><rect x="33" y="12" width="24" height="40" rx="3" fill="#FFFFFF"/>' +
    '<rect x="10" y="15" width="18" height="5" rx="1.5" fill="#1F6FE5"/><rect x="36" y="15" width="18" height="5" rx="1.5" fill="#22A045"/><path d="M10 25H28M10 30H24M10 35H28M10 40H22M36 25H54M36 30H50M36 35H54" stroke="#B9C3D1" stroke-width="2" stroke-linecap="round"/>' +
    '<rect x="36" y="39" width="18" height="10" rx="2" fill="#FBBF24"/><text x="45" y="47.5" font-family="Arial, sans-serif" font-size="9" font-weight="700" text-anchor="middle" fill="#1E2A4A">A3</text>');
  def('parIcone', 'Pareto', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/><g fill="#DC2626"><rect x="9" y="17" width="10" height="38" rx="1.5"/><rect x="21" y="29" width="10" height="26" rx="1.5"/></g>' +
    '<g fill="#F28C1A"><rect x="33" y="39" width="10" height="16" rx="1.5"/></g><g fill="#9AA8BC"><rect x="45" y="46" width="10" height="9" rx="1.5"/></g><path d="M14 30L26 17L38 12L50 9.5" fill="none" stroke="#1E2A4A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="14" cy="30" r="3" fill="#1E2A4A"/><circle cx="26" cy="17" r="3" fill="#1E2A4A"/><circle cx="38" cy="12" r="3" fill="#1E2A4A"/><circle cx="50" cy="9.5" r="3" fill="#1E2A4A"/>');
  def('smedIcone', 'SMED', 'amelioration', '<rect x="26" y="2" width="12" height="7" rx="2" fill="#1E2A4A"/><path d="M47 11L52 6" stroke="#1E2A4A" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="36" r="26" fill="#1E2A4A"/><circle cx="32" cy="36" r="20" fill="#FFFFFF"/>' +
    '<path d="M32 36L32 16A20 20 0 0 1 49.3 46Z" fill="#22A045"/><path d="M32 36L41 24" stroke="#DC2626" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="36" r="3.5" fill="#1E2A4A"/>');
  def('geIcone', 'Gain / effort', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/><rect x="13" y="9" width="20" height="21" rx="3" fill="#DDF3E3"/>' +
    '<path d="M33 9V51M13 30H55" stroke="#B9C3D1" stroke-width="2" stroke-dasharray="3 2.5"/><path d="M10 7V53H57" fill="none" stroke="#1E2A4A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="21" cy="18" r="5.5" fill="#22A045"/><circle cx="45" cy="20" r="4" fill="#1F6FE5"/><circle cx="23" cy="42" r="4" fill="#F5B30F"/><circle cx="46" cy="42" r="4" fill="#DC2626"/>');
  def('ganttIcone', 'Gantt', 'amelioration', '<rect x="2" y="4" width="60" height="56" rx="9" fill="#1E2A4A"/><rect x="8" y="12" width="22" height="7" rx="3.5" fill="#1F6FE5"/><rect x="18" y="23" width="24" height="7" rx="3.5" fill="#22A045"/>' +
    '<rect x="30" y="34" width="22" height="7" rx="3.5" fill="#F28C1A"/><rect x="12" y="45" width="16" height="7" rx="3.5" fill="#7C3AED"/><path d="M50 44L55 49L50 54L45 49Z" fill="#FBBF24"/><path d="M26 8V57" stroke="#DC2626" stroke-width="2" stroke-dasharray="3 2"/>');
  def('raciIcone', 'RACI', 'amelioration', '<rect x="3" y="3" width="28" height="28" rx="7" fill="#1F6FE5"/><rect x="33" y="3" width="28" height="28" rx="7" fill="#DC2626"/><rect x="3" y="33" width="28" height="28" rx="7" fill="#F5B30F"/><rect x="33" y="33" width="28" height="28" rx="7" fill="#CBD5E1"/>' +
    '<g font-family="Arial, sans-serif" font-size="19" font-weight="700" text-anchor="middle"><text x="17" y="24" fill="#FFFFFF">R</text><text x="47" y="24" fill="#FFFFFF">A</text><text x="17" y="54" fill="#1E2A4A">C</text><text x="47" y="54" fill="#1E2A4A">I</text></g>');
  def('amdecIcone', 'AMDEC', 'amelioration', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#1E2A4A"/><text x="32" y="20" font-family="Arial, sans-serif" font-size="12" font-weight="700" text-anchor="middle" fill="#FFFFFF">AMDEC</text>' +
    '<rect x="9" y="28" width="12" height="26" rx="2" fill="#DC2626"/><rect x="26" y="34" width="12" height="20" rx="2" fill="#F28C1A"/><rect x="43" y="40" width="12" height="14" rx="2" fill="#1F6FE5"/>' +
    '<path d="M22.5 31L24.5 33M24.5 31L22.5 33M39.5 37L41.5 39M41.5 37L39.5 39" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>');
  def('polyIcone', 'Polyvalence', 'amelioration', (function () {
    let o = '<rect x="2" y="2" width="60" height="60" rx="13" fill="#1E2A4A"/>';
    [[17, 19, 4, '#15803D'], [32, 19, 3, '#1F6FE5'], [47, 19, 1, '#F5B30F'], [17, 45, 2, '#F28C1A'], [32, 45, 4, '#15803D'], [47, 45, 2, '#F28C1A']].forEach(function (q) {
      const cx = q[0], cy = q[1], r = 6.6;
      o += '<circle cx="' + cx + '" cy="' + cy + '" r="7.6" fill="#FFFFFF"/>';
      if (q[2] >= 4) o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + q[3] + '"/>';
      else { const a = (-90 + q[2] * 90) * Math.PI / 180; o += '<path d="M' + cx + ' ' + cy + 'L' + cx + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 ' + (q[2] > 2 ? 1 : 0) + ' 1 ' + (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2) + 'Z" fill="' + q[3] + '"/>'; }
    });
    return o;
  })());
  def('chgIcone', 'Plan de chargement', 'transport', '<rect x="16" y="14" width="44" height="36" rx="3" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/><path d="M3 20A4 4 0 0 1 7 16H14V48H7A4 4 0 0 1 3 44Z" fill="#1E2A4A"/><rect x="5" y="20" width="3" height="24" rx="1.5" fill="#93C5FD"/>' +
    '<g fill="#1F6FE5"><rect x="20" y="18" width="8" height="12" rx="1.2"/><rect x="20" y="34" width="8" height="12" rx="1.2"/><rect x="30" y="18" width="8" height="12" rx="1.2"/></g><g fill="#22A045"><rect x="30" y="34" width="8" height="12" rx="1.2"/><rect x="40" y="18" width="8" height="12" rx="1.2"/><rect x="40" y="34" width="8" height="12" rx="1.2"/></g>' +
    '<rect x="50" y="18" width="7" height="12" rx="1.2" fill="none" stroke="#9AA8BC" stroke-width="1.5" stroke-dasharray="2 1.5"/><rect x="50" y="34" width="7" height="12" rx="1.2" fill="#F5B30F"/>');
  def('tourIcone', 'Tournée de livraison', 'transport', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#E4EEFC"/><path d="M15 47C18 34 24 30 30 33S42 30 46 16" fill="none" stroke="#1F6FE5" stroke-width="3.5" stroke-dasharray="5 3.5" stroke-linecap="round"/>' +
    '<rect x="6" y="44" width="16" height="13" rx="2.5" fill="#1E2A4A"/><path d="M9 57V51H19V57" fill="none" stroke="#FFFFFF" stroke-width="1.8"/>' +
    '<circle cx="30" cy="33" r="7" fill="#DC2626"/><circle cx="47" cy="14" r="7" fill="#DC2626"/><g font-family="Arial, sans-serif" font-size="9" font-weight="700" text-anchor="middle" fill="#FFFFFF"><text x="30" y="36.3">1</text><text x="47" y="17.3">2</text></g>');
  def('abcIcone', 'Classification ABC', 'logistique', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#FFFFFF" stroke="#1E2A4A" stroke-width="3"/><rect x="8" y="8" width="12" height="47" fill="#FCE2E2"/><rect x="20" y="8" width="15" height="47" fill="#FEF4D3"/><rect x="35" y="8" width="21" height="47" fill="#DDF3E3"/>' +
    '<path d="M8 55C12 26 22 16 56 11" fill="none" stroke="#1E2A4A" stroke-width="3.2" stroke-linecap="round"/><g font-family="Arial, sans-serif" font-size="11" font-weight="700" text-anchor="middle"><text x="14" y="51" fill="#B91C1C">A</text><text x="27.5" y="51" fill="#8A6500">B</text><text x="45.5" y="51" fill="#17803A">C</text></g>');
  def('kraIcone', 'Matrice de Kraljic', 'finance', '<rect x="2" y="2" width="60" height="60" rx="13" fill="#1E2A4A"/><path d="M32 8V56M8 32H56" stroke="#FFFFFF" stroke-opacity=".4" stroke-width="2"/>' +
    '<circle cx="20" cy="20" r="7" fill="#1F6FE5"/><circle cx="44" cy="19" r="9.5" fill="#DC2626"/><circle cx="19" cy="45" r="5" fill="#22A045"/><circle cx="45" cy="45" r="6.5" fill="#F28C1A"/>');
  /* Drapeau européen gardé ici : icône du bouton « Drapeaux », visible avant le chargement de drapeaux.js */
  ICONS.flagEU = {"key": "flagEU", "name": "Union européenne", "cat": "drapeaux", "svg": "<svg x=\"4\" y=\"11\" width=\"56\" height=\"42\" preserveAspectRatio=\"none\" viewBox=\"0 0 640 480\"><defs><g id=\"fgeud\"><g id=\"fgeub\"><path id=\"fgeua\" d=\"m0-1-.3 1 .5.1z\"/><use xlink:href=\"#fgeua\" transform=\"scale(-1 1)\"/></g><g id=\"fgeuc\"><use xlink:href=\"#fgeub\" transform=\"rotate(72)\"/><use xlink:href=\"#fgeub\" transform=\"rotate(144)\"/></g><use xlink:href=\"#fgeuc\" transform=\"scale(-1 1)\"/></g></defs><path fill=\"#039\" d=\"M0 0h640v480H0z\"/><g fill=\"#fc0\" transform=\"translate(320 242.3)scale(23.7037)\"><use xlink:href=\"#fgeud\" width=\"100%\" height=\"100%\" y=\"-6\"/><use xlink:href=\"#fgeud\" width=\"100%\" height=\"100%\" y=\"6\"/><g id=\"fgeue\"><use xlink:href=\"#fgeud\" width=\"100%\" height=\"100%\" x=\"-6\"/><use xlink:href=\"#fgeud\" width=\"100%\" height=\"100%\" transform=\"rotate(-144 -2.3 -2.1)\"/><use xlink:href=\"#fgeud\" width=\"100%\" height=\"100%\" transform=\"rotate(144 -2.1 -2.3)\"/><use xlink:href=\"#fgeud\" width=\"100%\" height=\"100%\" transform=\"rotate(72 -4.7 -2)\"/><use xlink:href=\"#fgeud\" width=\"100%\" height=\"100%\" transform=\"rotate(72 -5 .5)\"/></g><use xlink:href=\"#fgeue\" width=\"100%\" height=\"100%\" transform=\"scale(-1 1)\"/></g></svg><rect x=\"4.5\" y=\"11.5\" width=\"55\" height=\"41\" fill=\"none\" stroke=\"#1F2937\" stroke-opacity=\".16\"/>"};
  AL.ICONS = ICONS;
  AL.CATS = {
    sites: 'Sites et bâtiments', drapeaux: 'Drapeaux', vsm: 'Symboles VSM', acteurs: 'Acteurs', production: 'Production', transport: 'Transport', transport2: 'Transport en couleur', transport3: 'Transport, contours noirs', transport4: 'Transport, dessins détaillés', transport5: 'Transport, tons bleus', transport6: 'Transport, pastilles rondes',
    logistique: 'Logistique et stockage', information: 'Information', finance: 'Finance', amelioration: 'Amélioration continue', picto: 'Pictogrammes au trait'
  };

  /* ---------- Icônes du menu principal ---------- */
  AL.NAV = {
    navHome: '<rect x="4" y="6" width="56" height="40" rx="5" fill="' + K + '"/><rect x="8" y="10" width="48" height="32" rx="2" fill="' + W + '"/><rect x="8" y="10" width="48" height="5" fill="' + BL + '"/>' +
      '<path d="M26 46h12l2 8H24z" fill="' + K2 + '"/><rect x="17" y="53" width="30" height="5" rx="2.5" fill="' + K + '"/>' +
      '<circle cx="20" cy="29" r="8.5" fill="' + B + '"/><path d="M20 29v-8.5a8.5 8.5 0 018.5 8.5z" fill="' + Y + '"/><path d="M20 29h8.5a8.5 8.5 0 01-4.3 7.4z" fill="' + R + '"/><circle cx="20" cy="29" r="3.6" fill="' + W + '"/>' +
      '<rect x="33" y="29" width="5" height="9" rx="1" fill="' + G + '"/><rect x="40" y="23" width="5" height="15" rx="1" fill="' + B + '"/><rect x="47" y="19" width="5" height="19" rx="1" fill="' + R + '"/>',
    navVsm: '<rect x="22" y="3" width="20" height="12" rx="3" fill="' + K + '"/><path d="M26 7h12M26 11h8" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M23 15l-11 10M41 15l11 10" fill="none" stroke="' + B + '" stroke-width="2.5" stroke-dasharray="3 2.5"/>' +
      '<rect x="2" y="25" width="20" height="17" rx="3" fill="' + B + '"/><path d="M6 31h12M6 36h8" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="42" y="25" width="20" height="17" rx="3" fill="' + G + '"/><path d="M46 31h12M46 36h8" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M32 26l8.5 15h-17z" fill="' + Y + '"/><path d="M32 31v6" stroke="' + K + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M2 58h14v-7h16v7h14v-7h16" fill="none" stroke="' + R + '" stroke-width="3" stroke-linejoin="round"/>',
    navFlux: '<path d="M32 32L11 11M32 32l21-21M32 32L11 53M32 32l21 21" stroke="' + KM + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<rect x="19" y="20" width="26" height="24" rx="6" fill="' + B + '"/><path d="M25 28h14M25 33h14M25 38h9" stroke="' + W + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<rect x="2" y="2" width="17" height="17" rx="4" fill="' + Y + '"/><circle cx="53" cy="10.5" r="8.5" fill="' + G + '"/><circle cx="10.5" cy="53.5" r="8.5" fill="' + R + '"/><rect x="45" y="45" width="17" height="17" rx="4" fill="' + K + '"/>' +
      '<path d="M49.5 10.5h7M53 7v7" stroke="' + W + '" stroke-width="2.2" stroke-linecap="round"/><path d="M6 10.5h9" stroke="' + K + '" stroke-width="2.2" stroke-linecap="round"/><circle cx="10.5" cy="50.5" r="2.4" fill="' + W + '"/><path d="M6.5 58a4 4 0 018 0" fill="' + W + '"/><path d="M49 53.5h9" stroke="' + W + '" stroke-width="2.2" stroke-linecap="round"/>',
    navSipoc: '<rect x="2" y="5" width="60" height="54" rx="7" fill="' + BL + '"/>' +
      [B, G, Y, R, K].map(function (c, i) { const x = 6 + i * 10.8; return '<rect x="' + x + '" y="10" width="8.8" height="11" rx="2" fill="' + c + '"/><rect x="' + x + '" y="25" width="8.8" height="4.5" rx="1.5" fill="' + W + '"/><rect x="' + x + '" y="33" width="8.8" height="4.5" rx="1.5" fill="' + W + '"/><rect x="' + x + '" y="41" width="8.8" height="4.5" rx="1.5" fill="' + W + '"/>'; }).join('') +
      '<path d="M8 52.5h40" stroke="' + B + '" stroke-width="3" stroke-linecap="round"/><path d="M47 47.5l9 5-9 5z" fill="' + B + '"/>',
    navLibre: '<rect x="3" y="4" width="58" height="46" rx="6" fill="' + K + '"/><rect x="7" y="8" width="50" height="38" rx="3" fill="' + W + '"/>' +
      '<rect x="11" y="12" width="15" height="15" rx="2.5" fill="' + Y + '"/><path d="M14 17h9M14 21.5h6" stroke="' + K + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="45" cy="19.5" r="7.5" fill="' + G + '"/><path d="M41.5 19.5l2.5 2.5 4.5-5" fill="none" stroke="' + W + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M28 19.5h8" stroke="' + KM + '" stroke-width="2.2" stroke-dasharray="2.5 2"/>' +
      '<path d="M18.5 29.5v7h10" fill="none" stroke="' + R + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 33l5 3.5-5 3.5z" fill="' + R + '"/>' +
      '<rect x="34" y="31" width="18" height="11" rx="2.5" fill="' + B + '"/><path d="M38 36.5h10" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M21 50l-5 10M43 50l5 10" stroke="' + K + '" stroke-width="3.5" stroke-linecap="round"/>',
    navSwot: '<rect x="3" y="3" width="27.5" height="27.5" rx="7" fill="' + G + '"/><rect x="33.5" y="3" width="27.5" height="27.5" rx="7" fill="' + Y + '"/>' +
      '<rect x="3" y="33.5" width="27.5" height="27.5" rx="7" fill="' + B + '"/><rect x="33.5" y="33.5" width="27.5" height="27.5" rx="7" fill="' + R + '"/>' +
      txt(15, 22, 'S', 15) + txt(49, 22, 'W', 14, K) + txt(15, 52.5, 'O', 15) + txt(49, 52.5, 'T', 15) +
      '<circle cx="32" cy="32" r="8" fill="' + W + '"/><circle cx="32" cy="32" r="4" fill="' + K + '"/>',
    navPdca: '<path d="M34 12.6A19.5 19.5 0 0 1 50.4 25.7" fill="none" stroke="' + B + '" stroke-width="9"/><path d="M41.9 28.4L58.8 22.3L51.5 30.6z" fill="' + B + '"/>' +
      '<path d="M51.4 34A19.5 19.5 0 0 1 38.3 50.4" fill="none" stroke="' + G + '" stroke-width="9"/><path d="M35.6 41.9L41.7 58.8L33.4 51.5z" fill="' + G + '"/>' +
      '<path d="M30 51.4A19.5 19.5 0 0 1 13.6 38.3" fill="none" stroke="' + Y + '" stroke-width="9"/><path d="M22.1 35.6L5.2 41.7L12.5 33.4z" fill="' + Y + '"/>' +
      '<path d="M12.6 30A19.5 19.5 0 0 1 25.7 13.6" fill="none" stroke="' + R + '" stroke-width="9"/><path d="M28.4 22.1L22.3 5.2L30.6 12.5z" fill="' + R + '"/>' +
      '<circle cx="32" cy="32" r="7.5" fill="' + K + '"/><path d="M28.5 32.5l2.6 2.6 4.6-5.2" fill="none" stroke="' + W + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    navIshikawa: '<path d="M4 6l7 19M17 6l7 19M30 6l7 19M4 58l7-19M17 58l7-19M30 58l7-19" stroke="#16365F" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M2 32h40" stroke="#16365F" stroke-width="4" stroke-linecap="round"/><path d="M47 32l-7-5.5v11z" fill="#16365F"/>' +
      '<rect x="0" y="2" width="11" height="7" rx="2" fill="#226AD5"/><rect x="13" y="2" width="11" height="7" rx="2" fill="#428F18"/><rect x="26" y="2" width="11" height="7" rx="2" fill="#FC6F0B"/>' +
      '<rect x="0" y="55" width="11" height="7" rx="2" fill="#903983"/><rect x="13" y="55" width="11" height="7" rx="2" fill="#01878A"/><rect x="26" y="55" width="11" height="7" rx="2" fill="#FDB400"/>' +
      '<rect x="47" y="20" width="16" height="24" rx="4" fill="#13305F"/><path d="M55 25.5v8" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/><circle cx="55" cy="38.5" r="1.6" fill="#FFFFFF"/>',
    navProjects: '<path d="M3 17a4 4 0 014-4h15l5 5h30a4 4 0 014 4v8H3z" fill="' + YD + '"/>' +
      '<rect x="14" y="8" width="36" height="30" rx="3" fill="' + W + '" stroke="' + KM + '" stroke-width="1.2"/>' +
      '<rect x="18" y="12" width="11" height="7" rx="1.5" fill="' + B + '"/><rect x="35" y="21" width="11" height="7" rx="1.5" fill="' + G + '"/><path d="M23.5 19v5.5H35" fill="none" stroke="' + K2 + '" stroke-width="1.8"/>' +
      '<path d="M3 28h58v24a5 5 0 01-5 5H8a5 5 0 01-5-5z" fill="' + Y + '"/><path d="M17 43h30" stroke="' + YD + '" stroke-width="3" stroke-linecap="round"/>',
    navSettings: '<path d="M21.9 11.5L22.39 6.3A22 22 0 0 1 29.61 6.3L30.1 11.5A17 17 0 0 1 34.77 13.44L38.79 10.1A22 22 0 0 1 43.9 15.21L40.56 19.23A17 17 0 0 1 42.5 23.9L47.7 24.39A22 22 0 0 1 47.7 31.61L42.5 32.1A17 17 0 0 1 40.56 36.77L43.9 40.79A22 22 0 0 1 38.79 45.9L34.77 42.56A17 17 0 0 1 30.1 44.5L29.61 49.7A22 22 0 0 1 22.39 49.7L21.9 44.5A17 17 0 0 1 17.23 42.56L13.21 45.9A22 22 0 0 1 8.1 40.79L11.44 36.77A17 17 0 0 1 9.5 32.1L4.3 31.61A22 22 0 0 1 4.3 24.39L9.5 23.9A17 17 0 0 1 11.44 19.23L8.1 15.21A22 22 0 0 1 13.21 10.1L17.23 13.44A17 17 0 0 1 21.9 11.5Z" fill="' + K + '"/><circle cx="26" cy="28" r="9" fill="' + W + '"/><circle cx="26" cy="28" r="4.6" fill="' + B + '"/>' +
      '<path d="M48.06 35.12L49.66 31.86A14 14 0 0 1 53.91 33.62L52.74 37.05A10.5 10.5 0 0 1 54.95 39.26L58.38 38.09A14 14 0 0 1 60.14 42.34L56.88 43.94A10.5 10.5 0 0 1 56.88 47.06L60.14 48.66A14 14 0 0 1 58.38 52.91L54.95 51.74A10.5 10.5 0 0 1 52.74 53.95L53.91 57.38A14 14 0 0 1 49.66 59.14L48.06 55.88A10.5 10.5 0 0 1 44.94 55.88L43.34 59.14A14 14 0 0 1 39.09 57.38L40.26 53.95A10.5 10.5 0 0 1 38.05 51.74L34.62 52.91A14 14 0 0 1 32.86 48.66L36.12 47.06A10.5 10.5 0 0 1 36.12 43.94L32.86 42.34A14 14 0 0 1 34.62 38.09L38.05 39.26A10.5 10.5 0 0 1 40.26 37.05L39.09 33.62A14 14 0 0 1 43.34 31.86L44.94 35.12A10.5 10.5 0 0 1 48.06 35.12Z" fill="' + Y + '" stroke="' + W + '" stroke-width="2.4" stroke-linejoin="round"/><circle cx="46.5" cy="45.5" r="4.4" fill="' + K + '"/>',
    navKanban: '<rect x="2" y="5" width="60" height="54" rx="7" fill="#1E2A4A"/>' +
      '<rect x="6" y="10" width="16" height="7" rx="2" fill="#7C8BA6"/><rect x="24" y="10" width="16" height="7" rx="2" fill="#1F6FE5"/><rect x="42" y="10" width="16" height="7" rx="2" fill="#2E9E4B"/>' +
      '<g fill="#FFFFFF"><rect x="6" y="20" width="16" height="10" rx="2"/><rect x="6" y="33" width="16" height="10" rx="2"/><rect x="6" y="46" width="16" height="9" rx="2"/><rect x="24" y="20" width="16" height="10" rx="2"/><rect x="24" y="33" width="16" height="10" rx="2"/><rect x="42" y="20" width="16" height="10" rx="2"/></g>' +
      '<g fill="#F28C1A"><rect x="6" y="20" width="3" height="10" rx="1.5"/><rect x="24" y="33" width="3" height="10" rx="1.5"/></g><g fill="#14A3A0"><rect x="6" y="33" width="3" height="10" rx="1.5"/></g><g fill="#2563EB"><rect x="6" y="46" width="3" height="9" rx="1.5"/><rect x="24" y="20" width="3" height="10" rx="1.5"/></g>' +
      '<circle cx="50" cy="25" r="3.4" fill="#22A045"/><path d="M48.4 25l1.2 1.2 2.2-2.4" stroke="#FFFFFF" stroke-width="1.2" fill="none"/>',
    nav5S: '<circle cx="32" cy="32" r="30" fill="#1E2A4A"/>' +
      [[0, '#DC2626', '1'], [72, '#F28C1A', '2'], [144, '#E9B10A', '3'], [216, '#2E9E4B', '4'], [288, '#1F6FE5', '5']].map(function (q) { const a = (q[0] - 90) * Math.PI / 180, x = (32 + 20.5 * Math.cos(a)).toFixed(1), y = (32 + 20.5 * Math.sin(a)).toFixed(1); return '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + q[1] + '" stroke="#FFFFFF" stroke-width="1.6"/>'; }).join('') +
      '<text x="32" y="38.5" font-family="Arial, sans-serif" font-size="17" font-weight="700" text-anchor="middle" fill="#FFFFFF">5S</text>',
    logo: '<rect x="1" y="1" width="62" height="62" rx="16" fill="#360617"/><path d="M1 17A16 16 0 0117 1h30a16 16 0 0116 16v6C43 31 21 31 1 24z" fill="#FFFFFF" opacity=".09"/><path d="M46.17 21.11A18.5 18.5 0 1 1 28.15 14.9" fill="none" stroke="#FBBF24" stroke-width="5" stroke-linecap="round"/><path d="M35.49 13.34L28.83 20.49L26.5 9.53z" fill="#FBBF24" stroke="#FBBF24" stroke-width="1.5" stroke-linejoin="round"/><rect x="21.5" y="35" width="5.6" height="8.5" rx="1.6" fill="#FFFFFF"/><rect x="29.2" y="29.5" width="5.6" height="14" rx="1.6" fill="#FFFFFF"/><rect x="36.9" y="24" width="5.6" height="19.5" rx="1.6" fill="#FFFFFF"/>'
  };

  /* Icônes du menu reprises des symboles des outils */
  [['navDeroulement', 'adIcone'], ['nav3M', 'mm3'], ['navDdmrp', 'ddBuffer'], ['navGemba', 'gbMarche'], ['navVisuel', 'mvTableau'], ['navPlan', 'plIcone'], ['navSpaghetti', 'spIcone'], ['navMindmap', 'mindIcone'], ['navYamazumi', 'yzIcone'], ['navTRS', 'trsIcone'], ['navQQOQCCP', 'qqIcone'], ['navVOC', 'vocIcone'], ['nav5P', 'cpIcone'], ['navQSE', 'qseIcone'], ['navRisques', 'rqIcone'], ['navA3', 'a3Icone'], ['navPareto', 'parIcone'], ['navSMED', 'smedIcone'], ['navGainEffort', 'geIcone'], ['navGantt', 'ganttIcone'], ['navRACI', 'raciIcone'], ['navAMDEC', 'amdecIcone'], ['navPoly', 'polyIcone'], ['navChargement', 'chgIcone'], ['navTournee', 'tourIcone'], ['navABC', 'abcIcone'], ['navKraljic', 'kraIcone']].forEach(function (q) { AL.NAV[q[0]] = ICONS[q[1]].svg; });

  /* Vignettes des drapeaux : images en mémoire, plus légères à afficher en grand nombre */
  const FLAG_URL = {};
  function flagURL(i) {
    if (!FLAG_URL[i.key]) {
      const src = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64">' + i.svg + '</svg>';
      try { FLAG_URL[i.key] = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' })); }
      catch (e) { FLAG_URL[i.key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src); }
    }
    return FLAG_URL[i.key];
  }
  AL.icon = function (key, size) {
    const own = AL.NAV[key] && AL.store && AL.store.data.navIcons && AL.store.data.navIcons[key];
    if (own) return '<img src="' + own + '" width="' + size + '" height="' + size + '" style="object-fit:contain;display:block" alt="">';
    const i = ICONS[key];
    if (i && (i.cat === 'drapeaux' || /^x[a-f]-/.test(key))) return '<img src="' + flagURL(i) + '" width="' + size + '" height="' + size + '" loading="lazy" decoding="async" style="display:block" alt="">';
    let svg = i ? i.svg : (AL.NAV[key] || '');
    if (!svg && UI[key]) return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="' + B + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" color="' + B + '" aria-hidden="true">' + UI[key] + '</svg>';
    return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true">' + svg + '</svg>';
  };
})(window.AL);
