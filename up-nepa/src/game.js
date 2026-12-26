/* The rules of the night. No drawing here, so it can be tested. Time is minutes after 19:00; the night ends at 06:00. */
export const NIGHT = 660, SMALL = 950, BIG = 2500, BIG_PRICE = 11000, TANK = 15, LITRES = 5, CAN = 60;
const h = (x) => (x < 19 ? x + 5 : x - 19) * 60;

/* watts, naira an hour, and how much the street cares (care). from/to: when they need light. */
export const HOUSES = [
  { id: 'clinic', name: 'Clinic', watts: 250, pay: 500, care: 3, from: h(19), to: h(6), why: 'Vaccines in the fridge' },
  { id: 'kiosk', name: 'Phone charging', watts: 120, pay: 1100, care: 1, from: h(19), to: h(23), why: '₦200 for a full battery' },
  { id: 'barber', name: 'Sule the barber', watts: 200, pay: 1500, care: 1, from: h(19), to: h(22), why: 'Half a haircut is waiting' },
  { id: 'fish', name: 'Iya Bisi', watts: 300, pay: 1100, care: 2, from: h(19), to: h(6), why: 'A freezer full of fish' },
  { id: 'football', name: 'Viewing centre', watts: 700, pay: 5200, care: 2, from: h(20), to: h(22.5), why: 'Kick-off is at 8. Sixty people' },
  { id: 'cafe', name: 'Cyber cafe', watts: 350, pay: 2200, care: 1, from: h(19), to: h(0), why: 'JAMB registration closes tonight' },
  { id: 'student', name: 'Tobi has an exam', watts: 40, pay: 150, care: 2, from: h(21), to: h(3), why: 'One bulb, one textbook' },
  { id: 'baby', name: 'Baby Amara', watts: 75, pay: 250, care: 2, from: h(22), to: h(6), why: 'She only sleeps with the fan on' },
  { id: 'landlord', name: 'The landlord', watts: 1100, pay: 3000, care: 1, from: h(21), to: h(6), why: 'Air conditioner. He knows your rent date' },
  { id: 'vigil', name: 'Night vigil', watts: 500, pay: 2400, care: 1, from: h(23), to: h(3), why: 'The drummer needs a microphone' },
  { id: 'bakery', name: 'Bakery', watts: 850, pay: 4800, care: 2, from: h(2), to: h(6), why: 'Bread for the whole street' },
];

export function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* When NEPA brings light back: two or three short visits, never at the start. */
export function schedule(rnd) {
  const out = []; let t = 95 + rnd() * 70; while (t < NIGHT - 70 && out.length < 3) { const len = 22 + rnd() * 34; out.push([t, t + len]); t += len + 110 + rnd() * 110; } return out;
}

export function newNight(seed = 1) {
  const rnd = random(seed);
  return { t: 0, seed, rnd, nepa: schedule(rnd), on: false, prime: 0, fuel: 4, money: 4000, cap: SMALL, wired: new Set(), mood: 62, over: 0, light: 0, need: 0, earned: 0, trips: 0, spoiled: 0, end: null, lit: Object.fromEntries(HOUSES.map((x) => [x.id, 0])), dark: Object.fromEntries(HOUSES.map((x) => [x.id, 0])) };
}

export const wants = (s, x) => s.t >= x.from && s.t < x.to;
export const nepaOn = (s) => s.nepa.some(([a, b]) => s.t >= a && s.t < b);
export const load = (s) => HOUSES.reduce((n, x) => n + (s.wired.has(x.id) && wants(s, x) ? x.watts : 0), 0);
export const lit = (s, x) => wants(s, x) && (nepaOn(s) || (s.on && s.wired.has(x.id)));
export const fuelPrice = (s) => (s.t >= h(0) ? 1700 : 1000); // the filling station closes at midnight
export const clock = (t) => { const m = (19 * 60 + Math.floor(t)) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m / 10) % 6)}0`; };
export const litresAnHour = (s) => (s.cap === BIG ? .5 : .28) + (load(s) / 1000) * .62;

/* One pull of the rope. power is 0 to 1. Weak pulls lose what you built up. */
export function pull(s, power) {
  if (s.on || s.end) return 'on';
  if (s.fuel <= 0) return 'dry';
  s.prime = power < .35 ? Math.max(0, s.prime - .1) : s.prime + power * .52;
  if (s.prime < 1) return power < .35 ? 'weak' : 'cough';
  s.on = true; s.prime = 0; s.over = 0; return 'start';
}
export function stop(s) { s.on = false; s.prime = .45; } // still warm, so it starts again with one or two pulls
export function toggle(s, id) { if (s.wired.has(id)) s.wired.delete(id); else s.wired.add(id); }
export function buyFuel(s) { const litres = Math.min(LITRES, TANK - s.fuel), cost = Math.ceil(litres * fuelPrice(s) / 100) * 100; if (litres < .5) return 'full'; if (s.money < cost) return 'poor'; s.money -= cost; s.fuel += litres; return 'ok'; }
export function buyBig(s) { if (s.cap === BIG) return 'have'; if (s.money < BIG_PRICE) return 'poor'; s.money -= BIG_PRICE; s.cap = BIG; s.on = false; s.prime = 0; return 'ok'; }

/* Moves time on by dt minutes and returns what happened: dark, light, trip, dry, want:id, done:id, midnight, dawn, chased. */
export function tick(s, dt) {
  const out = []; if (s.end) return out;
  const before = nepaOn(s), had = HOUSES.filter((x) => wants(s, x)).map((x) => x.id), was = s.t; s.t = Math.min(NIGHT, s.t + dt); const now = nepaOn(s);
  if (before !== now) out.push(now ? 'light' : 'dark'); if (was < h(0) && s.t >= h(0)) out.push('midnight');
  for (const x of HOUSES) { const w = wants(s, x); if (w && !had.includes(x.id)) out.push(`want:${x.id}`); if (!w && had.includes(x.id)) out.push(`done:${x.id}`); }
  if (s.on) {
    const l = load(s); s.fuel = Math.max(0, s.fuel - litresAnHour(s) * dt / 60); s.over = l > s.cap ? s.over + dt : Math.max(0, s.over - dt * 2);
    if (s.over > 9) { s.on = false; s.prime = 0; s.over = 0; s.trips++; out.push('trip'); } else if (s.fuel <= 0) { s.on = false; s.prime = 0; out.push('dry'); }
  }
  let care = 0, sum = 0;
  for (const x of HOUSES) if (wants(s, x)) {
    const y = lit(s, x); s.need += dt; care += x.care; sum += (y ? 1 : -1) * x.care; if (y) { s.light += dt; s.lit[x.id] += dt; s.dark[x.id] = Math.max(0, s.dark[x.id] - dt); } else s.dark[x.id] += dt;
    if (y && !now) { const p = x.pay * dt / 60; s.money += p; s.earned += p; }
  }
  if (care) { const k = sum / care; s.mood = Math.max(0, Math.min(100, s.mood + (k > 0 ? k * .2 : k * .4) * dt)); }
  if (s.mood <= 0) { s.end = 'chased'; out.push('chased'); } else if (s.t >= NIGHT) { s.end = 'dawn'; out.push('dawn'); }
  return out;
}
export const share = (s) => (s.need ? Math.round(100 * s.light / s.need) : 0);
export function title(s) { const p = share(s); return s.end === 'chased' ? 'They came to your gate.' : p >= 85 ? 'You are the government now.' : p >= 65 ? 'The street will remember this.' : p >= 45 ? 'You tried. They saw it.' : 'Morning came to save you.'; }
