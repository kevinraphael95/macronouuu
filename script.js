/* ================================================================
   MACRON OU… ? : guide de lecture
   ================================================================
   LE JEU
   ------
   Macron est face à un dirigeant tiré au hasard via Wikidata (un pays au hasard puis un de ses
   dirigeants, ou un pape), ou dans la liste choisie ci-dessous. On choisit, deux compteurs
   montent : « Macron préféré à X dirigeants » / « Y dirigeants préférés
   à Macron ». Chaque adversaire n'apparaît qu'une fois, sauf si on le
   passe et qu'il ne reste plus que des adversaires passés.

   ORGANISATION DU FICHIER
   -----------------------
   1. DONNÉES       La liste des dirigeants (une ligne = un dirigeant).
   2. ÉTAT          Scores, historique, filtre (sauvegardés dans le navigateur).
   3. PHOTOS        Recherche de la photo sur Wikipédia + cache.
   4. OUTILS        Filtres, tirage au hasard.
   5. AFFICHAGE     Cartes, compteurs, historique.
   6. ACTIONS       Choisir, passer, annuler, réinitialiser.
   7. ÉVÉNEMENTS    Clavier et boutons.

   POUR AJOUTER UN DIRIGEANT
   -------------------------
   Ajoute une ligne dans RAW :
     nom | pays | fonction | période | année de début | c (chef) ou p (pape)
   Si la mauvaise photo apparaît, ajoute un 7e champ : le texte à chercher
   sur Wikipédia (ex. « François pape Jorge Bergoglio »), ou, avec un « = »
   devant, le titre exact de la page (ex. « =Élisabeth Ire (reine d'Angleterre) »).
   ================================================================ */

(() => {
  'use strict';

  // ============================================================
  // 1. DONNÉES : nom | pays | fonction | période | année de début | type | (recherche photo)
  // ============================================================
  const RAW = `
Khéops|Égypte|Pharaon|vers 2589–2566 av. J.-C.|-2589|c
Hammourabi|Babylone|Roi de Babylone|vers 1792–1750 av. J.-C.|-1792|c
Ramsès II|Égypte|Pharaon|vers 1279–1213 av. J.-C.|-1279|c
Cyrus II le Grand|Perse|Roi de Perse|559–530 av. J.-C.|-559|c
Périclès|Athènes|Stratège d'Athènes|vers 443–429 av. J.-C.|-443|c
Alexandre le Grand|Macédoine|Roi de Macédoine|336–323 av. J.-C.|-336|c
Ashoka|Inde|Empereur maurya|vers 268–232 av. J.-C.|-268|c
Qin Shi Huang|Chine|Premier empereur de Chine|221–210 av. J.-C.|-221|c
Vercingétorix|Gaule|Chef gaulois|siège d'Alésia, 52 av. J.-C.|-52|c
Cléopâtre VII|Égypte|Reine d'Égypte|51–30 av. J.-C.|-51|c
Jules César|Rome|Dictateur romain|49–44 av. J.-C.|-49|c
Auguste|Rome|Empereur romain|27 av. J.-C.–14|-27|c|=Auguste
Néron|Rome|Empereur romain|54–68|54|c
Marc Aurèle|Rome|Empereur romain|161–180|161|c
Constantin Ier|Rome|Empereur romain|306–337|306|c
Attila|Huns|Roi des Huns|434–453|434|c
Léon Ier le Grand|Rome|Pape|440–461|440|p|=Léon Ier (pape)
Justinien Ier|Byzance|Empereur byzantin|527–565|527|c
Grégoire Ier|Rome|Pape|590–604|590|p|=Grégoire Ier (pape)
Haroun al-Rachid|Califat abbasside|Calife|786–809|786|c
Charlemagne|Francs|Roi des Francs, empereur|768–814|768|c
Léon III|Rome|Pape|795–816|795|p|=Léon III (pape)
Alfred le Grand|Wessex|Roi du Wessex|871–899|871|c
Otton Ier|Saint-Empire|Empereur romain germanique|962–973|962|c
Hugues Capet|France|Roi des Francs|987–996|987|c
Guillaume le Conquérant|Angleterre|Roi d'Angleterre|1066–1087|1066|c
Grégoire VII|Rome|Pape|1073–1085|1073|p
Urbain II|Rome|Pape|1088–1099|1088|p
Frédéric Barberousse|Saint-Empire|Empereur|1155–1190|1155|c
Saladin|Égypte et Syrie|Sultan|1174–1193|1174|c
Richard Cœur de Lion|Angleterre|Roi d'Angleterre|1189–1199|1189|c
Innocent III|Rome|Pape|1198–1216|1198|p
Gengis Khan|Mongolie|Empereur mongol|1206–1227|1206|c
Saint Louis|France|Roi de France|1226–1270|1226|c|Louis IX roi de France Saint Louis
Kubilai Khan|Empire mongol|Grand khan|1260–1294|1260|c
Philippe le Bel|France|Roi de France|1285–1314|1285|c
Boniface VIII|Rome|Pape|1294–1303|1294|p
Clément V|Avignon|Pape|1305–1314|1305|p|=Clément V
Mansa Moussa|Mali|Empereur du Mali|vers 1312–1337|1312|c
Tamerlan|Asie centrale|Émir|1370–1405|1370|c
Mehmed II|Empire ottoman|Sultan|1451–1481|1451|c
Ivan III|Russie|Grand-prince de Moscou|1462–1505|1462|c
Isabelle Ire|Castille|Reine de Castille|1474–1504|1474|c|=Isabelle la Catholique
Alexandre VI|Rome|Pape|1492–1503|1492|p
Jules II|Rome|Pape|1503–1513|1503|p
Henri VIII|Angleterre|Roi d'Angleterre|1509–1547|1509|c
Léon X|Rome|Pape|1513–1521|1513|p
François Ier|France|Roi de France|1515–1547|1515|c
Charles Quint|Saint-Empire|Empereur|1519–1556|1519|c
Soliman le Magnifique|Empire ottoman|Sultan|1520–1566|1520|c
Akbar|Empire moghol|Empereur moghol|1556–1605|1556|c|=Akbar
Élisabeth Ire|Angleterre|Reine d'Angleterre|1558–1603|1558|c|=Élisabeth Ire (reine d'Angleterre)
Henri IV|France|Roi de France|1589–1610|1589|c
Tokugawa Ieyasu|Japon|Shogun|1603–1605|1603|c
Louis XIV|France|Roi de France|1643–1715|1643|c
Oliver Cromwell|Angleterre|Lord Protecteur|1653–1658|1653|c
Pierre le Grand|Russie|Tsar|1682–1725|1682|c
Frédéric II|Prusse|Roi de Prusse|1740–1786|1740|c
Marie-Thérèse|Autriche|Archiduchesse d'Autriche|1740–1780|1740|c
Catherine II|Russie|Impératrice de Russie|1762–1796|1762|c
Louis XVI|France|Roi de France|1774–1792|1774|c
George Washington|États-Unis|Président|1789–1797|1789|c
Toussaint Louverture|Saint-Domingue|Chef de la colonie|vers 1797–1802|1797|c
Pie VII|Rome|Pape|1800–1823|1800|p
Napoléon Ier|France|Empereur des Français|1804–1814|1804|c
Simón Bolívar|Grande Colombie|Président|1819–1830|1819|c
Victoria|Royaume-Uni|Reine|1837–1901|1837|c|=Victoria (reine du Royaume-Uni)
Pie IX|Rome|Pape|1846–1878|1846|p
Napoléon III|France|Président puis empereur|1848–1870|1848|c
Abraham Lincoln|États-Unis|Président|1861–1865|1861|c
Meiji|Japon|Empereur du Japon|1867–1912|1867|c|=Mutsuhito
Adolphe Thiers|France|Chef de l'État|1871–1873|1871|c
Otto von Bismarck|Allemagne|Chancelier|1871–1890|1871|c
Léon XIII|Rome|Pape|1878–1903|1878|p
Nicolas II|Russie|Tsar|1894–1917|1894|c
Georges Clemenceau|France|Président du Conseil|1906–1909 et 1917–1920|1906|c
Lénine|Russie soviétique|Chef du gouvernement|1917–1924|1917|c
Benito Mussolini|Italie|Chef du gouvernement|1922–1943|1922|c
Mustafa Kemal Atatürk|Turquie|Président|1923–1938|1923|c
Joseph Staline|URSS|Dirigeant de l'URSS|1924–1953|1924|c
Haïlé Sélassié Ier|Éthiopie|Empereur d'Éthiopie|1930–1974|1930|c
António de Oliveira Salazar|Portugal|Président du Conseil|1932–1968|1932|c
Franklin D. Roosevelt|États-Unis|Président|1933–1945|1933|c
Adolf Hitler|Allemagne|Chancelier|1933–1945|1933|c
Francisco Franco|Espagne|Chef de l'État|1939–1975|1939|c
Pie XII|Rome|Pape|1939–1958|1939|p
Winston Churchill|Royaume-Uni|Premier ministre|1940–1945 et 1951–1955|1940|c
Hô Chi Minh|Viêt Nam|Président|1945–1969|1945|c
Tito|Yougoslavie|Dirigeant de la Yougoslavie|1945–1980|1945|c|=Josip Broz Tito
Jawaharlal Nehru|Inde|Premier ministre|1947–1964|1947|c
David Ben Gourion|Israël|Premier ministre|1948–1954 et 1955–1963|1948|c
Kim Il-sung|Corée du Nord|Dirigeant|1948–1994|1948|c
Konrad Adenauer|Allemagne de l'Ouest|Chancelier|1949–1963|1949|c
Mao Zedong|Chine|Dirigeant de la Chine|1949–1976|1949|c
Gamal Abdel Nasser|Égypte|Président|1956–1970|1956|c
Kwame Nkrumah|Ghana|Dirigeant du Ghana|1957–1966|1957|c
Jean XXIII|Rome|Pape|1958–1963|1958|p
Fidel Castro|Cuba|Dirigeant de Cuba|1959–2008|1959|c
Lee Kuan Yew|Singapour|Premier ministre|1959–1990|1959|c
Charles de Gaulle|France|Président|1959–1969|1959|c
John F. Kennedy|États-Unis|Président|1961–1963|1961|c
Paul VI|Rome|Pape|1963–1978|1963|p
Indira Gandhi|Inde|Première ministre|1966–1977 et 1980–1984|1966|c
Willy Brandt|Allemagne de l'Ouest|Chancelier|1969–1974|1969|c
Golda Meir|Israël|Première ministre|1969–1974|1969|c
Anouar el-Sadate|Égypte|Président|1970–1981|1970|c
Jean-Paul Ier|Rome|Pape|1978 (33 jours)|1978|p
Jean-Paul II|Rome|Pape|1978–2005|1978|p
Deng Xiaoping|Chine|Dirigeant de la Chine|1978–1989|1978|c
Margaret Thatcher|Royaume-Uni|Première ministre|1979–1990|1979|c
François Mitterrand|France|Président|1981–1995|1981|c
Ronald Reagan|États-Unis|Président|1981–1989|1981|c
Helmut Kohl|Allemagne|Chancelier|1982–1998|1982|c
Thomas Sankara|Burkina Faso|Président|1983–1987|1983|c
Mikhaïl Gorbatchev|URSS|Dirigeant de l'URSS|1985–1991|1985|c
Václav Havel|Tchécoslovaquie, Tchéquie|Président|1989–2003|1989|c
Boris Eltsine|Russie|Président|1991–1999|1991|c
Nelson Mandela|Afrique du Sud|Président|1994–1999|1994|c
Jacques Chirac|France|Président|1995–2007|1995|c
Tony Blair|Royaume-Uni|Premier ministre|1997–2007|1997|c
Vladimir Poutine|Russie|Président|2000–2008 et depuis 2012|2000|c
Lula|Brésil|Président|2003–2010 et depuis 2023|2003|c|=Luiz Inácio Lula da Silva
Angela Merkel|Allemagne|Chancelière|2005–2021|2005|c
Benoît XVI|Rome|Pape|2005–2013|2005|p
Shinzo Abe|Japon|Premier ministre|2006–2007 et 2012–2020|2006|c
Nicolas Sarkozy|France|Président|2007–2012|2007|c
Barack Obama|États-Unis|Président|2009–2017|2009|c
François Hollande|France|Président|2012–2017|2012|c
François (Jorge Bergoglio)|Rome|Pape|2013–2025|2013|p|François pape Jorge Bergoglio
Xi Jinping|Chine|Président|depuis 2013|2013|c
Narendra Modi|Inde|Premier ministre|depuis 2014|2014|c
Justin Trudeau|Canada|Premier ministre|2015–2025|2015|c
Donald Trump|États-Unis|Président|2017–2021 et depuis 2025|2017|c
Jacinda Ardern|Nouvelle-Zélande|Première ministre|2017–2023|2017|c
Volodymyr Zelensky|Ukraine|Président|depuis 2019|2019|c
Joe Biden|États-Unis|Président|2021–2025|2021|c
Léon XIV|Rome|Pape|depuis 2025|2025|p
`;

  const D = RAW.trim().split('\n').map((line) => {
    const [n, p, f, t, y, k, q] = line.split('|');
    return { n, p, f, t, y: +y, k, q };
  });

  const MACRON = {
    n: 'Emmanuel Macron', p: 'France', f: 'Président de la République', t: 'depuis 2017',
    y: 2017, k: 'c', macron: true, q: '=Emmanuel Macron'
  };

  // ============================================================
  // 2. ÉTAT + SAUVEGARDE
  // ============================================================
  const KEY = 'macron-duel:v1';
  let res = {};      // nom -> 'W' (Macron préféré) | 'L' (l'autre préféré)
  let hist = [];     // ordre des choix, pour « Annuler »
  let filter = 'wiki';
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      res = s.res || {};
      hist = Array.isArray(s.hist) ? s.hist : [];
      filter = (s.w && typeof s.filter === 'string') ? s.filter : 'wiki';
    }
  } catch (e) { /* ignoré */ }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ res, hist, filter, w: 1 })); } catch (e) { /* ignoré */ }
  };

  let cur = null;          // l'adversaire affiché
  let macronLeft = false;  // Macron est toujours à droite
  let queue = [];          // prochains adversaires, dont la photo est déjà demandée
  let loading = false;        // recherche d'un dirigeant sur Wikipédia en cours
  let wikiQueue = [];         // dirigeants déjà récupérés d'avance (mode Wikipédia)
  let wikiToken = 0;          // pour ignorer les réponses devenues inutiles
  let refilling = false;
  const wikiSeen = new Map(); // nom -> dirigeant (pour « Annuler » et l'historique)
  const skipped = new Set(); // adversaires passés, écartés tant qu'il en reste d'autres

  // ============================================================
  // 3. PHOTOS (API de Wikipédia)
  // ============================================================
  // Pour chaque dirigeant on cherche son article sur Wikipédia (nom + fonction + pays)
  // et on prend l'image principale de l'article. Résultat gardé en cache dans le navigateur.
  const IMG_KEY = 'macron-duel:img:v4';
  let imgStore = {};   // nom -> [url de la photo ou 0, titre de la page]  |  0 (page introuvable)
  try { imgStore = JSON.parse(localStorage.getItem(IMG_KEY) || '{}') || {}; } catch (e) { imgStore = {}; }
  const imgMem = new Map(); // nom -> Promise

  // Renvoie { src (ou 0), title, extract }, ou null (page introuvable), ou undefined (erreur réseau)
  async function fetchPhoto(d) {
    const exact = d.q && d.q[0] === '=';
    const url = 'https://fr.wikipedia.org/w/api.php?action=query&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=500'
      + '&exintro=1&explaintext=1&exsentences=5&redirects=1&format=json&formatversion=2&origin=*'
      + (exact
        ? '&titles=' + encodeURIComponent(d.q.slice(1))
        : '&generator=search&gsrnamespace=0&gsrlimit=1&gsrsearch=' + encodeURIComponent(d.q || `${d.n} ${d.f} ${d.p}`));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) return undefined;
      const j = await r.json();
      const pg = j.query && j.query.pages && j.query.pages[0];
      if (!pg || pg.missing) {
        // page exacte introuvable : on retente par une recherche sur le nom
        return exact ? fetchPhoto({ ...d, q: d.q.slice(1) }) : null;
      }
      return { src: pg.thumbnail ? pg.thumbnail.source : 0, title: pg.title, extract: pg.extract || '' };
    } catch (e) {
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }

  function getPhoto(d) {
    if (imgMem.has(d.n)) return imgMem.get(d.n);
    let p;
    const c = imgStore[d.n];
    if (c !== undefined) {
      p = Promise.resolve(c ? { src: c[0], title: c[1], extract: c[2] || '' } : null);
    } else {
      p = fetchPhoto(d).then((r) => {
        if (r === undefined) { imgMem.delete(d.n); return null; } // erreur : pas de cache
        imgStore[d.n] = r ? [r.src, r.title, r.extract] : 0;
        try { localStorage.setItem(IMG_KEY, JSON.stringify(imgStore)); } catch (e) { /* ignoré */ }
        return r;
      });
    }
    imgMem.set(d.n, p);
    return p;
  }

  // ============================================================
  // 4. OUTILS
  // ============================================================
  const $ = (id) => document.getElementById(id);
  const duelEl = $('duel'), filterEl = $('filter'), historyEl = $('history');
  const plural = (n, s, p) => `${n} ${n > 1 ? p : s}`;

  function matches(d, f) {
    if (f === 'all') return true;
    if (f === 'pape') return d.k === 'p';
    if (f === 'antique') return d.y < 500;
    if (f === 'moyen') return d.y >= 500 && d.y < 1500;
    if (f === 'moderne') return d.y >= 1500 && d.y < 1789;
    return d.y >= 1789; // contemp
  }
  const available = () => D.filter((d) => !res[d.n] && matches(d, filter));

  // Garde 2 adversaires d'avance et demande leur photo tout de suite
  function refillQueue(avail) {
    const pool = avail.filter((d) => d !== cur && !queue.includes(d));
    while (queue.length < 2 && pool.length) {
      queue.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    queue.forEach(getPhoto);
  }

  function pick() {
    if (filter === 'wiki') { pickWiki(); return; }
    wikiToken++; loading = false;
    let avail = available();
    if (!avail.length) { cur = null; queue = []; return; }
    // On écarte les adversaires passés tant qu'il en reste d'autres
    const fresh = avail.filter((d) => !skipped.has(d.n));
    if (fresh.length) avail = fresh; else skipped.clear();
    const prev = cur;
    queue = queue.filter((d) => avail.includes(d) && d !== prev);
    if (queue.length) {
      cur = queue.shift();
    } else {
      const pool = avail.length > 1 ? avail.filter((d) => d !== prev) : avail;
      cur = pool[Math.floor(Math.random() * pool.length)];
    }
    macronLeft = false; // Macron reste toujours à droite
    refillQueue(avail);
  }

  // --- Tirage au hasard : Wikidata (pays, papes) + Wikipédia ---
  // Wikidata donne le nom, le pays, le poste et les dates ; Wikipédia donne la photo et le texte.
  const SPARQL = 'https://query.wikidata.org/sparql?format=json&query=';
  const HISTORIQUES = 'Q2277 Q12560 Q15180 Q7318 Q43287 Q34266 Q12544 Q11768 Q36704'
    .split(' ').map((q) => 'wd:' + q).join(' ');
  const POSTES = '^(president|king|queen|emperor|empress|prime minister|chancellor|sultan|shah|tsar|tsarina|monarch|regent|premier|chairman|general secretary|grand duke|doge|pharaoh|caliph|emir|khan|shogun|first consul|lord protector|governor-general|stadtholder)';
  const EXCLUS = '(senate|assembly|parliament|court|congress|chamber|bank|university|party|committee|council|academy|society|league|federation|club|commission|deputy|vice|former|honorary)';
  const FR_ARTICLE = '?art schema:about ?p ; schema:isPartOf <https://fr.wikipedia.org/> .';
  const DATES = 'OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }';
  const LABELS = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }';

  const countryQuery = (id) => `SELECT ?p ?pLabel ?posLabel ?start ?end ?art WHERE {
    ?pos wdt:P1001 wd:${id} .
    ?p p:P39 ?st . ?st ps:P39 ?pos .
    ?pos rdfs:label ?en . FILTER(LANG(?en) = "en" && REGEX(STR(?en), "${POSTES}", "i") && !REGEX(STR(?en), "${EXCLUS}", "i"))
    ${FR_ARTICLE} ${DATES} ${LABELS} } LIMIT 200`;
  const POPE_Q = `SELECT ?p ?pLabel ?posLabel ?start ?end ?art WHERE {
    ?p p:P39 ?st . ?st ps:P39 ?pos . VALUES ?pos { wd:Q19546 }
    ${FR_ARTICLE} ${DATES} ${LABELS} } LIMIT 400`;
  const COUNTRIES_Q = `SELECT ?c ?cLabel WHERE {
    { ?c wdt:P31 wd:Q3624078 } UNION { VALUES ?c { ${HISTORIQUES} } } ${LABELS} }`;

  async function sparql(q) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      const r = await fetch(SPARQL + encodeURIComponent(q), { signal: ctrl.signal });
      if (!r.ok) return null;
      const j = await r.json();
      return (j.results && j.results.bindings) || null;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const yearOf = (v) => { const m = v && /^(-?\d+)-/.exec(v.value); return m ? parseInt(m[1], 10) : null; };
  const fmtYear = (y) => (y < 0 ? `${-y} av. J.-C.` : String(y));

  // Transforme les lignes Wikidata en dirigeants (un seul par personne)
  function parseRows(rows, country) {
    const seen = new Set(), out = [];
    rows.forEach((b) => {
      const id = b.p.value.split('/').pop();
      const name = b.pLabel && b.pLabel.value;
      if (seen.has(id) || !name || /^Q\d+$/.test(name)) return;
      seen.add(id);
      const y1 = yearOf(b.start), y2 = yearOf(b.end);
      const t = y1 !== null && y2 !== null ? `${fmtYear(y1)}–${fmtYear(y2)}`
        : y1 !== null ? `depuis ${fmtYear(y1)}` : '';
      const pos = (b.posLabel && b.posLabel.value) || 'Dirigeant';
      const title = decodeURIComponent(b.art.value.split('/').pop()).replace(/_/g, ' ');
      out.push({ n: name, p: country, f: pos.charAt(0).toUpperCase() + pos.slice(1), t,
        y: y1 === null ? 0 : y1, k: 'c', wiki: true, q: '=' + title });
    });
    return out;
  }

  let countries = null;      // [{ id, name }], chargé une seule fois
  let popeList = null;       // tous les papes, chargés une seule fois
  const countryCache = new Map(); // id -> dirigeants de ce pays

  async function getCountries() {
    const rows = await sparql(COUNTRIES_Q);
    if (!rows) return null;
    return rows.map((b) => ({ id: b.c.value.split('/').pop(), name: b.cLabel ? b.cLabel.value : '' }))
      .filter((c) => c.name && !/^Q\d+$/.test(c.name));
  }

  const QUEUE_SIZE = 40;               // dirigeants gardés d'avance
  const pending = new Set();           // pays en cours de chargement
  const isFree = (d) => !res[d.n] && !(cur && cur.n === d.n) && !wikiQueue.some((x) => x.n === d.n);
  const rand = (a) => a[Math.floor(Math.random() * a.length)];

  // Ajoute UN dirigeant à la file, d'un pays qui n'y est pas déjà (variété maximale)
  async function loadOne() {
    const used = new Set(wikiQueue.map((x) => x.p));
    pending.forEach((p) => used.add(p));
    if (cur) used.add(cur.p);
    let d = null;

    if (Math.random() < 0.15 && !used.has('Rome')) { // un pape
      pending.add('Rome');
      try {
        if (!popeList) { const rows = await sparql(POPE_Q); popeList = rows ? parseRows(rows, 'Rome') : []; }
        const free = popeList.filter(isFree);
        if (free.length) d = rand(free);
      } finally { pending.delete('Rome'); }
    }

    if (!d) {
      if (!countries) countries = await getCountries();
      if (!countries || !countries.length) return 0;
      for (let i = 0; i < 5 && !d; i++) {
        const others = countries.filter((c) => !used.has(c.name) && !pending.has(c.name));
        const c = rand(others.length ? others : countries);
        pending.add(c.name);
        try {
          if (!countryCache.has(c.id)) {
            const rows = await sparql(countryQuery(c.id));
            countryCache.set(c.id, rows ? parseRows(rows, c.name) : []);
          }
          const free = countryCache.get(c.id).filter(isFree);
          if (free.length) d = rand(free);
        } finally { pending.delete(c.name); }
        used.add(c.name); // ce pays n'a rien donné : on en essaie un autre
      }
    }
    if (d && isFree(d)) { wikiQueue.push(d); return 1; }
    return 0;
  }

  // Prend le prochain de la file, jamais du même pays que le précédent
  function takeFromQueue(lastCountry) {
    wikiQueue = wikiQueue.filter((d) => !res[d.n]);
    let i = wikiQueue.findIndex((d) => d.p !== lastCountry);
    if (i < 0) i = 0;
    return wikiQueue.length ? wikiQueue.splice(i, 1)[0] : null;
  }

  // Garde 40 dirigeants d'avance (4 requêtes en parallèle) et demande les premières photos
  function topUp() {
    if (refilling) return;
    refilling = true;
    (async () => {
      try {
        let fails = 0;
        while (wikiQueue.length < QUEUE_SIZE && fails < 6) {
          const need = Math.min(4, QUEUE_SIZE - wikiQueue.length);
          const got = await Promise.all(Array.from({ length: need }, loadOne));
          if (!got.some(Boolean)) fails++;
          wikiQueue.slice(0, 4).forEach(getPhoto);
        }
      } finally { refilling = false; }
    })();
  }

  async function pickWiki() {
    const token = ++wikiToken;
    const lastCountry = cur && cur.p;
    cur = null;
    let d = takeFromQueue(lastCountry);
    if (!d) {
      loading = true; renderDuel();
      for (let i = 0; i < 3 && !d && token === wikiToken; i++) {
        await Promise.all([loadOne(), loadOne(), loadOne()]);
        d = takeFromQueue(lastCountry);
      }
      if (!d) { // Wikidata ne répond pas : on se rabat sur la liste choisie
        const pool = D.filter((x) => !res[x.n]);
        d = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
      }
    }
    if (token !== wikiToken) return;
    loading = false;
    cur = d;
    macronLeft = false;
    if (cur) wikiSeen.set(cur.n, cur);
    render();
    wikiQueue.slice(0, 4).forEach(getPhoto);
    topUp();
  }

  // ============================================================
  // 5. AFFICHAGE
  // ============================================================
  const initials = (name) => name.replace(/\(.*?\)/g, '').split(/[\s-]+/)
    .filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0]).join('') || name[0];

  // Garde les phrases qui suivent la définition (« X est un homme d'État… ») :
  // elles racontent en général un fait marquant ou ce qu'il a fait.
  function keyFacts(text) {
    if (!text) return '';
    const raw = text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«"])/);
    const sents = [];
    raw.forEach((p) => {
      const last = sents[sents.length - 1];
      if (last && (last.length < 30 || /\b(av|apr|J\.-C|St|Mme?|Dr|env|vol|éd)\.$/.test(last))) sents[sents.length - 1] += ' ' + p;
      else sents.push(p);
    });
    let out = (sents.length > 1 ? sents.slice(1, 3) : sents).join(' ');
    if (out.length > 280) out = out.slice(0, 280).replace(/\s+\S*$/, '') + '…';
    return out;
  }

  // Un fait au hasard tiré du corps de l'article (pas de l'intro), gardé en mémoire
  const factMem = new Map(); // titre de page -> Promise<texte ou ''>

  async function fetchFact(title) {
    const url = 'https://fr.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=plain'
      + '&redirects=1&format=json&formatversion=2&origin=*&titles=' + encodeURIComponent(title);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) return '';
      const j = await r.json();
      const pg = j.query && j.query.pages && j.query.pages[0];
      const text = (pg && pg.extract) || '';
      const body = text.split(/\n{3,}/).slice(1).join('\n'); // on saute l'introduction
      const sentences = [];
      body.split('\n').filter((l) => l.length > 80).forEach((para) => {
        para.split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«"])/).forEach((x) => {
          if (x.length >= 60 && x.length <= 300) sentences.push(x);
        });
      });
      if (!sentences.length) return '';
      const dated = sentences.filter((x) => /\b\d{3,4}\b/.test(x)); // on préfère un fait daté
      const pool = dated.length ? dated : sentences;
      return pool[Math.floor(Math.random() * pool.length)];
    } catch (e) {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }

  function randomFact(title) {
    if (!factMem.has(title)) factMem.set(title, fetchFact(title));
    return factMem.get(title);
  }

  function cardEl(d, side, keys) {
    const c = document.createElement('div');
    c.className = 'card' + (d.macron ? ' is-macron' : '');
    c.setAttribute('role', 'button');
    c.setAttribute('tabindex', '0');
    c.setAttribute('aria-label', `Choisir ${d.n}`);

    // Photo (pastille d'initiales en attendant)
    const photo = document.createElement('div');
    photo.className = 'photo';
    const ph = document.createElement('div');
    ph.className = 'ph';
    ph.textContent = initials(d.n);
    photo.appendChild(ph);

    const info = document.createElement('div'); info.className = 'info';
    const name = document.createElement('div'); name.className = 'name'; name.textContent = d.n;
    const where = document.createElement('div'); where.className = 'where'; where.textContent = `${d.p} - ${d.f}` + (d.t ? ` (${d.t})` : '');
    const an = document.createElement('div'); an.className = 'anec';
    const src = document.createElement('div'); src.className = 'src';
    const key = document.createElement('div'); key.className = 'key kbdhint';
    keys.forEach((k, i) => {
      if (i) key.append(' ');
      const kb = document.createElement('kbd'); kb.textContent = k; key.append(kb);
    });
    if (d.macron) { an.classList.add('heart'); an.textContent = '❤️'; info.append(name, where, an, src, key); }
    else info.append(name, where, an, src, key);
    c.append(photo, info);
    c.addEventListener('click', () => choose(side));
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); choose(side); }
    });

    // Photo et présentation arrivent quand elles arrivent
    getPhoto(d).then((found) => {
      if (!found || !c.isConnected) return;
      if (!d.macron) {
        randomFact(found.title).then((f) => { if (c.isConnected) an.textContent = f || keyFacts(found.extract); });
      }
      const a = document.createElement('a');
      a.href = 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(found.title.replace(/ /g, '_'));
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `Wikipédia : ${found.title}`;
      a.addEventListener('click', (e) => e.stopPropagation());
      src.appendChild(a);
      if (!found.src) return;
      const img = new Image();
      img.alt = d.n;
      img.decoding = 'async';
      img.onload = () => {
        if (!c.isConnected) return;
        ph.remove();
        img.classList.add('on');
        photo.appendChild(img);
      };
      img.onerror = () => {
        delete imgStore[d.n]; imgMem.delete(d.n);
        try { localStorage.setItem(IMG_KEY, JSON.stringify(imgStore)); } catch (e) { /* ignoré */ }
      };
      img.src = found.src;
    });
    return c;
  }

  function renderDuel() {
    duelEl.innerHTML = '';
    if (!cur) {
      const e = document.createElement('div');
      e.className = 'empty';
      const total = Object.keys(res).length;
      const strong = document.createElement('strong');
      strong.textContent = loading ? 'Recherche d’un dirigeant sur Wikipédia…' : (total ? 'Plus personne à comparer ici' : 'Rien à afficher');
      e.append(strong, loading ? '' : 'Change de filtre (F) ou réinitialise (R) pour recommencer.');
      duelEl.appendChild(e);
      return;
    }
    const left = macronLeft ? MACRON : cur;
    const right = macronLeft ? cur : MACRON;
    const vs = document.createElement('div'); vs.className = 'vs'; vs.textContent = 'VS';
    duelEl.append(cardEl(left, 'L', ['←', 'Q']), vs, cardEl(right, 'R', ['→', 'D']));
    duelEl.classList.remove('pop'); void duelEl.offsetWidth; duelEl.classList.add('pop');
  }

  function renderScore() {
    const names = Object.keys(res);
    const wins = names.filter((n) => res[n] === 'W');
    const losses = names.filter((n) => res[n] === 'L');
    const w = wins.length, l = losses.length, tot = w + l;

    $('w').textContent = w;
    $('l').textContent = l;
    $('wl').textContent = 'Macron';
    $('ll').textContent = 'Autres dirigeants';
    $('ba').style.width = tot ? (w / tot * 100) + '%' : '50%';
    $('bb').style.width = tot ? (l / tot * 100) + '%' : '50%';
    $('pct').textContent = tot
      ? `Macron l'emporte dans ${Math.round(w / tot * 100)} % des duels (${tot} duel${tot > 1 ? 's' : ''})`
      : 'Aucun duel pour l’instant';
    $('left').textContent = filter === 'wiki' ? 'adversaires illimités' : plural(available().length, 'adversaire restant', 'adversaires restants');
    $('undoBtn').disabled = !hist.length;

    // Historique
    $('hw').textContent = `Macron préféré à (${w})`;
    $('hl').textContent = `Préférés à Macron (${l})`;
    fillList($('lw'), wins);
    fillList($('ll2'), losses);
  }

  function fillList(ul, names) {
    ul.innerHTML = '';
    if (!names.length) {
      const li = document.createElement('li');
      li.textContent = 'Personne pour l’instant';
      li.style.color = 'var(--mut)';
      ul.appendChild(li);
      return;
    }
    // du plus récent au plus ancien
    names.slice().sort((a, b) => hist.indexOf(b) - hist.indexOf(a)).forEach((n) => {
      const d = D.find((x) => x.n === n) || wikiSeen.get(n);
      const li = document.createElement('li');
      li.textContent = n;
      if (d) {
        const s = document.createElement('span');
        s.textContent = ` — ${d.p}${d.t ? ', ' + d.t : ''}`;
        li.appendChild(s);
      }
      ul.appendChild(li);
    });
  }

  function render() { renderDuel(); renderScore(); }

  // ============================================================
  // 6. ACTIONS
  // ============================================================
  function choose(side) {
    if (!cur) return;
    const macronChosen = (side === 'L') === macronLeft;
    res[cur.n] = macronChosen ? 'W' : 'L';
    hist.push(cur.n);
    save();
    pick();
    render();
  }

  function skip() {
    if (!cur) return;
    skipped.add(cur.n);
    pick();
    renderDuel();
  }

  function undo() {
    if (!hist.length) return;
    const n = hist.pop();
    delete res[n];
    wikiToken++; loading = false;
    cur = D.find((d) => d.n === n) || wikiSeen.get(n) || null;
    macronLeft = false;
    queue = [];
    save();
    if (cur && filter !== 'wiki') refillQueue(available());
    render();
  }

  function reset() {
    if (!Object.keys(res).length) return;
    if (!confirm('Tout remettre à zéro ?')) return;
    res = {}; hist = [];
    cur = null; queue = [];
    skipped.clear();
    save();
    pick();
    render();
  }

  function toggleHistory() { historyEl.classList.toggle('open'); }

  function setFilter(f) {
    filter = f;
    filterEl.value = f;
    save();
    cur = null; queue = [];
    pick();
    render();
  }

  // ============================================================
  // 7. ÉVÉNEMENTS
  // ============================================================
  $('skipBtn').addEventListener('click', (e) => { skip(); e.currentTarget.blur(); });
  $('undoBtn').addEventListener('click', (e) => { undo(); e.currentTarget.blur(); });
  $('listBtn').addEventListener('click', (e) => { toggleHistory(); e.currentTarget.blur(); });
  $('resetBtn').addEventListener('click', (e) => { e.currentTarget.blur(); reset(); });
  filterEl.addEventListener('change', () => { setFilter(filterEl.value); filterEl.blur(); });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    let handled = true;
    if (k === 'arrowleft' || k === 'q' || k === '1') choose('L');
    else if (k === 'arrowright' || k === 'd' || k === '2') choose('R');
    else if (k === ' ' || k === 'arrowdown') skip();
    else if (k === 'z' || k === 'backspace' || k === 'u') undo();
    else if (k === 'l') toggleHistory();
    else if (k === 'r') reset();
    else if (k === 'f') {
      const opts = Array.from(filterEl.options).map((o) => o.value);
      setFilter(opts[(opts.indexOf(filter) + 1) % opts.length]);
    } else handled = false;
    if (handled) e.preventDefault();
  });

  // ============================================================
  // DÉMARRAGE
  // ============================================================
  if (!Array.from(filterEl.options).some((o) => o.value === filter)) filter = 'wiki';
  filterEl.value = filter;
  getPhoto(MACRON);
  pick();
  render();
})();
