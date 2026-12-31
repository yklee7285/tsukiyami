// What cards mean when they come up together. The wording is our own; `from` says which source the idea comes from.
import { byId, RANKS } from './deck.js';

export const SOURCES = {
  guide: ['Biddy Tarot, card combinations', 'https://biddytarot.com/blog/ultimate-guide-tarot-card-combinations/'],
  power: ['Biddy Tarot, powerful pairings', 'https://biddytarot.com/blog/powerful-tarot-card-pairings/'],
  birth: ['Biddy Tarot, birth cards', 'https://biddytarot.com/?p=854'],
  numbers: ['Biddy Tarot, numbers', 'https://biddytarot.com/blog/tarot-and-numerology/'],
  labyrinthos: ['Labyrinthos, numbers', 'https://labyrinthos.co/blogs/learn-tarot-with-labyrinthos-academy/tarot-and-numerology-what-do-numbers-in-tarot-mean-for-the-minor-arcana-infographic'],
  waite: ['A. E. Waite, 1910, cards that recur', 'https://sacred-texts.com/tarot/pkt/pkt0305.htm'],
};
const M = (n) => 'major-' + String(n).padStart(2, '0');
export const PAIRS = [
  [M(6), M(15), 'Love on one side, craving on the other. Let what you truly value decide, and notice when wanting something starts to control you.', 'power'],
  [M(2), M(5), 'Inner knowing meets teaching from others. Listen to your intuition, and to a teacher or tradition you trust.', 'power'],
  [M(8), M(7), 'Quiet inner strength and outward drive. Look at how you are using your power: you may need both patience and push.', 'power'],
  [M(14), M(20), 'An angel appears on both cards. Take it as a sign of support and hope in a hard stretch.', 'guide'],
  [M(2), M(9), 'Time alone and deep listening. The answer is more likely to come from within than from other people.', 'guide'],
  [M(19), M(17), 'Two of the brightest cards in the deck. Together they point to real success, with hope behind it.', 'guide'],
  [M(15), M(16), 'A habit or attachment is heading for a crash. It is better to deal with it now than to wait for it to break.', 'guide'],
  [M(19), M(16), 'A blessing in disguise. Something falls apart, and what it uncovers is good for you.', 'guide'],
  [M(1), M(10), 'Luck turns, and you know what to do with it. You can make something useful out of a setback.', 'birth'],
  [M(1), M(19), 'Optimism with the skill to back it up. What you picture clearly, you can start to build.', 'birth'],
  [M(10), M(19), 'Things are turning for the better. Expecting some good helps you see the chance when it comes.', 'birth'],
  [M(2), M(11), 'You are looking for the truth. Weigh the facts, and trust your gut where the facts run out.', 'birth'],
  [M(2), M(20), 'A strong inner call. Pay attention to dreams, signs and quiet knowledge.', 'birth'],
  [M(3), M(12), 'Creativity that comes from pausing and seeing things from an unusual angle.', 'birth'],
  [M(3), M(21), 'Something you have cared for reaches its full shape. Share what you have made.', 'birth'],
  [M(4), M(13), 'An old structure has done its work. Clear it away and lay a better foundation.', 'birth'],
  [M(4), M(0), 'Discipline and play together. Lead, but don’t take yourself too seriously.', 'birth'],
  [M(5), M(14), 'A balance between tradition and freedom. You may be teaching, or finding your own way of following the rules.', 'birth'],
  [M(7), M(16), 'Determination in the middle of upheaval. You can push through where others would stop.', 'birth'],
  [M(8), M(17), 'Inner strength and faith. This is a healing pair, for you or for someone who leans on you.', 'birth'],
  [M(9), M(18), 'You are seeing beneath the surface. Quiet time and reflection will show you what is hidden.', 'birth'],
  [M(2), 'pentacles-08', 'Your intuition is a skill, and practice is making it sharper.', 'guide'],
  [M(2), 'wands-03', 'Let intuition tell you what you want, and a longer view show you how to get there.', 'guide'],
  [M(3), 'swords-01', 'A new idea is taking shape. Give it time and care, and it will grow.', 'guide'],
  [M(19), 'cups-11', 'Something private and creative is ready to be seen.', 'guide'],
  ['wands-08', 'cups-06', 'A quick trip or message that brings back old friends or memories.', 'guide'],
  ['cups-11', 'pentacles-03', 'Teaching or encouraging someone young or new who has creative talent.', 'guide'],
  ['wands-13', 'swords-14', 'A confident person deals with a firm authority. Both are used to being listened to.', 'guide'],
  ['wands-11', 'pentacles-14', 'A keen beginner and an experienced hand. One has the spark, the other knows how it is done.', 'guide'],
  ['pentacles-03', 'pentacles-08', 'Work is the focus: skill, effort, and being paid or noticed for it.', 'guide'],
  ['cups-02', 'wands-02', 'Partnership and planning. Two people are looking at a future together.', 'guide'],
  ['cups-02', 'cups-08', 'A close bond and a leaving. One tie may be fading while another begins.', 'guide'],
  ['cups-10', 'cups-06', 'Family life is changing. Children grow, and the playfulness stays.', 'guide'],
  ['cups-09', 'swords-13', 'Contentment and clear judgement. You can make a decision and be at peace with it.', 'guide'],
];
const FIND = new Map(PAIRS.map((p) => [[p[0], p[1]].sort().join(), p]));
export const pairOf = (a, b) => FIND.get([a, b].sort().join()) ?? null;

// What a repeated number stresses, from Ace to Ten.
const NUMBERS = [
  'Something is just starting, and there is raw potential to shape.', 'Balance, partnership or a choice between two things.', 'Growth, and what happens when people or ideas come together.',
  'A solid base. Check that steady hasn’t turned into stuck.', 'Change and friction. Things are unsettled, and that is what moves them on.', 'Harmony coming back after a hard time.',
  'Time to step back and ask whether this path still suits you.', 'Movement and achievement, from strength you have built.', 'Nearly there. One stage is almost complete.', 'The end of a cycle, with a new start behind it.',
];
// Waite's list for upright cards that recur, in his words. Entries about illness and the like are left out.
const WAITE = { 1: { 4: 'favourable chance', 3: 'small success', 2: 'trickery' }, 3: { 4: 'progress', 3: 'unity', 2: 'calm' }, 4: { 3: 'a subject of reflection' }, 5: { 4: 'regularity', 3: 'determination' }, 6: { 4: 'abundance', 3: 'success', 2: 'irritability' }, 8: { 3: 'marriage', 2: 'new knowledge' }, 9: { 4: 'a good friend', 3: 'success' }, 10: { 3: 'new condition', 2: 'change' }, 12: { 4: 'serious matters', 3: 'lively debate', 2: 'intimacy' }, 14: { 4: 'great honour', 3: 'consultation', 2: 'minor counsel' } };
const COUNT = ['', '', 'Two', 'Three', 'Four'], MANY = ['', 'Aces', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens', ...RANKS.slice(10).map((r) => r + 's')];

// cards: [{ id, r }]. Returns [{ title, text, from: [source keys] }], the closest matches first.
export function together(cards) {
  const out = [];
  cards.forEach((a, i) => cards.slice(i + 1).forEach((b) => {
    const p = pairOf(a.id, b.id); if (!p) return;
    const turned = a.r && b.r ? ' Both are reversed, so this may be blocked, or happening inside you.' : a.r || b.r ? ' One is reversed, so one side of this may be held back.' : '';
    out.push({ title: `${byId.get(a.id).name} and ${byId.get(b.id).name}`, text: p[2] + turned, from: [p[3], ...(turned && p[3] !== 'guide' ? ['guide'] : [])] });
  }));
  const ranks = new Map();
  cards.forEach((c) => { const x = byId.get(c.id); if (x.suit !== 'Major') ranks.set(x.number, [...(ranks.get(x.number) ?? []), c]); });
  // In a big spread two of a number is common, so only three or four count there.
  const least = cards.length > 10 ? 3 : 2;
  [...ranks].filter(([, l]) => l.length >= least).sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).forEach(([n, l]) => {
    const old = l.every((c) => !c.r) && WAITE[n]?.[l.length], name = `${COUNT[l.length]} ${MANY[n]}`;
    const text = n < 11 ? NUMBERS[n - 1] : 'Court cards often stand for people, so others may have a say in this. They can also be different sides of you.';
    out.push({ title: name, text: text + (old ? ` In Waite’s 1910 book, ${name.toLowerCase().replace(/(knight|king)/, (x) => x[0].toUpperCase() + x.slice(1))} mean “${old}”.` : ''), from: [...(n < 11 ? ['numbers', 'labyrinthos'] : ['guide']), ...(old ? ['waite'] : [])] });
  });
  return out.slice(0, 6);
}
