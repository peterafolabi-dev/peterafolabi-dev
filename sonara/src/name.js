/* A name becomes a drum line. Yoruba has three tones and the talking drum copies them, so tone marks are read
   exactly (á high, a middle, à low). With no marks at all the tune is only a guess, and the page says so. */
const V = 'aeiou';
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
export function syllables(name) {
  const units = []; for (const ch of name.normalize('NFD')) { if (/\p{M}/u.test(ch) && units.length) units[units.length - 1].m += ch; else if (/\p{L}/u.test(ch)) units.push({ c: ch, m: '' }); }
  const low = u => u.c.toLowerCase(), vowel = i => { const u = units[i]; if (!u) return false; const c = low(u); return V.includes(c) || (c === 'y' && !(units[i + 1] && V.includes(low(units[i + 1]))) && i > 0); };
  const out = []; let cur = [];
  for (let i = 0; i < units.length; i++) {
    cur.push(units[i]);
    if (vowel(i)) { if (units[i + 1] && 'nm'.includes(low(units[i + 1])) && !vowel(i + 2) && (i + 2 >= units.length || low(units[i + 2]) !== 'y')) cur.push(units[++i]); out.push(cur); cur = []; }
  }
  if (cur.length) { if (out.length) out[out.length - 1].push(...cur); else out.push(cur); }
  const marked = /[\u0300\u0301]/.test(name.normalize('NFD')), seed = hash(name.toLowerCase());
  return out.slice(0, 8).map((s, i, a) => {
    const marks = s.map(u => u.m).join(''), text = s.map(u => u.c + u.m).join('').normalize('NFC');
    const tone = marked ? (marks.includes('\u0301') ? 2 : marks.includes('\u0300') ? 0 : 1) : i === 0 ? 1 : (seed >> (i * 3)) % 3 === 0 && i < a.length - 1 ? 0 : (seed >> (i * 3)) % 3 === 1 ? 1 : 2;
    return { text, tone, guessed: !marked, seed: hash(text.toLowerCase()) };
  });
}
/* two bars: the name, then the drummer repeats the last part of it */
export function talk(syl, len) {
  const n = syl.length, out = Array(len * 2).fill(null); if (!n) return out;
  const at = len === 12 ? [0, 2, 3, 5, 6, 8, 9, 11] : n <= 5 ? [0, 3, 6, 8, 11] : [0, 2, 4, 6, 8, 10, 12, 14];
  syl.forEach((s, i) => { out[at[i]] = { t: s.tone, i }; });
  const tail = syl.slice(-2), base = n - tail.length;
  [0, len === 12 ? 6 : 8].forEach(o => tail.forEach((s, k) => { out[len + o + k * (len === 12 ? 2 : 3)] = { t: s.tone, i: base + k }; }));
  return out;
}
