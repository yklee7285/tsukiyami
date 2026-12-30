import { DECK, SUITS, RANKS, SPREADS, byId, position, shuffle, randomBelow, summarise, readLine } from './deck.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id), main = $('main');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const say = (text) => { $('live').textContent = ''; requestAnimationFrame(() => { $('live').textContent = text; }); };
const showDate = (d) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

let INFO = new Map(); // card id -> its meanings, once data/cards.json has loaded
const info = (id) => INFO.get(id) ?? {};
const side = (id, r) => info(id)[r ? 'reversed' : 'upright'] ?? {};

// A card picture, or a card with only its name on it when the picture isn't ready.
function face(id, { r = false, cls = '', alt, big = false, lazy = false } = {}) {
  const c = byId.get(id), label = alt ?? c.name + (r ? ', reversed' : ''), k = `face ${r ? 'rev ' : ''}${cls}`;
  return info(id).image
    ? `<img class="${k}" src="cards/${big ? '' : 'thumbs/'}${id}.jpg" alt="${esc(label)}" width="420" height="728"${lazy ? ' loading="lazy"' : ''}>`
    : `<span class="${k}"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'}>${esc(c.name)}</span>`;
}

// ---- Read: home ----
let ask = { spread: 'three', q: '', who: '' };
const FAN = 13;
const fan = (n, card) => Array.from({ length: n }, (_, i) => card(i, `--f:${(i / (n - 1) - 0.5).toFixed(4)}`)).join('');

const friendField = () => `<label class="field" for="who">Who is it for?</label><input class="in round" id="who" maxlength="60" autocomplete="off" placeholder="Their name" value="${esc(ask.who)}">`;

function home() {
  const known = DECK.filter((c) => side(c.id).short), pool = known.length ? known : DECK;
  const day = store.cardOfTheDay(() => pool[randomBelow(pool.length)].id);
  main.innerHTML = `<div class="home stack" style="gap:0">
<div class="fan" aria-hidden="true">${fan(FAN, (i, s) => `<div class="back" style="${s}"></div>`)}</div>
<form class="ask" id="ask"><h1 tabindex="-1">Ask, then choose your cards</h1>
<div><label class="field" for="q">Your question (optional)</label><input class="in round" id="q" maxlength="300" autocomplete="off" placeholder="What needs my attention?" value="${esc(ask.q)}"></div>
<div id="friend">${ask.who ? friendField() : '<button type="button" class="link" data-act="friend">Reading for a friend?</button>'}</div>
<div class="spreads" role="group" aria-label="Spread">${Object.entries(SPREADS).filter(([, s]) => s.positions).map(([k, s]) => `<button type="button" data-act="spread" data-v="${k}" aria-pressed="${k === ask.spread}">${s.name}</button>`).join('')}</div>
<div class="pair"><button class="btn" type="submit">Shuffle the deck</button><button class="btn quiet" type="button" data-act="own">I drew my own cards</button></div></form>
<a class="day rule" href="#/card/${day}">${face(day, { alt: '' })}<span><span class="sub small">Card of the day</span><span class="serif">${byId.get(day).name}</span><span class="accent">${esc(side(day).short)}</span></span></a></div>`;
}

// ---- Read: draw ----
let table = null;
const deal = () => { table = { deck: shuffle(), picks: [], spread: ask.spread, q: ask.q.trim(), who: ask.who.trim(), rev: table?.rev ?? true, fresh: -1 }; };
const drawn = () => table.picks.map((i) => ({ id: table.deck[i].id, r: table.rev && table.deck[i].r }));

function draw() {
  if (!table) deal();
  const P = SPREADS[table.spread].positions, n = table.picks.length, left = P.length - n, size = P.length > 5 ? 17 : FAN;
  const status = !left ? (P.length === 1 ? 'Your card is ready' : 'Your cards are ready')
    : P.length === 1 ? 'Pick your card' : `${left === 1 ? 'Last one' : n ? 'Next' : 'Pick a card'}: ${lower(P[n][0])}`;
  main.innerHTML = `<div class="draw stack"><h1 tabindex="-1">${status}</h1>
<div class="slots ${P.length > 5 ? 'many' : P.length === 1 ? 'one' : ''}">${P.map(([name], i) => {
    const c = drawn()[i];
    return `<div>${c ? face(c.id, { r: c.r, cls: i >= table.fresh && table.fresh >= 0 ? 'new' : '' }) : `<div class="slot">${i + 1}</div>`}<span>${name}</span></div>`;
  }).join('')}</div>
<div class="fan" role="group" aria-label="Face-down deck"${!left && P.length > 5 ? ' hidden' : ''}>${fan(size, (i, s) => `<button type="button" class="back ${table.picks.includes(i) ? 'gone' : ''}" style="${s}" data-act="pick" data-v="${i}" aria-label="Face-down card ${i + 1}"${left ? '' : ' disabled'}></button>`)}</div>
<div class="controls"><button type="button" class="switch" id="rev" data-act="rev" aria-pressed="${table.rev}"><span>Reversed cards</span><b>${table.rev ? 'On' : 'Off'}</b></button>
<div class="two">${left ? '<button type="button" class="btn" data-act="auto">Draw for me</button>' : '<button type="button" class="btn" id="go" data-act="read">Read the cards</button>'}<button type="button" class="btn quiet" id="again" data-act="again">Shuffle again</button></div></div></div>`;
  table.fresh = -1;
  return status;
}
function take(list) {
  const need = SPREADS[table.spread].positions.length;
  table.fresh = table.picks.length;
  list.forEach((i) => { if (table.picks.length < need && !table.picks.includes(i)) table.picks.push(i); });
  const status = draw(), c = drawn().at(-1);
  say(`${byId.get(c.id).name}${c.r ? ', reversed' : ''}. ${status}`);
  if (table.picks.length === need) $('go').focus();
  else main.querySelector('.fan button:not(.gone)').focus({ preventScroll: true });
}

// ---- Read: enter your own cards ----
const HELP = 'Add r for a reversed card. Short forms like 8c or qs work too.';
let own = null;
const freshOwn = () => ({ spread: ask.spread, cards: [], at: 0, suit: 'Major', txt: '', msg: HELP, q: ask.q, who: ask.who, date: store.today() });
const ownMax = () => SPREADS[own.spread].positions?.length ?? 78;
const ownFilled = () => own.cards.filter(Boolean);
function nextOpen(from) { const n = ownMax(); for (let j = 0; j < n; j++) { const i = (from + j) % n; if (!own.cards[i]) return i; } return -1; }

function placeCards(list) {
  const problems = [];
  list.forEach((c) => {
    const name = byId.get(c.id).name;
    if (own.cards.some((x) => x?.id === c.id)) return problems.push(name + ' is already in this reading.');
    const at = nextOpen(own.at);
    if (at < 0) return problems.push('There is no open place left for ' + name + '.');
    own.cards[at] = c;
    const next = nextOpen(at); own.at = next < 0 ? at : next;
  });
  return problems;
}

function enter() {
  own ??= freshOwn();
  const free = own.spread === 'free', filled = ownFilled().length, max = ownMax();
  let last = 0; own.cards.forEach((c, i) => { if (c) last = i + 1; });
  const count = free ? Math.min(78, Math.max(3, last + 1)) : max;
  const ready = free ? filled > 0 : filled === max, used = new Set(ownFilled().map((c) => c.id));
  const name = position(own.spread, own.at)[0];
  const prompt = ready && !free ? 'All cards are in. Flip any that were reversed.' : own.cards[own.at] ? `Change the card for “${name}”` : free || max === 1 ? 'Which card did you draw?' : `Which card is in “${name}”?`;
  const major = own.suit === 'Major', tiles = DECK.filter((c) => c.suit === own.suit);
  main.innerHTML = `<div class="pad stack"><h1 tabindex="-1">Enter your own cards</h1><div class="enter ${count > 3 ? 'long-list' : ''}">
<section><label class="inline"><span>Spread</span><select class="in" id="spr">${Object.entries(SPREADS).map(([k, s]) => `<option value="${k}"${k === own.spread ? ' selected' : ''}>${s.option}</option>`).join('')}</select></label>
<div class="places">${Array.from({ length: count }, (_, i) => {
    const c = own.cards[i], p = position(own.spread, i)[0], what = c ? byId.get(c.id).name + (c.r ? ', reversed' : '') : '';
    return `<div><button type="button" class="place" id="place-${i}" data-act="place" data-v="${i}" aria-pressed="${i === own.at}" aria-label="${esc(p)}, ${what || 'empty'}">${c ? face(c.id, { r: c.r, alt: '' }) : `<span class="slot">${i + 1}</span>`}</button><span class="small">${p}</span>${c ? `<span class="small sub">${what}</span><span class="acts"><button type="button" class="link" id="flip-${i}" data-act="flip" data-v="${i}" aria-label="Flip ${what}">Flip</button><button type="button" class="link" data-act="clear" data-v="${i}" aria-label="Clear ${what}">Clear</button></span>` : ''}</div>`;
  }).join('')}</div></section>
<section><p class="serif prompt">${prompt}</p>
<form id="typeform"><label class="field" for="typ">Type your cards</label><div class="type"><input class="in round" id="typ" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="8 cups, hermit, star r" value="${esc(own.txt)}" aria-describedby="msg"><button class="btn">Add</button></div><p class="small sub" id="msg" style="margin-top:8px">${esc(own.msg)}</p></form>
<div class="stack" style="gap:12px"><p style="font-weight:600">Or tap the card</p>
<div class="suits" role="group" aria-label="Suit">${['Major', ...SUITS].map((s) => `<button type="button" class="chip" id="suit-${s}" data-act="suit" data-v="${s}" aria-pressed="${s === own.suit}">${s}</button>`).join('')}</div>
<div class="tiles ${major ? 'maj' : ''}" role="group" aria-label="Card">${tiles.map((c) => `<button type="button" class="tile" data-act="tap" data-v="${c.id}" aria-label="${c.name}"${used.has(c.id) ? ' disabled' : ''}>${major ? c.name : c.number > 1 && c.number < 11 ? c.number : RANKS[c.number - 1]}</button>`).join('')}</div></div></section></div>
<form class="finish rule" id="ownform"><div><label class="field" for="eq">Question (optional)</label><input class="in" id="eq" maxlength="300" autocomplete="off" value="${esc(own.q)}"></div>
<div><label class="field" for="ew">Reading for (optional)</label><input class="in" id="ew" maxlength="60" autocomplete="off" placeholder="A friend’s name" value="${esc(own.who)}"></div>
<div><label class="field" for="ed">Date of the reading</label><input class="in" id="ed" type="date" required value="${own.date}"></div>
<button class="btn"${ready ? '' : ' disabled'}>Read these cards</button></form></div>`;
}
const refresh = (focus) => { enter(); $(focus)?.focus({ preventScroll: true }); };

// ---- Read: the reading, new or from the journal ----
let sel = 0, shown = null, savedNow = false;
const CROSS = [[2, 4], [2, 4], [2, 6], [1, 4], [2, 2], [3, 4], [4, 7], [4, 5], [4, 3], [4, 1]];

function begin(r) { store.saveCurrent(shown = store.cleanReading({ ...r, id: store.newId() })); sel = 0; savedNow = adding = false; location.hash = '#/reading'; }

let adding = false, addMsg = '';
const everyCard = (r) => [...r.cards, ...r.extras];
function place(r, i) {
  const k = i - r.cards.length;
  return k < 0 ? position(r.spread, i) : ['Extra card' + (r.extras.length > 1 ? ' ' + (k + 1) : ''), 'What it adds to the rest'];
}
// Keeps a change to the reading on screen, wherever that reading is stored.
function keep() {
  if (store.loadCurrent()?.id === shown.id) store.saveCurrent(shown);
  if (store.findReading(shown.id)) store.putReading(shown);
}

function reading(id, link) {
  const r = link ?? (id ? store.findReading(id) : store.loadCurrent() ?? shown);
  if (!r) return missing(id ? 'That reading isn’t in this browser.' : 'There is no reading yet.', '#/', 'Start a reading');
  if (shown?.id !== r.id) { sel = 0; savedNow = adding = false; }
  shown = r;
  const inJournal = !!store.findReading(r.id), n = r.cards.length, cross = r.spread === 'celtic';
  sel = Math.min(sel, everyCard(r).length - 1);
  const pick = (c, i, cls = '', style = '') => `<button type="button" class="pick ${cls}" id="pick-${i}" data-act="sel" data-v="${i}" aria-pressed="${i === sel}"${style}>${face(c.id, { r: c.r, big: n < 4 && i < n })}<span>${place(r, i)[0]}</span></button>`;
  const under = [r.who && `For ${esc(r.who)}`, (id || r.own) && showDate(r.date)].filter(Boolean).join(', ');
  main.innerHTML = `<div class="pad stack reading"><h1 tabindex="-1">${esc(r.question) || SPREADS[r.spread].name}</h1>${under ? `<p class="sub small" style="margin-top:-24px">${under}</p>` : ''}
<div class="${cross ? 'cross' : `strip ${n < 4 ? 'big' : ''} ${n === 1 ? 'one' : ''}`}" role="group" aria-label="Choose a card to read">${r.cards.map((c, i) => pick(c, i, cross && i === 1 ? 'over' : '', cross ? ` style="grid-column:${CROSS[i][0]};grid-row-start:${CROSS[i][1]}"` : '')).join('')}</div>
${r.extras.length ? `<div class="strip extras" role="group" aria-label="Extra cards">${r.extras.map((c, i) => pick(c, n + i)).join('')}</div>` : ''}
${link ? '' : `<div class="add" id="add">${addPanel()}</div>`}
<div class="cols"><section class="mean" id="mean">${meaning(r)}</section>
${link ? '' : `<div class="stack"><div><label class="field" for="note">Your notes</label><textarea class="in" id="note" rows="6" maxlength="20000" placeholder="What does this bring up for you?">${esc(r.notes)}</textarea></div><div id="after">${inJournal ? outcomeField(r) : ''}</div></div>`}</div>
<div class="foot rule"><div><h2>All together</h2><p>${summarise(everyCard(r))}</p></div><div class="pair" id="acts">${readingActs(inJournal, link)}</div></div>
${link ? '' : '<p class="small sub" id="shared" style="width:min(1000px,100%)">A shared link shows the name, question and cards. Your notes stay private.</p>'}</div>`;
}
const outcomeField = (r) => `<label class="field" for="outcome">How it turned out</label><textarea class="in" id="outcome" rows="4" maxlength="20000" placeholder="Come back later and write what happened.">${esc(r.outcome)}</textarea>`;
const addPanel = () => shown.extras.length >= store.MAX_EXTRAS ? ''
  : !adding ? '<button type="button" class="link" id="more" data-act="more">Add an extra card</button>'
  : `<form id="extraform"><p class="sub">For a card that fell out while shuffling, or one that clears up another card.</p><div class="type"><input class="in round" id="extra" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Type the extra card" placeholder="Type it: 8 cups r" aria-describedby="addmsg"><button class="btn">Add</button></div><p class="small sub" id="addmsg">${esc(addMsg)}</p><div class="pair"><button type="button" class="btn quiet" data-act="drawextra">Draw one for me</button><button type="button" class="link" data-act="nomore">Cancel</button></div></form>`;
function addExtras(list) {
  const have = new Set(everyCard(shown).map((c) => c.id)), problems = [];
  let added = 0;
  list.forEach((c) => {
    const name = byId.get(c.id).name;
    if (have.has(c.id)) problems.push(name + ' is already in this reading.');
    else if (shown.extras.length >= store.MAX_EXTRAS) problems.push('There is no room for ' + name + '.');
    else { have.add(c.id); shown.extras.push(c); added++; }
  });
  if (added) { keep(); sel = everyCard(shown).length - 1; }
  return { added, problems };
}
function redraw(focus) { const [page, id] = location.hash.replace(/^#\/?/, '').split('/'); reading(page === 'journal' ? id : undefined); $(focus)?.focus({ preventScroll: true }); }

function meaning(r) {
  const c = everyCard(r)[sel], d = side(c.id, c.r), [name, about] = place(r, sel);
  const extra = sel >= r.cards.length && !location.hash.startsWith('#/shared');
  return `<p class="sub">${name}${about ? ': ' + lower(about) : ''}</p><h2>${byId.get(c.id).name}${c.r ? ', reversed' : ''}</h2>${d.short ? `<p class="accent">${esc(d.short)}</p>` : ''}${d.core ? `<p>${esc(d.core)}</p>` : '<p class="sub">The full meaning for this card is coming soon.</p>'}<a href="#/card/${c.id}${c.r ? '/reversed' : ''}">Open the card page</a>${extra ? '<button type="button" class="link" data-act="dropextra">Take this card out</button>' : ''}`;
}
const readingActs = (inJournal, link) => link ? '<button type="button" class="btn" data-act="savelink">Save to my journal</button><a class="btn quiet" href="#/">Do my own reading</a>'
  : `${!inJournal ? '<button type="button" class="btn" data-act="save">Save to journal</button>' : savedNow ? '<a class="btn" id="see" href="#/journal">Saved. See your journal</a>' : ''}<button type="button" class="btn quiet" data-act="share">Share</button>${inJournal ? '<button type="button" class="btn quiet" data-act="delete">Delete</button>' : ''}`;

// ---- Learn ----
let lib = { q: '', suit: 'All' };
function learn() {
  main.innerHTML = `<div class="pad stack"><div class="head"><h1 tabindex="-1">All 78 cards</h1><div class="search"><label class="field" for="find">Search by name or meaning</label><input class="in round" id="find" type="search" autocomplete="off" placeholder="Try hope" value="${esc(lib.q)}"></div></div>
<div class="chips" role="group" aria-label="Suit">${['All', 'Major', ...SUITS].map((s) => `<button type="button" class="chip" data-act="libsuit" data-v="${s}" aria-pressed="${s === lib.suit}">${s}</button>`).join('')}</div><div id="lib"></div></div>`;
  listCards();
}
function listCards() {
  const q = lib.q.trim().toLowerCase();
  const words = (c) => [c.name, ...['upright', 'reversed'].flatMap((k) => [info(c.id)[k]?.short, ...(info(c.id)[k]?.around ?? [])])].join(' ').toLowerCase();
  const hits = DECK.filter((c) => (lib.suit === 'All' || c.suit === lib.suit) && words(c).includes(q));
  $('lib').innerHTML = hits.length ? `<div class="lib">${hits.map((c) => `<a href="#/card/${c.id}">${face(c.id, { alt: '', lazy: true })}<span class="serif">${c.name}</span><span class="small sub">${esc(side(c.id).short ?? 'Meaning coming soon')}</span></a>`).join('')}</div>` : '<p>No card matches. Try a shorter word, or choose All.</p>';
  return hits.length;
}

// ---- One card ----
function card(id, r) {
  const c = byId.get(id);
  if (!c) return missing('There is no card at this address.', '#/learn', 'See all 78 cards');
  const d = side(id, r), i = DECK.indexOf(c), around = d.around ?? [], half = Math.ceil(around.length / 2), all = info(id);
  const list = (cls, a) => `<ul class="${cls}">${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const part = (title, body) => (body ? `<section class="rule"><h2>${title}</h2>${body}</section>` : '');
  const p = (x, cls = 'sub') => (x ? `<p class="${cls}">${esc(x)}</p>` : '');
  const notes = [['Love', d.love], ['Work', d.work], ['Self', d.self]].filter((x) => x[1]);
  const sources = (all.sources ?? []).filter((s) => /^https:\/\//.test(s.url));
  const near = (j, word) => { const x = DECK[(j + 78) % 78]; return `<a href="#/card/${x.id}" aria-label="${word} card: ${x.name}">${x.name}</a>`; };
  main.innerHTML = `<div class="pad stack"><div class="title"><div><p class="sub">${c.suit === 'Major' ? `Major Arcana, ${c.number}` : c.suit}</p><h1 tabindex="-1">${c.name}</h1></div>
<div class="two" role="group" aria-label="Card direction"><button type="button" class="chip" id="up" data-act="side" data-v="" aria-pressed="${!r}">Upright</button><button type="button" class="chip" id="down" data-act="side" data-v="/reversed" aria-pressed="${r}">Reversed</button></div></div>
<div class="wheel">${list('l', around.slice(0, half))}${face(id, { r, big: true })}${list('r', around.slice(half))}</div>
${d.advice ? `<p class="serif advice">${esc(d.advice)}</p>` : around.length ? '' : `<p class="serif advice">${esc(d.short ?? '')}</p>`}
<div class="long">${part('What it means', p(d.core, 'lead') || '<p class="sub">The full meaning for this card is coming soon.</p>')}${notes.length ? `<div class="three">${notes.map(([t, x]) => `<div><h3>${t}</h3>${p(x)}</div>`).join('')}</div>` : ''}
${part('Traditional and modern', p(all.traditional) + p(all.modern))}${part('Symbols in the picture', p(all.symbols))}
${part('Sources', (sources.length ? `<ul class="sub">${sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></li>`).join('')}</ul>` : '') + (all.image ? '<p class="sub">Picture by Pamela Colman Smith, 1909, public domain.</p>' : ''))}
<nav class="turn rule" aria-label="Nearby cards">${near(i - 1, 'Previous')}${near(i + 1, 'Next')}</nav></div></div>`;
}

// ---- Journal ----
let jq = '';
function journal() {
  const all = store.loadJournal(), n = all.length, seen = new Map();
  all.forEach((r) => everyCard(r).forEach((c) => seen.set(c.id, (seen.get(c.id) ?? 0) + 1)));
  const often = [...seen].filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
  main.innerHTML = `<div class="pad journal"><section><div class="head"><h1 tabindex="-1">Your readings</h1>${n ? `<div class="search"><label class="field" for="js">Search questions and notes</label><input class="in round" id="js" type="search" autocomplete="off" value="${esc(jq)}"></div>` : ''}</div><div id="entries"></div></section>
<aside>${often.length ? `<h2>Cards that keep appearing</h2>${often.map(([id, k]) => `<a class="often" href="#/card/${id}">${face(id, { alt: '' })}<span><span class="serif">${byId.get(id).name}</span><br><span class="sub">In ${k} of your ${n} readings</span></span></a>`).join('')}` : ''}
<div class="stack ${often.length ? 'rule' : ''}" style="gap:12px"><h2>Backup</h2><p class="sub">Your journal stays in this browser. Clearing the browser’s data deletes it, so save a copy now and then, or use one to move to another device.</p>
<div class="pair" style="justify-content:start"><button type="button" class="btn quiet" data-act="export"${n ? '' : ' disabled'}>Save a copy</button><button type="button" class="btn quiet" data-act="import">Add from a copy</button><input type="file" id="file" accept=".json,application/json" hidden></div><p class="small" id="backup"></p></div></aside></div>`;
  listEntries(all);
}
function listEntries(all = store.loadJournal()) {
  const q = jq.trim().toLowerCase();
  const hits = all.map((r, i) => [r, i]).filter(([r]) => [r.question, r.who, r.notes, r.outcome, ...everyCard(r).map((c) => byId.get(c.id).name)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => b[0].date.localeCompare(a[0].date) || b[1] - a[1]).map((x) => x[0]);
  $('entries').innerHTML = !all.length ? '<div class="empty rule"><p>Readings you save will appear here.</p><a class="btn" href="#/">Start a reading</a></div>'
    : hits.length ? hits.map((r) => `<a class="entry" href="#/journal/${r.id}"><span class="faces">${r.cards.slice(0, 3).map((c) => face(c.id, { r: c.r })).join('')}</span><span class="words"><span class="sub small">${showDate(r.date)}${r.who ? `, for ${esc(r.who)}` : ''}${everyCard(r).length > 3 ? `, ${everyCard(r).length} cards` : ''}</span><span class="serif">${esc(r.question) || SPREADS[r.spread].name}</span>${r.notes ? `<span class="clip">${esc(r.notes)}</span>` : ''}${r.outcome ? `<span class="clip sub">How it turned out: ${esc(r.outcome)}</span>` : ''}</span></a>`).join('') : '<p>No reading matches. Try a shorter word.</p>';
}

// ---- Decks ----
function decks() {
  const blank = '<div class="slot"></div>'.repeat(3);
  main.innerHTML = `<div class="pad stack" style="gap:32px"><h1 tabindex="-1">Choose your deck</h1><div class="decks">
<article><div class="trio">${['major-01', 'major-19', 'major-16'].map((id) => face(id)).join('')}</div><h2>Classic 1909</h2><p class="sub">Pamela Colman Smith’s pictures. The most widely used deck, and the one most meanings are written for.</p><p class="accent" style="font-weight:600">In use</p></article>
<article><div class="trio" aria-hidden="true">${blank}</div><h2>Sola Busca, 1491</h2><p class="sub">A complete 78-card deck from Renaissance Italy.</p><p class="sub" style="font-weight:600">Coming later</p></article>
<article><div class="trio" aria-hidden="true">${blank}</div><h2>Marseille</h2><p class="sub">The older French pattern with plain number cards.</p><p class="sub" style="font-weight:600">Coming later</p></article></div></div>`;
}
function missing(text, href, label) { main.innerHTML = `<div class="pad stack" style="align-items:start"><h1 tabindex="-1">${text}</h1><a class="btn" href="${href}">${label}</a></div>`; }

// ---- What each button does ----
const act = {
  spread(v) { ask.spread = v; main.querySelectorAll('[data-act=spread]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); },
  friend() { $('friend').innerHTML = friendField(); $('who').focus(); },
  own() { own = freshOwn(); location.hash = '#/enter'; },
  pick(v) { take([+v]); },
  auto() { const spots = [...main.querySelectorAll('.fan button')].map((_, i) => i); for (let i = spots.length - 1; i > 0; i--) { const j = randomBelow(i + 1); [spots[i], spots[j]] = [spots[j], spots[i]]; } take(spots); },
  rev() { table.rev = !table.rev; draw(); $('rev').focus({ preventScroll: true }); },
  again() { deal(); draw(); $('again').focus({ preventScroll: true }); say('The deck is shuffled.'); },
  read() { begin({ date: store.today(), spread: table.spread, question: table.q, who: table.who, rev: table.rev, own: false, cards: drawn() }); },
  place(v) { own.at = +v; refresh('place-' + v); },
  flip(v) { own.cards[v].r = !own.cards[v].r; refresh('flip-' + v); say(byId.get(own.cards[v].id).name + (own.cards[v].r ? ' reversed' : ' upright')); },
  clear(v) { own.cards[v] = null; own.at = +v; refresh('place-' + v); },
  suit(v) { own.suit = v; refresh('suit-' + v); },
  tap(v) {
    if (own.cards[own.at]) { own.cards[own.at] = { id: v, r: false }; const n = nextOpen(own.at); if (n >= 0) own.at = n; own.msg = HELP; }
    else own.msg = placeCards([{ id: v, r: false }]).join(' ') || HELP;
    refresh('suit-' + own.suit); say(byId.get(v).name + ' added.');
  },
  sel(v) { sel = +v; main.querySelectorAll('.pick').forEach((b, i) => b.setAttribute('aria-pressed', i === sel)); $('mean').innerHTML = meaning(shown); const c = everyCard(shown)[sel]; say(`${byId.get(c.id).name}${c.r ? ', reversed' : ''}. ${side(c.id, c.r).short ?? ''}`); },
  save() {
    shown.notes = $('note').value;
    if (!store.putReading(shown)) { $('acts').insertAdjacentHTML('beforeend', '<p class="small">This browser won’t let the site save. A private window can cause this.</p>'); return; }
    savedNow = true; $('acts').innerHTML = readingActs(true); $('after').innerHTML = outcomeField(shown); $('see').focus({ preventScroll: true });
  },
  more() { adding = true; addMsg = ''; $('add').innerHTML = addPanel(); $('extra').focus(); },
  nomore() { adding = false; $('add').innerHTML = addPanel(); $('more').focus(); },
  drawextra() {
    const have = new Set(everyCard(shown).map((c) => c.id)), c = shuffle().find((x) => !have.has(x.id));
    if (!c) return;
    addExtras([{ id: c.id, r: shown.rev && c.r }]); adding = false; redraw('pick-' + sel);
    say(`${byId.get(c.id).name}${shown.rev && c.r ? ', reversed' : ''} added.`);
  },
  dropextra() { const [c] = shown.extras.splice(sel - shown.cards.length, 1); sel = 0; keep(); redraw('pick-0'); say(byId.get(c.id).name + ' taken out.'); },
  async share() {
    const url = location.href.split('#')[0] + '#/shared/' + store.toLink(shown), out = $('shared');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: shown.who ? `A tarot reading for ${shown.who}` : 'A tarot reading', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); out.textContent = 'Link copied. It shows the name, question and cards. Your notes stay private.'; say(out.textContent); }
    catch { out.innerHTML = `<label class="field" for="url">Copy this link</label><input class="in" id="url" readonly value="${esc(url)}">`; $('url').select(); }
  },
  savelink() { if (store.putReading(shown)) location.hash = '#/journal/' + shown.id; else $('acts').insertAdjacentHTML('beforeend', '<p class="small">This browser won’t let the site save.</p>'); },
  delete(_, b) {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete for good?'; say('Press again to delete this reading for good.'); return; }
    if (store.loadCurrent()?.id === shown.id) store.saveCurrent(null);
    store.removeReading(shown.id); shown = null; location.hash = '#/journal';
  },
  libsuit(v) { lib.suit = v; main.querySelectorAll('[data-act=libsuit]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); say(listCards() + ' cards'); },
  side(v) { const id = location.hash.split('/')[2]; history.replaceState(null, '', `#/card/${id}${v}`); card(id, !!v); $(v ? 'down' : 'up').focus({ preventScroll: true }); },
  export() {
    const url = URL.createObjectURL(new Blob([store.exportJournal()], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = `tsukiyami-journal-${store.today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  import() { $('file').click(); },
};
main.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act[b.dataset.act](b.dataset.v, b); });
main.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'ask') { deal(); location.hash = '#/draw'; }
  if (e.target.id === 'typeform') {
    const { cards, unknown } = readLine($('typ').value);
    const notes = [...placeCards(cards), ...unknown.map((x) => `I couldn’t match “${x}”. Try “8 cups” or “hermit”.`)];
    own.txt = unknown.join(', '); own.msg = notes.join(' ') || HELP;
    refresh('typ'); say(`${cards.length} read. ${notes.join(' ')}`);
  }
  if (e.target.id === 'extraform') {
    const { cards, unknown } = readLine($('extra').value), { added, problems } = addExtras(cards);
    addMsg = [...problems, ...unknown.map((x) => `I couldn’t match “${x}”. Try “8 cups” or “hermit”.`)].join(' ');
    adding = !added || !!addMsg; redraw(adding ? 'extra' : 'pick-' + sel); say(addMsg || (added === 1 ? 'Card added.' : added + ' cards added.'));
  }
  if (e.target.id === 'ownform') begin({ date: own.date, spread: own.spread, question: own.q.trim(), who: own.who, own: true, cards: ownFilled() });
});
main.addEventListener('input', (e) => {
  const v = e.target.value;
  ({ q: () => { ask.q = v; }, typ: () => { own.txt = v; }, eq: () => { own.q = v; }, ed: () => { if (v) own.date = v; }, who: () => { ask.who = v; }, ew: () => { own.who = v; }, note: () => { shown.notes = v; keep(); }, outcome: () => { shown.outcome = v; keep(); }, find: () => { lib.q = v; listCards(); }, js: () => { jq = v; listEntries(); } })[e.target.id]?.();
});
main.addEventListener('change', async (e) => {
  if (e.target.id === 'spr') {
    const keep = ownFilled(); own.spread = e.target.value;
    const max = ownMax(), over = keep.length - max;
    own.cards = keep.slice(0, max); own.at = Math.min(own.cards.length, max - 1);
    own.msg = over > 0 ? `This spread is smaller, so the last ${over === 1 ? 'card was' : over + ' cards were'} taken out.` : HELP;
    refresh('spr');
  }
  if (e.target.id === 'file' && e.target.files[0]) {
    const r = store.importJournal(await e.target.files[0].text());
    journal();
    $('backup').textContent = !r ? 'That file isn’t a Tsukiyami journal copy.' : !r.saved ? 'This browser won’t let the site save.'
      : `${r.added} added${r.skipped ? `, ${r.skipped} already here` : ''}${r.bad ? `, ${r.bad} couldn’t be read` : ''}.`;
    say($('backup').textContent);
  }
});

// ---- Theme and routes ----
const paintTheme = () => {
  const now = document.documentElement.className.slice(1);
  document.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.theme === now));
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
};
document.querySelector('.themes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-theme]'); if (!b) return;
  document.documentElement.className = 't' + b.dataset.theme;
  try { localStorage.setItem('tarot-theme', b.dataset.theme); } catch {}
  paintTheme();
});
$('skip').addEventListener('click', (e) => { e.preventDefault(); main.focus(); });

let opened = {}; // the last share link, so its reading keeps one id while it is open
function shared(code = '') {
  if (opened.code !== code) opened = { code, r: store.fromLink(code) };
  if (opened.r) reading(null, opened.r); else missing('This link is incomplete, so the reading can’t be shown.', '#/', 'Go home');
}
let first = true;
function route() {
  const [page = '', a, b] = location.hash.replace(/^#\/?/, '').split('/');
  const go = { '': home, draw, enter, reading: () => reading(), learn, card: () => card(a, b === 'reversed'), journal: () => (a ? reading(a) : journal()), shared: () => shared(a), decks };
  (Object.hasOwn(go, page) ? go[page] : () => missing('There is no page at this address.', '#/', 'Go home'))();
  const tab = { learn: 'learn', card: 'learn', journal: 'journal', decks: 'decks' }[page] ?? 'read';
  document.querySelectorAll('[data-nav]').forEach((x) => (x.dataset.nav === tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  const h = main.querySelector('h1');
  document.title = page ? `${h.textContent}, Tsukiyami` : 'Tsukiyami';
  if (!first) { scrollTo(0, 0); h.focus({ preventScroll: true }); }
  first = false;
}
addEventListener('hashchange', route);
paintTheme();
try {
  const res = await fetch('data/cards.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(res.status);
  INFO = new Map((await res.json()).map((c) => [c.id, c]));
  route();
} catch (e) {
  console.error(e); route();
  main.insertAdjacentHTML('afterbegin', '<p class="pad" role="alert">The card meanings didn’t load. Check your connection and reload the page.</p>');
}
