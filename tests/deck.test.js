process.env.TZ = 'UTC';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { DECK, byId, SPREADS, LOOKS, shuffle, readCard, readLine, summarise, yearAhead, yearNumber, birthNumbers, majorId } from '../js/deck.js';
import { PAIRS, SOURCES, together } from '../js/pairs.js';
import { moonOn, nextMoon, moonPath } from '../js/moon.js';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const store = await import('../js/store.js');

test('the deck has 78 different cards and a shuffle keeps them all', () => {
  assert.equal(byId.size, 78);
  const s = shuffle();
  assert.equal(new Set(s.map((c) => c.id)).size, 78);
  assert.notDeepEqual(s.map((c) => c.id), DECK.map((c) => c.id));
});

test('typed cards are understood', () => {
  const cases = {
    '8 cups': ['cups-08', false], '8c': ['cups-08', false], '8cr': ['cups-08', true], '10p': ['pentacles-10', false], 'eight of cups reversed': ['cups-08', true],
    qs: ['swords-13', false], 'kn s': ['swords-12', false], kns: ['swords-12', false], 'page of coins': ['pentacles-11', false], 'cups 8': ['cups-08', false], 'ace wands': ['wands-01', false], '3swords': ['swords-03', false],
    'star r': ['major-17', true], 'The Star': ['major-17', false], hermit: ['major-09', false], fool: ['major-00', false], judgment: ['major-20', false], 'hanged man rev': ['major-12', true], sun: ['major-19', false], 'reversed tower': ['major-16', true],
  };
  for (const [text, [id, r]] of Object.entries(cases)) assert.deepEqual(readCard(text), { id, r }, text);
  for (const text of ['', 'xyz', '11 cups', 'the', 'constructor cups', 'st']) assert.equal(readCard(text), null, text);
});
test('every card can be typed by its own name', () => { for (const c of DECK) assert.equal(readCard(c.name)?.id, c.id, c.name); });
test('a typed line is split and leftovers are kept', () => {
  assert.deepEqual(readLine('8 cups, hermit and blorp; star r'), { cards: [{ id: 'cups-08', r: false }, { id: 'major-09', r: false }, { id: 'major-17', r: true }], unknown: ['blorp'] });
});
test('the summary matches the cards', () => {
  assert.match(summarise([{ id: 'major-17' }]), /^A Major/);
  assert.match(summarise([{ id: 'cups-01', r: true }, { id: 'cups-02', r: true }, { id: 'wands-03' }]), /No Major.*Cups lead.*Most cards are reversed/);
});

const reading = (x = {}) => ({ id: 'a1', date: '2026-12-30', spread: 'three', question: 'Q', who: 'Mei', notes: 'N', outcome: 'O', own: false, rev: true, extras: [{ id: 'swords-03', r: true }], cards: [{ id: 'cups-08', r: true }, { id: 'major-09', r: false }, { id: 'major-17', r: false }], ...x });
test('a journal survives a backup and a restore', () => {
  assert.ok(store.putReading(reading()));
  const copy = store.exportJournal();
  assert.deepEqual(store.importJournal(copy), { added: { readings: 0, spreads: 0, cardNotes: 0, days: 0, practice: 0 }, skipped: 1, bad: 0, saved: true });
  mem.clear();
  assert.equal(store.importJournal(copy).added.readings, 1);
  assert.deepEqual(store.loadJournal(), [reading()]);
});
test('broken readings and files are refused', () => {
  for (const x of [null, {}, reading({ spread: 'toString' }), reading({ cards: [{ id: 'nope' }] }), reading({ spread: 'one' }), reading({ cards: Array(3).fill({ id: 'cups-08' }) })]) assert.equal(store.cleanReading(x), null);
  assert.equal(store.importJournal('not json'), null);
  assert.equal(store.importJournal('{"readings":[]}'), null);
});

test('readings from version 1 still open', () => {
  const { who, outcome, rev, extras, ...old } = reading();
  assert.deepEqual(store.cleanReading(old), reading({ who: '', outcome: '', extras: [] }));
});
test('repeated or unknown extra cards are dropped', () => {
  assert.deepEqual(store.cleanReading(reading({ extras: [{ id: 'cups-08' }, { id: 'nope' }, null, { id: 'wands-01' }, { id: 'wands-01' }] })).extras, [{ id: 'wands-01', r: false }]);
});
test('a share link keeps the reading and leaves private notes out', () => {
  const r = reading({ question: 'Où aller? 月 🌙', who: '美' }), code = store.toLink(r), back = store.fromLink(code);
  assert.match(code, /^[\w-]+$/);
  assert.deepEqual([back.question, back.who, back.cards, back.extras, back.date], [r.question, r.who, r.cards, r.extras, r.date]);
  assert.equal(back.notes + back.outcome, '');
  assert.ok(!Buffer.from(code, 'base64url').toString().includes('"N"'));
  for (const x of ['', 'zzz', code.slice(0, 20), '%%']) assert.equal(store.fromLink(x), null, x);
});

const moon = { id: 'my-1', name: 'New moon', positions: ['Let go', 'Welcome', 'Help'] };
const mine = () => reading({ spread: 'mine', layout: { name: moon.name, positions: moon.positions } });
test('a reading keeps its home-made spread after the spread is deleted, and in a share link', () => {
  mem.clear();
  store.putSpread(moon); store.putReading(mine());
  store.putSpread({ ...moon, positions: ['Only one'] }); store.removeSpread(moon.id);
  assert.deepEqual(store.loadSpreads(), []);
  assert.deepEqual(store.loadJournal(), [mine()]);
  mem.clear();
  assert.deepEqual(store.fromLink(store.toLink(mine())).layout, mine().layout);
});
test('broken home-made spreads are refused', () => {
  for (const layout of [undefined, {}, { name: ' ', positions: ['a', 'b', 'c'] }, { name: 'x', positions: ['a'] }, { name: 'x', positions: [{}, 1, 'c'] }]) assert.equal(store.cleanReading({ ...mine(), layout }), null);
  assert.equal(store.cleanLayout({ name: 'x', positions: Array(13).fill('a') }), null);
  assert.equal(store.cleanLayout({ name: 'x', positions: ['a', ' ', ''] }).positions.length, 1);
});
test('past cards of the day are kept, starting with the one from an earlier version', () => {
  mem.clear();
  mem.set('tsukiyami-day', JSON.stringify({ date: '2026-01-02', id: 'cups-08' }));
  assert.equal(store.cardOfTheDay(() => 'major-17'), 'major-17');
  assert.equal(store.cardOfTheDay(() => 'major-01'), 'major-17');
  assert.ok(store.putDayNote('2026-01-02', 'calm'));
  assert.deepEqual(store.loadDays(), [{ date: store.today(), id: 'major-17', note: '' }, { date: '2026-01-02', id: 'cups-08', note: 'calm' }]);
});
test('a backup holds spreads, card notes and days, and never replaces what is here', () => {
  mem.clear();
  store.putSpread(moon); store.putCardNote('cups-08', 'walk away'); store.putCardNote('nope', 'x'); store.cardOfTheDay(() => 'major-17'); store.putDayNote(store.today(), 'good');
  store.scoreCard('wands-02', true);
  const copy = store.exportJournal();
  assert.ok(!store.toLink(reading()).includes(Buffer.from('walk').toString('base64url')));
  mem.clear();
  store.cardOfTheDay(() => 'major-17');
  assert.deepEqual(store.importJournal(copy), { added: { readings: 0, spreads: 1, cardNotes: 1, days: 0, practice: 1 }, skipped: 1, bad: 0, saved: true });
  assert.equal(store.loadDays()[0].note, 'good');
  store.putCardNote('cups-08', 'mine'); store.importJournal(copy);
  assert.deepEqual(store.loadCardNotes(), { 'cups-08': 'mine' });
  store.putCardNote('cups-08', ' ');
  assert.deepEqual(store.loadCardNotes(), {});
});

test('card data has the agreed shape', () => {
  const data = JSON.parse(readFileSync(new URL('../data/cards.json', import.meta.url)));
  assert.equal(new Set(data.map((c) => c.id)).size, data.length);
  for (const c of data) {
    assert.equal(c.name, byId.get(c.id)?.name, c.id);
    if (c.image) for (const d of ['', 'thumbs/']) assert.ok(existsSync(new URL(`../cards/${d}${c.id}.jpg`, import.meta.url)), c.id);
    for (const k of ['upright', 'reversed']) {
      assert.equal(typeof (c[k]?.short ?? ''), 'string', c.id);
      assert.ok(Array.isArray(c[k]?.around ?? []), c.id);
    }
    for (const s of c.sources ?? []) assert.match(s.url, /^https:\/\//, c.id);
  }
});
test('every spread has a name', () => { for (const s of Object.values(SPREADS)) assert.ok(s.name && s.option); });
test('every extra deck has all 78 pictures', () => {
  for (const [k, d] of Object.entries(LOOKS)) if (k !== 'classic') {
    for (const c of DECK) for (const size of ['', 'thumbs/']) assert.ok(existsSync(new URL(`../${d.dir}${size}${c.id}.jpg`, import.meta.url)), `${k} ${c.id}`);
  }
});
test('the chosen deck is remembered, and anything unknown falls back to the 1909 one', () => {
  mem.clear();
  assert.equal(store.loadLook(), 'classic');
  assert.ok(store.saveLook('marseille'));
  assert.equal(store.loadLook(), 'marseille');
  for (const bad of ['"nope"', '"toString"', '7', '{']) { mem.set('tsukiyami-look', bad); assert.equal(store.loadLook(), 'classic'); }
});

test('the moon matches known new and full moons', () => {
  // Eclipse days are exact new or full moons; the others are published dates in UTC.
  for (const [date, name] of Object.entries({ '2024-04-08': 'New moon', '2025-03-14': 'Full moon', '2026-01-03': 'Full moon', '2026-01-18': 'New moon', '2026-08-12': 'New moon', '2026-08-28': 'Full moon', '2026-12-09': 'New moon', '2026-12-24': 'Full moon' })) assert.equal(moonOn(date).name, name, date);
  assert.equal(moonOn('2026-08-10').name, 'Waning crescent');
  assert.equal(moonOn('2026-08-15').name, 'Waxing crescent');
  assert.ok(moonOn('2026-08-28').lit > 98 && moonOn('2026-08-12').lit < 2);
  assert.deepEqual(nextMoon('2026-08-12'), { date: '2026-08-28', name: 'Full moon' });
  for (const a of [0, 45, 90, 135, 180, 225, 270, 315, 359]) assert.doesNotMatch(moonPath(a), /NaN|e-/);
});
test('each month has one of every main phase, in order', () => {
  const names = [];
  for (let d = new Date(Date.UTC(2026, 0, 1)); d.getUTCFullYear() < 2027; d.setUTCDate(d.getUTCDate() + 1)) { const m = moonOn(d.toISOString().slice(0, 10)); if (m.exact) names.push(m.name); }
  const order = ['New moon', 'First quarter', 'Full moon', 'Last quarter'];
  names.forEach((n, i) => { if (i) assert.equal(n, order[(order.indexOf(names[i - 1]) + 1) % 4]); });
  assert.ok(names.length >= 49 && names.length <= 50, String(names.length));
});
test('practice remembers what is known', () => {
  mem.clear();
  for (const right of [true, true, true, true]) store.scoreCard('cups-01', right);
  store.scoreCard('cups-02', true); store.scoreCard('cups-02', false);
  assert.deepEqual(store.loadPractice(), { 'cups-01': 3, 'cups-02': 0 });
  mem.set('tsukiyami-practice', '{"cups-01":9,"nope":1,"cups-03":"2"}');
  assert.deepEqual(store.loadPractice(), {});
});
test('every file kept for offline use exists, and every script is in the list', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), files = sw.match(/const FILES = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map((f) => f.slice(1, -1));
  for (const f of files) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
  for (const f of readdirSync(new URL('../js', import.meta.url))) assert.ok(files.includes('js/' + f), f);
});

test('birth and year cards follow the published examples', () => {
  assert.deepEqual(birthNumbers(7, 4, 1969), [18, 9]); // the Moon and the Hermit, from Biddy Tarot
  assert.deepEqual(birthNumbers(1, 1, 1988).map(majorId), ['major-19', 'major-10', 'major-01']);
  assert.deepEqual(yearNumber(3, 4, 1990), [1997, 26, 8]);
  for (let y = 1900; y < 2100; y++) for (const [d, m] of [[1, 1], [31, 12], [15, 6]]) assert.ok(byId.has(majorId(yearNumber(d, m, y).at(-1))));
  assert.equal(majorId(22), 'major-00');
  assert.equal(majorId(21), 'major-21');
});
test('the year ahead starts in January when laid in December', () => {
  const names = (d) => yearAhead(d).positions;
  assert.deepEqual([names('2026-12-31')[0], names('2026-12-31')[11]], [['January', 'The card for January 2027'], ['December', 'The card for December 2027']]);
  assert.deepEqual([names('2027-01-01')[0][1], names('2027-06-10')[0][1], names('2027-06-10')[11][1]], ['The card for January 2027', 'The card for June 2027', 'The card for May 2028']);
});
test('pairs are real cards, listed once, each with a source', () => {
  assert.equal(new Set(PAIRS.map((p) => [p[0], p[1]].sort().join())).size, PAIRS.length);
  for (const [a, b, text, from] of PAIRS) assert.ok(byId.has(a) && byId.has(b) && a !== b && text && SOURCES[from], a + b);
});
test('cards that belong together are found', () => {
  const up = (...ids) => ids.map((id) => ({ id, r: false }));
  assert.deepEqual(together(up('major-17', 'cups-05', 'major-19')).map((x) => x.title), ['The Star and The Sun']);
  assert.match(together([{ id: 'major-06', r: true }, { id: 'major-15', r: true }])[0].text, /Both are reversed/);
  assert.match(together(up('cups-14', 'wands-14'))[0].text, /two Kings mean “minor counsel”/);
  assert.doesNotMatch(together([{ id: 'cups-10', r: true }, { id: 'wands-10' }])[0].text, /Waite/);
  assert.deepEqual(together(up('cups-05', 'wands-04', 'major-05')), []);
});
test('the home page asks about older readings only, and not after "not now"', () => {
  mem.clear();
  const old = store.today(new Date(Date.now() - 20 * 864e5));
  store.putReading(reading({ id: 'new', date: store.today(), outcome: '' })); store.putReading(reading({ id: 'told', date: old }));
  assert.equal(store.lookBack(() => 0), null);
  store.putReading(reading({ id: 'old', date: old, outcome: '' }));
  assert.equal(store.lookBack(() => 0).id, 'old');
  store.lookBackLater();
  assert.equal(store.lookBack(() => 0), null);
});
