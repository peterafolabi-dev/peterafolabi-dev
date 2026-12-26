import '@fontsource/dela-gothic-one'; import '@fontsource-variable/familjen-grotesk'; import './style.css';
import * as G from './game.js'; import { World } from './world.js'; import { Sound } from './sound.js';

const $ = (q) => document.querySelector(q), naira = (n) => '₦' + Math.floor(n).toLocaleString('en-NG'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, snd = new Sound(), chips = new Map(), RATE = 4.1; // game minutes in a real second
let s = G.newNight(Date.now() % 1e9), world = null, party = 0, phase = 'intro', introAt = 0, note = 0;
const three = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

for (const h of G.HOUSES) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = h.name; b.addEventListener('click', () => wire(h.id)); $('#chips').append(b); chips.set(h.id, { b, h }); }
await Promise.race([document.fonts.load('46px "Dela Gothic One"', 'HOT BREAD'), new Promise((r) => setTimeout(r, 1800))]).catch(() => {});
if (three) world = new World($('#world'), wire); else document.body.classList.add('flat');

function say(text, big = '') { const n = $('#say'); n.textContent = text; n.className = big; n.classList.remove('in'); void n.offsetWidth; n.classList.add('in'); note = 3.6; }
function wire(id) { if (phase !== 'play' || s.end) return; const h = G.HOUSES.find((x) => x.id === id); if (!G.wants(s, h)) { say(s.t < h.from ? `${h.name} needs light from ${G.clock(h.from)}.` : `${h.name} is finished for tonight.`); return; } G.toggle(s, id); snd.click(); world?.wire(id, s.wired.has(id)); if (s.wired.has(id) && G.load(s) > s.cap) say('Too much load. It will trip!', 'bad'); draw(); }

/* the rope: pull down fast */
const rope = $('#rope'), grip = $('#grip'), cord = $('#cord'); let hold = null, reach = 0;
const stretch = (y) => { reach = y; grip.style.transform = `translate(-50%,${y}px)`; cord.setAttribute('d', `M60 0 L60 ${34 + y}`); };
grip.addEventListener('pointerdown', (e) => { grip.setPointerCapture(e.pointerId); hold = { y: e.clientY, t: e.timeStamp, last: [[e.clientY, e.timeStamp]] }; start(); });
grip.addEventListener('pointermove', (e) => { if (!hold) return; hold.last.push([e.clientY, e.timeStamp]); if (hold.last.length > 6) hold.last.shift(); stretch(Math.max(0, Math.min(150, e.clientY - hold.y))); if (reach > 128) let_go(); });
const let_go = () => { if (!hold) return; const [y0, t0] = hold.last[0], [y1, t1] = hold.last[hold.last.length - 1], v = (y1 - y0) / Math.max(12, t1 - t0); const p = reach < 26 ? 0 : Math.min(1, reach / 120 * .55 + Math.max(0, v) * .34); hold = null; back(); if (p > 0) yank(p); };
grip.addEventListener('pointerup', let_go); grip.addEventListener('pointercancel', let_go);
const back = () => { const y0 = reach, t0 = performance.now(); if (still) { stretch(0); return; } const go = (n) => { const k = Math.min(1, (n - t0) / 260); stretch(y0 * (1 - k) * Math.cos(k * 9)); if (k < 1 && !hold) requestAnimationFrame(go); else if (!hold) stretch(0); }; requestAnimationFrame(go); };
function yank(p) { if (phase !== 'play') return; const r = G.pull(s, p); snd.rope(p); world?.kick(); if (navigator.vibrate) navigator.vibrate(20); say({ weak: 'Pull it harder, fast.', cough: 'It coughed. Again!', start: s.wired.size ? 'It is on!' : 'It is on! Now tap a house to give it light.', dry: 'No fuel. Buy some.', on: '' }[r], r === 'start' ? 'good' : ''); draw(); }
addEventListener('keydown', (e) => { if (e.code === 'Space' && !/BUTTON|INPUT|A/.test(document.activeElement.tagName) || (e.code === 'Space' && document.activeElement === grip)) { e.preventDefault(); if (!e.repeat && !s.on) { start(); yank(.75); } } });
addEventListener('devicemotion', (e) => { const a = e.acceleration; if (!a || s.on || phase !== 'play') return; const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0); if (g > 17 && performance.now() - (yank.t || 0) > 420) { yank.t = performance.now(); yank(Math.min(1, g / 26)); } });

$('#fuel-buy').addEventListener('click', () => { const r = G.buyFuel(s); say(r === 'ok' ? 'Fuel is in.' : r === 'full' ? 'The tank is full.' : 'Not enough money. Give light to people who pay.', r === 'poor' ? 'bad' : ''); if (r === 'ok') snd.coin(); draw(); });
$('#big').addEventListener('click', () => { const r = G.buyBig(s); if (r === 'ok') { snd.coin(); say('Big generator! It can carry the landlord and more. Pull the rope.', 'good'); } else say(`The big one costs ${naira(G.BIG_PRICE)}.`); draw(); });
$('#stop').addEventListener('click', () => { G.stop(s); snd.off(); say('Generator off. You are saving fuel.'); draw(); });
$('#sound').addEventListener('click', (e) => { snd.on ? snd.stop() : snd.start(); label(); e.currentTarget.blur(); }); const label = () => { $('#sound').textContent = snd.on ? 'Sound on' : 'Sound off'; $('#sound').setAttribute('aria-pressed', snd.on); };
function start() { if (!start.did) { start.did = true; snd.start(); label(); } }

function draw() {
  const l = G.load(s), nepa = G.nepaOn(s), over = l > s.cap; $('#clock').textContent = G.clock(s.t); $('#money').textContent = naira(s.money); $('#watts').textContent = `${l.toLocaleString()} of ${s.cap.toLocaleString()} W`; const bar = $('#load'); bar.style.width = `${Math.min(100, l / s.cap * 100)}%`; bar.className = over ? 'over' : ''; $('#tank').style.width = `${s.fuel / G.TANK * 100}%`; $('#tank').className = s.fuel < 1.2 ? 'over' : '';
  const hrs = s.fuel / G.litresAnHour(s); $('#litres').textContent = `${s.fuel.toFixed(1)} L${s.on ? `, ${hrs >= 1 ? `${hrs.toFixed(1)} hours` : `${Math.round(hrs * 60)} min`} left` : ''}`; $('#mood').style.width = `${s.mood}%`; $('#mood').className = s.mood < 25 ? 'over' : ''; $('#moodword').textContent = s.mood > 75 ? 'They love you' : s.mood > 45 ? 'They are watching' : s.mood > 22 ? 'They are complaining' : 'They are at your gate';
  const cost = Math.ceil(Math.min(G.LITRES, Math.max(.5, G.TANK - s.fuel)) * G.fuelPrice(s) / 100) * 100; $('#fuel-buy span').textContent = naira(cost); $('#fuel-buy').disabled = s.money < cost || s.fuel > G.TANK - .5; $('#big').hidden = s.cap === G.BIG; $('#big').disabled = s.money < G.BIG_PRICE; $('#big span').textContent = naira(G.BIG_PRICE);
  rope.hidden = s.on || nepa; $('#stop').hidden = !s.on; $('#panel').classList.toggle('running', s.on); $('#prime').style.width = `${Math.min(100, s.prime * 100)}%`; document.body.classList.toggle('nepa', nepa);
  for (const { b, h } of chips.values()) { const w = G.wants(s, h), y = G.lit(s, h), z = s.wired.has(h.id); b.hidden = !w || phase !== 'play'; b.className = `chip${y ? ' lit' : ''}${z ? ' wired' : ''}${!y && s.dark[h.id] > 40 ? ' angry' : ''}`; b.lastChild.textContent = `${h.watts} W, ${naira(h.pay)}/h`; b.setAttribute('aria-pressed', z); b.title = h.why; }
}
function happen(e) {
  if (e === 'dark') { snd.off(); say('NEPA has taken the light.', 'huge bad'); } else if (e === 'light') { party = 3.4; snd.shout(); say('UP NEPA!', 'huge good'); if (s.on) setTimeout(() => { if (s.on && G.nepaOn(s)) say('NEPA is on. Switch off your generator and save fuel.'); }, 3000); } else if (e === 'trip') { snd.trip(); world?.kick(); say('Too much load. It tripped! Remove a house, then pull the rope.', 'bad'); } else if (e === 'dry') { snd.trip(); say('The fuel has finished.', 'bad'); } else if (e === 'midnight') say('Midnight. The filling station has closed. Fuel is ₦1,700 a litre now.'); else if (e === 'dawn' || e === 'chased') end();
  else { const [k, id] = e.split(':'), h = G.HOUSES.find((x) => x.id === id); if (k === 'want') say(`${h.name} needs light. ${h.why}.`); if (k === 'done') { s.wired.delete(id); world?.wire(id, false); } }
}
function end() {
  phase = 'end'; draw(); const p = G.share(s); let best = 0; try { best = +localStorage.getItem('up-nepa') || 0; localStorage.setItem('up-nepa', Math.max(best, p)); } catch { /* private window */ } $('#end').hidden = false; $('#panel').hidden = true; $('#end h2').textContent = G.title(s); $('#share-n').textContent = `${p}%`;
  const sad = G.HOUSES.filter((x) => x.from < s.t).sort((a, b) => s.lit[a.id] / (Math.min(s.t, a.to) - a.from) - s.lit[b.id] / (Math.min(s.t, b.to) - b.from))[0]; $('#end p').textContent = `${s.end === 'chased' ? `It was ${G.clock(s.t)}. ` : ''}That is how much light the street got when it needed it. You earned ${naira(s.earned)}. ${sad.name} suffered most.${best && p > best ? ' Your best night yet.' : best ? ` Your best is ${best}%.` : ''}`; $('#send').dataset.text = `I kept my street lit for ${p}% of the night with one small generator. NEPA did not help. Can you do better?`;
}
function again() { for (const id of [...s.wired]) world?.wire(id, false); s = G.newNight(Date.now() % 1e9); phase = 'intro'; introAt = 0; $('#end').hidden = true; $('#panel').hidden = true; $('#title').hidden = false; $('#title').classList.remove('gone'); $('#line').textContent = ''; draw(); }
$('#again').addEventListener('click', again); $('#send').addEventListener('click', async (e) => { const b = e.currentTarget, d = { text: b.dataset.text, url: location.href.split('?')[0] }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(`${d.text} ${d.url}`); b.textContent = 'Copied'; } } catch { /* closed */ } });

const LINE = 'NEPA has taken the light.'; let last = performance.now(), ui = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return; let all = false;
  if (phase === 'intro') { introAt += dt; all = introAt < 2.1; if (introAt >= 2.1 && !document.body.classList.contains('out')) { document.body.classList.add('out'); snd.off(); } const n = Math.floor((introAt - 2.6) * 21); $('#line').textContent = still ? (introAt > 2.6 ? LINE : '') : LINE.slice(0, Math.max(0, n)); if (introAt > 5.1) { phase = 'play'; $('#title').classList.add('gone'); $('#panel').hidden = false; setTimeout(() => { $('#title').hidden = true; }, 700); say('You have the only generator. Pull the rope down, fast.'); draw(); } }
  if (phase === 'play') for (const e of G.tick(s, dt * RATE)) happen(e); party = Math.max(0, party - dt); if (note > 0 && (note -= dt) <= 0) $('#say').classList.remove('in');
  const nepa = all || (phase !== 'intro' && G.nepaOn(s)), lit = new Set(G.HOUSES.filter((x) => all || (phase !== 'intro' && G.lit(s, x))).map((x) => x.id)), strain = s.on ? G.load(s) / s.cap : 0, night = s.t < 540 ? 1 : Math.max(0, 1 - (s.t - 540) / 120);
  world?.frame(dt, { lit, nepa, on: s.on, strain, night, party }); snd.engine(s.on, Math.min(1.4, strain), 1); if ((ui += dt) > .15) { ui = 0; if (phase === 'play') draw(); document.body.classList.toggle('day', night < .45); }
  if (world && phase === 'play') { const used = []; for (const x of world.houses.slice().sort((a, b) => b.tip.z - a.tip.z)) { const { b } = chips.get(x.h.id); if (b.hidden) continue; const [px, py] = world.at(x.tip), w = b.offsetWidth, hh = b.offsetHeight; let X = Math.min(innerWidth - w / 2 - 6, Math.max(w / 2 + 6, px)), Y = Math.max((innerWidth < 820 ? 142 : 176) + hh, py); for (let i = 0; i < 6; i++) { const u = used.find((u) => Math.abs(u[0] - X) < (u[2] + w) / 2 + 3 && Math.abs(u[1] - Y) < hh + 3); if (!u) break; Y = u[1] - hh - 4; if (Y < (innerWidth < 820 ? 142 : 176) + hh) { Y = u[1] + hh + 4; } } used.push([X, Y, w]); b.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; } }
}
label(); draw(); requestAnimationFrame(loop); window.up = { G, get s() { return s; }, wire, yank, skip: () => { introAt = 9; }, again };
