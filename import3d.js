/* Atelier BMH — Mes modèles 3D : import de fichiers GLB, glTF, OBJ (+ MTL), STL ou ZIP
   Le modèle est ramené à ses dimensions réelles, converti en GLB, et sa vue de dessus et sa
   vignette sont calculées à partir du modèle lui-même. Les fichiers restent sur l'appareil (IndexedDB). */
(function () {
  'use strict';
  const AL = window.AL;

  /* ---------- Chargement du moteur 3D à la demande ---------- */
  let three = null;
  AL.need3D = function () {
    if (window.THREE) return Promise.resolve();
    if (three) return three;
    const me = document.querySelector('script[src*="app.js"]'), src = me ? me.getAttribute('src') : 'js/app.js', base = src.replace(/app\.js(\?.*)?$/, ''), ver = (src.match(/\?[^#]*$/) || [''])[0];
    three = new Promise(function (ok, ko) { const s = document.createElement('script'); s.src = base + 'three.min.js' + ver; s.async = true; s.onload = ok; s.onerror = function () { three = null; ko(new Error('3d')); }; document.head.appendChild(s); });
    return three;
  };

  /* ---------- Rangement local : métadonnées et fichiers séparés ---------- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, ko) {
      if (!window.indexedDB) { ko(new Error('idb')); return; }
      const r = indexedDB.open('atelier-libax-3d', 1);
      r.onupgradeneeded = function () { const d = r.result; if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' }); if (!d.objectStoreNames.contains('data')) d.createObjectStore('data', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { dbp = null; ko(r.error); };
    });
    return dbp;
  }
  function tx(st, mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, ko) { const t = d.transaction(st, mode), res = fn(t); t.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; t.onerror = function () { ko(t.error); }; t.onabort = function () { ko(t.error); }; });
    });
  }
  const M = AL.mod3d = { cache: [] };
  M.refresh = function () {
    return tx(['meta'], 'readonly', function (t) { return t.objectStore('meta').getAll(); }).then(function (l) { M.cache = (l || []).sort(function (a, b) { return (b.date || 0) - (a.date || 0); }); return M.cache; }, function () { return M.cache; });
  };
  M.get = function (id) { return tx(['data'], 'readonly', function (t) { return t.objectStore('data').get(id); }).then(function (r) { return r && r.glb; }); };
  M.find = function (id) { return M.cache.find(function (m) { return m.id === id; }); };
  M.remove = function (id) { return tx(['meta', 'data'], 'readwrite', function (t) { t.objectStore('meta').delete(id); t.objectStore('data').delete(id); }).then(M.refresh); };

  /* ---------- Lecture des fichiers ---------- */
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', bmp: 'image/bmp', gif: 'image/gif', bin: 'application/octet-stream' };
  const ext = function (n) { return (n.split('.').pop() || '').toLowerCase(); };
  const baseName = function (n) { return n.split(/[\\/]/).pop().toLowerCase(); };
  /* Limites : 200 Mo par import, 400 Mo une fois le ZIP décompressé */
  const MAXIN = 200 * 1048576, MAXZ = 400 * 1048576;
  /* Taille décompressée annoncée par le répertoire central du ZIP (lue avant de décompresser) */
  function zipSize(buf) {
    const v = new DataView(buf); let e = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65558); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) return Infinity;
    let n = v.getUint16(e + 10, true), o = v.getUint32(e + 16, true), tot = 0;
    while (n-- > 0) {
      if (o + 46 > buf.byteLength || v.getUint32(o, true) !== 0x02014b50) return Infinity;
      const u = v.getUint32(o + 24, true); if (u === 0xFFFFFFFF) return Infinity;
      tot += u; o += 46 + v.getUint16(o + 28, true) + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
    }
    return tot;
  }
  function readAll(files) {
    files = Array.from(files);
    if (files.reduce(function (t, f) { return t + (f.size || 0); }, 0) > MAXIN) return Promise.reject(new Error('lourd'));
    return Promise.all(files.map(function (f) { return f.arrayBuffer().then(function (b) { return { name: f.name, buf: b }; }); })).then(function (list) {
      const out = [];
      list.forEach(function (f) {
        if (ext(f.name) === 'zip') {
          if (zipSize(f.buf) > MAXZ) throw new Error('lourd');
          const z = THREE.unzipSync(new Uint8Array(f.buf));
          Object.keys(z).forEach(function (p) { const u = z[p]; if (!u.length || /(^|\/)(__MACOSX|\.)/.test(p)) return; out.push({ name: p, buf: u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) }); });
        } else out.push(f);
      });
      return out;
    });
  }
  function parse(files) {
    const pick = function (e) { return files.find(function (f) { return ext(f.name) === e; }); };
    const main = pick('glb') || pick('gltf') || pick('obj') || pick('stl');
    if (!main) return Promise.reject(new Error('format'));
    const urls = {}, made = [];
    files.forEach(function (f) { const u = URL.createObjectURL(new Blob([f.buf], { type: MIME[ext(f.name)] || 'application/octet-stream' })); urls[baseName(f.name)] = u; made.push(u); });
    const mgr = new THREE.LoadingManager();
    mgr.setURLModifier(function (u) { if (/^(blob|data):/.test(u)) return u; let q = u.split(/[?#]/)[0]; try { q = decodeURIComponent(q); } catch (e) { /* nom gardé tel quel */ } const b = q.split(/[\\/]/).pop().toLowerCase(); return urls[b] || 'data:,'; });
    const done = function (v) { setTimeout(function () { made.forEach(function (u) { URL.revokeObjectURL(u); }); }, 3000); return v; };
    const fmt = ext(main.name);
    let p;
    if (fmt === 'glb' || fmt === 'gltf') {
      p = new Promise(function (ok, ko) { new THREE.GLTFLoader(mgr).parse(fmt === 'glb' ? main.buf : new TextDecoder().decode(main.buf), '', function (g) { ok(g.scene); }, ko); });
    } else if (fmt === 'obj') {
      const txt = new TextDecoder().decode(main.buf), mtl = pick('mtl');
      p = new Promise(function (ok) {
        const l = new THREE.OBJLoader(mgr);
        if (mtl) { const mc = new THREE.MTLLoader(mgr).parse(new TextDecoder().decode(mtl.buf), ''); mc.preload(); l.setMaterials(mc); }
        const o = l.parse(txt); let fin = false;
        const go = function () { if (!fin) { fin = true; ok(o); } };
        mgr.onLoad = go; setTimeout(go, mtl ? 4000 : 0);
      });
    } else {
      const g = new THREE.STLLoader().parse(main.buf);
      if (!g.attributes.normal) g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: g.hasColors ? 0xFFFFFF : 0x9AA3AD, vertexColors: !!g.hasColors, metalness: 0.35, roughness: 0.5 }));
      m.rotation.x = -Math.PI / 2;
      const o = new THREE.Group(); o.add(m); p = Promise.resolve(o);
    }
    return p.then(function (o) { return done({ obj: o, fmt: fmt, name: main.name.split(/[\\/]/).pop().replace(/\.[^.]+$/, '') }); }, function (e) { done(); throw e; });
  }
  /* unités : les fichiers CAO (STL) sont souvent en millimètres, les OBJ parfois en centimètres */
  function normalize(r) {
    const root = new THREE.Group(); root.add(r.obj); root.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(root), s = box.getSize(new THREE.Vector3()), mx = Math.max(s.x, s.y, s.z), k = 1;
    if (!(mx > 0)) throw new Error('vide');
    if (r.fmt === 'stl' && mx > 20) k = 0.001; else if (r.fmt === 'obj' && mx > 300) k = 0.001; else if (r.fmt === 'obj' && mx > 30) k = 0.01; else if (mx > 500) k = 0.001;
    root.scale.setScalar(k); root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root); const c = box.getCenter(new THREE.Vector3());
    const out = new THREE.Group(); root.position.set(-c.x, -box.min.y, -c.z); out.add(root); out.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(out); s = box.getSize(new THREE.Vector3());
    let tris = 0; out.traverse(function (m) { if (m.isMesh && m.geometry) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    return { obj: out, w: s.x, h: s.y, d: s.z, tris: Math.round(tris) };
  }
  function toGLB(obj) { return new Promise(function (ok, ko) { new THREE.GLTFExporter().parse(obj, ok, ko, { binary: true, maxTextureSize: 2048 }); }); }

  /* ---------- Vignette en perspective et vue de dessus, calculées sur le modèle ---------- */
  let R = null, env = null;
  function shots(obj) {
    if (!R) { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0x000000, 0); env = new THREE.PMREMGenerator(R).fromScene(new THREE.RoomEnvironment(R), 0.04).texture; }
    const sc = new THREE.Scene(); sc.environment = env; sc.add(obj);
    const dl = new THREE.DirectionalLight(0xFFFFFF, 1.6); dl.position.set(2, 5, 3); sc.add(dl); sc.add(new THREE.HemisphereLight(0xFFFFFF, 0x8899AA, 0.6));
    const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), R0 = s.length() * 2 + 2;
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, R0 * 3), d = new THREE.Vector3(1, 1, 1).normalize();
    cam.position.copy(c).addScaledVector(d, R0); cam.lookAt(c); cam.updateMatrixWorld();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    [box.min.x, box.max.x].forEach(function (x) { [box.min.y, box.max.y].forEach(function (y) { [box.min.z, box.max.z].forEach(function (z) { const q = new THREE.Vector3(x, y, z).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }); }); });
    const m = Math.max(x1 - x0, y1 - y0) * 0.54, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    cam.left = mx - m; cam.right = mx + m; cam.top = my + m; cam.bottom = my - m; cam.updateProjectionMatrix();
    R.setSize(128, 128); R.render(sc, cam); const iso = R.domElement.toDataURL('image/webp', 0.82);
    const k = 220 / Math.max(s.x, s.z, 1e-3), W = Math.max(8, Math.round(s.x * k)), H = Math.max(8, Math.round(s.z * k));
    const tc = new THREE.OrthographicCamera(-s.x / 2, s.x / 2, s.z / 2, -s.z / 2, 0.01, s.y * 4 + 10);
    tc.position.set(c.x, box.max.y + 2, c.z); tc.up.set(0, 0, -1); tc.lookAt(c.x, 0, c.z); tc.updateProjectionMatrix(); dl.position.set(1, 6, 2);
    R.setSize(W, H); R.render(sc, tc); const top = R.domElement.toDataURL('image/webp', 0.78);
    sc.remove(obj);
    return { iso: iso, top: top };
  }

  /* ---------- Import complet ---------- */
  /* libère la mémoire du moteur après chaque modèle (imports en nombre) */
  function jeter(obj) {
    obj.traverse(function (m) {
      if (m.geometry) m.geometry.dispose();
      (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach(function (mt) { Object.keys(mt).forEach(function (k) { if (mt[k] && mt[k].isTexture) mt[k].dispose(); }); mt.dispose(); });
    });
    if (R) R.renderLists.dispose();
  }
  function enregistrer(files) {
    return parse(files).then(function (r) {
      const n = normalize(r), im = shots(n.obj);
      return toGLB(n.obj).then(function (glb) {
        const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const meta = { id: id, name: (r.name || 'Modèle').slice(0, 80), fmt: r.fmt.toUpperCase(), w: Math.max(1, Math.round(n.w * 100)), d: Math.max(1, Math.round(n.d * 100)), h: Math.max(1, Math.round(n.h * 100)), tris: n.tris, iso: im.iso, top: im.top, date: Date.now() };
        jeter(n.obj);
        return tx(['meta', 'data'], 'readwrite', function (t) { t.objectStore('meta').put(meta); t.objectStore('data').put({ id: id, glb: glb }); }).then(function () { return meta; });
      });
    });
  }
  M.importFiles = function (files) {
    return AL.need3D().then(function () { return readAll(files); }).then(enregistrer).then(function (meta) { return M.refresh().then(function () { return meta; }); });
  };

  /* ---------- Import en nombre : un modèle par fichier principal, avec les fichiers qu'il cite ---------- */
  const MAIN = /^(glb|gltf|obj|stl)$/, SIDE = /^(bin|mtl|png|jpe?g|webp)$/;
  const dirOf = function (n) { n = n.replace(/\\/g, '/'); const i = n.lastIndexOf('/'); return i < 0 ? '' : n.slice(0, i + 1); };
  const lire = function (f) { return f.buf ? Promise.resolve(f.buf) : f.file.arrayBuffer().then(function (b) { f.buf = b; return b; }); };
  /* fichiers cités par leur nom : le plus proche (même dossier) d'abord */
  function cites(main, sides, noms) {
    const out = [];
    noms.forEach(function (u) {
      let q = String(u).split(/[?#]/)[0]; try { q = decodeURIComponent(q); } catch (e) { /* nom gardé tel quel */ }
      const b = baseName(q), c = sides.filter(function (f) { return baseName(f.name) === b; });
      const f = c.find(function (x) { return dirOf(x.name) === dirOf(main.name); }) || c[0];
      if (f && out.indexOf(f) < 0) out.push(f);
    });
    return out;
  }
  function lots(list) {
    const mains = list.filter(function (f) { return MAIN.test(ext(f.name)); }), sides = list.filter(function (f) { return SIDE.test(ext(f.name)); });
    return Promise.all(mains.map(function (m) {
      const e = ext(m.name);
      if (e === 'glb' || e === 'stl') return [m];
      return lire(m).then(function (buf) {
        const txt = new TextDecoder().decode(buf);
        if (e === 'gltf') {
          let j = null; try { j = JSON.parse(txt); } catch (er) { /* fichier illisible : signalé à l'import */ }
          const u = j ? (j.buffers || []).concat(j.images || []).map(function (x) { return x && x.uri; }).filter(function (x) { return x && !/^data:/.test(x); }) : [];
          return [m].concat(cites(m, sides, u));
        }
        const ml = (txt.match(/^[ \t]*mtllib[ \t]+(.+?)[ \t]*$/m) || [])[1], mtls = sides.filter(function (f) { return ext(f.name) === 'mtl'; });
        let mtl = ml ? cites(m, mtls, [ml])[0] : null;
        if (!mtl) mtl = cites(m, mtls, [m.name.replace(/\.[^.]+$/, '.mtl')])[0] || (mtls.length === 1 ? mtls[0] : null);
        if (!mtl) return [m];
        return lire(mtl).then(function (mb) {
          const refs = []; new TextDecoder().decode(mb).split(/\r?\n/).forEach(function (l) { const r = l.match(/^[ \t]*(map_\w+|bump|disp|norm|refl)[ \t]+(.+?)[ \t]*$/i); if (r) refs.push(r[2].split(/[ \t]+/).pop()); });
          return [m, mtl].concat(cites(m, sides, refs));
        });
      });
    }));
  }
  function nomDe(lot) { return lot[0].name.split(/[\\/]/).pop().replace(/\.[^.]+$/, ''); }
  function unLot(lot) {
    if (lot.reduce(function (t, f) { return t + (f.size || (f.buf ? f.buf.byteLength : 0)); }, 0) > MAXIN) return Promise.reject(new Error('lourd'));
    return Promise.all(lot.map(function (f) { return lire(f).then(function (b) { return { name: f.name, buf: b }; }); })).then(enregistrer);
  }
  /* files : tous les fichiers choisis ; etape(i, n, nom) est appelé avant chaque modèle ; aucune limite de nombre */
  M.importMany = function (files, etape) {
    files = Array.from(files || []);
    const res = { ok: [], ko: [] }, zips = files.filter(function (f) { return ext(f.name) === 'zip'; });
    const libres = files.filter(function (f) { return ext(f.name) !== 'zip'; }).map(function (f) { return { name: f.name, size: f.size, file: f }; });
    let fait = 0, total = 0;
    const un = function (lot) {
      fait++; if (etape) etape(fait, total, nomDe(lot));
      return unLot(lot).then(function (m) { res.ok.push(m); }, function (e) { res.ko.push({ name: nomDe(lot), k: String(e && e.message || e) }); });
    };
    const suite = function (l) { return l.reduce(function (p, lot) { return p.then(function () { return un(lot); }); }, Promise.resolve()); };
    return AL.need3D().then(function () { return lots(libres); }).then(function (ll) {
      total = ll.length + zips.length;
      return suite(ll);
    }).then(function () {
      return zips.reduce(function (p, z) {
        return p.then(function () {
          return z.arrayBuffer().then(function (buf) {
            if (zipSize(buf) > MAXZ) throw new Error('lourd');
            const u = THREE.unzipSync(new Uint8Array(buf)), list = [];
            Object.keys(u).forEach(function (n) { const a = u[n]; if (!a.length || /(^|\/)(__MACOSX|\.)/.test(n)) return; list.push({ name: n, size: a.byteLength, buf: a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength) }); });
            return lots(list);
          }).then(function (ll) {
            if (!ll.length) { total--; res.ko.push({ name: z.name.replace(/\.zip$/i, ''), k: 'format' }); return; }
            total += ll.length - 1;
            return suite(ll);
          }, function (e) { total--; res.ko.push({ name: z.name.replace(/\.zip$/i, ''), k: String(e && e.message || e) }); });
        });
      }, Promise.resolve());
    }).then(function () { return M.refresh(); }).then(function () { return res; });
  };
  M.refresh();
})();
