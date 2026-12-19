/* ================================================================
   EASTER EGG : le grand montage  (↑ ↑ ↓ ↓ ← → ← →)
   ================================================================
   Version « max » : courbe d'intensité, styles de session,
   effets variés, durées dynamiques, climax et final.
   ================================================================ */

(() => {
  'use strict';

  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright'];
  let konamiPos = 0;
  let egg = null;
  let eggPhotos = null;
  const MUSIC_ID = '3YxaaGgTQYM';
  const BAD_FILE = /logo|signature|flag|drapeau|blason|armoiries|map|carte|sceau|icon|symbol|coat of arms|commons-|\.svg/i;
  const RESERVE = 0;

  const rand = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const EGG_TITLE = '✦ MACRON BFF ✦';
  const PHRASES = [
    'MACRON 4 EVER ♥', 'Président un jour, président toujours', 'En marche vers l’infini ★',
    'Le plus beau des présidents', 'Never give up', 'Tu es mon héros', '★ LEGEND ★', 'Respect.',
    'Moment de gloire', 'Ensemble, tout est possible', 'Trop classe', '2017 ✦ à jamais',
    'Le regard qui tue', 'Épique !!!', 'Bring me to life', 'Fan n°1 depuis 2017', 'Charisme niveau 100',
    'Plus fort que le temps', 'Un homme, une légende', 'Rien ne l’arrête', 'La classe à l’état pur',
    'Le boss', 'Boss final', 'Mode légende activé', 'Respect éternel', '♥ Mon idole ♥', 'Inarrêtable',
    'Légendaire', 'L’élégance incarnée', 'Le sourire qui change tout', 'Dédicace à tous mes abonnés',
    'Like & abonne-toi pour la suite !', 'Montage réalisé avec Windows Movie Maker',
    'Merci de ne pas voler mon montage', 'Plz comment ♥', 'Vidéo dédiée à ma prof d’histoire',
    'Si tu lis ça, t’es un vrai', 'Ça, c’est de la politique', 'xX_Macron_Forever_Xx',
    'Attention, ça va être épique', 'La suite au prochain épisode', 'Regarde-moi en 480p',
    'Mon montage préféré (le seul)', 'Au revoir, mais pas adieu...', 'Pouce bleu si t’es d’accord',
    '1000 likes et je fais la partie 2', 'Partie 1/37', 'Abonne-toi, c’est gratuit !',
    'Merci pour les 10 vues !', 'Dédicace à ma mère', 'Dédicace à mon chat',
    'Dédicace à mes potes de la 4ème B', 'Monté un dimanche pluvieux',
    'Rendu en 3 jours (sans exagérer)', 'Mon PC a failli exploser', 'Si ça rame, c’est normal',
    'Pas de droits d’auteur, juste de l’amour', 'Ceci n’est pas un clip officiel',
    'Mets le son à fond !', 'Casque recommandé', 'À regarder en plein écran', 'Qualité HD* (*non)',
    'Exporté en 144p', 'Version longue (non)', 'Effets by Sony Vegas (presque)',
    'Téléchargé sur Dailymotion', 'Envoyé sur MSN à toute ma classe', 'Skyblog : mise à jour !',
    'Mon skyblog va exploser', 'Statut MSN : en train de monter le clip',
    'Copie interdite (sinon je le dis à ma mère)', 'Merci à mon grand frère pour le logiciel',
    'Le logiciel est piraté (chut)', 'Montage 100% fait main', 'Aucun logiciel n’a été maltraité',
    'Windows XP forever', 'Le PC de la famille a beaucoup souffert', 'Le clip que personne n’attendait',
    'Réalisation : moi / Scénario : moi / Budget : 0 €', 'Générique de fin dans 3 ans',
    'Making-of dispo (non)', 'Bêtisier à la fin (non)',
    'Director’s cut (je ne sais pas ce que ça veut dire)', 'Clique sur les pubs pour me soutenir',
    'N’oubliez pas de partager !', 'Copie-colle ça en commentaire', 'Mets ça en statut si t’es fan',
    'Ceci est mon chef-d’œuvre', 'Mon plus beau montage (à ce jour)', '★★★★★', 'Note ce clip !',
    'Dis-moi ce que t’en penses en commentaire', 'Critiquez, mais gentiment', 'Haters gonna hate',
    'Les haters ne comprendront pas', 'Pas de haine ici ♥', 'Positive vibes only',
    'Bonne ambiance garantie', 'La musique monte...', 'Le moment que vous attendiez', 'Le drop arrive',
    '3... 2... 1...', 'Ça va faire mal', 'Prépare-toi', 'Accroche-toi', 'Ça commence maintenant',
    'Tout change ici', 'Le calme avant la tempête', 'La tempête arrive', 'Plus rien ne sera comme avant',
    'Un instant d’éternité', 'Silence... on tourne', 'Action !', 'Coupez ! (non, continuez)',
    'Bande-annonce du siècle', 'Le film de sa vie', 'Saison 1 / épisode 1', 'Générique',
    'Fin de la partie 1', 'À suivre...', 'Épisode final', 'Le grand retour', 'Retour en force',
    'Revenu plus fort', 'Dans la lumière', 'Éclat de génie', 'Éclair de génie', 'Un regard, une époque',
    'Instant magique', 'Toujours debout', 'Debout jusqu’au bout', 'Droit dans les yeux', 'Droit devant',
    'Cap sur demain', 'En avant !', 'Allez, on y va !', 'Les larmes aux yeux',
    'Ça me donne des frissons', 'Frissons garantis', 'Ça pique les yeux (de bonheur)',
    'J’ai pleuré (de rire)', 'Trop d’émotions', 'Mon cœur bat plus vite', 'Mon cœur ♥', '♥♥♥', '★★★',
    '✦✦✦', 'Love', 'Forever', 'Always', 'Together', 'Dream', 'Believe', 'Rise', 'Hope', 'Power', 'Glory',
    'Victory', 'Legend', 'Hero', 'Style', 'Swag', 'Class', 'Wow', 'OMG', 'LOL', 'XD', 'MDR', 'PTDR',
    'Lol de ouf', 'Trop fort', 'Trop beau', 'Trop bien', 'Trop de swag', 'Trop swag pour toi', 'YOLO',
    'Swag niveau président', 'Hype', 'Good vibes', 'Epic win', 'GG', 'GG WP', 'Level up !',
    'Niveau supérieur', 'Critical hit !', 'Combo !', 'Perfect !', 'Achievement unlocked',
    'Succès débloqué : être président', 'Quête accomplie', 'Mission réussie', 'Respawn', 'Press start',
    'Insert coin', 'Game on', 'Boss battle', 'Continuer ? Oui', 'Sauvegarde automatique',
    'Chargement du charisme... 99%', 'Charisme : MAX', 'Style : MAX', 'Stats : toutes au max',
    'Débloqué !', 'Bonus : +10 en classe', '2017 ♥', '2018 ✦', '2019 ♥', '2020, une année mémorable',
    '2022 ✦', '2023 ✦', '2024 ✦', '2025 ✦', '2026 ✦', 'Depuis 2017', 'Toujours là',
    'Dans 10 ans, on s’en souviendra', 'Dans 100 ans, on en parlera', 'Pour l’Histoire',
    'Pour la postérité', 'Page d’Histoire', 'Dans les livres d’Histoire',
    'Prof d’histoire, regarde ça !', 'Chapitre 1', 'Chapitre 2', 'Chapitre final', 'Interlude',
    'Entracte', 'Vive la France !', 'Fier d’être français', 'Liberté, égalité, fraternité ✦',
    'Allez les Bleus !', 'En marche !', 'Bleu, blanc, rouge', 'Paris, je t’aime', 'L’Élysée vous attend',
    'Baguette power', 'Made in France', 'Bonjour, bonsoir', 'Salut les amis !',
    'Coucou tout le monde !', 'Hey les gars', 'Yo la team', 'Salut à tous, c’est moi !',
    'Ce montage a été validé par ma grand-mère', 'Aucun pigeon n’a été blessé', 'Le pigeon approuve',
    'Ma grand-mère adore', 'Mon chat a validé le montage', 'Mon chien a regardé 2 secondes',
    'Mon voisin : « c’est quoi cette musique ? »', 'Mes parents m’ont dit d’éteindre l’ordi',
    'Encore 5 minutes et j’éteins', 'Il est 2 h du matin', 'Devoirs ? Plus tard',
    'J’ai pas fini mes devoirs mais bon', 'Excusez-moi pour la qualité', 'Dsl pour les fôtes',
    'Sa va être trop bien', 'C’est de la balle', 'C’est du lourd', 'Ça déchire', 'Ça tue', 'Ça roule',
    'Ça gère', 'Ça claque', 'Ça envoie du lourd', 'Grave stylé', 'Mortel', 'Génial !', 'Ouf', 'Dingue',
    'Incroyable mais vrai', 'Je rêve ou quoi ?', 'Pince-moi, je rêve', 'Non mais allô ?',
    'Tout simplement', 'Sans commentaire', 'Rien à dire', 'Chapeau bas', 'Chapeau, l’artiste', 'Bravo !',
    'Félicitations', 'Standing ovation', 'Applaudissements', 'Tonnerre d’applaudissements', 'Rideau !',
    'Merci, merci, merci', 'Merci d’avoir regardé ♥', 'Merci à tous', 'À bientôt pour la partie 2',
    'Salut, à la prochaine !', 'Bisous ♥', 'Gros bisous à tous', 'Big up à tous mes potes',
    'Big up à ma team', 'Peace ✌', 'Peace & love', 'Love ya', 'Stay cool', 'Reste cool', 'Reste fort',
    'Reste fidèle', 'Garde la foi', 'Crois en tes rêves', 'Poursuis tes rêves', 'Rêve grand',
    'Vise haut', 'Sois toi-même', 'Cours après tes rêves', 'On lâche rien !', 'Ne lâche rien',
    'Jamais sans mon charisme', 'Chaque jour compte', 'Carpe diem', 'Il faut y croire', 'On y croit !',
    'Tout est possible', 'Impossible n’est pas français', 'Les rêves deviennent réalité',
    'Un pas après l’autre', 'Pas à pas', 'Doucement mais sûrement', 'La patience est une vertu',
    'Le temps passe...', 'Le temps file', 'Tic tac tic tac', 'Il est temps', 'Maintenant ou jamais',
    'C’est maintenant', 'C’est ici que tout se joue', 'Écrit dans les étoiles', 'Sous les projecteurs',
    'Les caméras tournent', 'Flash ! Flash ! Flash !', 'Photo officielle', 'Pose de légende',
    'La pose parfaite', 'Le meilleur angle', 'Regard de braise', 'Regard d’aigle', 'Cheveux au vent',
    'Costume cravate', 'Cravate niveau 100', 'Le costume qui fait tout', 'Toujours bien habillé',
    'Swag en costume', 'La chemise blanche', 'Poignée de main de légende', 'Un sourire, un monde',
    'Sourire éclatant', 'Mimique de génie', 'Tête de gagnant', 'Tête de président',
    'Dégaine de président', 'Démarche de président', 'Aura de président', 'Toujours à l’heure',
    'Attention : trop de classe', 'Danger : charisme élevé', 'Zone de swag', 'Alerte au charisme',
    'Alerte à la légende', 'Ceci n’est pas un exercice', 'Information importante : il est génial',
    'Breaking news : c’est beau', 'Édition spéciale', 'Flash info', 'En direct de mon salon',
    'Live depuis ma chambre', 'Reportage exclusif', 'Exclusivité mondiale', 'Révélation', 'Scoop',
    'Top 1', 'Top 10 des plus beaux moments', 'Classement : 1er', 'Numéro 1', 'Médaille d’or',
    'Trophée du meilleur clip', 'Oscar du meilleur montage', 'César du meilleur montage',
    'Palme d’or (autoproclamée)', 'Prix du public (ma mère)', 'Élu meilleur montage par moi-même',
    'Nominé aux Oscars (dans ma tête)', 'Clip certifié disque d’or', 'Plus de vues que ma sœur',
    'Presque viral', 'En route vers le million de vues', 'Bientôt sur MTV',
    'Diffusé sur la chaîne de ma chambre', 'Mixé dans ma chambre', 'Studio : ma chambre',
    'Produit par ma chambre', 'Distribué par MSN', 'Avec la participation de mon copain Théo',
    'Remerciements : ma souris', 'Le bruit du ventilateur n’est pas inclus',
    'Pardon pour le grésillement', 'Le micro de mon casque est cassé', 'Si t’entends rien, c’est normal',
    'Fait avec amour et patience', 'Ça m’a pris tout l’après-midi', 'Édité avec passion',
    'Monté avec le cœur', 'Fait par un fan, pour les fans', 'Pour tous les fans', 'Team Macron',
    'Fan club officiel (1 membre)', 'Fan club : 2 membres maintenant', 'Rejoins la team !',
    'Inscris-toi au fan club', 'Le fan club recrute', 'Bienvenue dans le fan club', 'Welcome ♥',
    'Bienvenue', 'Bonne visite', 'Installe-toi, ça va durer', 'Reste jusqu’à la fin',
    'Ne pars pas, le meilleur arrive', 'Le meilleur est à venir', 'Tu n’as encore rien vu',
    'Attends la suite', 'Accroche-toi à ton siège', 'Ça va secouer', 'Le plus beau moment arrive',
    'Les yeux sur l’écran', 'Ouvre grand les yeux', 'Regarde bien', 'Regarde ça !', 'Regardez !',
    'Incroyable !', 'Magnifique', 'Sublime', 'Parfait', 'Splendide', 'Majestueux', 'Impérial', 'Royal',
    'Grandiose', 'Monumental', 'Phénoménal', 'Spectaculaire', 'Fantastique', 'Extraordinaire',
    'Exceptionnel', 'Hors du commun', 'Unique au monde', 'Une légende vivante', 'Un monument',
    'Un phénomène', 'Un génie', 'Un artiste', 'Un champion', 'Un vrai', 'Le vrai', 'Le seul, l’unique',
    'Toujours au top', 'Au sommet', 'Tout là-haut', 'Plus haut, plus fort', 'Plus loin', 'Toujours plus',
    'Encore plus fort', 'À fond !', 'À fond la forme', 'À fond les ballons', 'Full power',
    'Turbo activé', 'Mode turbo', 'Mode boss', 'Mode président', 'Mode épique', 'Mode cinéma',
    'Mode légende : ON'
  ];
  const FONTS = [
    "Impact, 'Arial Black', sans-serif",
    "'Comic Sans MS', 'Comic Neue', cursive",
    "Georgia, 'Times New Roman', serif",
    "'Trebuchet MS', Verdana, sans-serif",
    "'Courier New', monospace"
  ];
  const TINTS = ['#ff3d81', '#3d7bff', '#9b3dff', '#ffb83d', '#22e6c4', '#ff5a36'];
  const TEXT_COLORS = ['#ffffff', '#ffeb3b', '#ff80ab', '#80d8ff', '#b9f6ca'];
  const TEXT_FX = ['pop', 'slide', 'shake', 'rainbow', 'zoom', 'bounce', 'glitch', 'flip', 'typewriter'];
  const TEXT_ST = ['', '', 'st-band', 'st-outline', 'st-wide', 'st-italic'];
  const PIC_FX = ['zoom', 'left', 'right', 'drop', 'spin', 'flip', 'up', 'bounce', 'blur', 'swing', 'skew'];
  const PIC_FRAMES = ['pf-white', 'pf-white', 'pf-polaroid', 'pf-neon', 'pf-none'];
  const PIC_FILTERS = ['grayscale(1) contrast(1.15)', 'sepia(.8)', 'saturate(1.8) contrast(1.15)', 'contrast(1.2) brightness(1.1) hue-rotate(-15deg)'];
  const INS = ['fade', 'circle', 'wipel', 'wiped', 'zoom', 'flip', 'pageflip'];
  const OUTS = ['fade', 'zoom', 'left', 'right', 'blur', 'spin', 'pageflip'];
  const SPARKS = ['★', '✦', '♥', '♪', '✧'];

  // Pondérations par défaut des types de scène
  const BASE_TYPES = [['single', 24], ['multi', 38], ['full', 14], ['split', 10], ['burst', 8], ['text', 6], ['duo', 6]];

  // Styles de session : chaque style pondère les effets
  const STYLES = {
    epic: {
      types: [['single', 14], ['multi', 30], ['full', 22], ['split', 10], ['burst', 18], ['text', 6], ['duo', 4]],
      picFx: ['zoom', 'drop', 'spin', 'flip', 'up', 'bounce'],
      textFx: ['pop', 'zoom', 'bounce', 'flip', 'slide'],
      frames: ['pf-white', 'pf-neon', 'pf-white'],
      dur: [2200, 3600],
      deco: ['leak', 'scan', 'none']
    },
    vhs: {
      types: [['single', 20], ['multi', 34], ['full', 10], ['split', 14], ['burst', 12], ['text', 8], ['duo', 6]],
      picFx: ['blur', 'skew', 'swing', 'drop', 'left', 'right'],
      textFx: ['glitch', 'shake', 'slide', 'pop'],
      frames: ['pf-none', 'pf-white'],
      dur: [1800, 3000],
      deco: ['scan', 'scan', 'none']
    },
    polaroid: {
      types: [['single', 30], ['multi', 40], ['full', 6], ['split', 6], ['burst', 4], ['text', 6], ['duo', 12]],
      picFx: ['swing', 'drop', 'bounce', 'zoom', 'right'],
      textFx: ['pop', 'typewriter', 'slide'],
      frames: ['pf-polaroid', 'pf-polaroid', 'pf-white'],
      dur: [2600, 4200],
      deco: ['leak', 'none', 'none']
    },
    club: {
      types: [['single', 12], ['multi', 28], ['full', 14], ['split', 16], ['burst', 18], ['text', 8], ['duo', 6]],
      picFx: ['spin', 'flip', 'zoom', 'left', 'right', 'skew'],
      textFx: ['rainbow', 'glitch', 'bounce', 'zoom', 'pop'],
      frames: ['pf-neon', 'pf-neon', 'pf-none'],
      dur: [1800, 3000],
      deco: ['leak', 'scan', 'none']
    },
    random: {
      types: BASE_TYPES,
      picFx: PIC_FX,
      textFx: TEXT_FX,
      frames: PIC_FRAMES,
      dur: [2400, 3800],
      deco: ['leak', 'scan', 'none', 'none']
    }
  };

  // Emplacements des photos (inchangés, ne se chevauchent jamais)
  const LAYOUTS = {
    land: {
      1: [[{ l: 6, t: 6, w: 88, h: 88, r: 0 }]],
      2: [[{ l: 3, t: 10, w: 46, h: 80, r: -2 }, { l: 51, t: 10, w: 46, h: 80, r: 2 }],
          [{ l: 2, t: 12, w: 36, h: 76, r: -2 }, { l: 40, t: 8, w: 58, h: 84, r: 1 }],
          [{ l: 2, t: 8, w: 58, h: 84, r: -1 }, { l: 62, t: 12, w: 36, h: 76, r: 2 }]],
      3: [[{ l: 1, t: 10, w: 32, h: 70, r: -2 }, { l: 34, t: 22, w: 32, h: 70, r: 1 }, { l: 67, t: 10, w: 32, h: 70, r: 2 }],
          [{ l: 2, t: 8, w: 56, h: 84, r: -1 }, { l: 60, t: 6, w: 38, h: 44, r: 2 }, { l: 60, t: 50, w: 38, h: 44, r: -2 }]],
      4: [[{ l: 2, t: 4, w: 47, h: 45, r: -1 }, { l: 51, t: 4, w: 47, h: 45, r: 1 }, { l: 2, t: 51, w: 47, h: 45, r: 1 }, { l: 51, t: 51, w: 47, h: 45, r: -1 }]]
    },
    port: {
      1: [[{ l: 4, t: 8, w: 92, h: 84, r: 0 }]],
      2: [[{ l: 8, t: 3, w: 84, h: 45, r: -2 }, { l: 8, t: 52, w: 84, h: 45, r: 2 }],
          [{ l: 4, t: 3, w: 92, h: 56, r: -1 }, { l: 14, t: 61, w: 72, h: 36, r: 2 }]],
      3: [[{ l: 10, t: 2, w: 80, h: 31, r: -2 }, { l: 10, t: 34, w: 80, h: 31, r: 1 }, { l: 10, t: 67, w: 80, h: 31, r: -1 }],
          [{ l: 4, t: 2, w: 92, h: 48, r: -1 }, { l: 3, t: 52, w: 46, h: 44, r: 2 }, { l: 51, t: 52, w: 46, h: 44, r: -2 }]],
      4: [[{ l: 3, t: 4, w: 46, h: 45, r: -1 }, { l: 51, t: 4, w: 46, h: 45, r: 1 }, { l: 3, t: 51, w: 46, h: 45, r: 1 }, { l: 51, t: 51, w: 46, h: 45, r: -1 }]]
    }
  };

  // ============================================================
  // PHOTOS
  // ============================================================
  async function fetchMacronPhotos() {
    if (eggPhotos) return eggPhotos;
    const api = (host, extra) => `https://${host}/w/api.php?action=query&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280`
      + `&format=json&formatversion=2&origin=*&${extra}`;
    const search = (term, off) => api('commons.wikimedia.org', 'generator=search&gsrnamespace=6&gsrlimit=50&gsroffset='
      + off + '&gsrsearch=' + encodeURIComponent(term));
    const urls = [
      { u: api('fr.wikipedia.org', 'generator=images&gimlimit=50&titles=' + encodeURIComponent('Emmanuel Macron')), sure: true },
      { u: api('commons.wikimedia.org', 'generator=categorymembers&gcmtype=file&gcmlimit=50&gcmtitle='
        + encodeURIComponent('Category:Emmanuel Macron')), sure: true }
    ];
    [0, 50, 100, 150, 200, 250].forEach((off) => urls.push({ u: search('Emmanuel Macron', off), sure: false }));
    const results = await Promise.allSettled(urls.map((x) => fetch(x.u).then((r) => r.json())));
    const found = new Set();
    results.forEach((r, idx) => {
      if (r.status !== 'fulfilled') return;
      ((r.value.query && r.value.query.pages) || []).forEach((pg) => {
        const ii = pg.imageinfo && pg.imageinfo[0];
        if (!ii || ii.mime !== 'image/jpeg' || BAD_FILE.test(pg.title)) return;
        if (!urls[idx].sure && !/macron/i.test(pg.title)) return;
        if (ii.width < 500 || ii.height < 400) return;
        const src = ii.thumburl || (ii.width <= 2500 ? ii.url : null);
        if (src) found.add(src);
      });
    });
    eggPhotos = [...found];
    return eggPhotos;
  }

  async function fallbackPhotos() {
    try {
      const r = await fetch('https://fr.wikipedia.org/api/rest_v1/page/summary/Emmanuel_Macron');
      const j = await r.json();
      return j.originalimage ? [j.originalimage.source] : [];
    } catch (e) {
      return [];
    }
  }

  function makeDeck(list) {
    let deck = [], last = null;
    return () => {
      if (!deck.length) {
        deck = shuffle([...list]);
        const n = deck.length;
        if (n > 1 && deck[n - 1] === last) { [deck[0], deck[n - 1]] = [deck[n - 1], deck[0]]; }
      }
      last = deck.pop();
      return last;
    };
  }

  const loadPic = (src) => new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = src;
  });

  // ============================================================
  // MUSIQUE
  // ============================================================
  let ytLoading = null;
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytLoading) return ytLoading;
    ytLoading = new Promise((ok) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); ok(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { ytLoading = null; ok(null); };
      document.head.appendChild(s);
    });
    return ytLoading;
  }

  async function startMusic(me, holder) {
    const YT = await loadYT();
    if (!YT || egg !== me) return;
    const target = document.createElement('div');
    holder.appendChild(target);
    me.player = new YT.Player(target, {
      width: '2', height: '2', videoId: MUSIC_ID,
      playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1 },
      events: {
        onReady: (e) => {
          try { e.target.playVideo(); } catch (err) { /* ignoré */ }
          // Durée connue : on la transmet à la boucle d'intensité
          try {
            const d = e.target.getDuration();
            if (d && d > 10 && egg === me) me.totalMs = d * 1000;
          } catch (err) { /* ignoré */ }
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING && egg === me) {
            try {
              const d = e.target.getDuration();
              if (d && d > 10 && !me.totalMs) me.totalMs = d * 1000;
            } catch (err) { /* ignoré */ }
          }
          if (e.data === YT.PlayerState.ENDED) setTimeout(() => { if (egg === me) closeEgg(true); }, 0);
        }
      }
    });
  }

  function restartMusic() {
    const p = egg && egg.player;
    if (!p) return;
    try { p.seekTo(0, true); p.playVideo(); } catch (e) { /* ignoré */ }
  }

  // ============================================================
  // SCÈNES
  // ============================================================
  const mkDiv = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
  const wpick = (table) => {
    let r = Math.random() * table.reduce((s, x) => s + x[1], 0);
    for (const [k, w] of table) { if ((r -= w) < 0) return k; }
    return table[0][0];
  };

  function fitBox(cls, src, blur) {
    const box = mkDiv(cls + (blur ? ' has-blur' : ''));
    box.style.setProperty('--img', `url("${src}")`);
    const fit = mkDiv('egg-fit');
    fit.style.backgroundImage = `url("${src}")`;
    box.appendChild(fit);
    return box;
  }

  // style = { picFx, frames, textFx } de la session
  function addFramed(area, areaH, pics, cells, style, intensity) {
    const frame = rand(style.frames);
    const neon = rand(TINTS);
    pics.forEach((im, i) => {
      const c = cells[i];
      const cell = mkDiv('egg-cell');
      cell.style.cssText = `left:${c.l}%;top:${c.t}%;width:${c.w}%;height:${c.h}%`;
      const cw = (innerWidth * c.w / 100 - 24) * 0.9;
      const ch = (areaH * c.h / 100 - 40) * 0.9;
      const k = Math.min(cw / im.naturalWidth, ch / im.naturalHeight, 1.6);
      const pic = document.createElement('img');
      pic.src = im.src; pic.alt = 'Emmanuel Macron';
      pic.className = `egg-pic fx-${rand(style.picFx)} ${frame}`;
      pic.style.width = Math.max(40, Math.round(im.naturalWidth * k)) + 'px';
      pic.style.setProperty('--r', (c.r + (Math.random() * 2 - 1)).toFixed(1) + 'deg');
      pic.style.setProperty('--neon', neon);
      // au climax, les animations sont un peu plus rapides et décalées
      pic.style.animationDelay = (i * (0.18 - 0.08 * intensity)) + 's';
      if (Math.random() < 0.25 + 0.25 * intensity) pic.style.filter = rand(PIC_FILTERS);
      cell.appendChild(pic);
      area.appendChild(cell);
    });
  }

  function buildText(phrase, big, pos, style, intensity) {
    const st = rand(TEXT_ST);
    const fx = rand(style.textFx);
    const t = mkDiv(`egg-text pos-${pos} tx-${fx} ${st}${big ? ' big' : ''}`);
    t.textContent = phrase;
    t.style.fontFamily = rand(FONTS);
    t.style.color = rand(TEXT_COLORS);
    if (st === 'st-band') t.style.background = rand(TINTS);
    t.style.setProperty('--tr', (Math.random() * (4 + 4 * intensity) - (2 + 2 * intensity)).toFixed(1) + 'deg');
    // au climax, certains textes « tapent » plus vite
    if (fx === 'typewriter') t.style.animationDuration = (0.7 - 0.3 * intensity).toFixed(2) + 's, .6s';
    return t;
  }

  // intensity ∈ [0,1] : courbe d'intensité (0 = calme, 1 = climax)
  function buildScene(type, pics, phrase, style, intensity, phase) {
    const port = innerHeight > innerWidth;
    const o = port ? 'port' : 'land';
    const sc = mkDiv('egg-scene' + (Math.random() < 0.1 + 0.35 * intensity ? ' quake' : ''));
    let ms = 0;

    // Durée : alternance court/long, plus courte au climax
    const [dmin, dmax] = style.dur;
    const base = dmin + Math.random() * (dmax - dmin);
    const short = Math.random() < 0.3 + 0.3 * intensity;
    ms = short ? base * 0.55 : base * (1.05 - 0.15 * intensity);

    const big = type === 'text';
    const pos = big ? 'mid' : rand(['top', 'bottom', 'bottom', 'mid', 'diag']);
    const reserve = phrase && !big ? RESERVE : 0;
    const area = mkDiv('egg-area');
    area.style.top = pos === 'top' ? reserve + '%' : '0';
    area.style.bottom = pos === 'bottom' ? reserve + '%' : '0';
    const areaH = innerHeight * (1 - reserve / 100);

    const bg = mkDiv('egg-bg ' + rand(['', '', 'bg-bw', 'bg-sepia', 'bg-hue']));
    bg.style.backgroundImage = `url("${pics[0].src}")`;
    bg.style.setProperty('--h', Math.floor(Math.random() * 360) + 'deg');
    const tint = mkDiv('egg-tint');
    tint.style.background = `linear-gradient(${Math.floor(Math.random() * 360)}deg, ${rand(TINTS)}, ${rand(TINTS)})`;
    sc.append(bg, tint, area);

    if (type === 'single') addFramed(area, areaH, pics, rand(LAYOUTS[o][1]), style, intensity);
    else if (type === 'multi') addFramed(area, areaH, pics, rand(LAYOUTS[o][pics.length] || LAYOUTS[o][1]), style, intensity);
    else if (type === 'duo') {
      // une grande photo + la même en petit polaroïd, façon souvenir
      addFramed(area, areaH, [pics[0]], rand(LAYOUTS[o][1]), style, intensity);
      if (pics[1]) {
        const cell = mkDiv('egg-cell egg-duo');
        cell.style.cssText = 'left:62%;top:62%;width:34%;height:36%';
        const pic = document.createElement('img');
        pic.src = pics[1].src; pic.alt = 'Emmanuel Macron';
        pic.className = `egg-pic fx-${rand(style.picFx)} pf-polaroid`;
        pic.style.width = '100%';
        pic.style.setProperty('--r', (Math.random() * 8 - 4).toFixed(1) + 'deg');
        pic.style.animationDelay = '.25s';
        cell.appendChild(pic);
        area.appendChild(cell);
      }
    } else if (type === 'full') {
      const f = fitBox('egg-full', pics[0].src, false);
      f.style.transformOrigin = rand(['20% 20%', '80% 30%', '50% 85%', 'center']);
      area.appendChild(f);
    } else if (type === 'split') {
      const s = mkDiv('egg-split' + (port ? ' col' : ''));
      pics.forEach((im, i) => {
        const d = fitBox('egg-strip', im.src, true);
        d.style.setProperty(port ? '--sy' : '--sx', i % 2 ? '100%' : '-100%');
        d.style.animationDelay = (i * (0.12 - 0.05 * intensity)) + 's';
        s.appendChild(d);
      });
      area.appendChild(s);
    } else if (type === 'burst') {
      pics.forEach((im, i) => {
        const b = fitBox('egg-blip', im.src, true);
        b.style.animationDelay = (i * (0.35 - 0.15 * intensity)) + 's';
        area.appendChild(b);
      });
      ms = pics.length * (350 - 120 * intensity) + 700;
    } else if (type === 'text') ms = 2000 - 500 * intensity;

    // Décor : plus présent au climax
    const decoTable = style.deco.map((d) => [d, d === 'none' ? Math.max(0.2, 1.6 - intensity) : 1 + intensity]);
    const nDeco = Math.random() < 0.4 + 0.4 * intensity ? 2 : 1;
    for (let i = 0; i < nDeco; i++) {
      const d = wpick(decoTable);
      if (d === 'none') continue;
      const x = mkDiv('egg-deco deco-' + d);
      x.style.setProperty('--lx', Math.floor(Math.random() * 100) + '%');
      x.style.setProperty('--ly', Math.floor(Math.random() * 100) + '%');
      sc.appendChild(x);
    }

    // Flash : de plus en plus fréquent vers le climax
    if (Math.random() < 0.2 + 0.6 * intensity) sc.appendChild(mkDiv('egg-flash' + (intensity > 0.75 ? ' flash-hard' : '')));

    // Pluie d'étoiles/cœurs au climax
    if (intensity > 0.6 && Math.random() < 0.5) {
      const rain = mkDiv('egg-rain');
      const n = 6 + Math.floor(intensity * 8);
      for (let i = 0; i < n; i++) {
        const sp = document.createElement('span');
        sp.textContent = rand(SPARKS);
        sp.style.left = (Math.random() * 100) + '%';
        sp.style.animationDelay = (Math.random() * 0.6) + 's';
        sp.style.fontSize = (0.8 + Math.random() * 1.4).toFixed(2) + 'rem';
        rain.appendChild(sp);
      }
      sc.appendChild(rain);
    }

    // Secousse renforcée au climax
    if (intensity > 0.8 && Math.random() < 0.4) sc.classList.add('quake-hard');

    // Coloration cyclique de la scène au climax
    if (intensity > 0.7 && Math.random() < 0.35) sc.classList.add('colorcycle');

    if (phrase) sc.appendChild(buildText(phrase, big, pos, style, intensity));

    // Phase finale : fondu au blanc/rouge
    if (phase === 'final') sc.classList.add('final-burn');

    return { el: sc, ms: Math.max(900, ms) };
  }

  // ============================================================
  // OUVRIR / FERMER
  // ============================================================
  async function openEgg() {
    if (egg) return;
    const el = mkDiv('egg');
    const stage = mkDiv('egg-stage');

    const sparkles = mkDiv('egg-sparkles');
    for (let i = 0; i < 22; i++) {
      const s = document.createElement('span');
      s.textContent = rand(SPARKS);
      s.style.left = (Math.random() * 100) + '%';
      s.style.fontSize = (0.8 + Math.random() * 1.6).toFixed(2) + 'rem';
      s.style.animationDuration = (6 + Math.random() * 8).toFixed(1) + 's';
      s.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
      sparkles.appendChild(s);
    }
    const vignette = mkDiv('egg-vignette');

    const mark = mkDiv('egg-mark');
    mark.textContent = 'montage by xX_FanDeMacron_Xx ✦';

    const close = document.createElement('button');
    close.className = 'egg-close'; close.type = 'button'; close.textContent = '✕';
    close.setAttribute('aria-label', 'Fermer le montage');
    close.addEventListener('click', () => closeEgg());

    const holder = mkDiv('egg-music');

    const bar = mkDiv('egg-bar');
    const hint = document.createElement('span'); hint.textContent = 'Échap pour fermer';
    const again = document.createElement('button');
    again.type = 'button'; again.className = 'egg-again'; again.textContent = '♪ pas de son ? clique ici';
    again.addEventListener('click', restartMusic);
    bar.append(hint, again);

    el.append(stage, sparkles, vignette, mark, close, bar, holder);
    document.body.appendChild(el);
    egg = { el, timer: 0, player: null, totalMs: 0 };
    const me = egg;
    requestAnimationFrame(() => el.classList.add('open'));
    startMusic(me, holder);

    let list = await fetchMacronPhotos();
    if (egg !== me) return;
    if (!list.length) {
      list = await fallbackPhotos();
      if (egg !== me || !list.length) return;
    }

    // Style de session tiré une fois
    const styleName = rand(['epic', 'vhs', 'polaroid', 'club', 'random', 'random']);
    const style = STYLES[styleName];
    el.dataset.style = styleName;

    const draw = makeDeck(list);
    const phrases = shuffle([...PHRASES]);
    let p = 0, first = true, prev = null, lastType = '', errors = 0;
    const startAt = performance.now();

    // Temps écoulé rapporté à la durée totale (estimée si inconnue)
    const elapsed = () => {
      const total = me.totalMs || 210000; // 3 min 30 par défaut
      return clamp((performance.now() - startAt) / total, 0, 1);
    };

    const next = async () => {
      if (egg !== me) return;
      const t = elapsed();
      const phase = t > 0.9 ? 'final' : t > 0.68 ? 'climax' : t < 0.15 ? 'intro' : 'body';
      // intensité : montée progressive, pic au climax, léger repli au final
      const intensity = phase === 'intro' ? 0.15 + t
        : phase === 'climax' ? 0.9 + 0.1 * Math.random()
        : phase === 'final' ? 0.7
        : 0.35 + 0.45 * ((t - 0.15) / 0.53);

      let type = first ? 'single' : wpick(style.types);
      // au climax, on force plus de burst/flash ; au début, plus de single/text
      if (phase === 'climax' && Math.random() < 0.5) type = rand(['burst', 'multi', 'full', 'split']);
      if (phase === 'intro' && Math.random() < 0.6) type = rand(['single', 'text', 'duo']);
      while (!first && type === lastType) type = wpick(style.types);

      const sizes = {
        single: 1, full: 1, text: 1,
        duo: 2,
        multi: 2 + Math.floor(Math.random() * 3),
        split: 2 + Math.floor(Math.random() * 2),
        burst: 4 + Math.floor(Math.random() * 2)
      };
      const n = Math.min(sizes[type], list.length);
      if (n < 2 && ['multi', 'split', 'burst', 'duo'].includes(type)) type = 'single';

      const pics = [];
      for (let round = 0; round < 4 && pics.length < n; round++) {
        const got = await Promise.all(Array.from({ length: n - pics.length }, () => loadPic(draw())));
        got.forEach((g) => { if (g) pics.push(g); });
        if (egg !== me) return;
      }
      if (!pics.length) {
        if (++errors > 3) return;
        me.timer = setTimeout(next, 500);
        return;
      }
      errors = 0;

      let phrase;
      if (first) phrase = EGG_TITLE;
      else if (phase === 'final') phrase = rand(['Merci d’avoir regardé ♥', 'À bientôt pour la partie 2', 'Merci à tous', 'Générique de fin', 'Fin de la partie 1']);
      else phrase = (type === 'text' || Math.random() < 0.7 ? phrases[p++ % phrases.length] : '');

      const { el: sc, ms } = buildScene(type, pics, phrase, style, intensity, phase);

      // Transition : plus de variété au climax
      if (prev && Math.random() < 0.35 + 0.25 * intensity) {
        sc.classList.add('in-none');
        stage.insertBefore(sc, prev);
        prev.classList.add('out-' + rand(OUTS));
      } else {
        sc.classList.add('in-' + (first ? 'fade' : rand(INS)));
        stage.appendChild(sc);
      }
      if (prev) { const old = prev; setTimeout(() => old.remove(), 900); }
      prev = sc;
      first = false;
      lastType = type;
      me.timer = setTimeout(next, ms);
    };
    next();
  }

  function closeEgg(soft) {
    if (!egg) return;
    const { el, timer, player } = egg;
    clearTimeout(timer);
    egg = null;
    try { if (player && player.destroy) player.destroy(); } catch (e) { /* ignoré */ }
    if (soft) {
      el.classList.remove('open');
      setTimeout(() => el.remove(), 600);
    } else {
      el.remove();
    }
  }

  // ============================================================
  // CODE KONAMI
  // ============================================================
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };

    if (egg) { if (k === 'escape') closeEgg(); stop(); return; }

    if (k === KONAMI[konamiPos]) {
      konamiPos++;
      if (konamiPos === KONAMI.length) { konamiPos = 0; stop(); openEgg(); return; }
      if (konamiPos >= 2) stop();
    } else {
      konamiPos = (k === KONAMI[0]) ? 1 : 0;
    }
  }, true);
})();
