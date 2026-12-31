// Biblioteka Hydry: reads data.json (built by tools/library/build.py from the repo)
// and keeps Piotr's own edits, ideas, picture notes and the save log in the
// artifact's database (collections edits, ideas, artnotes, log, meta).
{
const $ = id => document.getElementById(id);
const S = {data: null, db: null, edits: {}, ideas: {}, notes: {}, log: [], handoff: null, tab: 'lore', cat: 'all', q: '', loaded: false, open: {}};
const TABS = [['lore', 'Lore'], ['grafiki', 'Grafiki'], ['walka', 'Walka'], ['talenty', 'Talenty'], ['inne', 'Inne mechaniki'], ['pomysly', 'Pomysły'], ['dziennik', 'Dziennik i przekazanie']];
const TABNAME = {...Object.fromEntries(TABS), ogolne: 'Inne'};
const docId = s => String(s).replace(/[^A-Za-z0-9_.~:@+-]/g, c => '+' + c.charCodeAt(0).toString(16)).slice(0, 190);

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k instanceof Node ? k : String(k));
  return e;
}
const fmt = t => { const d = new Date(t); return d.toLocaleDateString('pl-PL', {day: 'numeric', month: 'short'}) + ' ' + d.toLocaleTimeString('pl-PL', {hour: '2-digit', minute: '2-digit'}); };
const status = (msg, bad) => { const s = $('status'); s.textContent = msg; s.classList.toggle('bad', !!bad); };

// Text with #123 turned into picture links (built as DOM, never HTML).
function linked(text) {
  const out = []; let last = 0; text = String(text || '');
  text.replace(/\*\*([^*\n]+)\*\*|#(\d{1,4})\b/g, (m, bold, n, i) => {
    out.push(text.slice(last, i));
    out.push(bold ? h('strong', null, bold) : artByN[n] ? h('a', {class: 'ref', onclick: () => openArt(+n)}, m) : m);
    last = i + m.length;
  });
  out.push(text.slice(last));
  return out;
}

let artByN = {}, entryById = {};
const textOf = e => S.edits[e.id]?.text ?? e.text;

// ---------- rendering ----------
function renderTabs() {
  const nav = $('tabs'); nav.replaceChildren();
  const ideasN = Object.keys(S.ideas).length;
  for (const [id, label] of TABS) {
    const extra = id === 'pomysly' && ideasN ? h('span', {class: 'cnt'}, ideasN) : id === 'dziennik' && pendingCount() ? h('span', {class: 'cnt'}, pendingCount()) : null;
    nav.append(h('a', {href: '#' + id, 'aria-current': S.tab === id ? 'page' : null}, h('img', {class: 'seal', src: `ui/seal_${id}.webp`, alt: ''}), label, extra));
  }
}
function pendingCount() { return S.log.filter(l => !S.handoff || l.at > S.handoff).length; }

function render() {
  renderTabs();
  $('hero').style.setProperty('--hero', `url(ui/hero_${S.tab}.webp)`);
  const m = $('main'); m.replaceChildren();
  if (!S.data) { m.append(h('p', {class: 'empty'}, 'Wczytuję bibliotekę…')); return; }
  if (S.tab === 'grafiki') return renderGallery(m);
  if (S.tab === 'pomysly') return renderIdeas(m);
  if (S.tab === 'dziennik') return renderLog(m);
  renderEntries(m, S.tab);
}

function matches(e) {
  if (!S.q) return true;
  const q = S.q.toLowerCase();
  if (/^\d+$/.test(q)) return e.pics.some(p => String(p.n) === q);
  return (e.title + '\n' + textOf(e) + '\n' + e.section).toLowerCase().includes(q);
}

// The whole picture inside its box: small pixel art stays sharp when enlarged, big pictures are shrunk smoothly.
function pic(a, box) {
  return h('span', {class: 'pic'}, h('img', {class: Math.max(a.w, a.h) < box * (window.devicePixelRatio || 1) ? 'px' : null, src: a.src || `img/${a.n}.webp`, alt: a.key, loading: 'lazy'}));
}
function thumb(p, size) {
  const a = artByN[p.n];
  return h('button', {class: 'thumb', style: size ? `width:${size}px` : null, title: a ? a.key : '', onclick: ev => { ev.stopPropagation(); openArt(p.n); }},
    a ? pic(a, size || 64) : '?', h('span', {class: 'num'}, '#' + p.n + (p.frame != null ? '/' + p.frame : '')));
}

function renderEntries(m, tab) {
  const list = S.data.entries.filter(e => e.tab === tab && matches(e));
  const ideas = Object.values(S.ideas).filter(i => i.tab === tab);
  m.append(h('p', {class: 'hint'}, 'Kliknij wpis, żeby go przeczytać całego i edytować. Twoja wersja zapisuje się osobno, a oryginał z gry zostaje do porównania. ', h('a', {class: 'ref', onclick: () => openIdea(null, tab)}, 'Dodaj pomysł w tym dziale'), ideas.length ? ` (masz tu ${ideas.length})` : ''));
  if (!list.length) { m.append(h('p', {class: 'empty'}, 'Nic nie pasuje do wyszukiwania.')); return; }
  const secs = [];
  for (const e of list) { let s = secs.find(x => x.name === e.section); if (!s) secs.push(s = {name: e.section, items: []}); s.items.push(e); }
  secs.forEach((s, i) => {
    const edited = s.items.filter(e => S.edits[e.id]).length;
    const key = tab + '|' + s.name;
    m.append(h('details', {class: 'sec', open: S.q || (S.open[key] ?? i === 0) ? true : null, ontoggle: ev => { if (!S.q) S.open[key] = ev.target.open; }},
      h('summary', null, h('h3', null, s.name), h('small', null, `${s.items.length} wpisów` + (edited ? `, ${edited} zmienionych` : ''))),
      h('div', {class: 'cards'}, s.items.map(card))));
  });
}
function card(e) {
  return h('div', {class: 'card', role: 'button', tabindex: 0, onclick: () => openEntry(e.id), onkeydown: ev => ev.key === 'Enter' && openEntry(e.id)},
    h('h4', null, e.title, S.edits[e.id] ? h('span', {class: 'badge'}, 'twoja wersja') : null),
    e.pics.length ? h('div', {class: 'thumbs'}, e.pics.slice(0, 5).map(p => thumb(p))) : null,
    h('p', null, textOf(e).slice(0, 400).replaceAll('**', '')));
}

function renderGallery(m) {
  const cats = S.data.cats.filter(c => S.data.art.some(a => a.cat === c.id));
  const noted = Object.keys(S.notes).length;
  m.append(h('p', {class: 'hint'}, `Każda grafika ma stały numer, który zostaje z nią także po podmianie pliku. Napisz mi np. „#57: krótsza szyja”, albo zostaw uwagę przy grafice. Grafiki z uwagą mają złotą kropkę (${noted}).`));
  const bar = h('div', {class: 'bar'});
  const chip = (id, label) => bar.append(h('button', {class: 'chip', 'aria-pressed': S.cat === id ? 'true' : 'false', onclick: () => { S.cat = id; render(); }}, label));
  chip('all', 'Wszystkie'); chip('noted', 'Z uwagami'); cats.forEach(c => chip(c.id, c.label));
  m.append(bar);
  const q = S.q.toLowerCase();
  const arts = S.data.art.filter(a => (S.cat === 'all' || (S.cat === 'noted' ? S.notes[a.n] : a.cat === S.cat))
    && (!q || String(a.n) === q || a.key.toLowerCase().includes(q)));
  if (!arts.length) { m.append(h('p', {class: 'empty'}, 'Brak grafik.')); return; }
  m.append(h('div', {class: 'gallery'}, arts.map(a => h('button', {class: 'tile' + (S.notes[a.n] ? ' noted' : ''), onclick: () => openArt(a.n), title: a.key},
    pic(a, 150), h('span', {class: 'cap'}, h('span', {class: 'num'}, '#' + a.n), h('span', {class: 'key'}, a.key),
      S.notes[a.n] ? h('span', {class: 'dot'}) : null)))));
}

function renderIdeas(m) {
  m.append(h('div', {class: 'row'}, h('button', {class: 'primary', onclick: () => openIdea(null, 'ogolne')}, 'Nowy pomysł')));
  const list = Object.values(S.ideas).filter(i => !S.q || (i.title + i.text).toLowerCase().includes(S.q.toLowerCase())).sort((a, b) => b.at - a.at);
  if (!list.length) { m.append(h('p', {class: 'empty'}, 'Jeszcze nie ma pomysłów. Zapisuj tu wszystko, co przyjdzie do głowy: lore, mechaniki, grafiki.')); return; }
  for (const i of list) {
    const about = i.about && entryById[i.about];
    m.append(h('div', {class: 'idea'},
      h('h4', null, i.title || '(bez tytułu)', h('span', {class: 'badge moss'}, TABNAME[i.tab] || i.tab)),
      h('p', {class: 'where'}, fmt(i.at), about ? h('span', null, ' · do wpisu: ', h('a', {class: 'ref', onclick: () => openEntry(about.id)}, about.title)) : ''),
      h('div', {class: 'text'}, linked(i.text)),
      h('button', {onclick: () => openIdea(i.id)}, 'Edytuj')));
  }
}

const KIND = {edit: 'Zmiana tekstu', restore: 'Powrót do oryginału', idea: 'Pomysł', ideaDel: 'Usunięty pomysł', art: 'Uwaga do grafiki'};
function renderLog(m) {
  m.append(h('p', {class: 'hint'}, 'Każdy zapis trafia tu z godziną. Wybierz zakres, skopiuj tekst i wklej go do czatu ze mną albo do Astry. Możesz też po prostu napisać mi „sprawdź bibliotekę”: odczytam twoje zmiany sam, bez kopiowania. „Oznacz jako przekazane” ustawia punkt, od którego liczy się następna paczka.'));
  const sel = h('select', {id: 'range', onchange: () => { S.range = sel.value; render(); }},
    [['since', 'Od ostatniego przekazania'], ['today', 'Dzisiaj'], ['all', 'Wszystko']].map(([v, l]) => h('option', {value: v, selected: (S.range || 'since') === v ? true : null}, l)));
  const items = rangeItems();
  const text = exportText(items);
  const ta = h('textarea', {class: 'editor export', readonly: true, 'aria-label': 'Tekst do skopiowania'}, text);
  m.append(h('div', {class: 'row'}, sel,
    h('button', {class: 'primary', onclick: async ev => { try { await navigator.clipboard.writeText(text); ev.target.textContent = 'Skopiowane'; } catch { ta.select(); ev.target.textContent = 'Zaznaczone: skopiuj ręcznie'; } }}, 'Kopiuj do schowka'),
    h('button', {onclick: markHanded, disabled: !S.db || !items.length}, 'Oznacz jako przekazane')));
  m.append(h('p', {class: 'where'}, S.handoff ? 'Ostatnio przekazane: ' + fmt(S.handoff) : 'Nic jeszcze nie przekazano.'), ta);
  m.append(h('h3', {style: 'margin:22px 0 8px'}, 'Dziennik zapisów'));
  if (!S.log.length) { m.append(h('p', {class: 'empty'}, 'Pusty.')); return; }
  m.append(h('table', {class: 'log'}, h('tbody', null, S.log.slice(0, 400).map(l => h('tr', null,
    h('td', null, fmt(l.at)), h('td', null, KIND[l.kind] || l.kind), h('td', null, l.title, (!S.handoff || l.at > S.handoff) ? h('span', {class: 'badge'}, 'nowe') : null))))));
}

// ---------- export ----------
function rangeItems() {
  const r = S.range || 'since';
  const start = new Date(); start.setHours(0, 0, 0, 0);
  return S.log.filter(l => r === 'all' || (r === 'today' ? l.at >= +start : !S.handoff || l.at > S.handoff)).slice().sort((a, b) => a.at - b.at);
}
function exportText(items) {
  if (!items.length) return 'Brak zmian w tym zakresie.';
  const last = new Map(), first = new Map();
  for (const l of items) { const k = (l.kind === 'restore' ? 'edit' : l.kind === 'ideaDel' ? 'idea' : l.kind) + '|' + l.target; if (!first.has(k)) first.set(k, l); last.set(k, l); }
  const out = [`# Biblioteka Hydry: zmiany ${fmt(items[0].at)} – ${fmt(items[items.length - 1].at)}`,
    'To notatki Piotra z biblioteki (lore, mechaniki, grafiki). To nie są jeszcze decyzje wpisane do gry. Numery grafik (#N) pochodzą z biblioteki: tools/library/art-numbers.json w repo zamienia numer na klucz w src/assets/manifest.json.', ''];
  const edits = [...last.entries()].filter(([k]) => k.startsWith('edit|'));
  if (edits.length) {
    out.push('## Poprawione teksty', '');
    for (const [k, l] of edits) {
      const e = entryById[l.target];
      out.push(`### ${l.title}`, `Gdzie: ${e ? TABNAME[e.tab] + ' › ' + e.section : '?'} · id ${l.target}${e && e.source ? ' · plik ' + e.source : ''}`);
      if (l.kind === 'restore') out.push('Piotr wrócił do oryginalnego tekstu (cofnął swoją zmianę).', '');
      else out.push('', 'Nowa wersja Piotra:', '"""', l.text, '"""', '', 'Było:', '"""', first.get(k).prev ?? '', '"""', '');
    }
  }
  const arts = [...last.entries()].filter(([k]) => k.startsWith('art|'));
  if (arts.length) {
    out.push('## Uwagi do grafik', '');
    for (const [, l] of arts) out.push(`- #${l.target} (${artByN[l.target]?.key || '?'}): ${l.text || '(uwaga usunięta)'}`);
    out.push('');
  }
  const ideas = [...last.entries()].filter(([k]) => k.startsWith('idea|'));
  if (ideas.length) {
    out.push('## Pomysły', '');
    for (const [, l] of ideas) {
      if (l.kind === 'ideaDel') { out.push(`### (usunięty) ${l.title}`, ''); continue; }
      const about = l.about && entryById[l.about];
      out.push(`### ${l.title} [${TABNAME[l.tab] || l.tab}]` + (about ? ` (do wpisu: ${about.title}, id ${about.id})` : ''), l.text, '');
    }
  }
  return out.join('\n');
}

// ---------- entry dialog ----------
let cur = null;
function openEntry(id) {
  const e = entryById[id]; if (!e) return; cur = e;
  $('eWhere').textContent = `${TABNAME[e.tab]} › ${e.section}`;
  $('eTitle').textContent = e.title;
  $('ePics').replaceChildren(...e.pics.map(p => thumb(p, 96)));
  const ed = S.edits[e.id];
  const flag = $('eFlag');
  flag.hidden = !(ed && ed.base !== e.text);
  flag.textContent = 'Tekst w grze zmienił się od czasu twojej edycji. Zajrzyj do oryginału, zanim zapiszesz.';
  $('eSource').textContent = (e.source ? 'Źródło: ' + e.source + ' · ' : '') + 'id: ' + e.id + (ed ? ' · twoja wersja z ' + fmt(ed.at) : '');
  showView(false);
  let draft = null; try { draft = localStorage.getItem('draft:' + e.id); } catch {}
  if (draft != null && draft !== textOf(e)) { startEdit(); $('eText').value = draft; status('Przywrócono niezapisany szkic.'); }
  $('entryDlg').showModal();
}
function showView(orig) {
  const e = cur, v = $('eView');
  v.className = 'text' + (orig ? ' orig' : '');
  v.replaceChildren(...linked(orig ? e.text : textOf(e)));
  v.hidden = false; $('eText').hidden = true;
  $('eEdit').hidden = false; $('eSave').hidden = true; $('eCancel').hidden = true;
  $('eOrig').hidden = !S.edits[e.id]; $('eOrig').textContent = orig ? 'Pokaż twoją wersję' : 'Pokaż oryginał';
  $('eOrig').onclick = () => showView(!orig);
  $('eRestore').hidden = !S.edits[e.id];
}
function startEdit() {
  $('eText').value = textOf(cur); $('eText').hidden = false; $('eView').hidden = true;
  $('eEdit').hidden = true; $('eSave').hidden = false; $('eCancel').hidden = false; $('eOrig').hidden = true; $('eRestore').hidden = true;
  $('eSave').disabled = !S.db; $('eText').focus();
}
$('eEdit').onclick = startEdit;
$('eCancel').onclick = () => { try { localStorage.removeItem('draft:' + cur.id); } catch {} showView(false); };
$('eText').addEventListener('input', () => { try { localStorage.setItem('draft:' + cur.id, $('eText').value); } catch {} });
$('eSave').onclick = async () => {
  const e = cur, text = $('eText').value.trim(), prev = textOf(e);
  if (text === prev.trim()) { showView(false); return; }
  await save('Zapisuję…', async () => {
    const at = Date.now();
    await S.db.doc('edits/' + docId(e.id)).set({entry: e.id, title: e.title, text, base: e.text, at});
    await addLog({kind: 'edit', target: e.id, title: e.title, text, prev, at});
    try { localStorage.removeItem('draft:' + e.id); } catch {}
  });
  showView(false);
};
$('eRestore').onclick = async () => {
  const e = cur;
  await save('Przywracam…', async () => {
    const prev = textOf(e);
    await S.db.doc('edits/' + docId(e.id)).delete();
    await addLog({kind: 'restore', target: e.id, title: e.title, text: e.text, prev, at: Date.now()});
  });
  showView(false);
};
$('eIdea').onclick = () => { $('entryDlg').close(); openIdea(null, cur.tab, cur.id); };

// ---------- art dialog ----------
let curArt = null;
function openArt(n) {
  const a = artByN[n]; if (!a) return; curArt = a;
  const cat = S.data.cats.find(c => c.id === a.cat);
  $('aWhere').textContent = cat ? cat.label : '';
  $('aTitle').textContent = `#${a.n} · ${a.key}`;
  $('aImg').className = Math.max(a.w, a.h) <= 256 ? 'px' : ''; $('aImg').src = a.src || `img/${a.n}.webp`; $('aImg').alt = a.key;
  $('aInfo').textContent = `${a.w}×${a.h} px` + (a.frames ? ` · arkusz, ${a.frames} klatek (klatki liczone od 0)` : '');
  const uses = a.uses.map(id => entryById[id]).filter(Boolean);
  $('aUses').replaceChildren(...(uses.length ? [h('span', {class: 'where'}, 'Używana we wpisach: ')].concat(uses.map(e => h('a', {class: 'ref', onclick: () => { $('artDlg').close(); openEntry(e.id); }}, e.title))) : []));
  let draft = null; try { draft = localStorage.getItem('draft:art' + n); } catch {}
  $('aNote').value = draft ?? S.notes[n]?.text ?? '';
  $('aSave').disabled = !S.db;
  if (!$('artDlg').open) $('artDlg').showModal();
}
$('aNote').addEventListener('input', () => { try { localStorage.setItem('draft:art' + curArt.n, $('aNote').value); } catch {} });
$('aSave').onclick = async () => {
  const a = curArt, text = $('aNote').value.trim(), prev = S.notes[a.n]?.text || '';
  if (text === prev) return;
  await save('Zapisuję uwagę…', async () => {
    const at = Date.now();
    if (text) await S.db.doc('artnotes/' + a.n).set({n: a.n, key: a.key, text, at});
    else await S.db.doc('artnotes/' + a.n).delete();
    await addLog({kind: 'art', target: String(a.n), title: `#${a.n} ${a.key}`, text, prev, at});
    try { localStorage.removeItem('draft:art' + a.n); } catch {}
  });
};
const step = d => { const list = S.data.art; const i = list.findIndex(x => x.n === curArt.n); const nx = list[(i + d + list.length) % list.length]; openArt(nx.n); };
$('aPrev').onclick = () => step(-1); $('aNext').onclick = () => step(1);
document.addEventListener('keydown', ev => { if ($('artDlg').open && document.activeElement !== $('aNote')) { if (ev.key === 'ArrowLeft') step(-1); if (ev.key === 'ArrowRight') step(1); } });

// ---------- idea dialog ----------
let curIdea = null;
function openIdea(id, tab, about) {
  const i = id ? S.ideas[id] : null;
  curIdea = i ? {...i} : {id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), tab: tab || 'lore', about: about || null, title: '', text: ''};
  $('iHead').textContent = i ? 'Pomysł' : 'Nowy pomysł';
  $('iTitle').value = curIdea.title; $('iTab').value = curIdea.tab; $('iText').value = curIdea.text;
  const ab = curIdea.about && entryById[curIdea.about];
  $('iAbout').textContent = ab ? 'Do wpisu: ' + ab.title : '';
  $('iDel').hidden = !i; $('iSave').disabled = !S.db;
  $('ideaDlg').showModal();
}
$('iSave').onclick = async () => {
  const it = {...curIdea, title: $('iTitle').value.trim(), tab: $('iTab').value, text: $('iText').value.trim(), at: Date.now()};
  if (!it.title && !it.text) return;
  if (!it.title) it.title = it.text.split('\n')[0].slice(0, 60);
  it.created = it.created || it.at;
  await save('Zapisuję pomysł…', async () => {
    await S.db.doc('ideas/' + it.id).set(it);
    await addLog({kind: 'idea', target: it.id, title: it.title, text: it.text, tab: it.tab, about: it.about, at: it.at});
  });
  $('ideaDlg').close();
};
$('iDel').onclick = async () => {
  const it = curIdea;
  if ($('iDel').dataset.sure !== '1') { $('iDel').dataset.sure = '1'; $('iDel').textContent = 'Na pewno? Kliknij jeszcze raz'; return; }
  $('iDel').dataset.sure = ''; $('iDel').textContent = 'Usuń pomysł';
  await save('Usuwam…', async () => {
    await S.db.doc('ideas/' + it.id).delete();
    await addLog({kind: 'ideaDel', target: it.id, title: it.title, text: '', at: Date.now()});
  });
  $('ideaDlg').close();
};

// ---------- db ----------
async function save(msg, fn) {
  if (!S.db) { status('Zapis niedostępny: strona nie ma połączenia z bazą.', true); return; }
  status(msg);
  try { await fn(); status('Zapisano ' + fmt(Date.now()) + '.'); }
  catch (err) { status('Nie zapisało się (' + (err?.code || err?.message || err) + '). Tekst został w szkicu, spróbuj jeszcze raz.', true); throw err; }
}
async function addLog(l) {
  await S.db.collection('log').doc(l.at + '-' + Math.random().toString(36).slice(2, 7)).set(Object.fromEntries(Object.entries(l).filter(([, v]) => v !== undefined)));
}
async function markHanded() {
  await save('Zapisuję…', () => S.db.doc('meta/handoff').set({at: Date.now()}));
}

async function connectDb() {
  const timer = setTimeout(() => { if (!S.loaded) status('Nie mogę na razie dosięgnąć zapisanych zmian. Czytać możesz, zapis poczeka.', true); }, 10000);
  let db = null;
  try { db = await window.claude?.use?.('db'); } catch {}
  if (!db) { clearTimeout(timer); status('Tryb tylko do czytania: zapis działa po otwarciu strony na claude.ai, zalogowany.', true); render(); return; }
  S.db = db;
  const done = () => { if (!S.loaded) { S.loaded = true; clearTimeout(timer); status('Gotowe. Zmiany zapisują się na twoim koncie Claude.'); } };
  const onErr = err => { clearTimeout(timer); status('Błąd połączenia z zapisem (' + (err?.code || '') + ').', true); };
  const watch = (col, fn) => db.collection(col).onSnapshot(snap => { fn(snap.docs); if (!snap.metadata.fromCache) done(); render(); keepDialogs(); }, onErr);
  watch('edits', docs => { S.edits = Object.fromEntries(docs.map(d => [d.data().entry, d.data()])); });
  watch('ideas', docs => { S.ideas = Object.fromEntries(docs.map(d => [d.data().id, d.data()])); });
  watch('artnotes', docs => { S.notes = Object.fromEntries(docs.map(d => [d.data().n, d.data()])); });
  watch('log', docs => { S.log = docs.map(d => d.data()).sort((a, b) => b.at - a.at); });
  db.doc('meta/handoff').onSnapshot(snap => { S.handoff = snap.exists ? snap.data().at : null; render(); }, onErr);
}
function keepDialogs() { /* dialogs are not rebuilt by render(), so typing in them is never lost */ }

// ---------- boot ----------
function route() { document.querySelectorAll('dialog[open]').forEach(d => d.close()); const t = location.hash.slice(1); S.tab = TABNAME[t] ? t : 'lore'; render(); }
addEventListener('hashchange', route);
let qt; $('search').addEventListener('input', ev => { clearTimeout(qt); qt = setTimeout(() => { S.q = ev.target.value.trim(); render(); }, 200); });

fetch('data.json').then(r => r.json()).then(d => {
  S.data = d;
  artByN = Object.fromEntries(d.art.map(a => [a.n, a]));
  entryById = Object.fromEntries(d.entries.map(e => [e.id, e]));
  status(`Wersja z ${d.built}: ${d.entries.length} wpisów, ${d.art.length} grafik. Łączę z zapisem…`);
  route(); connectDb();
}).catch(err => { status('Nie wczytała się biblioteka: ' + err, true); });
}
