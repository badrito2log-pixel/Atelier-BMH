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
  const loaded = {};
  function loadWeb(name, done) {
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
