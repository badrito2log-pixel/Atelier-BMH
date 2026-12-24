/* Polices : polices du site, de Windows / Office et Google Fonts (en ligne) */
(function (AL) {
  'use strict';
  const WIN = ['Arial', 'Arial Black', 'Arial Narrow', 'Aptos', 'Bahnschrift', 'Book Antiqua', 'Bookman Old Style', 'Calibri', 'Calibri Light', 'Cambria', 'Candara', 'Century', 'Century Gothic',
    'Comic Sans MS', 'Consolas', 'Constantia', 'Corbel', 'Courier New', 'Ebrima', 'Franklin Gothic Medium', 'Gabriola', 'Gadugi', 'Garamond', 'Georgia', 'Gill Sans MT', 'Impact', 'Ink Free',
    'Leelawadee UI', 'Lucida Bright', 'Lucida Console', 'Lucida Handwriting', 'Lucida Sans', 'Lucida Sans Unicode', 'Malgun Gothic', 'Microsoft Sans Serif', 'Microsoft YaHei', 'Mistral',
    'Monotype Corsiva', 'MV Boli', 'Nirmala UI', 'OCR A Extended', 'Palatino Linotype', 'Papyrus', 'Perpetua', 'Rockwell', 'Segoe Print', 'Segoe Script', 'Segoe UI', 'Segoe UI Black',
    'Segoe UI Light', 'Segoe UI Semibold', 'Sitka Text', 'Stencil', 'Sylfaen', 'Tahoma', 'Times New Roman', 'Traditional Arabic', 'Trebuchet MS', 'Tw Cen MT', 'Verdana', 'Yu Gothic'];
  const GOOGLE = ['Abril Fatface', 'Amatic SC', 'Amiri', 'Anton', 'Archivo', 'Arvo', 'Barlow', 'Bebas Neue', 'Bitter', 'Cabin', 'Cairo', 'Caveat', 'Cinzel', 'Comfortaa', 'Cormorant Garamond',
    'Crimson Text', 'Dancing Script', 'DM Sans', 'EB Garamond', 'Exo 2', 'Fira Sans', 'IBM Plex Sans', 'Indie Flower', 'Inter', 'JetBrains Mono', 'Josefin Sans', 'Kanit', 'Karla', 'Lato',
    'Libre Baskerville', 'Lobster', 'Lora', 'Manrope', 'Merriweather', 'Montserrat', 'Mulish', 'Noto Kufi Arabic', 'Noto Sans', 'Noto Sans Arabic', 'Noto Serif', 'Nunito', 'Open Sans', 'Oswald',
    'Pacifico', 'Permanent Marker', 'Playfair Display', 'Poppins', 'PT Sans', 'Quicksand', 'Raleway', 'Righteous', 'Roboto', 'Roboto Mono', 'Roboto Slab', 'Rubik', 'Shadows Into Light',
    'Source Code Pro', 'Source Sans 3', 'Space Grotesk', 'Tajawal', 'Teko', 'Titillium Web', 'Ubuntu', 'Work Sans', 'Zilla Slab'];
  /* Polices livrées avec le site (police-*.woff2, licence OFL) : le tableau CV s'affiche et s'exporte pareil partout */
  const LOCAL = { 'Abril Fatface': 'abril-fatface', 'Bebas Neue': 'bebas-neue', 'Cormorant Garamond': 'cormorant-garamond', 'Dancing Script': 'dancing-script', 'DM Sans': 'dm-sans', 'EB Garamond': 'eb-garamond', 'Josefin Sans': 'josefin-sans', 'Lato': 'lato',
    'Libre Baskerville': 'libre-baskerville', 'Montserrat': 'montserrat', 'Nunito': 'nunito', 'Oswald': 'oswald', 'Playfair Display': 'playfair-display', 'Poppins': 'poppins', 'Raleway': 'raleway', 'Work Sans': 'work-sans' };
  const UNE = { 'Abril Fatface': 1, 'Bebas Neue': 1 }, pret = {}, faces = {}, data = {};
  const src = function (n, w) { return (AL.ASSET || '') + 'police-' + LOCAL[n] + '-' + w + '.woff2'; };
  function charge(n) {
    if (pret[n]) return pret[n];
    if (!LOCAL[n] || !window.FontFace) return (pret[n] = new Promise(function (ok) { const t = setTimeout(ok, 6000); loadWeb(n, function () { clearTimeout(t); ok(); }); if (GOOGLE.indexOf(n) < 0) { clearTimeout(t); ok(); } }));
    return (pret[n] = Promise.all((UNE[n] ? ['400'] : ['400', '700']).map(function (w) {
      const f = new FontFace(n, 'url("' + src(n, w) + '") format("woff2")', { weight: UNE[n] ? '400 700' : w });
      return f.load().then(function (x) { document.fonts.add(x); });
    })).then(function () { faces[n] = true; }, function () { pret[n] = null; LOCAL[n] = ''; }));
  }
  /* mêmes polices, écrites dans une image exportée (une image SVG ne voit pas les polices de la page) */
  function incorpore(n) {
    if (data[n] != null) return Promise.resolve(data[n]);
    if (!LOCAL[n]) return Promise.resolve('');
    return Promise.all((UNE[n] ? ['400'] : ['400', '700']).map(function (w) {
      return fetch(src(n, w)).then(function (r) { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(function (a) {
        const u = new Uint8Array(a); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
        return '@font-face{font-family:"' + n + '";font-weight:' + (UNE[n] ? '400 700' : w) + ';src:url(data:font/woff2;base64,' + btoa(t) + ') format("woff2")}';
      });
    })).then(function (l) { return (data[n] = l.join('')); }, function () { return ''; });
  }
  const nomsDe = function (els) { const s = {}; (els || []).forEach(function (e) { if (e.font && LOCAL[e.font]) s[e.font] = 1; }); return Object.keys(s); };
  const loaded = {};
  function loadWeb(name, done) {
    if (name && LOCAL[name] && window.FontFace) { if (faces[name]) return; charge(name).then(function () { if (faces[name]) { if (done) done(); } else loadWeb(name, done); }); return; }
    if (!name || GOOGLE.indexOf(name) < 0 || loaded[name]) return;
    loaded[name] = true;
    const add = function (q, fb) {
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name).replace(/%20/g, '+') + q + '&display=swap';
      l.onload = function () {
        if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('400 16px "' + name + '"'), document.fonts.load('700 16px "' + name + '"')]).then(done, done);
        else if (done) done();
      };
      l.onerror = function () { l.remove(); if (fb) add('', false); };
      document.head.appendChild(l);
    };
    add(':wght@400;700', true);
  }
  AL.FONTS = {
    WIN: WIN, GOOGLE: GOOGLE, loadWeb: loadWeb,
    pretes: function (noms) { return Promise.all(noms.map(charge)); },
    sontPretes: function (noms) { return noms.every(function (n) { return faces[n]; }); },
    css: function (els) { return Promise.all(nomsDe(els).map(incorpore)).then(function (l) { return l.join(''); }); },
    /* style prêt tout de suite, ou null s'il faut encore lire les fichiers */
    cssPret: function (els) { const n = nomsDe(els); return n.every(function (x) { return data[x] != null; }) ? n.map(function (x) { return data[x]; }).join('') : null; },
    options: function (cur) {
      const o = function (n) { return '<option value="' + n.replace(/"/g, '') + '"' + (n === cur ? ' selected' : '') + ' style="font-family:\'' + n.replace(/['"]/g, '') + '\'">' + n + '</option>'; };
      let h = '<option value=""' + (!cur ? ' selected' : '') + '>Police du site</option>';
      h += '<optgroup label="Windows et Office">' + WIN.map(o).join('') + '</optgroup>';
      h += '<optgroup label="Google Fonts (connexion Internet)">' + GOOGLE.map(o).join('') + '</optgroup>';
      if (cur && WIN.indexOf(cur) < 0 && GOOGLE.indexOf(cur) < 0) h = '<option value="' + cur.replace(/"/g, '') + '" selected>' + cur + '</option>' + h;
      return h;
    }
  };
})(window.AL);
