/* Real borders (Natural Earth, public domain) and the one trick this site is built on:
   to move a country without changing its size, remember where every border point is as
   "this far, in this direction" from the country's middle, then replay that from a new middle. */
import { feature, neighbors } from 'topojson-client';
import { geoArea, geoCentroid, geoDistance } from 'd3-geo';
import world50 from 'world-atlas/countries-50m.json';
import world110 from 'world-atlas/countries-110m.json';
import { COUNTRIES } from './data.js';

export const R = 6371, D = Math.PI / 180;
const PAL = ['#ffd24a', '#f7a8b8', '#8fd8a8', '#f59b57', '#c3b1f0', '#f3efe2'];
const ALIAS = { 'United States of America': 'United States', 'Dem. Rep. Congo': 'DR Congo', Congo: 'Republic of the Congo', 'Central African Rep.': 'Central African Republic', "Côte d'Ivoire": 'Ivory Coast', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Dominican Rep.': 'Dominican Republic', 'Eq. Guinea': 'Equatorial Guinea', 'S. Sudan': 'South Sudan', 'Solomon Is.': 'Solomon Islands', Macedonia: 'North Macedonia', 'W. Sahara': 'Western Sahara', 'Falkland Is.': 'Falkland Islands', eSwatini: 'Eswatini', 'Marshall Is.': 'Marshall Islands', 'Antigua and Barb.': 'Antigua and Barbuda', 'St. Vin. and Gren.': 'Saint Vincent and the Grenadines', 'Fr. S. Antarctic Lands': 'French Southern Lands', 'Timor-Leste': 'Timor-Leste', 'Cabo Verde': 'Cape Verde', 'São Tomé and Principe': 'São Tomé and Príncipe', Turkey: 'Turkey' };
const objs = world50.objects.countries, near = neighbors(objs.geometries), tint = [];
objs.geometries.forEach((_, i) => { const used = near[i].map(j => tint[j]); let c = (i * 7) % 5; for (let k = 0; k < 6 && used.includes(c); k++) c = (c + 1) % 6; tint[i] = c; });
const info = new Map(COUNTRIES.map(c => [c[0], c]));
const AREA = { Greenland: 2166086, Antarctica: 14200000 };

export const countries = feature(world50, objs).features.map((f, i) => {
  const name = ALIAS[f.properties.name] || f.properties.name, d = info.get(name) || info.get(f.properties.name);
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const area = d ? d[3] : AREA[name] || geoArea(f) * R * R;
  return { id: f.id, name, f, polys, area, cont: d?.[1], tint: name === 'Antarctica' ? '#fbfaf3' : PAL[tint[i]] };
});
export const byName = n => countries.find(c => c.name === n);
export const AFRICA = 30370000;
const tints = new Map(countries.map(c => [c.id, c.tint]));
export const simple = feature(world110, world110.objects.countries).features.map(f => ({ f, tint: tints.get(f.id) || PAL[0] }));

export const dist = (a, b) => geoDistance(a, b) * R;
function bearing([l1, p1], [l2, p2]) { const dl = (l2 - l1) * D, a = p1 * D, b = p2 * D; return Math.atan2(Math.sin(dl) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(dl)); }

/* the middle of the biggest part, and every nearby part as [distance, direction] */
export function lift(c) {
  if (c.lifted) return c.lifted;
  const parts = c.polys.map(p => ({ p, a: geoArea({ type: 'Polygon', coordinates: p }) })).sort((a, b) => b.a - a.a);
  const mid = geoCentroid({ type: 'Polygon', coordinates: parts[0].p });
  const rings = parts.filter(x => geoDistance(mid, x.p[0][0]) * R < 5200).flatMap(x => x.p.map(r => r.map(q => [geoDistance(mid, q), bearing(mid, q)])));
  return (c.lifted = { mid, rings });
}
export function put(rings, [lon, lat], out) {
  const sp = Math.sin(lat * D), cp = Math.cos(lat * D);
  for (const r of rings) {
    for (let i = 0; i < r.length; i++) {
      const [d, b] = r[i], sd = Math.sin(d), cd = Math.cos(d), s2 = sp * cd + cp * sd * Math.cos(b);
      out(lon + Math.atan2(Math.sin(b) * sd * cp, cd - sp * s2) / D, Math.asin(Math.max(-1, Math.min(1, s2))) / D, i === 0);
    }
  }
}
/* Mercator, by hand, in units where the world is 1 wide */
export const mx = lon => (lon + 180) / 360;
export const my = lat => { const p = Math.max(-85, Math.min(85, lat)) * D; return .5 - Math.log(Math.tan(Math.PI / 4 + p / 2)) / (2 * Math.PI); };
export const unx = x => x * 360 - 180;
export const uny = y => (2 * Math.atan(Math.exp((.5 - y) * 2 * Math.PI)) - Math.PI / 2) / D;
export const stretch = lat => 1 / Math.cos(lat * D) ** 2;
/* the ruler line: constant compass direction */
export function ruler([l1, p1], [l2, p2]) {
  let dl = (l2 - l1) * D; const a = p1 * D, b = p2 * D, dp = b - a, q = Math.log(Math.tan(Math.PI / 4 + b / 2) / Math.tan(Math.PI / 4 + a / 2));
  return Math.hypot(dp, (Math.abs(q) > 1e-9 ? dp / q : Math.cos(a)) * dl) * R;
}
export const CITIES = [['Minna', 6.56, 9.61], ['Lagos', 3.38, 6.52], ['Abuja', 7.49, 9.06], ['Kano', 8.52, 12], ['Port Harcourt', 7.03, 4.82], ['Accra', -.19, 5.6], ['Nairobi', 36.82, -1.29], ['Cairo', 31.24, 30.04], ['Johannesburg', 28.05, -26.2], ['London', -.13, 51.51], ['Madrid', -3.7, 40.42], ['Reykjavik', -21.94, 64.15], ['Dubai', 55.27, 25.2], ['Delhi', 77.21, 28.61], ['Beijing', 116.4, 39.9], ['Tokyo', 139.69, 35.68], ['Sydney', 151.21, -33.87], ['Auckland', 174.76, -36.85], ['Toronto', -79.38, 43.65], ['New York', -74, 40.71], ['Los Angeles', -118.24, 34.05], ['Bogotá', -74.07, 4.71], ['São Paulo', -46.63, -23.55], ['Buenos Aires', -58.38, -34.6]].map(([name, lon, lat]) => ({ name, at: [lon, lat] }));
export function ocean([lon, lat]) { if (lat < -60) return 'the Southern Ocean'; if (lat > 70) return 'the Arctic Ocean'; if (lon > 20 && lon < 120 && lat < 25) return 'the Indian Ocean'; if (lon > -70 && lon <= 20) return 'the Atlantic Ocean'; return 'the Pacific Ocean'; }
