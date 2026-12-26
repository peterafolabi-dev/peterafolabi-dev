import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from './game.js';
const play = (seed, act) => { const s = G.newNight(seed); for (let i = 0; i < 20000 && !s.end; i++) { act(s, i); G.tick(s, .5); assert.ok(s.money >= 0 && s.fuel >= 0 && s.fuel <= G.TANK + 1e-9 && s.mood >= 0 && s.mood <= 100); } return s; };
/* A careful player: best value for the street first, never too much, fuel before midnight. */
export const good = (s) => {
  if (G.nepaOn(s)) { if (s.on) G.stop(s); return; }
  if (s.fuel < (s.t > 230 && s.t < 300 ? 13 : 4)) G.buyFuel(s); if (s.money > G.BIG_PRICE + 1500) G.buyBig(s);
  let left = s.cap; for (const x of G.HOUSES.filter((x) => G.wants(s, x)).sort((a, b) => (b.pay + b.care * 900) / b.watts - (a.pay + a.care * 900) / a.watts)) { const fits = x.watts <= left; if (fits) left -= x.watts; if (fits !== s.wired.has(x.id)) G.toggle(s, x.id); }
  if (!s.on) G.pull(s, .9);
};
test('a careful player keeps the street, a lazy one is chased', () => {
  const runs = Array.from({ length: 60 }, (_, i) => play(i + 1, good)); assert.ok(runs.every((s) => s.end === 'dawn')); const avg = runs.reduce((n, s) => n + G.share(s), 0) / runs.length; assert.ok(avg > 62 && avg < 97, `average ${avg}`);
  for (let i = 1; i < 20; i++) assert.equal(play(i, () => {}).end, 'chased');
});
test('wiring everybody trips the generator', () => { const s = G.newNight(3); G.HOUSES.forEach((x) => G.toggle(s, x.id)); while (!s.on) G.pull(s, 1); let trip = false; for (let i = 0; i < 80 && !trip; i++) trip = G.tick(s, .5).includes('trip'); assert.ok(trip); assert.equal(s.on, false); });
test('a weak pull never starts it, good pulls do', () => { const s = G.newNight(1); for (let i = 0; i < 50; i++) assert.notEqual(G.pull(s, .3), 'start'); let n = 0; while (!s.on) { G.pull(s, .8); n++; } assert.ok(n >= 2 && n <= 3); });
test('nobody pays while NEPA is on', () => { const s = G.newNight(5); s.nepa = [[0, 60]]; s.wired.add('football'); s.wired.add('clinic'); s.on = true; const m = s.money; G.tick(s, 10); assert.equal(s.money, m); });
test('NEPA visits two or three times and never at the start', () => { for (let i = 0; i < 300; i++) { const n = G.newNight(i).nepa; assert.ok(n.length >= 1 && n.length <= 3 && n[0][0] > 90 && n.every(([a, b]) => b > a && b < G.NIGHT + 60)); } });
test('you cannot buy what you cannot pay for', () => { const s = G.newNight(1); s.money = 100; assert.equal(G.buyFuel(s), 'poor'); assert.equal(G.buyBig(s), 'poor'); assert.equal(s.money, 100); s.fuel = G.TANK; assert.equal(G.buyFuel(s), 'full'); });
test('the clock', () => { assert.equal(G.clock(0), '19:00'); assert.equal(G.clock(300), '00:00'); assert.equal(G.clock(659), '05:50'); });
