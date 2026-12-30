// The moon's phase on a date, worked out from the sun's and moon's positions (Meeus, Astronomical Algorithms, ch. 48).
const sin = (deg) => Math.sin((deg * Math.PI) / 180), turn = (x) => ((x % 360) + 360) % 360;

// How far the moon is past new, in degrees: 0 new, 90 first quarter, 180 full, 270 last quarter.
export function moonAngle(ms) {
  const t = (ms / 864e5 + 2440587.5 - 2451545) / 36525;
  const D = 297.8501921 + 445267.1114034 * t, M = 357.5291092 + 35999.0502909 * t, m = 134.9633964 + 477198.8675055 * t;
  return turn(D + 6.289 * sin(m) - 2.1 * sin(M) + 1.274 * sin(2 * D - m) + 0.658 * sin(2 * D) + 0.214 * sin(2 * m) + 0.11 * sin(D));
}
const EXACT = ['New moon', 'First quarter', 'Full moon', 'Last quarter'], BETWEEN = ['Waxing crescent', 'Waxing gibbous', 'Waning gibbous', 'Waning crescent'];
const at = (date, day, hour) => { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d + day, hour); };

// date is YYYY-MM-DD, read in the person's own time zone. The day a phase falls on gets its name.
export function moonOn(date) {
  const a = moonAngle(at(date, 0, 0)), b = moonAngle(at(date, 1, 0)), quarter = Math.floor(b / 90), angle = moonAngle(at(date, 0, 21));
  const exact = quarter !== Math.floor(a / 90);
  return { name: exact ? EXACT[quarter] : BETWEEN[quarter], exact, angle, lit: Math.round((1 - Math.cos((angle * Math.PI) / 180)) * 50) };
}
// The next new or full moon after a date.
export function nextMoon(date) {
  for (let i = 1; i < 20; i++) {
    const d = at(date, i, 12), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'), { name } = moonOn(day);
    if (name === 'New moon' || name === 'Full moon') return { date: day, name };
  }
  return null;
}
// The lit part as an SVG path in a circle of radius 1, seen from the northern half of the world.
export function moonPath(angle) {
  const side = angle < 180 ? 1 : 0, bulge = Math.cos((angle * Math.PI) / 180);
  return `M0-1A1 1 0 0 ${side} 0 1A${Math.abs(bulge).toFixed(3)} 1 0 0 ${(bulge > 0) === (side === 1) ? 0 : 1} 0-1Z`;
}
