import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { DECK, byId, SPREADS, shuffle, readCard, readLine, summarise } from '../js/deck.js';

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
  assert.deepEqual(store.importJournal(copy), { added: 0, skipped: 1, bad: 0, saved: true });
  mem.clear();
  assert.equal(store.importJournal(copy).added, 1);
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
