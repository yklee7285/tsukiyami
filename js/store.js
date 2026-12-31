// Everything the site remembers, kept in this browser only.
import { SPREADS, LOOKS, byId } from './deck.js';

const get = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
// Returns false when the browser refuses to save (private window, or storage full).
const set = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

export const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s));

export const MAX_EXTRAS = 10, MAX_POSITIONS = 12;
const text = (x, max) => (typeof x === 'string' ? x : '').slice(0, max);

// A spread the person made: a name and the names of its places. Returns a clean copy, or null.
export function cleanLayout(x) {
  const name = text(x?.name, 60).trim(), positions = (Array.isArray(x?.positions) ? x.positions : []).map((p) => text(p, 60).trim()).filter(Boolean);
  return name && positions.length && positions.length <= MAX_POSITIONS ? { name, positions } : null;
}

// Checks a reading from storage or a backup file. Returns a clean copy, or null.
export function cleanReading(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.cards)) return null;
  // A reading keeps its own copy of a home-made spread, so changing or deleting the spread never changes the reading.
  const layout = x.spread === 'mine' ? cleanLayout(x.layout) : null;
  if (!layout && !Object.hasOwn(SPREADS, x.spread)) return null;
  const size = (layout ?? SPREADS[x.spread]).positions?.length;
  if (!x.cards.length || x.cards.length > 78 || (size && x.cards.length !== size)) return null;
  if (!x.cards.every((c) => c && byId.has(c.id)) || new Set(x.cards.map((c) => c.id)).size !== x.cards.length) return null;
  // Cards added after the spread was laid. Anything unknown or repeated is dropped rather than losing the reading.
  const seen = new Set(x.cards.map((c) => c.id));
  const extras = (Array.isArray(x.extras) ? x.extras : []).filter((c) => c && byId.has(c.id) && !seen.has(c.id) && seen.add(c.id)).slice(0, MAX_EXTRAS);
  return {
    id: typeof x.id === 'string' && /^[\w-]{1,64}$/.test(x.id) ? x.id : newId(),
    date: isDate(x.date) ? x.date : today(),
    spread: x.spread,
    ...(layout && { layout }),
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

// Which deck's pictures to show.
export const loadLook = () => { const k = get('tsukiyami-look', 'classic'); return typeof k === 'string' && Object.hasOwn(LOOKS, k) ? k : 'classic'; };
export const saveLook = (k) => set('tsukiyami-look', k);

// The birthday for the birth and year cards: YYYY-MM-DD. It isn't in the backup file or any link.
export const loadBirthday = () => { const d = get('tsukiyami-birthday', null); return isDate(d) ? d : ''; };
export const saveBirthday = (d) => set('tsukiyami-birthday', d);

// The home page asks about one older reading that has no "how it turned out" yet, unless the person said "not now" this week.
export function lookBack(pick) {
  const quiet = get('tsukiyami-quiet', null), before = today(new Date(Date.now() - 14 * 864e5));
  if (isDate(quiet) && quiet > today()) return null;
  const list = loadJournal().filter((r) => r.date <= before && !r.outcome.trim());
  return list.length ? list[pick(list.length)] : null;
}
export const lookBackLater = () => set('tsukiyami-quiet', today(new Date(Date.now() + 7 * 864e5)));

// Spreads the person made: [{ id, name, positions: ['Past', ...] }]
const cleanSpread = (x) => { const l = cleanLayout(x); return l && typeof x.id === 'string' && /^my-[\w-]{1,64}$/.test(x.id) ? { id: x.id, ...l } : null; };
const list = (key, clean) => { const a = get(key, []); return Array.isArray(a) ? a.map(clean).filter(Boolean) : []; };
export const loadSpreads = () => list('tsukiyami-spreads', cleanSpread);
export function putSpread(x) {
  const all = loadSpreads(), i = all.findIndex((s) => s.id === x.id);
  if (i < 0) all.push(x); else all[i] = x;
  return set('tsukiyami-spreads', all);
}
export const removeSpread = (id) => set('tsukiyami-spreads', loadSpreads().filter((s) => s.id !== id));

// What each card means to this person: { card id: text }
const cleanCardNotes = (x) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([id, t]) => byId.has(id) && typeof t === 'string' && t.trim()).map(([id, t]) => [id, t.slice(0, 5000)]));
export const loadCardNotes = () => cleanCardNotes(get('tsukiyami-card-notes', {}));
export const cardNote = (id) => loadCardNotes()[id] ?? '';
export const putCardNote = (id, t) => set('tsukiyami-card-notes', cleanCardNotes({ ...loadCardNotes(), [id]: t }));

// How well each card is known from practice: { card id: 0 to 3 }. A right answer adds one, a wrong one goes back to 0.
const cleanPractice = (x) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([id, n]) => byId.has(id) && Number.isInteger(n) && n >= 0 && n <= 3));
export const loadPractice = () => cleanPractice(get('tsukiyami-practice', {}));
export const scoreCard = (id, right) => { const all = loadPractice(); return set('tsukiyami-practice', { ...all, [id]: right ? Math.min(3, (all[id] ?? 0) + 1) : 0 }); };

// Cards of the day, one for each date: [{ date, id, note }]
const cleanDay = (x) => (x && isDate(x.date) && byId.has(x.id) ? { date: x.date, id: x.id, note: text(x.note, 2000) } : null);
export function loadDays() {
  const days = list('tsukiyami-days', cleanDay), old = cleanDay(get('tsukiyami-day', null)); // the single card kept by earlier versions
  if (old && !days.some((d) => d.date === old.date)) days.push(old);
  return days.sort((a, b) => b.date.localeCompare(a.date));
}
const saveDays = (days) => set('tsukiyami-days', days);
export const putDayNote = (date, note) => saveDays(loadDays().map((d) => (d.date === date ? { ...d, note } : d)));
// The card of the day stays the same until midnight.
export function cardOfTheDay(pick) {
  const days = loadDays(), now = days.find((d) => d.date === today());
  if (now) return now.id;
  const id = pick(); saveDays([{ date: today(), id, note: '' }, ...days]);
  return id;
}

export const exportJournal = () => JSON.stringify({ app: 'tsukiyami', version: 2, exported: today(), readings: loadJournal(), spreads: loadSpreads(), cardNotes: loadCardNotes(), days: loadDays(), practice: loadPractice() }, null, 2);
// Adds what is in a backup. Anything already here keeps the copy in this browser.
export function importJournal(file) {
  let data; try { data = JSON.parse(file); } catch { return null; }
  if (data?.app !== 'tsukiyami' || !Array.isArray(data.readings)) return null;
  const added = { readings: 0, spreads: 0, cardNotes: 0, days: 0, practice: 0 };
  let skipped = 0, bad = 0;
  const merge = (kind, here, items, clean, key) => {
    const have = new Set(here.map((x) => x[key]));
    (Array.isArray(items) ? items : []).forEach((item) => {
      const x = clean(item);
      if (!x) bad++; else if (have.has(x[key])) skipped++; else { have.add(x[key]); here.push(x); added[kind]++; }
    });
    return here;
  };
  const readings = merge('readings', loadJournal(), data.readings, cleanReading, 'id');
  const spreads = merge('spreads', loadSpreads(), data.spreads, cleanSpread, 'id');
  // An empty day here takes the note from the backup when it is the same card.
  const days = loadDays(), theirs = new Map((Array.isArray(data.days) ? data.days : []).map(cleanDay).filter(Boolean).map((d) => [d.date, d]));
  days.forEach((d) => { const t = theirs.get(d.date); if (!d.note && t?.id === d.id) d.note = t.note; });
  merge('days', days, data.days, cleanDay, 'date');
  const notes = loadCardNotes();
  Object.entries(cleanCardNotes(data.cardNotes)).forEach(([id, t]) => { if (notes[id]) skipped++; else { notes[id] = t; added.cardNotes++; } });
  const known = loadPractice();
  Object.entries(cleanPractice(data.practice)).forEach(([id, n]) => { if (!(id in known)) { known[id] = n; added.practice++; } });
  const saved = [set('tsukiyami-practice', known), saveJournal(readings), set('tsukiyami-spreads', spreads), saveDays(days), set('tsukiyami-card-notes', notes)].every(Boolean);
  return { added, skipped, bad, saved };
}

// A share link carries the reading inside the address, after the #, so nothing is uploaded.
// Notes, "how it turned out", card notes and day notes are private and are never put in it.
export function toLink(r) {
  const short = (list) => list.map((c) => c.id + (c.r ? 'r' : ''));
  const bytes = new TextEncoder().encode(JSON.stringify({ s: r.spread, l: r.layout, d: r.date, q: r.question, w: r.who, c: short(r.cards), x: short(r.extras) }));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromLink(code) {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const x = JSON.parse(new TextDecoder().decode(bytes)), long = (list) => list.map((c) => ({ id: c.replace(/r$/, ''), r: c.endsWith('r') }));
    return cleanReading({ spread: x.s, layout: x.l, date: x.d, question: x.q, who: x.w, own: true, cards: long(x.c), extras: long(x.x ?? []) });
  } catch { return null; }
}
