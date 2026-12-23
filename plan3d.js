/* Atelier BMH — vue 3D du plan : bâtiment extrudé depuis le plan 2D, ouvrants, secteurs,
   équipements, opérateurs, circulations ; navigation en orbite et visite à hauteur d'homme.
   Chargé à la demande (avec three.min.js) quand on ouvre la vue 3D. 1 unité du plan = 1 cm. */
(function (AL) {
  'use strict';
  const THREE = window.THREE, E = AL.E, R = AL.R;
  const V = AL.V3 = { on: false, mode: '3d' };
  const PT = AL.PLAN_TYPES;
  const D2R = Math.PI / 180, EYE = 1.65, RAD = 0.25;
  let ortho, skyBg = null, studioBg = null;
  let stage, wrap, canvas, renderer, scene, camera, world, wallsG, flowsG, envG, sun, pad, opts, mini, miniCtx, miniImg = null, envKey = '';
  let ok = null, raf = 0, dirty = true, last = 0, boardId = null, wallSig = '', flowSig = '', envSig = '', selHelper = null, selId = null;
  const objs = new Map(), held = new Set(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const st = { tx: 0, tz: 0, r: 30, th: -0.7, ph: 0.92 };
  const wk = { x: 0, z: 0, yaw: 0, pitch: -0.05, set: false };
  const op = { xray: false, labels: true, shadows: true, mini: true, miniO: false, maq: false, cut: false, iso: false };
  /* Rendu maquette (plan au style architecte) : murs blancs à arase sombre, socle clair, fond de studio */
  const CUT_H = 1.2;
  function cam() { return op.iso && V.mode !== 'walk' ? ortho : camera; }
  let solids = [], planchers = [], escaliers = [], planchersNiv = [], ET = null, bnd = { x0: 0, z0: 0, x1: 10, z1: 10 };

  /* ---------- Matières et formes partagées ---------- */
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 22), SPH = new THREE.SphereGeometry(0.5, 22, 16);
  /* Fichiers 3D (modèles, matières, ciel) : dossier assets des sources ou même dossier une fois le site déployé */
  const SRCJS = (document.currentScript && document.currentScript.src) || '';
  const BASE = /\/js\/[^/]*$/.test(SRCJS) ? SRCJS.replace(/js\/[^/]*$/, 'assets/') : SRCJS.replace(/[^/]*$/, '');
  const WEB = !!AL.asset3d;
  /* téléphone ou tablette : rendu allégé pour rester fluide */
  const LITE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches);
  /* taille d'un motif (m) pour chaque matière */
  const TS = { beton: 4, resine: 3, parquet: 1.6, carrelage: 1.8, enrobe: 5, paves: 1.6, herbe: 3, gravier: 2, enduit: 2.5, banche: 3, brique: 1.6, pierre: 1.8, bardage: 1.5, bardbois: 1.8, tuiles: 1.6, ardoise: 1.6, bacacier: 1.4, bois: 0.9, tissu: 0.35, cuir: 0.6 };
  const TXS = new Map();
  function texSet(k) {
    let t = TXS.get(k); if (t) return t;
    const ld = function (f, srgb, px) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1;
      const cx = cv.getContext('2d'); cx.fillStyle = 'rgb(' + px.slice(0, 3).join(',') + ')'; cx.fillRect(0, 0, 1, 1);
      const x = new THREE.Texture(cv); x.needsUpdate = true;
      x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.userData.keep = true;
      AL.asset3d(f).then(function (buf) {
        const u = URL.createObjectURL(new Blob([buf], { type: 'image/webp' })), im = new Image();
        im.onload = function () { x.image = im; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 8; x.needsUpdate = true; dirty = true; URL.revokeObjectURL(u); };
        im.src = u;
      }, function () { });
      return x;
    };
    t = { c: ld('tex-' + k + '.webp', true, [255, 255, 255, 255]), n: ld('tex-' + k + '-n.webp', false, [128, 128, 128, 255]) }; TXS.set(k, t); return t;
  }
  /* Placage « triplanaire » : la matière est projetée selon les axes du monde, sans déformation quelle que soit la taille de la pièce */
  function triplanar(m, o) {
    const t = texSet(o.tx), sc = 1 / (o.ts || TS[o.tx] || 2), tc = o.tc ? 1 : 0, nk = o.nk == null ? 1 : o.nk;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.tpC = { value: t.c }; sh.uniforms.tpN = { value: t.n }; sh.uniforms.tpS = { value: sc }; sh.uniforms.tpK = { value: tc }; sh.uniforms.tpNs = { value: nk };
      sh.vertexShader = 'varying vec3 vTpP;\nvarying vec3 vTpN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 tw = vec4(transformed, 1.0); vec3 tn = objectNormal;\n#ifdef USE_INSTANCING\n tw = instanceMatrix * tw; tn = mat3(instanceMatrix) * tn;\n#endif\n tw = modelMatrix * tw; vTpP = tw.xyz; vTpN = normalize(mat3(modelMatrix) * tn); }');
      sh.fragmentShader = 'uniform sampler2D tpC;\nuniform sampler2D tpN;\nuniform float tpS;\nuniform float tpK;\nuniform float tpNs;\nvarying vec3 vTpP;\nvarying vec3 vTpN;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 tpNw = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz); vec3 tpW = pow(abs(tpNw), vec3(6.0)); tpW /= (tpW.x + tpW.y + tpW.z);\nvec2 tpUX = vTpP.zy * tpS; vec2 tpUY = vTpP.xz * tpS; vec2 tpUZ = vTpP.xy * tpS;\nvec3 tpCol = texture2D(tpC, tpUX).rgb * tpW.x + texture2D(tpC, tpUY).rgb * tpW.y + texture2D(tpC, tpUZ).rgb * tpW.z;\nvec4 tpA = texture2D(tpN, tpUX), tpB = texture2D(tpN, tpUY), tpD = texture2D(tpN, tpUZ);\nif (tpK > 0.5) diffuseColor.rgb *= tpCol; else diffuseColor.rgb *= clamp(0.45 + 1.1 * dot(tpCol, vec3(0.299, 0.587, 0.114)), 0.6, 1.3);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * (0.35 + 1.3 * (tpA.b * tpW.x + tpB.b * tpW.y + tpD.b * tpW.z)), 0.04, 1.0);')
        .replace('#include <normal_fragment_maps>', '{ vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); vec2 aX = (tpA.xy * 2.0 - 1.0) * tpNs, aY = (tpB.xy * 2.0 - 1.0) * tpNs, aZ = (tpD.xy * 2.0 - 1.0) * tpNs;\nvec3 nX = vec3(aX + wn.zy, wn.x), nY = vec3(aY + wn.xz, wn.y), nZ = vec3(aZ + wn.xy, wn.z);\nvec3 wN = normalize(nX.zyx * tpW.x + nY.xzy * tpW.y + nZ.xyz * tpW.z);\nnormal = normalize((viewMatrix * vec4(wN, 0.0)).xyz); }');
    };
    m.customProgramCacheKey = function () { return 'tp'; };
  }
  const MATS = new Map();
  function mat(c, o) {
    o = o || {};
    const tx = o.tx && WEB ? o.tx : '';
    const k = c + '|' + (o.r == null ? 0.78 : o.r) + '|' + (o.m || 0) + '|' + (o.op == null ? 1 : o.op) + '|' + (o.w ? 1 : 0) + '|' + (o.ds ? 1 : 0) + '|' + tx + '|' + (o.ts || '') + '|' + (o.tc ? 1 : 0) + '|' + (o.nk == null ? '' : o.nk);
    let m = MATS.get(k);
    if (!m) {
      const opa = o.op == null ? 1 : o.op;
      m = new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: o.r == null ? 0.78 : o.r, metalness: o.m || 0, transparent: opa < 1, opacity: opa, side: o.ds ? THREE.DoubleSide : THREE.FrontSide });
      m.userData = { wall: !!o.w, op: opa };
      if (tx) triplanar(m, Object.assign({}, o, { tx: tx }));
      if (opa < 1) m.depthWrite = false;
      MATS.set(k, m);
    }
    return m;
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* Pièces d'un objet : boîtes, cylindres, sphères ; regroupées par matière (un seul tracé par matière) */
  function Bd() { this.p = []; this.extra = []; this.rot = 0; }
  Bd.prototype.box = function (x, y, z, w, h, d, m, rx, ry, rz) { if (w > 0 && h > 0 && d > 0) this.p.push([BOX, m, x, y + h / 2, z, w, h, d, rx || 0, ry || 0, rz || 0]); return this; };
  Bd.prototype.cyl = function (x, y, z, r, h, m, ax) { /* ax : 'y' (debout), 'x' ou 'z' (couché, centré en y) */
    if (!ax || ax === 'y') this.p.push([CYL, m, x, y + h / 2, z, r * 2, h, r * 2, 0, 0, 0]);
    else if (ax === 'x') this.p.push([CYL, m, x, y, z, r * 2, h, r * 2, 0, 0, Math.PI / 2]);
    else this.p.push([CYL, m, x, y, z, r * 2, h, r * 2, Math.PI / 2, 0, 0]);
    return this;
  };
  Bd.prototype.sph = function (x, y, z, r, m, sy) { this.p.push([SPH, m, x, y, z, r * 2, r * 2 * (sy || 1), r * 2, 0, 0, 0]); return this; };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  function bake(b, cast) {
    const g = new THREE.Group(), by = new Map();
    b.p.forEach(function (q) { const k = q[0].uuid + q[1].uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(q); });
    by.forEach(function (list) {
      const geo = list[0][0], m = list[0][1];
      let mesh;
      if (list.length === 1) {
        const q = list[0]; mesh = new THREE.Mesh(geo, m);
        mesh.position.set(q[2], q[3], q[4]); mesh.scale.set(q[5], q[6], q[7]); mesh.rotation.set(q[8], q[9], q[10]);
      } else {
        mesh = new THREE.InstancedMesh(geo, m, list.length);
        list.forEach(function (q, i) { _e.set(q[8], q[9], q[10]); _q.setFromEuler(_e); _v.set(q[2], q[3], q[4]); _s.set(q[5], q[6], q[7]); _m.compose(_v, _q, _s); mesh.setMatrixAt(i, _m); });
        mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
      }
      mesh.castShadow = cast !== false && m.opacity >= 1; mesh.receiveShadow = true;
      g.add(mesh);
    });
    b.extra.forEach(function (o) { g.add(o); });
    if (b.rot) { const o = new THREE.Group(); o.rotation.y = b.rot; o.add(g); return o; }
    return g;
  }
  function freeGroup(g) {
    g.userData.gone = true;
    g.traverse(function (o) {
      if (o.isInstancedMesh) o.dispose();
      if (o.isSprite || (o.isMesh && o.userData.own)) { if (o.material.map && !o.material.map.userData.keep) o.material.map.dispose(); o.material.dispose(); if (o.userData.own === 'geo') o.geometry.dispose(); }
      if (o.isMesh && o.userData.ownGeo) o.geometry.dispose();
      if (o.isLineSegments && o.userData.own) { o.geometry.dispose(); o.material.dispose(); }
    });
  }

  /* ---------- Textes : étiquettes au-dessus des objets, inscriptions au sol ---------- */
  const TEX = new Map();
  function textTex(t, o) {
    o = o || {};
    const key = t + '|' + (o.bg || '') + '|' + (o.fg || '') + '|' + (o.px || 44);
    if (TEX.has(key)) return TEX.get(key);
    const px = o.px || 44, c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 ' + px + 'px "Segoe UI", Ubuntu, Arial, sans-serif';
    x.font = font;
    const w = Math.ceil(x.measureText(t).width) + (o.bg ? px * 0.9 : 8), h = Math.ceil(px * 1.5);
    c.width = Math.min(2048, w); c.height = h;
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (o.bg) { x.fillStyle = o.bg; const r = h / 2.4; x.beginPath(); x.moveTo(r, 0); x.arcTo(c.width, 0, c.width, h, r); x.arcTo(c.width, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, c.width, 0, r); x.fill(); }
    x.fillStyle = o.fg || '#1F2937'; x.fillText(t, c.width / 2, h / 2 + 1);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.userData.keep = true; tx.userData.ratio = c.width / c.height;
    TEX.set(key, tx);
    return tx;
  }
  function sprite(t, y, size) {
    const tx = textTex(t, { bg: 'rgba(255,255,255,0.92)', fg: '#1F2937' }), m = new THREE.SpriteMaterial({ map: tx, depthWrite: false });
    const s = new THREE.Sprite(m); s.scale.set(size * tx.userData.ratio, size, 1); s.position.y = y; s.renderOrder = 5; s.userData.label = true;
    return s;
  }
  function floorText(t, size, col, maxW) {
    const tx = textTex(t, { fg: col || '#374151', px: 64 }), w = Math.min(maxW || 1e9, size * tx.userData.ratio), h = w / tx.userData.ratio;
    const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    me.rotation.x = -Math.PI / 2; me.position.y = 0.03; me.renderOrder = 3; me.userData.own = 'geo'; me.userData.label = true;
    return me;
  }

  /* ---------- Murs : extrusion du plan, trous des portes et fenêtres ---------- */
  function planEls() { return (E.board && E.board.elements || []).filter(function (e) { return e.type === 'widget' && e.kind === 'plan' && lvShow(e); }); }
  /* Étages : chaque niveau posé au-dessus du précédent ; la 3D montre l'étage affiché et ceux du dessous */
  function lvY(el) { return AL.planLevels(E.board) ? AL.planLvBase(E.board, el.lv | 0) / 100 : 0; }
  function lvShow(el) { return !AL.planLevels(E.board) || (el.lv | 0) <= AL.planCur(E.board); }
  function lvCur(el) { return !AL.planLevels(E.board) || (el.lv | 0) === AL.planCur(E.board); }
  function curY() { return AL.planLevels(E.board) ? AL.planLvBase(E.board, AL.planCur(E.board)) / 100 : 0; }
  function axisOf(el) {
    const L = Math.max(el.w, el.h), S = Math.min(el.w, el.h), deg = (el.rot || 0) + (el.h > el.w ? 90 : 0), a = deg * D2R;
    return { cx: (el.x + el.w / 2) / 100, cz: (el.y + el.h / 2) / 100, L: L / 100, T: S / 100, a: a, ux: Math.cos(a), uz: Math.sin(a) };
  }
  function wallColor(el) {
    if (el.fill) return el.fill;
    return el.ptype === 'mur' ? '#ECE8E1' : '#F4F5F7';
  }
  /* un mur, découpé aux portes et fenêtres posées dessus */
  /* mur d'une pièce à étages : il monte d'autant d'étages ; chaque porte ou fenêtre l'ouvre à son étage */
  function wallG(el, opens, sol) {
    const A = axisOf(el), H1 = AL.planZ(el) / 100, ne = ET ? ET.wall(el) : 0, Ht = H1 + ne * (H1 + AL.LV_SLAB / 100), wb = ET ? ET.wallBase(el) / 100 : 0;
    const H = op.cut ? Math.min(CUT_H, Ht) : Ht, b = new Bd(), glass = el.ptype === 'vitree';
    const cut = [], wy = wb + lvY(el);
    opens.forEach(function (o) {
      const dx = (o.x + o.w / 2) / 100 - A.cx, dz = (o.y + o.h / 2) / 100 - A.cz, al = dx * A.ux + dz * A.uz, pp = -dx * A.uz + dz * A.ux;
      const oa = ((o.rot || 0) + (o.h > o.w ? 90 : 0)) * D2R, par = Math.abs(Math.sin(oa - A.a)) < 0.26;
      /* deux murs l'un contre l'autre (bureau contre le mur du bâtiment) : l'ouverture traverse les deux */
      if (!par || Math.abs(pp) > Math.max(0.3, A.T, (A.T + Math.min(o.w, o.h) / 100) / 2 + 0.12) || Math.abs(al) > A.L / 2 + 0.1) return;
      const half = Math.max(o.w, o.h) / 200, y0 = Math.max(0, AL.planA(o) / 100 + (o.y3 != null ? o.y3 : etBase(o) + lvY(o)) - wy), y1 = o.ptype === 'portailcoul' ? H : AL.planA(o) / 100 + (o.y3 != null ? o.y3 : etBase(o) + lvY(o)) - wy + AL.planZ(o) / 100;   /* portail : mur ouvert sur toute sa hauteur */
      if (y0 < H && y1 > 0.01) cut.push([Math.max(-A.L / 2, al - half), Math.min(A.L / 2, al + half), y0, Math.min(H, y1)]);
    });
    cut.sort(function (p, q) { return p[0] - q[0]; });
    const rv = AL.REV && AL.REV[el.rev] ? el.rev : (el.ptype === 'mur' && H1 >= 4 ? 'bardage' : 'enduit');
    const m = glass ? mat(AL.couleurOk && AL.couleurOk(el.fill) ? el.fill : '#9CA3AF', { r: 0.4, m: 0.5, w: true }) : op.maq ? mat(el.fill || '#F3F1EC', { r: 0.95, w: true }) : mat(WEB ? (el.fill || '#FFFFFF') : wallColor(el), { r: 0.92, m: rv === 'bardage' ? 0.35 : 0, w: true, tx: rv, tc: 1 }), cap = op.maq ? mat('#26232E', { r: 0.85, w: true }) : mat('#5B6573', { r: 0.7, w: true });
    const piece = function (u0, u1, y0, y1) {
      if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return;
      if (glass) {
        const gm = mat('#BFDBFE', { r: 0.1, m: 0.1, op: 0.32, w: true });
        b.box((u0 + u1) / 2, y0, 0, u1 - u0, y1 - y0, A.T * 0.35, gm);
        b.box((u0 + u1) / 2, y0, 0, u1 - u0, 0.08, A.T, m); b.box((u0 + u1) / 2, y1 - 0.06, 0, u1 - u0, 0.06, A.T, m);
        for (let u = u0; u <= u1 + 0.001; u += Math.max(0.6, (u1 - u0) / Math.max(1, Math.round((u1 - u0) / 1.2)))) b.box(Math.min(u1 - 0.025, Math.max(u0 + 0.025, u)), y0, 0, 0.05, y1 - y0, A.T, m);
      } else {
        b.box((u0 + u1) / 2, y0, 0, u1 - u0, y1 - y0, A.T, m);
        if (y1 >= H - 0.001 && (el.ptype === 'mur' || op.maq || op.cut)) b.box((u0 + u1) / 2, H, 0, u1 - u0, op.maq || op.cut ? 0.02 : 0.025, A.T + 0.004, cap);
      }
      if (sol) solids.push({ wall: true, cx: A.cx + A.ux * (u0 + u1) / 2, cz: A.cz + A.uz * (u0 + u1) / 2, a: A.a, hw: (u1 - u0) / 2, hd: A.T / 2 + 0.02, y0: y0 + wb, y1: y1 + wb });
    };
    /* bandes verticales entre les bords des ouvertures ; dans chaque bande, le mur remplit la hauteur hors des ouvertures */
    const us = [-A.L / 2, A.L / 2];
    cut.forEach(function (c) { us.push(c[0], c[1]); });
    us.sort(function (p, q) { return p - q; });
    for (let i = 0; i < us.length - 1; i++) {
      const u0 = us[i], u1 = us[i + 1]; if (u1 - u0 < 0.005) continue;
      const um = (u0 + u1) / 2, gaps = cut.filter(function (c) { return c[0] <= um && c[1] >= um; }).sort(function (p, q) { return p[2] - q[2]; });
      let y = 0;
      gaps.forEach(function (c) { if (c[2] > y) piece(u0, u1, y, c[2]); y = Math.max(y, c[3]); });
      piece(u0, u1, y, H);
    }
    const g = bake(b); g.position.set(A.cx, lvY(el) + wb, A.cz); g.rotation.y = -A.a; g.userData.wall = true; g.userData.percees = cut.length; g.userData.id = el.id; g.userData.pick = true;
    return g;
  }
  function buildWalls() {
    if (wallsG) { world.remove(wallsG); freeGroup(wallsG); }
    wallsG = new THREE.Group(); solids = solids.filter(function (s) { return !s.wall; });
    const els = planEls(), opens = els.filter(function (e) { return AL.PLAN_OPEN[e.ptype] || (e.ptype === 'portailcoul' && e.mur); });
    els.forEach(function (el) { if (AL.PLAN_WALL[el.ptype]) wallsG.add(wallG(el, opens.filter(function (o) { return (o.lv | 0) === (el.lv | 0); }), lvCur(el))); });
    world.add(wallsG);
    applyXray();
  }

  /* ---------- Sols et secteurs ---------- */
  const FLOOR_Y = { sol: 0.004, route: 0.006, parking: 0.007, rondpoint: 0.0075, quai: 0.008, zone: 0.012, allee: 0.016, pieton: 0.02, danger: 0.02 };
  /* trémies : le sol d'un étage s'ouvre au-dessus des escaliers de l'étage d'en dessous */
  const STAIR = { escalier: 1, escquart: 1, eschel: 1 };
  function tremies(el) {
    const lv = el.lv | 0; if (!lv || el.rot) return [];
    const W = el.w / 100, D = el.h / 100, cx = (el.x + el.w / 2) / 100, cz = (el.y + el.h / 2) / 100, out = [];
    (E.board.elements || []).forEach(function (s) {
      if (s.type !== 'widget' || s.kind !== 'plan' || !STAIR[s.ptype] || (s.lv | 0) !== lv - 1) return;
      const a = (s.rot || 0) * D2R, c = Math.cos(a), sn = Math.sin(a), hx = s.w / 200, hz = s.h / 200, sx = (s.x + s.w / 2) / 100, sz = (s.y + s.h / 2) / 100;
      const pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(function (q) { return [sx + q[0] * c - q[1] * sn - cx, sz + q[0] * sn + q[1] * c - cz]; });
      if (!pts.every(function (q) { return Math.abs(q[0]) < W / 2 - 0.01 && Math.abs(q[1]) < D / 2 - 0.01; })) return;
      out.push(new THREE.Path(pts.map(function (q) { return new THREE.Vector2(q[0], -q[1]); })));
    });
    return out;
  }
  function floorShape(el, W, D) {
    const sh = new THREE.Shape((el.pts || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return new THREE.Vector2(q[0] * W - W / 2, -(q[1] * D - D / 2)); }));
    if (el.ptype === 'sol') sh.holes = tremies(el).concat(ET && (el.niv | 0) > 0 ? etHoles(el, (el.niv | 0) - 1) : []);
    return sh;
  }
  /* anneau entre deux ellipses (dehors rx1/ry1, dedans rx2/ry2), de l'angle a0 à a1, face vers le haut */
  function ellRing(rx1, ry1, rx2, ry2, a0, a1, seg) {
    const pos = [], idx = [];
    for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, c = Math.cos(a), s = Math.sin(a); pos.push(rx1 * c, 0, ry1 * s, rx2 * c, 0, ry2 * s); }
    for (let i = 0; i < seg; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); return ge;
  }
  function floorObj(el) {
    const W = el.w / 100, D = el.h / 100, st2 = (AL.PLAN_STYLE[el.ptype] || AL.PLAN_STYLE.vide), f = el.fill || st2[0], s = el.stroke || (el.fill && AL.fonce ? AL.fonce(el.fill, 0.45) : st2[1]), b = new Bd();
    let y = FLOOR_Y[el.ptype] || 0.01;
    const g = new THREE.Group();
    /* couleur choisie (panneau de droite) : rendue telle quelle, le revêtement ne garde que son relief (tc: 0) */
    if (el.ptype === 'sol') {
      y = 0.010 - 0.008 * Math.min(1, Math.log10(1 + W * D) / 4);   /* pièce posée sur un sol plus grand : toujours au-dessus */
      const geo = new THREE.ShapeGeometry(floorShape(el, W, D)); geo.rotateX(-Math.PI / 2);
      const rv = AL.REV && AL.REV[el.rev] ? el.rev : 'beton';
      const me = new THREE.Mesh(geo, WEB ? mat(el.fill || (rv === 'herbe' ? '#B4DC8C' : '#FFFFFF'), { r: 0.85, tx: rv, tc: el.fill ? 0 : 1 }) : mat(f, { r: 0.95 })); me.position.y = y; me.receiveShadow = true; me.userData.ownGeo = true;
      g.add(me);
    } else if (el.ptype === 'allee') {
      b.box(0, y - 0.004, 0, W, 0.004, D, mat(el.fill || '#D5DAE0', { r: 0.95 }));
      const lw = 0.1, L = Math.max(W, D), hor = W >= D, yel = mat(el.fill && !el.stroke ? s : '#F5B30F', { r: 0.6 });
      if (hor) { b.box(0, y, -D / 2 + lw / 2, W, 0.004, lw, yel).box(0, y, D / 2 - lw / 2, W, 0.004, lw, yel); }
      else { b.box(-W / 2 + lw / 2, y, 0, lw, 0.004, D, yel).box(W / 2 - lw / 2, y, 0, lw, 0.004, D, yel); }
      for (let t = -L / 2 + 1; t < L / 2 - 0.6; t += 2.5) { if (hor) b.box(t + 0.6, y, 0, 1.2, 0.004, 0.08, mat('#FFFFFF', { r: 0.6 })); else b.box(0, y, t + 0.6, 0.08, 0.004, 1.2, mat('#FFFFFF', { r: 0.6 })); }
    } else if (el.ptype === 'route' || el.ptype === 'parking') {
      /* enrobé, bordures en béton, marquages et butées de roue (même calcul que la vue de dessus) */
      b.box(0, y - 0.004, 0, W, 0.004, D, WEB ? mat(el.fill || '#8E9196', { r: 0.9, tx: 'enrobe', tc: el.fill ? 0 : 1 }) : mat(el.fill || '#5C5F63', { r: 0.95 }));
      const hor = W >= D, L = Math.max(W, D), S = Math.min(W, D), M = { m: mat('#F8FAFC', { r: 0.55 }), b: mat('#C9C5BE', { r: 0.9 }), s: mat('#BDB8B0', { r: 0.9 }) }, HT = { m: 0.003, b: 0.12, s: 0.1 };
      AL.voirieParts(el.ptype, L * 100, S * 100).forEach(function (q) {
        const u = (q.u + q.du / 2) / 100 - L / 2, v = (q.v + q.dv / 2) / 100 - S / 2, du = q.du / 100, dv = q.dv / 100;
        if (hor) b.box(u, y, v, du, HT[q.k], dv, M[q.k]); else b.box(v, y, u, dv, HT[q.k], du, M[q.k]);
      });
    } else if (el.ptype === 'rondpoint') {
      /* même calcul que la vue de dessus : anneau, bande en pavés, bordure en relief et îlot en herbe */
      const RP = AL.rondpoint(el.w, el.h), rx = W / 2, ry = D / 2, rw = RP.rw / 100, ap = RP.ap / 100, cb = RP.cb / 100, hc = 0.14;
      const disc = function (dr, m, yy) { const sh = new THREE.Shape(); sh.absellipse(0, 0, Math.max(0.05, rx - dr), Math.max(0.05, ry - dr), 0, Math.PI * 2, false, 0); const ge = new THREE.ShapeGeometry(sh, 64); ge.rotateX(-Math.PI / 2); const me = new THREE.Mesh(ge, m); me.position.y = yy; me.receiveShadow = true; me.userData.ownGeo = true; g.add(me); };
      disc(0, WEB ? mat(el.fill || '#8E9196', { r: 0.9, tx: 'enrobe', tc: el.fill ? 0 : 1 }) : mat(el.fill || '#5C5F63', { r: 0.95 }), y - 0.002);
      if (RP.voies > 1) {
        const n = Math.max(12, Math.round(Math.PI * (rx + ry - rw) / 8)), wm = mat('#F8FAFC', { r: 0.55 });
        for (let i = 0; i < n; i++) { const a0 = i * Math.PI * 2 / n, ge = ellRing(rx - rw / 2 + 0.06, ry - rw / 2 + 0.06, rx - rw / 2 - 0.06, ry - rw / 2 - 0.06, a0, a0 + Math.PI * 2 / n * 0.375, 6), me = new THREE.Mesh(ge, wm); me.position.y = y + 0.001; me.userData.ownGeo = true; g.add(me); }
      }
      disc(rw, WEB ? mat('#B8B2A8', { r: 0.9, tx: 'paves', tc: 1 }) : mat('#A9A39A', { r: 0.9 }), y);
      if (cb > 0.01) {
        const sh = new THREE.Shape(); sh.absellipse(0, 0, rx - rw - ap, ry - rw - ap, 0, Math.PI * 2, false, 0);
        const ho = new THREE.Path(); ho.absellipse(0, 0, Math.max(0.05, rx - rw - ap - cb), Math.max(0.05, ry - rw - ap - cb), 0, Math.PI * 2, true, 0); sh.holes.push(ho);
        const ge = new THREE.ExtrudeGeometry(sh, { depth: hc, bevelEnabled: false, curveSegments: 64 }); ge.rotateX(-Math.PI / 2);
        const me = new THREE.Mesh(ge, mat('#D9D6D0', { r: 0.85 })); me.position.y = y; me.castShadow = true; me.receiveShadow = true; me.userData.ownGeo = true; g.add(me);
      }
      disc(rw + ap + cb, WEB ? mat('#B4DC8C', { r: 0.9, tx: 'herbe', tc: 1 }) : mat('#7FB85E', { r: 0.95 }), y + hc - 0.01);
    } else if (el.ptype === 'pieton') {
      b.box(0, y - 0.004, 0, W, 0.004, D, el.fill ? mat(el.fill, { r: 0.9, op: 0.85 }) : mat('#4ADE80', { r: 0.9, op: 0.55 }));
      const L = Math.max(W, D), n = Math.max(2, Math.round(L / 0.5)), sp = L / n, wht = mat('#FFFFFF', { r: 0.6 });
      for (let i = 0; i < n; i++) { const t = -L / 2 + (i + 0.5) * sp; if (W >= D) b.box(t, y, 0, sp * 0.5, 0.004, D - 0.12, wht); else b.box(0, y, t, W - 0.12, 0.004, sp * 0.5, wht); }
    } else if (el.ptype === 'danger') {
      b.box(0, y - 0.004, 0, W, 0.004, D, mat(el.fill || '#FDE68A', { r: 0.9, op: el.fill ? 0.8 : 0.6 }));
      const k = 0.3, yel = mat('#F5B30F', { r: 0.6 }), blk = mat('#1F2937', { r: 0.6 });
      for (let t = -W / 2, i = 0; t < W / 2 - 0.01; t += k, i++) { const w = Math.min(k, W / 2 - t), m = i % 2 ? blk : yel; b.box(t + w / 2, y, -D / 2 + 0.07, w, 0.004, 0.14, m).box(t + w / 2, y, D / 2 - 0.07, w, 0.004, 0.14, m); }
      for (let t = -D / 2 + 0.14, i = 0; t < D / 2 - 0.15; t += k, i++) { const w = Math.min(k, D / 2 - 0.14 - t), m = i % 2 ? blk : yel; b.box(-W / 2 + 0.07, y, t + w / 2, 0.14, 0.004, w, m).box(W / 2 - 0.07, y, t + w / 2, 0.14, 0.004, w, m); }
    } else if (el.ptype === 'quai') {
      b.box(0, y - 0.004, 0, W, 0.004, D, mat(el.fill || '#9CA3AF', { r: 0.95 }));
      const hor = W >= D;
      for (let i = 0; i < 6; i++) { if (hor) b.box(-W / 2 + (i + 0.25) * W / 6, y, D / 2 - 0.08, W / 12, 0.004, 0.16, mat('#F5B30F')); else b.box(W / 2 - 0.08, y, -D / 2 + (i + 0.25) * D / 6, 0.16, 0.004, D / 12, mat('#F5B30F')); }
    } else {
      b.box(0, y - 0.004, 0, W, 0.004, D, mat(f, { r: 0.95, op: 0.6 }));
      const lw = 0.06, sm = mat(s, { r: 0.6 });
      b.box(0, y, -D / 2 + lw / 2, W, 0.004, lw, sm).box(0, y, D / 2 - lw / 2, W, 0.004, lw, sm).box(-W / 2 + lw / 2, y, 0, lw, 0.004, D - lw * 2, sm).box(W / 2 - lw / 2, y, 0, lw, 0.004, D - lw * 2, sm);
    }
    g.add(bake(b, false));
    const nm = el.ptype === 'pieton' ? '' : (el.name || '');
    if (nm && op.labels) {
      const vt = D > W * 1.6, t = floorText(nm, Math.max(0.35, Math.min(1.3, Math.min(W, D) * 0.2)), el.ptype === 'sol' ? '#6B7280' : s, (vt ? D : W) * 0.9);
      if (vt) t.rotation.z = Math.PI / 2;
      g.add(t);
    }
    g.traverse(function (o) { if (o.isMesh && !o.userData.label) { o.castShadow = false; o.receiveShadow = true; } });
    return g;
  }

  /* ---------- Équipements, ouvrants et opérateurs ---------- */
  const C = { metal: '#7B8794', dark: '#1F2937', black: '#111827', yel: '#F5B30F', ora: '#F28C1A', blue: '#1F4E79', wood: '#C89B67', card: '#C8A27A', white: '#F8FAFC', red: '#DC2626', green: '#16A34A', glass: '#93C5FD', skin: '#E9BE9B' };
  function M(c, o) { return mat(c, o); }
  /* Construit avec la grande longueur suivant x */
  function longAxis(el, b) { const W = el.w / 100, D = el.h / 100; if (D > W) { b.rot = -Math.PI / 2; return [D, W]; } return [W, D]; }
  function door(b, el, W, T, H) {
    const fl = el.flip || 0, hr = !!(fl & 1), dn = !!(fl & 2), sz = dn ? 1 : -1, fr = M('#6B7280', { r: 0.5, m: 0.3 }), lf = M(el.fill && el.fill !== '#FFFFFF' ? el.fill : '#C9A27A', { r: 0.6 });
    b.box(-W / 2 + 0.03, 0, 0, 0.06, H, T + 0.02, fr).box(W / 2 - 0.03, 0, 0, 0.06, H, T + 0.02, fr).box(0, H - 0.06, 0, W, 0.06, T + 0.02, fr);
    const leaf = function (hx, len, s1) {
      const ang = 72 * D2R, dx = s1 * Math.cos(ang), dz = sz * Math.sin(ang), z0 = sz * T / 2, cx = hx + dx * len / 2, cz = z0 + dz * len / 2;
      b.box(cx, 0.01, cz, len, H - 0.08, 0.045, lf, 0, Math.atan2(-dz, dx), 0);
      b.box(hx + dx * len * 0.86, 1.0, z0 + dz * len * 0.86, 0.12, 0.03, 0.08, M('#D1D5DB', { r: 0.3, m: 0.8 }), 0, Math.atan2(-dz, dx), 0);
    };
    const t = el.ptype;
    if (t === 'porte') leaf(hr ? W / 2 - 0.06 : -W / 2 + 0.06, W - 0.12, hr ? -1 : 1);
    else if (t === 'porte2') { leaf(-W / 2 + 0.06, W / 2 - 0.08, 1); leaf(W / 2 - 0.06, W / 2 - 0.08, -1); }
    else if (t === 'coulissante') {
      const z = sz * (T / 2 + 0.04), x = hr ? -W * 0.55 : W * 0.55;
      b.box(x, 0.01, z, W, H - 0.06, 0.04, lf).box(0, H, z, W * 2.2, 0.08, 0.06, fr);
      b.box(x, 0.06, z, W - 0.1, H * 0.3, 0.046, M('#93C5FD', { r: 0.1, op: 0.5 }));
    }
  }
  /* Objets de la bibliothèque : pièces décrites dans modeles.js */
  const CONES = new Map(), WEDGE = (function () {
    const A = [-.5, -.5, -.5], B = [.5, -.5, -.5], Cc = [.5, -.5, .5], Dd = [-.5, -.5, .5], Ee = [-.5, .5, 0], F = [.5, .5, 0];
    const t = [A, B, Cc, A, Cc, Dd, A, F, B, A, Ee, F, Dd, Cc, F, Dd, F, Ee, A, Dd, Ee, B, F, Cc], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([].concat.apply([], t), 3)); g.computeVertexNormals(); return g;
  })();
  const _eY = new THREE.Euler(), _eX = new THREE.Euler(), _qm = new THREE.Quaternion(), SHG = new Map();
  function shapeGeo(n) {
    let g = SHG.get(n); if (g) return g;
    const sh = AL.modelShape(n), pos = [];
    sh.f.forEach(function (f) {
      let P = f.map(function (i) { return sh.v[i]; });
      const a = P[0], b2 = P[1], c2 = P[2], nx = (b2[1] - a[1]) * (c2[2] - a[2]) - (b2[2] - a[2]) * (c2[1] - a[1]), ny = (b2[2] - a[2]) * (c2[0] - a[0]) - (b2[0] - a[0]) * (c2[2] - a[2]), nz = (b2[0] - a[0]) * (c2[1] - a[1]) - (b2[1] - a[1]) * (c2[0] - a[0]);
      let cx = 0, cy = 0, cz = 0; P.forEach(function (p) { cx += p[0]; cy += p[1]; cz += p[2]; });
      if (nx * cx + ny * cy + nz * cz < 0) P = P.slice().reverse();
      for (let k = 1; k < P.length - 1; k++) pos.push(P[0][0], P[0][1], P[0][2], P[k][0], P[k][1], P[k][2], P[k + 1][0], P[k + 1][1], P[k + 1][2]);
    });
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); SHG.set(n, g); return g;
  }
  /* matières des modèles plaquées d'une texture (bois, béton, tissu…) */
  const TXN = { palette: ['bois', 0], bois: ['bois', 0], boisC: ['bois', 0], boisF: ['bois', 0], beton: ['banche', 0], ballast: ['gravier', 1], pierre: ['pierre', 0], herbe: ['herbe', 0], cuir: ['cuir', 0], tuile: ['tuiles', 1] };
  const TXM = { canape: 'tissu', canape2: 'tissu', canangle: 'tissu', fauteuil: 'tissu', lit2: 'bois', lit1: 'bois', biblio: 'bois', tablebasse: 'bois', buffet: 'bois', tablemanger: 'bois', chevet: 'bois', banc: 'bois', reunion: 'bois', bureaul: 'bois', table: 'bois', bureau: 'bois' };
  function modelBuild(el, T, mode) {
    const b = new Bd(), col = el.fill && el.fill !== T.old ? el.fill : T.col, mt = TXM[T.fb || el.ptype];
    AL.modelParts(el, mode || 'r').forEach(function (q) {
      let geo = BOX;
      if (q[0] === 'c') geo = CYL; else if (q[0] === 's') geo = SPH; else if (q[0] === 'w') geo = WEDGE; else if (q[0] === 'x') geo = shapeGeo(q[11]);
      else if (q[0] === 'k') { const k = q[11][0].toFixed(2) + ',' + q[11][1].toFixed(2); geo = CONES.get(k); if (!geo) { geo = new THREE.CylinderGeometry(q[11][0] * 0.5, q[11][1] * 0.5, 1, 22); CONES.set(k, geo); } }
      const mm = AL.modelMat(q[1], col), nm = typeof q[1] === 'string' ? q[1] : '';
      let tx = null;
      if (nm.slice(0, 3) === 'tx:') tx = [nm.slice(3), 1]; else if (TXN[nm]) tx = TXN[nm]; else if (mt && (nm === 'main' || nm === 'mainD' || nm === 'mainL')) tx = [mt, 0];
      const m = mat(tx && tx[1] ? (nm.slice(0, 3) === 'tx:' ? (el.fill && /^#[0-9a-f]{6}$/i.test(el.fill) ? el.fill : '#FFFFFF') : mm[0]) : mm[0], { r: tx ? Math.max(0.5, mm[1]) : mm[1], m: mm[2], op: mm[3] == null ? 1 : mm[3], tx: tx ? tx[0] : '', tc: tx ? tx[1] : 0 });
      let rx = 0, ry = 0, rz = 0;
      if (q[8] || q[9] || q[10]) { _eY.set(q[8], q[9], q[10], 'YXZ'); _qm.setFromEuler(_eY); _eX.setFromQuaternion(_qm, 'XYZ'); rx = _eX.x; ry = _eX.y; rz = _eX.z; }
      b.p.push([geo, m, q[2], q[3], q[4], q[5], q[6], q[7], rx, ry, rz]);
    });
    return b;
  }
  function build(el) {
    const MD = AL.MODELS && AL.MODELS[el.ptype];
    if (MD && !MD.keep) return modelBuild(el, MD);
    const t = el.ptype, b = new Bd(), W = el.w / 100, D = el.h / 100, H = AL.planZ(el) / 100;
    const sty = AL.PLAN_STYLE[t] || AL.PLAN_STYLE.vide, fill = el.fill || sty[0];
    switch (t) {
      case 'porte': case 'porte2': case 'coulissante': door(b, el, W, D, H); break;
      case 'portail': {
        const pn = M(el.fill && el.fill !== '#E5E7EB' ? el.fill : '#D7DCE2', { r: 0.5, m: 0.25 }), rib = M('#AEB6C0', { r: 0.5, m: 0.3 });
        b.box(0, 0, 0, W - 0.04, H, 0.06, pn);
        for (let y = 0.5; y < H - 0.1; y += 0.5) b.box(0, y, 0.035, W - 0.06, 0.03, 0.02, rib).box(0, y, -0.035, W - 0.06, 0.03, 0.02, rib);
        b.box(0, H * 0.58, 0.032, W * 0.8, 0.28, 0.02, M('#1E3A8A', { r: 0.15, op: 0.75 }));
        b.box(-W / 2 - 0.05, 0, 0, 0.1, H + 0.2, Math.max(0.1, D), M(C.dark, { r: 0.6 })).box(W / 2 + 0.05, 0, 0, 0.1, H + 0.2, Math.max(0.1, D), M(C.dark, { r: 0.6 }));
        break;
      }
      case 'fenetre': {
        const fr = M('#F9FAFB', { r: 0.4 }), gl = M('#9ACDEB', { r: 0.08, m: 0.1, op: 0.38 });
        b.box(0, 0, 0, W, 0.06, D + 0.06, fr).box(0, H - 0.06, 0, W, 0.06, D, fr).box(-W / 2 + 0.03, 0, 0, 0.06, H, D, fr).box(W / 2 - 0.03, 0, 0, 0.06, H, D, fr).box(0, 0, 0, 0.05, H, D * 0.7, fr);
        b.box(0, 0.06, 0, W - 0.1, H - 0.12, 0.02, gl);
        break;
      }
      case 'ouverture': break;
      case 'modele3d': b.box(0, 0, 0, W, H, D, M('#CBD5E1', { r: 0.6, op: 0.45 })); break;
      case 'portefenetre': case 'baie': {
        const fr = M(el.fill && el.fill !== '#FFFFFF' ? el.fill : '#F3F4F6', { r: 0.35, m: 0.1 }), gl = M('#9ACDEB', { r: 0.06, m: 0.1, op: 0.34 }), lw = W / 2;
        b.box(0, 0, 0, W, 0.05, D + 0.04, fr).box(0, H - 0.07, 0, W, 0.07, D, fr).box(-W / 2 + 0.035, 0, 0, 0.07, H, D, fr).box(W / 2 - 0.035, 0, 0, 0.07, H, D, fr);
        for (let i = 0; i < 2; i++) {
          const x = -W / 2 + lw * (i + 0.5) + (t === 'baie' ? (i ? -0.04 : 0.04) : 0), zz = t === 'baie' ? (i ? 0.03 : -0.03) : 0;
          b.box(x, 0.05, zz, lw - 0.02, 0.07, 0.05, fr).box(x, H - 0.14, zz, lw - 0.02, 0.07, 0.05, fr).box(x - lw / 2 + 0.04, 0.05, zz, 0.06, H - 0.12, 0.05, fr).box(x + lw / 2 - 0.04, 0.05, zz, 0.06, H - 0.12, 0.05, fr);
          b.box(x, 0.12, zz, lw - 0.14, H - 0.26, 0.012, gl);
          b.box(x + (i ? -1 : 1) * (lw / 2 - 0.08), H * 0.48, zz + 0.04, 0.02, 0.16, 0.02, M('#9CA3AF', { r: 0.3, m: 0.8 }));
        }
        break;
      }
      case 'garage': {
        const pn = M(el.fill && el.fill !== '#E5E7EB' ? el.fill : '#EEF0F2', { r: 0.45, m: 0.25 }), gr = M('#C8CDD3', { r: 0.5, m: 0.3 }), n = Math.max(3, Math.round(H / 0.52));
        b.box(0, 0, 0, W - 0.06, H, 0.05, pn);
        for (let i = 1; i < n; i++) b.box(0, i * H / n, 0.028, W - 0.08, 0.015, 0.01, gr);
        for (let i = 0; i < n; i++) for (let k = 1; k < 4; k++) b.box(-W / 2 + k * W / 4, i * H / n + H / n * 0.35, 0.03, W / 4 - 0.25, H / n * 0.3, 0.008, gr);
        const fm = M('#E5E7EB', { r: 0.5 });
        b.box(-W / 2 - 0.04, 0, 0, 0.08, H + 0.1, Math.max(0.08, D), fm).box(W / 2 + 0.04, 0, 0, 0.08, H + 0.1, Math.max(0.08, D), fm).box(0, H, 0, W + 0.16, 0.1, Math.max(0.08, D), fm);
        b.box(0, 0.9, 0.04, 0.2, 0.04, 0.03, M('#6B7280', { r: 0.3, m: 0.8 }));
        break;
      }
      case 'porterapide': {
        const ct = M(el.fill && el.fill !== '#E5E7EB' ? el.fill : '#F28C1A', { r: 0.55 }), gd = M('#9CA3AF', { r: 0.45, m: 0.5 });
        b.box(0, 0, 0, W - 0.2, H - 0.45, 0.02, ct).box(0, H * 0.45, 0.012, W * 0.7, 0.45, 0.006, M('#BFDBFE', { r: 0.1, op: 0.55 }));
        for (let y = 0.6; y < H - 0.5; y += 0.6) b.box(0, y, 0.014, W - 0.22, 0.03, 0.01, M('#374151', { r: 0.5 }));
        b.box(-W / 2 + 0.08, 0, 0, 0.16, H, Math.max(0.2, D), gd).box(W / 2 - 0.08, 0, 0, 0.16, H, Math.max(0.2, D), gd);
        b.box(0, H - 0.45, 0, W, 0.45, Math.max(0.35, D + 0.1), M('#D1D5DB', { r: 0.4, m: 0.4 })).box(W / 2 - 0.08, H - 0.9, Math.max(0.2, D) / 2 + 0.12, 0.2, 0.3, 0.15, M('#1F2937', { r: 0.5 }));
        b.box(0, 0, 0.03, W - 0.22, 0.12, 0.05, M('#1F2937', { r: 0.6 }));
        break;
      }
      case 'poteau':
        b.box(0, 0, 0, W, H, D, M(el.fill && el.fill !== sty[0] ? el.fill : '#6B7280', { r: 0.45, m: 0.55 }));
        b.box(0, 0, 0, W + 0.1, 1.0, D + 0.1, M(C.yel, { r: 0.6 })).box(0, 0.3, 0, W + 0.104, 0.12, D + 0.104, M(C.dark)).box(0, 0.66, 0, W + 0.104, 0.12, D + 0.104, M(C.dark));
        break;
      case 'escalier': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], n = Math.max(3, Math.round(H / 0.18)), sm = M(el.fill && el.fill !== sty[0] ? el.fill : '#D1D5DB', { r: 0.85 });
        for (let i = 0; i < n; i++) b.box(-L / 2 + (i + 0.5) * L / n, 0, 0, L / n + 0.002, (i + 1) * H / n, S, sm);
        const ln = Math.hypot(L, H), an = Math.atan2(H, L), rm = M('#475569', { r: 0.4, m: 0.6 });
        [-1, 1].forEach(function (s) { b.box(0, H / 2 + 0.9 - 0.02, s * (S / 2 - 0.04), ln, 0.05, 0.05, rm, 0, 0, an); for (let i = 0; i <= 3; i++) { const x = -L / 2 + i * L / 3; b.box(x, (i / 3) * H, s * (S / 2 - 0.04), 0.04, 0.95, 0.04, rm); } });
        break;
      }
      case 'rack': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], nb = Math.max(1, Math.round(L * 100 / (el.bay || 270))), bl = L / nb, n = el.lev || Math.max(2, Math.round(H / 1.5)), gp = H / n;
        const up = M(el.fill && el.fill !== '#DCE6F2' ? el.fill : '#1F4E79', { r: 0.5, m: 0.35 }), bm = M(C.ora, { r: 0.5, m: 0.3 }), wd = M(C.wood, { r: 0.9 });
        const cards = [M('#C8A27A', { r: 0.9 }), M('#B98E61', { r: 0.9 }), M('#D7B993', { r: 0.9 })];
        for (let i = 0; i <= nb; i++) { const x = -L / 2 + i * bl; [-1, 1].forEach(function (s) { b.box(Math.max(-L / 2 + 0.04, Math.min(L / 2 - 0.04, x)), 0, s * (S / 2 - 0.04), 0.08, H, 0.08, up); }); for (let k = 1; k <= 3; k++) b.box(Math.max(-L / 2 + 0.04, Math.min(L / 2 - 0.04, x)), k * H / 3.4, 0, 0.03, 0.03, S - 0.1, up); }
        const np = Math.max(1, Math.floor((bl - 0.1) / 0.85)), pd = Math.min(1.2, S - 0.05), lh = Math.max(0.3, Math.min(1.15, gp - 0.12 - 0.144 - 0.15));
        for (let j = 1; j < n; j++) for (let i = 0; i < nb; i++) [-1, 1].forEach(function (s) { b.box(-L / 2 + (i + 0.5) * bl, j * gp, s * (S / 2 - 0.04), bl - 0.08, 0.12, 0.05, bm); });
        for (let j = 0; j < n; j++) for (let i = 0; i < nb; i++) for (let k = 0; k < np; k++) {
          const hs = hash(el.id + ':' + i + ':' + j + ':' + k); if (hs % 10 > 7) continue;
          const x = -L / 2 + i * bl + (k + 0.5) * bl / np, y = j ? j * gp + 0.12 : 0;
          b.box(x, y, 0, 0.8, 0.144, pd, wd);
          b.box(x, y + 0.144, 0, 0.76, lh * (0.8 + (hs % 5) * 0.05), pd - 0.04, cards[hs % 3]);
        }
        break;
      }
      case 'rayonnage': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], ns = Math.max(1, Math.round(L)), sl = L / ns, gm = M('#9CA3AF', { r: 0.5, m: 0.4 }), sh = M('#CBD5E1', { r: 0.6, m: 0.2 });
        const bins = [M('#2563EB', { r: 0.6 }), M('#F28C1A', { r: 0.6 }), M('#16A34A', { r: 0.6 })];
        for (let i = 0; i <= ns; i++) { const x = Math.max(-L / 2 + 0.02, Math.min(L / 2 - 0.02, -L / 2 + i * sl)); b.box(x, 0, -S / 2 + 0.02, 0.04, H, 0.04, gm).box(x, 0, S / 2 - 0.02, 0.04, H, 0.04, gm); }
        const lv = Math.max(3, Math.round(H / 0.45));
        for (let j = 0; j < lv; j++) {
          const y = 0.1 + j * (H - 0.15) / (lv - 1); b.box(0, y, 0, L, 0.02, S, sh);
          if (j < lv - 1) for (let i = 0; i < ns; i++) for (let k = 0; k < 3; k++) { const hs = hash(el.id + 'r' + i + j + k); if (hs % 4 === 0) continue; b.box(-L / 2 + i * sl + (k + 0.5) * sl / 3, y + 0.02, 0, sl / 3 - 0.06, Math.min(0.25, (H - 0.15) / (lv - 1) - 0.1), S * 0.8, bins[hs % 3]); }
        }
        break;
      }
      case 'palette': {
        const wd = M(C.wood, { r: 0.9 }), dk = M('#A97D4F', { r: 0.9 });
        [-1, 0, 1].forEach(function (s) { b.box(0, 0, s * (D / 2 - 0.05), W, 0.1, 0.1, dk); });
        for (let i = 0; i < 5; i++) b.box(-W / 2 + (i + 0.5) * W / 5, 0.1, 0, W / 5 - 0.03, 0.022, D, wd);
        if (el.load !== false) {
          const lh = Math.max(0.2, Math.min(H - 0.144, 1.3)), cm = M(el.fill && el.fill !== sty[0] ? el.fill : C.card, { r: 0.85 });
          b.box(0, 0.144, 0, W - 0.04, lh, D - 0.04, cm);
          b.box(0, 0.144, 0, 0.05, lh + 0.004, D - 0.035, M('#1F2937')).box(-W * 0.25, 0.144 + lh, 0, W * 0.3, 0.004, D * 0.5, M('#F8FAFC'));
        }
        break;
      }
      case 'bac': {
        const ym = M(C.yel, { r: 0.6 }), wl = 0.04;
        b.box(0, 0, 0, W, 0.04, D, ym).box(0, 0, -D / 2 + wl / 2, W, H, wl, ym).box(0, 0, D / 2 - wl / 2, W, H, wl, ym).box(-W / 2 + wl / 2, 0, 0, wl, H, D, ym).box(W / 2 - wl / 2, 0, 0, wl, H, D, ym);
        b.box(0, H - 0.03, 0, W - 0.08, 0.03, D - 0.08, M('#6B7280', { r: 0.6, m: 0.5 }));
        const r = Math.min(0.29, Math.min(W / 4, D / 2) - 0.02), bm = M('#2563EB', { r: 0.45, m: 0.2 });
        b.cyl(-W / 4, H, 0, r, 0.88, bm).cyl(W / 4, H, 0, r, 0.88, bm);
        break;
      }
      case 'armoire': {
        const cm = M(fill === sty[0] ? '#A3ADB8' : fill, { r: 0.5, m: 0.3 }), dk = M(C.dark);
        b.box(0, 0, 0, W, H, D, cm).box(0, 0.05, D / 2 + 0.002, 0.012, H - 0.1, 0.006, dk).box(-0.08, H * 0.5, D / 2 + 0.01, 0.03, 0.18, 0.02, dk).box(0.08, H * 0.5, D / 2 + 0.01, 0.03, 0.18, 0.02, dk);
        break;
      }
      case 'casier': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], n = Math.max(1, Math.round(L / 0.3)), cm = M(fill === sty[0] ? '#7C8DA5' : fill, { r: 0.55, m: 0.3 }), dk = M('#334155');
        b.box(0, 0, 0, L, H, S, cm);
        for (let i = 1; i < n; i++) b.box(-L / 2 + i * L / n, 0.05, S / 2 + 0.002, 0.012, H - 0.1, 0.006, dk);
        for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; b.box(x, H * 0.55, S / 2 + 0.008, 0.05, 0.02, 0.02, M('#D1D5DB', { m: 0.8, r: 0.3 })); for (let k = 0; k < 3; k++) b.box(x, H - 0.25 - k * 0.04, S / 2 + 0.004, L / n * 0.5, 0.012, 0.006, dk); }
        break;
      }
      case 'chariot': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], fk = L * 0.34, x0 = -L / 2 + fk, body = M(fill === sty[0] ? C.yel : fill, { r: 0.45, m: 0.15 }), dk = M('#374151', { r: 0.5, m: 0.4 }), bk = M(C.black, { r: 0.8 });
        b.box((x0 + 0.1 + L / 2) / 2, 0.22, 0, L / 2 - x0 - 0.1, 0.85, S, body);
        b.box(L / 2 - 0.22, 0.22, 0, 0.44, 1.0, S, dk);
        b.box(L / 2 - 0.55, 1.07, 0, 0.42, 0.12, S * 0.5, bk).box(L / 2 - 0.75, 1.19, 0, 0.08, 0.45, S * 0.5, bk);
        b.box(x0 + 0.45, 1.07, 0, 0.05, 0.45, 0.05, bk, 0, 0, -0.4).cyl(x0 + 0.38, 1.45, 0, 0.13, 0.03, bk);
        [x0 + 0.2, L / 2 - 0.35].forEach(function (x) { [-1, 1].forEach(function (s) { b.box(x, 1.07, s * (S / 2 - 0.04), 0.06, 1.05, 0.06, dk); }); });
        b.box((x0 + 0.2 + L / 2 - 0.35) / 2, 2.1, 0, L / 2 - x0 - 0.45, 0.05, S, dk);
        [-1, 1].forEach(function (s) { b.box(x0 + 0.05, 0.08, s * S * 0.3, 0.1, Math.max(2.0, H - 0.08), 0.1, dk); });
        b.box(x0 - 0.02, 0.1, 0, 0.05, 0.7, S * 0.7, dk);
        [-1, 1].forEach(function (s) { b.box((x0 - 0.05 - L / 2) / 2, 0.06, s * S * 0.24, x0 - 0.05 + L / 2, 0.05, 0.12, dk); });
        [[x0 + 0.32, 0.25], [L / 2 - 0.4, 0.21]].forEach(function (q) { [-1, 1].forEach(function (s) { b.cyl(q[0], q[1], s * (S / 2 - 0.11), q[1], 0.2, bk, 'z'); }); });
        b.box(L / 2 - 0.05, 1.95, 0, 0.06, 0.08, 0.12, M(C.ora, { r: 0.3 }));
        break;
      }
      case 'gerbeur': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], fk = L * 0.45, x0 = -L / 2 + fk, body = M(fill === sty[0] ? C.ora : fill, { r: 0.45 }), dk = M('#374151', { r: 0.5, m: 0.4 }), bk = M(C.black);
        b.box((x0 + L / 2 - 0.3) / 2 + 0.05, 0.12, 0, L / 2 - 0.3 - x0, 1.1, S * 0.82, body);
        [-1, 1].forEach(function (s) { b.box(x0, 0.06, s * S * 0.3, 0.09, H, 0.09, dk); b.box((x0 - L / 2) / 2, 0.05, s * S * 0.27, fk, 0.05, 0.14, dk); });
        b.box(x0 + 0.06, 1.8, 0, 0.06, 0.06, S * 0.66, dk).box(L / 2 - 0.15, 0.9, 0, 0.05, 0.05, 0.05, bk);
        b.box(L / 2 - 0.12, 1.1, 0, 0.42, 0.04, 0.04, bk, 0, 0, 0.9).box(L / 2 + 0.03, 1.25, 0, 0.04, 0.04, 0.3, bk);
        b.cyl(L / 2 - 0.35, 0.12, 0, 0.12, 0.12, bk, 'z');
        break;
      }
      case 'transpalette': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], fl = L * 0.75, dk = M('#4B5563', { r: 0.5, m: 0.4 }), om = M(fill === sty[0] ? C.ora : fill, { r: 0.45 }), bk = M(C.black);
        [-1, 1].forEach(function (s) { b.box(-L / 2 + fl / 2, 0.02, s * S * 0.28, fl, 0.07, S * 0.3, dk); });
        b.box(-L / 2 + fl + (L - fl) / 2, 0.02, 0, L - fl, 0.45, S * 0.75, om);
        b.box(L / 2 - 0.05, 0.45, 0, 0.04, 0.85, 0.04, bk, 0, 0, -0.35).box(L / 2 + 0.12, 1.2, 0, 0.04, 0.04, 0.3, bk);
        b.cyl(-L / 2 + fl - 0.2, 0.08, 0, 0.08, S * 0.5, bk, 'z');
        break;
      }
      case 'convoyeur': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], fr = M('#94A3B8', { r: 0.45, m: 0.5 }), rl = M('#D1D5DB', { r: 0.35, m: 0.6 });
        [-1, 1].forEach(function (s) { b.box(0, H - 0.14, s * (S / 2 - 0.025), L, 0.14, 0.05, fr); });
        const n = Math.min(160, Math.floor(L / 0.1)); for (let i = 0; i < n; i++) b.cyl(-L / 2 + (i + 0.5) * L / n, H - 0.05, 0, 0.03, S - 0.1, rl, 'z');
        const nl = Math.max(2, Math.ceil(L / 1.5) + 1); for (let i = 0; i < nl; i++) { const x = -L / 2 + 0.05 + i * (L - 0.1) / (nl - 1); [-1, 1].forEach(function (s) { b.box(x, 0, s * (S / 2 - 0.03), 0.05, H - 0.14, 0.05, fr); }); }
        break;
      }
      case 'camion': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], cab = L * 0.16, tl = L - cab - 0.2, x1 = -L / 2 + tl, bk = M(C.black, { r: 0.8 }), dk = M('#374151');
        b.box(-L / 2 + tl / 2, 1.15, 0, tl, H - 1.15, S, M(el.fill && el.fill !== sty[0] ? el.fill : '#F1F5F9', { r: 0.5 }));
        b.box(-L / 2 + tl / 2, 1.15 + (H - 1.15) * 0.45, S / 2 + 0.003, tl * 0.9, 0.3, 0.004, M('#1F6FE5'));
        b.box(-L / 2 + tl / 2, 1.15 + (H - 1.15) * 0.45, -S / 2 - 0.003, tl * 0.9, 0.3, 0.004, M('#1F6FE5'));
        b.box(0, 0.75, 0, L - 0.3, 0.3, S * 0.6, dk);
        b.box(L / 2 - cab / 2, 0.75, 0, cab, 2.4, S, M('#1E3A8A', { r: 0.35, m: 0.2 }));
        b.box(L / 2 + 0.002, 1.95, 0, 0.02, 0.8, S * 0.86, M('#0F172A', { r: 0.1, m: 0.4 }));
        [-L / 2 + 1.0, -L / 2 + 2.3, -L / 2 + 3.6, x1 + 0.8, L / 2 - cab / 2].forEach(function (x) { [-1, 1].forEach(function (s) { b.cyl(x, 0.5, s * (S / 2 - 0.2), 0.5, 0.35, bk, 'z'); }); });
        break;
      }
      case 'machine': {
        const bm = M(fill, { r: 0.55, m: 0.25 }), dk = M('#334155', { r: 0.6 });
        b.box(0, 0, 0, W, 0.15, D, dk).box(0, 0.02, 0, W + 0.004, 0.06, D + 0.004, M(C.yel, { r: 0.5 }));
        b.box(0, 0.15, 0, W - 0.06, H - 0.15, D - 0.06, bm);
        b.box(-W * 0.1, H * 0.45, D / 2 - 0.02, W * 0.45, H * 0.32, 0.02, M('#1E3A8A', { r: 0.1, op: 0.75 }));
        b.box(W / 2 - 0.25, 0.95, D / 2 - 0.01, 0.35, 0.5, 0.14, dk).box(W / 2 - 0.25, 1.25, D / 2 + 0.06, 0.08, 0.08, 0.02, M(C.red));
        b.cyl(W / 2 - 0.2, H, -D / 2 + 0.2, 0.05, 0.12, M(C.green, { r: 0.3 })).cyl(W / 2 - 0.2, H + 0.12, -D / 2 + 0.2, 0.05, 0.1, M(C.ora, { r: 0.3 }));
        break;
      }
      case 'presse': {
        const pm = M(fill === sty[0] ? '#5B6B7F' : fill, { r: 0.5, m: 0.35 }), dk = M('#1E293B');
        b.box(0, 0, 0, W, 0.7, D, pm).box(0, H - 0.6, 0, W, 0.6, D, pm);
        [-1, 1].forEach(function (s) { b.box(s * (W / 2 - W * 0.12), 0.7, 0, W * 0.24, H - 1.3, D * 0.7, pm); });
        b.box(0, H - 1.2, 0, W * 0.5, 0.6, D * 0.6, dk).box(0, 0.7, 0, W * 0.5, 0.12, D * 0.6, M('#94A3B8', { m: 0.7, r: 0.3 }));
        b.box(0, 0.75, D / 2, W * 0.52, 0.9, 0.02, M(C.yel, { r: 0.5, op: 0.55 }));
        break;
      }
      case 'tour': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], bm = M(fill === sty[0] ? '#B8C4D2' : fill, { r: 0.5, m: 0.3 }), dk = M('#475569', { r: 0.5, m: 0.4 });
        b.box(0, 0, 0, L, 0.9, S * 0.75, dk).box(0, 0.9, 0, L, 0.1, S * 0.5, M('#94A3B8', { m: 0.7, r: 0.3 }));
        b.box(-L / 2 + L * 0.13, 0.9, 0, L * 0.26, 0.6, S * 0.85, bm).box(L / 2 - L * 0.08, 0.9, 0, L * 0.16, 0.38, S * 0.45, bm).box(0, 0.95, 0, L * 0.12, 0.3, S * 0.7, bm);
        b.cyl(-L / 2 + L * 0.29, 1.25, 0, Math.min(0.18, S * 0.22), 0.16, M('#1F2937', { m: 0.6, r: 0.3 }), 'x');
        break;
      }
      case 'etabli': case 'poste': {
        const top = M(t === 'etabli' ? C.wood : '#E5E7EB', { r: 0.7 }), lg = M('#4B5563', { r: 0.5, m: 0.4 }), ty = Math.min(H, 0.9) - 0.05;
        b.box(0, ty, 0, W, 0.05, D, top);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.box(q[0] * (W / 2 - 0.04), 0, q[1] * (D / 2 - 0.04), 0.05, ty, 0.05, lg); });
        b.box(0, 0.15, 0, W - 0.1, 0.02, D - 0.1, lg);
        if (t === 'etabli') { b.box(0, ty + 0.05, -D / 2 + 0.02, W, 0.65, 0.03, M('#9CA3AF', { r: 0.6 })); b.box(W / 2 - 0.18, ty + 0.05, D / 2 - 0.1, 0.16, 0.1, 0.12, M('#1F4E79', { m: 0.5, r: 0.4 })); }
        else { b.box(0, ty + 0.05, -D / 2 + 0.12, 0.06, 0.25, 0.06, lg).box(0, ty + 0.28, -D / 2 + 0.12, 0.6, 0.36, 0.03, M(C.black, { r: 0.3 })); b.box(-W / 2 + 0.2, ty + 0.05, D / 2 - 0.15, 0.25, 0.12, 0.18, M('#2563EB')); }
        break;
      }
      case 'bureau': {
        const top = M(fill, { r: 0.7 }), lg = M('#9CA3AF', { r: 0.5, m: 0.3 }), ty = 0.72;
        b.box(0, ty, -D * 0.16, W, 0.03, D * 0.68, top);
        [-1, 1].forEach(function (s) { b.box(s * (W / 2 - 0.02), 0, -D * 0.16, 0.03, ty, D * 0.6, lg); });
        b.box(0, ty + 0.03, -D * 0.4, 0.05, 0.2, 0.05, M(C.dark)).box(0, ty + 0.2, -D * 0.4, 0.55, 0.34, 0.03, M(C.black, { r: 0.3 })).box(0, ty + 0.03, -D * 0.1, 0.45, 0.02, 0.15, M(C.dark));
        b.box(0, 0.42, D * 0.32, 0.46, 0.08, 0.44, M('#334155')).box(0, 0.5, D * 0.5, 0.44, 0.5, 0.06, M('#334155')).cyl(0, 0, D * 0.32, 0.03, 0.42, M(C.dark));
        break;
      }
      case 'table': {
        const top = M(fill, { r: 0.7 }), lg = M('#6B7280', { r: 0.5, m: 0.3 }), ty = H - 0.03;
        b.box(0, ty, 0, W, 0.03, D, top);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.box(q[0] * (W / 2 - 0.06), 0, q[1] * (D / 2 - 0.06), 0.04, ty, 0.04, lg); });
        break;
      }
      case 'chaise': {
        const cm = M(fill === sty[0] ? '#334155' : fill, { r: 0.7 }), lg = M(C.dark);
        b.box(0, 0.42, D * 0.08, W * 0.9, 0.07, D * 0.8, cm).box(0, 0.49, -D / 2 + 0.05, W * 0.9, 0.45, 0.06, cm).cyl(0, 0.05, D * 0.08, 0.03, 0.37, lg);
        [0, 1, 2, 3, 4].forEach(function (i) { const a = i * 2 * Math.PI / 5; b.box(Math.cos(a) * 0.16, 0.02, D * 0.08 + Math.sin(a) * 0.16, 0.32, 0.03, 0.03, lg, 0, -a, 0); });
        break;
      }
      case 'extincteur': {
        const r = Math.min(W, D) * 0.28, rm = M(C.red, { r: 0.35, m: 0.1 }), bk = M(C.black);
        b.cyl(0, 0, 0, r, Math.max(0.3, H - 0.1), rm).cyl(0, Math.max(0.3, H - 0.1), 0, r * 0.45, 0.08, bk).box(r * 0.6, H - 0.08, 0, r * 1.4, 0.03, 0.03, bk).cyl(r, H * 0.3, 0, 0.012, H * 0.55, bk);
        break;
      }
      case 'ria': {
        const rm = M(C.red, { r: 0.4 });
        b.box(0, 0, 0, W, 0.75, D, rm).cyl(0, 0.38, D / 2 + 0.01, Math.min(W, 0.75) * 0.34, 0.03, M('#F8FAFC', { r: 0.4 }), 'z').cyl(0, 0.38, D / 2 + 0.03, Math.min(W, 0.75) * 0.12, 0.03, M(C.dark), 'z');
        break;
      }
      case 'sortie': {
        const tx = textTex('SORTIE', { bg: '#15803D', fg: '#FFFFFF', px: 56 }), w = Math.max(0.4, W), h = w / tx.userData.ratio;
        b.box(0, 0, 0, w + 0.04, h + 0.04, 0.05, M('#14532D'));
        [1, -1].forEach(function (s) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(0, (h + 0.04) / 2, s * 0.027); if (s < 0) m.rotation.y = Math.PI; m.userData.own = 'geo'; b.extra.push(m); });
        break;
      }
      case 'douche': {
        const gm = M('#16A34A', { r: 0.4 }), ym = M('#FACC15', { r: 0.4 });
        b.cyl(0, 0, 0, 0.3, 0.04, M('#9CA3AF')).cyl(0, 0.04, 0, 0.035, H - 0.04, gm).box(0.2, H - 0.05, 0, 0.4, 0.04, 0.04, gm).cyl(0.4, H - 0.12, 0, 0.16, 0.06, ym);
        b.box(0.12, 1.0, 0, 0.24, 0.03, 0.03, gm).cyl(0.27, 1.0, 0, 0.13, 0.08, ym).box(0.04, 1.6, 0.12, 0.02, 0.5, 0.02, gm);
        break;
      }
      case 'barriere': {
        const ld = longAxis(el, b), L = ld[0], ym = M(C.yel, { r: 0.5 }), bk = M(C.dark, { r: 0.5 }), np = Math.max(2, Math.ceil(L / 1.2) + 1);
        for (let i = 0; i < np; i++) b.box(-L / 2 + 0.05 + i * (L - 0.1) / (np - 1), 0, 0, 0.1, H, 0.1, ym);
        [0.22, H - 0.12].forEach(function (y) { for (let x = -L / 2, i = 0; x < L / 2 - 0.01; x += 0.4, i++) { const w = Math.min(0.4, L / 2 - x); b.box(x + w / 2, y, 0.07, w, 0.12, 0.05, i % 2 ? bk : ym); } });
        break;
      }
      case 'benne': {
        const ld = longAxis(el, b), L = ld[0], S = ld[1], gm = M(fill === sty[0] ? '#15803D' : fill, { r: 0.6, m: 0.2 }), wl = 0.05;
        b.box(0, 0.1, 0, L * 0.9, 0.05, S, gm).box(0, 0.1, -S / 2 + wl / 2, L, H - 0.1, wl, gm).box(0, 0.1, S / 2 - wl / 2, L, H - 0.1, wl, gm).box(-L / 2 + wl / 2, 0.1, 0, wl, H - 0.1, S, gm).box(L / 2 - wl / 2, 0.1, 0, wl, H - 0.1, S, gm);
        for (let i = 1; i < 4; i++) [-1, 1].forEach(function (s) { b.box(-L / 2 + i * L / 4, 0.1, s * (S / 2 + 0.02), 0.06, H - 0.1, 0.04, gm); });
        b.box(0, 0, 0, L * 0.85, 0.1, S * 0.8, M(C.dark));
        break;
      }
      case 'poubelle': {
        const r = Math.min(W, D) / 2 - 0.01, cm = M(fill, { r: 0.6 });
        b.cyl(0, 0, 0, r * 0.92, H * 0.92, cm).cyl(0, H * 0.92, 0, r, H * 0.08, M(C.dark, { r: 0.6 }));
        break;
      }
      case 'personne': {
        const k = H / 1.75, pant = M('#1E3A8A', { r: 0.8 }), vest = M(fill === sty[0] ? '#F97316' : fill, { r: 0.6 }), refl = M('#E5E7EB', { r: 0.3, m: 0.4 }), skin = M(C.skin, { r: 0.7 });
        [-1, 1].forEach(function (s) { b.box(s * 0.09 * k, 0, 0, 0.14 * k, 0.86 * k, 0.16 * k, pant).box(s * 0.09 * k, 0, 0.03 * k, 0.14 * k, 0.07 * k, 0.24 * k, M(C.black)); });
        b.box(0, 0.86 * k, 0, 0.42 * k, 0.62 * k, 0.24 * k, vest).box(0, 1.05 * k, 0, 0.425 * k, 0.04 * k, 0.245 * k, refl).box(0, 1.2 * k, 0, 0.425 * k, 0.04 * k, 0.245 * k, refl);
        [-1, 1].forEach(function (s) { b.box(s * 0.26 * k, 0.86 * k, 0, 0.1 * k, 0.6 * k, 0.12 * k, vest).box(s * 0.26 * k, 0.8 * k, 0, 0.09 * k, 0.08 * k, 0.1 * k, skin); });
        b.box(0, 1.48 * k, 0, 0.1 * k, 0.06 * k, 0.1 * k, skin).sph(0, 1.62 * k, 0, 0.11 * k, skin).sph(0, 1.69 * k, 0, 0.125 * k, M('#F8FAFC', { r: 0.4 }), 0.62);
        break;
      }
      default: {
        b.box(0, 0, 0, W, Math.max(0.02, H), D, M(fill, { r: 0.6, op: t === 'vide' ? 0.55 : 1 }));
      }
    }
    return b;
  }
  const PICK = { mod: 1, sto: 1, man: 1, tra: 1, pro: 1, rob: 1, pos: 1, mob: 1, sal: 1, cha: 1, cui: 1, sdb: 1, ext: 1, sec2: 1, ope: 1 };
  /* Modèles réalistes (GLB) : chargés une fois, puis copiés à la taille de chaque objet */
  const GLBS = new Map(); let gltfL = null;
  function glbGet(f) {
    let p = GLBS.get(f);
    if (!p) {
      gltfL = gltfL || new THREE.GLTFLoader();
      const src = f.slice(0, 4) === 'idb:' ? (AL.mod3d ? AL.mod3d.get(f.slice(4)) : Promise.resolve(null)) : AL.asset3d(f);
      p = src.then(function (buf) {
        if (!buf) return null;
        return new Promise(function (res) { gltfL.parse(buf, '', function (g) { g.scene.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); res(g.scene); }, function () { res(null); }); });
      }).catch(function () { return null; });
      GLBS.set(f, p);
    }
    return p;
  }
  /* Modèle repeint à la couleur choisie : matières copiées une fois par modèle et par couleur, partagées entre les objets */
  const TEINTES = new Map();
  function teinte(f, src, hex) {
    const key = f + '|' + hex.toLowerCase(); let m = TEINTES.get(key);
    if (m) { TEINTES.delete(key); TEINTES.set(key, m); return m; }
    const P = AL.peintureDe(f) || (function () { src.updateMatrixWorld(true); return AL.peinture(AL.pointsModele(src)); })();
    m = P ? AL.teinteMat(src, P, hex) : new Map(); TEINTES.set(key, m);
    /* anciennes teintes (couleurs essayées) : libérées si plus aucun objet ne les porte */
    if (TEINTES.size > 24) {
      const used = new Set(); if (world) world.traverse(function (o) { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (x) { used.add(x); }); });
      for (const k of Array.from(TEINTES.keys())) { if (TEINTES.size <= 16) break; const t = TEINTES.get(k); if (k === key || Array.from(t.values()).some(function (x) { return used.has(x); })) continue; t.forEach(function (x) { if (x.map) x.map.dispose(); x.dispose(); }); TEINTES.delete(k); }
    }
    return m;
  }
  /* fichiers du modèle : une variante de couleur (voiture noire…) repeinte part de la version la plus nette */
  function fichiersGlb(el, T) { const col = couleurGlb(el); return (T.multi || [T.glb]).map(function (f) { return col ? AL.fichierPeint(f) : f; }); }
  function couleurGlb(el) { return AL.teinteMat && AL.couleurOk(el.fill) ? el.fill : ''; }
  function peint(root, f, src, hex) {
    const m = hex ? teinte(f, src, hex) : null;
    root.traverse(function (o) { if (!o.isMesh) return; const m0 = o.userData.mat0 || (o.userData.mat0 = o.material); o.material = !m ? m0 : Array.isArray(m0) ? m0.map(function (x) { return m.get(x) || x; }) : m.get(m0) || m0; });
  }
  /* seule la couleur d'un modèle réaliste a changé : repeint sur place, sans le recharger */
  function repeindre(g, el) {
    clearTimeout(g.userData.tt);
    g.userData.tt = setTimeout(function () {
      if (g.userData.gone || !g.userData.glbs) return;
      g.userData.glbs.forEach(function (q) { peint(q.root, q.f, q.src, couleurGlb(el)); }); dirty = true;
    }, 40);
  }
  function glbInto(g, el, T) {
    let W = el.w / 100, D = el.h / 100;
    const H = AL.planZ(el) / 100, turn = !!T.ax && D > W;
    /* engins : l'axe long suit le côté le plus long de l'objet, comme sur le plan 2D */
    if (turn) { const t = W; W = D; D = t; }
    const col = couleurGlb(el), fs = fichiersGlb(el, T);
    Promise.all(fs.map(glbGet)).then(function (srcs) {
      if (srcs.some(function (s) { return !s; }) || g.userData.gone) return;
      /* une pièce ou plusieurs posées à la suite (train logistique) */
      const parts = srcs.map(function (src) {
        const root = src.clone(true); if (col) peint(root, fs[srcs.indexOf(src)], src, col);
        const box = new THREE.Box3().setFromObject(root), sz = box.getSize(new THREE.Vector3());
        root.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
        return { root: root, sz: sz };
      });
      g.userData.glbT = T; g.userData.glbs = parts.map(function (p, i) { return { root: p.root, f: fs[i], src: srcs[i] }; });
      const Lt = parts.reduce(function (a, p) { return a + p.sz.x; }, 0), Hm = Math.max.apply(null, parts.map(function (p) { return p.sz.y; })), Dm = Math.max.apply(null, parts.map(function (p) { return p.sz.z; }));
      const hold = new THREE.Group(); let x = -Lt / 2;
      parts.forEach(function (p) { p.root.position.x += x + p.sz.x / 2; x += p.sz.x; hold.add(p.root); });
      hold.scale.set(W / Math.max(1e-3, Lt), H / Math.max(1e-3, Hm), D / Math.max(1e-3, Dm));
      /* personnes : proportions gardées au sol */
      if (T.fit === 'xz') hold.scale.x = hold.scale.z = Math.min(hold.scale.x, hold.scale.z);
      /* robots : proportions gardées dans le volume de l'objet */
      if (T.fit === 'u') hold.scale.setScalar(Math.min(hold.scale.x, hold.scale.y, hold.scale.z));
      if (turn) hold.rotation.y = -Math.PI / 2;
      const old = g.children.filter(function (c) { return !c.isSprite; }), tmp = new THREE.Group();
      old.forEach(function (c) { g.remove(c); tmp.add(c); }); freeGroup(tmp);
      g.add(hold); dirty = true;
      if (selId === el.id) selShow();
    });
  }
  /* Stockages : palettes chargées et cartons posés avec les vrais modèles 3D (la palette posée au sol, le carton du catalogue),
     une seule géométrie répétée par modèle */
  const _rkM = new THREE.Matrix4(), _rkS = new THREE.Matrix4(), _rkT = new THREE.Matrix4(), _rkR = new THREE.Matrix4(), _rkY = new THREE.Matrix4(), _rkX = new THREE.Matrix4();
  function stoGlb(g, el) {
    const list = AL.stoInst ? AL.stoInst(el) : []; if (!list.length) return;
    const files = {}; list.forEach(function (p) { (files[p.f] = files[p.f] || []).push(p); });
    const ks = Object.keys(files);
    Promise.all(ks.map(function (k) { return glbGet(k); })).then(function (srcs) {
      if (g.userData.gone || srcs.some(function (x) { return !x; })) return;
      const hold = new THREE.Group();
      srcs.forEach(function (src, i) {
        const ps = files[ks[i]]; src.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(src), sz = box.getSize(new THREE.Vector3()), lg = sz.x >= sz.z;
        const ctr = new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
        src.traverse(function (m) {
          if (!m.isMesh) return;
          const base = ctr.clone().multiply(m.matrixWorld), im = new THREE.InstancedMesh(m.geometry, m.material, ps.length);
          ps.forEach(function (p, j) {
            /* le grand côté du modèle suit le grand côté de l'emplacement */
            const pl = Math.max(p.w, p.d), pc = Math.min(p.w, p.d), alongZ = p.d >= p.w;
            _rkR.makeRotationY((lg ? alongZ : !alongZ) ? Math.PI / 2 : 0);
            _rkS.makeScale((lg ? pl : pc) / Math.max(1e-3, sz.x), p.h / Math.max(1e-3, sz.y), (lg ? pc : pl) / Math.max(1e-3, sz.z));
            _rkT.makeTranslation(p.x, p.y, p.z); _rkY.makeRotationY(p.yaw || 0); _rkX.makeRotationX(p.tilt || 0);
            _rkM.copy(_rkT).multiply(_rkY).multiply(_rkX).multiply(_rkR).multiply(_rkS).multiply(base); im.setMatrixAt(j, _rkM);
          });
          im.castShadow = true; im.receiveShadow = true; im.userData.rkpal = 1; im.computeBoundingSphere(); hold.add(im);
        });
      });
      const body = bake(modelBuild(el, AL.MODELS[el.ptype], 'rs'));
      const old = g.children.filter(function (c) { return !c.isSprite; }), tmp = new THREE.Group();
      old.forEach(function (c) { g.remove(c); tmp.add(c); }); freeGroup(tmp);
      g.add(body); g.add(hold); dirty = true;
      if (selId === el.id) selShow();
    });
  }
  /* Bâtiment logistique : ses éléments construits comme s'ils étaient posés sur le plan, dans un seul objet */
  function batlogObj(el) {
    const g = new THREE.Group(), parts = AL.batlogParts(el, false), ox = el.w / 200, oz = el.h / 200;
    const opens = parts.filter(function (p) { return AL.PLAN_OPEN[p.ptype]; }).concat(batlogOpens(el));
    parts.forEach(function (p) {
      const c = AL.PLAN_WALL[p.ptype] ? wallG(p, opens, false) : buildObj(p);
      c.position.x -= ox; c.position.z -= oz;
      c.traverse(function (o) { delete o.userData.id; o.userData.pick = false; if (o.isSprite) o.visible = false; });
      if ((PT[p.ptype] || {}).xr) { c.userData.xr = true; if (op.xray) c.visible = false; }
      g.add(c);
    });
    return g;
  }
  /* portes et fenêtres du plan posées contre un mur du bâtiment logistique, dans le repère du bâtiment (cm, origine au coin) ; y3 : hauteur de leur plancher */
  function batlogOpens(el) {
    const a = (el.rot || 0) * D2R, c = Math.cos(a), s = Math.sin(a), cx = el.x + el.w / 2, cy = el.y + el.h / 2;
    return planEls().filter(function (o) { return AL.PLAN_OPEN[o.ptype] && (o.lv | 0) === (el.lv | 0); }).map(function (o) {
      const dx = o.x + o.w / 2 - cx, dy = o.y + o.h / 2 - cy, lx = dx * c + dy * s + el.w / 2, ly = -dx * s + dy * c + el.h / 2;
      if (lx < -60 || ly < -60 || lx > el.w + 60 || ly > el.h + 60) return null;
      return { ptype: o.ptype, x: lx - o.w / 2, y: ly - o.h / 2, w: o.w, h: o.h, rot: (o.rot || 0) - (el.rot || 0), alt: o.alt, hz: o.hz, y3: etBase(o) };
    }).filter(Boolean);
  }
  function batlogSolids(el) {
    const a = (el.rot || 0) * D2R, cs = Math.cos(a), sn = Math.sin(a), cx = (el.x + el.w / 2) / 100, cz = (el.y + el.h / 2) / 100, out = [], ops = batlogOpens(el);
    AL.batlogParts(el, false).forEach(function (p) {
      if (!AL.PLAN_WALL[p.ptype]) return;
      /* mur plein, sauf devant les portes posées contre lui */
      const hor = p.w >= p.h, L = Math.max(p.w, p.h), c0 = (hor ? p.x : p.y), ax = hor ? p.y + p.h / 2 : p.x + p.w / 2, T = Math.min(p.w, p.h), segs = [];
      ops.forEach(function (o) {
        if (AL.planA(o) > 20) return;
        const oh = Math.abs(Math.cos((o.rot || 0) * D2R)) > 0.7 === (o.w >= o.h); if (oh !== hor) return;
        const q = hor ? o.y + o.h / 2 : o.x + o.w / 2, m = hor ? o.x + o.w / 2 : o.y + o.h / 2, hf = Math.max(o.w, o.h) / 2;
        if (Math.abs(q - ax) > Math.max(30, T) || m < c0 || m > c0 + L) return;
        segs.push([Math.max(c0, m - hf), Math.min(c0 + L, m + hf), o.y3 + AL.planZ(o) / 100, o.y3]);
      });
      const put = function (u0, u1, y0, y1) {
        if (u1 - u0 < 1) return;
        const mu = (u0 + u1) / 2, px = ((hor ? mu : ax) - el.w / 2) / 100, pz = ((hor ? ax : mu) - el.h / 2) / 100, q = { wall: true, bl: true, cx: cx + px * cs - pz * sn, cz: cz + px * sn + pz * cs, a: a, hw: (hor ? u1 - u0 : T) / 200, hd: (hor ? T : u1 - u0) / 200 };
        if (y0 != null) { q.y0 = y0; q.y1 = y1; } out.push(q);
      };
      segs.sort(function (x, y) { return x[0] - y[0]; });
      let u = c0;
      segs.forEach(function (g) { if (g[0] > u) put(u, g[0]); if (g[3] > 0.05) put(Math.max(u, g[0]), g[1], 0, g[3]); put(Math.max(u, g[0]), g[1], g[2], 99); u = Math.max(u, g[1]); });
      put(u, c0 + L);
    });
    return out;
  }
  /* planchers des étages d'une pièce : sol et dalle à chaque niveau, ouverts au-dessus de ses escaliers */
  const ROOFK = { toit: 1, toit4: 1, toit1: 1, toitplat: 1, toitshed: 1 };
  function etHoles(el, niv) {
    if (el.rot || niv < 0) return [];
    const W = el.w / 100, D = el.h / 100, cx = (el.x + el.w / 2) / 100, cz = (el.y + el.h / 2) / 100, poly = AL.planPoly(el), out = [], rect = !el.pts || (el.pts.length === 4 && el.pts.every(function (q) { return (q[0] === 0 || q[0] === 1) && (q[1] === 0 || q[1] === 1); }));
    (E.board.elements || []).forEach(function (s) {
      if (s.type !== 'widget' || s.kind !== 'plan' || !STAIR[s.ptype] || (s.lv | 0) !== (el.lv | 0) || (s.niv | 0) !== niv || !AL.inPoly({ x: s.x + s.w / 2, y: s.y + s.h / 2 }, poly)) return;
      const a = (s.rot || 0) * D2R, c = Math.cos(a), sn = Math.sin(a), hx = s.w / 200, hz = s.h / 200, sx = (s.x + s.w / 2) / 100, sz = (s.y + s.h / 2) / 100;
      let pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(function (q) { return [sx + q[0] * c - q[1] * sn - cx, sz + q[0] * sn + q[1] * c - cz]; });
      if (!pts.every(function (q) { return Math.abs(q[0]) < W / 2 - 0.01 && Math.abs(q[1]) < D / 2 - 0.01; })) {
        /* escalier qui dépasse du plancher : trémie coupée à son bord */
        if (!rect || Math.abs(Math.sin(2 * a)) > 0.02) return;
        const xs = pts.map(function (q) { return q[0]; }), zs = pts.map(function (q) { return q[1]; }), ex = W / 2 - 0.02, ez = D / 2 - 0.02;
        const x0 = Math.max(-ex, Math.min.apply(null, xs)), x1 = Math.min(ex, Math.max.apply(null, xs)), z0 = Math.max(-ez, Math.min.apply(null, zs)), z1 = Math.min(ez, Math.max.apply(null, zs));
        if (x1 - x0 < 0.3 || z1 - z0 < 0.3) return;
        pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      }
      out.push(new THREE.Path(pts.map(function (q) { return new THREE.Vector2(q[0], -q[1]); })));
    });
    return out;
  }
  function etFloors(g, el, r) {
    const W = el.w / 100, D = el.h / 100, t = AL.LV_SLAB / 100, fm = g.children[0] && g.children[0].material;
    const sm = WEB ? mat('#E4E1DB', { r: 0.9, tx: 'banche' }) : mat('#D9D6D0', { r: 0.9 });
    for (let i = 1; i <= r.et; i++) {
      const y = i * r.P / 100, sh = new THREE.Shape((el.pts || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return new THREE.Vector2(q[0] * W - W / 2, -(q[1] * D - D / 2)); }));
      sh.holes = etHoles(el, r.niv + i - 1);
      if (fm) { const ge = new THREE.ShapeGeometry(sh); ge.rotateX(-Math.PI / 2); const me = new THREE.Mesh(ge, fm); me.position.y = y + 0.006; me.receiveShadow = true; me.userData.ownGeo = true; g.add(me); }
      const gs = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); gs.rotateX(-Math.PI / 2);
      const ms = new THREE.Mesh(gs, sm); ms.position.y = y - t + 0.004; ms.castShadow = true; ms.receiveShadow = true; ms.userData.ownGeo = true; g.add(ms);
    }
  }
  /* dalle sous le sol d'un étage */
  function slabOf(el) {
    const W = el.w / 100, D = el.h / 100, t = AL.LV_SLAB / 100;
    const geo = new THREE.ExtrudeGeometry(floorShape(el, W, D), { depth: t, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    const me = new THREE.Mesh(geo, WEB ? mat('#E4E1DB', { r: 0.9, tx: 'banche' }) : mat('#D9D6D0', { r: 0.9 }));
    me.position.y = -t - 0.002; me.castShadow = true; me.receiveShadow = true; me.userData.ownGeo = true;
    return me;
  }
  /* pièce à étages sous un toit ou un escalier */
  function etRoom(el) { return ET && STAIR[el.ptype] ? ET.stair(el) : null; }
  function etBase(el) { return ET ? ET.base(el) / 100 : 0; }
  function buildObj(el) {
    let g;
    const er = etRoom(el);
    if (AL.PLAN_FLOOR[el.ptype]) g = floorObj(el);
    else if (el.ptype === 'batlog') g = batlogObj(el);
    else {
      /* escalier d'une pièce à étages : une volée par étage, chacune de la hauteur d'un étage */
      g = bake(build(er ? Object.assign({}, el, { hz: er.H }) : el));
      const MG = AL.MODELS && AL.MODELS[el.ptype];
      if (MG && MG.glb && WEB && !(MG.charge && el.load === false)) glbInto(g, el, MG);
      else if (AL.STO_GLB && AL.STO_GLB[el.ptype] && WEB && !LITE) stoGlb(g, el);
      else if (el.ptype === 'modele3d' && el.mid && /^[\w-]{1,64}$/.test(el.mid)) glbInto(g, el, { glb: 'idb:' + el.mid });
      const nm = el.name, H = AL.planZ(el) / 100 + AL.planA(el) / 100;
      if (nm && op.labels && !AL.PLAN_OPEN[el.ptype] && !AL.PLAN_WALL[el.ptype]) { const s = sprite(nm, H + 0.45 - AL.planA(el) / 100, 0.32); g.add(s); }
    }
    const eb = etBase(el);
    g.position.set((el.x + el.w / 2) / 100, (AL.PLAN_FLOOR[el.ptype] ? (eb ? 0.008 : 0) : AL.planA(el) / 100) + lvY(el) + eb + (ET && ROOFK[el.ptype] ? ET.roofLift(el) / 100 : 0), (el.y + el.h / 2) / 100);
    if (el.ptype === 'sol' && lvY(el) > 0) g.add(slabOf(el));
    /* pièce tracée à un étage hors d'une pièce à étages (mezzanine) : sa propre dalle */
    if (el.ptype === 'sol' && eb && ET && !ET.roomAt(el.x + el.w / 2, el.y + el.h / 2, el.lv, (el.niv | 0) - 1)) g.add(slabOf(el));
    if (el.ptype === 'sol' && ET) { const r = ET.roomOf(el); if (r) etFloors(g, el, r); }
    g.rotation.y = -(el.rot || 0) * D2R;
    const pt = PT[el.ptype] || {};
    g.userData.id = el.id; g.userData.pick = !AL.PLAN_FLOOR[el.ptype]; g.userData.xr = !!pt.xr;
    if (pt.xr && op.xray) g.visible = false;
    if (op.cut && AL.PLAN_OPEN[el.ptype]) g.visible = false;
    return g;
  }

  /* ---------- Circulations et trajets : rubans au sol ---------- */
  function buildFlows() {
    if (flowsG) { world.remove(flowsG); freeGroup(flowsG); }
    flowsG = new THREE.Group();
    const els = E.board.elements, map = new Map(els.map(function (e) { return [e.id, e]; }));
    els.forEach(function (l) {
      if (l.type !== 'link' || !l.flow || !AL.FLOWS[l.flow] || !AL.FLOWS[l.flow].measure) return;
      let g; try { g = R.linkGeom(l, map); } catch (err) { return; }
      const b = new Bd(), m = mat(l.color || '#DC2626', { r: 0.5 }), w = Math.max(0.12, (l.width || 3) * 0.035), dash = l.style === 'dashed';
      for (let i = 0; i < g.pts.length - 1; i++) {
        const p = g.pts[i], q = g.pts[i + 1], x0 = p.x / 100, z0 = p.y / 100, x1 = q.x / 100, z1 = q.y / 100, L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0);
        if (L < 0.01) continue;
        if (dash) for (let t = 0; t < L; t += 0.9) { const e2 = Math.min(L, t + 0.55), mx = x0 + (x1 - x0) * (t + e2) / 2 / L, mz = z0 + (z1 - z0) * (t + e2) / 2 / L; b.box(mx, 0.035, mz, e2 - t, 0.006, w, m, 0, -a, 0); }
        else b.box((x0 + x1) / 2, 0.035, (z0 + z1) / 2, L + w, 0.006, w, m, 0, -a, 0);
        if (i === g.pts.length - 2) { const ah = w * 3; b.box(x1 - Math.cos(a) * ah * 0.5, 0.036, z1 - Math.sin(a) * ah * 0.5, ah, 0.006, ah * 0.25, m, 0, -a + 0.5, 0).box(x1 - Math.cos(a) * ah * 0.5, 0.036, z1 - Math.sin(a) * ah * 0.5, ah, 0.006, ah * 0.25, m, 0, -a - 0.5, 0); }
      }
      const gg = bake(b, false); gg.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
      flowsG.add(gg);
    });
    world.add(flowsG);
  }

  /* ---------- Sol extérieur, quadrillage, lumière du soleil cadrée sur le bâtiment ---------- */
  function computeBounds() {
    const els = planEls();
    if (!els.length) { bnd = { x0: -5, z0: -5, x1: 5, z1: 5 }; return; }
    const b = R.boardBounds({ elements: els.filter(function (e) { return (PT[e.ptype] || {}).c !== 'ann'; }) });
    let hm = 3; els.forEach(function (e) { if (!AL.PLAN_FLOOR[e.ptype]) hm = Math.max(hm, (AL.planA(e) + AL.planZ(e)) / 100 + lvY(e)); });
    bnd = { x0: b.x / 100, z0: b.y / 100, x1: (b.x + b.w) / 100, z1: (b.y + b.h) / 100, h: Math.min(40, hm) };
  }
  /* taches claires et sombres à grande échelle : le revêtement ne se voit plus répété à l'identique */
  let macroTex = null;
  function macro() {
    if (macroTex) return macroTex;
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d'), im = x.createImageData(n, n), r = [];
    for (let i = 0; i < 6; i++) r.push([Math.random() * 6.28, Math.random() * 6.28, 1 + i * 1.7]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let v = 0; r.forEach(function (q) { v += Math.sin((i / n) * 6.2832 * q[2] + q[0]) * Math.cos((j / n) * 6.2832 * q[2] + q[1]) / q[2]; });
      const k = (j * n + i) * 4, a = Math.max(0, Math.min(1, 0.5 + v * 0.45));
      im.data[k] = 34; im.data[k + 1] = 30; im.data[k + 2] = 26; im.data[k + 3] = Math.round(Math.max(0, 0.62 - a) * 80);
    }
    x.putImageData(im, 0, 0);
    macroTex = new THREE.CanvasTexture(c); macroTex.wrapS = macroTex.wrapT = THREE.RepeatWrapping; macroTex.colorSpace = THREE.SRGBColorSpace;
    return macroTex;
  }
  function buildEnv() {
    if (envG) { world.remove(envG); freeGroup(envG); }
    envG = new THREE.Group();
    const cx = (bnd.x0 + bnd.x1) / 2, cz = (bnd.z0 + bnd.z1) / 2, size = Math.max(bnd.x1 - bnd.x0, bnd.z1 - bnd.z0);
    if (op.maq) {
      const m = 0.9, w = bnd.x1 - bnd.x0 + m * 2, d = bnd.z1 - bnd.z0 + m * 2, th = 0.22;
      const sl = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), mat('#E9E6E0', { r: 0.95 }));
      sl.position.set(cx, -th / 2 - 0.003, cz); sl.receiveShadow = true; sl.castShadow = false; sl.userData.ownGeo = true;
      const sc2 = new THREE.Mesh(new THREE.PlaneGeometry(size * 6 + 120, size * 6 + 120), new THREE.ShadowMaterial({ opacity: 0.18 }));
      sc2.rotation.x = -Math.PI / 2; sc2.position.set(cx, -th - 0.004, cz); sc2.receiveShadow = true; sc2.userData.own = 'geo';
      envG.add(sl, sc2);
      world.add(envG);
      const scm = size * 0.75 + 10;
      sun.position.set(cx - size * 0.55 - 6, size * 0.95 + 16, cz + size * 0.45 + 6); sun.target.position.set(cx, 0, cz);
      const shm = sun.shadow.camera; shm.left = -scm; shm.right = scm; shm.top = scm; shm.bottom = -scm; shm.near = 1; shm.far = size * 3 + 80; shm.updateProjectionMatrix();
      return;
    }
    const sx = AL.REV && AL.REV[E.board.sol3d] ? E.board.sol3d : 'enrobe';
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(size * 6 + 400, size * 6 + 400), WEB ? mat(sx === 'enrobe' ? '#C9CCCF' : sx === 'herbe' ? '#B4DC8C' : '#FFFFFF', { r: 1, tx: sx, tc: 1 }) : mat('#DCE2E8', { r: 1 }));
    gr.rotation.x = -Math.PI / 2; gr.position.set(cx, -0.002, cz); gr.receiveShadow = true; gr.userData.ownGeo = true;
    envG.add(gr);
    if (WEB) {
      const S = size * 6 + 400, mt = macro().clone(); mt.needsUpdate = true; mt.repeat.set(S / 28, S / 28);
      const mm = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false }));
      mm.rotation.x = -Math.PI / 2; mm.position.set(cx, 0.0006, cz); mm.renderOrder = -1; mm.userData.own = 'geo'; mm.userData.noAO = true;
      envG.add(mm);
    }
    if (!WEB) {
      const gs = Math.ceil(size + 20), grid = new THREE.GridHelper(gs, gs, 0xC2CBD5, 0xCFD6DE);
      grid.position.set(Math.round(cx), 0.0005, Math.round(cz)); grid.material.transparent = true; grid.material.opacity = 0.55; grid.userData.own = true;
      envG.add(grid);
    }
    world.add(envG);
    const sc = size * 0.72 + (bnd.h || 8) * 1.3 + 4;
    sun.position.set(cx - size * 0.35 - 8, size * 0.9 + 18, cz - size * 0.55 - 8); sun.target.position.set(cx, 0, cz);
    const sh = sun.shadow.camera; sh.left = -sc; sh.right = sc; sh.top = sc; sh.bottom = -sc; sh.near = 1; sh.far = size * 3 + 80; sh.updateProjectionMatrix();
  }

  /* ---------- Mise à jour depuis le plan (seuls les objets modifiés sont reconstruits) ---------- */
  function sansCouleur(el, sg) { return el.fill ? sg.replace('"fill":' + JSON.stringify(el.fill), '"fill":""') : sg; }
  V.sync = function () {
    if (!V.on || !E.board) return;
    const els = E.board.elements, seen = new Set();
    let ws = '', fs = '', es = '';
    const stSig = {};
    els.forEach(function (e) { if (e.type === 'widget' && e.kind === 'plan' && STAIR[e.ptype]) { const k = e.lv | 0; stSig[k] = (stSig[k] || '') + [e.x, e.y, e.w, e.h, e.rot || 0].join(',') + ';'; } });
    ET = AL.etInfo ? AL.etInfo(E.board) : null;
    const etg = ET ? '|' + ET.sig + '|' + JSON.stringify(stSig) : '';
    els.forEach(function (el) {
      if (el.type === 'link') { if (el.flow && AL.FLOWS[el.flow] && AL.FLOWS[el.flow].measure) fs += JSON.stringify(el) + '|'; return; }
      if (el.type !== 'widget' || el.kind !== 'plan' || !lvShow(el)) return;
      const t = el.ptype;
      es += el.x + ',' + el.y + ',' + el.w + ',' + el.h + ';';
      if (AL.PLAN_WALL[t] || AL.PLAN_OPEN[t] || t === 'portailcoul') ws += JSON.stringify(el) + '|';
      if (AL.PLAN_WALL[t] || (PT[t] || {}).c === 'ann') return;
      seen.add(el.id);
      const sg = JSON.stringify(el) + (op.labels ? 'L' : '') + '@' + lvY(el) + (el.ptype === 'sol' && (el.lv | 0) > 0 ? '|' + (stSig[(el.lv | 0) - 1] || '') : '') + (t === 'sol' || ROOFK[t] || STAIR[t] || (el.niv | 0) > 0 ? etg : '') + (t === 'batlog' ? JSON.stringify(batlogOpens(el)) : '');
      const o = objs.get(el.id);
      if (o && o.sig === sg) return;
      /* modèle réaliste : seule sa couleur a changé */
      if (o && o.g.userData.glbs && o.sf === sansCouleur(el, sg) && fichiersGlb(el, o.g.userData.glbT).join() === o.g.userData.glbs.map(function (q) { return q.f; }).join()) { o.sig = sg; repeindre(o.g, el); return; }
      if (o) { world.remove(o.g); freeGroup(o.g); }
      const g = buildObj(el); world.add(g); objs.set(el.id, { g: g, sig: sg, sf: sansCouleur(el, sg) });
    });
    objs.forEach(function (o, id) { if (!seen.has(id)) { world.remove(o.g); freeGroup(o.g); objs.delete(id); } });
    if (AL.planLevels(E.board)) ws += JSON.stringify(E.board.levels) + AL.planCur(E.board);
    if (ET) ws += '|' + ET.sig;
    if (ws !== wallSig) { wallSig = ws; buildWalls(); miniImg = null; }
    if (fs !== flowSig) { flowSig = fs; buildFlows(); }
    es += '#' + (E.board.sol3d || '');
    if (es !== envSig) {
      envSig = es; computeBounds(); miniImg = null;
      const k = [bnd.x0, bnd.z0, bnd.x1, bnd.z1].map(function (v) { return Math.round(v); }).join(',') + (E.board.sol3d || '');
      if (k !== envKey) { envKey = k; buildEnv(); }
    }
    solids = solids.filter(function (s) { return s.wall && !s.bl; });
    /* visite à l'étage : on marche sur les planchers de cet étage, pas dans le vide */
    planchers = [];
    if (AL.planCur(E.board) > 0) els.forEach(function (el) {
      if (el.type !== 'widget' || el.kind !== 'plan' || el.ptype !== 'sol' || !lvCur(el)) return;
      const p = el.pts || [[0, 0], [1, 0], [1, 1], [0, 1]], a = (el.rot || 0) * D2R, c = Math.cos(a), s = Math.sin(a), cx = (el.x + el.w / 2) / 100, cz = (el.y + el.h / 2) / 100;
      planchers.push(p.map(function (q) { const dx = (q[0] - 0.5) * el.w / 100, dz = (q[1] - 0.5) * el.h / 100; return [cx + dx * c - dz * s, cz + dx * s + dz * c]; }));
    });
    escaliers = []; planchersNiv = [];
    els.forEach(function (el) {
      if (el.type !== 'widget' || el.kind !== 'plan') return;
      if (!lvCur(el)) return;
      /* escalier d'une pièce à étages : praticable en visite ; ailleurs il reste un obstacle, comme avant */
      if (STAIR[el.ptype]) { const r = etRoom(el); if (r) { escaliers.push({ el: el, n: r.n, b: etBase(el), H: r.H / 100 }); return; } }
      if (el.ptype === 'sol' && (el.niv | 0) > 0 && ET) planchersNiv.push({ poly: AL.planPoly(el), h: etBase(el), n: el.niv | 0 });
      if (el.ptype === 'batlog') { solids = solids.concat(batlogSolids(el)); return; }
      const c = (PT[el.ptype] || {}).c;
      if (!PICK[c] || (PT[el.ptype] || {}).flat || el.ptype === 'personne' || el.ptype === 'personne2' || el.ptype === 'visiteur' || el.ptype === 'sortie' || el.ptype === 'ria' || AL.planZ(el) < 30 || AL.planA(el) > 160) return;
      const eb = etBase(el);
      solids.push({ cx: (el.x + el.w / 2) / 100, cz: (el.y + el.h / 2) / 100, a: (el.rot || 0) * D2R, hw: el.w / 200, hd: el.h / 200, y0: eb + AL.planA(el) / 100, y1: eb + (AL.planA(el) + AL.planZ(el)) / 100 });
    });
    selShow();
    dirty = true;
  };
  /* groupe 3D d'un élément : objet, ou mur du bâtiment */
  function gOf(id) {
    const o = objs.get(id); if (o) return o.g;
    let w = null; if (wallsG) wallsG.children.forEach(function (c) { if (c.userData.id === id) w = c; });
    return w;
  }
  function selShow() {
    const ids = Array.from(E.sel || []), id = ids.length === 1 ? ids[0] : null, g = id && gOf(id);
    if (selHelper) { scene.remove(selHelper); selHelper.geometry.dispose(); selHelper.material.dispose(); selHelper = null; }
    selId = g ? id : null;
    if (g) { selHelper = new THREE.Box3Helper(new THREE.Box3(), 0xDC2626); selHelper.material.depthTest = false; selHelper.renderOrder = 9; scene.add(selHelper); selBox(); }
    gzShow();
    dirty = true;
  }
  function selBox() {
    const g = selId && gOf(selId); if (!g || !selHelper) return;
    const b = selHelper.box.makeEmpty(); g.updateMatrixWorld(true);
    g.traverse(function (m) { if (m.isMesh && !m.userData.label) b.expandByObject(m); });
    if (b.isEmpty()) b.setFromCenterAndSize(g.position, new THREE.Vector3(0.5, 0.5, 0.5));
    b.expandByScalar(0.03);
  }

  /* ---------- Poignées d'édition en 3D : longueur et largeur (bleu), hauteur (vert), rotation (jaune) ---------- */
  let gz = null;
  const GZ_BALL = new THREE.SphereGeometry(1, 18, 12), GZ_RING = new THREE.TorusGeometry(1, 0.3, 10, 28), GZ_COL = { s: 0x0F4C81, h: 0x15803D, r: 0xFBBF24 };
  function editable(el) { return !!el && el.type === 'widget' && el.kind === 'plan' && !el.locked && !E.readonly && !AL.PLAN_FLOOR[el.ptype] && V.mode !== 'walk'; }
  function gzFrame(el) {
    const a = (el.rot || 0) * D2R;
    return { cx: (el.x + el.w / 2) / 100, cz: (el.y + el.h / 2) / 100, ux: Math.cos(a), uz: Math.sin(a), vx: -Math.sin(a), vz: Math.cos(a), W: el.w / 100, D: el.h / 100, H: AL.planZ(el) / 100, A: AL.planA(el) / 100 + lvY(el) };
  }
  function gzShow() {
    if (gz) { scene.remove(gz); gz.children.forEach(function (m) { m.material.dispose(); }); gz = null; }
    const el = selId && E.get(selId); if (!editable(el)) return;
    const f = gzFrame(el), wall = !!AL.PLAN_WALL[el.ptype], open = !!AL.PLAN_OPEN[el.ptype], lx = el.w >= el.h, yh = f.A + Math.min(f.H / 2, 1.0);
    gz = new THREE.Group();
    const add = function (k, x, y, z, c, geo) {
      const m = new THREE.Mesh(geo || GZ_BALL, new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.96 }));
      m.position.set(x, y, z); m.userData.k = k; m.userData.noAO = true; m.renderOrder = 20; if (geo === GZ_RING) m.rotation.x = Math.PI / 2; gz.add(m);
    };
    const side = function (k, s, ax) { const d = ax === 'u' ? f.W / 2 : f.D / 2, ex = ax === 'u' ? f.ux : f.vx, ez = ax === 'u' ? f.uz : f.vz; add(k, f.cx + ex * d * s, yh, f.cz + ez * d * s, GZ_COL.s); };
    if (!(wall || open) || lx) { side('u+', 1, 'u'); side('u-', -1, 'u'); }
    if (!(wall || open) || !lx) { side('v+', 1, 'v'); side('v-', -1, 'v'); }
    add('h', f.cx, f.A + f.H + 0.3, f.cz, GZ_COL.h);
    if (!open) {
      const pu = wall && !lx, d = (pu ? f.W : f.D) / 2 + Math.max(0.9, Math.min(3, 0.35 * Math.max(f.W, f.D)));
      const rx = f.cx + (pu ? f.ux : f.vx) * d, rz = f.cz + (pu ? f.uz : f.vz) * d;
      add(pu ? 'ru' : 'rv', rx, yh, rz, GZ_COL.r); add('deco', rx, yh, rz, GZ_COL.r, GZ_RING);
    }
    scene.add(gz); gzScale();
  }
  /* taille constante à l'écran */
  function gzScale() {
    if (!gz) return;
    gz.visible = V.mode !== 'walk';
    const c = cam(), k = c === ortho ? (ortho.top - ortho.bottom) * 0.011 : 0;
    gz.children.forEach(function (m) { const s = k || Math.max(0.05, c.position.distanceTo(m.position) * 0.0105); m.scale.setScalar(m.userData.k === 'deco' ? s * 1.9 : s); });
  }
  function gzHit(e) {
    if (!gz) return null;
    setNdc(e); placeCam(); ray.setFromCamera(ndc, cam());
    const h = ray.intersectObjects(gz.children.filter(function (m) { return m.userData.k !== 'deco'; }), false)[0];
    return h ? h.object : null;
  }
  function gzDrag(e, d) {
    const el = d.el, f = d.f0, k = d.k, sn = E.grid && !e.altKey ? 5 : 1, rnd = function (v) { return Math.round(v / sn) * sn; };
    if (!d.hist) { E.pushHist(); d.hist = true; }
    if (k === 'h') {
      const c = cam(), n = new THREE.Vector3(c.position.x - f.cx, 0, c.position.z - f.cz);
      if (n.lengthSq() < 1e-6) n.set(0, 0, 1);
      const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n.normalize(), new THREE.Vector3(f.cx, 0, f.cz)), p = new THREE.Vector3();
      setNdc(e); placeCam(); ray.setFromCamera(ndc, c); if (!ray.ray.intersectPlane(pl, p)) return;
      el.hz = Math.max(5, Math.min(5000, rnd((p.y - f.A) * 100)));
    } else if (k === 'ru' || k === 'rv') {
      const p = floorAt(e, d.y); if (!p) return;
      const ang = Math.atan2(p.z - f.cz, p.x - f.cx) / D2R;
      if (d.a0 == null) d.a0 = ang;
      const stp = e.shiftKey ? 1 : 15, deg = (d.rot0 || 0) + (ang - d.a0);
      el.rot = ((Math.round(deg / stp) * stp) % 360 + 360) % 360;
    } else {
      const p = floorAt(e, d.y); if (!p) return;
      const u = k[0] === 'u', sg = k[1] === '+' ? 1 : -1, ex = u ? f.ux : f.vx, ez = u ? f.uz : f.vz;
      const t = (p.x - f.cx) * ex + (p.z - f.cz) * ez, half = (u ? f.W : f.D) / 2, fixed = -sg * half;
      const len = Math.max(sn, Math.min(100000, rnd(Math.max(0.01, sg * (t - fixed)) * 100))) / 100, mid = fixed + sg * len / 2;
      if (u) el.w = Math.round(len * 100); else el.h = Math.round(len * 100);
      el.x = Math.round((f.cx + ex * mid) * 100 - el.w / 2); el.y = Math.round((f.cz + ez * mid) * 100 - el.h / 2);
    }
    dirty = true; E.queueRender();
  }
  /* Murs coupés : portes et fenêtres masquées, seules les baies restent visibles dans les murs */
  function applyCut() {
    objs.forEach(function (o, id) { const el = E.get(id); if (el && AL.PLAN_OPEN[el.ptype]) o.g.visible = !op.cut; });
    dirty = true;
  }
  function applyLook() {
    if (!scene) return;
    scene.background = op.maq ? studioBg : skyBg;
    renderer.toneMappingExposure = op.maq ? 1.08 : 1.0;
    envKey = null; computeBounds(); buildEnv(); buildWalls(); updOpts(); dirty = true;
  }
  V.restyle = function () { if (!E.board) return; op.maq = E.board.pst === 'archi'; if (V.on) applyLook(); };
  function applyXray() {
    objs.forEach(function (o) { if (o.g.userData.xr) o.g.visible = !op.xray; else o.g.children.forEach(function (c) { if (c.userData.xr) c.visible = !op.xray; }); });
    if (!wallsG) return;
    wallsG.traverse(function (o) {
      if (!o.isMesh) return;
      if (!o.userData.base) o.userData.base = o.material;
      const b = o.userData.base;
      if (op.xray) {
        const k = 'x' + b.uuid; let m = MATS.get(k);
        if (!m) { m = b.clone(); m.transparent = true; m.opacity = Math.min(b.opacity, 0.22); m.depthWrite = false; MATS.set(k, m); }
        o.material = m; o.castShadow = false;
      } else { o.material = b; o.castShadow = b.opacity >= 1; }
    });
    dirty = true;
  }

  /* ---------- Caméras : orbite et visite ---------- */
  function frame() {
    const cx = (bnd.x0 + bnd.x1) / 2, cz = (bnd.z0 + bnd.z1) / 2, size = Math.max(bnd.x1 - bnd.x0, bnd.z1 - bnd.z0, 4);
    st.tx = cx; st.tz = cz; st.r = size * (op.maq ? 1.3 : 1.05) + 4; st.th = -0.62; st.ph = op.maq ? 0.86 : 0.8;
    dirty = true;
  }
  function placeCam() {
    if (op.iso && V.mode !== 'walk') {
      const sp = Math.sin(st.ph), D = Math.max(60, st.r * 3), hh = st.r * 0.46, a = camera.aspect || 1;
      ortho.position.set(st.tx + D * sp * Math.sin(st.th), D * Math.cos(st.ph), st.tz + D * sp * Math.cos(st.th));
      ortho.lookAt(st.tx, 0, st.tz);
      ortho.left = -hh * a; ortho.right = hh * a; ortho.top = hh; ortho.bottom = -hh; ortho.near = 0.1; ortho.far = D * 3; ortho.updateProjectionMatrix();
      return;
    }
    if (V.mode === 'walk') {
      const cp = Math.cos(wk.pitch);
      const ey = EYE + curY() + (wk.ye != null ? wk.ye : wk.y || 0);
      camera.position.set(wk.x, ey, wk.z);
      camera.lookAt(wk.x + Math.sin(wk.yaw) * cp, ey + Math.sin(wk.pitch), wk.z - Math.cos(wk.yaw) * cp);
      camera.near = 0.05;
    } else {
      const sp = Math.sin(st.ph);
      camera.position.set(st.tx + st.r * sp * Math.sin(st.th), st.r * Math.cos(st.ph), st.tz + st.r * sp * Math.cos(st.th));
      camera.lookAt(st.tx, 0, st.tz);
      camera.near = Math.max(0.05, st.r / (LITE ? 400 : 120));
    }
    camera.far = Math.max(500, st.r * 8);
    camera.updateProjectionMatrix();
    /* le sol s'efface vers l'horizon, le bâtiment reste net */
    if (scene.fog) { const sz = Math.max(bnd.x1 - bnd.x0, bnd.z1 - bnd.z0, 10), d = V.mode === 'walk' ? 0 : st.r; scene.fog.near = d + sz * 0.6 + 15; scene.fog.far = d + sz * 2.6 + 110; }
  }
  function pan(dx, dz) { const c = Math.cos(st.th), s = Math.sin(st.th); st.tx += c * dx - s * dz; st.tz += -s * dx - c * dz; dirty = true; }
  function surPlancher(x, z) {
    for (let k = 0; k < planchers.length; k++) {
      const P = planchers[k]; let ins = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) ins = !ins;
      if (ins) return true;
    }
    return false;
  }
  /* libre : déjà hors des planchers (étage changé pendant la visite), on peut revenir dessus */
  function hits(x, z, libre, wy) {
    if (planchers.length && !libre && !surPlancher(x, z)) return true;
    if (wy == null) wy = wk.y || 0;
    for (let i = 0; i < solids.length; i++) {
      const o = solids[i];
      if (o.y0 != null && !(o.y0 < wy + 1.6 && o.y1 > wy + 0.3)) continue;   /* mur ou objet à une autre hauteur (étage) */
      const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.cx, dz = z - o.cz, lx = dx * c + dz * s, lz = -dx * s + dz * c;
      const qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz));
      if ((lx - qx) * (lx - qx) + (lz - qz) * (lz - qz) < RAD * RAD) return true;
    }
    return false;
  }
  /* Escaliers praticables : on monte et on descend en marchant ; une marche de 40 cm au plus, jamais dans le vide */
  const PAS = 0.4;
  function escalierT(st, x, z) {
    const el = st.el, a = (el.rot || 0) * D2R, dx = x - (el.x + el.w / 2) / 100, dz = z - (el.y + el.h / 2) / 100;
    const lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a), W = el.w / 100, D = el.h / 100;
    if (Math.abs(lx) > W / 2 + 0.02 || Math.abs(lz) > D / 2 + 0.02) return null;
    if (el.ptype === 'escalier') return [W >= D ? (lx + W / 2) / W : (lz + D / 2) / D];
    if (el.ptype === 'escquart') {
      /* volée le long du bas, palier dans l'angle, volée qui remonte le côté droit */
      const sw = Math.min(1.0, Math.min(W, D) * 0.33), zf = D / 2 - sw / 2, xr = W / 2 - sw / 2, l1 = xr + W / 2, l2 = zf + D / 2;
      const d1 = Math.abs(lz - zf), d2 = Math.abs(lx - xr);
      if (d1 <= sw / 2 + 0.05 && lx <= xr + sw / 2) return [Math.max(0, Math.min(l1, lx + W / 2)) / (l1 + l2)];
      if (d2 <= sw / 2 + 0.05) return [(l1 + Math.max(0, Math.min(l2, zf - lz))) / (l1 + l2)];
      return null;
    }
    /* hélicoïdal : la hauteur suit l'angle autour du fût (plus d'un tour) */
    const r = Math.min(W, D) / 2, rr = Math.hypot(lx, lz); if (rr > r + 0.02 || rr < 0.12) return null;
    const n = Math.max(8, Math.ceil(st.H / 0.19)), da = Math.PI * 2 * 0.95 / n * 1.2, tot = n * da, out = [];
    let th = Math.atan2(lz, lx); if (th < 0) th += Math.PI * 2;
    for (let k = 0; k < 3; k++) { const t = th + k * Math.PI * 2; if (t <= tot) out.push(Math.min(1, (t / da + 1) / n)); }
    return out;
  }
  /* planchers au point : rez-de-chaussée (n 0) et étages, 20 cm de marge au bord (seuil d'une porte d'étage) */
  function solsA(x, z) {
    const c = [{ h: 0, n: 0 }]; if (!ET) return c;
    const cur = AL.planCur(E.board), pt = { x: x * 100, y: z * 100 }, put = function (h, n) { if (!c.some(function (q) { return Math.abs(q.h - h) < 0.05; })) c.push({ h: h, n: n }); };
    ET.rooms.forEach(function (r) { if (r.lv !== cur || !AL.surPoly(pt, r.poly, 20)) return; for (let i = 1; i <= r.et; i++) put((r.base + i * r.P) / 100, r.niv + i); });
    planchersNiv.forEach(function (p) { if (AL.surPoly(pt, p.poly, 20)) put(p.h, p.n); });
    return c;
  }
  /* hauteur où poser le pied au point, en venant de la hauteur y ; null : ni marche ni plancher à portée */
  function hauteurA(x, z, y) {
    if (!ET && !escaliers.length) return 0;
    const c = [], hors = [], ici = escaliers.filter(function (st) { return escalierT(st, wk.x, wk.z); });
    escaliers.forEach(function (st) {
      const ts = escalierT(st, x, z); if (!ts) return;
      hors.push(st.b, st.b + st.H);   /* ni le sol au pied de l'escalier, ni le plancher au-dessus (trémie) : on est sur les marches */
      ts.forEach(function (t) {
        const h = st.b + t * st.H, haut = Math.abs(y - st.b - st.H) < 0.06, bas = Math.abs(y - st.b) < 0.06;
        c.push([h, haut ? 0.9 : bas ? 0.6 : PAS]);
      });
    });
    solsA(x, z).forEach(function (q) {
      if (hors.some(function (v) { return Math.abs(v - q.h) < 0.05; })) return;
      /* des dernières marches au plancher de l'étage, des premières au sol : on quitte l'escalier aussi par le côté */
      const m = ici.some(function (st) { return Math.abs(st.b + st.H - q.h) < 0.06; }) ? 0.9 : ici.some(function (st) { return Math.abs(st.b - q.h) < 0.06; }) ? 0.6 : PAS;
      c.push([q.h, m]);
    });
    let best = null;
    c.forEach(function (q) { const d = Math.abs(q[0] - y); if (d <= q[1] && (best == null || d < Math.abs(best - y))) best = q[0]; });
    return best;
  }
  /* étage où se trouve le visiteur */
  function nivA() {
    const y = wk.y || 0; let n = 0, bd = 1e9;
    const put = function (h, k) { const d = Math.abs(h - y); if (d < bd - 0.001) { bd = d; n = k; } };
    solsA(wk.x, wk.z).forEach(function (q) { put(q.h, q.n); });
    escaliers.forEach(function (st) { if (escalierT(st, wk.x, wk.z)) { put(st.b, st.n); put(st.b + st.H, st.n + 1); } });
    return n;
  }
  V.nivA = nivA;
  /* le plancher de l'étage n au point, s'il existe et si la place est libre */
  function surNiv(x, z, n) {
    const q = solsA(x, z).find(function (v) { return v.n === n; }); if (!q) return null;
    if (escaliers.some(function (st) { return (Math.abs(st.b - q.h) < 0.06 || Math.abs(st.b + st.H - q.h) < 0.06) && escalierT(st, x, z); })) return null;
    return hits(x, z, false, q.h) ? null : q.h;
  }
  /* place libre la plus proche à l'étage n ; null si aucun plancher de cet étage à portée */
  function placeNiv(x, z, n, max) {
    let h = surNiv(x, z, n); if (h != null) return [x, z, h];
    for (let r = 0.05; r < (max || 40); r += r < 2 ? 0.05 : 0.5) {
      const m = Math.max(16, Math.min(96, Math.round(r * 40)));
      for (let i = 0; i < m; i++) { const a = i / m * 2 * Math.PI, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; h = surNiv(nx, nz, n); if (h != null) return [nx, nz, h]; }
    }
    return null;
  }
  /* visiteur posé au point, à l'étage n (à défaut, au rez-de-chaussée) */
  function poseA(x, z, n, max) {
    const p = placeNiv(x, z, n | 0, max) || (n ? placeNiv(x, z, 0) : null); if (!p) { wk.x = x; wk.z = z; wk.y = 0; } else { wk.x = p[0]; wk.z = p[1]; wk.y = p[2]; }
    wk.ye = wk.y; wk.goal = null; wk.path = null; suivre(); dirty = true;
  }
  /* la barre RDC · R+1… et le petit plan suivent l'étage du visiteur */
  function suivre() { const n = nivA(); if (n !== wk.n) { wk.n = n; miniImg = null; } if (E.nivSuivi) E.nivSuivi(n); }
  /* bouton RDC, R+1… pendant la visite : le visiteur change d'étage */
  V.goNiv = function (n) { if (V.on && V.mode === 'walk' && nivA() !== n) poseA(wk.x, wk.z, n); };
  function walkTo(nx, nz) {
    const lb = planchers.length > 0 && !surPlancher(wk.x, wk.z), y = wk.y || 0;
    const essai = function (x, z) { const h = hauteurA(x, z, y); if (h == null || hits(x, z, lb, h)) return false; wk.x = x; wk.z = z; wk.y = h; return true; };
    if (!essai(nx, nz) && !essai(nx, wk.z)) essai(wk.x, nz);
    if (ET) suivre();
    dirty = true;
  }
  /* Trajet par un escalier : du pied à la tête (ou l'inverse), avec un point de dégagement à chaque bout */
  function trajetEsc(st) {
    const el = st.el, a = (el.rot || 0) * D2R, c = Math.cos(a), s = Math.sin(a), cx = (el.x + el.w / 2) / 100, cz = (el.y + el.h / 2) / 100, W = el.w / 100, D = el.h / 100;
    const P = function (q) { return { x: cx + q[0] * c - q[1] * s, z: cz + q[0] * s + q[1] * c }; };
    let l, foot, head;
    if (el.ptype === 'escalier') {
      const hor = W >= D, L = hor ? W : D, q = function (u, v) { return hor ? [u, v] : [v, u]; }, S = (hor ? D : W) / 2 + 0.45;
      l = [q(-L / 2 + 0.08, 0), q(L / 2 - 0.12, 0)];
      foot = [q(-L / 2 - 0.5, 0), q(-L / 2 + 0.3, -S), q(-L / 2 + 0.3, S)]; head = [q(L / 2 + 0.5, 0), q(L / 2 - 0.45, -S), q(L / 2 - 0.45, S)];
    } else if (el.ptype === 'escquart') {
      const sw = Math.min(1.0, Math.min(W, D) * 0.33), zf = D / 2 - sw / 2, xr = W / 2 - sw / 2;
      l = [[-W / 2 + 0.08, zf], [xr, zf], [xr, -D / 2 + 0.12]];
      foot = [[-W / 2 - 0.5, zf], [-W / 2 + 0.3, zf - sw / 2 - 0.45], [-W / 2 + 0.3, zf + sw / 2 + 0.45]]; head = [[xr, -D / 2 - 0.5], [xr - sw / 2 - 0.45, -D / 2 + 0.45], [xr + sw / 2 + 0.45, -D / 2 + 0.45]];
    } else {
      const r = Math.min(W, D) / 2, n = Math.max(8, Math.ceil(st.H / 0.19)), tot = n * Math.PI * 2 * 0.95 / n * 1.2; l = [];
      for (let i = 0; i <= 14; i++) { const t = 0.12 + (tot - 0.2) * i / 14; l.push([Math.cos(t) * r * 0.62, Math.sin(t) * r * 0.62]); }
      const au = function (t) { return [[0, 1], [0.35, 1], [-0.35, 1], [0.8, 1], [-0.8, 1]].map(function (k) { return [Math.cos(t + k[0]) * (r + 0.45), Math.sin(t + k[0]) * (r + 0.45)]; }); };
      foot = au(0.12); head = au(tot - 0.08);
    }
    const libre = function (list, n) { for (let i = 0; i < list.length; i++) { const p = P(list[i]); if (surNiv(p.x, p.z, n) != null) { p.i = i; return p; } } return null; };
    const f = libre(foot, st.n), h = libre(head, st.n + 1);
    /* sortie par le côté (palier, porte d'étage) : on s'arrête d'abord en face d'elle */
    if (el.ptype === 'escalier') {
      const hor = W >= D, L = hor ? W : D;
      if (h && h.i) l[1] = hor ? [L / 2 - 0.45, 0] : [0, L / 2 - 0.45];
      if (f && f.i) l[0] = hor ? [-L / 2 + 0.3, 0] : [0, -L / 2 + 0.3];
    } else if (el.ptype === 'escquart' && h && h.i) l[2] = [l[2][0], -D / 2 + 0.45];
    return { pts: l.map(P), foot: f, head: h };
  }
  /* point où l'on peut marcher à l'étage n : son plancher, ou les marches qui y arrivent ou en partent */
  function passe(x, z, n) {
    if (surNiv(x, z, n) != null) return true;
    return escaliers.some(function (st) {
      if (st.n !== n && st.n + 1 !== n) return false;
      const ts = escalierT(st, x, z); if (!ts) return false;
      return ts.some(function (t) { return (st.n === n ? t < 0.2 : t > 0.7) && !hits(x, z, false, st.b + t * st.H); });
    });
  }
  function droit(a, b, n) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), m = Math.ceil(d / 0.1);
    for (let i = 1; i <= m; i++) if (!passe(a.x + (b.x - a.x) * i / m, a.z + (b.z - a.z) * i / m, n)) return false;
    return true;
  }
  /* chemin à pied sur un étage : tout droit si c'est libre, sinon en contournant les obstacles et par les portes ouvertes dans les murs */
  function chemin(a, b, n) {
    if (droit(a, b, n)) return [b];
    let g = b; if (!passe(b.x, b.z, n)) { const q = placeNiv(b.x, b.z, n, 1.2); if (!q) return [b]; g = { x: q[0], z: q[1] }; }
    const S = 0.2, key = function (i, j) { return i + ',' + j; }, gi = Math.round((g.x - a.x) / S), gj = Math.round((g.z - a.z) / S);
    const open = [{ i: 0, j: 0, c: 0, f: Math.hypot(gi, gj) }], best = new Map([['0,0', 0]]), from = new Map(), vus = new Map();
    const ok = function (i, j) { const k = key(i, j); let v = vus.get(k); if (v == null) { v = passe(a.x + i * S, a.z + j * S, n); vus.set(k, v); } return v; };
    let fin = null, tours = 0;
    while (open.length && tours++ < 9000) {
      /* tas : le plus prometteur d'abord */
      const top = open[0], der = open.pop(); if (open.length) { open[0] = der; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < open.length && open[l].f < open[m].f) m = l; if (r < open.length && open[r].f < open[m].f) m = r; if (m === i) break; const t = open[i]; open[i] = open[m]; open[m] = t; i = m; } }
      if (Math.abs(top.i - gi) <= 1 && Math.abs(top.j - gj) <= 1) { fin = top; break; }
      if (top.c > best.get(key(top.i, top.j)) + 1e-6) continue;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const i = top.i + di, j = top.j + dj; if (!ok(i, j) || (di && dj && (!ok(top.i + di, top.j) || !ok(top.i, top.j + dj)))) continue;
        const c = top.c + (di && dj ? 1.414 : 1), k = key(i, j); if (best.has(k) && best.get(k) <= c + 1e-6) continue;
        best.set(k, c); from.set(k, top); open.push({ i: i, j: j, c: c, f: c + Math.hypot(gi - i, gj - j) });
        let q = open.length - 1; while (q > 0) { const u = (q - 1) >> 1; if (open[u].f <= open[q].f) break; const t = open[u]; open[u] = open[q]; open[q] = t; q = u; }
      }
    }
    if (!fin) return [b];
    const pts = []; let c = fin; while (c) { pts.push({ x: a.x + c.i * S, z: a.z + c.j * S }); c = from.get(key(c.i, c.j)); }
    pts.reverse(); if (droit(pts[pts.length - 1], g, n)) pts.push(g);
    /* seulement les points où l'on tourne */
    const out = []; let i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !droit(pts[i], pts[j], n)) j--; out.push(pts[j]); i = j; }
    return out.length ? out : [b];
  }
  /* aller au point p de l'étage n : par les escaliers s'il faut changer d'étage */
  function allerA(p, n) {
    const dans = escaliers.find(function (st) { return wk.y > st.b + 0.05 && wk.y < st.b + st.H - 0.05 && escalierT(st, wk.x, wk.z); });
    const n0 = dans ? (n > dans.n ? dans.n : dans.n + 1) : nivA(); wk.path = null;
    if (n === n0) { if (p) { wk.path = chemin({ x: wk.x, z: wk.z }, p, n); wk.goal = wk.path.shift(); } dirty = true; return; }
    const path = []; let k = n0, x = wk.x, z = wk.z, garde = 0;
    while (k !== n && garde++ < 12) {
      const up = n > k, premier = garde === 1; let best = null, bd = 1e9;
      escaliers.forEach(function (st) {
        if (st.n !== (up ? k : k - 1) || (premier && dans && st !== dans)) return;
        const t = trajetEsc(st), a = up ? t.foot || t.pts[0] : t.head || t.pts[t.pts.length - 1], d = Math.hypot(a.x - x, a.z - z);
        if (d < bd) { bd = d; best = t; }
      });
      if (!best) break;
      let seq = best.pts.slice();
      if (premier && dans) {
        /* déjà sur les marches : seulement la suite du trajet */
        const cum = [0]; for (let i = 1; i < seq.length; i++) cum.push(cum[i - 1] + Math.hypot(seq[i].x - seq[i - 1].x, seq[i].z - seq[i - 1].z));
        const f = (wk.y - dans.b) / dans.H * cum[cum.length - 1]; seq = seq.filter(function (q, i) { return up ? cum[i] > f + 0.05 : cum[i] < f - 0.05; });
        if (up ? best.head : best.foot) { if (up) seq.push(best.head); else seq.unshift(best.foot); }
      } else { if (best.foot) seq.unshift(best.foot); if (best.head) seq.push(best.head); }
      if (!up) seq.reverse(); if (!seq.length) break;
      if (!(premier && dans)) { const v = seq.shift(); seq = chemin({ x: x, z: z }, v, k).concat(seq); }
      seq.forEach(function (q) { path.push(q); });
      const e = seq[seq.length - 1]; x = e.x; z = e.z; k += up ? 1 : -1;
    }
    if (!path.length) { wk.goal = p; dirty = true; return; }
    if (p && k === n) chemin({ x: x, z: z }, p, n).forEach(function (q) { path.push(q); });
    wk.goal = path.shift(); wk.path = path; dirty = true;
  }
  /* place libre la plus proche (départ posé contre un meuble : décalé de quelques centimètres seulement) */
  function freeSpot(x, z, wy) {
    if (!hits(x, z, false, wy)) return [x, z];
    for (let r = 0.05; r < 30; r += r < 2 ? 0.05 : 0.5) {
      const n = Math.max(16, Math.min(96, Math.round(r * 40)));
      for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (!hits(nx, nz, false, wy)) return [nx, nz]; }
    }
    return [x, z];
  }
  /* Départ de la visite : juste après une porte, face à l'intérieur */
  function rayLen(x, z, yaw, max) {
    const sx = Math.sin(yaw), sz = -Math.cos(yaw);
    for (let d = 0.25; d <= max; d += 0.25) if (hits(x + sx * d, z + sz * d)) return d - 0.25;
    return max;
  }
  function startPoint() {
    const cx = (bnd.x0 + bnd.x1) / 2, cz = (bnd.z0 + bnd.z1) / 2, rank = { porte: 0, porte2: 1, portefenetre: 1, coulissante: 2, baie: 2, portail: 3, garage: 3, porterapide: 3 };
    const doors = planEls().filter(function (e) { return rank[e.ptype] != null; });
    let best = null;
    doors.forEach(function (d) {
      const a = (d.rot || 0) * D2R, dx = (d.x + d.w / 2) / 100, dz = (d.y + d.h / 2) / 100;
      let nx = -Math.sin(a), nz = Math.cos(a);
      if ((cx - dx) * nx + (cz - dz) * nz < 0) { nx = -nx; nz = -nz; }
      const base = Math.atan2(nx, -nz);
      for (let k = 1.2; k <= 3.2; k += 0.4) {
        const x = dx + nx * k, z = dz + nz * k;
        if (hits(x, z)) continue;
        let room = 9; for (let i = 0; i < 8; i++) room = Math.min(room, rayLen(x, z, i * Math.PI / 4, 1.5));
        for (let j = -3; j <= 3; j++) {
          const yaw = base + j * Math.PI / 12, far = rayLen(x, z, yaw, 30);
          const sc = far + room * 4 - Math.abs(j) * 0.6 - rank[d.ptype] * 0.5;
          if (!best || sc > best.sc) best = { x: x, z: z, yaw: yaw, sc: sc };
        }
      }
    });
    if (best) return best;
    const p = freeSpot(cx, cz);
    let yaw = -st.th, far = -1;
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, L = rayLen(p[0], p[1], a, 30); if (L > far + 0.01) { far = L; yaw = a; } }
    return { x: p[0], z: p[1], yaw: yaw };
  }
  /* visite reprise là où on l'a quittée : même plan et rond rouge (départ) inchangé depuis */
  V.pos = function () { return { x: wk.x, z: wk.z, y: wk.y || 0, n: nivA(), yaw: wk.yaw }; };
  V.reprise = function (bid, sig) { return !!(wk.set && wk.board === bid && boardId === bid && sig && wk.sig === sig); };
  function startWalk() {
    if (wk.set && wk.board === boardId && hits(wk.x, wk.z)) poseA(wk.x, wk.z, nivA());   /* objet posé entre-temps à cet endroit */
    if (!wk.set || wk.board !== boardId) {
      /* point de départ placé sur le plan 2D (avec son étage), sinon juste après une porte */
      wk.y = 0;
      const d = E.visitStart ? E.visitStart() : null, p = d || startPoint();
      wk.yaw = p.yaw; wk.pitch = -0.04; wk.set = true; wk.board = boardId; poseA(p.x, p.z, d ? d.n | 0 : 0);
    }
    if (wk.ye == null) wk.ye = wk.y || 0;
    suivre(); dirty = true;
  }
  function step(dt) {
    let moved = false;
    if (wk.goal && V.mode === 'walk' && !held.size) {
      const dx = wk.goal.x - wk.x, dz = wk.goal.z - wk.z, d = Math.hypot(dx, dz);
      if (d < 0.06) { wk.goal = wk.path && wk.path.length ? wk.path.shift() : null; return !!wk.goal; }
      const sp = Math.min(d, 2.6 * dt * Math.min(1, d + 0.35)), ox = wk.x, oz = wk.z;
      walkTo(wk.x + dx / d * sp, wk.z + dz / d * sp);
      if (Math.hypot(wk.x - ox, wk.z - oz) < sp * 0.25) { wk.goal = null; wk.path = null; }
      let dy = Math.atan2(dx, -dz) - wk.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (d > 0.5) wk.yaw += dy * Math.min(1, dt * 2.5);
      return true;
    }
    if (!held.size) return false;
    wk.goal = null; wk.path = null;
    const run = held.has('Shift') ? 2.2 : 1;
    if (V.mode === 'walk') {
      const sp = 1.6 * run * dt, tr = 1.7 * dt, fx = Math.sin(wk.yaw), fz = -Math.cos(wk.yaw);
      let f = 0, s = 0;
      if (held.has('f')) f += 1; if (held.has('b')) f -= 1; if (held.has('sl')) s -= 1; if (held.has('sr')) s += 1;
      if (held.has('tl')) { wk.yaw -= tr; moved = true; } if (held.has('tr')) { wk.yaw += tr; moved = true; }
      if (held.has('lu')) { wk.pitch = Math.min(1.1, wk.pitch + tr * 0.6); moved = true; } if (held.has('ld')) { wk.pitch = Math.max(-1.1, wk.pitch - tr * 0.6); moved = true; }
      if (f || s) { walkTo(wk.x + (fx * f + Math.cos(wk.yaw) * s) * sp, wk.z + (fz * f + Math.sin(wk.yaw) * s) * sp); moved = true; }
    } else {
      const sp = st.r * 0.7 * run * dt;
      let dx = 0, dz = 0;
      if (held.has('f')) dz += sp; if (held.has('b')) dz -= sp; if (held.has('sl')) dx -= sp; if (held.has('sr')) dx += sp;
      if (dx || dz) { pan(dx, dz); moved = true; }
      if (held.has('tl')) { st.th += 1.2 * dt; moved = true; } if (held.has('tr')) { st.th -= 1.2 * dt; moved = true; }
      if (held.has('zi')) { st.r = Math.max(2, st.r * Math.exp(-1.4 * dt)); moved = true; } if (held.has('zo')) { st.r = Math.min(800, st.r * Math.exp(1.4 * dt)); moved = true; }
      if (held.has('lu')) { st.ph = Math.max(0.06, st.ph - 0.9 * dt); moved = true; } if (held.has('ld')) { st.ph = Math.min(1.5, st.ph + 0.9 * dt); moved = true; }
    }
    return moved;
  }

  /* ---------- Plan de situation (visite) ---------- */
  function miniOn() { return V.mode === 'walk' ? op.mini : op.miniO; }
  function drawMini() {
    if (!mini) return;
    const w = mini.width, h = mini.height, bw = bnd.x1 - bnd.x0 || 1, bh = bnd.z1 - bnd.z0 || 1, k = Math.min((w - 16) / bw, (h - 16) / bh), ox = (w - bw * k) / 2 - bnd.x0 * k, oz = (h - bh * k) / 2 - bnd.z0 * k;
    if (!miniImg) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h);
      const nk = V.mode === 'walk' ? wk.n | 0 : null;
      planEls().forEach(function (el) {
        if (nk != null && E.nivVu && !E.nivVu(el, nk)) return;
        const t = el.ptype, cat = (PT[t] || {}).c;
        x.save(); x.translate(ox + (el.x + el.w / 2) / 100 * k, oz + (el.y + el.h / 2) / 100 * k); x.rotate((el.rot || 0) * D2R);
        const ww = el.w / 100 * k, hh = el.h / 100 * k;
        if (t === 'sol') x.fillStyle = '#EEF1F4';
        else if (AL.PLAN_FLOOR[t]) x.fillStyle = t === 'allee' ? '#F4E3A3' : t === 'route' || t === 'parking' || t === 'rondpoint' ? '#8A8D91' : 'rgba(31,111,229,0.12)';
        else if (AL.PLAN_WALL[t]) x.fillStyle = '#374151';
        else if (AL.PLAN_OPEN[t]) x.fillStyle = '#FFFFFF';
        else x.fillStyle = cat === 'ope' ? 'rgba(0,0,0,0)' : '#9CA3AF';
        x.fillRect(-ww / 2, -hh / 2, ww, hh); x.restore();
      });
      miniImg = c;
    }
    miniCtx.drawImage(miniImg, 0, 0);
    const px = V.mode === 'walk' ? wk.x : st.tx, pz = V.mode === 'walk' ? wk.z : st.tz, a = V.mode === 'walk' ? wk.yaw : -st.th, X = ox + px * k, Z = oz + pz * k;
    miniCtx.fillStyle = 'rgba(220,38,38,0.22)'; miniCtx.beginPath(); miniCtx.moveTo(X, Z); miniCtx.arc(X, Z, 34, a - Math.PI / 2 - 0.55, a - Math.PI / 2 + 0.55); miniCtx.closePath(); miniCtx.fill();
    miniCtx.fillStyle = '#DC2626'; miniCtx.beginPath(); miniCtx.arc(X, Z, 5, 0, 6.29); miniCtx.fill();
    miniCtx.strokeStyle = '#FFFFFF'; miniCtx.lineWidth = 2; miniCtx.stroke();
  }

  /* ---------- Boucle de rendu (ne dessine que si quelque chose a changé) ---------- */
  function loop(ts) {
    raf = 0;
    if (!V.on) return;
    if (!document.body.classList.contains('in-editor')) { V.close(); return; }
    const dt = Math.min(0.1, last ? (ts - last) / 1000 : 0.016); last = ts;
    if (step(dt)) dirty = true;
    if (V.mode === 'walk' && wk.ye != null && wk.ye !== wk.y) { const q = (wk.y || 0) - wk.ye; wk.ye = Math.abs(q) < 0.004 ? wk.y || 0 : wk.ye + q * Math.min(1, dt * 12); dirty = true; }
    if (dirty && !document.hidden) {
      dirty = false; placeCam();
      if (selHelper) selBox();
      gzScale();
      draw();
      if (miniOn()) drawMini();
    }
    raf = requestAnimationFrame(loop);
  }

  /* ---------- Souris, doigts, clavier ---------- */
  const ptrs = new Map();
  let drag = null;
  function setNdc(e) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); }
  function pickAt(e) {
    setNdc(e); placeCam(); ray.setFromCamera(ndc, cam());
    const list = []; objs.forEach(function (o) { if (o.g.userData.pick && o.g.visible) list.push(o.g); });
    if (wallsG && !op.xray) wallsG.children.forEach(function (w) { if (w.userData.id) list.push(w); });
    const hit = ray.intersectObjects(list, true).find(function (h) { return !h.object.userData.label; });
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.id) o = o.parent;
    return o ? { id: o.userData.id, g: o, point: hit.point } : null;
  }
  /* sol de pièce sous le pointeur (sélection au simple clic, pour changer son revêtement) */
  function floorPick(e) {
    setNdc(e); placeCam(); ray.setFromCamera(ndc, cam());
    const list = []; objs.forEach(function (o, id) { const el = E.get(id); if (el && AL.PLAN_FLOOR[el.ptype] && lvCur(el) && o.g.visible) list.push(o.g); });
    const hit = ray.intersectObjects(list, true).find(function (h) { return !h.object.userData.label; });
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.id) o = o.parent;
    return o ? o.userData.id : null;
  }
  function floorAt(e, y) {
    setNdc(e); placeCam(); ray.setFromCamera(ndc, cam());
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y || 0)), p = new THREE.Vector3();
    return ray.ray.intersectPlane(pl, p) ? p : null;
  }
  function onDown(e) {
    if (!V.on) return;
    canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const a = Array.from(ptrs.values()); drag = { mode: 'pinch', d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), mx: (a[0].x + a[1].x) / 2, my: (a[0].y + a[1].y) / 2 }; return; }
    const base = { sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    wk.goal = null; wk.path = null;
    if (V.mode === 'walk') { drag = Object.assign(base, { mode: e.button === 2 || e.button === 1 ? 'stroll' : 'look' }); return; }
    if (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey)) { drag = Object.assign(base, { mode: 'pan' }); return; }
    const gh = e.button === 0 && gzHit(e);
    if (gh) {
      const el = E.get(selId);
      if (editable(el)) { drag = Object.assign(base, { mode: 'hdl', k: gh.userData.k, el: el, f0: gzFrame(el), y: gh.position.y, rot0: el.rot || 0 }); return; }
    }
    const h = pickAt(e);
    if (h) {
      const el = E.get(h.id);
      if (!E.sel.has(h.id) || E.sel.size !== 1) E.select([h.id]);
      selShow();
      if (el && !el.locked && !E.readonly) {
        const p = floorAt(e, AL.planA(el) / 100 + lvY(el));
        drag = Object.assign(base, { mode: 'move', el: el, g: h.g, off: p ? { x: (el.x + el.w / 2) / 100 - p.x, z: (el.y + el.h / 2) / 100 - p.z } : { x: 0, z: 0 }, y: AL.planA(el) / 100 + lvY(el), x0: el.x, y0: el.y, riders: E.riders ? E.riders(el) : [] });
      } else drag = Object.assign(base, { mode: 'rot' });
      return;
    }
    drag = Object.assign(base, { mode: 'rot', empty: true });
  }
  function onMove(e) {
    if (!V.on) return;
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!drag) {
      if (e.pointerType !== 'mouse' || e.timeStamp - (onMove.t || 0) < 40) return;
      onMove.t = e.timeStamp;
      if (V.mode === 'walk') { const p = solVise(e); aimAt(p && Math.hypot(p.x - wk.x, p.z - wk.z) < 30 ? p : null); canvas.style.cursor = p ? 'pointer' : 'default'; }
      else if (gz) { const gh = gzHit(e); canvas.style.cursor = gh ? (gh.userData.k === 'h' ? 'ns-resize' : gh.userData.k[0] === 'r' ? 'grab' : 'ew-resize') : ''; }
      else canvas.style.cursor = pickAt(e) ? 'pointer' : 'grab';
      return;
    }
    if (drag.mode === 'pinch') {
      const a = Array.from(ptrs.values()); if (a.length < 2) return;
      const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2;
      if (V.mode === 'walk') walkTo(wk.x + Math.sin(wk.yaw) * (d - drag.d) * 0.01, wk.z - Math.cos(wk.yaw) * (d - drag.d) * 0.01);
      else { st.r = Math.max(2, Math.min(800, st.r * drag.d / Math.max(1, d))); pan(-(mx - drag.mx) * st.r * 0.0016, (my - drag.my) * st.r * 0.0016); }
      drag.d = d; drag.mx = mx; drag.my = my; dirty = true; return;
    }
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
    drag.moved = true;
    if (drag.mode === 'look') { aimAt(null); wk.yaw += dx * 0.0045; wk.pitch = Math.max(-1.1, Math.min(1.1, wk.pitch - dy * 0.0045)); dirty = true; return; }
    if (drag.mode === 'stroll') { aimAt(null); const f = -dy * 0.012, sd = dx * 0.012; walkTo(wk.x + Math.sin(wk.yaw) * f + Math.cos(wk.yaw) * sd, wk.z - Math.cos(wk.yaw) * f + Math.sin(wk.yaw) * sd); return; }
    if (drag.mode === 'rot') { st.th -= dx * 0.0065; st.ph = Math.max(0.06, Math.min(1.5, st.ph - dy * 0.005)); dirty = true; return; }
    if (drag.mode === 'pan') { pan(-dx * st.r * 0.0016, dy * st.r * 0.0016); return; }
    if (drag.mode === 'hdl') { gzDrag(e, drag); return; }
    if (drag.mode === 'move') {
      const p = floorAt(e, drag.y); if (!p) return;
      if (!drag.hist) { E.pushHist(); drag.hist = true; }
      const el = drag.el, sn = E.grid && !e.altKey ? 5 : 1;
      el.x = Math.round(((p.x + drag.off.x) * 100 - el.w / 2) / sn) * sn; el.y = Math.round(((p.z + drag.off.z) * 100 - el.h / 2) / sn) * sn;
      drag.g.position.x = (el.x + el.w / 2) / 100; drag.g.position.z = (el.y + el.h / 2) / 100;
      const o = objs.get(el.id); if (o) o.sig = JSON.stringify(el) + (op.labels ? 'L' : '') + '@' + lvY(el);
      /* ce qui est posé dessus suit */
      drag.riders.forEach(function (r) { r.el.x = r.x + el.x - drag.x0; r.el.y = r.y + el.y - drag.y0; });
      dirty = true; E.queueRender();
    }
  }
  function onUp(e) {
    ptrs.delete(e.pointerId);
    if (!drag) return;
    const d = drag; drag = ptrs.size === 1 && d.mode === 'pinch' ? null : (ptrs.size ? d : null);
    if ((d.mode === 'move' || d.mode === 'hdl') && d.moved) { if (d.mode === 'move' && E.poser) E.poser([d.el]); E.changed(); E.renderProps(); }
    if (d.mode === 'rot' && d.empty && !d.moved) {
      const f = floorPick(e);
      if (f) { E.select([f]); selShow(); if (solM && !solM.hidden) solMenu(true); }
      else if (E.sel.size) { E.select([]); selShow(); }
    }
    if (d.mode === 'look' && !d.moved && V.mode === 'walk' && e.type === 'pointerup') goTo(e);
  }
  /* Visite : sol, marche ou plancher d'un autre étage sous le pointeur ; un mur devant cache ce qui est derrière */
  function solVise(e) {
    if (ET || escaliers.length) {
      setNdc(e); placeCam(); ray.setFromCamera(ndc, cam());
      const list = [], ids = new Map();
      objs.forEach(function (o, id) { const el = E.get(id); if (el && (el.ptype === 'sol' || STAIR[el.ptype]) && lvCur(el) && o.g.visible) { list.push(o.g); ids.set(o.g, el); } });
      const nm = new THREE.Vector3(), hit = ray.intersectObjects(list, true).find(function (h) {
        if (h.object.userData.label || h.object.isSprite) return false;
        let g = h.object; while (g && !ids.has(g)) g = g.parent; h.el = ids.get(g); if (!h.el) return false;
        if (STAIR[h.el.ptype]) return true;
        return !!h.face && nm.copy(h.face.normal).transformDirection(h.object.matrixWorld).y > 0.5;
      });
      const mur = hit && wallsG && !op.xray ? ray.intersectObjects(wallsG.children, true)[0] : null;
      if (hit && !(mur && mur.distance < hit.distance - 0.05)) {
        const q = hit.point, st = STAIR[hit.el.ptype] ? escaliers.find(function (v) { return v.el === hit.el; }) : null;
        if (st) return { x: q.x, z: q.z, y: q.y, st: st };
        const f = solsA(q.x, q.z).find(function (v) { return Math.abs(v.h - q.y) < 0.12; });
        if (f) return { x: q.x, z: q.z, y: f.h, n: f.n };
      }
    }
    const p = floorAt(e, curY() + (wk.y || 0)); return p ? { x: p.x, z: p.z, y: wk.y || 0, n: nivA() } : null;
  }
  /* Visite : aller jusqu'au point cliqué ; un clic sur un escalier le monte (ou le descend) */
  function goTo(e) {
    const p = solVise(e); if (!p) return;
    if (p.st) { allerA(null, nivA() > p.st.n ? p.st.n : p.st.n + 1); return; }
    const dx = p.x - wk.x, dz = p.z - wk.z, d = Math.hypot(dx, dz); if (d < 0.3 && p.n === nivA()) return;
    const k = Math.min(1, 25 / d); allerA({ x: wk.x + dx * k, z: wk.z + dz * k }, p.n);
  }
  let aim = null;
  function aimAt(p) {
    if (!aim) { aim = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 40), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.9, depthWrite: false })); aim.rotation.x = -Math.PI / 2; aim.renderOrder = 5; aim.visible = false; scene.add(aim); }
    const v = !!p && V.mode === 'walk';
    if (v) aim.position.set(p.x, (p.y != null ? p.y : wk.y || 0) + curY() + 0.02, p.z);
    if (v || aim.visible) { aim.visible = v; dirty = true; }
  }
  /* Stockages : double-clic sur un emplacement pour changer son état (chargé, palette vide, libre) */
  function rackDbl(e) {
    if (!V.on || V.mode === 'walk') return false;
    const h = pickAt(e); if (!h) return false;
    const el = E.get(h.id); if (!el || !AL.STO_SLOTS || !AL.STO_SLOTS[el.ptype] || !editable(el) || !E.rackSlot) return false;
    const r = AL.stoSlots(el); if (!r || !r.list.length) return false;
    const a = (el.rot || 0) * D2R, dx = h.point.x - (el.x + el.w / 2) / 100, dz = h.point.z - (el.y + el.h / 2) / 100;
    const lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a), y = h.point.y - AL.planA(el) / 100 - lvY(el);
    let best = null, bd = 1e9;
    r.list.forEach(function (q) { const d = Math.hypot(q.x - lx, (q.y - y) * 0.8, q.z - lz); if (d < bd) { bd = d; best = q; } });
    if (!best || bd > 1.6) return false;
    E.select([el.id]); E.rackSlot(el, best.k);
    return true;
  }
  function onWheel(e) {
    if (!V.on) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 32 : 1, dy = e.deltaY * k;
    if (V.mode === 'walk') walkTo(wk.x + Math.sin(wk.yaw) * -dy * 0.004, wk.z - Math.cos(wk.yaw) * -dy * 0.004);
    else {
      const before = floorAt(e, 0), r0 = st.r;
      st.r = Math.max(2, Math.min(800, st.r * Math.exp(dy * 0.0012)));
      if (before) { const t = 1 - st.r / r0; st.tx += (before.x - st.tx) * t; st.tz += (before.z - st.tz) * t; }
    }
    dirty = true;
  }
  function onDbl(e) {
    if (V.mode === 'walk') { goTo(e); return; }
    if (rackDbl(e)) return;
    const p = floorAt(e, 0); if (p) { st.tx = p.x; st.tz = p.z; st.r = Math.max(4, st.r * 0.6); dirty = true; }
  }
  const KEYS = { ArrowUp: 'f', ArrowDown: 'b', ArrowLeft: 'tl', ArrowRight: 'tr', z: 'f', w: 'f', s: 'b', q: 'sl', a: 'sl', d: 'sr', e: 'sr' };
  function onKey(e) {
    if (!V.on || !document.body.classList.contains('in-editor') || document.querySelector('.modal-wrap')) return;
    const tg = e.target, tag = (tg.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || tg.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Shift') { held.add('Shift'); return; }
    if (k === 'Escape' && V.mode === 'walk') { e.preventDefault(); e.stopPropagation(); V.open('3d'); return; }
    if (k === 'Escape' || k === 'Delete' || k === 'Backspace') { setTimeout(selShow, 0); return; }
    let a = KEYS[k];
    if (V.mode !== 'walk' && (k === 'ArrowLeft' || k === 'ArrowRight')) a = k === 'ArrowLeft' ? 'sl' : 'sr';
    if (V.mode !== 'walk' && (k === 'q' || k === 'a' || k === 'd' || k === 'e')) a = null;
    if (a) { e.preventDefault(); e.stopPropagation(); held.add(a); dirty = true; return; }
    if (k === '+' || k === '=') { e.preventDefault(); e.stopPropagation(); zoom(0.8); return; }
    if (k === '-') { e.preventDefault(); e.stopPropagation(); zoom(1.25); return; }
    if (k === 'r' && V.mode !== 'walk') {
      e.preventDefault(); e.stopPropagation();
      const sel = Array.from(E.sel).map(E.get).filter(function (x) { return x && x.kind === 'plan' && !x.locked; });
      if (sel.length && !E.readonly) { E.pushHist(); sel.forEach(function (x) { x.rot = (((x.rot || 0) + (e.shiftKey ? -15 : 15)) % 360 + 360) % 360; }); E.changed(); E.renderProps(); }
      return;
    }
    if (k.length === 1 && /[a-z]/.test(k)) { e.stopPropagation(); }
  }
  function onKeyUp(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Shift') held.delete('Shift');
    let a = KEYS[k];
    if (V.mode !== 'walk' && (k === 'ArrowLeft' || k === 'ArrowRight')) a = k === 'ArrowLeft' ? 'sl' : 'sr';
    if (a) held.delete(a);
  }
  function zoom(f) { if (V.mode === 'walk') return; st.r = Math.max(2, Math.min(800, st.r * f)); dirty = true; }

  /* ---------- Commandes à l'écran : déplacement, rotation, recentrage, zoom ; options ---------- */
  function padHTML() {
    const b = function (k, ui, t, rot) { return '<button type="button" data-k="' + k + '" title="' + t + '" aria-label="' + t + '">' + AL.ui(ui, 18).replace('<svg', rot ? '<svg style="transform:rotate(' + rot + 'deg)"' : '<svg') + '</button>'; };
    return b('tl', 'rotL', 'Tourner à gauche') + b('f', 'chevUp', 'Avancer') + b('tr', 'rotR', 'Tourner à droite') +
      b('sl', 'chevronLeft', 'Aller à gauche') + b('c', 'crosshair', 'Recentrer') + b('sr', 'chevRight', 'Aller à droite') +
      b('zo', 'minus', 'Éloigner') + b('b', 'chevDown', 'Reculer') + b('zi', 'plus', 'Rapprocher');
  }
  function optsHTML() {
    const b = function (k, ui, t) { return '<button type="button" data-o="' + k + '" title="' + t + '" aria-label="' + t + '">' + AL.ui(ui, 18) + '</button>'; };
    return b('undo', 'undo', 'Annuler (Ctrl+Z)') + b('redo', 'redo', 'Rétablir (Ctrl+Y)') + '<span class="v3sep"></span>' +
      b('maq', 'maquette', 'Rendu maquette') + b('cut', 'cutWall', 'Murs coupés') + b('iso', 'iso', 'Vue isométrique') + '<span class="v3sep"></span>' +
      b('sol', 'room', 'Sol') + b('xray', 'xray', 'Murs transparents') + b('labels', 'tag', 'Noms des objets') + b('shadows', 'sun', 'Ombres') + b('mini', 'mapMini', 'Plan de situation') +
      b('top', 'view2d', 'Vue de dessus') + b('shot', 'camera', 'Enregistrer l’image (PNG)');
  }
  function updOpts() {
    if (!opts) return;
    opts.querySelectorAll('[data-o]').forEach(function (x) { const k = x.dataset.o; if (k === 'mini') x.classList.toggle('on', miniOn()); else if (op[k] != null) x.classList.toggle('on', !!op[k]); });
    if (mini) mini.hidden = !miniOn();
    pad.classList.toggle('walk', V.mode === 'walk');
    const t = V.mode === 'walk' ? { tl: 'Tourner à gauche', tr: 'Tourner à droite', sl: 'Pas de côté à gauche', sr: 'Pas de côté à droite', zi: 'Regarder vers le haut', zo: 'Regarder vers le bas', c: 'Revenir au point de départ' } : { tl: 'Tourner à gauche', tr: 'Tourner à droite', sl: 'Aller à gauche', sr: 'Aller à droite', zi: 'Rapprocher', zo: 'Éloigner', c: 'Recentrer' };
    Object.keys(t).forEach(function (k) { const x = pad.querySelector('[data-k="' + k + '"]'); if (x) { x.title = t[k]; x.setAttribute('aria-label', t[k]); } });
  }
  function padKey(k) { return V.mode === 'walk' ? ({ zi: 'lu', zo: 'ld' })[k] || k : k; }
  function shot() {
    placeCam(); draw();
    const a = document.createElement('a');
    a.download = ((E.board && E.board.name) || 'plan').replace(/[\\/:*?"<>|]+/g, '-') + (V.mode === 'walk' ? ' – visite' : ' – vue 3D') + '.png';
    a.href = canvas.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  }
  /* ---------- Sol en 3D : revêtement de la pièce sélectionnée, sinon du sol extérieur ---------- */
  const SOL_EXT = ['enrobe', 'beton', 'paves', 'gravier', 'herbe'];
  let solM = null;
  function solCible() { const el = E.sel.size === 1 ? E.get(Array.from(E.sel)[0]) : null; return el && el.type === 'widget' && el.kind === 'plan' && el.ptype === 'sol' ? el : null; }
  function solMenu(on, btn) {
    if (!solM) {
      solM = document.createElement('div'); solM.className = 'v3sol'; solM.hidden = true; wrap.appendChild(solM);
      solM.addEventListener('click', function (e) {
        const q = e.target.closest('[data-rev]'); if (!q) return;
        if (E.readonly || E.guest) { solMenu(false); return; }
        const el = solCible(), k = q.dataset.rev;
        E.pushHist();
        if (el) el.rev = k; else E.board.sol3d = k;
        E.changed(); E.renderProps(); solMenu(true);
      });
    }
    solM.hidden = !on;
    const ob = opts && opts.querySelector('[data-o="sol"]'); if (ob) ob.classList.toggle('on', !!on);
    if (!on) return;
    const el = solCible(), list = el ? AL.REV_SOL : SOL_EXT, cur = el ? (el.rev || 'beton') : (E.board.sol3d || 'enrobe');
    solM.innerHTML = '<div class="v3sol-t">' + (el ? 'Sol de « ' + R.esc(el.name || 'la pièce') + ' »' : 'Sol extérieur') + '</div><div class="v3sol-l">' +
      list.map(function (k) { return '<button type="button" data-rev="' + k + '" class="' + (k === cur ? 'on' : '') + '"><i style="background:' + AL.REV[k][1] + '"></i>' + R.esc(AL.REV[k][0]) + '</button>'; }).join('') + '</div>';
  }
  V.solMenu = function (on) { solMenu(!!on); };
  function onOpt(e) {
    const b = e.target.closest('[data-o]'); if (!b) return;
    const k = b.dataset.o;
    if (k === 'undo') E.undo(); else if (k === 'redo') E.redo();
    else if (k === 'shot') shot();
    else if (k === 'top') { if (V.mode === 'walk') V.open('3d'); st.ph = 0.06; st.th = 0; dirty = true; }
    else if (k === 'maq') { op.maq = !op.maq; applyLook(); }
    else if (k === 'cut') { op.cut = !op.cut; buildWalls(); applyCut(); dirty = true; }
    else if (k === 'iso') { op.iso = !op.iso; if (V.mode === 'walk') V.open('3d'); if (op.iso) { st.th = -Math.PI / 4; st.ph = 0.955; } dirty = true; }
    else if (k === 'mini') { if (V.mode === 'walk') op.mini = !op.mini; else op.miniO = !op.miniO; dirty = true; }
    else if (k === 'sol') { solMenu(!(solM && !solM.hidden), b); return; }
    else {
      op[k] = !op[k];
      if (k === 'xray') applyXray();
      if (k === 'shadows') { renderer.shadowMap.enabled = op.shadows; MATS.forEach(function (m) { m.needsUpdate = true; }); }
      if (k === 'labels') V.sync();
      dirty = true;
    }
    updOpts();
  }

  /* ---------- Mise en place ---------- */
  function init() {
    if (ok != null) return ok;
    stage = document.getElementById('al-stage');
    try {
      wrap = document.createElement('div'); wrap.className = 'v3wrap'; wrap.hidden = true;
      wrap.innerHTML = '<canvas class="v3cv" tabindex="0" aria-label="Vue 3D du plan"></canvas><div class="v3pad" role="toolbar" aria-label="Déplacement dans la vue 3D">' + padHTML() + '</div>' +
        '<div class="v3opts" role="toolbar" aria-label="Options de la vue 3D">' + optsHTML() + '</div><canvas class="v3mini" width="220" height="150" hidden></canvas>';
      stage.insertBefore(wrap, document.getElementById('al-toolbar'));
      canvas = wrap.querySelector('.v3cv'); pad = wrap.querySelector('.v3pad'); opts = wrap.querySelector('.v3opts'); mini = wrap.querySelector('.v3mini'); miniCtx = mini.getContext('2d');
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, logarithmicDepthBuffer: LITE, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
      scene = new THREE.Scene();
      const bg = document.createElement('canvas'); bg.width = 2; bg.height = 256; const bx = bg.getContext('2d'), gr = bx.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#BFD9F2'); gr.addColorStop(0.55, '#E4EEF7'); gr.addColorStop(1, '#F4F6F8'); bx.fillStyle = gr; bx.fillRect(0, 0, 2, 256);
      const bt = new THREE.CanvasTexture(bg); bt.colorSpace = THREE.SRGBColorSpace; scene.background = bt; skyBg = bt;
      const sg = document.createElement('canvas'); sg.width = 2; sg.height = 256; const sx = sg.getContext('2d'), sgr = sx.createLinearGradient(0, 0, 0, 256);
      sgr.addColorStop(0, '#FFFFFF'); sgr.addColorStop(0.6, '#EEF1F5'); sgr.addColorStop(1, '#DCE2E9'); sx.fillStyle = sgr; sx.fillRect(0, 0, 2, 256);
      studioBg = new THREE.CanvasTexture(sg); studioBg.colorSpace = THREE.SRGBColorSpace;
      ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
      camera = new THREE.PerspectiveCamera(48, 1, 0.05, 2000);
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new THREE.RoomEnvironment(renderer), 0.04).texture;
      if (WEB) AL.asset3d('ciel.hdr').then(function (buf) {
        const u = URL.createObjectURL(new Blob([buf]));
        new THREE.RGBELoader().load(u, function (t) { URL.revokeObjectURL(u); t.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pm.fromEquirectangular(t).texture; skyBg = t; if (!op.maq) scene.background = t; dirty = true; }, undefined, function () { URL.revokeObjectURL(u); });
      }, function () { });
      /* plein jour : ciel légèrement bleu, soleil chaud ; ombres 4 fois plus fines sur ordinateur */
      hemi = new THREE.HemisphereLight(0xDCE8FF, 0x9C9583, 0.32); scene.add(hemi);
      const SH = LITE || renderer.capabilities.maxTextureSize < 4096 ? 2048 : 4096;
      sun = new THREE.DirectionalLight(0xFFE4C2, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(SH, SH); sun.shadow.bias = -0.0003; sun.shadow.normalBias = SH > 2048 ? 0.02 : 0.03;
      scene.fog = new THREE.Fog(0xDCE4EC, 400, 2000);
      postInit();
      scene.add(sun); scene.add(sun.target);
      world = new THREE.Group(); scene.add(world);
      canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('pointerleave', function () { aimAt(null); });
      canvas.addEventListener('wheel', onWheel, { passive: false }); canvas.addEventListener('dblclick', onDbl); canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      canvas.addEventListener('dragover', function (e) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
      canvas.addEventListener('drop', function (e) {
        e.preventDefault(); const t = e.dataTransfer.getData('text/plain') || '', m = /^al:([a-z]+):(.+)$/.exec(t); if (!m) return;
        const p = floorAt(e, 0); E.placeLib({ kind: m[1], key: m[2] }, p ? { x: p.x * 100, y: p.z * 100 } : null);
      });
      document.addEventListener('keydown', onKey, true); document.addEventListener('keyup', onKeyUp, true);
      window.addEventListener('blur', function () { held.clear(); });
      pad.addEventListener('pointerdown', function (e) {
        const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault();
        const k = b.dataset.k;
        if (k === 'c') { if (V.mode === 'walk') { wk.set = false; startWalk(); } else frame(); return; }
        const a = padKey(k); held.add(a); dirty = true;
        const up = function () { held.delete(a); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
        window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      opts.addEventListener('click', onOpt);
      mini.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        const r = mini.getBoundingClientRect(), w = mini.width, h = mini.height, sx = w / r.width, sy = h / r.height, bw = bnd.x1 - bnd.x0 || 1, bh = bnd.z1 - bnd.z0 || 1, k = Math.min((w - 16) / bw, (h - 16) / bh), ox = (w - bw * k) / 2 - bnd.x0 * k, oz = (h - bh * k) / 2 - bnd.z0 * k;
        const x = ((e.clientX - r.left) * sx - ox) / k, z = ((e.clientY - r.top) * sy - oz) / k;
        /* point rouge : posé à l'étage affiché s'il a un plancher à cet endroit (1,50 m près), sinon au rez-de-chaussée */
        if (V.mode === 'walk') poseA(x, z, nivA(), 1.5); else { st.tx = x; st.tz = z; }
        dirty = true;
      });
      if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(stage);
      ok = true;
    } catch (err) {
      if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
      ok = false;
    }
    return ok;
  }
  function resize() {
    if (!renderer || !V.on) return;
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 64 : 48; camera.updateProjectionMatrix();
    if (comp) { comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(w, h); }
    dirty = true;
  }
  /* ---------- Rendu réaliste : ombres de contact (occlusion ambiante) et bords lissés ---------- */
  let comp = null, rpass = null, hbao = null, hemi = null;
  function postInit() {
    if (LITE || !THREE.EffectComposer || !THREE.HBAOPass || !renderer.capabilities.isWebGL2) return;
    try {
      const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
      comp = new THREE.EffectComposer(renderer, rt);
      comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(w, h);
      rpass = new THREE.RenderPass(scene, camera); comp.addPass(rpass);
      hbao = new THREE.HBAOPass(scene, camera, w, h);
      hbao.updateHbaoMaterial({ radius: 0.9, distanceExponent: 1.4, bias: 0.012, samples: 16 });
      hbao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 4, samples: 16 });
      /* étiquettes, verres, fantômes et poignées n'assombrissent rien */
      const ov = hbao.overrideVisibility.bind(hbao);
      hbao.overrideVisibility = function () {
        ov();
        scene.traverse(function (o) {
          if (o.isSprite || o.userData.noAO) { o.visible = false; return; }
          const m = o.material; if (m && !Array.isArray(m) && m.transparent && m.opacity < 0.7) o.visible = false;
        });
      };
      comp.addPass(hbao); comp.addPass(new THREE.OutputPass());
    } catch (err) { comp = null; }
  }
  function draw() {
    const c = cam();
    if (comp && op.shadows) {
      if (rpass.camera !== c) {
        rpass.camera = c; hbao.camera = c;
        hbao.hbaoMaterial.defines.PERSPECTIVE_CAMERA = c.isPerspectiveCamera ? 1 : 0; hbao.hbaoMaterial.needsUpdate = true;
        if (hbao.pdMaterial.defines) { hbao.pdMaterial.defines.PERSPECTIVE_CAMERA = c.isPerspectiveCamera ? 1 : 0; hbao.pdMaterial.needsUpdate = true; }
      }
      comp.render();
    } else renderer.render(scene, c);
  }
  function clearAll() {
    objs.forEach(function (o) { world.remove(o.g); freeGroup(o.g); }); objs.clear();
    wallSig = null; flowSig = null; envSig = null; envKey = null; miniImg = null;
  }
  V.lastWalk = function () { return wk.set ? { x: wk.x, z: wk.z, yaw: wk.yaw, board: wk.board } : null; };
  V.open = function (mode, start) {
    if (!E.board || !AL.TOOLS[E.board.tool] || !AL.TOOLS[E.board.tool].metric) return;
    if (!init()) { AL.toast('La vue 3D n’est pas disponible sur ce navigateur'); E.markVmode('2d'); return; }
    if (E.tool !== 'select') E.setTool('select');
    V.on = true; V.mode = mode === 'walk' ? 'walk' : '3d';
    stage.classList.add('v3'); stage.classList.toggle('v3-walk', V.mode === 'walk');
    wrap.hidden = false;
    if (boardId !== E.board.id) { clearAll(); boardId = E.board.id; wk.set = false; op.maq = E.board.pst === 'archi'; op.cut = false; op.labels = !op.maq; scene.background = op.maq ? studioBg : skyBg; renderer.toneMappingExposure = op.maq ? 1.08 : 1.0; V.sync(); frame(); }
    else V.sync();
    if (V.mode === 'walk' && start && isFinite(start.x) && isFinite(start.z)) {
      const n = start.n | 0, p = placeNiv(start.x, start.z, n) || placeNiv(start.x, start.z, 0) || [start.x, start.z, 0]; wk.y = p[2];
      let x = p[0], z = p[1], yaw = isFinite(start.yaw) ? start.yaw : 0;
      if (Array.isArray(start.cands)) {
        /* pièce : depuis le coin le plus dégagé, regard vers le centre */
        let best = -1;
        start.cands.forEach(function (c) {
          if (!c || !isFinite(c[0]) || !isFinite(c[1]) || surNiv(c[0], c[1], n) == null) return;
          const L = rayLen(c[0], c[1], c[2], Math.max(1, c[3]));
          if (L > best + 0.01) { best = L; x = c[0]; z = c[1]; yaw = c[2]; }
        });
      }
      wk.x = x; wk.z = z; wk.ye = wk.y; wk.yaw = yaw; wk.pitch = -0.04; wk.set = true; wk.board = boardId; wk.goal = null; wk.path = null; wk.sig = start.sig || '';
    }
    if (V.mode === 'walk') { startWalk(); if (E.visitAdopt) E.visitAdopt(wk); if (!wk.sig && E.visitSig) wk.sig = E.visitSig(); } else { wk.goal = null; if (aim) aim.visible = false; }
    resize(); updOpts(); E.markVmode(V.mode); E.renderProps();
    dirty = true; last = 0;
    if (!raf) raf = requestAnimationFrame(loop);
    canvas.focus({ preventScroll: true });
  };
  V.close = function () {
    if (!V.on) return;
    V.on = false; held.clear(); drag = null; ptrs.clear(); if (solM) solMenu(false);
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    stage.classList.remove('v3', 'v3-walk'); wrap.hidden = true;
    E.markVmode('2d'); E.renderProps(); E.queueRender();
  };
  V.center = function () {
    if (V.mode === 'walk') return { x: Math.round((wk.x + Math.sin(wk.yaw) * 2.5) * 100), y: Math.round((wk.z - Math.cos(wk.yaw) * 2.5) * 100) };
    return { x: Math.round(st.tx * 100), y: Math.round(st.tz * 100) };
  };
  V.focus = function (id) {
    const el = E.get(id); if (!el) return;
    if (V.mode === 'walk') V.open('3d');
    st.tx = (el.x + el.w / 2) / 100; st.tz = (el.y + el.h / 2) / 100; st.r = Math.max(9, Math.max(el.w, el.h) / 100 * 3); st.ph = Math.max(st.ph, 0.75); selShow(); dirty = true;
  };
  /* point de l'écran (pixels) d'une position 3D, pour les poignées et les objets */
  function scr(v) { placeCam(); const r = canvas.getBoundingClientRect(), q = v.clone().project(cam()); return [Math.round(r.left + (q.x + 1) / 2 * r.width), Math.round(r.top + (1 - q.y) / 2 * r.height)]; }
  V.state = function () {
    const h = {}; if (gz) gz.children.forEach(function (m) { h[m.userData.k] = scr(m.position); });
    let tr = 0, rp = 0; objs.forEach(function (o, id) { const el = E.get(id); if (el && el.ptype === 'sol' && (el.lv | 0) > 0) tr += tremies(el).length; o.g.traverse(function (c) { if (c.isInstancedMesh && c.userData.rkpal) rp += c.count; }); });
    return { mode: V.mode, cam: Object.assign({}, st), walk: Object.assign({}, wk), objects: objs.size, solids: solids.length, walls: wallsG ? wallsG.children.length : 0, sel: selId, handles: h, ao: !!(comp && op.shadows), tremies: tr, lite: LITE, rkpal: rp };
  };
  /* matières portées par chaque objet, dans l'ordre du plan (contrôle) */
  V.couleurs = function () { return (E.board.elements || []).map(function (e) { const o = objs.get(e.id), t = []; if (o) o.g.traverse(function (m) { if (m.isMesh && !m.userData.label) (Array.isArray(m.material) ? m.material : [m.material]).forEach(function (x) { t.push(x.color.getHexString() + (x.map ? x.map.isCanvasTexture ? 'P' : 'T' : '')); }); }); return t.join(); }); };
  /* murs percés par une porte ou une fenêtre d'étage (contrôle) */
  V.percees = function () { let n = 0; world.traverse(function (o) { if (o.userData.wall && o.userData.percees) n++; }); return n; };
  V.screenOf = function (id) { const g = gOf(id); if (!g) return null; const b = new THREE.Box3().setFromObject(g); return b.isEmpty() ? null : scr(b.getCenter(new THREE.Vector3())); };
})(window.AL);
