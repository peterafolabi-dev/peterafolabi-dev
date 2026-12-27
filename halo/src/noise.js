/* The city. Every sound is made here with Web Audio (no recordings), and the same beats that make the
   sound also move the letters on the wall, so what you see is what you hear.
   How much gets through depends on the headphones: see cut(). */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* band: 0 low rumble, 1 voices and engines, 2 hiss and bells */
export const PLACES = [
  { id: 'park', name: 'Park', bg: '#ff4b2b', word: '#3b0a5c', ink: '#21052f', rows: [
    { w: 'PEEEN', band: 1, every: [0, .28, 2.6, 3.9], loop: 5.2, s: 'horn' }, { w: 'VRRRRR', band: 0, hum: 9, s: 'engine' },
    { w: 'OSHODI', band: 1, every: [.4, .85, 1.3, 2.4, 2.85], loop: 3.6, s: 'shout' }, { w: 'GBAM', band: 2, every: [1.7, 4.4], loop: 6.1, s: 'door' }] },
  { id: 'gen', name: 'Generator', bg: '#00a862', word: '#eaff6b', ink: '#04251a', rows: [
    { w: 'KPAKPAKPA', band: 1, hum: 11, s: 'putt' }, { w: 'GRRRRR', band: 0, hum: 6, s: 'engine' },
    { w: 'TATATATA', band: 2, hum: 14, s: 'rattle' }, { w: 'HMMMM', band: 0, hum: 2, s: 'mains' }] },
  { id: 'rain', name: 'Rain', bg: '#2346ff', word: '#b9e0ff', ink: '#ffffff', rows: [
    { w: 'SHAAAAA', band: 2, hum: 3, s: 'rain' }, { w: 'TOTOTOTO', band: 2, hum: 13, s: 'drops' },
    { w: 'GBRRRUM', band: 0, every: [1.2], loop: 6.4, s: 'thunder' }, { w: 'KPOKPO', band: 1, every: [0, .3, .75, 1.1, 1.9], loop: 2.4, s: 'drip' }] },
  { id: 'market', name: 'Market', bg: '#ff8fc7', word: '#a80b3c', ink: '#3a0018', rows: [
    { w: 'KONGKONG', band: 2, every: [0, .22, .66, .88, 1.32], loop: 1.76, s: 'bell' }, { w: 'WAAAAA', band: 1, hum: 2.2, s: 'crowd' },
    { w: 'GRRRRR', band: 0, hum: 8, s: 'engine' }, { w: 'CUSTOMER', band: 1, every: [.5, .8, 2.3, 2.6], loop: 3.4, s: 'shout' }] },
];
const OPEN = [0, 0, 0];
/* decibels taken away in each band. Concept targets, shaped by how these designs really behave:
   ANC is best at low rumble, plain closed cups are best at hiss, open-back blocks almost nothing. */
export function cut(p) {
  if (!p || !['Headphones', 'Earbuds'].includes(p.cat)) return null;
  const t = p.tier === 2 ? 4 : 0;
  if (p.kind === 'studio') return [1, 2, 5];
  if (p.tags.includes('anc')) return p.cat === 'Earbuds' ? [22 + t, 19 + t, 27 + t] : [25 + t, 21 + t, 29 + t];
  if (p.kind === 'sport') return [3, 8, 15];
  return p.cat === 'Earbuds' ? [6, 14, 23] : [5, 13, 24];
}
export const seen = db => Math.pow(10, -db / 20 * .62);      // how big a letter stays
export const heard = c => Math.round(100 * c.reduce((s, d) => s + Math.pow(10, -d / 20), 0) / 3);

let ctx, out, bands, bus, playing = false, place = PLACES[0], filt = OPEN, live = [], timers = [], buf;
const LIN = d => Math.pow(10, -d / 20);
function boot() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  out = ctx.createGain(); out.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 8;
  out.connect(comp); comp.connect(ctx.destination);
  const f = (type, freq, node) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; b.connect(node); return b; };
  const g = [0, 1, 2].map(() => { const n = ctx.createGain(); n.connect(out); return n; });
  bus = ctx.createGain();
  bus.connect(f('lowpass', 260, g[0])); bus.connect(f('highpass', 260, f('lowpass', 2400, g[1]))); bus.connect(f('highpass', 2400, g[2]));
  bands = g;
  buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const nz = (type, freq, q = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); s.start(0, Math.random()); return [s, f]; };
const gain = v => { const g = ctx.createGain(); g.gain.value = v; g.connect(bus); return g; };
const lfo = (rate, depth, param, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); live.push(o); };
const osc = (type, freq, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(to); o.start(); live.push(o); return o; };
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const LOOPS = {
  engine() { const g = gain(.32), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 190; lp.connect(g); osc('sawtooth', 47, lp); osc('sawtooth', 70.8, lp); lfo(9, .12, g.gain); },
  mains() { const g = gain(.22); osc('sine', 50, g); osc('sine', 100, g); },
  putt() { const [s, f] = nz('bandpass', 620, 1.2), g = gain(.35); f.connect(g); lfo(11, .35, g.gain, 'square'); live.push(s); },
  rattle() { const [s, f] = nz('highpass', 4200), g = gain(.05); f.connect(g); lfo(14, .05, g.gain, 'sawtooth'); live.push(s); },
  rain() { const [s, f] = nz('highpass', 1800), g = gain(.2); f.connect(g); lfo(.4, .05, g.gain); live.push(s); },
  drops() { const [s, f] = nz('bandpass', 3400, 6), g = gain(.3); f.connect(g); lfo(13, .3, g.gain, 'square'); live.push(s); },
  crowd() { [420, 760, 1250].forEach((fr, i) => { const [s, f] = nz('bandpass', fr, 5), g = gain(.4); f.connect(g); lfo(2.2 + i * .9, .28, g.gain); lfo(.7 + i * .3, .12, g.gain); live.push(s); }); },
};
const HITS = {
  horn(t, n) { const g = gain(0); env(g, t, .012, .3, n > 1 ? .9 : .16); [415, 523].forEach(fr => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(g); o.start(t); o.stop(t + 1.2); }); },
  shout(t, n) { const g = gain(0), f = ctx.createBiquadFilter(), o = ctx.createOscillator(); env(g, t, .03, .7, .24); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(520, t); f.frequency.linearRampToValueAtTime(980, t + .1); f.frequency.linearRampToValueAtTime(600, t + .25); o.type = 'sawtooth'; o.frequency.setValueAtTime(190 + n % 3 * 22, t); o.frequency.linearRampToValueAtTime(150, t + .27); o.connect(f); f.connect(g); o.start(t); o.stop(t + .35); },
  door(t) { const g = gain(0), [s, f] = nz('bandpass', 1400, .6); env(g, t, .003, .8, .18); f.connect(g); s.stop(t + .3); HITS.thud(t, 90, .7, .2); },
  thud(t, fr, v, d) { const g = gain(0), o = ctx.createOscillator(); env(g, t, .005, v, d); o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * .45, t + d); o.connect(g); o.start(t); o.stop(t + d + .1); },
  thunder(t) { const g = gain(0), [s, f] = nz('lowpass', 150); env(g, t, .06, 2.2, 2.4); f.connect(g); s.stop(t + 3); },
  drip(t, n) { HITS.thud(t, 760 + n % 3 * 140, .35, .09); },
  bell(t, n) { const g = gain(0); env(g, t, .002, .25, .3); [n % 2 ? 1180 : 860, n % 2 ? 3010 : 2230, 4600].forEach((fr, i) => { const o = ctx.createOscillator(), a = ctx.createGain(); a.gain.value = 1 / (i + 1); o.frequency.value = fr; o.connect(a); a.connect(g); o.start(t); o.stop(t + .4); }); },
};
function clearSound() { live.forEach(n => { try { n.stop(); } catch { /* already stopped */ } }); live = []; }
function fillSound() { clearSound(); place.rows.forEach(r => LOOPS[r.s]?.()); }
function applyFilter() { if (ctx) bands.forEach((b, i) => b.gain.setTargetAtTime(LIN(filt[i]), ctx.currentTime, .12)); }

/* ---------------------------------------------------------------- the wall of letters */
const wall = document.getElementById('wall'); let rows = [], raf = 0, on = false, t0 = 0, L = [1, 1, 1];
function paint() {
  wall.innerHTML = place.rows.map(r => `<div><span>${r.w}</span></div>`).join('');
  rows = place.rows.map((r, i) => ({ ...r, el: wall.children[i].firstChild, e: .5, last: -1, n: 0 }));
  fit();
  const st = document.documentElement.style; st.setProperty('--loud', place.bg); st.setProperty('--word', place.word); st.setProperty('--ink', place.ink);
}
/* The words and the headset never share a space. On a wide screen the words keep to the left of it,
   on a phone two sit above it and two below. Each word may grow until it fills its own space. */
let room = 0, K = 0;
function fit() {
  const probe = document.createElement('span'); probe.style.cssText = 'position:fixed;left:0;top:0;width:max-content;visibility:hidden;white-space:pre;font-family:' + getComputedStyle(wall.firstChild).fontFamily; document.body.append(probe);
  room = innerWidth < 860 ? innerWidth - 32 : innerWidth * .56;
  for (const r of rows) {
    r.el.style.fontSize = ''; r.max = 150;
    probe.textContent = r.w; probe.style.fontSize = getComputedStyle(r.el).fontSize;
    const wide = v => { probe.style.fontVariationSettings = `"wght" 900,"wdth" ${v}`; return probe.getBoundingClientRect().width; };
    while (r.max > 50 && wide(r.max) > room) r.max -= 5;
    const w = wide(r.max); if (w > room) r.el.style.fontSize = parseFloat(probe.style.fontSize) * room / w + 'px';
  }
  probe.remove();
}
document.fonts?.ready.then(() => { if (on) fit(); });
let lastW = innerWidth; addEventListener('resize', () => { if (on && innerWidth !== lastW) { lastW = innerWidth; fit(); } });
function tick(now) {
  if (!on) return; raf = requestAnimationFrame(tick);
  const t = (now - t0) / 1000, mid = wall.clientWidth / 2 - wall.firstChild.offsetLeft;
  K += ((filt[0] > 12 ? 1 : 0) - K) * .06; // 1 = worn: the words shrink into the middle, between the cups
  for (const r of rows) {
    if (r.hum) r.e = .62 + .38 * Math.abs(Math.sin(t * r.hum * Math.PI * .5)) * (.8 + .2 * Math.sin(t * 1.7 + r.band));
    else {
      const c = Math.floor(t / r.loop), u = t - c * r.loop; r.e = Math.max(.28, r.e * .93);
      r.every.forEach((at, k) => { const id = c * 100 + k; if (u >= at && u < at + .2 && r.last < id) { r.last = id; r.e = 1; if (playing && HITS[r.s]) HITS[r.s](ctx.currentTime + .005, r.n++); } });
    }
    const goal = seen(filt[r.band]); L[r.band] += (goal - L[r.band]) * .035;
    const l = L[r.band], x = reduce ? .8 : r.e;
    r.el.style.fontVariationSettings = `"wght" ${Math.round(100 + 800 * Math.min(1, x * l * 1.08))},"wdth" ${Math.round(50 + (r.max - 50) * Math.min(1, x * (.3 + .7 * l)))}`;
    const z = .05 + .95 * l;
    r.el.style.transform = `translateX(${K < .002 ? 0 : (K * (mid - r.el.offsetWidth * z / 2)).toFixed(1)}px) scale(${z.toFixed(3)})`;
  }
}
const subs = new Set(); const tell = () => subs.forEach(f => f());
export const noise = {
  get playing() { return playing; }, get place() { return place; }, get worn() { return filt !== OPEN; },
  on(f) { subs.add(f); return () => subs.delete(f); }, clear() { subs.clear(); },
  show(v) { if (v === on) return; on = v; wall.hidden = !v; document.body.classList.toggle('loudpage', v); if (v) { paint(); t0 = performance.now(); raf = requestAnimationFrame(tick); } else { cancelAnimationFrame(raf); noise.stop(); } },
  go(id) { place = PLACES.find(p => p.id === id) || place; if (on) paint(); if (playing) fillSound(); tell(); },
  wear(c) { filt = c || OPEN; document.body.classList.toggle('worn', !!c && c[0] > 12); applyFilter(); tell(); },
  play() { if (!ctx) boot(); ctx.resume(); playing = true; fillSound(); applyFilter(); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(.5, ctx.currentTime, .25); tell(); },
  stop() { if (!playing) return; playing = false; out.gain.setTargetAtTime(0, ctx.currentTime, .06); setTimeout(() => { if (!playing) clearSound(); }, 300); tell(); },
  toggle() { playing ? noise.stop() : noise.play(); },
};
addEventListener('scroll', () => document.body.classList.toggle('past', scrollY > innerHeight * .92), { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) noise.stop(); });
