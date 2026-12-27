/* The wall map you can pull apart. */
import { countries, byName, lift, put, mx, my, unx, uny, stretch, AFRICA } from './geo.js';
import { geoContains } from 'd3-geo';
const $ = s => document.querySelector(s), INK = '#0d2b45', SEA = '#8fd6ea';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const n0 = n => Math.round(n).toLocaleString('en-US'), x1 = r => r >= 10 ? Math.round(r) : r.toFixed(1);
const cv = $('#wallmap'), g = cv.getContext('2d'), base = document.createElement('canvas'), b = base.getContext('2d');
let W, H, S, ox, oy, dpr, pieces = [], active = null, hot = null, dirty = true;
const X = lon => mx(lon) * S + ox, Y = lat => my(lat) * S + oy;
const phone = () => innerWidth < 860;
const paths = new Map();

function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = base.width = W * dpr; cv.height = base.height = H * dpr;
  const top = my(83.7), bot = my(-57);
  if (phone()) { S = H / (top < bot ? bot - top : 1); ox = ox === undefined || S !== layout.S ? W / 2 - mx(4) * S : ox; oy = -top * S; }
  else { S = Math.max(W, H / (bot - top)); ox = (W - S) / 2; oy = Math.min(0, -top * S * 1); if (S * (bot - top) < H) oy = -top * S; }
  layout.S = S; paint();
}
/* a ring that crosses the date line is drawn in one piece, then again one world to the left */
function trace(p, polys) {
  for (const poly of polys) for (const r of poly) {
    let last = r[0][0], max = -999; const u = r.map(([lo, la]) => { while (lo - last > 180) lo -= 360; while (lo - last < -180) lo += 360; last = lo; max = Math.max(max, lo); return [lo, la]; });
    const min = Math.min(...u.map(q => q[0]));
    for (const off of [0, ...(max > 180 ? [-360] : []), ...(min < -180 ? [360] : [])]) { u.forEach(([lo, la], i) => i ? p.lineTo(X(lo + off), Y(la)) : p.moveTo(X(lo + off), Y(la))); p.closePath(); }
  }
}
function paint() {
  b.setTransform(dpr, 0, 0, dpr, 0, 0); b.fillStyle = SEA; b.fillRect(0, 0, W, H);
  b.strokeStyle = 'rgb(13 43 69 / .13)'; b.lineWidth = 1; b.beginPath();
  for (let l = -180; l <= 180; l += 30) { b.moveTo(X(l), 0); b.lineTo(X(l), H); } for (let a = -60; a <= 80; a += 20) { b.moveTo(0, Y(a)); b.lineTo(W, Y(a)); } b.stroke();
  b.setLineDash([7, 6]); b.strokeStyle = 'rgb(13 43 69 / .45)'; b.beginPath(); b.moveTo(0, Y(0)); b.lineTo(W, Y(0)); b.stroke(); b.setLineDash([]);
  b.lineJoin = 'round';
  for (const c of countries) { if (c.name === 'Antarctica') continue; const p = new Path2D(); trace(p, c.polys); paths.set(c, p); const out = pieces.some(q => q.c === c); b.fillStyle = out ? '#6fc0d8' : c.tint; b.fill(p); b.strokeStyle = INK; b.lineWidth = out ? .5 : .75; b.stroke(p); }
  b.fillStyle = INK; b.textAlign = 'center'; b.textBaseline = 'middle';
  const boxes = [];
  for (const c of [...countries].sort((p, q) => q.area - p.area)) {
    const mid = lift(c).mid, s = Math.sqrt(c.area * stretch(mid[1])) / 40075 * S * .86, fs = Math.min(17, s / (c.name.length * .52)); if (fs < 9 || pieces.some(q => q.c === c) || c.name === 'Antarctica') continue;
    const x = X(mid[0]), y = Y(mid[1]), hw = c.name.length * fs * .27; if (boxes.some(k => Math.abs(k[0] - x) < k[2] + hw && Math.abs(k[1] - y) < k[3] + fs * .6)) continue; boxes.push([x, y, hw, fs * .6]);
    b.font = `600 ${fs}px "Atkinson Hyperlegible Next Variable", sans-serif`; b.fillText(c.name, x, y);
  }
  b.font = `italic 400 ${Math.max(14, S * .0125)}px "Young Serif", serif`; b.fillStyle = 'rgb(13 43 69 / .6)';
  [['Atlantic Ocean', -36, 25], ['Indian Ocean', 78, -22], ['Pacific Ocean', -145, 12], ['Pacific Ocean', 164, 20]].forEach(([t, lo, la]) => b.fillText(t, X(lo), Y(la)));
  dirty = true;
}
function draw() {
  dirty = false; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = 'round';
  if (hot && !active?.held) { g.strokeStyle = '#f0432a'; g.lineWidth = 3; g.stroke(paths.get(hot)); }
  for (const p of pieces) {
    const path = p.path = new Path2D(); let last = 0;
    put(lift(p.c).rings, p.at, (lo, la, first) => { if (first) { last = lo; path.moveTo(X(lo), Y(la)); return; } while (lo - last > 180) lo -= 360; while (lo - last < -180) lo += 360; last = lo; path.lineTo(X(lo), Y(la)); });
    const on = p === active;
    g.save(); g.translate(p.held ? 7 : 4, p.held ? 9 : 5); g.fillStyle = 'rgb(13 43 69 / .28)'; g.fill(path); g.restore();
    g.fillStyle = p.c.tint; g.fill(path); g.strokeStyle = on ? '#f0432a' : INK; g.lineWidth = on ? 3.5 : 2; g.stroke(path);
    g.font = '700 17px "Atkinson Hyperlegible Next Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = p.c.tint; g.strokeText(p.c.name, X(p.at[0]), Y(p.at[1])); g.fillStyle = INK; g.fillText(p.c.name, X(p.at[0]), Y(p.at[1]));
  }
}
function tell() {
  const p = active; if (!p) return; const c = p.c, at = [((p.at[0] + 540) % 360) - 180, p.at[1]];
  const under = countries.find(k => k !== c && geoContains(k.f, at)); let t = `${c.name} is ${n0(c.area)} km². `;
  if (under) {
    const r = c.area / under.area;
    t += r >= 1 ? `That is ${x1(r)} times ${under.name}.` : `${under.name} is ${x1(1 / r)} times bigger.`;
    if (under.cont === 'Africa' && c.cont !== 'Africa' && c.area < AFRICA) t += ` All of Africa could hold it ${x1(AFRICA / c.area)} times.`;
  } else { const s = stretch(lift(c).mid[1]); t += s > 1.25 ? `A wall map draws it about ${x1(s)} times too big.` : 'It sits near the equator, so wall maps make it look small beside the north.'; }
  $('#fact').textContent = t; $('#reset').hidden = false;
}
const clampLat = v => Math.max(-54, Math.min(80, v));
function pick(c) { let p = pieces.find(q => q.c === c); if (!p) { p = { c, at: [...lift(c).mid] }; pieces.push(p); paint(); } else { pieces.push(pieces.splice(pieces.indexOf(p), 1)[0]); } active = p; dirty = true; return p; }
let anim = 0;
function glide(p, to, ms = 2200) { const k = ++anim, from = [...p.at], t0 = performance.now(); if (reduce) { p.at = to; dirty = true; tell(); return; } (function f(now) { if (k !== anim) return; const u = Math.min(1, Math.max(0, (now - t0) / ms)), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; p.at = [from[0] + (to[0] - from[0]) * e, uny(my(from[1]) + (my(to[1]) - my(from[1])) * e)]; dirty = true; u < 1 ? requestAnimationFrame(f) : tell(); })(t0); }
const spots = { Greenland: [20, 3], Nigeria: [10.4, 51], Russia: [22, 2], 'DR Congo': [15, 50], 'United Kingdom': [46.7, -19.4], Brazil: [15, 53], India: [15, 52], Madagascar: [-2, 53] };
export function send(name) { const c = byName(name); if (!c) return false; pieces = []; const p = pick(c); paint(); glide(p, spots[name] || (Math.abs(lift(c).mid[1]) > 30 ? [21, 3] : [12, 51])); return true; }

function hit(x, y) { const q = [...pieces].reverse().find(p => p.path && g.isPointInPath(p.path, x * dpr, y * dpr)); if (q) return q.c; const px = x * dpr, py = y * dpr; b.setTransform(dpr, 0, 0, dpr, 0, 0); return countries.find(c => c.name !== 'Antarctica' && !pieces.some(p => p.c === c) && b.isPointInPath(paths.get(c), px, py)) || null; }
let hold = null;
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  const [x, y] = pos(e), c = hit(x, y); cv.setPointerCapture(e.pointerId); anim++;
  if (c) { const p = pick(c); p.held = true; hold = { p, dx: X(p.at[0]) - x, dy: Y(p.at[1]) - y }; } else hold = { pan: true, x, sy: e.clientY, ox };
});
cv.addEventListener('pointermove', e => {
  const [x, y] = pos(e);
  if (!hold) { if (e.pointerType === 'mouse') { const c = hit(x, y); if (c !== hot) { hot = pieces.some(p => p.c === c) ? null : c; cv.style.cursor = c ? 'grab' : ''; dirty = true; } } return; }
  if (hold.pan) { if (e.pointerType !== 'mouse') { scrollBy(0, hold.sy - e.clientY); hold.sy = e.clientY; } if (phone()) { ox = Math.min(0, Math.max(W - S, hold.ox + x - hold.x)); paint(); } return; }
  cv.style.cursor = 'grabbing'; hold.p.at = [unx((x + hold.dx - ox) / S), clampLat(uny((y + hold.dy - oy) / S))]; dirty = true; tell();
});
const drop = () => { if (hold?.p) { hold.p.held = false; tell(); } hold = null; cv.style.cursor = ''; dirty = true; };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key]; if (!d || !active) return; e.preventDefault(); anim++; active.at = [active.at[0] + d[0], clampLat(active.at[1] + d[1])]; dirty = true; tell(); });

export function startWall() {
  $('#quick').innerHTML = ['Greenland', 'Nigeria', 'Russia', 'DR Congo', 'United Kingdom', 'Brazil'].map(n => `<button data-n="${n}">${n}</button>`).join('');
  $('#quick').onclick = e => { const k = e.target.closest('[data-n]'); if (k) send(k.dataset.n); };
  $('#names').innerHTML = countries.map(c => c.name).filter(n => n !== 'Antarctica').sort().map(n => `<option value="${n}">`).join('');
  $('#find').oninput = e => { const v = e.target.value.toLowerCase(), c = countries.find(k => k.name.toLowerCase() === v); if (c && send(c.name)) { e.target.value = ''; e.target.blur(); } };
  $('#reset').onclick = () => { pieces = []; active = null; anim++; paint(); $('#reset').hidden = true; $('#fact').textContent = 'Pick up any country and drag it. It changes to its true size as it moves.'; };
  layout(); let rw = innerWidth; new ResizeObserver(() => { if (cv.clientWidth !== W || Math.abs(cv.clientHeight - H) > 90 || rw !== innerWidth) { rw = innerWidth; layout(); } }).observe(cv);
  document.fonts.ready.then(paint);
  (function loop() { if (dirty && scrollY < innerHeight * 1.2) draw(); requestAnimationFrame(loop); })();
  setTimeout(() => { if (!pieces.length && !hold) send('Greenland'); }, 1400);
}
