// The deck, the spreads and the rules for reading them. No page code in here, so it can be tested in Node.

export const SUITS = ['Wands', 'Cups', 'Swords', 'Pentacles'];
export const RANKS = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'];
export const MAJORS = ['The Fool', 'The Magician', 'The High Priestess', 'The Empress', 'The Emperor', 'The Hierophant', 'The Lovers', 'The Chariot', 'Strength', 'The Hermit', 'Wheel of Fortune', 'Justice', 'The Hanged Man', 'Death', 'Temperance', 'The Devil', 'The Tower', 'The Star', 'The Moon', 'The Sun', 'Judgement', 'The World'];

const two = (n) => String(n).padStart(2, '0');

export const DECK = [
  ...MAJORS.map((name, n) => ({ id: 'major-' + two(n), name, suit: 'Major', number: n })),
  ...SUITS.flatMap((suit) => RANKS.map((rank, i) => ({ id: suit.toLowerCase() + '-' + two(i + 1), name: rank + ' of ' + suit, suit, number: i + 1 }))),
];
export const byId = new Map(DECK.map((c) => [c.id, c]));

// The decks a person can choose from. Only the pictures change: names and meanings stay the same.
export const LOOKS = {
  classic: { name: 'Classic 1909', dir: 'cards/', show: ['major-01', 'major-19', 'major-16'], about: 'Pamela Colman Smith’s pictures. The most widely used deck, and the one most meanings are written for.', credit: 'Picture by Pamela Colman Smith, 1909, public domain.' },
  sola: { name: 'Sola Busca, 1491', dir: 'cards/sola/', show: ['major-07', 'major-21', 'swords-03'], about: 'A complete painted deck from Renaissance Italy. Its Major Arcana are ancient heroes and rulers instead of the usual figures, so they are matched to the meanings by number.', credit: 'Picture from the Sola Busca deck, Italy, about 1491, public domain.', source: 'https://commons.wikimedia.org/wiki/Category:Sola-Busca_tarot_deck' },
  marseille: { name: 'Marseille', dir: 'cards/marseille/', show: ['major-01', 'major-19', 'major-17'], about: 'The older French pattern, printed by Jean Dodal in Lyon in the early 1700s. Most number cards show only the suit’s symbols, with no scene.', credit: 'Picture by Jean Dodal, Lyon, early 1700s, public domain.', source: 'https://commons.wikimedia.org/wiki/Category:Tarot_de_Marseille_-_Jean_Dodal' },
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Each position is [name, what it stands for].
export const SPREADS = {
  one: { name: 'One card', option: 'One card', positions: [['Your card', 'What to keep in mind']] },
  three: { name: 'Past, present, future', option: 'Past, present, future', positions: [['Past', 'What led here'], ['Present', 'What is happening now'], ['Future', 'Where this is heading if nothing changes']] },
  love: { name: 'Relationship', option: 'Relationship, 5 cards', positions: [['You', 'What you bring'], ['Them', 'What they seem to bring'], ['Between you', 'What holds you together'], ['The strain', 'What gets in the way'], ['Next', 'What would help from here']] },
  celtic: { name: 'Celtic Cross', option: 'Celtic Cross, 10 cards', positions: [['Present', 'The heart of the matter'], ['Challenge', 'What crosses you'], ['Foundation', 'What lies underneath'], ['Recent past', 'What is fading'], ['Aim', 'What you are reaching for'], ['Near future', 'What is approaching'], ['You', 'How you see yourself here'], ['Around you', 'Other people and surroundings'], ['Hopes and fears', 'What you want or dread'], ['Outcome', 'Where this tends to lead']] },
  week: { name: 'Weekly check-in', option: 'Weekly check-in, 4 cards', more: true, positions: [['Last week', 'What to take from it'], ['This week', 'What it asks of you'], ['Watch for', 'What could trip you up'], ['Look after yourself', 'What will keep you steady']] },
  choice: { name: 'Two options', option: 'Two options, 5 cards', more: true, positions: [['The choice', 'What this is really about'], ['First option', 'What it offers'], ['Where it leads', 'How the first option tends to go'], ['Second option', 'What it offers'], ['Where that leads', 'How the second option tends to go']] },
  work: { name: 'Work', option: 'Work, 5 cards', more: true, positions: [['Where you are', 'Your work as it stands'], ['Your strength', 'What you do well here'], ['The obstacle', 'What is in the way'], ['Not yet seen', 'What you may be missing'], ['Next step', 'What to do now']] },
  year: { name: 'Year ahead', option: 'Year ahead, 12 cards', more: true, positions: MONTHS.map((m) => [m, 'The card for ' + m]) },
  newmoon: { name: 'New moon', option: 'New moon, 4 cards', more: true, positions: [['Where you are', 'What this new start grows from'], ['Make room', 'What to clear out of the way'], ['Begin', 'What to start now'], ['Look after', 'What will help it grow']] },
  fullmoon: { name: 'Full moon', option: 'Full moon, 4 cards', more: true, positions: [['In the light', 'What is clear now'], ['In the shadow', 'What you have not wanted to see'], ['Let go', 'What has run its course'], ['Keep', 'What is worth holding on to']] },
  free: { name: 'No set spread', option: 'No set spread', positions: null },
};
// The year ahead starts this month, or in January when it is laid in December.
export function yearAhead(date) {
  let [year, month] = date.split('-').map(Number);
  if (month === 12) { year++; month = 1; }
  return { ...SPREADS.year, name: month === 1 ? `The year ahead, ${year}` : SPREADS.year.name, positions: MONTHS.map((_, i) => { const k = month - 1 + i, m = MONTHS[k % 12]; return [m, `The card for ${m} ${year + Math.floor(k / 12)}`]; }) };
}

// Birth and year cards, after Mary K. Greer: day + month + year, then add the digits until the number is 22 or less. 22 is the Fool.
const addDigits = (n) => [...String(n)].reduce((a, b) => a + +b, 0);
export function yearNumber(day, month, year) {
  const steps = [day + month + year];
  do steps.push(addDigits(steps.at(-1))); while (steps.at(-1) > 22);
  return steps;
}
export const majorId = (n) => 'major-' + String(n % 22).padStart(2, '0');
// The birth card, then the cards its number leads to: 18 the Moon, then 1 + 8 = 9 the Hermit.
export function birthNumbers(day, month, year) {
  const out = [yearNumber(day, month, year).at(-1)];
  while (out.at(-1) > 9) out.push(addDigits(out.at(-1)));
  return out;
}

export const position = (spread, i) => spread.positions?.[i] ?? ['Card ' + (i + 1), ''];

// An unbiased random whole number from 0 to n - 1.
export function randomBelow(n) {
  const box = new Uint32Array(1), max = Math.floor(2 ** 32 / n) * n;
  do crypto.getRandomValues(box); while (box[0] >= max);
  return box[0] % n;
}

export function shuffle() {
  const a = DECK.map((c) => c.id);
  for (let i = a.length - 1; i > 0; i--) { const j = randomBelow(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a.map((id) => ({ id, r: randomBelow(2) === 1 }));
}

const ABOUT = { Wands: 'energy, ambition and drive', Cups: 'feelings and relationships', Swords: 'thoughts, truth and conflict', Pentacles: 'work, money and daily life' };

// The "All together" note. It describes the mix of cards; it doesn't invent a story about them.
export function summarise(cards) {
  const n = cards.length, all = cards.map((c) => ({ ...byId.get(c.id), r: c.r }));
  const majors = all.filter((c) => c.suit === 'Major').length, reversed = all.filter((c) => c.r).length, out = [];
  if (n === 1) return majors
    ? 'A Major Arcana card: this points to a larger theme in your life, not only today’s details.'
    : 'A Minor Arcana card: this is about everyday matters, and things you can act on now.';
  if (majors === n) out.push('Every card is Major Arcana, so larger life themes are at work here.');
  else if (majors * 2 >= n) out.push(`${majors} of your ${n} cards ${majors > 1 ? 'are' : 'is'} Major Arcana, so larger life themes are at work here.`);
  else if (majors) out.push(`Mostly everyday cards, with ${majors} Major Arcana ${majors > 1 ? 'cards' : 'card'} marking where the weight is.`);
  else out.push('No Major Arcana cards: this is practical, and largely in your hands.');
  const count = SUITS.map((s) => [s, all.filter((c) => c.suit === s).length]).sort((a, b) => b[1] - a[1]);
  if (count[0][1] > 1 && count[0][1] > count[1][1]) out.push(`${count[0][0]} lead, which puts the focus on ${ABOUT[count[0][0]]}.`);
  if (reversed * 2 > n) out.push('Most cards are reversed: look at what is blocked, delayed or turned inward.');
  return out.join(' ');
}

const RANK_WORDS = new Map(Object.entries({ a: 0, ace: 0, one: 0, two: 1, three: 2, four: 3, five: 4, six: 5, seven: 6, eight: 7, nine: 8, ten: 9, p: 10, page: 10, princess: 10, kn: 11, n: 11, knight: 11, prince: 11, q: 12, queen: 12, k: 13, king: 13 }));
const SUIT_WORDS = new Map(Object.entries({ w: 'Wands', c: 'Cups', s: 'Swords', p: 'Pentacles', wand: 'Wands', rod: 'Wands', stave: 'Wands', cup: 'Cups', chalice: 'Cups', sword: 'Swords', pentacle: 'Pentacles', pent: 'Pentacles', coin: 'Pentacles', disk: 'Pentacles', disc: 'Pentacles' }));
const idOf = (name) => DECK.find((c) => c.name === name).id;

// Reads one typed card: "8 cups", "8c", "queen of swords", "qs", "star r". Returns { id, r } or null.
export function readCard(raw) {
  let t = raw.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), r = false;
  const cut = t.replace(/ (r|rx|rev|reverse|reversed|upside down)$/, '').replace(/^(reversed|rev) /, '');
  if (cut !== t) { r = true; t = cut; }
  const rank = (x) => (/^\d+$/.test(x) ? (x >= 1 && x <= 10 ? x - 1 : undefined) : RANK_WORDS.get(x));
  const suit = (x) => SUIT_WORDS.get(x) || SUIT_WORDS.get(x.replace(/s$/, ''));
  let m = t.match(/^(\w+) (?:of )?(\w+)$/) || t.match(/^(10|[1-9]|kn|[anpqk])(?:of)?([wcsp])(r?)$/) || t.match(/^(10|[1-9])(wands?|cups?|swords?|pentacles?|coins?)()$/);
  const w = t.match(/^(\w+) (\w+)$/);
  if (w && suit(w[1]) && rank(w[2]) !== undefined && rank(w[1]) === undefined) m = [t, w[2], w[1], ''];
  if (m) {
    const a = rank(m[1]), b = suit(m[2]);
    if (a !== undefined && b) return { id: idOf(RANKS[a] + ' of ' + b), r: r || m[3] === 'r' };
  }
  const k = t.replace(/^the /, '').replace('judgment', 'judgement');
  if (k.length < 3) return null;
  const plain = (x) => x.toLowerCase().replace(/^the /, '');
  const exact = MAJORS.filter((x) => plain(x) === k);
  const hit = exact.length ? exact : MAJORS.filter((x) => plain(x).startsWith(k) || plain(x).split(' ').some((y) => y.startsWith(k)));
  return hit.length === 1 ? { id: idOf(hit[0]), r } : null;
}

// Reads a whole typed line. Returns the cards it understood and the pieces it didn't.
export function readLine(text) {
  const cards = [], unknown = [];
  text.split(/[,;\n]| and /i).map((x) => x.trim()).filter(Boolean).forEach((part) => {
    const c = readCard(part);
    if (c) cards.push(c); else unknown.push(part);
  });
  return { cards, unknown };
}
