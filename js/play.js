// The small playful touches: a moon rabbit, stars, and the way cards move. None of it is needed to use the site.
// Nothing here waits for an answer, holds up a tap or makes a sound, and it all stays still for people who ask for less motion.
import { moonPath } from './moon.js';

const less = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => less.matches;
const move = (el, frames, ms, more) => (el && !calm() ? el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.3,.5,1)', ...more }) : null);

// ---- The rabbit ----
// Each drawing is laid down twice: once as an outline, then filled on top, so the parts read as one shape.
const drawn = (box, cls, shape, details) => `<svg class="rabbit ${cls}" viewBox="${box}" aria-hidden="true" data-rabbit><g class="edge">${shape}</g><g class="fur">${shape}</g>${details}</svg>`;
const HEAD = '<ellipse cx="21" cy="22" rx="7.5" ry="20" transform="rotate(-9 21 22)"/><ellipse cx="43" cy="22" rx="7.5" ry="20" transform="rotate(9 43 22)"/><ellipse cx="32" cy="56" rx="23" ry="20"/>';
const peeking = drawn('0 0 64 78', 'peek', HEAD, '<g class="tint"><ellipse cx="21" cy="23" rx="3.2" ry="13" transform="rotate(-9 21 23)"/><ellipse cx="43" cy="23" rx="3.2" ry="13" transform="rotate(9 43 23)"/><ellipse cx="17" cy="59" rx="4" ry="2.6"/><ellipse cx="47" cy="59" rx="4" ry="2.6"/></g><g class="ink"><circle cx="23" cy="52" r="2.6"/><circle cx="41" cy="52" r="2.6"/><path d="M30 57h4l-2 2.4z"/></g>');
const LOAF = '<circle cx="101" cy="50" r="8"/><path d="M22 66C22 40 44 28 66 28S102 42 102 66Q102 70 98 70H26Q22 70 22 66Z"/><ellipse cx="50" cy="25" rx="21" ry="6.8" transform="rotate(16 50 25)"/><ellipse cx="47" cy="33" rx="21" ry="6.8" transform="rotate(5 47 33)"/><ellipse cx="25" cy="46" rx="20" ry="17.5"/>';
const lying = (eye) => drawn('0 8 112 66', 'loaf', LOAF, `<g class="tint"><ellipse cx="52" cy="33.5" rx="12" ry="2.8" transform="rotate(5 52 33.5)"/><ellipse cx="22" cy="54" rx="3.8" ry="2.4"/></g><g class="ink">${eye}<path d="M6.5 49h3.6l-1.8 2.2z"/></g>`);
const asleep = lying('<path class="line" d="M14 46q3.5 3 7 0"/>'), awake = lying('<circle cx="17.5" cy="46" r="2.5"/>');
export const sleepingRabbit = () => asleep;

// Places behind the fan where the rabbit has room to show, as --f values. The fan is flatter on a phone.
const SPOTS = matchMedia('(max-width:700px)').matches ? [0.4, -0.4, 0.45, -0.45] : [0.4, -0.4, 0.33, -0.33];
let spot = 0;
const rise = [{ translate: '0 100%' }, { translate: '0 0' }];
export function hideRabbit(fan) {
  if (!fan) return;
  fan.insertAdjacentHTML('afterbegin', `<div class="burrow" style="--f:${SPOTS[spot]}">${peeking}</div>`);
  move(fan.querySelector('.rabbit'), rise, 600, { delay: 700, fill: 'backwards' });
}
async function found(rabbit) {
  if (rabbit.dataset.busy) return;
  const hole = rabbit.closest('.burrow');
  stars(rabbit);
  if (!hole) { // the sleeping one wakes up and hops
    rabbit.outerHTML = awake;
    hop(document.querySelector('main .rabbit'));
    return;
  }
  // The one behind the cards ducks down and comes up somewhere else.
  rabbit.dataset.busy = 1;
  spot = (spot + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length;
  await move(rabbit, [...rise].reverse(), 220, { easing: 'ease-in', fill: 'forwards' })?.finished;
  hole.style.setProperty('--f', SPOTS[spot]);
  rabbit.getAnimations().forEach((a) => a.cancel());
  move(rabbit, rise, 500, { delay: 350, fill: 'backwards' });
  delete rabbit.dataset.busy;
}
export const hop = (el) => move(el, [{ translate: '0 0' }, { translate: '0 -22px' }, { translate: '0 0' }, { translate: '0 -10px' }, { translate: '0 0' }], 700, { easing: 'ease-in-out' });
document.addEventListener('click', (e) => { const r = e.target.closest?.('[data-rabbit]'); if (r) found(r); });

// ---- A few stars that fly out from something and fade ----
export function stars(el) {
  if (!el || calm()) return;
  const box = el.getBoundingClientRect(), n = 7, wide = box.width > 220; // on something wide they stay at its end, off the words
  const w = wide ? 40 : box.width, left = wide ? box.right - 28 : box.left + box.width / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), turn = (i / n) * Math.PI * 2 - Math.PI / 2, far = 0.75 + Math.random() * 0.5;
    s.className = 'star'; s.setAttribute('aria-hidden', 'true');
    s.style.left = left + 'px'; s.style.top = box.top + box.height / 2 + 'px';
    document.body.append(s);
    const x = Math.cos(turn) * (w / 2 + 18) * far, y = Math.sin(turn) * (Math.min(box.height, 90) / 2 + (wide ? 8 : 26)) * far;
    s.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(1) rotate(60deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x * 1.15}px,${y * 1.15 + 8}px) scale(0) rotate(90deg)`, opacity: 0 }],
      { duration: 800, easing: 'ease-out' }).finished.finally(() => s.remove());
  }
}

addEventListener('hashchange', () => document.querySelectorAll('.star').forEach((s) => s.remove()));

// ---- Cards ----
// The deck gathers into one pile and fans out again. Cards can be tapped while it moves.
export function shuffleFan(fan) {
  fan?.querySelectorAll('.back').forEach((b, i) => move(b, [{ transform: `rotate(${i % 2 ? 3 : -3}deg)` }, { transform: `rotate(${i % 2 ? -3 : 3}deg)`, offset: 0.3 }, { transform: getComputedStyle(b).transform }], 520, { easing: 'ease-out' }));
}
// A card turns from upright to reversed, or back.
export const turnCard = (el, reversed) => move(el, [{ transform: `rotate(${reversed ? 0 : 180}deg)` }, { transform: `rotate(${reversed ? 180 : 360}deg)` }], 450, { easing: 'ease-in-out' });
// With a mouse, the big card leans a little towards the pointer.
export function lean(el) {
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  el.addEventListener('pointermove', (e) => {
    if (calm()) return;
    const box = el.parentElement.getBoundingClientRect(), x = (e.clientX - box.left - el.offsetLeft + el.parentElement.offsetLeft) / el.offsetWidth - 0.5, y = (e.clientY - box.top - el.offsetTop + el.parentElement.offsetTop) / el.offsetHeight - 0.5;
    el.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 16).toFixed(1)}deg`;
  });
  el.addEventListener('pointerleave', () => { el.style.rotate = ''; });
}

// ---- The moon runs through its month and comes back to tonight ----
let playing = 0;
export function playMoon(svg, angle) {
  const path = svg?.querySelector('path'), start = performance.now(), me = ++playing;
  if (!path || calm()) return;
  const step = (now) => {
    if (me !== playing || !path.isConnected) return;
    const t = Math.min(1, Math.max(0, now - start) / 2200), eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
    path.setAttribute('d', moonPath((angle + 360 * eased) % 360));
    if (t < 1) requestAnimationFrame(step); else { path.setAttribute('d', moonPath(angle)); stars(svg); }
  };
  requestAnimationFrame(step);
}
