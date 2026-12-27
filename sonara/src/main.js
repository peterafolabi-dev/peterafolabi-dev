import '@fontsource/dela-gothic-one';
import '@fontsource-variable/lexend';
import './style.css';
import { engine, DRUMS, mtof } from './audio.js';
import { RHYTHMS, toState, emptyState } from './rhythms.js';
import { SCALES, SCALE_FEEL, CHORDS, PROGRESSIONS, NOTES, noteName, diatonicChord, INTERVALS, INTERVAL_SONGS } from './theory.js';
import { cover, tile, tileSvg } from './cover.js';
import { syllables, talk } from './name.js';
import { LESSONS } from './lessons.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sonara.v1';
let S = load() || toState(RHYTHMS[0]); S.progIdx = S.progIdx ?? 0;
let fx = { cutoff: 12000, delay: 0.15, reverb: 0.2, volume: 0.8 };
function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
function resolve(X) {
  const scale = SCALES[X.scaleName] || SCALES['Minor pentatonic'];
  const prog = PROGRESSIONS[X.progIdx ?? 0] || PROGRESSIONS[0];
  const list = prog[1].map(d => diatonicChord(0, SCALES[prog[3] === 'minor' ? 'Natural minor' : 'Major'], d));
  return { ...X, scale, chords: { on: X.chords.on, list } };
}
const cur = () => resolve(S);
/* song mode */
let song = (() => { try { return JSON.parse(localStorage.getItem('sonara.song')) || []; } catch { return []; } })();
let songPos = null, songLoop = true;
const saveSong = () => { try { localStorage.setItem('sonara.song', JSON.stringify(song)); } catch {} };
function songState(step) {
  if (!song.length) return cur();
  if (songPos.last === -1 || (step === 0 && songPos.last !== 0 && songPos.started)) {
    if (songPos.started) { songPos.bar++; if (songPos.bar >= song[songPos.i].bars) { songPos.bar = 0; songPos.i++; if (songPos.i >= song.length) { if (songLoop) songPos.i = 0; else { songPos.done = true; songPos.i = 0; } } } }
  }
  songPos.started = true; songPos.last = step;
  const it = song[songPos.i]; setTimeout(() => emitSong(), 0); return resolve(it.pat);
}
let emitSong = () => { $$('.sg').forEach(e => e.classList.toggle('now', songPos && +e.dataset.i === songPos.i)); if (songPos && songPos.done) { songStop(); } };
function songPlay() { if (!song.length) return; engine.stop(); songPos = { i: 0, bar: 0, last: -1, started: false, done: false }; engine.start(songState); applyFx(); }
function songStop() { engine.stop(); songPos = null; $$('.sg').forEach(e => e.classList.remove('now')); const b = $('#songBtn'); if (b) b.textContent = 'Play song'; }
const ctxTime = () => { engine.init(); return engine.ctx.currentTime; };
function applyFx() { engine.init(); engine.setFx(fx); }
function toggle() { songPos = null; if (engine.playing) engine.stop(); else { engine.start(cur); applyFx(); } }
function playRhythm(r) { S = { ...toState(r), progIdx: S.progIdx, chords: { on: false, list: [] } }; save(); songPos = null; engine.stop(); engine.start(cur); applyFx(); pushRecent(r.id); updatePlayer(); }
function note(midi, kind = 'pluck') {
  const t = ctxTime() + 0.005; applyFx();
  if (kind === 'kalimba') engine.kalimba(t, midi); else if (kind === 'bass') engine.bass(t, midi - 12, 0.6); else if (kind === 'chord') engine.chord(t, [midi, midi + 4, midi + 7], 1.2); else engine.lead(t, midi, 0.7, 1, kind);
}
/* ---------- header and player ---------- */
const PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>', STOP_SVG = '<svg viewBox="0 0 24 24"><path d="M5 5h14v14H5z"/></svg>';
const NAV = [['', 'Your name'], ['rhythms', 'Rhythms'], ['studio', 'Studio'], ['arranger', 'Song'], ['learn', 'Learn'], ['theory', 'Theory'], ['lab', 'Sound lab'], ['about', 'About']];
$('#nav').innerHTML = NAV.map(([h, l]) => `<a href="#/${h}">${l}</a>`).join('');
function pushRecent() {} function drawLib() {}
const curMeta = () => RHYTHMS.find(r => r.id === S.id);
function updatePlayer() {
  const m = curMeta(), sec = songPos && song[songPos.i];
  $('#pTitle').textContent = sec ? sec.name : S.talk ? `${S.talkName} on ${S.name}` : S.name;
  $('#pSub').textContent = m && !sec ? m.region : sec ? 'Your song' : 'Your own pattern'; $('#pCov').innerHTML = cover(S.id || 'new');
  $('#pDots').innerHTML = Array.from({ length: S.length }, (_, i) => `<i class="${i % (S.div || 4) === 0 ? 'q' : ''}"></i>`).join('');
  $('#pBpm').value = S.bpm; $('#pBpmV').textContent = S.bpm; updatePlayState();
}
function updatePlayState() {
  const on = engine.playing; $('#mini').innerHTML = on ? STOP_SVG : PLAY_SVG; $('#mini').setAttribute('aria-label', on ? 'Stop' : 'Play');
  const pb = $('#playBtn'); if (pb) pb.textContent = on ? 'Stop' : 'Play'; const nb = $('#nplay'); if (nb) nb.textContent = on && S.talk ? 'Stop' : 'Play my name';
  $$('.alb').forEach(a => a.classList.toggle('playing', on && !songPos && a.dataset.id === S.id));
  if (!on) $$('.st.play,.pdots i.now,.syl.hit,.cloth .hit').forEach(e => e.classList.remove('now', 'play', 'hit'));
}
engine.on(i => {
  if (i == null || !engine.playing) return updatePlayState();
  $$('.st.play,.pdots i.now').forEach(e => e.classList.remove('now', 'play'));
  $$(`.st[data-i="${i}"]`).forEach(e => e.classList.add('play')); $$('#pDots i')[i]?.classList.add('now');
});
$('#mini').onclick = () => { if (songPos) songStop(); else toggle(); updatePlayState(); };
const stepRhythm = d => { const i = RHYTHMS.findIndex(r => r.id === S.id), n = RHYTHMS.length; playRhythm(RHYTHMS[((i < 0 ? 0 : i + d) + n) % n]); };
$('#pNext').onclick = () => stepRhythm(1); $('#pPrev').onclick = () => stepRhythm(-1);
$('#pVol').oninput = e => { fx.volume = +e.target.value; applyFx(); };
$('#pBpm').oninput = e => { S.bpm = +e.target.value; $('#pBpmV').textContent = S.bpm; save(); const b = $('#bpm'); if (b) b.value = S.bpm; };
function albums(list) { return list.map(r => `<button class="alb" data-id="${r.id}" aria-label="Play ${r.name}"><span class="art">${cover(r.id)}</span><b>${r.name}</b><small>${r.region}, ${r.bpm} BPM</small></button>`).join(''); }
function bindAlbums(root = app) { $$('.alb[data-id]', root).forEach(a => a.onclick = () => { const r = RHYTHMS.find(x => x.id === a.dataset.id); if (S.id === r.id && engine.playing && !songPos && !S.talk) { engine.stop(); updatePlayState(); } else playRhythm(r); }); }

/* ---------- piano helper ---------- */
function piano(root, notes, id, startMidi = 60, keys = 14) {
  const set = new Set(notes.map(n => ((n % 12) + 12) % 12)), W = [0, 2, 4, 5, 7, 9, 11]; let html = '', blk = '';
  for (let k = 0; k < keys; k++) {
    const m = startMidi + 12 * Math.floor(k / 7) + W[k % 7], inn = set.has(m % 12);
    html += `<div class="wk${inn ? ' in' : ''}" data-m="${m}">${inn ? noteName(m) : ''}</div>`;
    if ([0, 1, 3, 4, 5].includes(k % 7) && k < keys - 1) { const bm = m + 1; blk += `<div class="bk${set.has(bm % 12) ? ' in' : ''}" data-m="${bm}" style="left:calc(${(k + 1) / keys * 100}% - 2.6%)"></div>`; }
  }
  return `<div class="piano" id="${id}">${html}${blk}</div>`;
}
function bindPiano(id, kind) { $$(`#${id} [data-m]`).forEach(e => e.addEventListener('pointerdown', ev => { ev.preventDefault(); note(+e.dataset.m, typeof kind === 'function' ? kind() : kind); e.classList.add('act'); setTimeout(() => e.classList.remove('act'), 160); })); }
const opts = (arr, sel) => arr.map(([v, l]) => `<option value="${v}"${v == sel ? ' selected' : ''}>${l}</option>`).join('');
const rootOpts = sel => opts(NOTES.map((n, i) => [i, n]), sel);

const STORY_ROWS = { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'xxxxxxxxxxxxxxxx', conga: '..x..x..x..x..x.', bell: 'x..x..x.x..x..x.' };
const STORY = [['The pulse', 'A kick on every beat tells your body where "one" is.', 0, ['kick']], ['The backbeat', 'A snare on two and four gives the groove its lean.', 1, ['kick', 'snare']], ['The shimmer', 'Hats and shakers fill the gaps and make it feel alive.', 2, ['kick', 'snare', 'hat', 'shaker']], ['The colour', 'Congas, a bell and a bass line turn a pattern into a style.', 3, ['kick', 'snare', 'hat', 'shaker', 'conga', 'bell']]];
/* ---------- your name ---------- */
const BEATS = ['juju', 'afrobeat', 'amapiano', 'highlife', 'gqom', 'bembe', 'house', 'drill'], TONE = ['low', 'middle', 'high'];
let me = (() => { try { return JSON.parse(localStorage.getItem('sonara.name')); } catch { return null; } })() || { name: 'Af\u1ecdl\u00e1b\u00ed', beat: 'juju', tones: '' };
const saveMe = () => { try { localStorage.setItem('sonara.name', JSON.stringify(me)); } catch {} };
const parts = () => syllables(me.name).map((s, i) => { const t = me.tones[i]; return t !== undefined && t !== '-' ? { ...s, tone: +t, moved: true } : s; });
/* the display font has no s with a dot below, but it can draw the two pieces */
const nice = s => s.replace(/\u1e63/g, 's\u0323').replace(/\u1e62/g, 'S\u0323');
function nameState() { const r = RHYTHMS.find(x => x.id === me.beat) || RHYTHMS[0]; return { ...toState(r), progIdx: S.progIdx, chords: { on: false, list: [] }, talk: talk(parts(), r.len), talkName: me.name }; }
function playName() { S = nameState(); save(); songPos = null; engine.stop(); engine.start(cur); applyFx(); updatePlayer(); }
async function saveCloth() {
  const p = parts(), W = 1500, H = 1800, n = 5, q = W / n, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const im = await Promise.all(Array.from({ length: n * 6 }, (_, i) => new Promise(ok => { const x = i % n, y = i / n | 0, s = p[(x + y * 2) % p.length], a = new Image(); a.onload = () => { g.drawImage(a, x * q, y * q, q, q); ok(); }; a.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${q}" height="${q}" viewBox="0 0 100 100">${tile(s.seed, (x + y + s.seed) % 5)}</svg>`); })));
  const t = nice(me.name); let fs = 330; g.textAlign = 'center'; g.textBaseline = 'middle'; do { fs -= 6; g.font = `${fs}px "Dela Gothic One", "Lexend Variable"`; } while (g.measureText(t).width > W - 170);
  g.fillStyle = '#e4eafb'; g.fillRect(0, q * 2, W, q * 2); g.fillStyle = '#141d56'; g.fillText(t, W / 2, q * 2.95); g.font = '600 40px "Lexend Variable"'; g.fillText(`${p.map(s => TONE[s.tone]).join(', ')}`, W / 2, q * 3.72);
  cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-name-as-adire.png'; a.click(); });
}
/* ---------- pages ---------- */
const pages = {
  home() {
    app.innerHTML = `<section class="hero">
<h1>Your name is already a song.</h1>
<div class="nm"><label for="nm">Type your name</label><input id="nm" value="${nice(me.name).replace(/"/g, '&quot;')}" maxlength="18" autocomplete="off" autocapitalize="words" spellcheck="false"></div>
<div class="score"><div class="lines" aria-hidden="true"><span>high</span><span>middle</span><span>low</span></div><div class="syls" id="syls"></div></div>
<div class="side"><p class="how" id="how"></p>
<div class="acts"><button class="btn k" id="nplay">Play my name</button><button class="btn line" id="nlink">Copy my link</button><button class="btn line" id="ncloth">Save my cloth</button></div>
<div class="beats" role="group" aria-label="Choose the beat">${BEATS.map(b => `<button data-beat="${b}">${RHYTHMS.find(r => r.id === b).name}</button>`).join('')}</div>
<p class="msg" id="msg" aria-live="polite"></p></div></section>
<div class="cloth" id="cloth" aria-hidden="true"></div>
<section class="sec"><h2>Every cloth is a beat</h2><p class="lead">Read a cloth like a clock. Each ring is one drum and a big dot is a hit. Press one to hear it.</p><div class="grid4">${albums(['afrobeat', 'juju', 'amapiano', 'highlife', 'soukous', 'gqom', 'bembe', 'samba'].map(id => RHYTHMS.find(r => r.id === id)))}</div><div class="btns"><a class="btn" href="#/rhythms">All ${RHYTHMS.length} rhythms</a></div></section>
<section class="sec deep"><h2>How a beat is built</h2><div class="steps4">${STORY.map((t, i) => `<div class="sc"><div class="mini">${t[3].map(k => `<div class="mr">${STORY_ROWS[k].split('').map(c => `<i class="${c === 'x' ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div><h3>${t[0]}</h3><p>${t[1]}</p><button class="btn line sp" data-s="${i}">Hear it</button></div>`).join('')}</div></section>
<section class="sec"><h2>Then take it apart</h2><div class="ways"><a href="#/studio"><b>Studio</b><span>Change every step, record it, share it.</span></a><a href="#/arranger"><b>Song</b><span>Join patterns into a full track.</span></a><a href="#/learn"><b>Learn</b><span>Ten short lessons you can hear.</span></a><a href="#/theory"><b>Theory</b><span>Scales, chords and an ear trainer.</span></a><a href="#/lab"><b>Sound lab</b><span>Nine voices and drum pads.</span></a></div></section>`;
    const draw = () => {
      const p = parts(); document.documentElement.style.setProperty('--n', Math.max(1, p.length)); document.documentElement.style.setProperty('--len', Math.max(4, [...me.name].length));
      $('#syls').innerHTML = p.map((s, i) => `<button class="syl t${s.tone}" data-i="${i}" aria-label="${s.text}, ${TONE[s.tone]}. Press to change."><span class="sq">${tileSvg(s.seed, s.seed % 2 ? 0 : 2)}</span><b>${nice(s.text)}</b></button>`).join('');
      $('#how').textContent = !p.length ? 'Type any name to begin.' : p[0].guessed && !p.some(s => s.moved) ? 'Without tone marks this tune is a guess. Press a square to move it up or down until it sounds like how your mother calls you.' : 'Yoruba speaks in three notes and the talking drum copies them. Press a square to move it.';
      const W = innerWidth, cols = W < 700 ? 6 : 12, rows = W < 700 ? 4 : 3;
      $('#cloth').style.setProperty('--cols', cols); $('#cloth').innerHTML = p.length ? Array.from({ length: cols * rows }, (_, k) => { const x = k % cols, y = k / cols | 0, i = (x + y * 2) % p.length; return `<span data-s="${i}">${tileSvg(p[i].seed, (x + y + p[i].seed) % 5)}</span>`; }).join('') : '';
      $$('[data-beat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.beat === me.beat)); $('#nplay').disabled = !p.length;
      $$('.syl').forEach(b => b.onclick = () => { const i = +b.dataset.i, t = (p[i].tone + 1) % 3; me.tones = p.map((s, k) => k === i ? t : s.moved ? s.tone : me.tones[k] ?? '-').join(''); saveMe(); draw(); refresh(); if (!(engine.playing && S.talk)) { applyFx(); engine.talk(ctxTime() + .01, S.root % 12 + 52, t, t, .4); } $$('.syl')[i].focus(); });
      updatePlayState();
    };
    const refresh = () => { if (engine.playing && S.talk) { const b = S.bpm, same = S.id === me.beat; S = nameState(); if (same) S.bpm = b; save(); updatePlayer(); } };
    $('#nm').oninput = e => { const v = nice(e.target.value.normalize('NFC')); if (v !== e.target.value && !e.isComposing) e.target.value = v; me.name = e.target.value.normalize('NFC'); me.tones = ''; saveMe(); draw(); refresh(); };
    $('#nm').onfocus = e => e.target.select();
    $('#nplay').onclick = () => { if (engine.playing && S.talk) { engine.stop(); updatePlayState(); } else playName(); };
    $$('[data-beat]').forEach(b => b.onclick = () => { me.beat = b.dataset.beat; saveMe(); draw(); playName(); });
    $('#nlink').onclick = async () => { const u = `${location.origin}${location.pathname}#/?n=${encodeURIComponent(me.name)}&t=${parts().map(s => s.tone).join('')}&b=${me.beat}`; try { await navigator.clipboard.writeText(u); $('#msg').textContent = 'Link copied. Anyone who opens it hears your name.'; } catch { prompt('Copy this link', u); } };
    $('#ncloth').onclick = () => saveCloth();
    const off = engine.on((i, c) => {
      if (!$('#syls')) return off(); if (i == null || !S.talk) return; const h = S.talk[c % S.talk.length]; if (!h) return;
      $$('.syl.hit,.cloth .hit').forEach(e => e.classList.remove('hit')); $$('.syl')[h.i]?.classList.add('hit'); $$(`.cloth [data-s="${h.i}"]`).forEach(e => e.classList.add('hit'));
    });
    $$('.sp').forEach(b => b.onclick = () => { const k = STORY[+b.dataset.s][3], dr = {}; DRUMS.forEach(d => dr[d.id] = k.includes(d.id) ? STORY_ROWS[d.id] : ''); S = { ...toState({ id: 'story', name: STORY[+b.dataset.s][0], bpm: 112, len: 16, div: 4, swing: 0, drums: dr, bass: +b.dataset.s === 3 ? '0 . . . . . 0 . 3 . . . 2 . . .' : '', lead: '', root: 0, scale: 'Natural minor' }), progIdx: S.progIdx }; songPos = null; engine.stop(); engine.start(cur); applyFx(); updatePlayer(); });
    draw(); bindAlbums();
  },
  studio() {
    updatePlayer(); const s = S;
    app.innerHTML = `<h2>Studio <span class="meta" id="sname">${s.name}</span></h2>
<div class="panel bar"><button class="btn" id="playBtn">Play</button>
<label class="f">Tempo <input type="number" id="bpm" min="50" max="200" value="${s.bpm}" style="width:80px"></label>
<label class="f">Swing <input type="range" id="swing" min="0" max="0.5" step="0.01" value="${s.swing}"></label>
<label class="f">Key <select id="root">${rootOpts(s.root)}</select></label>
<label class="f">Scale <select id="scale">${opts(Object.keys(SCALES).map(k => [k, k]), s.scaleName)}</select></label>
<label class="f">Preset <select id="preset"><option value="">Choose…</option>${opts(RHYTHMS.map(r => [r.id, r.name]), '')}</select></label>
<label class="f">Lead <select id="lkind"><option value="pluck">Pluck</option><option value="soft">Soft</option><option value="organ">Organ</option><option value="square">Chip square</option><option value="bell">Bell</option><option value="pad">Pad</option></select></label>
<button class="btn ghost sm" id="clear">Clear</button><button class="btn ghost sm" id="rec">Record</button><button class="btn ghost sm" id="share">Copy share link</button><button class="btn ghost sm" id="tap">Tap tempo</button><button class="btn ghost sm" id="addsong">Add to song</button>${s.talk ? `<button class="btn ghost sm" id="notalk">Take ${s.talkName} off</button>` : ''}</div>
<div class="panel"><div class="seq" id="seq"></div></div>
<div class="panel bar"><label class="f"><span><input type="checkbox" id="chon"> Chord pad</span><select id="prog">${opts(PROGRESSIONS.map((p, i) => [i, p[0]]), s.progIdx)}</select></label>
${[['cutoff', 'Filter', 400, 12000, 50], ['delay', 'Echo', 0, 0.6, 0.01], ['reverb', 'Reverb', 0, 0.8, 0.01], ['volume', 'Volume', 0, 1, 0.01]].map(([k, l, a, b, st]) => `<label class="f">${l}<input type="range" data-fx="${k}" min="${a}" max="${b}" step="${st}" value="${fx[k]}"></label>`).join('')}</div>
<p class="meta">Tip: click a drum step to cycle off → hit → accent. On bass and lead rows it cycles scale degrees. Keys <kbd>A</kbd>–<kbd>K</kbd> play the lead live.</p><div class="msg" id="msg"></div>`;
    renderSeq(); $('#chon').checked = s.chords.on; $('#lkind').value = s.lead.kind;
    $('#notalk') && ($('#notalk').onclick = () => { delete S.talk; save(); pages.studio(); });
    $('#playBtn').onclick = toggle; $('#playBtn').textContent = engine.playing ? 'Stop' : 'Play';
    $('#bpm').onchange = e => { S.bpm = Math.max(50, Math.min(200, +e.target.value || 100)); save(); };
    $('#swing').oninput = e => { S.swing = +e.target.value; save(); };
    $('#root').onchange = e => { S.root = +e.target.value; save(); };
    $('#scale').onchange = e => { S.scaleName = e.target.value; save(); };
    $('#lkind').onchange = e => { S.lead.kind = e.target.value; save(); };
    $('#chon').onchange = e => { S.chords.on = e.target.checked; save(); }; $('#prog').onchange = e => { S.progIdx = +e.target.value; save(); };
    $('#preset').onchange = e => { const r = RHYTHMS.find(x => x.id === e.target.value); if (r) { S = { ...toState(r), progIdx: S.progIdx, chords: { on: S.chords.on, list: [] } }; save(); pages.studio(); } };
    $('#clear').onclick = () => { const n = emptyState(); S = { ...n, bpm: S.bpm, root: S.root, scaleName: S.scaleName, progIdx: S.progIdx }; save(); pages.studio(); };
    $$('[data-fx]').forEach(e => e.oninput = () => { fx[e.dataset.fx] = +e.value; applyFx(); });
    $('#share').onclick = async () => { const u = location.origin + location.pathname + '#/studio?p=' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); try { await navigator.clipboard.writeText(u); $('#msg').textContent = 'Link copied. Anyone who opens it gets your pattern.'; } catch { prompt('Copy this link', u); } };
    let taps = []; $('#tap').onclick = () => { const n = performance.now(); taps = taps.filter(x => n - x < 2500); taps.push(n); if (taps.length > 1) { const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); S.bpm = Math.max(50, Math.min(200, Math.round(60000 / iv))); $('#bpm').value = S.bpm; save(); } };
    $('#addsong').onclick = () => { song.push({ name: S.name, bars: 2, pat: JSON.parse(JSON.stringify(S)) }); saveSong(); $('#msg').textContent = `Added "${S.name}" to your song (${song.length} section${song.length > 1 ? 's' : ''}). Open Arranger to edit.`; };
    let recording = false;
    $('#rec').onclick = async () => {
      if (!recording) { if (!engine.playing) toggle(); engine.record(); recording = true; $('#rec').textContent = 'Stop & save'; $('#rec').classList.add('rec'); }
      else { const b = await engine.stopRecord(); recording = false; $('#rec').textContent = 'Record'; $('#rec').classList.remove('rec'); if (b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `sonara-${S.id || 'loop'}.webm`; a.click(); $('#msg').textContent = 'Saved your recording as a .webm audio file.'; } }
    };
  },
  rhythms() {
    let tag = 'All', q = '';
    const tags = ['All', ...new Set(RHYTHMS.map(r => r.tag))];
    app.innerHTML = `<h2>Rhythms</h2><p class="lead">Simplified teaching versions of each style. They show the core feel, not a note-for-note copy of any record. Press a cloth to play it, then open it in the studio to take it apart.</p>
<input id="q" type="search" placeholder="Search by name or country" aria-label="Search rhythms"><div class="chips" id="tags">${tags.map(t => `<button class="chip${t === 'All' ? ' on' : ''}" data-t="${t}">${t}</button>`).join('')}</div><div class="grid4" id="rg" style="margin-top:16px"></div><p class="meta" id="rn" style="margin-top:12px"></p>`;
    const draw = () => { const list = RHYTHMS.filter(r => (tag === 'All' || r.tag === tag) && (!q || (r.name + r.region + r.tag + r.blurb).toLowerCase().includes(q))); $('#rg').innerHTML = list.map(r => `<div style="position:relative">${albums([r])}<button class="btn ghost sm" data-o="${r.id}" style="margin-top:6px;width:100%;justify-content:center">Open in studio</button></div>`).join('') || '<div class="card"><p>No rhythms match that search.</p></div>'; $('#rn').textContent = `${list.length} rhythm${list.length === 1 ? '' : 's'}`; bindAlbums(); updatePlayState();
      $$('[data-o]').forEach(b => b.onclick = () => { const r = RHYTHMS.find(x => x.id === b.dataset.o); S = { ...toState(r), progIdx: S.progIdx, chords: { on: false, list: [] } }; save(); pushRecent(r.id); location.hash = '#/studio'; }); };
    draw(); $('#q').oninput = e => { q = e.target.value.toLowerCase(); draw(); }; $$('#tags .chip').forEach(c => c.onclick = () => { $$('#tags .chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); tag = c.dataset.t; draw(); });
  },
  theory() {
    let root = 0, sc = 'Major', ch = 'Major', cr = 0, pr = 0, pk = 0;
    app.innerHTML = `<h2>Theory</h2><p class="lead">Press the notes. Learn by hearing.</p>
<div class="panel"><h3>Scale explorer</h3><div class="bar" style="margin:10px 0"><label class="f">Root <select id="sr">${rootOpts(0)}</select></label><label class="f">Scale <select id="ss">${opts(Object.keys(SCALES).map(k => [k, k]), sc)}</select></label><button class="btn sm" id="sp">Play scale</button></div><div id="sx"></div></div>
<div class="panel"><h3>Chord builder</h3><div class="bar" style="margin:10px 0"><label class="f">Root <select id="cr">${rootOpts(0)}</select></label><label class="f">Type <select id="ct">${opts(Object.keys(CHORDS).map(k => [k, k]), ch)}</select></label><button class="btn sm" id="cp">Play chord</button><button class="btn ghost sm" id="ca">Arpeggio</button></div><div id="cx"></div></div>
<div class="panel"><h3>Progressions</h3><p class="meta">Played with the Studio's root key, as diatonic chords.</p><div class="grid" id="pg" style="margin-top:10px"></div></div>
<div class="panel"><h3>Ear trainer: name the interval</h3><div class="quiz-q" id="eq">Press Start.</div><div class="chips" id="eo"></div><div class="msg" id="em"></div><div class="btns"><button class="btn sm" id="es">Start / next</button><button class="btn ghost sm" id="er">Hear again</button><span class="meta" id="esc" style="align-self:center">Score 0 / 0</span></div></div>`;
    const drawScale = () => { const iv = SCALES[sc], notes = iv.map(i => root + i); $('#sx').innerHTML = piano(root, notes, 'sp1', 60, 14) + `<div class="chips">${iv.map(i => `<span class="chip on">${noteName(root + i)}</span>`).join('')}</div><p class="meta" style="margin-top:8px">${SCALE_FEEL[sc]} Steps from the root: ${iv.join(', ')} semitones.</p>`; bindPiano('sp1', 'pluck'); };
    const drawChord = () => { const iv = CHORDS[ch], notes = iv.map(i => cr + i); $('#cx').innerHTML = piano(cr, notes, 'cp1', 60, 14) + `<p class="meta">${noteName(cr)} ${ch}: ${iv.map(i => noteName(cr + i)).join(' – ')}</p>`; bindPiano('cp1', 'pluck'); };
    $('#sr').onchange = e => { root = +e.target.value; drawScale(); }; $('#ss').onchange = e => { sc = e.target.value; drawScale(); };
    $('#sp').onclick = () => { const t = ctxTime() + .05; applyFx(); [...SCALES[sc], 12].forEach((i, k) => engine.lead(t + k * 0.28, 60 + root + i, 0.4)); };
    $('#cr').onchange = e => { cr = +e.target.value; drawChord(); }; $('#ct').onchange = e => { ch = e.target.value; drawChord(); };
    $('#cp').onclick = () => { applyFx(); engine.chord(ctxTime() + .03, CHORDS[ch].map(i => 60 + cr + i), 1.4); };
    $('#ca').onclick = () => { const t = ctxTime() + .05; applyFx(); CHORDS[ch].forEach((i, k) => engine.lead(t + k * .22, 60 + cr + i, .5)); };
    $('#pg').innerHTML = PROGRESSIONS.map((p, i) => `<div class="card"><h3>${p[0]}</h3><p>${p[2]}</p><button class="btn sm" data-pp="${i}">Play</button></div>`).join('');
    $$('[data-pp]').forEach(b => b.onclick = () => { const p = PROGRESSIONS[+b.dataset.pp], sca = SCALES[p[3] === 'minor' ? 'Natural minor' : 'Major'], t = ctxTime() + .05; applyFx(); p[1].forEach((d, k) => engine.chord(t + k * 1.1, diatonicChord(0, sca, d).map(n => S.root + 55 + n), 1.0)); });
    drawScale(); drawChord();
    let score = 0, tot = 0, ans = null, a = 0, b2 = 0, done = true;
    const play = () => { const t = ctxTime() + .03; applyFx(); engine.lead(t, a, .6); engine.lead(t + .7, b2, .6); };
    $('#es').onclick = () => { const pick = INTERVALS[Math.floor(Math.random() * INTERVALS.length)]; ans = pick[0]; a = 55 + Math.floor(Math.random() * 12); b2 = a + pick[1]; done = false; $('#eq').textContent = 'Which interval is this?'; $('#em').textContent = ''; $('#eo').innerHTML = INTERVALS.map(i => `<button class="chip" data-a="${i[0]}">${i[0]}</button>`).join(''); play();
      $$('#eo .chip').forEach(c => c.onclick = () => { if (done) return; done = true; tot++; const ok = c.dataset.a === ans; if (ok) score++; $('#em').style.color = ok ? '#1d6b3a' : '#a8240c'; $('#em').textContent = ok ? `Correct: ${ans}. Think of ${INTERVAL_SONGS[ans]}.` : `It was ${ans}. Think of ${INTERVAL_SONGS[ans]}.`; $('#esc').textContent = `Score ${score} / ${tot}`; }); };
    $('#er').onclick = () => { if (ans) play(); };
  },
  lab() {
    let kind = 'pluck';
    app.innerHTML = `<h2>Sound lab</h2><p class="lead">Play it yourself. Pick a voice, shape it with the filter, echo and reverb.</p>
<div class="panel"><div class="chips" id="kinds">${[['pluck', 'Pluck'], ['soft', 'Soft'], ['organ', 'Organ'], ['square', 'Chip square'], ['bell', 'Bell'], ['pad', 'Pad'], ['kalimba', 'Kalimba'], ['bass', 'Bass'], ['chord', 'Chord']].map(([k, l], i) => `<button class="chip${i ? '' : ' on'}" data-k="${k}">${l}</button>`).join('')}</div>${piano(0, [], 'lp', 48, 21)}<p class="meta">Computer keyboard: <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> <kbd>F</kbd> <kbd>G</kbd> <kbd>H</kbd> <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> play C to D, with <kbd>W</kbd> <kbd>E</kbd> <kbd>T</kbd> <kbd>Y</kbd> <kbd>U</kbd> <kbd>O</kbd> for sharps.</p></div>
<div class="panel bar">${[['cutoff', 'Filter', 400, 12000, 50], ['delay', 'Echo', 0, 0.6, 0.01], ['reverb', 'Reverb', 0, 0.8, 0.01], ['volume', 'Volume', 0, 1, 0.01]].map(([k, l, a, b, st]) => `<label class="f">${l}<input type="range" data-fx="${k}" min="${a}" max="${b}" step="${st}" value="${fx[k]}"></label>`).join('')}</div>
<div class="panel"><h3>Drum pads</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr));margin-top:10px">${DRUMS.map(d => `<button class="btn pad" data-d="${d.id}">${d.name}</button>`).join('')}</div></div>`;
    bindPiano('lp', () => kind); $$('#kinds .chip').forEach(c => c.onclick = () => { $$('#kinds .chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); kind = c.dataset.k; });
    $$('[data-fx]').forEach(e => e.oninput = () => { fx[e.dataset.fx] = +e.value; applyFx(); });
    $$('[data-d]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); applyFx(); engine.drum(b.dataset.d, ctxTime() + .005, 1.1); }));
    labKind = () => kind;
  },
  arranger() {
    const draw = () => {
      app.innerHTML = `<h2>Arranger</h2><p class="lead">Chain patterns into a full song. Add sections from the Studio ("Add to song") or from any rhythm below, set how many bars each plays, and press play.</p>
<div class="panel bar"><button class="btn" id="songBtn">${songPos ? 'Stop' : 'Play song'}</button><label class="f"><span><input type="checkbox" id="loop"${songLoop ? ' checked' : ''}> Loop</span></label><label class="f">Add preset <select id="addp"><option value="">Choose…</option>${opts(RHYTHMS.map(r => [r.id, r.name]), '')}</select></label><button class="btn ghost sm" id="rec2">Record song</button><button class="btn ghost sm" id="clrs">Clear song</button><span class="meta" id="tot"></span></div>
<div id="sl">${song.length ? '' : '<div class="card"><p>Your song is empty. Pick a preset above to start.</p></div>'}${song.map((it, i) => `<div class="panel sg" data-i="${i}"><div class="bar"><b>${i + 1}. ${it.name}</b><span class="meta">${it.pat.bpm} BPM</span><label class="f">Bars <input type="number" min="1" max="16" value="${it.bars}" data-b="${i}" style="width:64px"></label><button class="btn ghost sm" data-u="${i}">Up</button><button class="btn ghost sm" data-d="${i}">Down</button><button class="btn ghost sm" data-e="${i}">Edit in studio</button><button class="btn ghost sm" data-x="${i}">Remove</button></div></div>`).join('')}</div><div class="msg" id="msg"></div>`;
      const tot = () => { const secs = song.reduce((a, it) => a + it.bars * it.pat.length / (it.pat.div || 4) * 60 / it.pat.bpm * (it.pat.div === 3 ? 1 : 1), 0); $('#tot').textContent = song.length ? `Length about ${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}` : ''; }; tot();
      $('#songBtn').onclick = () => { if (songPos) songStop(); else { songPlay(); $('#songBtn').textContent = 'Stop'; } };
      $('#loop').onchange = e => { songLoop = e.target.checked; };
      $('#addp').onchange = e => { const r = RHYTHMS.find(x => x.id === e.target.value); if (r) { song.push({ name: r.name, bars: 4, pat: toState(r) }); saveSong(); draw(); } };
      $('#clrs').onclick = () => { songStop(); song = []; saveSong(); draw(); };
      $$('[data-b]').forEach(e => e.onchange = () => { song[+e.dataset.b].bars = Math.max(1, Math.min(16, +e.value || 1)); saveSong(); tot(); });
      $$('[data-x]').forEach(b => b.onclick = () => { song.splice(+b.dataset.x, 1); saveSong(); songStop(); draw(); });
      $$('[data-u]').forEach(b => b.onclick = () => { const i = +b.dataset.u; if (i > 0) { [song[i - 1], song[i]] = [song[i], song[i - 1]]; saveSong(); draw(); } });
      $$('[data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.d; if (i < song.length - 1) { [song[i + 1], song[i]] = [song[i], song[i + 1]]; saveSong(); draw(); } });
      $$('[data-e]').forEach(b => b.onclick = () => { S = JSON.parse(JSON.stringify(song[+b.dataset.e].pat)); S.progIdx = S.progIdx ?? 0; save(); location.hash = '#/studio'; });
      let rec = false; $('#rec2').onclick = async () => { if (!rec) { if (!song.length) return; songLoop = false; $('#loop').checked = false; songPlay(); $('#songBtn').textContent = 'Stop'; engine.record(); rec = true; $('#rec2').textContent = 'Stop & save'; $('#rec2').classList.add('rec'); } else { const b = await engine.stopRecord(); rec = false; songStop(); $('#rec2').textContent = 'Record song'; $('#rec2').classList.remove('rec'); if (b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sonara-song.webm'; a.click(); $('#msg').textContent = 'Saved your song as a .webm audio file.'; } } };
      emitSong();
    };
    draw();
  },
  learn() {
    app.innerHTML = `<h2>Learn</h2><p class="lead">Ten short lessons. Each one plays a real example you can then open and edit.</p><div class="grid">${LESSONS.map((l, i) => `<div class="card"><span class="tag">Lesson ${i + 1}</span><h3>${l.t}</h3><p>${l.body}</p><div class="btns"><button class="btn sm" data-l="${i}">Hear it</button>${l.demo.rhythm ? `<button class="btn ghost sm" data-lo="${i}">Open in studio</button>` : `<a class="btn ghost sm" href="#/theory">Open in theory</a>`}</div></div>`).join('')}</div>`;
    $$('[data-l]').forEach(b => b.onclick = () => { const d = LESSONS[+b.dataset.l].demo; if (d.rhythm) playRhythm(RHYTHMS.find(r => r.id === d.rhythm)); else { const t = ctxTime() + .05; applyFx(); if (d.scale) [...SCALES[d.scale], 12].forEach((i, k) => engine.lead(t + k * .28, 62 + i, .4)); else engine.chord(t, CHORDS[d.chord].map(i => 60 + i), 1.4); } });
    $$('[data-lo]').forEach(b => b.onclick = () => { const r = RHYTHMS.find(x => x.id === LESSONS[+b.dataset.lo].demo.rhythm); S = { ...toState(r), progIdx: S.progIdx, chords: { on: false, list: [] } }; save(); location.hash = '#/studio'; });
  },
  about() {
    app.innerHTML = `<h2>About SONARA</h2><p class="lead">A music studio with no recordings in it. Your browser makes every sound while you listen.</p>
<div class="grid"><div class="card"><h3>The talking drum</h3><p>Yoruba uses three tones, so the same letters can mean different things. A dùndún player squeezes the ropes to tighten the skin and copies the tune of speech. SONARA reads tone marks when you type them, and says so when it is only guessing.</p></div>
<div class="card"><h3>The cloth</h3><p>Adire is Yoruba indigo cloth. The pattern is where the dye could not reach. These cloths are drawn by code: a rhythm’s cloth is its real drum pattern, and a name’s cloth has one square for each syllable.</p></div>
<div class="card"><h3>The sounds</h3><p>Kicks are falling sine waves, snares and hats are filtered noise, bass and leads are oscillators, and the echo of the room is made from noise too.</p></div>
<div class="card"><h3>The rhythms</h3><p>They are simple teaching versions that show how each style feels. They are not copied from any song. Your work is saved in your own browser.</p></div></div>
<p class="meta">Built by Afolabi Peter with plain JavaScript and Web Audio.</p>`;
  },
};
let labKind = () => 'pluck';
function renderSeq() {
  const s = S, drumById = Object.fromEntries(DRUMS.map(d => [d.id, d]));
  const rows = [...s.tracks.map(t => ({ k: 'd', t, name: drumById[t.id].name, color: drumById[t.id].color })), { k: 'm', t: s.bass, name: 'Bass', color: '#22318a', which: 'bass' }, { k: 'm', t: s.lead, name: 'Lead', color: '#22318a', which: 'lead' }];
  $('#seq').innerHTML = rows.map((r, ri) => `<div class="row"><div class="rl"><button data-m="${ri}" class="${r.t.mute ? 'm' : ''}">M</button>${r.name}<input type="range" class="vol" data-v="${ri}" min="0" max="1.5" step="0.05" value="${r.t.vol}" aria-label="${r.name} volume"></div><div class="steps" style="grid-template-columns:repeat(${s.length},1fr);grid-auto-flow:row">${r.t.steps.map((v, i) => `<button class="st ${v != null && (r.k === 'm' || v !== 0) ? 'on' : ''} ${v === 2 ? 'acc' : ''}" data-r="${ri}" data-i="${i}" style="--c:${r.color}" aria-label="${r.name} step ${i + 1}">${r.k === 'm' && v != null ? v + 1 : ''}</button>`).join('')}</div></div>`).join('');
  $$('.st').forEach(b => b.onclick = () => {
    const r = rows[+b.dataset.r], i = +b.dataset.i;
    if (r.k === 'd') { r.t.steps[i] = (r.t.steps[i] + 1) % 3; if (r.t.steps[i]) { applyFx(); engine.drum(r.t.id, ctxTime() + .005, r.t.steps[i] === 2 ? 1.2 : .8); } }
    else { const v = r.t.steps[i]; r.t.steps[i] = v == null ? 0 : v >= 6 ? null : v + 1; if (r.t.steps[i] != null) { const sc = SCALES[S.scaleName], d = r.t.steps[i], oct = r.which === 'bass' ? 2 : 4; const m = S.root + 12 * (oct + 1) + sc[d % sc.length] + 12 * Math.floor(d / sc.length); applyFx(); r.which === 'bass' ? engine.bass(ctxTime() + .005, m, .4) : engine.lead(ctxTime() + .005, m, .5, 1, S.lead.kind); } }
    const v = r.t.steps[i]; b.className = 'st' + (v != null && (r.k === 'm' || v !== 0) ? ' on' : '') + (v === 2 ? ' acc' : ''); if (r.k === 'm') b.textContent = v != null ? v + 1 : ''; save();
  });
  $$('.vol').forEach(e => e.oninput = () => { rows[+e.dataset.v].t.vol = +e.value; save(); });
  $$('[data-m]').forEach(b => b.onclick = () => { const r = rows[+b.dataset.m]; r.t.mute = !r.t.mute; b.classList.toggle('m', r.t.mute); save(); });
}
function toast(t) { const m = $('#msg'); if (m) m.textContent = t; }
const KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14 };
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const h = location.hash; if (!/studio|lab/.test(h)) { if (e.code === 'Space' && !/button|a/i.test(e.target.tagName)) { e.preventDefault(); toggle(); } return; }
  if (e.code === 'Space') { e.preventDefault(); toggle(); return; }
  const k = KEYMAP[e.key.toLowerCase()]; if (k != null) note(60 + k, /lab/.test(h) ? labKind() : 'pluck');
});
function route() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), p = path.split('/')[0] || 'home', page = pages[p] ? p : 'home';
  $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#/' + (page === 'home' ? '' : page)));
  if (page === 'studio' && location.hash.includes('?p=')) { try { const o = JSON.parse(decodeURIComponent(escape(atob(location.hash.split('?p=')[1])))); if (o && o.tracks && o.length) { S = o; save(); } } catch {} history.replaceState(null, '', '#/studio'); }
  if (page === 'home' && qs) { const q = new URLSearchParams(qs); if (q.get('n')) { me = { name: q.get('n').slice(0, 18), tones: (q.get('t') || '').replace(/[^012]/g, '').slice(0, 8), beat: BEATS.includes(q.get('b')) ? q.get('b') : 'juju' }; } history.replaceState(null, '', '#/'); }
  document.body.dataset.page = page; pages[page](); scrollTo(0, 0); updatePlayer(); document.title = page === 'home' ? 'SONARA, your name is already a song' : `${NAV.find(n => n[0] === page)[1]}, SONARA`;
}
addEventListener('hashchange', route); route();
