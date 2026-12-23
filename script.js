/* ================================================================
   MACRON OU… ?
   Macron (toujours à droite) face à un dirigeant tiré au hasard (Wikidata)
   ou pris dans dirigeants.js. Tout est sauvegardé dans la clé « macronduel ».
   Carte de l'adversaire : une phrase « c'est qui », puis un fait marquant.
   L'easter egg est dans easter-egg.js + easter-egg.css.
   dirigeants.js doit être chargé AVANT script.js.
   ================================================================ */
(() => {
  'use strict';

  // ── Données : nom | pays | fonction | période | année | type | recherche ──
  const D = (typeof window.DIRIGEANTS === 'string' ? window.DIRIGEANTS : '').split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//') && !l.startsWith('#'))
    .map((l) => {
      const [n, p, f, t, y, k, q] = l.split('|').map((s) => s.trim());
      return { n, p, f, t, y: +y, k, q };
    })
    .filter((d) => d.n);

  const MACRON = {
    n: 'Emmanuel Macron', p: 'France', f: 'Président de la République', t: 'depuis 2017',
    y: 2017, k: 'c', macron: true, q: '=Emmanuel Macron'
  };

  // ── État et sauvegarde ──────────────────────────────────────
  const KEY = 'macronduel';
  let res = {}, hist = [], filter = 'wiki', imgStore = {};
  try {
    let s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || typeof s !== 'object') { // migration des anciennes clés
      const old = JSON.parse(localStorage.getItem('macron-duel:v1') || 'null') || {};
      s = {
        res: old.res, hist: old.hist, filter: old.w ? old.filter : 'wiki',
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

  let cur = null;       // adversaire affiché
  let queue = [];       // prochains adversaires (liste choisie)
  let wikiQueue = [];   // prochains adversaires (Wikidata)
  let loading = false, refilling = false, wikiToken = 0;
  const wikiSeen = new Map();
  const skipped = new Set();

  const $ = (id) => document.getElementById(id);
  const duelEl = $('duel'), filterEl = $('filter'), historyEl = $('history');
  const rand = (a) => a[Math.floor(Math.random() * a.length)];

  async function getJson(url, delai = 12000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), delai);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      return r.ok ? await r.json() : undefined;
    } catch (e) {
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }
  const WIKI = 'https://fr.wikipedia.org/w/api.php?action=query&redirects=1&format=json&formatversion=2&origin=*';

  // ── Photos ──────────────────────────────────────────────────
  const imgMem = new Map();

  async function fetchPhoto(d) {
    const exact = d.q && d.q[0] === '=';
    const j = await getJson(WIKI + '&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=500'
      + '&exintro=1&explaintext=1&exsentences=5'
      + (exact
        ? '&titles=' + encodeURIComponent(d.q.slice(1))
        : '&generator=search&gsrnamespace=0&gsrlimit=1&gsrsearch=' + encodeURIComponent(d.q || `${d.n} ${d.f} ${d.p}`)));
    if (!j) return undefined; // erreur réseau : pas de cache
    const pg = j.query && j.query.pages && j.query.pages[0];
    if (!pg || pg.missing) return exact ? fetchPhoto({ ...d, q: d.q.slice(1) }) : null;
    return { src: pg.thumbnail ? pg.thumbnail.source : 0, title: pg.title, extract: pg.extract || '' };
  }

  function getPhoto(d) {
    if (imgMem.has(d.n)) return imgMem.get(d.n);
    const c = imgStore[d.n];
    const p = c !== undefined
      ? Promise.resolve(c ? { src: c[0], title: c[1], extract: c[2] || '' } : null)
      : fetchPhoto(d).then((r) => {
        if (r === undefined) { imgMem.delete(d.n); return null; }
        imgStore[d.n] = r ? [r.src, r.title, r.extract] : 0;
        save();
        return r;
      });
    imgMem.set(d.n, p);
    return p;
  }

  // ── Portrait : « c'est qui » + un fait ──────────────────────
  const factMem = new Map();

  const phrases = (t) => {
    const out = [];
    t.replace(/\s*\([^()]*\)/g, '').replace(/\s+/g, ' ').trim()
      .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«"])/)
      .forEach((p) => {
        const last = out[out.length - 1];
        if (last && /(\b(av|apr|J\.-C|St|Mme?|Dr|env)|\b\p{Lu})\.$/u.test(last)) out[out.length - 1] += ' ' + p;
        else if (p) out.push(p);
      });
    return out;
  };

  // Plus la note est haute, plus le fait aide à cerner la personne
  const INTERET = [
    [3, /surnommé|connue? pour|célèbre|considéré/i],
    [3, /aboli|réform|instaur|fonda|fonde |indépendance|modernis|dictat|répression|massacre|génocide|coup d['’]État|droit de vote/i],
    [2, /guerre|conqu|traité|renvers|assassin|abdiqu|exil|scandale|corruption|condamn|révolution/i],
    [-5, /\bnaît|\bnée? (le|à|en)\b|fils de|fille de|épouse|mariage|études|diplômé/i]
  ];
  const note = (x) => INTERET.reduce((n, [pts, re]) => n + (re.test(x) ? pts : 0), 0);
  const meilleur = (l) => l.filter((x) => x.length >= 40 && x.length <= 300 && note(x) > 0)
    .sort((a, b) => note(b) - note(a))[0];
  const court = (x) => (x.length <= 170 ? x : x.slice(0, 165).replace(/[\s,;:]+\S*$/, '') + '…');

  function getFacts(d, found) {
    if (factMem.has(d.n)) return factMem.get(d.n);
    const p = getJson(WIKI + '&prop=extracts&explaintext=1&exsectionformat=plain&titles=' + encodeURIComponent(found.title))
      .then((j) => {
        const pg = j && j.query && j.query.pages && j.query.pages[0];
        if (!pg || !pg.extract) factMem.delete(d.n); // échec : on réessaiera
        const [intro = '', ...reste] = ((pg && pg.extract) || found.extract).split(/\n{3,}/);
        const [qui = '', ...suite] = phrases(intro);
        const fait = meilleur(suite) || meilleur(phrases(reste.join(' ').slice(0, 8000))) || suite[0];
        return court(qui) + (fait ? '\n\n➜ ' + court(fait) : '');
      });
    factMem.set(d.n, p);
    return p;
  }

  function prefetch(d) {
    getPhoto(d).then((found) => { if (found && !d.macron) getFacts(d, found); });
  }

  // ── Tirage : liste choisie ──────────────────────────────────
  function matches(d, f) {
    if (f === 'all') return true;
    if (f === 'pape') return d.k === 'p';
    if (f === 'antique') return d.y < 500;
    if (f === 'moyen') return d.y >= 500 && d.y < 1500;
    if (f === 'moderne') return d.y >= 1500 && d.y < 1789;
    return d.y >= 1789;
  }
  const available = () => D.filter((d) => !res[d.n] && matches(d, filter));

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
    const fresh = avail.filter((d) => !skipped.has(d.n));
    if (fresh.length) avail = fresh; else skipped.clear();
    const prev = cur;
    queue = queue.filter((d) => avail.includes(d) && d !== prev);
    cur = queue.length ? queue.shift() : rand(avail.length > 1 ? avail.filter((d) => d !== prev) : avail);
    refillQueue(avail);
  }

  // ── Tirage : Wikidata ───────────────────────────────────────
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
    const j = await getJson(SPARQL + encodeURIComponent(q), 25000);
    return (j && j.results && j.results.bindings) || null;
  }

  const yearOf = (v) => { const m = v && /^(-?\d+)-/.exec(v.value); return m ? parseInt(m[1], 10) : null; };
  const fmtYear = (y) => (y < 0 ? `${-y} av. J.-C.` : String(y));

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

  let countries = null, popeList = null;
  const countryCache = new Map();
  const QUEUE_SIZE = 40, PREFETCH_SIZE = 8;
  const pending = new Set();
  const isFree = (d) => !res[d.n] && !(cur && cur.n === d.n) && !wikiQueue.some((x) => x.n === d.n);

  async function getCountries() {
    const rows = await sparql(COUNTRIES_Q);
    if (!rows) return null;
    return rows.map((b) => ({ id: b.c.value.split('/').pop(), name: b.cLabel ? b.cLabel.value : '' }))
      .filter((c) => c.name && !/^Q\d+$/.test(c.name));
  }

  // Ajoute UN dirigeant à la file, d'un pays pas encore présent
  async function loadOne() {
    const used = new Set(wikiQueue.map((x) => x.p));
    pending.forEach((p) => used.add(p));
    if (cur) used.add(cur.p);
    let d = null;

    if (Math.random() < 0.15 && !used.has('Rome')) { // un pape
      pending.add('Rome');
      try {
        if (!popeList) { const rows = await sparql(POPE_Q); popeList = rows ? parseRows(rows, 'Rome') : null; }
        const free = (popeList || []).filter(isFree);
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
            if (rows) countryCache.set(c.id, parseRows(rows, c.name));
          }
          const free = (countryCache.get(c.id) || []).filter(isFree);
          if (free.length) d = rand(free);
        } finally { pending.delete(c.name); }
        used.add(c.name);
      }
    }
    if (!d || !isFree(d)) return 0;
    wikiQueue.push(d);
    if (wikiQueue.length <= PREFETCH_SIZE) prefetch(d);
    return 1;
  }

  function takeFromQueue(lastCountry) {
    wikiQueue = wikiQueue.filter((d) => !res[d.n]);
    const i = Math.max(0, wikiQueue.findIndex((d) => d.p !== lastCountry));
    return wikiQueue.length ? wikiQueue.splice(i, 1)[0] : null;
  }

  async function topUp() {
    if (refilling) return;
    refilling = true;
    try {
      let fails = 0;
      while (wikiQueue.length < QUEUE_SIZE && fails < 6) {
        const need = Math.min(4, QUEUE_SIZE - wikiQueue.length);
        const got = await Promise.all(Array.from({ length: need }, loadOne));
        if (!got.some(Boolean)) fails++;
        wikiQueue.slice(0, PREFETCH_SIZE).forEach(prefetch);
      }
    } finally { refilling = false; }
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
      if (!d) { // Wikidata ne répond pas : liste choisie
        const pool = D.filter((x) => !res[x.n]);
        d = pool.length ? rand(pool) : null;
      }
    }
    if (token !== wikiToken) return;
    loading = false;
    cur = d;
    if (cur) wikiSeen.set(cur.n, cur);
    render();
    wikiQueue.slice(0, PREFETCH_SIZE).forEach(prefetch);
    topUp();
  }

  // ── Affichage ───────────────────────────────────────────────
  const initials = (name) => name.replace(/\(.*?\)/g, '').split(/[\s-]+/)
    .filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0]).join('') || name[0];

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function cardEl(d, side, keys) {
    const c = el('div', 'card' + (d.macron ? ' is-macron' : ''));
    c.setAttribute('role', 'button');
    c.setAttribute('tabindex', '0');
    c.setAttribute('aria-label', `Choisir ${d.n}`);

    const photo = el('div', 'photo');
    const ph = el('div', 'ph', initials(d.n));
    photo.appendChild(ph);

    const info = el('div', 'info');
    const an = el('div', 'anec');
    const src = el('div', 'src');
    const key = el('div', 'key kbdhint');
    keys.forEach((k, i) => {
      if (i) key.append(' ');
      key.append(el('kbd', '', k));
    });
    if (d.macron) { an.classList.add('heart'); an.textContent = '❤️'; }
    info.append(el('div', 'name', d.n), el('div', 'where', `${d.p} - ${d.f}` + (d.t ? ` (${d.t})` : '')), an, src, key);
    c.append(photo, info);
    c.addEventListener('click', () => choose(side));
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); choose(side); }
    });

    getPhoto(d).then((found) => {
      if (!found || !c.isConnected) return;
      if (!d.macron) {
        getFacts(d, found).then((texte) => {
          if (!c.isConnected) return;
          Object.assign(an.style, { whiteSpace: 'pre-line', height: 'auto', webkitLineClamp: 'unset' });
          an.textContent = texte;
        });
      }
      const a = el('a', '', `Wikipédia : ${found.title}`);
      a.href = 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(found.title.replace(/ /g, '_'));
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.addEventListener('click', (e) => e.stopPropagation());
      src.appendChild(a);
      if (!found.src) return;
      const img = new Image();
      img.alt = d.n;
      img.decoding = 'async';
      img.onload = () => {
        if (!c.isConnected) return;
        ph.remove();
        photo.style.setProperty('--img', `url("${found.src}")`);
        img.classList.add('on');
        photo.appendChild(img);
      };
      img.onerror = () => { delete imgStore[d.n]; imgMem.delete(d.n); save(); };
      img.src = found.src;
    });
    return c;
  }

  function renderDuel() {
    duelEl.innerHTML = '';
    if (!cur) {
      const e = el('div', 'empty');
      const titre = loading ? 'Recherche d’un dirigeant sur Wikipédia…'
        : (Object.keys(res).length ? 'Plus personne à comparer ici' : 'Rien à afficher');
      e.append(el('strong', '', titre), loading ? '' : 'Change de filtre (F) ou réinitialise (R) pour recommencer.');
      duelEl.appendChild(e);
      return;
    }
    duelEl.append(cardEl(cur, 'L', ['←', 'Q']), el('div', 'vs', 'VS'), cardEl(MACRON, 'R', ['→', 'D']));
    duelEl.classList.remove('pop'); void duelEl.offsetWidth; duelEl.classList.add('pop');
  }

  function fillList(ul, names) {
    ul.innerHTML = '';
    if (!names.length) {
      const li = el('li', '', 'Personne pour l’instant');
      li.style.color = 'var(--mut)';
      ul.appendChild(li);
      return;
    }
    names.slice().sort((a, b) => hist.indexOf(b) - hist.indexOf(a)).forEach((n) => {
      const d = D.find((x) => x.n === n) || wikiSeen.get(n);
      const li = el('li', '', n);
      if (d) li.appendChild(el('span', '', ` — ${d.p}${d.t ? ', ' + d.t : ''}`));
      ul.appendChild(li);
    });
  }

  function renderScore() {
    const names = Object.keys(res);
    const wins = names.filter((n) => res[n] === 'W');
    const losses = names.filter((n) => res[n] === 'L');
    const w = wins.length, l = losses.length, tot = w + l;
    const restants = filter === 'wiki' ? 0 : available().length;

    $('w').textContent = w;
    $('l').textContent = l;
    $('wl').textContent = 'Macron';
    $('ll').textContent = 'Autres dirigeants';
    $('ba').style.width = tot ? (w / tot * 100) + '%' : '50%';
    $('bb').style.width = tot ? (l / tot * 100) + '%' : '50%';
    $('pct').textContent = tot
      ? `Macron l'emporte dans ${Math.round(w / tot * 100)} % des duels (${tot} duel${tot > 1 ? 's' : ''})`
      : 'Aucun duel pour l’instant';
    $('left').textContent = filter === 'wiki' ? 'adversaires illimités'
      : `${restants} ${restants > 1 ? 'adversaires restants' : 'adversaire restant'}`;
    $('undoBtn').disabled = !hist.length;
    $('hw').textContent = `Macron préféré à (${w})`;
    $('hl').textContent = `Préférés à Macron (${l})`;
    fillList($('lw'), wins);
    fillList($('ll2'), losses);
  }

  function render() { renderDuel(); renderScore(); }

  // ── Actions ─────────────────────────────────────────────────
  function choose(side) {
    if (!cur) return;
    res[cur.n] = side === 'R' ? 'W' : 'L'; // Macron est à droite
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
    queue = [];
    save();
    if (cur && filter !== 'wiki') refillQueue(available());
    render();
  }

  function reset() {
    if (!Object.keys(res).length || !confirm('Tout remettre à zéro ?')) return;
    res = {}; hist = [];
    cur = null; queue = [];
    skipped.clear();
    save();
    pick();
    render();
  }

  const toggleHistory = () => historyEl.classList.toggle('open');

  function setFilter(f) {
    filter = f;
    filterEl.value = f;
    save();
    cur = null; queue = [];
    pick();
    render();
  }

  // ── Événements et démarrage ─────────────────────────────────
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

  if (!Array.from(filterEl.options).some((o) => o.value === filter)) filter = 'wiki';
  filterEl.value = filter;
  getPhoto(MACRON);
  pick();
  render();
})();
