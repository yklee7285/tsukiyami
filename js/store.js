// Everything the site remembers, kept in this browser only.
import { SPREADS, byId } from './deck.js';

const get = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
// Returns false when the browser refuses to save (private window, or storage full).
const set = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

export const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s));

export const MAX_EXTRAS = 10;

// Checks a reading from storage or a backup file. Returns a clean copy, or null.
export function cleanReading(x) {
  if (!x || typeof x !== 'object' || !Object.hasOwn(SPREADS, x.spread) || !Array.isArray(x.cards)) return null;
  const size = SPREADS[x.spread].positions?.length;
  if (!x.cards.length || x.cards.length > 78 || (size && x.cards.length !== size)) return null;
  if (!x.cards.every((c) => c && byId.has(c.id)) || new Set(x.cards.map((c) => c.id)).size !== x.cards.length) return null;
  // Cards added after the spread was laid. Anything unknown or repeated is dropped rather than losing the reading.
  const seen = new Set(x.cards.map((c) => c.id));
  const extras = (Array.isArray(x.extras) ? x.extras : []).filter((c) => c && byId.has(c.id) && !seen.has(c.id) && seen.add(c.id)).slice(0, MAX_EXTRAS);
  return {
    id: typeof x.id === 'string' && /^[\w-]{1,64}$/.test(x.id) ? x.id : newId(),
    date: isDate(x.date) ? x.date : today(),
    spread: x.spread,
    question: String(x.question ?? '').slice(0, 300),
    who: String(x.who ?? '').trim().slice(0, 60),
    notes: String(x.notes ?? '').slice(0, 20000),
    outcome: String(x.outcome ?? '').slice(0, 20000),
    own: x.own === true,
    rev: x.rev !== false,
    cards: x.cards.map((c) => ({ id: c.id, r: c.r === true })),
    extras: extras.map((c) => ({ id: c.id, r: c.r === true })),
  };
}
export const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

export const loadCurrent = () => cleanReading(get('tsukiyami-current', null));
export const saveCurrent = (r) => set('tsukiyami-current', r);

export const loadJournal = () => { const a = get('tsukiyami-journal', []); return Array.isArray(a) ? a.map(cleanReading).filter(Boolean) : []; };
const saveJournal = (list) => set('tsukiyami-journal', list);
export const findReading = (id) => loadJournal().find((r) => r.id === id) ?? null;
export function putReading(r) {
  const list = loadJournal(), i = list.findIndex((x) => x.id === r.id);
  if (i < 0) list.push(r); else list[i] = r;
  return saveJournal(list);
}
export const removeReading = (id) => saveJournal(loadJournal().filter((r) => r.id !== id));

export const exportJournal = () => JSON.stringify({ app: 'tsukiyami', version: 1, exported: today(), readings: loadJournal() }, null, 2);
// Adds readings from a backup. A reading that is already here keeps the copy in this browser.
export function importJournal(text) {
  let data; try { data = JSON.parse(text); } catch { return null; }
  if (data?.app !== 'tsukiyami' || !Array.isArray(data.readings)) return null;
  const list = loadJournal(), have = new Set(list.map((r) => r.id));
  let added = 0, skipped = 0, bad = 0;
  data.readings.forEach((x) => {
    const r = cleanReading(x);
    if (!r) bad++; else if (have.has(r.id)) skipped++; else { have.add(r.id); list.push(r); added++; }
  });
  return { added, skipped, bad, saved: saveJournal(list) };
}

// The card of the day stays the same until midnight.
export function cardOfTheDay(pick) {
  const d = get('tsukiyami-day', null);
  if (d?.date === today() && byId.has(d.id)) return d.id;
  const id = pick(); set('tsukiyami-day', { date: today(), id });
  return id;
}

// A share link carries the reading inside the address, after the #, so nothing is uploaded.
// Notes and "how it turned out" are private and are never put in it.
export function toLink(r) {
  const short = (list) => list.map((c) => c.id + (c.r ? 'r' : ''));
  const bytes = new TextEncoder().encode(JSON.stringify({ s: r.spread, d: r.date, q: r.question, w: r.who, c: short(r.cards), x: short(r.extras) }));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromLink(code) {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const x = JSON.parse(new TextDecoder().decode(bytes)), long = (list) => list.map((c) => ({ id: c.replace(/r$/, ''), r: c.endsWith('r') }));
    return cleanReading({ spread: x.s, date: x.d, question: x.q, who: x.w, own: true, cards: long(x.c), extras: long(x.x ?? []) });
  } catch { return null; }
}
