/* ================================================================
   MACRON OU… ? : guide de lecture
   ================================================================
   LE JEU
   ------
   Macron est face à un dirigeant tiré au hasard via Wikidata (un pays au hasard puis un de ses
   dirigeants, ou un pape), ou dans la liste choisie (fichier dirigeants.js). On choisit, deux
   compteurs montent : « Macron préféré à X dirigeants » / « Y dirigeants préférés
   à Macron ». Chaque adversaire n'apparaît qu'une fois, sauf si on le
   passe et qu'il ne reste plus que des adversaires passés.

   ORGANISATION DU FICHIER
   -----------------------
   1. DONNÉES       La liste des dirigeants, lue depuis dirigeants.js.
   2. ÉTAT          Scores, historique, filtre, cache des photos : tout est
                    sauvegardé dans UNE seule clé localStorage : « macronduel ».
   3. PHOTOS        Recherche de la photo sur Wikipédia + cache.
   4. OUTILS        Filtres, tirage au hasard.
   5. AFFICHAGE     Cartes, compteurs, historique, FAITS (voir ci-dessous).
   6. ACTIONS       Choisir, passer, annuler, réinitialiser.
   7. ÉVÉNEMENTS    Clavier et boutons.

   LES FAITS AFFICHÉS SUR L'ADVERSAIRE
   -----------------------------------
   Chaque carte affiche UN élément : un fait OU une citation (au hasard).
   - Wikipédia (prioritaire) : la phrase de l'article qui parle de la personne et
     contient le plus de mots forts (guerre, assassiné, exil, réforme…). Voir MOTS_FORTS.
   - Wikiquote : une citation, via le lien exact donné par Wikidata. Affichée dès
     qu'elle existe (seules les lignes après le premier titre de section comptent).
   - Wikidata (repli, seulement si besoin) : fin de règne (mort en fonction, renversé,
     abdication, exil…), mort, cause et lieu du décès, enfants, lieu de naissance.
   Les faits sont préchargés en même temps que les photos : la carte les trouve prêts.

   L'EASTER EGG (↑ ↑ ↓ ↓ ← → ← →) est dans easter-egg.js + easter-egg.css.

   POUR AJOUTER UN DIRIGEANT
   -------------------------
   Ouvre dirigeants.js et ajoute une ligne (le format est expliqué en haut du fichier).
   Dans index.html, dirigeants.js doit être chargé AVANT script.js.
   ================================================================ */

(() => {
  'use strict';

  // ============================================================
  // 1. DONNÉES : lues depuis dirigeants.js (window.DIRIGEANTS)
  //    nom | pays | fonction | période | année de début | type | (recherche photo)
  // ============================================================
  if (typeof window.DIRIGEANTS !== 'string') {
    console.warn('dirigeants.js introuvable ou invalide : la liste choisie sera vide.');
  }
  const RAW = typeof window.DIRIGEANTS === 'string' ? window.DIRIGEANTS : '';

  const D = RAW.split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//') && !line.startsWith('#'))
    .map((line) => {
      const [n, p, f, t, y, k, q] = line.split('|').map((s) => s.trim());
      return { n, p, f, t, y: +y, k, q };
    })
    .filter((d) => d.n);

  const MACRON = {
    n: 'Emmanuel Macron', p: 'France', f: 'Président de la République', t: 'depuis 2017',
    y: 2017, k: 'c', macron: true, q: '=Emmanuel Macron'
  };

  // ============================================================
  // 2. ÉTAT + SAUVEGARDE
  // ============================================================
  // Une seule clé localStorage : « macronduel » = { res, hist, filter, img }
  // (img = cache des photos, voir section 3).
  // Au premier passage, les anciennes clés (macron-duel:v1 et macron-duel:img:v5)
  // sont migrées dans la nouvelle, puis supprimées.
  const KEY = 'macronduel';
  let res = {};      // nom -> 'W' (Macron préféré) | 'L' (l'autre préféré)
  let hist = [];     // ordre des choix, pour « Annuler »
  let filter = 'wiki';
  let imgStore = {}; // cache des photos : nom -> [url ou 0, titre, extrait, id Wikidata] | 0 (page introuvable)
  try {
    let s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || typeof s !== 'object') { // migration des anciennes clés
      const old = JSON.parse(localStorage.getItem('macron-duel:v1') || 'null') || {};
      s = {
        res: old.res,
        hist: old.hist,
        filter: old.w ? old.filter : 'wiki',
        img: JSON.parse(localStorage.getItem('macron-duel:img:v5') || '{}') || {}
      };
      localStorage.setItem(KEY, JSON.stringify(s));
      ['macron-duel:v1', 'macron-duel:img:v5'].forEach((k) => localStorage.removeItem(k));
    }
    res = s.res || {};
    hist = Array.isArray(s.hist) ? s.hist : [];
    filter = typeof s.filter === 'string' ? s.filter : 'wiki';
    imgStore = s.img || {};
  } catch (e) { /* ignoré */ }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ res, hist, filter, img: imgStore })); } catch (e) { /* ignoré */ }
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
  // et on prend l'image principale de l'article, plus son identifiant Wikidata.
  // Résultat gardé en cache dans le navigateur (imgStore, sauvegardé par save()).
  const imgMem = new Map(); // nom -> Promise

  // Renvoie { src (ou 0), title, extract, qid }, ou null (page introuvable), ou undefined (erreur réseau)
  async function fetchPhoto(d) {
    const exact = d.q && d.q[0] === '=';
    const url = 'https://fr.wikipedia.org/w/api.php?action=query&prop=pageimages|extracts|pageprops&piprop=thumbnail&pithumbsize=500'
      + '&ppprop=wikibase_item&exintro=1&explaintext=1&exsentences=5&redirects=1&format=json&formatversion=2&origin=*'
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
      return {
        src: pg.thumbnail ? pg.thumbnail.source : 0,
        title: pg.title,
        extract: pg.extract || '',
        qid: (pg.pageprops && pg.pageprops.wikibase_item) || ''
      };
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
      p = Promise.resolve(c ? { src: c[0], title: c[1], extract: c[2] || '', qid: c[3] || '' } : null);
    } else {
      p = fetchPhoto(d).then((r) => {
        if (r === undefined) { imgMem.delete(d.n); return null; } // erreur : pas de cache
        imgStore[d.n] = r ? [r.src, r.title, r.extract, r.qid] : 0;
        save();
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
  const rand = (a) => a[Math.floor(Math.random() * a.length)];

  function matches(d, f) {
    if (f === 'all') return true;
    if (f === 'pape') return d.k === 'p';
    if (f === 'antique') return d.y < 500;
    if (f === 'moyen') return d.y >= 500 && d.y < 1500;
    if (f === 'moderne') return d.y >= 1500 && d.y < 1789;
    return d.y >= 1789; // contemp
  }
  const available = () => D.filter((d) => !res[d.n] && matches(d, filter));

  // Photo + faits demandés d'avance : la carte les trouve prêts à l'affichage
  function prefetch(d) {
    getPhoto(d).then((found) => { if (found && !d.macron) getFacts(d, found); });
  }

  // Garde 2 adversaires d'avance et demande leur photo et leurs faits tout de suite
  function refillQueue(avail) {
    const pool = avail.filter((d) => d !== cur && !queue.includes(d));
    while (queue.length < 2 && pool.length) {
      queue.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    queue.forEach(prefetch);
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
        y: y1 === null ? 0 : y1, y2, qid: id, k: 'c', wiki: true, q: '=' + title });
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
  const PREFETCH_SIZE = 8;             // dont ceux dont on précharge déjà photo + faits
  const pending = new Set();           // pays en cours de chargement
  const isFree = (d) => !res[d.n] && !(cur && cur.n === d.n) && !wikiQueue.some((x) => x.n === d.n);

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
    if (d && isFree(d)) {
      wikiQueue.push(d);
      if (wikiQueue.length <= PREFETCH_SIZE) prefetch(d); // photo + faits tout de suite
      return 1;
    }
    return 0;
  }

  // Prend le prochain de la file, jamais du même pays que le précédent
  function takeFromQueue(lastCountry) {
    wikiQueue = wikiQueue.filter((d) => !res[d.n]);
    let i = wikiQueue.findIndex((d) => d.p !== lastCountry);
    if (i < 0) i = 0;
    return wikiQueue.length ? wikiQueue.splice(i, 1)[0] : null;
  }

  // Garde 40 dirigeants d'avance (4 requêtes en parallèle) et précharge les premiers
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
          wikiQueue.slice(0, PREFETCH_SIZE).forEach(prefetch);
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
      if (!d) { // Wikidata ne répond pas : on se rabat sur la liste choisie (dirigeants.js)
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
    wikiQueue.slice(0, PREFETCH_SIZE).forEach(prefetch);
    topUp();
  }

  // ============================================================
  // 5. AFFICHAGE
  // ============================================================
  const initials = (name) => name.replace(/\(.*?\)/g, '').split(/[\s-]+/)
    .filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0]).join('') || name[0];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // Repli : garde les phrases qui suivent la définition (« X est un homme d'État… »).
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

  // ------------------------------------------------------------
  // FAITS : Wikipédia d'abord, Wikiquote en alternative, Wikidata en repli.
  // ------------------------------------------------------------

  // --- Source 1 : Wikidata (repli) ---
  const personQuery = (qid) => `SELECT ?birth ?death ?bplaceLabel ?dplaceLabel ?causeLabel ?mannerLabel ?endLabel ?kids WHERE {
    VALUES ?p { wd:${qid} }
    OPTIONAL { ?p wdt:P569 ?birth } OPTIONAL { ?p wdt:P570 ?death }
    OPTIONAL { ?p wdt:P19 ?bplace } OPTIONAL { ?p wdt:P20 ?dplace }
    OPTIONAL { ?p wdt:P509 ?cause } OPTIONAL { ?p wdt:P1196 ?manner }
    OPTIONAL { ?p wdt:P1971 ?kids }
    OPTIONAL { ?p p:P39 ?st . ?st pq:P1534 ?end }
    ${LABELS} } LIMIT 20`;

  // Faits de repli (utilisés seulement si Wikipédia n'a pas de phrase marquante)
  async function wikidataFacts(d, qid) {
    const out = [];
    const add = (w, t) => out.push({ w, t });

    if (!qid || !/^Q\d+$/.test(qid)) return out;
    const rows = await sparql(personQuery(qid));
    if (!rows || !rows.length) return out;

    const vals = (k) => [...new Set(rows.map((b) => b[k] && b[k].value).filter(Boolean))]
      .filter((v) => !/^Q\d+$/.test(v) && !/^https?:/.test(v));
    const first = (k) => { const b = rows.find((r) => r[k]); return b ? b[k] : null; };

    const birthY = yearOf(first('birth')), deathY = yearOf(first('death'));
    const bplace = vals('bplaceLabel')[0], dplace = vals('dplaceLabel')[0];
    const manner = vals('mannerLabel')[0], cause = vals('causeLabel')[0], end = vals('endLabel')[0];
    const kids = parseInt((first('kids') || {}).value, 10);
    const deathAge = birthY !== null && deathY !== null ? deathY - birthY : null;
    const natural = /naturel|natural|vieillesse/i;

    // Fin de règne
    if (end && !/^(fin du mandat|expiration|end of term)/i.test(end)) {
      if (/décès|mort|death/i.test(end)) add(8, 'Mort au pouvoir.');
      else add(/démission|resignation/i.test(end) ? 5 : 9, `Fin de règne : ${end}.`);
    }

    // Mort
    const age = deathAge !== null && deathAge >= 0 && deathAge < 120 ? `, à ${deathAge} ans` : '';
    if (manner && !natural.test(manner)) {
      add(10, `Fin tragique : ${manner}${dplace ? ' (' + dplace + ')' : ''}${age}.`);
    } else if (cause) {
      add(5, `Cause du décès : ${cause}${dplace ? ' (' + dplace + ')' : ''}${age}.`);
    }

    // Famille et naissance
    if (!isNaN(kids) && kids >= 6) add(7, `${kids} enfants.`);
    if (bplace) add(0, `Né à ${bplace}.`);

    return out;
  }

  // --- Source 2 : Wikipédia, la phrase la plus marquante de l'article ---
  const MOTS_FORTS = [
    /assassin|empoisonn|exécut|guillotin|pendu|décapit/i,
    /renvers|coup d['’]État|destitu|déposé|exil|abdiqu|emprisonn|arrêté/i,
    /guerre|bataille|conquiert|conquête|envahit|invasion|massacre|génocide|victoire|défaite|capitul/i,
    /révolution|indépendance|proclam|fonde|abolit|réforme|instaure|dictat/i,
    /scandale|corrompu|condamné|procès|attentat|survit|tentative/i
  ];
  const MOTS_FADES = /épouse|se marie|mariage|enfants|fils de|fille de|naît|né le|baptis|inhum|son père|sa mère|son frère|sa sœur|successeur|prédécesseur|dynastie|famille|héritier|après sa mort|à sa mort/i;

  async function wikipediaFact(title, name) {
    const url = 'https://fr.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=plain'
      + '&redirects=1&format=json&formatversion=2&origin=*&titles=' + encodeURIComponent(title);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) return null;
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
      if (!sentences.length) return null;

      // On ne garde que les phrases qui parlent de la personne elle-même
      const parts = (name || '').replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => /^\p{Lu}/u.test(w));
      const surname = (parts[parts.length - 1] || '').toLowerCase();
      const about = (x) => (surname.length > 2 && x.toLowerCase().includes(surname))
        || /^(il|elle|le roi|la reine|l['’]empereur|l['’]impératrice|le président|le pape|le sultan|le tsar|le shah)\b/i.test(x);

      let best = null, bestScore = -1;
      sentences.forEach((x) => {
        if (!about(x)) return;                          // hors sujet : écartée
        let s = MOTS_FORTS.reduce((acc, re) => acc + (re.test(x) ? 3 : 0), 0);
        if (s && /\b\d{3,4}\b/.test(x)) s += 1;         // un fait daté est plus parlant
        if (MOTS_FADES.test(x)) s -= 3;
        const caps = (x.match(/\s\p{Lu}\p{L}+/gu) || []).length;
        if (caps > 5) s -= 2;                           // pleine de noms propres : souvent un détail annexe
        s += Math.random() * 0.9;                       // départage les ex æquo
        if (s > bestScore) { bestScore = s; best = x; }
      });
      if (!best) return null;
      return { w: Math.max(0, Math.min(9, Math.floor(bestScore))), t: best };
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // --- Source 3 : Wikiquote, via le lien exact donné par Wikidata ---
  async function wikiquoteTitle(qid) {
    if (!qid || !/^Q\d+$/.test(qid)) return '';
    const url = 'https://www.wikidata.org/w/api.php?action=wbgetentities&props=sitelinks&sitefilter=frwikiquote'
      + '&format=json&origin=*&ids=' + qid;
    try {
      const r = await fetch(url);
      if (!r.ok) return '';
      const j = await r.json();
      const e = j.entities && j.entities[qid];
      return (e && e.sitelinks && e.sitelinks.frwikiquote && e.sitelinks.frwikiquote.title) || '';
    } catch (e) { return ''; }
  }

  async function wikiquote(qid) {
    const title = await wikiquoteTitle(qid);
    if (!title) return '';
    const url = 'https://fr.wikiquote.org/w/api.php?action=query&prop=extracts&explaintext=1'
      + '&redirects=1&format=json&formatversion=2&origin=*&titles=' + encodeURIComponent(title);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) return '';
      const j = await r.json();
      const pg = j.query && j.query.pages && j.query.pages[0];
      if (!pg || pg.missing || !pg.extract) return '';
      const all = pg.extract.split('\n');
      // Les vraies citations sont après le premier titre de section (== Citations ==)
      const start = all.findIndex((l) => l.trim().startsWith('='));
      if (start < 0) return '';
      const lines = all.slice(start + 1)
        .map((l) => l.trim().replace(/^[«"“]\s*|\s*[»"”]$/g, ''))
        .filter((l) => l.length >= 30 && l.length <= 220 && !l.startsWith('=')
          && !/^(source|cité|in |dans |discours|extrait|voir|notes?|références?|liens?|sur\b)/i.test(l)
          && !/\b(wikipédia|wikiquote|ISBN|p\.\s*\d+)/i.test(l)
          && !/\b\d{4}\b/.test(l)                 // les lignes de contexte / de source contiennent une année
          && !/^(en|au|à|lors|pendant|après|avant|devant|interview|entretien|discours|déclaration)\b/i.test(l)
          && !/\b(au sujet|à propos|à l['’]occasion|lors d|propos (tenus|rapportés)|selon|cité par|rapporté)/i.test(l)
          && l.split(/\s+/).length >= 6           // une citation n'est pas un fragment
          && !/\b(est|était|fut) (un|une|le|la|l['’])/i.test(l.slice(0, 80))); // écarte les définitions
      return lines.length ? rand(lines) : '';
    } catch (e) {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }

  // Assemble tout, une seule fois par dirigeant : un fait OU une citation
  const factMem = new Map(); // nom -> Promise<{ text, quote }>

  function getFacts(d, found) {
    if (factMem.has(d.n)) return factMem.get(d.n);
    const qid = d.qid || found.qid;
    const p = Promise.all([
      wikipediaFact(found.title, d.n).catch(() => null),
      wikiquote(qid).catch(() => '')
    ]).then(async ([wp, quote]) => {
      const strong = wp && wp.t && wp.w >= 3;
      // Citation : affichée dès qu'elle existe (sinon fait Wikipédia, sinon Wikidata)
      if (quote) return { text: '', quote };
      if (strong) return { text: wp.t, quote: '' };
      // Repli Wikidata, seulement si nécessaire (évite une requête SPARQL de plus)
      const wd = await wikidataFacts(d, qid).catch(() => []);
      if (wd.length) {
        wd.sort((a, b) => (b.w + Math.random() * 2) - (a.w + Math.random() * 2));
        return { text: wd[0].t, quote: '' };
      }
      return { text: (wp && wp.t) || '', quote: '' };
    });
    factMem.set(d.n, p);
    return p;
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
        getFacts(d, found).then((f) => {
          if (!c.isConnected) return;
          if (f.quote) {
            an.textContent = `« ${f.quote} »`;
            an.style.fontStyle = 'italic';
          } else {
            an.textContent = f.text || keyFacts(found.extract);
          }
        });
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
        photo.style.setProperty('--img', `url("${found.src}")`); // même image en fond flou
        img.classList.add('on');
        photo.appendChild(img);
      };
      img.onerror = () => {
        delete imgStore[d.n]; imgMem.delete(d.n);
        save();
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

  // (l'easter egg intercepte ses touches avant ce gestionnaire : voir easter-egg.js)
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
