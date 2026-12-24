/* Atelier BMH — modèles de CV : contenus d'exemple, mises en page A4 et catalogue
   Auteur : MOULID HUSSEIN Badri — SNCF Réseau / EIV Bourgogne / Méthodes industrielles
   Chaque modèle est dessiné à partir du contenu (nom, expériences, formations…) : en changeant de modèle, le texte saisi
   est replacé dans la nouvelle mise en page. Page : 794 × 1123 (A4 à 96 points par pouce). */
(function (AL) {
  'use strict';
  const R = AL.R, W = 794, H = 1123;
  const CV = AL.CV = { W: W, H: H };

  /* ---------- Pictogrammes ajoutés ---------- */
  AL.UIP.diplome = '<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.6V16c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6v-4.4M21.5 9.5V15"/>';
  AL.UIP.mallette = '<rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M9 7.5V5.8A1.3 1.3 0 0 1 10.3 4.5h3.4A1.3 1.3 0 0 1 15 5.8v1.7M3 12.5h18M12 11.5v2"/>';
  AL.UIP.cv = '<path d="M6 3h8.5L19 7.5V21H6z"/><circle cx="10.2" cy="9.6" r="1.7"/><path d="M7.9 14.3c.3-1.5 1.1-2.1 2.3-2.1s2 .6 2.3 2.1M8.5 17.6h7"/>';

  /* ---------- Photos d'exemple (visages créés par ordinateur : ces personnes n'existent pas) ----------
     Fichiers cv-photo-<clé>.webp.js, lus à la demande et gardés dans le CV pour que les exports soient complets. */
  const PH = {}, PHP = {}, VIDE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="520" height="650" viewBox="0 0 520 650"><rect width="520" height="650" fill="#DDE3EA"/><circle cx="260" cy="250" r="96" fill="#B4BFCB"/><path d="M60 650c0-150 90-220 200-220s200 70 200 220z" fill="#B4BFCB"/></svg>');
  CV.photo1 = function (k) {
    if (PH[k] || !k) return Promise.resolve(PH[k] || VIDE);
    return PHP[k] || (PHP[k] = AL.asset3d('cv-photo-' + k + '.webp').then(function (b) {
      return new Promise(function (ok, ko) { const f = new FileReader(); f.onload = function () { PH[k] = f.result; ok(f.result); }; f.onerror = ko; f.readAsDataURL(new Blob([b], { type: 'image/webp' })); });
    }).catch(function () { delete PHP[k]; return VIDE; }));
  };
  CV.portrait = function (k) { return PH[k] || VIDE; };
  CV.photoPrete = function (k) { return !!PH[k]; };
  /* CV créés quand la photo n'avait pas pu être lue : la silhouette laisse sa place à la photo d'exemple */
  CV.sansPhoto = function (b) { return b.tool === 'cv' && b.elements.some(function (e) { return e.type === 'image' && e.ph && e.href === VIDE; }); };
  CV.repare = function (b) {
    if (!CV.sansPhoto(b)) return Promise.resolve(false);
    const l = b.elements.filter(function (e) { return e.type === 'image' && e.ph && e.href === VIDE; });
    return Promise.all(l.map(function (e) {
      const p = CV.pages(b).find(function (q) { return e.x + e.w / 2 >= q.x && e.x + e.w / 2 <= q.x + q.w && e.y + e.h / 2 >= q.y && e.y + e.h / 2 <= q.y + q.h; }), D = p && p.data && p.data.D;
      return D && D.ph ? CV.photo1(D.ph).then(function (h) { if (h === VIDE) return false; e.href = h; return true; }) : false;
    })).then(function (r) { return r.some(Boolean); });
  };

  /* ---------- Contenus d'exemple (personnes et entreprises inventées, numéros réservés à la fiction) ---------- */
  const T0 = { profil: 'Profil', contact: 'Contact', exp: 'Expériences', form: 'Formation', comp: 'Compétences', soft: 'Qualités', lang: 'Langues', int: 'Centres d’intérêt' };
  const E = function (poste, ent, dates, pts) { return { poste: poste, ent: ent, dates: dates, pts: pts }; }, F = function (dip, ecole, dates) { return { dip: dip, ecole: ecole, dates: dates }; };
  const N = function (s) { return s.split('|').map(function (q) { const p = q.split(':'); return { t: p[0].trim(), v: p[1] ? +p[1] / 100 : 0.8 }; }); };
  const L = function (s) { return s.split('|').map(function (q) { const p = q.split(':'); return { t: p[0].trim(), n: p[1].trim(), v: +p[2] / 100 }; }); };
  const P = {
    ines: { ph: 'ines', prenom: 'Inès', nom: 'Carpentier', titre: 'Responsable logistique', profil: 'Huit ans de logistique, des équipes de 10 à 35 personnes et des flux internationaux. Mon moteur : la sécurité, les délais et le bien-être au travail.',
      tel: '06 39 98 10 24', mail: 'ines@exemple.fr', ville: '21000 Dijon', web: 'icarpentier.exemple.fr', permis: 'Permis B',
      exp: [E('Responsable logistique', 'Norvalis Distribution, Dijon', '2021 – Aujourd’hui', ['Encadrement de 28 personnes', 'Taux de service porté à 98,5 %']), E('Adjointe d’exploitation', 'Transports Aubrac, Beaune', '2018 – 2021', ['Planification de 40 tournées par jour', '12 % de kilomètres à vide en moins']), E('Gestionnaire de stocks', 'Maison Delorme, Chenôve', '2016 – 2018', ['Inventaires tournants, 6 000 références'])],
      form: [F('Master Management logistique', 'Université de Bourgogne', '2014 – 2016'), F('Licence Transport et logistique', 'IUT de Chalon-sur-Saône', '2013 – 2014')],
      comp: N('Gestion des stocks:92|Tournées:85|WMS et TMS:88|Excel avancé:80|Lean:75'), soft: ['Organisation', 'Écoute', 'Décision'], lang: L('Français:Maternelle:100|Anglais:Courant:85|Espagnol:Intermédiaire:55'), int: ['Randonnée', 'Photographie', 'Cuisine'] },
    karim: { ph: 'karim', prenom: 'Karim', nom: 'Benali', titre: 'Ingénieur méthodes', profil: 'Ingénieur orienté terrain, j’améliore les postes avec celles et ceux qui les occupent : moins de gestes inutiles, plus de qualité.',
      tel: '06 39 98 21 47', mail: 'karim@exemple.fr', ville: '69007 Lyon', web: 'kbenali.exemple.fr', permis: 'Permis B',
      exp: [E('Ingénieur méthodes', 'Hélios Mécanique, Vénissieux', '2020 – Aujourd’hui', ['Implantation d’un îlot de 9 machines', 'Temps de série divisé par trois']), E('Technicien méthodes', 'Ateliers Ravel, Bourgoin', '2017 – 2020', ['Chronométrage et équilibrage de lignes', 'Conception de gabarits']), E('Apprenti ingénieur', 'Groupe Savéo, Saint-Priest', '2014 – 2017', ['Suivi du TRS et des arrêts'])],
      form: [F('Diplôme d’ingénieur, génie industriel', 'Mines de Saint-Étienne', '2014 – 2017'), F('DUT Génie mécanique', 'IUT Lyon 1', '2012 – 2014')],
      comp: N('Lean et SMED:90|Chronométrage:88|SolidWorks:78|AMDEC:82|Ergonomie:74'), soft: ['Rigueur', 'Pédagogie', 'Curiosité'], lang: L('Français:Maternelle:100|Anglais:Professionnel:80|Arabe:Courant:85'), int: ['Course à pied', 'Impression 3D', 'Échecs'] },
    clara: { ph: 'clara', prenom: 'Clara', nom: 'Fontaine', titre: 'Chargée de communication', profil: 'Je raconte les projets avec clarté, du journal interne aux réseaux sociaux. À l’aise en gestion de projet comme en création.',
      tel: '06 39 98 32 60', mail: 'clara@exemple.fr', ville: '44000 Nantes', web: 'clarafontaine.exemple.fr', permis: 'Permis B',
      exp: [E('Chargée de communication', 'Agence Marée Haute, Nantes', '2022 – Aujourd’hui', ['Stratégie éditoriale de 7 clients', 'Audience doublée en un an']), E('Assistante de communication', 'Ville de Rezé', '2020 – 2022', ['Rédaction du magazine municipal', 'Campagne sur le tri des déchets']), E('Stagiaire relations presse', 'Festival Les Docks', '2019', ['Accueil des médias'])],
      form: [F('Master Communication', 'Université de Nantes', '2018 – 2020'), F('Licence Lettres modernes', 'Université d’Angers', '2015 – 2018')],
      comp: N('Rédaction:94|Réseaux sociaux:90|Suite Adobe:82|Événementiel:78|Photo:74'), soft: ['Créativité', 'Aisance orale', 'Autonomie'], lang: L('Français:Maternelle:100|Anglais:Courant:88|Italien:Notions:40'), int: ['Théâtre', 'Céramique', 'Voyages'] },
    mathieu: { ph: 'mathieu', prenom: 'Mathieu', nom: 'Roussel', titre: 'Développeur web', profil: 'Je conçois des applications simples à utiliser et faciles à faire évoluer. J’aime le code lisible et les échanges directs.',
      tel: '06 39 98 43 15', mail: 'mathieu@exemple.fr', ville: '31000 Toulouse', web: 'mroussel.exemple.fr', permis: 'Permis B',
      exp: [E('Développeur principal', 'Pixel et Compagnie, Toulouse', '2021 – Aujourd’hui', ['Portail utilisé par 60 000 personnes', 'Chargement quatre fois plus rapide']), E('Développeur web', 'Studio Garonne, Blagnac', '2018 – 2021', ['Création de 20 sites et intranets', 'Mises en ligne automatisées']), E('Développeur junior', 'Datalys, Montauban', '2017 – 2018', ['Logiciel de facturation'])],
      form: [F('Master Génie logiciel', 'Université de Toulouse', '2015 – 2017'), F('Licence Informatique', 'Université de Pau', '2012 – 2015')],
      comp: N('JavaScript:94|Node.js:88|React:85|SQL:80|Accessibilité:76'), soft: ['Logique', 'Partage', 'Patience'], lang: L('Français:Maternelle:100|Anglais:Courant:90|Allemand:Notions:35'), int: ['Escalade', 'Jeux de société', 'Électronique'] },
    amina: { ph: 'amina', prenom: 'Amina', nom: 'Warsame', titre: 'Infirmière diplômée d’État', profil: 'Infirmière à l’hôpital, attentive au confort des patients, à l’accompagnement des familles et à la bonne entente de l’équipe.',
      tel: '06 39 98 54 72', mail: 'amina@exemple.fr', ville: '35000 Rennes', web: 'awarsame.exemple.fr', permis: 'Permis B',
      exp: [E('Infirmière en chirurgie', 'Clinique des Tilleuls, Rennes', '2021 – Aujourd’hui', ['12 patients par garde', 'Référente hygiène du service']), E('Infirmière aux urgences', 'Hôpital de Vitré', '2018 – 2021', ['Accueil et tri des patients', 'Tutorat de 6 étudiants']), E('Infirmière à domicile', 'Cabinet Bel-Air, Fougères', '2017 – 2018', ['Tournées de soins'])],
      form: [F('Diplôme d’État d’infirmière', 'IFSI de Rennes', '2014 – 2017'), F('Baccalauréat ST2S', 'Lycée Jean-Macé', '2014')],
      comp: N('Soins techniques:92|Dossier patient:86|Hygiène:90|Urgences:88|Tutorat:76'), soft: ['Empathie', 'Sang-froid', 'Discrétion'], lang: L('Français:Courant:95|Somali:Maternelle:100|Anglais:Professionnel:78'), int: ['Bénévolat', 'Lecture', 'Natation'] },
    julien: { ph: 'julien', prenom: 'Julien', nom: 'Mercier', titre: 'Commercial grands comptes', profil: 'Dix ans de vente aux entreprises, de la prospection à la signature. Des chiffres clairs et le goût des relations qui durent.',
      tel: '06 39 98 65 38', mail: 'julien@exemple.fr', ville: '59000 Lille', web: 'jmercier.exemple.fr', permis: 'Permis B',
      exp: [E('Responsable grands comptes', 'Boréal Énergies, Lille', '2019 – Aujourd’hui', ['35 clients, 6 M€ par an', 'Objectifs dépassés quatre ans de suite']), E('Ingénieur commercial', 'Mobilis Équipements, Arras', '2016 – 2019', ['48 nouveaux comptes ouverts', 'Réponses aux appels d’offres']), E('Conseiller de vente', 'Comptoir du Nord, Lens', '2014 – 2016', ['Accueil et fidélisation'])],
      form: [F('Master Négociation', 'IAE de Lille', '2012 – 2014'), F('BTS Relation client', 'Lycée Gambetta, Arras', '2010 – 2012')],
      comp: N('Négociation:95|Prospection:88|CRM:82|Appels d’offres:80|Présentation:90'), soft: ['Ténacité', 'Écoute', 'Résultat'], lang: L('Français:Maternelle:100|Anglais:Courant:86|Néerlandais:Intermédiaire:55'), int: ['Voile', 'Rugby', 'Œnologie'] },
    lea: { ph: 'lea', prenom: 'Léa', nom: 'Morel', titre: 'Étudiante en gestion', profil: 'En deuxième année de BUT, je cherche une alternance d’un an en ressources humaines. Curieuse, organisée, j’apprends vite.',
      tel: '06 39 98 76 09', mail: 'lea@exemple.fr', ville: '34000 Montpellier', web: 'lmorel.exemple.fr', permis: 'Permis B',
      exp: [E('Vendeuse étudiante', 'Librairie des Arcades', '2024 – Aujourd’hui', ['Conseil, caisse et mise en rayon', 'Rencontres d’auteurs']), E('Stage en gestion', 'Garage Lunel Auto', '2024', ['Suivi des factures', 'Tableau de bord Excel']), E('Animatrice de loisirs', 'Ville de Sète', '2022 – 2023', ['Groupes de 8 à 12 enfants'])],
      form: [F('BUT Gestion des entreprises', 'IUT de Montpellier', '2023 – Aujourd’hui'), F('Baccalauréat, mention bien', 'Lycée Joffre', '2023')],
      comp: N('Pack Office:88|Comptabilité:70|Accueil:90|Classement:80|Rédaction:78'), soft: ['Dynamisme', 'Ponctualité', 'Contact'], lang: L('Français:Maternelle:100|Anglais:Bon niveau:72|Espagnol:Intermédiaire:58'), int: ['Danse', 'Bénévolat', 'Pâtisserie'] },
    thomas: { ph: 'thomas', prenom: 'Thomas', nom: 'Nguyen', titre: 'Comptable', profil: 'Sept ans en cabinet puis en entreprise : des dossiers clairs, à l’heure et prêts pour le contrôle. Je vise la clôture des comptes.',
      tel: '06 39 98 87 51', mail: 'thomas@exemple.fr', ville: '67000 Strasbourg', web: 'tnguyen.exemple.fr', permis: 'Permis B',
      exp: [E('Comptable unique', 'Brasserie Kronthal, Strasbourg', '2021 – Aujourd’hui', ['Clôture ramenée de 12 à 5 jours', 'Déclarations fiscales et sociales']), E('Collaborateur comptable', 'Cabinet Weiss, Colmar', '2018 – 2021', ['Portefeuille de 45 dossiers', 'Préparation des bilans']), E('Assistant comptable', 'Menuiserie Hartmann, Sélestat', '2017 – 2018', ['Saisie et relances'])],
      form: [F('DCG, comptabilité et gestion', 'Lycée René-Cassin', '2014 – 2017'), F('BTS Comptabilité', 'Lycée Schweitzer, Mulhouse', '2012 – 2014')],
      comp: N('Clôture:92|Fiscalité:84|Sage et Cegid:90|Excel avancé:88|Paie:72'), soft: ['Rigueur', 'Discrétion', 'Analyse'], lang: L('Français:Maternelle:100|Allemand:Courant:80|Anglais:Professionnel:74'), int: ['Vélo', 'Guitare', 'Potager'] },
    helene: { ph: 'helene', prenom: 'Hélène', nom: 'Garnier', titre: 'Directrice des ressources humaines', profil: 'Vingt ans au service des équipes : recruter juste, former bien, garder un dialogue social franc dans les périodes de changement.',
      tel: '06 39 98 12 83', mail: 'helene@exemple.fr', ville: '75011 Paris', web: 'hgarnier.exemple.fr', permis: 'Permis B',
      exp: [E('Directrice RH', 'Groupe Astréa, Paris', '2018 – Aujourd’hui', ['450 salariés sur 6 sites', 'Départs réduits de 30 %']), E('Responsable du recrutement', 'Maison Vauban, Paris', '2012 – 2018', ['180 embauches par an', 'Parcours d’accueil repensé']), E('Chargée de formation', 'Éditions du Quai, Paris', '2006 – 2012', ['Plan de formation annuel'])],
      form: [F('Master Ressources humaines', 'Université Paris-Dauphine', '2004 – 2006'), F('Licence Droit social', 'Université de Tours', '2001 – 2004')],
      comp: N('Dialogue social:94|Recrutement:92|Droit du travail:86|Conduite du changement:88|Paie:74'), soft: ['Équité', 'Diplomatie', 'Vision'], lang: L('Français:Maternelle:100|Anglais:Courant:88|Espagnol:Courant:80'), int: ['Opéra', 'Jardinage', 'Marche'] },
    yann: { ph: 'yann', prenom: 'Yann', nom: 'Diallo', titre: 'Chef de projet industriel', profil: 'Je mène des projets d’atelier de l’idée à la mise en service, dans les délais, avec les équipes et sans perdre de vue la sécurité.',
      tel: '06 39 98 23 94', mail: 'yann@exemple.fr', ville: '33000 Bordeaux', web: 'ydiallo.exemple.fr', permis: 'Permis B',
      exp: [E('Chef de projet industriel', 'Aérotec Gironde, Mérignac', '2020 – Aujourd’hui', ['Nouvelle ligne livrée en 11 mois', 'Budget de 3,2 M€ tenu']), E('Responsable d’atelier', 'Fonderie Lacaze, Libourne', '2015 – 2020', ['Équipe de 24 personnes', 'Aucun accident en trois ans']), E('Technicien de maintenance', 'Papeteries du Lac, Biganos', '2011 – 2015', ['Plan de maintenance préventive'])],
      form: [F('Master Management industriel', 'Arts et Métiers, Bordeaux', '2013 – 2015'), F('BTS Maintenance', 'Lycée Kastler, Talence', '2009 – 2011')],
      comp: N('Gestion de projet:93|Sécurité:90|Planification:86|Budget:82|Automatismes:75'), soft: ['Calme', 'Leadership', 'Méthode'], lang: L('Français:Maternelle:100|Anglais:Professionnel:80|Portugais:Notions:40'), int: ['Basket', 'Musique', 'Bricolage'] },
    sofia: { ph: 'sofia', prenom: 'Sofia', nom: 'Martins', titre: 'Architecte d’intérieur', profil: 'J’imagine des lieux simples et chaleureux, du premier croquis au suivi de chantier, avec une attention particulière à la lumière.',
      tel: '06 39 98 34 05', mail: 'sofia@exemple.fr', ville: '13006 Marseille', web: 'sofiamartins.exemple.fr', permis: 'Permis B',
      exp: [E('Architecte d’intérieur', 'Atelier Lumen, Marseille', '2021 – Aujourd’hui', ['32 logements et 4 hôtels', 'Suivi de chantier complet']), E('Décoratrice', 'Studio Calanque, Cassis', '2018 – 2021', ['Planches de matières et couleurs', 'Relation avec les artisans']), E('Dessinatrice', 'Cabinet Roux, Aix-en-Provence', '2016 – 2018', ['Plans et vues 3D'])],
      form: [F('Diplôme d’architecture intérieure', 'École Camondo, Toulon', '2012 – 2016'), F('Baccalauréat Arts appliqués', 'Lycée Diderot, Marseille', '2012')],
      comp: N('Croquis:92|SketchUp:88|AutoCAD:85|Suivi de chantier:80|Matières:90'), soft: ['Sens du détail', 'Écoute', 'Goût'], lang: L('Français:Maternelle:100|Portugais:Courant:92|Anglais:Courant:82'), int: ['Dessin', 'Brocante', 'Plongée'] },
    hugo: { ph: 'hugo', prenom: 'Hugo', nom: 'Lambert', titre: 'Graphiste junior', profil: 'Tout juste diplômé, je dessine des identités et des affiches qui se retiennent. Je cherche un studio où progresser vite.',
      tel: '06 39 98 45 16', mail: 'hugo@exemple.fr', ville: '38000 Grenoble', web: 'hugolambert.exemple.fr', permis: 'Permis B',
      exp: [E('Graphiste en alternance', 'Studio Belledonne, Grenoble', '2024 – Aujourd’hui', ['Identité de 8 associations', 'Affiches du festival de jazz']), E('Stagiaire en création', 'Imprimerie des Alpes, Voiron', '2023', ['Mise en page de catalogues', 'Préparation des fichiers']), E('Service en salle', 'Café des Halles, Grenoble', '2021 – 2023', ['Accueil et encaissement'])],
      form: [F('BUT Métiers du multimédia', 'IUT de Grenoble', '2022 – 2025'), F('Baccalauréat Arts plastiques', 'Lycée Stendhal', '2022')],
      comp: N('Illustrator:90|InDesign:84|Photoshop:88|Dessin:82|Motion:65'), soft: ['Créativité', 'Humour', 'Entraide'], lang: L('Français:Maternelle:100|Anglais:Bon niveau:74|Italien:Notions:35'), int: ['Ski', 'Sérigraphie', 'Photo'] }
  };
  CV.personne = function (k) { const d = JSON.parse(JSON.stringify(P[k])); d.ti = Object.assign({}, T0); return d; };
  CV.TITRES = T0;

  /* ---------- Outil de mise en page ----------
     k : échelle des textes, g : échelle des espaces ; essayées de la plus large à la plus serrée jusqu'à tenir dans la page. */
  const LH = 1.32, TETE = { prenom: 1, nom: 1, nomc: 1, titre: 1, ini: 1 };   /* l'en-tête a une place fixe : il grandit moins que le reste */
  function plein(d, o) { Object.keys(o || {}).forEach(function (k) { if (o[k] !== undefined) d[k] = o[k]; }); return d; }
  function melange(a, b, t) { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); return '#' + [16, 8, 0].map(function (s) { const u = p >> s & 255, v = q >> s & 255; return ('0' + Math.round(u + (v - u) * t).toString(16)).slice(-2); }).join(''); }
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16), m = function (v) { return Math.round(255 + (v - 255) * a); }; return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { return ('0' + m(v).toString(16)).slice(-2); }).join(''); }
  function clair(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) > 150; }
  CV.melange = melange; CV.teinte = rgba; CV.clair = clair;

  function Page(D, S, k, g) { this.D = D; this.S = S; this.k = k; this.g = g; this.els = []; this.bas = 0; this.c = { tx: S.tx || '#2B3440', mu: S.mu || '#5C6673', a: S.ca || S.a, tr: S.tr || rgba(S.a, 0.22), hd: S.hdc || S.a }; if (S.en) this.c.en = S.en; }
  Page.prototype = {
    n: function (v) { return Math.round(v * this.k * 10) / 10; },
    e: function (v) { return v * this.g; },
    push: function (el, role, i) { el.cv = role || 'deco'; if (i != null) el.cvi = String(i); this.els.push(el); if (el.y + el.h > this.bas && role !== 'fond') this.bas = el.y + el.h; return el; },
    haut: function (t, w, o) { R.useFont(o.font ? { font: o.font } : null); try { return Math.ceil(R.textHeight(t, w, o.fs, o.bold, 0, o.lh, o.ls, o.caps)); } finally { R.useFont(null); } },
    larg: function (t, o) { R.useFont(o.font ? { font: o.font } : null); try { t = o.caps ? String(t).toUpperCase() : String(t); return R.tw(t, o.fs, o.bold) + (o.ls || 0) * t.length; } finally { R.useFont(null); } },
    /* texte : rend le bas du bloc */
    t: function (role, t, x, y, w, o, i) {
      o = plein({ font: this.S.f, fs: 12.4, color: this.c.tx, align: 'left', lh: LH }, o); o.fs = TETE[role] ? Math.round(o.fs * Math.min(this.k, 1.05) * 10) / 10 : this.n(o.fs);
      if (t == null || t === '') return y;
      /* mot plus large que la colonne (adresse, nom long) : lettres un peu plus petites plutôt qu'un débordement */
      if (!o.rot) { const lm = Math.max.apply(null, String(t).split(/\s+/).map(function (q) { return this.larg(q, o); }, this)); if (lm > w) o.fs = Math.max(6, Math.floor(o.fs * w / lm * 10) / 10); }
      const p = { text: String(t), font: o.font, fs: o.fs, color: o.color, bold: !!o.bold, align: o.align, valign: 'top', pad: 0, lh: o.lh, stroke: 'none', sw: 0, fill: 'none' };
      if (o.italic) p.italic = true; if (o.caps) p.caps = 1; if (o.ls) p.ls = o.ls;
      const h = this.haut(t, w, o), el = AL.mk.shape('text', Math.round(x), Math.round(y), Math.round(w), h, p); if (o.rot) el.rot = o.rot;
      this.push(el, role, i); return y + h;
    },
    /* liste à puces */
    l: function (role, items, x, y, w, o, i) {
      if (!items || !items.length) return y;
      o = Object.assign({ fs: 12.4, color: this.c.tx, bullet: 'dot', gap: 0.18 }, o);
      const el = AL.mk.shape('list', Math.round(x), Math.round(y), Math.round(w), 20, { text: items.join('\n'), title: '', font: o.font || this.S.f, fs: this.n(o.fs), color: o.color, accent: o.pc || this.c.a, bcolor: o.pc || this.c.a, bullet: o.bullet, gap: o.gap, pad: 0, stroke: 'none', sw: 0, fill: 'none' });
      R.useFont(el); el.h = Math.ceil(R.listHeight(el)); R.useFont(null);
      this.push(el, role, i); return y + el.h;
    },
    r: function (x, y, w, h, fill, o, role, i) { return this.push(AL.mk.shape('rect', r1(x), r1(y), r1(w), r1(h), Object.assign({ fill: fill, stroke: 'none', sw: 0, radius: 0 }, o)), role, i); },
    o: function (x, y, d, fill, o, role, i) { return this.push(AL.mk.shape('ellipse', r1(x), r1(y), r1(d), r1((o && o.h) || d), Object.assign({ fill: fill, stroke: 'none', sw: 0 }, o)), role, i); },
    p: function (pd, x, y, w, h, fill, o) { return this.push(AL.mk.shape('trace', r1(x), r1(y), r1(w), r1(h), Object.assign({ pd: pd, fill: fill, stroke: 'none', sw: 0 }, o)), 'fond'); },
    fond: function (x, y, w, h, fill, o) { return this.push(AL.mk.shape('rect', r1(x), r1(y), r1(w), r1(h), Object.assign({ fill: fill, stroke: 'none', sw: 0, radius: 0 }, o)), 'fond'); },
    ic: function (ui, x, y, s, col, i) { const el = AL.mk.picto(ui, x, y, s, s, { label: '', showLabel: false, icolor: col, isw: 1.9 }); el.x = r1(x + (s - el.w) / 2); el.y = r1(y + (s - el.h) / 2); return this.push(el, 'deco', i); },
    photo: function (x, y, w, h, mask, o) {
      const D = this.D; if (!D.photo && D.sansPhoto) return;
      o = o || {};
      const el = D.photo ? AL.mk.image(D.photo.href, x, y, w, h, { nw: D.photo.nw, nh: D.photo.nh, px: D.photo.px, py: D.photo.py, pz: D.photo.pz }) : AL.mk.image(CV.portrait(D.ph), x, y, w, h, { nw: 520, nh: 650, px: 0.5, py: w / h > 0.9 ? 0.16 : 0.3, pz: w / h > 0.9 ? 1.06 : 1, ph: 1 });
      el.mask = mask; if (o.sw) { el.stroke = o.stroke || '#FFFFFF'; el.sw = o.sw; }
      this.push(el, 'photo');
    },
    /* change les couleurs le temps d'une colonne */
    sur: function (c, f) { const o = this.c; this.c = Object.assign({}, o, c); f.call(this); this.c = o; },
    nomc: function () { return (this.D.prenom + ' ' + this.D.nom).trim(); }
  };
  function r1(v) { return Math.round(v * 10) / 10; }

  /* ---------- Titres de rubrique ---------- */
  const ICT = { profil: 'user', contact: 'phone', exp: 'mallette', form: 'diplome', comp: 'gear', soft: 'star', lang: 'message', int: 'heart' };
  Page.prototype.titre = function (id, x, y, w, st, num) {
    const S = this.S, c = this.c, t = (this.D.ti || T0)[id] || T0[id], fs = S.hfs || 15, o = { font: S.h, fs: fs, bold: S.hb !== false, color: c.hd, caps: S.hc !== false, ls: S.hls == null ? 1.6 : S.hls }, role = 't.' + id, k = this.k;
    /* titre un peu trop long pour la colonne : sur une ligne, en réduisant au plus de 22 % */
    { const dispo = w - (st === 'cote' ? 14 : st === 'icone' ? this.n(fs) * LH + 20 : st === 'num' ? 42 : st === 'bandeau' ? 22 : 0) - 2, l = this.larg(t, Object.assign({}, o, { fs: this.n(fs) })); if (l > dispo && l * 0.78 <= dispo) { const q = dispo / l; o.fs = fs * q; o.ls = o.ls * q * 0.98; } }
    const hh = Math.round(this.n(fs) * LH);
    if (st === 'ligne') { const b = this.t(role, t, x, y, w, o); this.r(x, b + 3 * k, w, 1.2, c.tr); return b + 11 * k; }
    if (st === 'court') { const b = this.t(role, t, x, y, w, o); this.r(x, b + 4 * k, 34, 3, c.a); return b + 14 * k; }
    if (st === 'bandeau') { this.r(x, y, w, hh + 9, c.a, { radius: S.rad || 0 }); this.t(role, t, x + 11, y + 4.5, w - 22, Object.assign({}, o, { color: c.sa || (clair(c.a) ? '#1F2937' : '#FFFFFF') })); return y + hh + 9 + 10 * k; }
    if (st === 'cote') { this.r(x, y + 1, 4.5, hh - 2, c.a); const b = this.t(role, t, x + 14, y, w - 14, o); return b + 8 * k; }
    if (st === 'icone') { const s = hh + 8; this.o(x, y, s, c.a); this.ic(ICT[id], x + s * 0.24, y + s * 0.24, s * 0.52, c.sa || (clair(c.a) ? '#1F2937' : '#FFFFFF')); this.t(role, t, x + s + 10, y + 4, w - s - 10, o); return y + s + 9 * k; }
    if (st === 'trait') { this.t(role, t, x, y, w, o); const l = this.larg(t, Object.assign({}, o, { fs: this.n(fs) })) + 12; if (l < w - 20) this.r(x + l, y + hh / 2 - 0.5, w - l, 1.2, c.tr); return y + hh + 8 * k; }
    if (st === 'centre') { this.t(role, t, x, y, w, Object.assign({}, o, { align: 'center' })); const l = this.larg(t, Object.assign({}, o, { fs: this.n(fs) })) / 2 + 14, m = w / 2 - l; if (m > 12) { this.r(x, y + hh / 2 - 0.5, m, 1, c.tr); this.r(x + w - m, y + hh / 2 - 0.5, m, 1, c.tr); } return y + hh + 9 * k; }
    if (st === 'milieu') { const b = this.t(role, t, x, y, w, Object.assign({}, o, { align: 'center' })); this.r(x + w / 2 - 14, b + 4 * k, 28, 2, c.a); return b + 14 * k; }
    if (st === 'pilule') { const l = Math.min(w, this.larg(t, Object.assign({}, o, { fs: this.n(fs) })) + 26); this.r(x, y, l, hh + 8, c.pil || rgba(c.a, 0.18), { radius: (hh + 8) / 2 }); this.t(role, t, x, y + 4, l, Object.assign({}, o, { align: 'center' })); return y + hh + 8 + 9 * k; }
    if (st === 'surligne') { const l = Math.min(w, this.larg(t, Object.assign({}, o, { fs: this.n(fs) }))); this.r(x - 3, y + hh * 0.52, l + 10, hh * 0.42, c.su || rgba(c.a, 0.34)); return this.t(role, t, x, y, w, o) + 9 * k; }
    if (st === 'point') { const d = this.n(8); this.o(x, y + hh / 2 - d / 2, d, c.a); return this.t(role, t, x + d + 9, y, w - d - 9, o) + 8 * k; }
    if (st === 'double') { this.r(x, y, w, 2.4, c.a); const b = this.t(role, t, x, y + 7 * k, w, o); return b + 6 * k; }
    if (st === 'num') { this.t('deco', ('0' + num).slice(-2), x, y - 2, 40, Object.assign({}, o, { color: c.tr, ls: 0, fs: fs * 1.5 })); this.t(role, t, x + 42, y + 3, w - 42, o); return y + this.n(fs * 1.5) * LH + 6 * k; }
    return this.t(role, t, x, y, w, o) + 7 * k; /* simple */
  };

  /* ---------- Rubriques ---------- */
  const COORD = [['tel', 'phone'], ['mail', 'mail'], ['ville', 'mapPin'], ['web', 'link'], ['permis', 'car'], ['autre', 'link'], ['autre2', 'link']];
  const RUB = {
    profil: function (b, x, y, w, o) { return b.t('profil', b.D.profil, x, y, w, { color: b.c.tx, fs: o.fs || 12.4, align: o.align || 'left', italic: o.ital }); },
    contact: function (b, x, y, w, o) {
      const st = o.contact || 'icone', s = b.n(15), dispo = w - (st === 'rond' ? b.n(24) + 10 : st === 'texte' ? 0 : st === 'gras' ? 14 : s + 10);
      /* une seule taille de lettres pour toute la liste, celle qui laisse tenir la plus longue ligne */
      let F = 12; COORD.forEach(function (q) { const v = b.D[q[0]]; if (!v || (o.cles && o.cles.indexOf(q[0]) < 0)) return; Math.max.apply(null, String(v).split(/\s+/).map(function (z) { const l = b.larg(z, { font: b.S.f, fs: b.n(12) }) + 1; if (l > dispo) F = Math.min(F, 12 * dispo / l); return l; })); }); F = Math.max(8.4, F);
      COORD.forEach(function (q) {
        const v = b.D[q[0]]; if (!v || (o.cles && o.cles.indexOf(q[0]) < 0)) return;
        if (st === 'rond') { const d = b.n(24); b.o(x, y, d, b.c.rd || b.c.a); b.ic(q[1], x + d * 0.23, y + d * 0.23, d * 0.54, b.c.sa || (clair(b.c.rd || b.c.a) ? '#1F2937' : '#FFFFFF')); const h = b.haut(v, w - d - 10, { font: b.S.f, fs: b.n(F), lh: LH }); b.t(q[0], v, x + d + 10, y + Math.max(0, (d - h) / 2), w - d - 10, { fs: F }); y += Math.max(d, h) + 7 * b.k; }
        else if (st === 'texte') y = b.t(q[0], v, x, y, w, { fs: F, align: o.align }) + 4 * b.k;
        else if (st === 'gras') { b.r(x, y + b.n(5), b.n(5), b.n(5), b.c.a); y = b.t(q[0], v, x + 14, y, w - 14, { fs: F }) + 6 * b.k; }
        else { b.ic(q[1], x, y + 1, s, b.c.a); y = Math.max(y + s, b.t(q[0], v, x + s + 10, y, w - s - 10, { fs: F })) + 7 * b.k; }
      });
      return y - 7 * b.k;
    },
    exp: function (b, x, y, w, o) {
      const st = o.exp || 'std', fs = b.S.efs || 13.4, c = b.c, n = b.D.exp.length, frise = [];
      b.D.exp.forEach(function (e, i) {
        const I = 'e' + i, B = { font: b.S.fb || b.S.f, bold: true, fs: fs, color: c.pt || c.tx }, M = { color: c.en || c.a, fs: 12.2 }, Dt = { color: c.mu, fs: 11.8 };
        if (st === 'dates') { const dw = o.dw || 104; const y1 = b.t('exp.dates', e.dates, x, y + 1, dw - 14, Object.assign({}, Dt, { bold: true, color: c.en || c.a }), I); let yy = b.t('exp.poste', e.poste, x + dw, y, w - dw, B, I); yy = b.t('exp.ent', e.ent, x + dw, yy + 1, w - dw, Object.assign({}, M, { color: c.mu, italic: b.S.ital !== false }), I); yy = b.l('exp.pts', e.pts, x + dw, yy + 4 * b.k, w - dw, { pc: c.a }, I); y = Math.max(y1, yy); }
        else if (st === 'frise') { const d = 11, xx = x + 24; frise.push(y + 4); b.o(x, y + 3, d, o.plein === false ? (b.S.pap || '#FFFFFF') : c.a, { stroke: c.a, sw: 2 }, 'deco', I); let yy = b.t('exp.poste', e.poste, xx, y, w - 24, B, I); const lw = b.larg(e.dates, { font: b.S.f, fs: b.n(11.8) }) + 6; if (b.larg(e.ent, { font: b.S.f, fs: b.n(12.2) }) + lw + 10 < w - 24) { b.t('exp.dates', e.dates, x + w - lw, yy + 1, lw, Object.assign({ align: 'right' }, Dt), I); yy = b.t('exp.ent', e.ent, xx, yy + 1, w - 24 - lw - 6, M, I); } else { yy = b.t('exp.ent', e.ent, xx, yy + 1, w - 24, M, I); yy = b.t('exp.dates', e.dates, xx, yy + 1, w - 24, Dt, I); } y = b.l('exp.pts', e.pts, xx, yy + 4 * b.k, w - 24, { pc: c.a }, I); }
        else if (st === 'carte') { const at = b.els.length, y0 = y; let yy = b.t('exp.poste', e.poste, x + 14, y + 11, w - 28, B, I); yy = b.t('exp.ent', e.ent, x + 14, yy + 1, w - 28, M, I); yy = b.t('exp.dates', e.dates, x + 14, yy + 1, w - 28, Dt, I); yy = b.l('exp.pts', e.pts, x + 14, yy + 4 * b.k, w - 28, { pc: c.a }, I); b.sous(at, x, y0, w, yy + 11 - y0, c.ct || rgba(c.a, 0.08), 10, I); y = yy + 11; }
        else if (st === 'bas') { let yy = b.t('exp.poste', e.poste, x, y, w, B, I); yy = b.t('exp.ent', e.ent, x, yy + 1, w, M, I); yy = b.t('exp.dates', e.dates, x, yy + 1, w, Dt, I); y = b.l('exp.pts', e.pts, x, yy + 4 * b.k, w, { pc: c.a }, I); }
        else if (st === 'droite') { let yy = b.t('exp.poste', e.poste, x, y, w, Object.assign({ align: 'right' }, B), I); yy = b.t('exp.ent', e.ent, x, yy + 1, w, Object.assign({ align: 'right' }, M), I); yy = b.t('exp.dates', e.dates, x, yy + 1, w, Object.assign({ align: 'right' }, Dt), I); y = b.t('exp.pts', e.pts.join('\n'), x, yy + 4 * b.k, w, { align: 'right' }, I); }
        else { const lw = b.larg(e.dates, { font: b.S.f, fs: b.n(11.8), bold: !!b.S.dg }) + 8; b.t('exp.dates', e.dates, x + w - lw, y + b.n(1.4), lw, Object.assign({ align: 'right', bold: !!b.S.dg }, Dt, b.S.dg ? { color: c.a } : null), I); let yy = b.t('exp.poste', e.poste, x, y, w - lw - 8, B, I); yy = b.t('exp.ent', e.ent, x, yy + 1, w, Object.assign({}, M, { italic: !!b.S.ei }), I); y = b.l('exp.pts', e.pts, x, yy + 4 * b.k, w, { pc: c.a }, I); }
        if (i < n - 1) y += b.e(st === 'carte' ? 10 : 14);
      });
      if (frise.length) b.sousFrise(x + 4.7, frise[0], y - 2);
      return y;
    },
    form: function (b, x, y, w, o) {
      const st = o.form || (o.exp === 'dates' || o.exp === 'frise' || o.exp === 'carte' || o.exp === 'droite' ? o.exp : 'std'), c = b.c, n = b.D.form.length, frise = [];
      b.D.form.forEach(function (e, i) {
        const I = 'f' + i, B = { font: b.S.fb || b.S.f, bold: true, fs: o.ffs || 12.8, color: c.pt || c.tx }, M = { color: c.en || c.a, fs: 12 }, Dt = { color: c.mu, fs: 11.6 };
        if (st === 'dates') { const dw = o.dw || 104; const y1 = b.t('form.dates', e.dates, x, y + 1, dw - 14, Object.assign({}, Dt, { bold: true, color: c.en || c.a }), I); let yy = b.t('form.dip', e.dip, x + dw, y, w - dw, B, I); yy = b.t('form.ecole', e.ecole, x + dw, yy + 1, w - dw, Object.assign({}, M, { color: c.mu, italic: b.S.ital !== false }), I); y = Math.max(y1, yy); }
        else if (st === 'frise') { frise.push(y + 4); b.o(x, y + 3, 11, o.plein === false ? (b.S.pap || '#FFFFFF') : c.a, { stroke: c.a, sw: 2 }, 'deco', I); let yy = b.t('form.dip', e.dip, x + 24, y, w - 24, B, I); yy = b.t('form.ecole', e.ecole, x + 24, yy + 1, w - 24, M, I); y = b.t('form.dates', e.dates, x + 24, yy + 1, w - 24, Dt, I); }
        else if (st === 'carte') { const at = b.els.length, y0 = y; let yy = b.t('form.dip', e.dip, x + 14, y + 10, w - 28, B, I); yy = b.t('form.ecole', e.ecole, x + 14, yy + 1, w - 28, M, I); yy = b.t('form.dates', e.dates, x + 14, yy + 1, w - 28, Dt, I); b.sous(at, x, y0, w, yy + 10 - y0, c.ct || rgba(c.a, 0.08), 10, I); y = yy + 10; }
        else if (st === 'droite') { let yy = b.t('form.dip', e.dip, x, y, w, Object.assign({ align: 'right' }, B), I); yy = b.t('form.ecole', e.ecole, x, yy + 1, w, Object.assign({ align: 'right' }, M), I); y = b.t('form.dates', e.dates, x, yy + 1, w, Object.assign({ align: 'right' }, Dt), I); }
        else if (st === 'bas') { let yy = b.t('form.dip', e.dip, x, y, w, B, I); yy = b.t('form.ecole', e.ecole, x, yy + 1, w, M, I); y = b.t('form.dates', e.dates, x, yy + 1, w, Dt, I); }
        else { const lw = b.larg(e.dates, { font: b.S.f, fs: b.n(11.6), bold: !!b.S.dg }) + 8; b.t('form.dates', e.dates, x + w - lw, y + b.n(1), lw, Object.assign({ align: 'right', bold: !!b.S.dg }, Dt, b.S.dg ? { color: c.a } : null), I); const yy = b.t('form.dip', e.dip, x, y, w - lw - 8, B, I); y = b.t('form.ecole', e.ecole, x, yy + 1, w, Object.assign({}, M, { italic: !!b.S.ei }), I); }
        if (i < n - 1) y += b.e(st === 'carte' ? 9 : 11);
      });
      if (frise.length > 1) b.sousFrise(x + 4.7, frise[0], frise[frise.length - 1]);
      return y;
    },
    comp: function (b, x, y, w, o) { return niveaux(b, 'comp', b.D.comp, x, y, w, o.comp || 'puces', o); },
    soft: function (b, x, y, w, o) { return simple(b, 'soft', b.D.soft, x, y, w, o.soft || 'puces', o); },
    int: function (b, x, y, w, o) { return simple(b, 'int', b.D.int, x, y, w, o.int || 'puces', o); },
    lang: function (b, x, y, w, o) {
      const st = o.lang || 'texte', c = b.c, l = b.D.lang;
      if (st === 'barres' || st === 'points') return niveaux(b, 'lang', l, x, y, w, st, o);
      if (st === 'anneaux') {
        const n = l.length, d = Math.min(62, (w - 16 * (n - 1)) / n) , pas = w / n; let yb = y;
        l.forEach(function (q, i) { const I = 'l' + i, xx = x + pas * i + (pas - d) / 2; b.o(xx, y, d, 'none', { stroke: c.tr, sw: 6 }, 'deco', I); b.push(AL.mk.shape('anneau', r1(xx), r1(y), r1(d), r1(d), { fill: 'none', stroke: c.a, sw: 6, val: q.v }), 'lang.v', I); const yy = b.t('lang', q.t, x + pas * i, y + d + 6, pas, { bold: true, fs: 12, align: 'center' }, I); yb = Math.max(yb, b.t('lang.n', q.n, x + pas * i + 2, yy, pas - 4, { fs: 10.8, color: c.mu, align: 'center' }, I)); });
        return yb;
      }
      if (st === 'ligne') { const n = l.length, pas = w / n; let yb = y; l.forEach(function (q, i) { const yy = b.t('lang', q.t, x + pas * i, y, pas - 10, { bold: true, fs: 12.2, align: o.align }, 'l' + i); yb = Math.max(yb, b.t('lang.n', q.n, x + pas * i, yy, pas - 10, { fs: 11.6, color: c.mu, align: o.align }, 'l' + i)); }); return yb; }
      if (st === 'deux') { l.forEach(function (q, i) { const lw = b.larg(q.t, { font: b.S.f, fs: b.n(12.4), bold: true }) + 10; b.t('lang', q.t, x, y, Math.min(lw, w * 0.5), { bold: true }, 'l' + i); y = b.t('lang.n', q.n, x + Math.min(lw, w * 0.5), y, w - Math.min(lw, w * 0.5), { color: c.mu, align: 'right' }, 'l' + i) + (i < l.length - 1 ? 5 * b.k : 0); }); return y; }
      l.forEach(function (q, i) { y = b.t('lang', q.t, x, y, w, { bold: true, align: o.align }, 'l' + i); y = b.t('lang.n', q.n, x, y, w, { color: c.mu, fs: 11.8, align: o.align }, 'l' + i) + (i < l.length - 1 ? 6 * b.k : 0); });
      return y;
    }
  };
  function niveaux(b, role, l, x, y, w, st, o) {
    const c = b.c, n = l.length, I0 = role.charAt(0) === 'c' ? 'c' : 'l';
    if (st === 'barres' || st === 'points') {
      const col = o.nc || 1, gx = 26, cw = (w - gx * (col - 1)) / col, pc = Math.ceil(n / col); let yb = y;
      for (let q = 0; q < col; q++) {
        let yy = y;
        l.slice(q * pc, (q + 1) * pc).forEach(function (e, j) {
          const I = I0 + (q * pc + j), xx = x + q * (cw + gx);
          if (st === 'barres') { yy = b.t(role, e.t, xx, yy, cw, { fs: 12 }, I) + 3 * b.k; const h = o.bh || 5; b.r(xx, yy, cw, h, c.tr, { radius: h / 2 }, 'deco', I); b.r(xx, yy, Math.max(8, cw * e.v), h, c.br || c.a, { radius: h / 2, cvw: Math.round(cw) }, role + '.v', I); yy += h; }
          else { const d = b.n(8.6), dw = d * 5 + 4 * 4; const yt = b.t(role, e.t, xx, yy, cw - dw - 8, { fs: 12 }, I), on = Math.max(1, Math.round(e.v * 5)); for (let z = 0; z < 5; z++) b.o(xx + cw - dw + z * (d + 4), yy + b.n(3.4), d, z < on ? c.br || c.a : c.tr, null, 'deco', I); yy = yt; }
          yy += 7 * b.k;
        });
        yb = Math.max(yb, yy - 7 * b.k);
      }
      return yb;
    }
    return simple(b, role, l.map(function (e) { return e.t; }), x, y, w, st, o);
  }
  function simple(b, role, l, x, y, w, st, o) {
    const c = b.c, I0 = role.charAt(0);
    if (st === 'pastilles') {
      const f = { font: b.S.f, fs: b.n(11.6) }, h = Math.round(f.fs * LH + 9), rad = b.S.prad == null ? h / 2 : b.S.prad; let xx = x;
      l.forEach(function (t, i) { const lw = Math.min(w, Math.ceil(b.larg(t, f)) + 22); if (xx > x && xx + lw > x + w) { xx = x; y += h + 6; }
        const p = { fill: c.pf || rgba(c.a, 0.16), radius: rad, text: t, font: b.S.f, fs: f.fs, color: c.pc || c.tx, pad: 4 }; if (o.creux) { p.fill = 'none'; p.stroke = c.a; p.sw = 1.2; }
        b.r(xx, y, lw, h, p.fill, p, role, I0 + i); xx += lw + 7; });
      return y + h;
    }
    if (st === 'deux') { const m = Math.ceil(l.length / 2), cw = (w - 16) / 2; return Math.max(b.l(role + '.all', l.slice(0, m), x, y, cw, { pc: c.a }, 0), b.l(role + '.all', l.slice(m), x + cw + 16, y, cw, { pc: c.a }, 1)); }
    if (st === 'virgules') return b.t(role + '.txt', l.join(', '), x, y, w, { align: o.align });
    if (st === 'points-milieu') return b.t(role + '.txt', l.join('  •  '), x, y, w, { align: o.align || 'center' });
    if (st === 'lignes') return b.t(role + '.all', l.join('\n'), x, y, w, { align: o.align, lh: 1.5 }, 0);
    return b.l(role + '.all', l, x, y, w, { pc: c.a, bullet: st === 'coches' ? 'check' : 'dot', gap: 0.3 }, 0);
  }
  /* fond glissé sous un bloc déjà posé */
  Page.prototype.sous = function (at, x, y, w, h, fill, rad, i, o) { const el = AL.mk.shape('rect', r1(x), r1(y), r1(w), r1(h), Object.assign({ fill: fill, stroke: 'none', sw: 0, radius: rad || 0 }, o)); el.cv = 'deco'; if (i != null) el.cvi = String(i); this.els.splice(at, 0, el); this.bas = Math.max(this.bas, y + h); };
  Page.prototype.sousFrise = function (x, y0, y1) { const el = AL.mk.shape('rect', r1(x), r1(y0), 1.6, r1(Math.max(4, y1 - y0)), { fill: this.c.tr, stroke: 'none', sw: 0, radius: 0 }); el.cv = 'frise'; let i = this.els.length; while (i > 0 && this.els[i - 1].cvi && /^[ef]/.test(this.els[i - 1].cvi)) i--; this.els.splice(i, 0, el); };

  function vide(D, id) { if (id === 'profil') return !D.profil; if (id === 'contact') return !COORD.some(function (q) { return D[q[0]]; }); return !(D[id] && D[id].length); }
  /* Colonne : rubriques l'une sous l'autre */
  Page.prototype.col = function (x, y, w, ids, o) {
    o = o || {}; const b = this; let n = o.num || 0, prem = true;
    ids.forEach(function (id) {
      if (vide(b.D, id)) return;
      if (!prem) y += b.e(o.gs || b.S.gs || 22);
      prem = false; n++;
      if (!(o.sansTitre && o.sansTitre.indexOf(id) >= 0)) y = b.titre(id, x, y, w, (o.hds && o.hds[id]) || o.hd || b.S.hd || 'ligne', n);
      y = RUB[id](b, x, y, w, o);
    });
    return y;
  };
  /* Coordonnées sur une ligne, réparties ou centrées */
  Page.prototype.ligneContact = function (x, y, w, o) {
    o = o || {}; const b = this, f = { font: b.S.f, fs: b.n(o.fs || 11.8) }, s = o.sansIcone ? 0 : b.n(14), gap = o.gap || 20;
    let l = COORD.filter(function (q) { return b.D[q[0]] && (!o.cles || o.cles.indexOf(q[0]) >= 0); }).map(function (q) { return { k: q[0], ic: q[1], w: Math.ceil(b.larg(b.D[q[0]], f)) + 4 + (s ? s + 6 : 0) }; });
    const range = function (g) { const z = [[]]; let cw = 0; l.forEach(function (q) { if (cw && cw + g + q.w > w) { z.push([]); cw = 0; } z[z.length - 1].push(q); cw += (cw ? g : 0) + q.w; }); return z; };
    let rows = range(gap);
    /* une seule coordonnée rejetée à la ligne : l'ensemble est un peu resserré pour tenir sur une ligne */
    if (rows.length === 2 && rows[1].length === 1 && !o.serre) { const q = w / (l.reduce(function (n, e) { return n + e.w; }, 0) + 11 * (l.length - 1)); if (q > 0.84) return this.ligneContact(x, y, w, Object.assign({}, o, { fs: (o.fs || 11.8) * Math.min(1, q * 0.99), gap: 11, serre: 1 })); }
    rows.forEach(function (row, ri) {
      const tot = row.reduce(function (n, q) { return n + q.w; }, 0) + gap * (row.length - 1); let xx = o.align === 'left' ? x : o.align === 'right' ? x + w - tot : x + (w - tot) / 2; let yb = y;
      row.forEach(function (q, i) { if (s) b.ic(q.ic, xx, y + 1, s, b.c.a); yb = Math.max(yb, b.t(q.k, b.D[q.k], xx + (s ? s + 6 : 0), y, q.w - (s ? s + 6 : 0), { fs: o.fs || 11.8 })); if (o.sep && i < row.length - 1) b.r(xx + q.w + gap / 2 - 0.5, y + 2, 1, b.n(12), b.c.tr); xx += q.w + gap; });
      y = yb + (ri < rows.length - 1 ? 5 : 0);
    });
    return y;
  };
  CV.Page = Page; CV.rub = RUB; CV.COORD = COORD;
})(window.AL);
