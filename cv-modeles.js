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

  /* ---------- Portraits dessinés (à remplacer par sa photo) ---------- */
  const AV = [
    { p: '#E8B793', c: '#4A2C1D', v: '#24476B', k: 'long' }, { p: '#C98F66', c: '#1E1512', v: '#2F3B4C', k: 'barbe' }, { p: '#F2C9A9', c: '#D8A24A', v: '#B4534B', k: 'carre' },
    { p: '#EDBE9B', c: '#5B3A24', v: '#3B4252', k: 'lunettes' }, { p: '#9A6444', c: '#2F6F73', v: '#E9EEF2', k: 'voile' }, { p: '#F0C4A2', c: '#8A5A33', v: '#1F2A3A', k: 'court' },
    { p: '#7A4A30', c: '#17110F', v: '#D9A441', k: 'chignon' }, { p: '#E3B48C', c: '#15120F', v: '#4B5B6E', k: 'raie' }
  ];
  CV.portrait = function (i, fond) {
    const a = AV[i % AV.length], sh = 'fill-opacity="0.12"', V = '#FFFFFF';
    let der = '', dev = '', sup = '', col = '<path d="M118 262l32 34 32-34 14 16-46 52-46-52z" fill="' + V + '"/>';
    const tete = '<path d="M126 214h48v44c0 16-48 16-48 0z" fill="' + a.p + '"/><path d="M126 228c14 14 34 14 48 0v12c-14 12-34 12-48 0z" ' + sh + '/><ellipse cx="150" cy="164" rx="53" ry="66" fill="' + a.p + '"/>';
    const oreilles = '<ellipse cx="97" cy="170" rx="9" ry="15" fill="' + a.p + '"/><ellipse cx="203" cy="170" rx="9" ry="15" fill="' + a.p + '"/>';
    if (a.k === 'long') { der = '<path d="M84 160c-6-62 24-92 66-92s72 30 66 92c-3 36 14 74 4 112-20 12-34 4-42-8h-56c-8 12-22 20-42 8-10-38 7-76 4-112z" fill="' + a.c + '"/>'; dev = '<path d="M95 158c2-40 22-58 40-62 20 28 46 40 72 44-4-46-26-68-57-68-34 0-58 26-55 86z" fill="' + a.c + '"/>'; }
    else if (a.k === 'carre') { der = '<path d="M86 160c-6-60 24-90 64-90s70 30 64 90c-2 22 6 40 0 62-14 8-26 4-34-6h-60c-8 10-20 14-34 6-6-22 2-40 0-62z" fill="' + a.c + '"/>'; dev = '<path d="M96 150c10-2 60-8 78-44 14 16 26 30 32 48 4-50-18-80-56-80s-60 28-54 76z" fill="' + a.c + '"/>'; }
    else if (a.k === 'chignon') { der = '<circle cx="150" cy="66" r="26" fill="' + a.c + '"/>' + oreilles; dev = '<path d="M95 160c-2-56 20-86 55-86s57 30 55 86c-10-34-30-50-55-50s-45 16-55 50z" fill="' + a.c + '"/>'; sup = '<circle cx="97" cy="190" r="4" fill="#E9C46A"/><circle cx="203" cy="190" r="4" fill="#E9C46A"/>'; }
    else if (a.k === 'voile') { der = '<path d="M80 170c-6-70 24-106 70-106s76 36 70 106c-2 34 14 62 22 92H58c8-30 24-58 22-92z" fill="' + a.c + '"/>'; dev = '<path d="M80 168c-4-66 26-104 70-104s74 38 70 104c0 58-30 92-70 92s-70-34-70-92zm20-2c0 46 24 72 50 72s50-26 50-72c0-40-20-62-50-62s-50 22-50 62z" fill="' + a.c + '" fill-rule="evenodd"/>'; sup = '<path d="M84 210c24 48 104 52 132 2 6 30 16 44 24 62-52 34-128 34-180 0 8-18 20-36 24-64z" fill="' + a.c + '"/><path d="M96 232c34 34 78 34 108 0" fill="none" stroke="#000000" stroke-opacity="0.14" stroke-width="5"/>'; col = ''; }
    else {
      der = oreilles;
      if (a.k === 'barbe') { dev = '<path d="M95 150c-8-52 20-80 57-80s62 26 53 80c-6-16-10-26-14-36-26 6-60 6-84-2-6 12-9 22-12 38z" fill="' + a.c + '"/>'; sup = '<path d="M98 172c2 44 24 64 52 64s50-20 52-64c-8 14-14 22-22 24-18-8-42-8-60 0-8-2-14-10-22-24z" fill="' + a.c + '"/><path d="M134 205h32" stroke="' + a.p + '" stroke-width="5" stroke-linecap="round"/>'; }
      else if (a.k === 'lunettes') { dev = '<path d="M94 150c-6-46 14-84 58-84 40 0 62 30 54 84-4-22-14-34-24-40-30 8-52 4-68-6-10 10-18 24-20 46z" fill="' + a.c + '"/>'; sup = '<g fill="#FFFFFF" fill-opacity="0.28" stroke="#2B2B2B" stroke-width="4"><rect x="106" y="156" width="37" height="27" rx="11"/><rect x="157" y="156" width="37" height="27" rx="11"/></g><path d="M143 168h14" stroke="#2B2B2B" stroke-width="4"/>'; }
      else if (a.k === 'raie') dev = '<path d="M94 152c-6-52 22-82 58-82 38 0 60 30 54 82-4-18-8-28-14-38-32 2-52-6-66-20-8 22-24 32-32 58z" fill="' + a.c + '"/>';
      else dev = '<path d="M95 148c-6-50 20-78 56-78s60 26 54 78c-4-14-8-24-14-32-26 4-56 4-82 0-6 8-10 18-14 32z" fill="' + a.c + '"/>';
    }
    const buste = '<path d="M22 360c2-62 34-86 84-98 12 24 76 24 88 0 50 12 82 36 84 98z" fill="' + a.v + '"/>';
    const s = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="360" viewBox="0 0 300 360"><rect width="300" height="360" fill="' + (fond || '#DCE3EA') + '"/><circle cx="150" cy="170" r="128" fill="#FFFFFF" fill-opacity="0.28"/>' + der + buste + tete + (a.k === 'voile' ? '' : col) + dev + sup + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  };

  /* ---------- Contenus d'exemple (personnes et entreprises inventées, numéros réservés à la fiction) ---------- */
  const T0 = { profil: 'Profil', contact: 'Contact', exp: 'Expériences', form: 'Formation', comp: 'Compétences', soft: 'Qualités', lang: 'Langues', int: 'Centres d’intérêt' };
  const E = function (poste, ent, dates, pts) { return { poste: poste, ent: ent, dates: dates, pts: pts }; }, F = function (dip, ecole, dates) { return { dip: dip, ecole: ecole, dates: dates }; };
  const N = function (s) { return s.split('|').map(function (q) { const p = q.split(':'); return { t: p[0].trim(), v: p[1] ? +p[1] / 100 : 0.8 }; }); };
  const L = function (s) { return s.split('|').map(function (q) { const p = q.split(':'); return { t: p[0].trim(), n: p[1].trim(), v: +p[2] / 100 }; }); };
  const P = {
    ines: { av: 0, prenom: 'Inès', nom: 'Carpentier', titre: 'Responsable logistique', profil: 'Responsable logistique depuis huit ans, je pilote des équipes de 10 à 35 personnes et des flux internationaux. Je cherche un site où faire progresser à la fois la sécurité, les délais et les conditions de travail.',
      tel: '06 39 98 10 24', mail: 'ines.carpentier@exemple.fr', ville: '21000 Dijon', web: 'linkedin.com/in/ines-carpentier', permis: 'Permis B, véhiculée',
      exp: [E('Responsable logistique', 'Norvalis Distribution, Dijon', '2021 – Aujourd’hui', ['Encadrement de 28 personnes en deux équipes', 'Taux de service porté de 93 à 98,5 %', 'Mise en place du management visuel et du 5S']), E('Adjointe d’exploitation', 'Transports Aubrac, Beaune', '2018 – 2021', ['Planification de 40 tournées par jour', 'Baisse de 12 % des kilomètres à vide']), E('Gestionnaire de stocks', 'Maison Delorme, Chenôve', '2016 – 2018', ['Inventaires tournants sur 6 000 références', 'Réduction de moitié des écarts de stock'])],
      form: [F('Master Management de la chaîne logistique', 'Université de Bourgogne, Dijon', '2014 – 2016'), F('Licence Transport et logistique', 'IUT de Chalon-sur-Saône', '2013 – 2014')],
      comp: N('Gestion des stocks:92|Pilotage de tournées:85|WMS et TMS:88|Excel avancé:80|Lean management:75|Sécurité au travail:82'), soft: ['Sens de l’organisation', 'Écoute', 'Prise de décision', 'Esprit d’équipe'], lang: L('Français:Langue maternelle:100|Anglais:Courant:85|Espagnol:Intermédiaire:55'), int: ['Randonnée', 'Photographie', 'Cuisine du monde'] },
    karim: { av: 1, prenom: 'Karim', nom: 'Benali', titre: 'Ingénieur méthodes', profil: 'Ingénieur méthodes orienté terrain. J’améliore les postes avec celles et ceux qui les occupent, du relevé des temps jusqu’à la mise en route, avec un objectif simple : moins de gestes inutiles et plus de qualité.',
      tel: '06 39 98 21 47', mail: 'karim.benali@exemple.fr', ville: '69007 Lyon', web: 'linkedin.com/in/karim-benali', permis: 'Permis B',
      exp: [E('Ingénieur méthodes', 'Hélios Mécanique, Vénissieux', '2020 – Aujourd’hui', ['Implantation d’un îlot de 9 machines', 'Temps de changement de série divisé par trois', 'Standards de travail pour 45 postes']), E('Technicien méthodes', 'Ateliers Ravel, Bourgoin-Jallieu', '2017 – 2020', ['Chronométrages et équilibrage de lignes', 'Conception de gabarits et d’outillages']), E('Apprenti ingénieur', 'Groupe Savéo, Saint-Priest', '2014 – 2017', ['Suivi du TRS et analyse des arrêts', 'Première cartographie VSM du site'])],
      form: [F('Diplôme d’ingénieur, génie industriel', 'École des Mines, Saint-Étienne', '2014 – 2017'), F('DUT Génie mécanique et productique', 'IUT Lyon 1', '2012 – 2014')],
      comp: N('Lean et SMED:90|Chronométrage:88|CAO SolidWorks:78|AMDEC:82|Ergonomie:74|Gestion de projet:80'), soft: ['Rigueur', 'Pédagogie', 'Curiosité', 'Sens du terrain'], lang: L('Français:Langue maternelle:100|Anglais:Professionnel:80|Arabe:Courant:85'), int: ['Course à pied', 'Impression 3D', 'Échecs'] },
    clara: { av: 2, prenom: 'Clara', nom: 'Fontaine', titre: 'Chargée de communication', profil: 'Je raconte les projets de façon claire, du journal interne aux réseaux sociaux. À l’aise en gestion de projet comme en création, j’aime les équipes où l’on teste, mesure et recommence.',
      tel: '06 39 98 32 60', mail: 'clara.fontaine@exemple.fr', ville: '44000 Nantes', web: 'clarafontaine.exemple.fr', permis: 'Permis B',
      exp: [E('Chargée de communication', 'Agence Marée Haute, Nantes', '2022 – Aujourd’hui', ['Stratégie éditoriale de 7 clients', 'Audience des réseaux doublée en un an', 'Organisation de 12 événements']), E('Assistante de communication', 'Ville de Rezé', '2020 – 2022', ['Rédaction du magazine municipal', 'Campagne sur le tri des déchets']), E('Stagiaire en relations presse', 'Festival Les Docks', '2019', ['Dossier de presse et accueil des médias'])],
      form: [F('Master Communication des organisations', 'Université de Nantes', '2018 – 2020'), F('Licence Lettres modernes', 'Université d’Angers', '2015 – 2018')],
      comp: N('Rédaction:94|Réseaux sociaux:90|Suite Adobe:82|Événementiel:78|Référencement:70|Photo et vidéo:74'), soft: ['Créativité', 'Aisance orale', 'Autonomie', 'Souplesse'], lang: L('Français:Langue maternelle:100|Anglais:Courant:88|Italien:Notions:40'), int: ['Théâtre', 'Céramique', 'Voyages en train'] },
    mathieu: { av: 3, prenom: 'Mathieu', nom: 'Roussel', titre: 'Développeur web', profil: 'Développeur web depuis six ans, je conçois des applications simples à utiliser et faciles à faire évoluer. J’aime le code lisible, les tests et les échanges directs avec les utilisateurs.',
      tel: '06 39 98 43 15', mail: 'mathieu.roussel@exemple.fr', ville: '31000 Toulouse', web: 'mroussel.exemple.fr', permis: 'Permis B',
      exp: [E('Développeur principal', 'Pixel et Compagnie, Toulouse', '2021 – Aujourd’hui', ['Refonte d’un portail utilisé par 60 000 personnes', 'Temps de chargement divisé par quatre', 'Accompagnement de deux juniors']), E('Développeur web', 'Studio Garonne, Blagnac', '2018 – 2021', ['Création de 20 sites et intranets', 'Automatisation des mises en ligne']), E('Développeur junior', 'Datalys, Montauban', '2017 – 2018', ['Maintenance d’un logiciel de facturation'])],
      form: [F('Master Informatique, génie logiciel', 'Université Paul-Sabatier, Toulouse', '2015 – 2017'), F('Licence Informatique', 'Université de Pau', '2012 – 2015')],
      comp: N('JavaScript:94|Node.js:88|React:85|SQL:80|Accessibilité:76|Git et tests:90'), soft: ['Logique', 'Partage', 'Patience', 'Autonomie'], lang: L('Français:Langue maternelle:100|Anglais:Courant:90|Allemand:Notions:35'), int: ['Escalade', 'Jeux de société', 'Électronique'] },
    amina: { av: 4, prenom: 'Amina', nom: 'Warsame', titre: 'Infirmière diplômée d’État', profil: 'Infirmière en milieu hospitalier, attentive au confort des patients comme à la bonne entente de l’équipe. Je souhaite rejoindre un service où l’accompagnement des familles compte autant que la technique.',
      tel: '06 39 98 54 72', mail: 'amina.warsame@exemple.fr', ville: '35000 Rennes', web: 'linkedin.com/in/amina-warsame', permis: 'Permis B, véhiculée',
      exp: [E('Infirmière en chirurgie', 'Clinique des Tilleuls, Rennes', '2021 – Aujourd’hui', ['Prise en charge de 12 patients par garde', 'Référente hygiène du service', 'Tutorat de 6 étudiants']), E('Infirmière aux urgences', 'Centre hospitalier de Vitré', '2018 – 2021', ['Accueil et tri des patients', 'Participation au plan blanc']), E('Infirmière à domicile', 'Cabinet Bel-Air, Fougères', '2017 – 2018', ['Tournées de soins et suivi des traitements'])],
      form: [F('Diplôme d’État d’infirmière', 'IFSI de Rennes', '2014 – 2017'), F('Baccalauréat ST2S', 'Lycée Jean-Macé, Rennes', '2014')],
      comp: N('Soins techniques:92|Dossier patient:86|Hygiène:90|Gestion de l’urgence:88|Éducation du patient:80|Tutorat:76'), soft: ['Empathie', 'Sang-froid', 'Discrétion', 'Travail en équipe'], lang: L('Français:Courant:95|Somali:Langue maternelle:100|Anglais:Professionnel:78'), int: ['Bénévolat', 'Lecture', 'Natation'] },
    julien: { av: 5, prenom: 'Julien', nom: 'Mercier', titre: 'Commercial grands comptes', profil: 'Dix ans de vente aux entreprises, de la prospection à la signature. J’avance avec des chiffres clairs, une vraie écoute du client et le goût des relations qui durent.',
      tel: '06 39 98 65 38', mail: 'julien.mercier@exemple.fr', ville: '59000 Lille', web: 'linkedin.com/in/julien-mercier', permis: 'Permis B, véhiculé',
      exp: [E('Responsable grands comptes', 'Boréal Énergies, Lille', '2019 – Aujourd’hui', ['Portefeuille de 35 clients, 6 M€ par an', 'Objectifs dépassés quatre années de suite', 'Négociation de contrats pluriannuels']), E('Ingénieur commercial', 'Mobilis Équipements, Arras', '2016 – 2019', ['Ouverture de 48 nouveaux comptes', 'Démonstrations et réponses aux appels d’offres']), E('Conseiller de vente', 'Comptoir du Nord, Lens', '2014 – 2016', ['Accueil, conseil et fidélisation'])],
      form: [F('Master Négociation et marketing', 'IAE de Lille', '2012 – 2014'), F('BTS Négociation et relation client', 'Lycée Gambetta, Arras', '2010 – 2012')],
      comp: N('Négociation:95|Prospection:88|CRM:82|Appels d’offres:80|Analyse financière:70|Présentation:90'), soft: ['Ténacité', 'Écoute', 'Goût du résultat', 'Bonne humeur'], lang: L('Français:Langue maternelle:100|Anglais:Courant:86|Néerlandais:Intermédiaire:55'), int: ['Voile', 'Rugby', 'Œnologie'] },
    lea: { av: 6, prenom: 'Léa', nom: 'Morel', titre: 'Étudiante en gestion', profil: 'En deuxième année de BUT, je cherche une alternance d’un an en ressources humaines ou en gestion. Curieuse et organisée, j’apprends vite et j’aime être utile à une équipe.',
      tel: '06 39 98 76 09', mail: 'lea.morel@exemple.fr', ville: '34000 Montpellier', web: 'linkedin.com/in/lea-morel', permis: 'Permis B',
      exp: [E('Vendeuse étudiante', 'Librairie des Arcades, Montpellier', '2024 – Aujourd’hui', ['Conseil, caisse et mise en rayon', 'Animation des rencontres d’auteurs']), E('Stage d’assistante de gestion', 'Garage Lunel Auto', '2024, 8 semaines', ['Suivi des factures et relances', 'Création d’un tableau de bord Excel']), E('Animatrice de centre de loisirs', 'Ville de Sète', 'Étés 2022 et 2023', ['Encadrement de groupes de 8 à 12 enfants'])],
      form: [F('BUT Gestion des entreprises', 'IUT de Montpellier', '2023 – Aujourd’hui'), F('Baccalauréat général, mention bien', 'Lycée Joffre, Montpellier', '2023'), F('Brevet d’aptitude aux fonctions d’animateur', 'Francas de l’Hérault', '2022')],
      comp: N('Pack Office:88|Comptabilité de base:70|Accueil:90|Canva:85|Classement:80|Rédaction:78'), soft: ['Dynamisme', 'Ponctualité', 'Sens du contact', 'Envie d’apprendre'], lang: L('Français:Langue maternelle:100|Anglais:Bon niveau (B2):72|Espagnol:Intermédiaire (B1):58'), int: ['Danse', 'Bénévolat', 'Séries', 'Pâtisserie'] },
    thomas: { av: 7, prenom: 'Thomas', nom: 'Nguyen', titre: 'Comptable', profil: 'Comptable depuis sept ans en cabinet puis en entreprise, je tiens des dossiers clairs, à l’heure et prêts pour le contrôle. Je cherche un poste avec plus de responsabilités dans la clôture des comptes.',
      tel: '06 39 98 87 51', mail: 'thomas.nguyen@exemple.fr', ville: '67000 Strasbourg', web: 'linkedin.com/in/thomas-nguyen', permis: 'Permis B',
      exp: [E('Comptable unique', 'Brasserie Kronthal, Strasbourg', '2021 – Aujourd’hui', ['Tenue complète et clôtures mensuelles', 'Délai de clôture ramené de 12 à 5 jours', 'Déclarations fiscales et sociales']), E('Collaborateur comptable', 'Cabinet Weiss et Associés, Colmar', '2018 – 2021', ['Portefeuille de 45 dossiers', 'Révision et préparation des bilans']), E('Assistant comptable', 'Menuiserie Hartmann, Sélestat', '2017 – 2018', ['Saisie, rapprochements bancaires et relances'])],
      form: [F('DCG, diplôme de comptabilité et gestion', 'Lycée René-Cassin, Strasbourg', '2014 – 2017'), F('BTS Comptabilité et gestion', 'Lycée Schweitzer, Mulhouse', '2012 – 2014')],
      comp: N('Clôture des comptes:92|Fiscalité:84|Sage et Cegid:90|Excel avancé:88|Paie:72|Analyse des coûts:78'), soft: ['Rigueur', 'Discrétion', 'Respect des délais', 'Esprit d’analyse'], lang: L('Français:Langue maternelle:100|Allemand:Courant:80|Anglais:Professionnel:74'), int: ['Vélo', 'Guitare', 'Potager'] }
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

  function Page(D, S, k, g) { this.D = D; this.S = S; this.k = k; this.g = g; this.els = []; this.bas = 0; this.c = { tx: S.tx || '#2B3440', mu: S.mu || '#6B7480', a: S.a, tr: S.tr || rgba(S.a, 0.22), hd: S.hdc || S.a }; if (S.en) this.c.en = S.en; }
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
      const el = D.photo ? AL.mk.image(D.photo.href, x, y, w, h, { nw: D.photo.nw, nh: D.photo.nh, px: D.photo.px, py: D.photo.py, pz: D.photo.pz }) : AL.mk.image(CV.portrait(D.av || 0, o.fond || rgba(this.S.a, 0.3)), x, y, w, h, { nw: 300, nh: 360, px: 0.5, py: 0.35, pz: 1, ph: 1 });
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
    if (st === 'double') { this.r(x, y, w, 2.4, c.a); const b = this.t(role, t, x, y + 7 * k, w, o); return b + 6 * k; }
    if (st === 'num') { this.t('deco', ('0' + num).slice(-2), x, y - 2, 40, Object.assign({}, o, { color: c.tr, ls: 0, fs: fs * 1.5 })); this.t(role, t, x + 42, y + 3, w - 42, o); return y + this.n(fs * 1.5) * LH + 6 * k; }
    return this.t(role, t, x, y, w, o) + 7 * k; /* simple */
  };

  /* ---------- Rubriques ---------- */
  const COORD = [['tel', 'phone'], ['mail', 'mail'], ['ville', 'mapPin'], ['web', 'link'], ['permis', 'car'], ['autre', 'link'], ['autre2', 'link']];
  const RUB = {
    profil: function (b, x, y, w, o) { return b.t('profil', b.D.profil, x, y, w, { color: b.c.tx, fs: o.fs || 12.4, align: o.align || 'left', italic: o.ital }); },
    contact: function (b, x, y, w, o) {
      const st = o.contact || 'icone', s = b.n(15);
      COORD.forEach(function (q) {
        const v = b.D[q[0]]; if (!v || (o.cles && o.cles.indexOf(q[0]) < 0)) return;
        if (st === 'rond') { const d = b.n(24); b.o(x, y, d, b.c.rd || b.c.a); b.ic(q[1], x + d * 0.23, y + d * 0.23, d * 0.54, b.c.sa || (clair(b.c.rd || b.c.a) ? '#1F2937' : '#FFFFFF')); const h = b.haut(v, w - d - 10, { font: b.S.f, fs: b.n(12), lh: LH }); b.t(q[0], v, x + d + 10, y + Math.max(0, (d - h) / 2), w - d - 10, { fs: 12 }); y += Math.max(d, h) + 7 * b.k; }
        else if (st === 'texte') y = b.t(q[0], v, x, y, w, { fs: 12, align: o.align }) + 4 * b.k;
        else if (st === 'gras') { b.r(x, y + b.n(5), b.n(5), b.n(5), b.c.a); y = b.t(q[0], v, x + 14, y, w - 14, { fs: 12 }) + 6 * b.k; }
        else { b.ic(q[1], x, y + 1, s, b.c.a); y = Math.max(y + s, b.t(q[0], v, x + s + 10, y, w - s - 10, { fs: 12 })) + 7 * b.k; }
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
    const rows = [[]]; let cw = 0;
    l.forEach(function (q) { if (cw && cw + gap + q.w > w) { rows.push([]); cw = 0; } rows[rows.length - 1].push(q); cw += (cw ? gap : 0) + q.w; });
    rows.forEach(function (row, ri) {
      const tot = row.reduce(function (n, q) { return n + q.w; }, 0) + gap * (row.length - 1); let xx = o.align === 'left' ? x : o.align === 'right' ? x + w - tot : x + (w - tot) / 2; let yb = y;
      row.forEach(function (q, i) { if (s) b.ic(q.ic, xx, y + 1, s, b.c.a); yb = Math.max(yb, b.t(q.k, b.D[q.k], xx + (s ? s + 6 : 0), y, q.w - (s ? s + 6 : 0), { fs: o.fs || 11.8 })); if (o.sep && i < row.length - 1) b.r(xx + q.w + gap / 2 - 0.5, y + 2, 1, b.n(12), b.c.tr); xx += q.w + gap; });
      y = yb + (ri < rows.length - 1 ? 5 : 0);
    });
    return y;
  };
  CV.Page = Page; CV.rub = RUB; CV.COORD = COORD;
})(window.AL);
