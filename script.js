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
   2. ÉTAT          Scores, historique, filtre (sauvegardés dans le navigateur).
   3. PHOTOS        Recherche de la photo sur Wikipédia + cache.
   4. OUTILS        Filtres, tirage au hasard.
   5. AFFICHAGE     Cartes, compteurs, historique.
   6. ACTIONS       Choisir, passer, annuler, réinitialiser.
   7. ÉVÉNEMENTS    Clavier et boutons.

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
        photo.style.setProperty('--img', `url("${found.src}")`); // même image en fond flou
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

    // Easter egg ouvert : seule Échap fait quelque chose
    if (egg) { if (k === 'escape') closeEgg(); e.preventDefault(); return; }

    // Easter egg : ↑ ↑ ↓ ↓ ← → ← →
    if (k === KONAMI[konamiPos]) {
      konamiPos++;
      if (konamiPos === KONAMI.length) { konamiPos = 0; e.preventDefault(); openEgg(); return; }
      // pendant la séquence, les flèches ne choisissent / ne passent rien
      if (konamiPos >= 2) { e.preventDefault(); return; }
    } else {
      konamiPos = (k === KONAMI[0]) ? 1 : 0;
    }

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
  // 8. EASTER EGG : ↑ ↑ ↓ ↓ ← → ← → → montage de photos + musique (façon fan edit 2005)
  // ============================================================
  // Les photos viennent de Wikipédia / Wikimedia Commons ; la musique est une vidéo YouTube
  // intégrée mais cachée (on n'entend que le son).
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright'];
  let konamiPos = 0;
  let egg = null;                 // { el, timer } quand le montage est ouvert
  let eggPhotos = null;           // liste des photos, chargée une seule fois
  const MUSIC_ID = '3YxaaGgTQYM'; // Evanescence - Bring Me to Life
  const BAD_FILE = /logo|signature|flag|drapeau|blason|armoiries|map|carte|sceau|icon|symbol|coat of arms|commons-|\.svg/i;

  const EGG_TITLE = '✦ MACRON — LE GRAND MONTAGE ✦';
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
    'Tour Eiffel ♥', 'Baguette power', 'Made in France', 'Bonjour, bonsoir', 'Salut les amis !',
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
  const TEXT_FX = ['pop', 'slide', 'shake', 'rainbow', 'zoom', 'bounce', 'glitch', 'flip'];
  const TEXT_ST = ['', '', 'st-band', 'st-outline', 'st-wide', 'st-italic'];
  const PIC_FX = ['zoom', 'left', 'right', 'drop', 'spin', 'flip', 'up', 'bounce', 'blur', 'swing', 'skew'];
  const PIC_FRAMES = ['pf-white', 'pf-white', 'pf-polaroid', 'pf-neon', 'pf-none'];
  const PIC_FILTERS = ['grayscale(1) contrast(1.15)', 'sepia(.8)', 'saturate(1.8) contrast(1.15)', 'contrast(1.2) brightness(1.1) hue-rotate(-15deg)'];
  const INS = ['fade', 'circle', 'wipel', 'wiped', 'zoom', 'flip'];      // entrées de scène
  const OUTS = ['fade', 'zoom', 'left', 'right', 'blur', 'spin'];        // sorties de scène
  const SPARKS = ['★', '✦', '♥', '♪', '✧'];
  const SCENE_TYPES = [['single', 22], ['multi', 33], ['scatter', 10], ['full', 12], ['split', 10], ['burst', 8], ['text', 5]];
  // Emplacements des photos (en % de l'écran) : plusieurs variantes selon le nombre de photos
  const LAYOUTS = {
    land: {
      1: [[{ l: 6, t: 6, w: 88, h: 88, r: 0 }]],
      2: [[{ l: 3, t: 10, w: 46, h: 80, r: -3 }, { l: 51, t: 10, w: 46, h: 80, r: 3 }],
          [{ l: 2, t: 8, w: 60, h: 84, r: -2 }, { l: 56, t: 30, w: 42, h: 60, r: 4 }],
          [{ l: 40, t: 8, w: 58, h: 84, r: 2 }, { l: 2, t: 30, w: 36, h: 60, r: -4 }]],
      3: [[{ l: 1, t: 10, w: 32, h: 70, r: -5 }, { l: 34, t: 22, w: 32, h: 70, r: 1 }, { l: 67, t: 10, w: 32, h: 70, r: 5 }],
          [{ l: 2, t: 8, w: 56, h: 84, r: -2 }, { l: 60, t: 6, w: 38, h: 44, r: 3 }, { l: 60, t: 50, w: 38, h: 44, r: -3 }]],
      4: [[{ l: 2, t: 4, w: 47, h: 45, r: -2 }, { l: 51, t: 4, w: 47, h: 45, r: 2 }, { l: 2, t: 51, w: 47, h: 45, r: 2 }, { l: 51, t: 51, w: 47, h: 45, r: -2 }]]
    },
    port: {
      1: [[{ l: 4, t: 8, w: 92, h: 84, r: 0 }]],
      2: [[{ l: 8, t: 4, w: 84, h: 44, r: -3 }, { l: 8, t: 50, w: 84, h: 44, r: 3 }],
          [{ l: 4, t: 3, w: 92, h: 58, r: -2 }, { l: 14, t: 60, w: 72, h: 36, r: 3 }]],
      3: [[{ l: 10, t: 2, w: 80, h: 31, r: -3 }, { l: 10, t: 34, w: 80, h: 31, r: 2 }, { l: 10, t: 66, w: 80, h: 31, r: -2 }],
          [{ l: 4, t: 2, w: 92, h: 48, r: -2 }, { l: 3, t: 52, w: 46, h: 44, r: 3 }, { l: 51, t: 52, w: 46, h: 44, r: -3 }]],
      4: [[{ l: 3, t: 4, w: 46, h: 45, r: -2 }, { l: 51, t: 4, w: 46, h: 45, r: 2 }, { l: 3, t: 51, w: 46, h: 45, r: 2 }, { l: 51, t: 51, w: 46, h: 45, r: -2 }]]
    }
  };

  // Toutes les photos qu'on peut trouver : article Wikipédia, catégorie Commons, et recherches Commons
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
        if (!urls[idx].sure && !/macron/i.test(pg.title)) return; // les recherches : il faut « Macron » dans le nom
        if (ii.width < 500 || ii.height < 400) return;
        const src = ii.thumburl || (ii.width <= 2500 ? ii.url : null);
        if (src) found.add(src);
      });
    });
    eggPhotos = [...found];
    return eggPhotos;
  }

  // Pioche sans répétition : on épuise tout le paquet avant de le rebattre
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

  const mkDiv = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
  const wpick = (table) => {
    let r = Math.random() * table.reduce((s, x) => s + x[1], 0);
    for (const [k, w] of table) { if ((r -= w) < 0) return k; }
    return table[0][0];
  };

  // Photos encadrées (blanc, polaroïd, néon, sans cadre), avec un effet d'arrivée chacune
  function addFramed(sc, pics, cells) {
    const frame = rand(PIC_FRAMES);
    const neon = rand(TINTS);
    pics.forEach((im, i) => {
      const c = cells[i];
      const cell = mkDiv('egg-cell');
      cell.style.cssText = `left:${c.l}%;top:${c.t}%;width:${c.w}%;height:${c.h}%`;
      const cw = innerWidth * c.w / 100 - 20, ch = innerHeight * c.h / 100 - 34;
      const k = Math.min(cw / im.naturalWidth, ch / im.naturalHeight, 1.6);
      const pic = document.createElement('img');
      pic.src = im.src; pic.alt = 'Emmanuel Macron';
      pic.className = `egg-pic fx-${rand(PIC_FX)} ${frame}`;
      pic.style.width = Math.max(40, Math.round(im.naturalWidth * k)) + 'px';
      pic.style.setProperty('--r', (c.r + (Math.random() * 3 - 1.5)).toFixed(1) + 'deg');
      pic.style.setProperty('--neon', neon);
      pic.style.animationDelay = (i * 0.18) + 's';
      if (Math.random() < 0.25) pic.style.filter = rand(PIC_FILTERS);
      cell.appendChild(pic);
      sc.appendChild(cell);
    });
  }

  function scatterCells(n, port) {
    return Array.from({ length: n }, () => {
      const w = port ? 50 + Math.random() * 25 : 30 + Math.random() * 16;
      const h = port ? 26 + Math.random() * 12 : 36 + Math.random() * 18;
      return { l: Math.random() * (100 - w), t: Math.random() * (100 - h), w, h, r: Math.random() * 24 - 12 };
    });
  }

  function buildText(phrase, big) {
    const pos = big ? 'mid' : rand(['top', 'bottom', 'bottom', 'mid', 'diag']);
    const st = rand(TEXT_ST);
    const t = mkDiv(`egg-text pos-${pos} tx-${rand(TEXT_FX)} ${st}${big ? ' big' : ''}`);
    t.textContent = phrase;
    t.style.fontFamily = rand(FONTS);
    t.style.color = rand(TEXT_COLORS);
    if (st === 'st-band') t.style.background = rand(TINTS);
    t.style.setProperty('--tr', (Math.random() * 6 - 3).toFixed(1) + 'deg');
    return t;
  }

  // Une « scène » : photos + fond + décor + phrase. Renvoie { el, ms } (ms = durée avant la suivante)
  function buildScene(type, pics, phrase) {
    const port = innerHeight > innerWidth;
    const o = port ? 'port' : 'land';
    const sc = mkDiv('egg-scene' + (Math.random() < 0.2 ? ' quake' : ''));
    let ms = 2800 + Math.random() * 1400;

    const tint = mkDiv('egg-tint');
    tint.style.background = `linear-gradient(${Math.floor(Math.random() * 360)}deg, ${rand(TINTS)}, ${rand(TINTS)})`;

    if (type === 'full' || type === 'split' || type === 'burst') {
      if (type === 'full') {
        const f = mkDiv('egg-full');
        f.style.backgroundImage = `url("${pics[0].src}")`;
        f.style.transformOrigin = rand(['20% 20%', '80% 30%', '50% 85%', 'center']);
        sc.appendChild(f);
      } else if (type === 'split') {
        const s = mkDiv('egg-split' + (port ? ' col' : ''));
        pics.forEach((im, i) => {
          const d = document.createElement('div');
          d.style.backgroundImage = `url("${im.src}")`;
          d.style.setProperty(port ? '--sx' : '--sy', i % 2 ? '100%' : '-100%');
          d.style.animationDelay = (i * 0.12) + 's';
          s.appendChild(d);
        });
        sc.appendChild(s);
      } else {
        pics.forEach((im, i) => {
          const b = mkDiv('egg-blip');
          b.style.backgroundImage = `url("${im.src}")`;
          b.style.animationDelay = (i * 0.35) + 's';
          sc.appendChild(b);
        });
        ms = pics.length * 350 + 900;
      }
      tint.style.opacity = '.3';
      sc.appendChild(tint);
    } else {
      const bg = mkDiv('egg-bg ' + rand(['', '', 'bg-bw', 'bg-sepia', 'bg-hue']));
      bg.style.backgroundImage = `url("${pics[0].src}")`;
      bg.style.setProperty('--h', Math.floor(Math.random() * 360) + 'deg');
      sc.append(bg, tint);
      if (type === 'single') addFramed(sc, pics, rand(LAYOUTS[o][1]));
      else if (type === 'multi') addFramed(sc, pics, rand(LAYOUTS[o][pics.length] || LAYOUTS[o][1]));
      else if (type === 'scatter') addFramed(sc, pics, scatterCells(pics.length, port));
      else if (type === 'text') ms = 2300;
    }

    // Décor au hasard : fuite de lumière, lignes VHS, bandes de cinéma
    shuffle(['leak', 'scan', 'bars', 'none', 'none']).slice(0, Math.random() < 0.5 ? 1 : 2).forEach((d) => {
      if (d === 'none') return;
      const x = mkDiv('egg-deco deco-' + d);
      x.style.setProperty('--lx', Math.floor(Math.random() * 100) + '%');
      x.style.setProperty('--ly', Math.floor(Math.random() * 100) + '%');
      sc.appendChild(x);
    });

    if (phrase) sc.appendChild(buildText(phrase, type === 'text'));
    if (Math.random() < 0.45) sc.appendChild(mkDiv('egg-flash'));
    return { el: sc, ms };
  }

  async function openEgg() {
    if (egg) return;
    const el = mkDiv('egg');
    const stage = mkDiv('egg-stage');

    const sparkles = mkDiv('egg-sparkles');
    for (let i = 0; i < 18; i++) {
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
    mark.textContent = 'montage by xX_FanDeMacron_Xx ✦ 2005';

    const close = document.createElement('button');
    close.className = 'egg-close'; close.type = 'button'; close.textContent = '✕';
    close.setAttribute('aria-label', 'Fermer le montage');
    close.addEventListener('click', closeEgg);

    // Musique : lecteur YouTube caché (on n'entend que le son)
    const music = document.createElement('iframe');
    music.className = 'egg-music';
    music.title = 'Musique';
    music.allow = 'autoplay; encrypted-media';
    const musicUrl = () => `https://www.youtube.com/embed/${MUSIC_ID}?autoplay=1&loop=1&playlist=${MUSIC_ID}&rel=0&r=${Date.now()}`;
    music.src = musicUrl();

    const bar = mkDiv('egg-bar');
    const hint = document.createElement('span'); hint.textContent = 'Échap pour fermer';
    const again = document.createElement('button');
    again.type = 'button'; again.className = 'egg-again'; again.textContent = '♪ pas de son ? clique ici';
    again.addEventListener('click', () => { music.src = musicUrl(); });
    bar.append(hint, again);

    el.append(stage, sparkles, vignette, mark, close, bar, music);
    document.body.appendChild(el);
    egg = { el, timer: 0 };
    requestAnimationFrame(() => el.classList.add('open'));

    let list = await fetchMacronPhotos();
    if (!egg || egg.el !== el) return;
    if (!list.length) { // repli : la photo de la carte
      const f = await getPhoto(MACRON);
      list = f && f.src ? [f.src] : [];
      if (!egg || egg.el !== el || !list.length) return;
    }

    const draw = makeDeck(list);
    const phrases = shuffle([...PHRASES]);
    let p = 0, first = true, prev = null, lastType = '', errors = 0;

    const next = async () => {
      if (!egg || egg.el !== el) return;
      let type = first ? 'single' : wpick(SCENE_TYPES);
      while (!first && type === lastType) type = wpick(SCENE_TYPES);
      const sizes = {
        single: 1, full: 1, text: 1,
        multi: 2 + Math.floor(Math.random() * 3), scatter: 3 + Math.floor(Math.random() * 3),
        split: 2 + Math.floor(Math.random() * 2), burst: 4 + Math.floor(Math.random() * 2)
      };
      let n = Math.min(sizes[type], list.length);
      if (n < 2 && ['multi', 'scatter', 'split', 'burst'].includes(type)) type = 'single';

      const pics = [];
      for (let round = 0; round < 4 && pics.length < n; round++) {
        const got = await Promise.all(Array.from({ length: n - pics.length }, () => loadPic(draw())));
        got.forEach((g) => { if (g) pics.push(g); });
        if (!egg || egg.el !== el) return;
      }
      if (!pics.length) {
        if (++errors > 3) return;
        egg.timer = setTimeout(next, 500);
        return;
      }
      errors = 0;

      const phrase = first ? EGG_TITLE
        : (type === 'text' || Math.random() < 0.7 ? phrases[p++ % phrases.length] : '');
      const { el: sc, ms } = buildScene(type, pics, phrase);

      // Transition : la nouvelle scène arrive par-dessus, ou l'ancienne part et dévoile la nouvelle
      if (prev && Math.random() < 0.45) {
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
      egg.timer = setTimeout(next, ms);
    };
    next();
  }

  function closeEgg() {
    if (!egg) return;
    clearTimeout(egg.timer);
    egg.el.remove(); // retire aussi l'iframe, donc la musique s'arrête
    egg = null;
  }

  // ============================================================
  // DÉMARRAGE
  // ============================================================
  if (!Array.from(filterEl.options).some((o) => o.value === filter)) filter = 'wiki';
  filterEl.value = filter;
  getPhoto(MACRON);
  pick();
  render();
})();
