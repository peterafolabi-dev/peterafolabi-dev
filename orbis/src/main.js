import '@fontsource/young-serif';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './style.css';
import { geoMercator, geoOrthographic, geoPath, geoCircle, geoInterpolate, geoGraticule10, geoContains, geoDistance } from 'd3-geo';
import { startWall } from './wall.js';
import { CITIES, simple, countries, dist, ruler, ocean, R } from './geo.js';
import { declinationDeg, dateLabel, dayHours, fmtHM } from './astro.js';
import { initExtras } from './extras.js';
const $ = s => document.querySelector(s), INK = '#0d2b45', SEA = '#8fd6ea', RED = '#f0432a';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, n0 = n => Math.round(n).toLocaleString('en-US');
startWall();

function fit(cv, ratio) { const w = cv.parentElement.clientWidth, h = Math.round(w * ratio), d = Math.min(devicePixelRatio || 1, 2); cv.style.height = h + 'px'; cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = g.lineCap = 'round'; return { g, w, h }; }
function land(g, proj, lw = .7) { const p = geoPath(proj, g); for (const { f, tint } of simple) { g.beginPath(); p(f); g.fillStyle = tint; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); } }
function globe(g, proj, r, cx, cy) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = SEA; g.fill(); g.beginPath(); geoPath(proj, g)(geoGraticule10()); g.strokeStyle = 'rgb(13 43 69 / .16)'; g.lineWidth = 1; g.stroke(); land(g, proj); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
const options = (el, v) => { el.innerHTML = CITIES.map(c => `<option>${c.name}</option>`).join(''); el.value = v; };
const city = n => CITIES.find(c => c.name === n);
const seen = (el, f) => new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); f(); } }), { threshold: .3 }).observe(el);

/* ------------------------------------------------------------ dig */
const LAY = [[0, 35, 'Crust', '#8a5a34', 'Rock. The deepest hole people have ever drilled stopped at 12 km.'], [35, 2890, 'Mantle', '#e2572b', 'Solid rock that still flows, slower than your nails grow.'], [2890, 5150, 'Outer core', '#ffb02e', 'Liquid iron. Its movement makes the Earth’s magnetic field.'], [5150, 6371, 'Inner core', '#fff3c4', 'Solid iron. The pressure is so high that it cannot melt.']];
const HEAT = [[0, 27], [35, 600], [660, 1600], [2890, 3700], [5150, 5200], [6371, 5400]];
const heat = d => { for (let i = 1; i < HEAT.length; i++) if (d <= HEAT[i][0]) { const [a, x] = HEAT[i - 1], [b, y] = HEAT[i]; return x + (y - x) * (d - a) / (b - a); } return 5400; };
const dig = { p: 0, out: 0, run: 0, from: city('Minna') };
function where(at) {
  const inn = countries.find(c => geoContains(c.f, at)); if (inn) return `You come out in ${inn.name}, on dry land. Not many places can say that.`;
  let best = 1e9, who; for (const c of countries) for (const p of c.polys) for (let i = 0; i < p[0].length; i += 2) { const d = geoDistance(at, p[0][i]); if (d < best) { best = d; who = c.name; } }
  return `You come out in ${ocean(at)}. The nearest land ${who === 'New Zealand' && at[1] > -20 ? 'is Tokelau, three small atolls' : `belongs to ${who}`}, about ${n0(Math.round(best * R / 10) * 10)} km away. Bring a boat.`;
}
function drawDig() {
  const { g, w, h } = fit($('#digc'), 1), c = w / 2, r = w * .43, far = [dig.from.at[0] > 0 ? dig.from.at[0] - 180 : dig.from.at[0] + 180, -dig.from.at[1]];
  const km = dig.p * R * 2, y = c - r + dig.p * 2 * r;
  g.save(); g.globalAlpha = 1 - dig.out;
  [[1, LAY[0][3]], [.965, LAY[1][3]], [(R - 2890) / R, LAY[2][3]], [(R - 5150) / R, LAY[3][3]]].forEach(([k, col]) => { g.beginPath(); g.arc(c, c, r * k, 0, 7); g.fillStyle = col; g.fill(); });
  g.beginPath(); g.arc(c, c, r, 0, 7); g.strokeStyle = SEA; g.lineWidth = 5; g.stroke();
  g.strokeStyle = INK; g.lineWidth = w * .03; g.beginPath(); g.moveTo(c, c - r - 4); g.lineTo(c, y); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(c, y, w * .021, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  g.font = `700 ${Math.max(15, w * .032)}px "Atkinson Hyperlegible Next Variable", sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(dig.from.name, c, c - r - w * .025); g.fillText('?', c, c + r + w * .05);
  g.restore();
  if (dig.out > 0) { g.globalAlpha = dig.out; const pr = geoOrthographic().rotate([-far[0], -far[1]]).scale(r).translate([c, c]).clipAngle(90); globe(g, pr, r, c, c); g.fillStyle = RED; g.beginPath(); g.arc(c, c, w * .02, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; }
  $('#km').textContent = n0(km) + ' km';
  const d = Math.min(km, 2 * R - km), L = LAY.find(l => d <= l[1]) || LAY[3];
  if (dig.p === 1) { if (dig.told !== dig.from.name) { dig.told = dig.from.name; $('#digtxt').textContent = where(far); } }
  else { dig.told = ''; $('#digtxt').textContent = dig.p === 0 ? 'It is 12,742 km to the other side.' : `${L[2]}, about ${n0(Math.round(heat(d) / 50) * 50)} °C. ${L[4]}`; }
  $('#digbtn').textContent = dig.p === 1 ? 'Fill the hole' : dig.run ? 'Stop' : dig.p ? 'Keep digging' : 'Start digging';
}
options($('#digcity'), 'Minna');
const resetDig = () => { dig.run = 0; dig.p = 0; dig.out = 0; drawDig(); };
$('#digcity').onchange = e => { dig.from = city(e.target.value); resetDig(); };
$('#digbtn').onclick = () => {
  if (dig.p === 1) return resetDig(); if (dig.run) { dig.run = 0; return drawDig(); }
  if (reduce) { dig.p = dig.out = 1; return drawDig(); }
  const k = dig.run = performance.now(); let last = k;
  (function f(now) { if (dig.run !== k) return; const dt = Math.min(50, Math.max(0, now - last)); last = now; if (dig.p < 1) dig.p = Math.min(1, dig.p + dt / 11000 * (.35 + 2.2 * Math.min(dig.p, 1 - dig.p) + (dig.p > .9 ? .5 : 0))); else dig.out = Math.min(1, dig.out + dt / 700); drawDig(); if (dig.p === 1 && dig.out === 1) { dig.run = 0; drawDig(); } else requestAnimationFrame(f); })(k);
};

/* ------------------------------------------------------------ fly */
options($('#fa'), 'Lagos'); options($('#fb'), 'Los Angeles'); let flyT = 0, flyRun = 0;
function drawFly(t = 1) {
  const A = city($('#fa').value).at, B = city($('#fb').value).at, same = A === B, mid = geoInterpolate(A, B)(.5), arc = { type: 'LineString', coordinates: Array.from({ length: 61 }, (_, i) => geoInterpolate(A, B)(i / 60 * t)) };
  const m = fit($('#fmap'), .72), pm = geoMercator().rotate([Math.abs(A[0] - B[0]) > 180 ? 180 : 0, 0]).scale(m.w / 6.28).translate([m.w / 2, m.h * .62]).clipExtent([[0, 0], [m.w, m.h]]);
  m.g.fillStyle = SEA; m.g.fillRect(0, 0, m.w, m.h); land(m.g, pm, .5);
  const a = pm(A), b = pm(B); m.g.setLineDash([9, 7]); m.g.strokeStyle = INK; m.g.lineWidth = 3; m.g.beginPath(); m.g.moveTo(...a); m.g.lineTo(...b); m.g.stroke(); m.g.setLineDash([]);
  const gl = fit($('#fglobe'), .72), r = gl.h * .47, po = geoOrthographic().rotate([-mid[0], -mid[1]]).scale(r).translate([gl.w / 2, gl.h / 2]).clipAngle(90); globe(gl.g, po, r, gl.w / 2, gl.h / 2);
  const rl = { type: 'LineString', coordinates: Array.from({ length: 80 }, (_, i) => pm.invert([a[0] + (b[0] - a[0]) * i / 79, a[1] + (b[1] - a[1]) * i / 79])) };
  gl.g.setLineDash([9, 7]); gl.g.strokeStyle = INK; gl.g.lineWidth = 3; gl.g.beginPath(); geoPath(po, gl.g)(rl); gl.g.stroke(); gl.g.setLineDash([]);
  for (const [g, p] of [[m.g, pm], [gl.g, po]]) { g.strokeStyle = RED; g.lineWidth = 5; g.beginPath(); geoPath(p, g)(arc); g.stroke(); for (const q of [A, B]) { const [x, y] = p(q); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } }
  const s = dist(A, B), long = ruler(A, [B[0] + (B[0] - A[0] > 180 ? -360 : B[0] - A[0] < -180 ? 360 : 0), B[1]]), extra = long - s;
  $('#fres').innerHTML = same ? 'You are already there.' : `<b class="cur">${n0(s)} km</b> on the curved road.<br><b class="rul">${n0(long)} km</b> on the ruler line. ${extra < 20 ? 'Here they are almost the same.' : `That is ${n0(extra)} km for nothing.`}`;
}
function flyNow() { const k = ++flyRun; if (reduce) return drawFly(); const t0 = performance.now(); (function f(now) { if (k !== flyRun) return; flyT = Math.min(1, Math.max(0, (now - t0) / 1800)); drawFly(Math.max(.02, 1 - (1 - flyT) ** 2)); if (flyT < 1) requestAnimationFrame(f); })(t0); }
$('#fa').onchange = $('#fb').onchange = flyNow; seen($('#fly'), flyNow);

/* ------------------------------------------------------------ night */
const sun = { day: 1 }; let mins = 0, live = true, extras;
const LIGHT = ['Minna', 'London', 'Reykjavik', 'Tokyo', 'Sydney', 'Auckland'];
function drawNight() {
  const phone = innerWidth < 700, { g, w, h } = fit($('#nmap'), phone ? .78 : .5), p = geoMercator().scale(w / 6.28).translate([w / 2, h * (phone ? .6 : .66)]).clipExtent([[0, 0], [w, h]]);
  g.fillStyle = SEA; g.fillRect(0, 0, w, h); land(g, p, .5);
  const lon = 180 - mins / 4, dec = declinationDeg(sun.day), anti = [((lon + 180 + 540) % 360) - 180, -dec];
  for (const [r, a] of [[90, .34], [84, .2], [78, .22]]) { g.beginPath(); geoPath(p, g)(geoCircle().center(anti).radius(r)()); g.fillStyle = `rgb(8 18 48 / ${a + .06})`; g.fill(); }
  const s = p([((lon + 540) % 360) - 180, dec]); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(...s, w * .016 + 4, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  g.font = `600 ${phone ? 13 : 16}px "Atkinson Hyperlegible Next Variable", sans-serif`;
  LIGHT.filter(n => !phone || n !== 'Auckland').forEach(n => { const at = city(n).at, q = p(at), dark = geoDistance(at, anti) < Math.PI / 2; g.fillStyle = dark ? '#fff' : INK; g.beginPath(); g.arc(...q, 4, 0, 7); g.fill(); g.textAlign = q[0] > w * .88 ? 'right' : 'left'; g.fillText(n, q[0] + (q[0] > w * .88 ? -9 : 9), q[1] + 5); });
  $('#dv').textContent = dateLabel(sun.day); const L = (mins + 60) % 1440; $('#tv').textContent = `${String(L / 60 | 0).padStart(2, '0')}:${String(Math.floor(L % 60)).padStart(2, '0')} in Lagos`;
  $('#light').innerHTML = LIGHT.map(n => { const hrs = dayHours(city(n).at[1], dec), dark = geoDistance(city(n).at, anti) < Math.PI / 2; return `<p><b>${n}</b><i style="--w:${hrs / 24 * 100}%"></i><span>${fmtHM(hrs)} of light, ${dark ? 'dark now' : 'sun is up'}</span></p>`; }).join('');
}
function toNow() { live = true; const d = new Date(); sun.day = Math.ceil((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5); if (sun.day > 365) sun.day = 365; mins = d.getUTCHours() * 60 + d.getUTCMinutes(); $('#day').value = sun.day; $('#hour').value = (mins + 60) % 1440; drawNight(); extras?.onSun(); }
$('#day').oninput = e => { live = false; sun.day = +e.target.value; drawNight(); extras.onSun(); };
$('#hour').oninput = e => { live = false; mins = (+e.target.value + 1380) % 1440; drawNight(); };
$('#now').onclick = toNow; toNow(); setInterval(() => live && toNow(), 60000);

/* ------------------------------------------------------------ the book */
extras = initExtras({ sunState: sun });
const bars = (id, data) => { const max = Math.max(...data.map(d => d[1])); $(id).innerHTML = data.map(([n, v]) => `<div class="bar"><span>${n}</span><i style="--w:${(v / max * 100).toFixed(1)}%"></i><b>${v}</b></div>`).join(''); };
bars('#continents', [['Asia', 44.6], ['Africa', 30.4], ['North America', 24.7], ['South America', 17.8], ['Antarctica', 14.2], ['Europe', 10.2], ['Oceania', 8.5]]);
bars('#oceans', [['Pacific', 165.2], ['Atlantic', 106.5], ['Indian', 70.6], ['Southern', 20.3], ['Arctic', 14.1]]);
const utc = () => { $('#utc').textContent = new Date().toISOString().slice(11, 16); }; utc(); setInterval(utc, 1000);
{
  const SYN = 29.530588853, age = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % SYN + SYN) % SYN, frac = (1 - Math.cos(2 * Math.PI * age / SYN)) / 2;
  $('#mname').textContent = [[1.85, 'New Moon'], [5.54, 'Waxing Crescent'], [9.23, 'First Quarter'], [12.92, 'Waxing Gibbous'], [16.61, 'Full Moon'], [20.3, 'Waning Gibbous'], [23.99, 'Last Quarter'], [27.68, 'Waning Crescent'], [30, 'New Moon']].find(n => age < n[0])[1];
  $('#mtxt').textContent = `${Math.round(frac * 100)}% of it is lit, ${age.toFixed(1)} days into the lunar month`;
  const g = $('#phase').getContext('2d'), r = 74, c = 80, k = Math.cos(2 * Math.PI * age / SYN), s = age < SYN / 2 ? 1 : -1; g.fillStyle = INK; g.beginPath(); g.arc(c, c, r + 3, 0, 7); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath();
  for (let a = -90; a <= 90; a += 3) { const t = a * Math.PI / 180; g.lineTo(c + s * r * Math.cos(t), c + r * Math.sin(t)); } for (let a = 90; a >= -90; a -= 3) { const t = a * Math.PI / 180; g.lineTo(c + s * k * r * Math.cos(t), c + r * Math.sin(t)); } g.fill();
}
const openHash = () => { const d = document.getElementById(location.hash.slice(1)); if (d?.matches('details')) d.open = true; }; addEventListener('hashchange', openHash); openHash();
drawDig(); let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; drawDig(); drawFly(); drawNight(); } });
document.fonts.ready.then(() => { drawDig(); drawNight(); });
