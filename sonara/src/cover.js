/* Adire: Yoruba indigo cloth where the pattern is the part the dye could not reach.
   A rhythm's cloth is its own beat: each ring is one drum, read clockwise, and a big dot is a hit. */
import { RHYTHMS } from './rhythms.js';
const C = { d: '#141d56', i: '#22318a', m: '#5a74cf', p: '#e4eafb', k: '#ff7a2f' };
const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;
const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; };
const f = n => n.toFixed(1), T = Math.PI * 2;
const blob = (x, y, r, R) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r * (.86 + R() * .28))} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r * (.86 + R() * .28))} 0 1 0 ${f(-r * 2)} 0`;
/* seven hand-drawn-looking motifs on a 100 x 100 square */
const M = [
  R => { let d = ''; for (const [r, n, s] of [[40, 22, 3.1], [29, 16, 2.8], [18, 10, 2.6]]) for (let i = 0; i < n; i++) d += blob(50 + r * Math.cos(i / n * T), 50 + r * Math.sin(i / n * T), s * (.8 + R() * .4), R); return d + blob(50, 50, 7, R); },
  R => { let d = ''; for (let k = 0; k < 8; k++) { const a = k / 8 * T; for (let j = 0; j < 9; j++) { const u = j / 8, w = 9 * Math.sin(u * Math.PI); for (const s of [-1, 1]) d += blob(50 + Math.cos(a) * (9 + u * 36) - Math.sin(a) * w * s, 50 + Math.sin(a) * (9 + u * 36) + Math.cos(a) * w * s, 1.7, R); } } return d + blob(50, 50, 5, R); },
  R => { let d = ''; for (let i = 0; i < 74; i++) { const a = i * .33, r = 4 + i * .55; d += blob(50 + r * Math.cos(a), 50 + r * Math.sin(a), 1.5 + i * .02, R); } return d; },
  R => { let d = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2 === 0) d += `M${f(9 + x * 17 + R())} ${f(9 + y * 17 + R())}h${f(13 + R())}l${f(R() - .5)} ${f(13 + R())}h${f(-13 - R())}z`; else d += blob(16 + x * 17, 16 + y * 17, 3, R); return d; },
  R => { let d = ''; for (let i = 0; i < 9; i++) { const y = 8 + i * 10.5; d += `M7 ${f(y + R())}`; for (let x = 7; x <= 93; x += 8.6) d += `L${f(x + 4.3)} ${f(y - 5 + R())}L${f(x + 8.6)} ${f(y + R())}`; for (let x = 93; x >= 7; x -= 8.6) d += `L${f(x - 4.3)} ${f(y - 1.6 + R())}L${f(x - 8.6)} ${f(y + 3.4 + R())}`; d += 'z'; } return d; },
  R => { let d = ''; for (let k = 0; k < 24; k++) { const a = k / 24 * T, w = k % 2 ? .05 : .08, r1 = 14, r2 = k % 2 ? 34 : 45; d += `M${f(50 + r1 * Math.cos(a - w))} ${f(50 + r1 * Math.sin(a - w))}L${f(50 + r2 * Math.cos(a + (R() - .5) * .04))} ${f(50 + r2 * Math.sin(a))}L${f(50 + r1 * Math.cos(a + w))} ${f(50 + r1 * Math.sin(a + w))}z`; } return d + blob(50, 50, 8, R); },
  R => { let d = ''; const fish = (x, y, s) => { d += `M${f(x - 17 * s)} ${f(y)}Q${f(x)} ${f(y - 14)} ${f(x + 15 * s)} ${f(y)}L${f(x + 24 * s)} ${f(y - 8 + R())}L${f(x + 22 * s)} ${f(y + 8)}L${f(x + 15 * s)} ${f(y)}Q${f(x)} ${f(y + 14)} ${f(x - 17 * s)} ${f(y)}z`; }; fish(30, 20, 1); fish(68, 50, -1); fish(30, 80, 1); for (const [x, y] of [[76, 16], [88, 24], [14, 46], [26, 54], [76, 78], [88, 86]]) d += blob(x, y, 3, R); return d; },
];
const edge = R => { let d = ''; for (let i = 0; i < 17; i++) { const q = 2 + i * 6; for (const [x, y] of [[q, 1.6], [q, 98.4], [1.6, q], [98.4, q]]) d += blob(x, y, .95, R); } return d; };
const LOOK = [[C.i, C.p], [C.d, C.m], [C.m, C.d], [C.i, C.m], [C.d, C.p]];
export function tile(seed, look = seed % 5) { const R = rng(seed + 11), [bg, fg] = LOOK[look % 5]; return `<rect width="100" height="100" fill="${bg}"/><path fill="${fg}" d="${M[seed % M.length](R)}${edge(R)}"/>`; }
export const tileSvg = (seed, look, cls = '') => `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true">${tile(seed, look)}</svg>`;

const RINGS = ['kick', 'snare', 'clap', 'hat', 'conga', 'bell', 'shaker'];
const cache = {};
export function cover(id) {
  if (cache[id]) return cache[id];
  const r = RHYTHMS.find(x => x.id === id), h = hash(id), [bg, fg] = LOOK[[0, 4, 2, 0, 4][h % 5]]; if (!r) return (cache[id] = tileSvg(h, 0));
  const R = rng(h); let d = '', rad = 43; const used = RINGS.filter(k => /x/i.test(r.drums[k] || '')), gap = Math.min(8.5, 38 / used.length);
  used.forEach(k => { const s = (r.drums[k] || '').replace(/\s/g, ''); for (let i = 0; i < r.len; i++) { const a = i / r.len * T - T / 4, c = s[i], big = Math.min(gap * .46, rad * Math.PI / r.len * .92); d += blob(50 + rad * Math.cos(a), 50 + rad * Math.sin(a), c === 'X' ? big * 1.12 : c === 'x' ? big : .75, R); } rad -= gap; });
  return (cache[id] = `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/><path fill="${fg}" d="${d}${edge(R)}"/></svg>`);
}
