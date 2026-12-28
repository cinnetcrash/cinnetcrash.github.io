'use strict';
{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
const IC = {
  food: '<path fill="#e0473a" d="M12 7c4-3 9 0 8 6-1 5-5 9-8 8-3 1-7-3-8-8-1-6 4-9 8-6z"/><path stroke="#8fae4a" stroke-width="2.6" fill="none" stroke-linecap="round" d="M12 7c0-2 1-4 4-5"/>',
  wood: '<path fill="#a06a3a" d="M3 9l13-5 5 3v8L8 20l-5-3z"/><ellipse cx="6" cy="14" rx="4" ry="5" fill="#e6bd84"/><ellipse cx="6" cy="14" rx="1.8" ry="2.4" fill="#a06a3a"/>',
  stone: '<path fill="#f4ead0" d="M4 10l6-6 8 2 3 8-4 6H6l-3-5z"/><path fill="#bba982" d="M10 13l11 1-4 6H6z"/>',
  flint: '<path fill="#85889c" d="M13 2l6 9-6 11-7-9z"/><path fill="#2f2e38" d="M13 2l6 9-6 11z"/>',
  faith: '<path fill="#ffd98a" d="M4 3h16v6h-5v13H9V9H4z"/><path fill="#d79b45" d="M15 9h5V3h-3v5h-3v14h1z"/>',
  meyve: '<circle cx="8" cy="14" r="5" fill="#b3263a"/><circle cx="16" cy="15" r="5" fill="#d43a4c"/><circle cx="12" cy="8" r="5" fill="#c4304a"/><circle cx="10.500" cy="6.500" r="1.300" fill="#ffc0bc"/>',
  elma: '<path fill="#e0402f" d="M12 8c4-3 8-1 8 4 0 5-4 9-8 8-4 1-8-3-8-8 0-5 4-7 8-4z"/><path stroke="#6b4320" stroke-width="2" fill="none" stroke-linecap="round" d="M12 8V4"/><path fill="#8fae4a" d="M13 5c2-3 5-2 6-2-1 3-3 4-6 2z"/>',
  tahil: '<path stroke="#b48a34" stroke-width="2" d="M12 22V9M7 22l2-11M17 22l-2-11"/><g fill="#f0c95c"><ellipse cx="12" cy="6" rx="2.400" ry="4.600"/><ellipse cx="7.500" cy="9" rx="2.200" ry="4" transform="rotate(-14 7.500 9)"/><ellipse cx="16.500" cy="9" rx="2.200" ry="4" transform="rotate(14 16.500 9)"/></g>',
  un: '<path fill="#e2caa0" d="M6 9h12l2 9c0 3-2 4-8 4s-8-1-8-4z"/><path fill="#b98a4c" d="M7 7h10l1 3H6z"/><ellipse cx="12" cy="6" rx="5" ry="2.600" fill="#fffaf0"/>',
  ekmek: '<path fill="#a8662a" d="M2 14c0-5 5-7 10-7s10 2 10 7c0 4-3 5-10 5S2 18 2 14z"/><path fill="#e8b068" d="M4 13c0-3 4-4.500 8-4.500s8 1.500 8 4.500-3 3.500-8 3.500-8-.500-8-3.500z"/><path stroke="#a8662a" stroke-width="1.800" stroke-linecap="round" d="M8 10l2 4M12 9.500l2 4M16 10l1 3"/>',
  et: '<path fill="#a8452e" d="M4 12c0-5 5-8 9-7s6 5 4 9-6 6-9 5-4-3-4-7z"/><ellipse cx="10" cy="11" rx="3.500" ry="2.800" fill="#e08a70"/><path stroke="#f4ead0" stroke-width="3" stroke-linecap="round" d="M16 16l5 5"/>',
  balik: '<path fill="#8fc0c8" d="M2 12c4-6 11-6 15-1l5-4v10l-5-4c-4 5-11 5-15-1z"/><circle cx="7" cy="11" r="1.300" fill="#24302e"/><path stroke="#e6f4f2" stroke-width="1.500" fill="none" d="M10 8.500c1.500 2 1.500 5 0 7"/>',
  su: '<path fill="#5fb4d0" d="M12 2c5 7 7 10 7 13a7 7 0 01-14 0c0-3 2-6 7-13z"/><path stroke="#e0f6fb" stroke-width="2" fill="none" stroke-linecap="round" d="M8.500 15c0 2 1 3.500 3 4"/>',
  sarap: '<path fill="#b5623c" d="M8 3h8v3c3 2 4 5 4 8 0 5-3 8-8 8s-8-3-8-8c0-3 1-6 4-8z"/><ellipse cx="12" cy="4" rx="4" ry="1.500" fill="#f0b040"/><path stroke="#f4dcb0" stroke-width="1.600" fill="none" d="M5 13l3 2 3-2 3 2 3-2 2 2"/>',
  mizrak: '<path stroke="#a06a3a" stroke-width="2.600" stroke-linecap="round" d="M3 21L16 8"/><path fill="#c9cede" d="M22 2l-2 8-6-6z"/>',
  ok: '<path stroke="#d9b87c" stroke-width="2" stroke-linecap="round" d="M5 19L18 6"/><path fill="#c9cede" d="M22 2l-2 6-4-4z"/><path stroke="#e0473a" stroke-width="2.200" stroke-linecap="round" d="M2 18l4-1 1-4M5 22l1-4 4-1"/>',
  pop: '<circle cx="12" cy="7" r="4.5" fill="#fdf0d8"/><path fill="#fdf0d8" d="M4 21c0-6 3-8.500 8-8.500s8 2.500 8 8.500z"/>',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const YUZ = v => { const m = v >= 60 ? 'M7.500 14c2 3.500 7 3.500 9 0' : v >= 40 ? 'M8 15.500h8' : 'M7.500 17c2-3.500 7-3.500 9 0'; return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${v >= 60 ? '#b9d45a' : v >= 40 ? '#ffd25e' : '#f08050'}"/><circle cx="8.500" cy="10" r="1.500" fill="#3a1a10"/><circle cx="15.500" cy="10" r="1.500" fill="#3a1a10"/><path d="${m}" stroke="#3a1a10" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`; };
const cost = c => `<div class="cost">${Object.entries(c).map(([k, v]) => `<span data-r="${k}" data-v="${v}">${svg(k)}${v}</span>`).join('')}</div>`;

// ---- simgeler: oyundaki görsellerden ----
const icons = {};
function icon(k) {
  const ky = k === 'kulube' ? k + evK() : B[k] && B[k].kad ? k + kad() : k === 'atesk' ? 'ates' : k; if (icons[ky]) return icons[ky]; const c = mk(112, 96), x = c.getContext('2d'); x.translate(56, 72);
  if (U[k]) { const z = U[k].at ? 1.75 : HIDE[k] ? 2.35 : 2.7; x.scale(z, z); x.translate(0, U[k].at ? 11 : HIDE[k] ? 7 : 4); const g = G; G = { t: 0 }; drawUnit(x, { x: 0, y: 0, f: 1, k, id: 3, team: 0, st: 'idle' }, 0); G = g; }
  else if (k === 'tapinak') { x.scale(.6, .6); x.translate(0, 0); drawTemple(x, 0, 0, 1, ['tilki', 'boga']); }
  else if (B[k]) { const s = k === 'tarla' ? BS.tarla(2) : bSpr({ k, id: 0 }), z = Math.min(108 / s.w, 92 / s.h); x.setTransform(1, 0, 0, 1, 56, 48); x.drawImage(s.c, -s.w * z / 2, -s.h * z / 2, s.w * z, s.h * z); }
  else if (TOT[k]) { x.translate(0, 18); tpillar(x, 0, 0, 82, k); }
  else if (k === 'atesk') flame(x, 0, 10, 2, 1);
  else if (k === 'cag') { tpillar(x, -20, 14, 66); tpillar(x, 20, 14, 66); }
  else if (k === 'goc') { x.scale(.4, .4); drawHoyuk(x, { t0: -99, n: 8 }, 0, 8); }
  else { x.scale(3, 3); x.translate(0, -4); const t = { pisirme: 'food', orak: 'food', maya: 'faith', suru: 'food', balta: 'wood', kizak: 'stone', kerpic: 'stone', harc: 'stone' }[k];   // bilgi simgeleri
    if (k === 'uc' || k === 'silah' || k === 'bakir' || k === 'tunc' || k === 'tuncal' || k === 'demirci') { line(x, '#8a6239', 2.4, -10, 8, 6, -8); poly(x, { uc: '#d9dcea', tunc: '#e0b048', tuncal: '#e0b048', demirci: '#b9c2cc' }[k] || '#f0913e', 4, -10, 13, -14, 9, -4); }
    else if (k === 'comlek') { ell(x, '#c8683c', 0, 0, 10, 10); ell(x, '#5a2a18', 0, -8, 6, 2.6); line(x, '#f0c090', 1.6, -9, 0, -4, 3, 0, 0, 4, 3, 9, 0); }
    else if (k === 'yilkici') { x.scale(.72, .72); x.translate(-1, 12); const g = G; G = { t: 0 }; drawUnit(x, { x: 0, y: 0, f: 1, k: 'yilki', id: 1, team: 2, st: '' }, 0); G = g; }
    else if (k === 'nal') { x.strokeStyle = '#b9c2cc'; x.lineWidth = 4.4; x.beginPath(); x.arc(0, -1, 8, 2.2, .94); x.stroke(); for (const a of [2.7, 3.7, 4.7, 5.7, .4]) ell(x, '#3a3230', Math.cos(a) * 8, -1 + Math.sin(a) * 8, 1, 1); }
    else if (k === 'kosum') { x.strokeStyle = '#8a5a30'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 0, 7.5, 10, 0, 0, 7); x.stroke(); line(x, '#e0b45c', 2, -7, -3, -12, 6); line(x, '#e0b45c', 2, 7, -3, 12, 6); }
    else if (k === 'zirh') { poly(x, '#aeb8c2', -9, -10, 9, -10, 11, 0, 7, 10, -7, 10, -11, 0); for (let j = 0; j < 4; j++) for (let i = -2; i < 3; i++) ell(x, j % 2 ? '#7d8893' : '#dfe6ec', i * 4 + j % 2 * 2 - 1, -7 + j * 4.6, 1.8, 2.2); }
    else if (k === 'deri') poly(x, '#c08a4e', -10, -10, 10, -10, 7, 0, 10, 10, 0, 7, -10, 10, -7, 0);
    else if (k === 'balta') { line(x, '#8a6239', 2.6, -6, 10, 4, -9); poly(x, '#d5d0c4', 0, -11, 13, -10, 12, -1, 3, -4); }
    else if (k === 'kurt') { x.translate(-1, 8); const g = G; G = { t: 0 }; drawUnit(x, { x: 0, y: 0, f: 1, k: 'kopek', id: 1, team: 0, st: '' }, 0); G = g; }
    else if (k === 'dans' || k === 'usta' || k === 'ofke' || k === 'bereket' || k === 'maya') flame(x, 0, 9, .75, k.length);
    else if (k === 'yagmur') { for (const [a, b] of [[-8, -4], [0, -8], [8, -4], [-4, 4], [5, 5]]) ell(x, '#8fd2e0', a, b, 2, 3.6); }
    else if (k === 'kizak') { line(x, '#8a6239', 2.4, -12, 6, 10, 6, 13, 2); tpillarLying(x); }
    else if (k === 'orak') { for (const a of [-5, 0, 5]) { line(x, '#b48a34', 1.4, a, 10, a * 1.4, -4); ell(x, '#ecc25c', a * 1.4, -7, 2, 4.4); } }
    else if (k === 'suru') sheep(x, 0, 8, 1); else if (k === 'kerpic') { for (const [a, b] of [[-11, 2], [1, 2], [-5, -6]]) { x.fillStyle = '#c99a62'; x.fillRect(a, b, 11, 7); } } else { ell(x, '#c4624a', 0, -2, 10, 6); flame(x, 0, 12, .4, 1); } }
  return icons[ky] = c.toDataURL();
}
function tpillarLying(x) { poly(x, '#efe3c2', -10, 4, 9, 4, 9, -3, -10, -3); poly(x, '#d6c59c', 5, 6, 10, 6, 10, -6, 5, -6); }

// ---- ses ----
const snd = { on: store.get('tt-snd') !== '0', ac: null, last: {} };
function ac() { if (!snd.on) return null; if (!snd.ac) try { const A = window.AudioContext || window.webkitAudioContext; const c = snd.ac = new A(); snd.g = c.createGain(); snd.g.gain.value = .5; sesKur(c, snd.g); const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; snd.nb = b; } catch { return null; } sesYukle(snd.ac); if (snd.ac.state === 'suspended') snd.ac.resume().catch(() => { }); return snd.ac; }
function tone(f, d, v = .2, ty = 'sine', f2 = f, at = 0) { const c = ac(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(snd.g); o.start(t); o.stop(t + d); }
function hiss(d, v, f, at = 0) { const c = ac(); if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = snd.nb; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(snd.g); s.start(t, Math.random() * .5, d); }
const drum = (at = 0, v = .5) => tone(110, .28, v, 'sine', 48, at);
const flute = (ns, v = .09) => ns.forEach((n, i) => tone(n, .42, v, 'triangle', n * 1.005, i * .16));
const kaval = (S, L, v = .4) => { if (!SES.buf.kaval) return false; for (const [h, at] of L) S('kaval', v, h, at, 1); return true; };
// haritadaki yeri olan sesler uzaktan kısık ve boğuk, yandan yönlü duyulur
function sfx(k, x, y, o) {
  const n = performance.now(); if (n - (snd.last[k] || 0) < 90) return; snd.last[k] = n; const c = ac(); if (!c) return;
  const [v, p, u] = x === undefined ? [1, 0, 0] : yerSes(x, y), S = (a, q, h, at, sbt) => cal(c, snd.g, a, q * v, h, at, p, u, sbt); if (v < .05) return;
  ({
    click() { S('tas', .22, 1.3) || tone(420, .06, .08, 'triangle', 300); }, order() { S('birak', .4) || drum(0, .18); },
    hit() { S(G.age > 4 && Math.random() < .7 ? 'metal' : 'vurus', .5) || hiss(.08, .16, 1800); if (Math.random() < .07) S('ini', .16, 1, .05); }, arrow() { S('ok', .4) || hiss(.1, .07, 3200); S('saplan', .3, 1.1, .27); },
    chop() { S('ot', .3) || hiss(.05, .08, 900); }, odun() { S('vurus4', .3, .72) || hiss(.05, .08, 900); }, tas() { S('tasdus', .3) || hiss(.05, .08, 900); }, su() { S('kova', .5) || hiss(.12, .06, 700); }, dus() { S('dus', .5); if (o) S('ini', .3); },
    agac() { S('devrik', .5) || hiss(.3, .1, 1400); S('dus', .5, .6, 1.5); }, spark() { S('kazma4', .8, 1.5); hiss(.12, .3, 4200); },
    bad() { S('birak', .5, .62) ? S('birak', .4, .55, .13) : tone(150, .18, .16, 'triangle', 100); }, built() { if (S('cekic', .6)) { S('cekic', .6, 1, .2); S('cekic', .7, 1, .4); S('birak', .5, .9, .62); } else { drum(0, .35); drum(.13, .35); } },
    good() { kaval(S, [[1, 0], [1.189, .17], [1.498, .34]], .32) || flute([392, 466, 587]); }, age() { for (let i = 0; i < 3; i++) S('davul', .9, 1, i * .3) || drum(i * .2); S('sevinc', .5, 1, .5); kaval(S, [[.75, .1], [.891, .4], [1.122, .7], [1.498, 1]], .36) || flute([294, 349, 440, 587, 698]); },
    raid() { for (let i = 0; i < 7; i++) S('davul', i % 3 ? .55 : .95, .92, i * .24) || drum(i * .17, i % 3 ? .35 : .6); S('nara', .42, 1, .45) || tone(174, 1.1, .07, 'sawtooth', 155, .1); S('nara', .34, .94, 1.35); }, night() { S('kurt', .5) || (tone(330, 1.3, .1, 'sine', 520), tone(520, 1, .08, 'sine', 300, 1.1)); },
    gom() { for (let i = 0; i < 5; i++) S('kurek', .7, .9, i * .75) || hiss(.4, .1, 600, i * .7); for (const i of [.5, 1.6, 2.9]) S('tasdus', .5, .7, i); for (let i = 0; i < 4; i++) S('davul', .8, .85, 3.9 + i * .42) || drum(3.9 + i * .42); S('sevinc', .5, 1, 4.6); },
  })[k]?.();
}
// ---- müzik: gündüz, gece ve akın parçaları; sahne değişince biri kısılır öbürü açılır ----
const mz = { v: +(store.get('tt-muz') ?? (snd.on ? 2 : 0)), L: {}, k: null, tut: 0, ara: 0 };
const mzAc = k => {
  let m = mz.L[k]; if (m) return m; const a = new Audio(`muzik/${k}.mp3`); a.preload = 'auto'; m = mz.L[k] = { a, s: 0 }; a.volume = 0;
  // iPhone ses düzeyini yalnız WebAudio üzerinden değiştirir; dosyadan açılınca (file://) bu yol sessiz kalır
  if (/^http/.test(location.protocol)) try { const c = mz.c = mz.c || new (window.AudioContext || window.webkitAudioContext)(); m.g = c.createGain(); m.g.gain.value = 0; c.createMediaElementSource(a).connect(m.g).connect(c.destination); a.volume = 1; } catch { m.g = null; }
  a.onended = () => { if (mz.k === k && k !== 'akin') { mz.ara = performance.now() + 25000; m.bek = 1; } else a.play().catch(() => { }); }; return m;
};
// tarayıcılar sesi ancak bir dokunuştan sonra başlatır: üç parçanın kilidini ilk dokunuşta aç
function mzKilit() { if (!started || !mz.v || mz.ok) return; mz.ok = 1; for (const k of ['gunduz', 'gece', 'akin']) { const m = mzAc(k); m.a.play().then(() => { if (mz.k !== k) m.a.pause(); }).catch(e => { if (e.name === 'NotAllowedError') mz.ok = 0; }); } mz.c?.resume().catch(() => { }); }
for (const t of ['pointerup', 'keydown']) addEventListener(t, () => { mzKilit(); if (mz.c?.state === 'suspended' && mz.v && !document.hidden) mz.c.resume().catch(() => { }); });
const caliyor = () => { const m = mz.L[mz.k]; return !!(mz.v && m && !m.a.paused); };
setInterval(() => {
  if (!mz.ok || !started) return; const n = performance.now();
  if (G.units.some(u => dusman(u) && U[u.k].mil && !u.guard && (G.vis[ix(u.x | 0, u.y | 0)] || Math.hypot(u.x - HX, u.y - HY) < 16))) mz.tut = n + 9000;
  const k = n < mz.tut ? 'akin' : dark() > .55 ? 'gece' : 'gunduz', sus = document.hidden || !mz.v;
  if (k !== mz.k) { mz.k = k; const m = mzAc(k); m.bek = 0; if (k === 'akin') m.a.currentTime = 0; }
  for (const j in mz.L) {
    const m = mz.L[j], h = j === mz.k && !sus && !m.bek ? [0, .2, .5][mz.v] * (paused ? .5 : 1) : 0;
    if (j === mz.k && m.bek && n > mz.ara) m.bek = 0; if (h && m.a.paused) m.a.play().catch(() => { });
    m.s += clamp(h - m.s, -.03, j === 'akin' ? .05 : .02); if (m.g) m.g.gain.value = m.s; else m.a.volume = clamp(m.s, 0, 1); if (!h && (m.s < .005 || document.hidden) && !m.a.paused) m.a.pause();
  }
}, 150);
let beat = 0; setInterval(() => { if (!playing() || !snd.on || document.hidden) return; beat++; const n = dark() > .5; if (caliyor()) return; if (beat % 8 === 1) drum(0, .1); if (beat % 8 === 4 && !n) drum(0, .06); if (beat % 24 === 10) flute([[294, 349, 330], [392, 349, 294], [440, 392, 466]][Math.random() * 3 | 0], .03); }, 450);
setInterval(() => { if (snd.ac && started && snd.ac.state === 'running') cevreSes(snd.ac, snd.g, !snd.on || !playing() || document.hidden); }, 480);

// ---- durum ----
const ui = { sal: [], sel: new Set(), hov: -1, ghost: null, box: null, one: null };
let speed = 1, paused = false, started = false, modalOpen = false, boxMode = false, placing = null, groups = {}, lastKac = -1e9, rev = 0;
const playing = () => started && !paused && (!modalOpen || macAc()) && !(mac.misafir && !mac.var) && !G.over && !G.bitti;
const idL = L => L.map(u => u.id), selU = () => [...ui.sel].map(i => G.by.get(i)).filter(o => o && !o.b && o.team === BEN), selB = () => { if (ui.sel.size !== 1) return null; const o = G.by.get([...ui.sel][0]); return o && o.b && o.team === BEN ? o : null; };
function select(ids, add) { if (!add) ui.sel.clear(); for (const i of ids) ui.sel.add(i); cancelPlace(); rev++; panel(); }
function say(s, bad, ms = 3600) { const d = document.createElement('div'); d.textContent = s; if (bad) d.className = 'bad'; $('msgs').append(d); while ($('msgs').children.length > 3) $('msgs').firstChild.remove(); setTimeout(() => d.remove(), ms); }
const err = s => { if (typeof s === 'string' && s) { say(s, 1, 2200); sfx('bad'); return true; } return false; };
const go = (x, y) => { [cam.x, cam.y] = iso(x, y); };
function clampCam() { cam.z = clamp(cam.z, .4, 2.2); cam.x = clamp(cam.x, -N * TW, N * TW); cam.y = clamp(cam.y, 0, 2 * N * TH); }

// yönü oyuncunun ekranda gördüğü gibi söyle: yukarısı kuzey
const YON = ['doğudan', 'güneydoğudan', 'güneyden', 'güneybatıdan', 'batıdan', 'kuzeybatıdan', 'kuzeyden', 'kuzeydoğudan'];
const dirs = fr => [...new Set((fr || []).map(([x, y]) => YON[(Math.round(Math.atan2(x + y - HX - HY, x - HX - y + HY) / .7854) + 8) % 8]))].join(' ve ');
// klan savaşında başka klanın işleri duyulmaz; vuruş, ok ve ölüm yalnız görünen yerde çizilir
const GENEL = { fx: 1, hit: 1, die: 1 };
emit = (t, x) => {
  if (G.kl) macOlay(t, x);
  if (!G.kl || BEN === YER) { if (G.kl && t === 'die' && x.team !== YER && !G.vis[ix(x.x | 0, x.y | 0)]) return ui.sel.delete(x.id); return olay(t, x); }
  const b = BEN; if (t === 'age') { const s = `${kAd(b)}: ${AGES[x].n}`; return ile(YER, () => started && say(s, 0, 4000)); }
  if (GENEL[t]) ile(YER, () => { if (G.vis[ix(x.x | 0, x.y | 0)]) olay(t, x); else if (t === 'die') ui.sel.delete(x.id); });
};
const olay = (t, x) => {
  if (t === 'fx') { addFx(x); if (x.t === 'arrow') { if (G.vis[ix(x.x | 0, x.y | 0)]) sfx('arrow', x.x, x.y); } }
  if (!started) return;
  if (t === 'hit' && G.vis[ix(x.x | 0, x.y | 0)]) sfx('hit', x.x, x.y);
  if (t === 'drop') { if (x.ca >= 1) addFx({ t: 'txt', s: '+' + Math.round(x.ca), x: x.x, y: x.y, c: { food: '#ffb0a0', wood: '#f0c890', stone: '#fff8e4', flint: '#d0d4ea', su: '#a8e0f0', sarap: '#ffd08a' }[x.cr] }); sfx({ wood: 'odun', mizrak: 'odun', ok: 'odun', stone: 'tas', flint: 'tas', su: 'su' }[x.cr] || 'chop', x.x, x.y); }
  if (t === 'die') { ui.sel.delete(x.id); addFx({ t: 'puff', x: x.b ? x.x + x.s / 2 : x.x, y: x.b ? x.y + x.s / 2 : x.y, r: x.b ? 60 : insanMi(x) ? 7 : 16 }); if (insanMi(x)) ceset(x); if (!x.b) sfx('dus', x.x, x.y, insanMi(x)); rev++; }
  if (t === 'built') { say(bAd(x.k) + ' tamamlandı'); sfx('built'); addFx({ t: 'puff', x: x.x + x.s / 2, y: x.y + x.s / 2, r: 50 }); rev++; }
  if (t === 'node' && x.t === 'tree' && G.vis[x.n]) sfx('agac', x.n % N, x.n / N | 0);
  if (t === 'born') sfx('click');
  if (t === 'tech') { say(T[x].n + ' öğrenildi: ' + T[x].d); sfx('good'); rev++; }
  if (t === 'duyuru') { say(x.s, x.bad, 7000); if (x.ses) sfx(x.bad ? 'raid' : 'age'); }
  if (t === 'savasBitti') return savasSonu(x); if (t === 'elendin') return elendin();
  if (t === 'age' && G.kl) { sfx('age'); rev++; say(`${AGES[x].n}. ${AGES[x].d}`, 0, 6000); return; }
  if (t === 'age') { sfx('age'); rev++; const f = x === 1; modal(`<h2>${AGES[x].n}</h2><p>${f ? 'İlk kıvılcım kuru ota düştü. Artık gece bir sınırın var: ışığın dışı kurtların, içi sizin.' : AGES[x].d}</p><p>${{ 1: 'Ocak geceleri biraz odun yakar. Işığın içinde yaralar kendiliğinden iyileşir. Yaklaşık yedi dakika sonra ilk akın gelir; av kampını geciktirme.', 2: 'Tapınak çemberini kur ve dikilitaşları dik. Her taşta klanın için bir hayvan seçeceksin.', 3: 'Tarla ve ağıl kurabilirsin. Sekiz dikilitaştan sonra tapınağı gömüp miras puanı alma yolu da açılır.', 4: 'Sur, kapı ve gözcü kulesi savunmanı değiştirecek.', 5: 'Sonsuz bilgiler açıldı: usta eller ve savaş dansı tekrar tekrar araştırılabilir. Surların ve kulelerin kerpiçle güçlendi; bundan sonra her çağda gelişecekler. Ovada yılkı atları görülmeye başladı.', 6: 'Ahır kur, at evcilleştirmeyi araştır ve atlı mızraklı yetiştir. Rakipler de at sürüyor: mızraklıların atlılara karşı sert vurur.', 7: 'Demir savaşçı av kampında, atlı okçu ahırda. Atölyede demir dövme ve pul zırh seni bekliyor.', 8: 'Surların artık kale suru, kulelerin kale burcu. Bundan sonra ocaktan altın çağ basamaklarını sınırsızca çıkabilirsin.' }[x]}</p><button class="btn go" data-a="close">Devam</button>`); }
  if (t === 'altin') { say(`Altın çağ ${x}: toplama, saldırı ve can arttı, yapılar güçlendi.`, 0, 6000); sfx('age'); rev++; }
  if (t === 'pend') totems();
  if (t === 'gomuldu') { sfx('gom'); rev++; go(x.x + 2.5, x.y + 2.5); clampCam(); for (let i = 0; i < 9; i++) setTimeout(() => addFx({ t: 'puff', x: x.x + .6 + Math.random() * 3.8, y: x.y + .6 + Math.random() * 3.8, r: 40 }), i * 380); say(`${x.n} dikilitaşlı çember toprağın altında. +${x.p} miras puanı`, 0, 7000); setTimeout(() => started && !modalOpen && playing() && menu('miras'), 4600); }
  if (t === 'raidsoon') { say(`Davul sesleri: ${dirs(x)} akın 30 saniye uzakta`, 1, 6500); sfx('raid'); }
  if (t === 'raid') { say(`Akın başladı: ${dirs(x.fr)} ${x.n} savaşçı geliyor`, 1, 5500); sfx('raid'); }
  if (t === 'loot') { say('Akıncılar ambarını yağmalıyor!', 1, 5000); sfx('raid'); }
  if (t === 'hung') say('Kiler boş: klan aç, toplama yavaşladı.', 1, 5000);
  if (t === 'susuz') say('Ocakta su kalmadı. Dereye bir toplayıcı gönder.', 1, 5000);
  if (t === 'mut') { say(x ? 'Klan mutlu: herkes işe daha istekli gidiyor.' : 'Klan mutsuz. Üstteki yüze dokun, nedenini gör.', !x, 5000); if (x) sfx('good'); }
  if (t === 'camp') { if (x) { say('Rakip kampı yıkıldı! Akınlar yedi dakika duracak.', 0, 6000); sfx('age'); } else say('Yeni ve daha güçlü bir klan ovaya yerleşti.', 1, 6000); }
  if (t === 'night') { say(G.lit ? 'Gece çöktü. Işığın dışında kurtlar dolaşıyor.' : 'Gece çöktü ve ateşiniz yok!', !G.lit, 4500); sfx('night'); }
  if (t === 'day') { const s = season(); say(`${x}. gün, ${s.n}: ${s.d}`, 0, 6000); }
  if (t === 'find') { say(`${FINDS[x.k].n} keşfedildi. ${x.s}`, 0, 6500); sfx('age'); addFx({ t: 'puff', x: x.x + .5, y: x.y + .5, r: 46 }); rev++; }
  if (t === 'ach') { say(`Başarı: ${ACH[x].n} (+${ACH[x].p} miras puanı)`, 0, 5000); sfx('good'); }
  if (t === 'quest') { const r = Object.entries(x.r).map(([k, v]) => `+${v} ${RN[k].toLocaleLowerCase('tr')}`).join(', '); say(`Görev tamam: ${x.n} (${r})`); sfx('good'); }
  if (t === 'say') say(x);
  if (t === 'in' || t === 'yol') rev++;
  if (t === 'gitti') { ui.sel.delete(x.id); rev++; }
  if (t === 'haber') { say(x.s, x.bad, 6500); sfx(x.bad ? 'raid' : 'good'); }
  if (t === 'dondu') { const m = Object.entries(x.m).filter(([, v]) => v).map(([k, v]) => `+${v} ${RN[k].toLocaleLowerCase('tr')}`).join(', '); say(`${yolAdi(x)} yolundan ${x.u.length} kişi döndü${m ? ': ' + m : ''}`, 0, 5500); sfx('good'); rev++; }
  if (t === 'itt') { say(`${klanAdi(x)} artık müttefikin. Büyük akınlarda savaşçı yollayacak.`, 0, 6000); sfx('age'); }
  if (t === 'dusman') { say(`${klanAdi(x.v)} öç için ${x.a} savaşçıyla yola çıktı! ${Math.round(x.t1 - x.t0)} saniye sonra burada.`, 1, 7500); sfx('raid'); }
  if (t === 'baskin') { say(`${klanAdi(x.v)} akıncıları ${dirs(x.fr)} geldi: ${x.n} savaşçı`, 1, 6000); sfx('raid'); }
  if (t === 'kac') { const n = performance.now(); if (n - lastKac > 20000) { lastKac = n; say('İşçiler saldırıdan kaçıyor', 1); } }
  if (t === 'alarm') saldiri(x);
  if (t === 'event') event(x);
  if (t === 'over') over();
};

// ---- pencereler ----
const MB = $('modal').firstElementChild; let onClose = null;
function modal(html, act = {}, locked) {
  MB.classList.remove('genis'); MB.innerHTML = (locked ? '' : '<button class="x" data-a="close" aria-label="Kapat">×</button>') + html; $('modal').hidden = false; modalOpen = true; MB.scrollTop = 0; hideTip();
  MB.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; sfx('click'); const [k, v] = b.dataset.a.split(':'); if (k === 'close') close(); else act[k]?.(v, b); };
  modal.locked = locked; MB.querySelector('.go,[data-a]')?.focus({ preventScroll: true });
}
function close() { $('modal').hidden = true; MB.classList.remove('genis'); modalOpen = false; modal.locked = false; const f = onClose; onClose = null; f?.(); if (!modalOpen && started && G.pend) totems(); rev++; }
$('modal').onclick = e => { if (e.target === $('modal') && !modal.locked) close(); };

function fire() {
  if (!can(AGES[1].c)) return err('20 odun ve 10 çakmaktaşı gerekli');
  let hits = 0, p = 0, dir = 1, z0 = 38, zw = 24, alive = true, last = performance.now();
  modal(`<h2>Ateşi yak</h2><p>İki çakmaktaşını birbirine vur. İşaret turuncu bölgeye girince dokun. Üç kıvılcım yeter.</p><div id="sparks"><i></i><i></i><i></i></div><div id="rub"><div id="zone"></div><div id="mark"></div></div><button class="btn go" data-a="hit">Vur (boşluk)</button>`, {
    hit() {
      if (!alive) return; if (p >= z0 - 1 && p <= z0 + zw + 1) { hits++; sfx('spark'); MB.querySelectorAll('#sparks i')[hits - 1].className = 'on'; zw = 24 - hits * 4; z0 = 8 + Math.random() * 65; if (hits >= 3) { alive = false; onClose = null; close(); light(); go(HX + .5, HY + .5); } } else sfx('bad');
    }
  });
  onClose = () => { alive = false; };
  const f = n => { if (!alive || !$('mark')) return; p += dir * (n - last) * (.05 + hits * .012); last = n; if (p > 98) { p = 98; dir = -1; } if (p < 0) { p = 0; dir = 1; } $('mark').style.left = p + '%'; $('zone').style.cssText = `left:${z0}%;width:${zw}%`; requestAnimationFrame(f); }; requestAnimationFrame(f);
}
function totems() {
  if (!G.pend || modalOpen) return;
  modal(`<h2>${pillars() + 1}. dikilitaş</h2><p>Taş ustası bekliyor. Hangi hayvan kazınsın? Gücü klanda kalıcı olur.</p><div class="tots">${G.pend.map(k => `<button data-a="t:${k}"><canvas width="240" height="260" data-k="${k}"></canvas><b>${TOT[k].n}</b>${TOT[k].d}</button>`).join('')}</div>`, { t(k) { const n = pillars() + (mac.misafir ? 1 : 0); emir('tot', k); close(); sfx('built'); say(`${TOT[k].n} taşı dikildi (${mac.misafir ? n : pillars()}/12)`); if (!G.kl && pillars() === 12) say('Çember tamamlandı! Göbeklitepe yüzyıllarca anılacak.', 0, 7000); } }, 1);
  MB.querySelectorAll('canvas').forEach(c => { const x = c.getContext('2d'); tpillar(x, 112, 248, 225, c.dataset.k); });
}
function kiler() {
  const L = mutluluk(), m = Math.round(G.mut), sat = (a, b) => `<div class="kl"><b>${a}</b><div>${b.map(k => `<span class="${elde(k) < 1 ? 'yok' : ''}">${svg(k)}${RN[k]}<i>${Math.floor(elde(k))}</i></span>`).join('')}</div></div>`;
  modal(`<h2>Kiler</h2><div class="mt">${YUZ(m)}<div><b>${mutAd(m)}, ${m}/100</b><span>Toplama ve üretim ${mutK() >= 1 ? '+' : '−'}%${Math.abs(Math.round((mutK() - 1) * 100))}</span></div></div>${sat('Yiyecek, toplam ' + Math.floor(G.res.food), YEM)}${sat('İçecek', ['su', 'sarap'])}${sat('Malzeme', ['wood', 'stone', 'flint'])}${sat('Silah', ['mizrak', 'ok'])}<h3>Klan ne düşünüyor</h3><div class="nd">${L.map(([a, b]) => `<p><span>${a}</span><b class="${b < 0 ? 'ek' : ''}">${b > 0 ? '+' : '−'}${Math.abs(b)}</b></p>`).join('')}</div>`);
}
function event(k) { const e = EV[k]; if (modalOpen) return; modal(`<h2>${e.n}</h2><p>${e.d}</p>${e.o.map((o, i) => `<button class="btn" data-a="o:${i}">${o[0]}</button>`).join('')}`, { o(i) { const r = e.o[i][1](); close(); say(r, 0, 5000); } }, 1); }
function over() { const g = Math.round(herGain() / 2); modal(`<h2>Ocak söndü</h2><p>Kamp dağıldı, ama közü taşıyanlar kurtuldu. ${dayN()} gün dayandın, ${pillars()} dikilitaş diktin. Klan ${g} miras puanı ile yeniden başlayacak.</p><button class="btn go" data-a="re">Yeni bir ocak kur</button><a class="btn mid" href="${esc(issueUrl())}" target="_blank" rel="noopener">Ne oldu, bize yaz (GitHub)</a>`, { re() { const c = carryOver(.5, 0); newGame(G.site, c); close(); begin(); } }, 1); }
function bury() {
  modal(`<h2>Tapınağı göm</h2><p>Çember toprakla örtülür ve vadide bir höyük olarak kalır. Klan, yapılar, çağ ve bilgiler olduğu gibi sürer. Sonra başka bir yere ya da höyüğün üstüne yeni bir çember kurabilirsin.</p><div class="row"><div><b>Kazancın</b><span>Kalıcı güçler almak için miras puanı</span></div><strong>+${herGain()}</strong></div><div class="row"><div><b>Bedeli</b><span>${pillars()} dikilitaşın hayvan güçleri söner, rakipler güçlenir, sonraki taşlar pahalanır. Çağ atlamak için sayılan dikilitaşların düşmez.</span></div></div><button class="btn go" data-a="go">Tapınağı göm</button><button class="btn mid" data-a="close">Vazgeç</button>`, { go() { if (!err(gom())) close(); } });
}
// ---- dünya haritası ----
const dn = { sec: null, ne: 'wood', ist: 'food', n: 2, muh: 0, ask: 4, tab: 'ker' };
function dunya() {
  if (G.kl) return;
  if (!G.lit) return say('Önce ateşi yak. Komşular dumanını görünce yollar açılır.', 1);
  if (dn.sec === G.site || dn.sec === null || !tanidik(dn.sec)) dn.sec = uzakSira()[0]; kervanAyar();
  modal(`<h2>Taş Tepeler dünyası</h2><div class="vadi"><div><div id="dkay"><canvas id="dcv" role="img" aria-label="Bölge haritası. Vadiler aşağıdaki listeden de seçilebilir."></canvas></div><div class="tabs" id="dlist"></div><div id="dv"></div></div><div id="df"></div></div>`, {
    v(i) { dn.sec = +i; kervanAyar(); dunyaPanel(); dunyaCizim(); }, tab(k) { dn.tab = k; dunyaPanel(); }, ne(k) { dn.ne = k; if (dn.ist === k) dn.ist = ''; dunyaPanel(); }, ist(k) { dn.ist = k; dunyaPanel(); },
    art(k) { const [a, d] = k.split('_'); dn[a] = Math.max(a === 'muh' ? 0 : 1, dn[a] + +d); dunyaPanel(); },
    git() { if (!err(dn.tab === 'ker' ? kervan(dn.sec, dn.ne, dn.ist, dn.n, dn.muh) : akinci(dn.sec, dn.ask))) { sfx('order'); dunyaPanel(); dunyaCizim(); } }, itt() { if (!err(ittifak(dn.sec))) { dunyaPanel(); dunyaCizim(); } }, oitt(a) { cevItt(oyuncu(dn.sec), a === '1'); }, cac() { cevAc(); }, cad() { cevYeniAd(); }, csil() { if (!dn.sil) { dn.sil = 1; return dunyaPanel(); } dn.sil = 0; cevSil(); }, geri(id) { geriCagir(+id); dunyaPanel(); dunyaCizim(); }
  });
  MB.classList.add('genis'); const cv = $('dcv'), k = $('dkay'), w = Math.max(640, k.clientWidth), q = Math.min(2, window.devicePixelRatio || 1); cv.style.width = w + 'px'; cv.width = Math.round(w * q); cv.height = Math.round(w * q * DH / DW); k.scrollLeft = VADI[G.site].x / DW * w - k.clientWidth / 2;
  cv.onclick = e => { const r = cv.getBoundingClientRect(), v = dunyaVur((e.clientX - r.left) / r.width * DW, (e.clientY - r.top) / r.height * DH); if (v === null) return; if (v === G.site) return say('Burası senin vadin.'); if (!tanidik(v)) return say('Bu vadinin yolunu bilmiyorsun. Çağ atladıkça uzaklar açılır.'); sfx('click'); dn.sec = v; kervanAyar(); dunyaPanel(); dunyaCizim(); };
  dunyaPanel(); dunyaCizim(); document.fonts?.ready.then(() => { if ($('dcv')) dunyaCizim(); });
}
CA = { dn, say, kaydet: () => persist(false), basladi: () => started && !G.kl, ciz: () => { if ($('dcv')) { dunyaPanel(); dunyaCizim(); } } };
const dunyaCizim = () => { if ($('dcv')) dunyaCiz($('dcv'), dn.sec, performance.now() / 1000); };
setInterval(() => { if ($('dcv') && modalOpen && !calm) dunyaCizim(); }, 120);
// öneri: onların istediğini götür, bolca verdiğini iste
function kervanAyar() { const V = VADI[dn.sec]; if (oyuncu(dn.sec)) { const s = ['food', 'wood', 'stone', 'flint'].sort((a, b) => G.res[b] - G.res[a]); dn.ne = s[0]; dn.ist = s[3]; return; } dn.ne = V.al; dn.ist = G.w.c[dn.sec].r > -40 ? V.ver : ''; if (G.res[dn.ne] < YUK) { const o = ['food', 'wood', 'stone', 'flint'].filter(k => k !== V.ver).sort((a, b) => G.res[b] - G.res[a])[0]; dn.ne = o; } }
function dunyaPanel() {
  const v = dn.sec, V = vadi(v), c = G.w.c[v], mal = ['food', 'wood', 'stone', 'flint'], ad = k => RN[k].toLocaleLowerCase('tr'), sn = yolSure(v), sure = s => s >= 60 ? `${Math.round(s / 60 * 10) / 10} dakika`.replace('.', ',') : `${Math.round(s)} saniye`;
  const isci = Math.max(0, bosIsci().length - 1), as = bosAsker(); dn.n = clamp(dn.n, 1, Math.max(1, Math.min(8, isci))); dn.muh = clamp(dn.muh, 0, Math.min(6, as.length)); dn.ask = clamp(dn.ask, 1, Math.max(1, as.length));
  const say2 = (k, l, n, mx) => `<div class="adet"><span>${l}</span><button data-a="art:${k}_-1" aria-label="${l} azalt">−</button><b>${n}</b><button data-a="art:${k}_1" aria-label="${l} artır" ${n >= mx ? 'disabled' : ''}>+</button></div>`;
  const sec = (a, L, s) => `<div class="mal">${L.map(k => `<button data-a="${a}:${k}" class="${k === s ? 'on' : ''}" aria-pressed="${k === s}">${k ? svg(k) + RN[k] : 'Hediye olsun'}</button>`).join('')}</div>`;
  $('dlist').innerHTML = uzakSira().map(i => `<button data-a="v:${i}" class="${i === v ? 'on' : ''}" ${tanidik(i) ? '' : 'disabled'}>${tanidik(i) ? klanAdi(i) : '?'}</button>`).join('');
  const yuk = dn.n * YUK, gel = takas(v, dn.ne, dn.ist, yuk), g = guc(as.slice(0, dn.ask)), r = Math.round(c.r);
  const kr = `<p class="k">Ne götürelim?</p>${sec('ne', mal, dn.ne)}<p class="k">Karşılığında ne isteyelim?</p>${sec('ist', [...mal.filter(k => k !== dn.ne), ''], dn.ist)}<div class="adets">${say2('n', 'Taşıyıcı', dn.n, Math.min(8, isci))}${say2('muh', 'Muhafız', dn.muh, Math.min(6, as.length))}</div><p>${yuk} ${ad(dn.ne)} gider, ${dn.ist ? `yaklaşık <b>${gel} ${ad(dn.ist)}</b> gelir` : '<b>dostluk</b> artar'}. Gidiş dönüş ${sure(sn * 2)}.</p><button class="btn go" data-a="git" ${isci && G.res[dn.ne] >= yuk ? '' : 'disabled'}>${!isci ? 'Yeterli toplayıcı yok' : G.res[dn.ne] < yuk ? `${yuk} ${ad(dn.ne)} gerekli` : 'Kervanı yola çıkar'}</button>`;
  const p0 = oyuncu(v), bg = p0 ? p0.guc : c.s, ak = p0 && cevYasak(p0) ? `<p>${cevYasak(p0)}</p>` : !p0 && c.al ? '<p>Müttefikine saldıramazsın.</p>' : `<div class="adets">${say2('ask', 'Savaşçı', dn.ask, as.length)}</div><p>Senin gücün ${g.toFixed(1).replace('.', ',')}, onlarınki yaklaşık ${Math.round(bg)}. <b>${as.length ? tahmin(g, bg) : 'Savaşçın yok'}</b></p><p>${p0 ? 'Bu gerçek bir oyuncu. Kazanırsan ganimetle dönerler; onun kaybı sınırlıdır ve bir süre koruma altına girer.' : 'Kazanırsan ganimetle dönerler, ama dostluk 45 düşer ve komşuları da duyar.'} Onlar yoldayken ocağın savunmasız kalır. Gidiş dönüş ${sure(sn * 2)}.</p><button class="btn go" data-a="git" ${as.length ? '' : 'disabled'}>Akıncıları yola çıkar</button>`;
  const yol = G.w.e.map(e => `<div class="row"><div><b>${e.k === 'dus' ? `${klanAdi(e.v)} akıncıları` : `${yolAdi(e)} ${e.k === 'ker' ? 'kervanı' : 'akını'}`}</b><span>${e.k === 'dus' ? `${e.a} düşman, ${sure(e.t1 - G.t)} sonra burada` : `${e.u.length} kişi, ${e.d ? 'dönüyor' : 'gidiyor'}, ${sure(Math.max(1, e.t1 - G.t))} kaldı`}</span></div>${e.k !== 'dus' && !e.d ? `<button data-a="geri:${e.id}">Geri çağır</button>` : ''}</div>`).join('');
  const p = oyuncu(v); $('dv').innerHTML = p ? cevKart(p) : `<h3>${V.n}</h3><p>${V.p}. ${V.d}</p><p>Bol: <b>${ad(V.ver)}</b>. Arıyor: <b>${ad(V.al)}</b>.</p><div class="dost" role="img" aria-label="Dostluk ${r}"><i style="left:${(r + 100) / 2}%"></i></div><p><b>${tavir(c)}</b>, dostluk ${r}</p>${c.al ? '<p>Büyük akınlarda sana savaşçı yollar.</p>' : c.r >= 60 ? '<button class="btn go" data-a="itt">İttifak kur (150 yiyecek, 60 inanç)</button>' : '<p>Dostluk 60 olunca ittifak kurabilirsin.</p>'}`;
  $('df').innerHTML = `<div class="tabs"><button data-a="tab:ker" class="${dn.tab === 'ker' ? 'on' : ''}">Kervan gönder</button><button data-a="tab:ak" class="${dn.tab === 'ak' ? 'on' : ''}">Akın yap</button></div>${dn.tab === 'ker' ? kr : ak}${yol ? `<h3>Yoldakiler</h3>${yol}` : ''}${cevBolum()}<p class="ver">Bu ekran açıkken oyun durur.</p>`;
}
// ---- beta: geri bildirim ve kayıt kodu ----
let lastErr = ''; addEventListener('error', e => { if (e.message) lastErr = `${e.message} (${String(e.filename || '').split('/').pop().split('?')[0]}:${e.lineno})`.slice(0, 200); });
const cagAd = () => G.alt ? `Altın çağ ${G.alt}` : AGES[G.age].n;
const info = () => `Sürüm ${VER}\n${SITES[G.site].n}, ${dayN()}. gün, ${cagAd()}, ${DIFS[G.dif].n}, ${G.run} gömülü çember\n${coarse ? 'Dokunmatik' : 'Fare'}, ekran ${W}×${H}${lastErr ? '\nSon hata: ' + lastErr : ''}`;
const issueUrl = () => `${REPO}/issues/new?template=geri-bildirim.yml&durum=${encodeURIComponent(info())}`;
async function copy(el, b) { let ok = false; try { await navigator.clipboard.writeText(el.value); ok = true; } catch { el.focus(); el.select(); try { ok = document.execCommand('copy'); } catch { } } b.textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı: metni elle seçip kopyala'; }
const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
async function encode(s) { const a = new TextEncoder().encode(s); if (!window.CompressionStream) return 'TT0.' + b64(a); return 'TT1.' + b64(new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())); }
async function decode(c) {
  c = c.replace(/\s+/g, ''); const m = /^TT([01])\.([A-Za-z0-9+/=]+)$/.exec(c); if (!m || c.length > 2e6) throw new Error('Bu bir kayıt kodu değil. Kodun başındaki “TT” dahil hepsini yapıştır.');
  const a = Uint8Array.from(atob(m[2]), x => x.charCodeAt(0)); if (m[1] === '0') return new TextDecoder().decode(a);
  if (!window.DecompressionStream) throw new Error('Bu tarayıcı kodu açamıyor. Tarayıcını güncelleyip yeniden dene.');
  const r = new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), d = new TextDecoder(); let s = ''; for (; ;) { const { done, value } = await r.read(); if (done) return s + d.decode(); s += d.decode(value, { stream: true }); if (s.length > 4e6) { r.cancel(); throw new Error('Kayıt çok büyük.'); } }
}
async function codeOut() {
  const c = await encode(save());
  modal(`<h2>Kayıt kodu</h2><p>Bu kod oyununun şu anki hâli. Öbür cihazda “Kayıt koduyla devam et” deyip yapıştır. Oradaki ilerleme buraya kendiliğinden dönmez.</p><textarea id="code" readonly rows="5" aria-label="Kayıt kodu">${c}</textarea><button class="btn go" data-a="cp">Kodu kopyala</button><button class="btn mid" data-a="in">Başka bir kod yükle</button>`, { cp(v, b) { copy($('code'), b); }, in: codeIn });
}
function codeIn() {
  modal(`<h2>Kayıt koduyla devam et</h2><p>${started || store.get(KEY) ? 'Bu tarayıcıdaki oyunun yerine geçer. Onu da saklamak istersen önce kendi kodunu kopyala.' : 'Öbür cihazda kopyaladığın kodu yapıştır.'}</p><textarea id="code" rows="5" aria-label="Kayıt kodu" autocomplete="off" spellcheck="false" placeholder="TT1.…"></textarea><p id="cerr" role="alert"></p><button class="btn go" data-a="ok">Kaydı yükle</button>`, {
    async ok(v, b) {
      b.disabled = true; const old = G, was = started;
      try {
        const s = await decode($('code').value); let o; try { checkSave(s); started = false; o = load(s); for (let i = 0; i < 40; i++) tick(.05); o = load(s); } catch { throw new Error('Kod eksik ya da bozuk. Hepsini kopyaladığından emin ol.'); } finally { started = was; }
        onClose = null; if (known) cloudOk = true; $('title').hidden = true; close(); begin(); say('Kayıt yüklendi'); if (G.pend) totems();
      } catch (e) { G = old; if (old) applyMods(); if ($('cerr')) $('cerr').textContent = e instanceof DOMException || e instanceof TypeError ? 'Kod eksik ya da bozuk. Hepsini kopyaladığından emin ol.' : e.message; b.disabled = false; }
    }
  }); $('code').focus();
}
function menu(tab = 'ayar') {
  const tabs = G.kl ? { ayar: 'Savaş', yardim: 'Nasıl oynanır', geri: 'Geri bildirim', bilgi: 'Taşların hikâyesi' } : { ayar: 'Oyun', miras: 'Ata mirası', basari: 'Başarılar', yardim: 'Nasıl oynanır', geri: 'Geri bildirim', bilgi: 'Taşların hikâyesi' };
  const body = {
    ayar: () => G.kl ? savasMenu() : `<div class="row"><div><b>Müzik</b><span>Gündüz, gece ve akın için ayrı parça</span></div><button data-a="muz">${['Kapalı', 'Kısık', 'Açık'][mz.v]}</button></div><div class="row"><div><b>Sesler</b><span>Balta, kazma, ok, dere, ateş, kuşlar ve gece</span></div><button data-a="snd">${snd.on ? 'Açık' : 'Kapalı'}</button></div><div class="row"><div><b>Boştakiler iş bulsun</b><span>Boş kalan toplayıcı en çok gereken kaynağa gider</span></div><button data-a="auto">${G.auto ? 'Açık' : 'Kapalı'}</button></div><div class="row"><div><b>Kendiliğinden savunma</b><span>Boştaki savaşçılar merkeze saldırana koşar, işçiler kaçıp eve sığınır</span></div><button data-a="sav">${G.sav === 0 ? 'Kapalı' : 'Açık'}</button></div><div class="row"><div><b>Zorluk: ${DIFS[G.dif].n}</b><span>${DIFS[G.dif].d}</span></div><button data-a="dif">Değiştir</button></div><div class="row"><div><b>Kayıt</b><span>${esc(saveInfo)}</span></div><button data-a="save">Şimdi kaydet</button></div><div class="row"><div><b>Başka cihaza taşı</b><span>Kayıt kodunu kopyala, öbür cihazda yapıştır</span></div><button data-a="kod">Kayıt kodu</button></div><div class="row"><div><b>${SITES[G.site].n}, ${dayN()}. gün</b><span>${pillars()} dikilitaş, ${G.st.kill} av ve düşman, ${G.st.camps} yıkılan kamp, ${G.gs || 0} gömülü çember. En uzun: ${Math.max(G.best.day, dayN())} gün</span></div></div><div class="row"><div><b>Giriş ekranı</b><span>Oyun kaydedilir. Klan savaşı oradan açılır</span></div><button data-a="bas">Çık</button></div><div class="row"><div><b>Bu yerleşimi bırak</b><span>Aynı tepede baştan başlar, miras korunur</span></div><button data-a="reset">Baştan başla</button></div><p class="ver">Müzik: “Nomadic Sunset” Alexander Nakarada, “Ambient P: Desertland” Frank Nora, “Ancient Rite” Kevin MacLeod. FreePD arşivinden.</p><p class="ver">Sesler: Kenney, Yuval ve freesound.org’dan CC0 kayıtlar; dobroide, HerbertBoland, reinsamba (CC BY); Mike Koenig, BlastwaveFx (SoundBible, CC BY); fws.gov. Kısaltılıp düzeyleri ayarlandı. Ayrıntı: ses/KAYNAK.md</p><p class="ver">Taş Tepeler ${VER}</p>`,
    geri: () => `<p>Oyun beta aşamasında. Nerede takıldığını ya da neyin bozulduğunu yazarsan düzeltebiliriz.</p><a class="btn go" href="${esc(issueUrl())}" target="_blank" rel="noopener">GitHub’da form aç</a><p>Form GitHub hesabı ister ve herkese açıktır. Hesabın yoksa aşağıdaki bilgiyi kopyala, notunla birlikte sana linki gönderen kişiye yolla.</p><textarea id="inf" readonly rows="4" aria-label="Oyun bilgisi">${esc(info())}</textarea><button class="btn mid" data-a="cpi">Bilgiyi kopyala</button>`,
    miras: () => `<p>Harcanabilir puan: <b>${G.her}</b>. Puan, başarılardan ve tapınağını gömünce kazanılır${canBury() ? ` (şimdi gömsen +${herGain()})` : ''}.${canBury() ? '' : ' Gömmek için Tarım çağı ve 8 dikilitaşlı bir çember gerekli.'}${G.gs ? ` Bu vadide gömülen çember: ${G.gs}.` : ''}</p>${canBury() ? '<button class="btn go" data-a="bury">Tapınağı göm</button>' : ''}` + Object.entries(PERKS).map(([k, p]) => { const l = G.perks[k] || 0, m = l >= p.max; return `<div class="row"><div><b>${p.n}${l ? ' ' + l : ''}</b><span>${p.d}${['soy', 'azik', 'kor'].includes(k) ? ' (sonraki yerleşimde)' : ''}</span></div><button data-a="perk:${k}" ${m || G.her < perkCost(k) ? 'disabled' : ''}>${m ? 'Tamam' : perkCost(k) + ' puan'}</button></div>`; }).join(''),
    basari: () => `<p>${Object.keys(ACH).filter(k => G.ach[k]).length}/${Object.keys(ACH).length} tamam. Her başarı miras puanı verir; yenilsen de kaybolmaz.</p>` + Object.entries(ACH).map(([k, a]) => `<div class="row ${G.ach[k] ? '' : 'todo'}"><div><b>${a.n}</b><span>${a.d}</span></div><strong>${G.ach[k] ? 'Tamam' : '+' + a.p}</strong></div>`).join(''),
    yardim: () => `${G.kl ? savasYardim : ''}<div class="row"><div><b>Kiler ve stok</b><span>Odun, taş, çakmaktaşı ve silahlar stok alanında, yiyecek ve içki ambarda durur; ocak hepsini kabul eder. Yığınlar stokla birlikte büyür. Üstteki yüze dokununca bütün dökümü görürsün.</span></div></div><div class="row"><div><b>Un, ekmek, şarap</b><span>Tarladan tahıl, değirmende un, fırında ekmek olur; 2 un 3 ekmek eder. Elma bahçesinden toplanan elma şıra evinde şaraba döner. Her işlikte bir kişi çalışır: işçiyi seçip yapıya gönder ya da yapıdan “İşçi çağır” de. Boştakiler de kendiliğinden gider.</span></div></div><div class="row"><div><b>Dere: su ve balık</b><span>Toplayıcıyı dereye gönderirsen küple ocağa su taşır. Halkalanan yerlerde balık tutulur; balık yeniden çoğalır. Dere olmayan vadide su gerekmez.</span></div></div><div class="row"><div><b>Mutluluk</b><span>Çeşitli yiyecek, ekmek, şarap, su, iyi evler, ikinci ateş ve tapınak sevindirir; açlık, susuzluk, evsizlik ve ölümler üzer. Mutlu klan %15’e kadar hızlı, mutsuz klan o kadar yavaş çalışır.</span></div></div><div class="row"><div><b>Mızrak ve ok</b><span>Silah ustası odun ve çakmaktaşından yapar. Mızraklı ve atlı bir mızrak, okçular ok ister. Okçular her atışta bir ok harcar; ok bitince taş atar, yarı güçte vurur. Kuleler ok harcamaz.</span></div></div><div class="row"><div><b>Ateş yeri</b><span>İkinci bir ocak: geceyi aydınlatır, kurtları uzak tutar, biraz odun yakar.</span></div></div><div class="row"><div><b>Mevsimler</b><span>Her gün bir mevsimdir. Dördüncü gün kış gelir: yabani yiyecek ve tarla yarı verir, ocak daha çok odun yakar. Klan her gün kilerden yer; Sakin dışındaki zorluklarda kışın daha çok yer ve geceleri ışığın dışında üşür. Sonbaharda yiyecek ve odun biriktir.</span></div></div><div class="row"><div><b>Akınlar</b><span>Üçüncü akından sonra düşman birkaç yönden gelebilir; davullar çalınca yönleri küçük haritada kırmızı yanar. Yağmacılar ambara ve tarlaya, yıkıcılar sura ve kuleye saldırır.</span></div></div><div class="row"><div><b>Savunma</b><span>Boştaki savaşçılar merkeze ya da yapılara saldıranların üstüne kendiliğinden gider, iş bitince yerine döner. İşçiler silahlı düşmandan kaçar, yakındaki boş eve sığınır, tehlike geçince işine döner. İşçiye düşmanı gösterip saldır dersen kaçmaz. Menüden kapatabilirsin.</span></div></div><div class="row"><div><b>Saldırı yeri</b><span>Vurulan yerin üstünde kırmızı işaret yanar, küçük haritada da görünür. Ekran dışındaysa kenarda kırmızı ok çıkar: dokun ya da N’ye bas, oraya gidersin.</span></div></div><div class="row"><div><b>Diziliş</b><span>En az iki savaşçı seçince Küme, Saf, Kol ve Çember düğmeleri çıkar. Basınca oldukları yerde dizilirler, sonraki yürüyüşlerde de o düzeni korurlar.</span></div></div><div class="row"><div><b>Çağlar ve atlar</b><span>Bakırdan sonra Tunç, Demir ve Kale çağı gelir, ardından sınırsız altın çağ basamakları. Sur, kapı ve kuleler her çağda kendiliğinden güçlenir. Tunç çağında ahır kur, at evcilleştirmeyi araştır, atlı yetiştir. Atlılar hızlıdır ama evlere giremez; mızraklılar onlara %60 sert vurur.</span></div></div><div class="row"><div><b>Yükselti ve dereler</b><span>Yokuş yukarı yürüyen yavaşlar. Yüksekten vuran daha sert vurur, aşağıdan vuran zayıf kalır. Dereler sığdır: herkes geçer ama yavaşlar, içine yalnız sur ve kapı kurulur.</span></div></div><div class="row"><div><b>Dünya</b><span>“Dünya” düğmesi komşu vadileri gösterir. Kervanla mal değiştir, hediyeyle dost ol, dostluk 60 olunca ittifak kur: müttefikler akından önce savaşçı yollar. Komşuya akın ganimet getirir, ama öfkelenen klan öç almaya gelir. Çağ atladıkça uzak vadiler açılır.</span></div></div><div class="row"><div><b>Keşif</b><span>Karanlık bölgelerde mağara, pınar, obsidyen ocağı gibi yerler saklı. Bulunca parlar; yanına birini gönder, ödülünü al.</span></div></div><div class="row"><div><b>Fare</b><span>Sol tık seçer, sürükleyince alan seçer. Sağ tık emir verir: topla, saldır, kur, yürü. Tekerlek yakınlaştırır, orta tuş haritayı kaydırır. Çift tık ekrandaki aynı türü seçer.</span></div></div><div class="row"><div><b>Dokunmatik</b><span>Dokun ve seç, sonra hedefe dokun. Parmakla kaydır, iki parmakla yakınlaştır. “Alan seç” açıkken sürükleyerek grup seçilir.</span></div></div><div class="row"><div><b>Klavye</b><span>Ok tuşları haritayı kaydırır. Harfler paneldeki işlemlerdir. H ocağa döner, M dünya haritasını açar, nokta boştaki toplayıcıyı, virgül savaşçıları seçer. Ctrl+1–9 grup kurar, 1–9 çağırır. Boşluk duraklatır.</span></div></div><div class="row"><div><b>Döngü</b><span>Ateşi yak, klanı büyüt, tapınağı kur, dikilitaşları dik, akınları püskürt. Sekiz taştan sonra tapınağı gömebilirsin: çember höyüğe döner, miras puanıyla kalıcı güç alır, aynı vadide yeni bir çembere başlarsın. Kaynaklar yenilenir, oyunun sonu yoktur.</span></div></div>`,
    bilgi: () => LORE.map(([a, b]) => `<div class="row"><div><b>${a}</b><span>${b}</span></div></div>`).join(''),
  };
  modal(`<h2>${tabs[tab]}</h2><div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button data-a="tab:${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>${body[tab]()}`, {
    tab: menu, kod: codeOut, bas() { persist(true); basaDon(); }, teslim(v, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Emin misin?'; return; } if (macAc()) { close(); return emir('teslim'); } store.set(KEYS2, ''); basaDon(); }, cpi(v, b) { copy($('inf'), b); }, muz() { mz.v = (mz.v + 1) % 3; store.set('tt-muz', String(mz.v)); mzKilit(); menu('ayar'); }, snd() { snd.on = !snd.on; store.set('tt-snd', snd.on ? '1' : '0'); menu('ayar'); }, sav() { emir('ayar', 'sav', G.sav === 0); menu('ayar'); }, auto() { emir('ayar', 'auto', !G.auto); menu('ayar'); }, dif() { G.dif = (G.dif + 1) % 3; menu('ayar'); }, save() { persist(true).then(() => menu('ayar')); }, perk(k) { if (buyPerk(k)) sfx('good'); menu('miras'); }, bury,
    reset(v, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Emin misin?'; return; } const c = carryOver(0, 0); newGame(G.site, c); close(); begin(); }
  });
  MB.querySelector('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// ---- saldırı yerleri: yakın vuruşlar tek yerde toplanır, altı saniye vuruş olmazsa silinir ----
let sonSal = -1e9;
function saldiri(o) {
  const x = o.b ? o.x + o.s / 2 : o.x, y = o.b ? o.y + o.s / 2 : o.y, n = performance.now(); let s = null, bd = 8; for (const q of ui.sal) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; s = q; } }
  if (s) { s.x += (x - s.x) * .3; s.y += (y - s.y) * .3; s.t = G.t; s.o = o; return; }
  s = { x, y, t: G.t, o }; ui.sal.push(s); if (ui.sal.length > 4) ui.sal.sort((a, b) => b.t - a.t).pop();
  if (n - sonSal > 7000) { sonSal = n; const [a, b] = toScr(x, y); if (a < 0 || b < 0 || a > W || b > H) { say(`${o.b ? bAd(o.k) : U[o.k].n} saldırı altında`, 1); sfx('raid'); } }
}
let salI = 0; const salGit = i => { const s = ui.sal[i === undefined ? salI++ % (ui.sal.length || 1) : i]; if (s) { go(s.x, s.y); clampCam(); sfx('click'); } };
for (let i = 0; i < 4; i++) { const b = document.createElement('button'); b.hidden = true; b.innerHTML = '<svg viewBox="-24 -24 48 48"><path d="M23 0L9 -12V12z" fill="#e33d1e" stroke="#fff3c8" stroke-width="2" stroke-linejoin="round"/><circle r="14" fill="#e33d1e" stroke="#fff3c8" stroke-width="2"/></svg><b>!</b>'; b.onclick = () => salGit(i); $('sal').append(b); }
function salCiz() {   // ekran dışındaki saldırılar için kenarda ok
  ui.sal = ui.sal.filter(s => G.t - s.t < 6 && G.t >= s.t); const K = $('sal').children, on = started && !modalOpen && !G.over, L = on ? ui.sal : [];
  const kut = L.length ? ['quest', 'panel', 'mini', 'tools'].map(i => $(i).getBoundingClientRect()).filter(q => q.width) : [], T = L.length ? $('top').offsetHeight + 30 : 0, yer = [];
  for (let i = 0; i < 4; i++) {
    const s = L[i], b = K[i]; if (!s) { b.hidden = true; continue; } const [x, y] = toScr(s.x, s.y); if (x > 10 && x < W - 10 && y > T - 20 && y < H - 10 && !kut.some(q => x > q.left && x < q.right && y > q.top && y < q.bottom)) { b.hidden = true; continue; }
    let X = clamp(x, 30, W - 30), Y = clamp(y, T, H - 30);
    for (const q of kut) if (X > q.left - 28 && X < q.right + 28 && Y > q.top - 28 && Y < q.bottom + 28) Y = q.top < H / 2 ? q.bottom + 30 : q.top - 30;
    for (const q of kut) if (q.top > H / 2 && X > q.left - 28 && X < q.right + 28 && Y > q.top - 28) Y = q.top - 30;
    for (const [p, q] of yer) if (Math.hypot(p - X, q - Y) < 46) { if (X < 60 || X > W - 60) Y += Y > H / 2 ? -48 : 48; else X += X > W / 2 ? -48 : 48; } yer.push([X, Y]);
    b.hidden = false; b.style.transform = `translate(${X}px,${Y}px)`; b.firstChild.style.transform = `rotate(${Math.atan2(y - Y, x - X) * 57.3}deg)`; const ad = `${s.o.b ? bAd(s.o.k) : U[s.o.k].n} saldırı altında, oraya git (N)`; if (b.title !== ad) { b.title = ad; b.setAttribute('aria-label', ad); }
  }
}

// ---- panel ----
const KEYS = 'qwertasdfgzxcvb'; let acts = [], sig = '';
function A(id, n, img, c, run, o = {}) { acts.push({ id, n, img, c, run, ...o }); }
const nok = (...p) => p.map(([x, y, o]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${o ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="1.4"/>`).join('');
const DIZI = [nok([8, 7], [15, 6], [12, 12, 1], [6, 14], [17, 13], [10, 18, 1]), nok([3.5, 8], [9, 8], [15, 8], [20.5, 8], [6.5, 16, 1], [12, 16, 1], [17.5, 16, 1]), nok([9, 3.5], [15, 3.5], [9, 9.2], [15, 9.2], [9, 14.9, 1], [15, 14.9, 1], [9, 20.6, 1], [15, 20.6, 1]), nok([12, 3], [19, 7.5], [19, 16.5], [12, 21], [5, 16.5], [5, 7.5], [12, 12, 1])];
const DIZD = ['Serbest dururlar, herkes kendi hızıyla yürür.', 'Yan yana dizilirler: mızraklılar önde, okçular arkada. Birlikte yürürler.', 'İkişerli sıra. Kapıdan ve dar yerden geçmek için.', 'Mızraklılar dışta halka kurar, okçular ortada kalır.'];
const yerIzi = p => addFx({ t: 'ping', x: p[1], y: p[2], r: .4 });
const stokYazi = L => L.map(k => `${RN[k]} ${Math.floor(elde(k))}`).join(', ') + '.';
function panel() {
  const us = selU(), b = selB(), one = ui.sel.size === 1 ? G.by.get([...ui.sel][0]) : null; ui.one = b;
  const s = [rev, G.age, G.alt, G.lit, pillars(), G.diz, Object.values(G.tech).join(), [...ui.sel].join(), b && b.prog >= 1, b && inside(b).length, G.blds.some(b => b.team === BEN && b.prog >= 1 && B[b.k].ev), b && b.ur, b && b.q.map(q => q.k || q.t).join(), placing, !!G.blds.find(b => b.k === 'tapinak' && b.team === BEN), canBury(), G.kl ? pilSinir() : 0].join('|');
  if (s !== sig) {
    sig = s; acts = []; let who = '';
    if (us.length) {
      const v = us.filter(u => u.k === 'insan'), c = {}; us.forEach(u => c[u.k] = (c[u.k] || 0) + 1);
      who = us.length === 1 ? `<b>${U[us[0].k].n}</b><p id="live"></p>` : `<b>${us.length} kişi</b><p>${Object.entries(c).map(([k, n]) => n + ' ' + U[k].n.toLocaleLowerCase('tr')).join(', ')}</p>`;
      if (v.length) for (const k of BUILD) if (B[k].age <= G.age && !(B[k].one && G.blds.some(b => b.k === k && b.team === BEN))) A('b' + k, bAd(k), k, B[k].c, () => { placing = placing === k ? null : k; if (placing) { ui.ghost = null; const [x, y] = toTile(W / 2, H / 2); if (coarse) ghostAt(x, y); say(coarse ? 'Yere dokunup yerleştir, aynı yere tekrar dokununca kurulur' : 'Yer seç, sol tıkla kur', 0, 2600); } else ui.ghost = null; rev++; }, { d: B[k].d, on: placing === k });
      if (v.length && G.age < 1) who += '<p>Yemiş, odun ve çakmaktaşı topla.</p>'; else if (v.length && placing) who += '<p>Vazgeçmek için aynı düğmeye bas.</p>';
      const er = us.filter(u => U[u.k].mil); if (er.length > 1 && er.length === us.length) DIZ.forEach((n, i) => A('d' + i, n, null, null, () => { emir('hizala', idL(selU()), i).forEach(yerIzi); rev++; }, { on: (G.diz || 0) === i, d: DIZD[i], ic: DIZI[i] }));
      if (us.some(u => !U[u.k].at) && G.blds.some(b => b.team === BEN && b.prog >= 1 && B[b.k].ev)) A('gir', 'Eve gir', 'kulube', null, () => hide(us), { d: 'En yakın boş kulübeye ya da kuleye sığın. İçeride kimse zarar görmez, yaralar iyileşir.' });
      A('stop', 'Dur', null, null, () => emir('dur', idL(us)), { d: 'Emri iptal et', ic: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>' });
    } else if (b) {
      who = `<b>${bAd(b.k)}</b><p id="live">${B[b.k].d}</p><div id="que"></div>`;
      if (b.prog >= 1) {
        const qu = k => { if (U[k].age <= G.age && (!U[k].tech || G.tech[U[k].tech])) A('u' + k, U[k].n, k, U[k].c, () => err(emir('sira', b.id, 'u', k)), { d: U[k].d + ` Can ${Math.round(U[k].hp * M.hp)}, saldırı ${Math.round(U[k].atk * M.atk)}.` }); };
        if (b.k === 'ocak') {
          if (!G.lit) A('fire', 'Ateşi yak', 'atesk', AGES[1].c, fire, { big: 1, d: 'Çakmaktaşı ve kuru ot. Her şey bununla başlar.' });
          qu('insan'); if (G.lit) { const a = sonraki(); A('age', a.n, 'cag', a.c, () => err(emir('sira', b.id, 'a')), { big: 1, d: a.d, why: ageBlock }); }
        }
        if (b.k === 'avkampi') ['mizrak', 'okcu', 'kopek', 'savasci', 'demir'].forEach(qu); if (b.k === 'ahir') ['atli', 'atokcu', 'zirhli'].forEach(qu);
        if (b.k === 'tapinak') {
          if (pillars() < 12) A('pil', 'Dikilitaş dik', 'tilki', pilCost(), () => err(emir('sira', b.id, 'p')), { big: 1, d: `Taş kesilir, şölen verilir, üç hayvandan birini seçersin. ${pillars()}/12` });
          qu('saman'); for (const k in RITES) A('r' + k, RITES[k].n, k, RITES[k].c, () => { if (!err(emir('rit', k))) sfx('good'); }, { d: RITES[k].d });
          if (canBury()) A('bury', 'Tapınağı göm', 'goc', null, bury, { big: 1, d: `Çember höyüğe döner, +${herGain()} miras puanı gelir, oyun aynı vadide sürer` });
        }
        for (const k in T) if (T[k].at === b.k && T[k].age <= G.age && (!G.tech[k] || T[k].inf)) A('t' + k, T[k].n + (T[k].inf && G.tech[k] ? ' ' + (G.tech[k] + 1) : ''), k, techCost(k), () => err(emir('sira', b.id, 't', k)), { d: T[k].d });
      }
      if (isYeri(b)) {
        A('cagir', 'İşçi çağır', 'insan', null, () => { if (!err(emir('isci', b.id))) { sfx('order'); rev++; } }, { big: 1, d: 'Boştaki ya da en yakın toplayıcı burada çalışmaya gelir' });
        if (b.k === 'silahlik') for (const [k, n, d] of [['', 'Sırayla yap', 'Usta hangisi azsa onu yapar'], ['mizrak', 'Mızrak yap', '20 odun ve 4 çakmaktaşından bir mızrak'], ['ok', 'Ok yap', '16 odun ve 4 çakmaktaşından 20 ok']]) A('ur' + k, n, null, null, () => { emir('ur', b.id, k); rev++; }, { on: (b.ur || '') === k, d, ic: k ? IC[k] : IC.mizrak + '<path stroke="#d9b87c" stroke-width="2.4" stroke-linecap="round" d="M4 4l15 15"/>' });
      }
      if (b.prog >= 1 && b.k === 'ocak' && G.lit && suVar) A('sug', 'Su getir', null, null, () => { if (!err(emir('su'))) sfx('order'); }, { d: 'Bir toplayıcı dereden ocağa su taşır', ic: IC.su });
      if (b.prog >= 1 && B[b.k].drop) A('kil', 'Kiler', null, null, kiler, { d: 'Bütün stoklar ve klanın mutluluğu', ic: IC.un });
      if (B[b.k].ev && inside(b).length) A('cik', `Dışarı çıkar (${inside(b).length})`, 'insan', null, () => { emir('cik', b.id); rev++; }, { big: 1, d: 'Herkes çıkar, işçiler işine döner' });
      if (b.k !== 'ocak') A('del', 'Yık', null, null, () => { ui.sel.clear(); emir('yik', b.id); }, { sure: 1, d: 'Yapıyı kaldırır, maliyetin %40’ı geri gelir', ic: '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' });
    } else if (one) who = `<b>${one.b ? bAd(one.k) : U[one.k].n}</b>${G.kl && klan(one.team) ? `<p>${nokta(one.team)}${esc(kAd(one.team))}, ${dost(one.team, BEN) ? 'müttefik' : 'rakip'}</p>` : ''}<p id="live"></p>`;
    $('panel').hidden = !who; $('who').innerHTML = who;
    $('acts').innerHTML = acts.map((a, i) => `<button class="act ${a.big ? 'big' : ''} ${a.on ? 'on' : ''} ${a.c && Object.keys(a.c).length > 2 ? 'gn' : a.c ? '' : 'bs'}" aria-label="${a.n}" data-i="${i}">${a.img ? `<img alt="" src="${icon(a.img)}">` : `<svg viewBox="0 0 24 24">${a.ic}</svg>`}<span>${a.n}</span>${a.c ? cost(a.c) : ''}<kbd>${(KEYS[i] || '').toUpperCase()}</kbd></button>`).join('');
    if ($('que') && b) $('que').innerHTML = b.q.map((q, i) => `<button data-q="${i}" title="İptal et"><img alt="" src="${icon(q.t === 'a' ? 'cag' : q.t === 'p' ? 'tilki' : q.k)}"></button>`).join('');
  }
  document.querySelectorAll('#acts .act').forEach((e, i) => { const a = acts[i]; e.classList.toggle('no', !!(a.c && !can(a.c)) || !!(a.why && a.why())); e.querySelectorAll('[data-r]').forEach(s => s.classList.toggle('x', elde(s.dataset.r) < +s.dataset.v)); });
  if (b && b.q.length && $('que')?.firstChild) $('que').firstChild.style.setProperty('--p', (1 - b.q[0].l / b.q[0].s) * 100 + '%');
  const l = $('live'); if (l && one) {
    const hp = `Can ${Math.ceil(one.hp)}/${Math.round(maxHp(one))}`; let x;
    if (one.b) x = one.prog < 1 ? `Kuruluyor: %${Math.floor(one.prog * 100)}` : one.team !== BEN ? hp : `${B[one.k].is ? `${B[one.k].is.t ? '' : eksik(one) ? eksik(one) + '. ' : ''}Çalışan ${calisan(one)}/${B[one.k].is.n}.` : one.k === 'stok' ? stokYazi(['wood', 'stone', 'flint', 'mizrak', 'ok']) : one.k === 'ambar' ? stokYazi([...YEM.filter(m => G.k[m] >= 1), 'sarap']) : one.k === 'kulube' ? `${B.kulube.pop + evK()} kişilik. İçine 5 kişi sığınır.` : B[one.k].d} ${one.hp < maxHp(one) - 1 ? hp + '.' : ''}`;
    else x = one.k === 'insan' ? `${hp}. ${one.kac ? 'Saldırıdan kaçıyor' : { idle: 'Boşta', gather: one.g && one.g.b && !B[(G.by.get(one.g.b) || { k: 'tarla' }).k].is.t ? one.bos > 1 ? 'Malzeme bekliyor' : 'İşlikte çalışıyor' : one.cr === 'su' ? one.bos > 1 ? 'Küpler dolu, bekliyor' : 'Su dolduruyor' : one.ml === 'balik' ? 'Balık tutuyor' : 'Topluyor', ret: 'Taşıyor', build: 'Kuruyor', attack: 'Avlanıyor', move: 'Yürüyor', enter: 'Eve gidiyor' }[one.st]}${one.ca > .5 ? `, elinde ${Math.floor(one.ca)} ${RN[one.ml || one.cr].toLocaleLowerCase('tr')}` : ''}` : `${hp}${one.team === BEN ? `. Saldırı ${Math.round(U[one.k].atk * M.atk)}` : ''}`;
    if (l.textContent !== x) l.textContent = x;
  }
}
$('acts').onclick = e => { const b = e.target.closest('.act'); if (b) act(+b.dataset.i, b); };
$('who').onclick = e => { const q = e.target.closest('[data-q]'), b = selB(); if (q && b) { emir('iptal', b.id, +q.dataset.q); rev++; panel(); } };
function act(i, el) { const a = acts[i]; if (!a) return; hideTip(); if (a.why && err(a.why())) return; if (a.sure && el && !el.dataset.s) { el.dataset.s = 1; el.querySelector('span').textContent = 'Emin misin?'; return; } sfx('click'); a.run(); panel(); }
const hideTip = () => { $('tip').style.display = 'none'; };
$('acts').addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.act'); if (!b) return; const a = acts[b.dataset.i], w = a.why && a.why(), t = $('tip'); t.innerHTML = `<b>${a.n}</b>${a.d || ''}${w ? `<br><b>${w}</b>` : ''}`; t.style.display = 'block'; const r = b.getBoundingClientRect(); t.style.left = clamp(r.left, 8, W - 270) + 'px'; t.style.top = r.top - t.offsetHeight - 8 + 'px'; });
$('acts').addEventListener('pointerout', hideTip);

// ---- rehber: ilk beş dakika, her adımda bir ok ----
const near = r => nearNode(HX, HY, n => NODE[n.t].r === r, 30), nodeAt = r => { const c = near(r); return c < 0 ? null : { x: c % N + .5, y: (c / N | 0) + .5, h: r === 'wood' ? 34 : 18, cmd: 1 }; };
const man = u => u && { x: u.x, y: u.y, h: 28 }, folk = () => G.units.filter(u => u.k === 'insan' && u.team === BEN), hearth = { x: HX + .5, y: HY + .5, h: 40 };
const btn = id => { const i = acts.findIndex(a => a.id === id); return i < 0 ? null : { el: $('acts').children[i] }; };
const send = r => { const f = folk(), idle = f.filter(u => u.st === 'idle'), s = selU().filter(u => u.k === 'insan'); return idle.length && !s.some(u => u.st === 'idle') ? man(idle[0]) : s.length ? nodeAt(r) : man(f[0]); };
const how = (a, b) => coarse ? a : b, sent = (r, w) => () => { const p = send(r); return p && p.cmd ? how(`Şimdi ${w} dokun.`, `Şimdi ${w} sağ tıkla.`) : how('Okun gösterdiği kişiye dokun.', 'Okun gösterdiği kişiye sol tıkla.'); };
let spot = null;
const hut = () => { if (spot && canPlace('kulube', ...spot)) return spot; spot = null; for (let r = 3; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && canPlace('kulube', HX + i, HY + j)) return spot = [HX + i, HY + j]; return null; };
const GUIDE = [
  { n: 'Bir insan seç', d: () => how('Okun gösterdiği kişiye dokun.', 'Okun gösterdiği kişiye sol tıkla.'), ok: () => selU().length, at: () => man(folk()[0]) },
  { n: 'Çakmaktaşına gönder', d: sent('flint', 'çakmaktaşına'), ok: () => jobs('flint'), at: () => send('flint') },
  { n: 'Birini de oduna gönder', d: sent('wood', 'ağaca'), ok: () => jobs('wood'), at: () => send('wood') },
  { n: 'Birini yemişe gönder', d: sent('food', 'yemiş çalısına'), ok: () => jobs('food'), at: () => send('food') },
  { n: 'Ateş için biriktir', d: () => `Odun ${Math.min(20, G.res.wood | 0)}/20, çakmaktaşı ${Math.min(10, G.res.flint | 0)}/10. Beklerken oyunu hızlandırabilirsin.`, ok: () => G.lit || can(AGES[1].c), at: () => speed === 1 ? { el: $('bSpeed'), up: 1 } : null },
  { n: 'Ateşi yak', d: () => btn('fire') ? '“Ateşi yak” düğmesine bas. Hava karardığında ışık sizi korur.' : how('Önce ocağa dokun.', 'Önce ocağa sol tıkla.'), ok: () => G.lit, at: () => btn('fire') || hearth },
  { n: 'Kulübe kur', d: () => placing ? how('Okun yerine dokun, kurmak için aynı yere bir daha dokun.', 'Okun gösterdiği yere sol tıkla.') : !can(B.kulube.c) ? 'Kulübe için malzeme birikmesini bekle.' : btn('bkulube') ? 'Alttaki listeden kulübeyi seç. Kulübe nüfus sınırını artırır.' : 'Kurmak için önce bir insan seç.', ok: () => G.blds.some(b => b.team === BEN && b.k === 'kulube'), at: () => { if (placing === 'kulube') { const h = hut(); return h && { x: h[0] + B.kulube.s / 2, y: h[1] + B.kulube.s / 2, h: 6 }; } return can(B.kulube.c) ? btn('bkulube') || man(folk()[0]) : null; } },
  { n: 'Klanı büyüt', d: () => !can(U.insan.c) ? 'Yeni toplayıcı için yiyecek birikmesini bekle.' : btn('uinsan') ? 'Toplayıcı düğmesine bas. Yeni kişi ocağın yanında belirir.' : how('Ocağa dokun.', 'Ocağa sol tıkla.'), ok: () => pop() > 4 + (G.perks.soy || 0), at: () => can(U.insan.c) ? btn('uinsan') || hearth : null },
  { n: 'Artık ocak senin', d: () => 'Akınlar yaklaşık yedi dakika sonra başlar, av kampını geciktirme. Sıradaki işi bu köşedeki görevler gösterir.', ok: () => false, at: () => null, end: 1 },
];
function guide() { if (!(G.tut >= 0)) return null; while (GUIDE[G.tut] && GUIDE[G.tut].ok()) { G.tut++; sfx('good'); } return GUIDE[G.tut] || (G.tut = -1, null); }
$('quest').onclick = e => { if (e.target.closest('[data-klx]')) { klAc ^= 1; sfx('click'); savasHud(); return; } const kb = e.target.closest('[data-kl]'); if (kb) { const k = G.kl[kb.dataset.kl]; if (dost(k.t, BEN) || G.exp[ix(k.x, k.y)]) { go(k.x, k.y); clampCam(); sfx('click'); } else say(`${k.ad} ocağını henüz bulmadın`); return; } if (e.target.closest('[data-g]')) { G.tut = -1; hud(); sfx('click'); } };
let seen = null, off = false;
function arrow() {
  const e = $('arrow'), g = started && !modalOpen && G.tut >= 0 ? GUIDE[G.tut] : null, p = g && g.at(); e.hidden = !p; off = false; if (!p) { seen = null; return; }
  let x, y, r = 0;
  if (p.el) { if (seen !== p.el) { seen = p.el; p.el.scrollIntoView({ block: 'nearest', inline: 'center' }); } const q = p.el.getBoundingClientRect(); x = q.left + q.width / 2; y = p.up ? q.bottom + 2 : q.top + 6; r = p.up ? 180 : 0; }
  else { seen = null; [x, y] = toScr(p.x, p.y); y -= p.h * cam.z; const k = $('quest').getBoundingClientRect(), t = x < k.right + 24 ? k.bottom + 10 : $('top').offsetHeight + 50, b = Math.min(H, ...[$('panel'), $('mini'), $('tools')].map(e => e.getBoundingClientRect()).filter(q => q.width && x > q.left - 30 && x < q.right + 30).map(q => q.top)) - 34 * cam.z, cx = clamp(x, 50, W - 50), cy = clamp(y, t, Math.max(t, b)); off = Math.hypot(cx - x, cy - y) > 6; if (off) r = Math.atan2(y - cy, x - cx) * 57.3 - 90; x = cx; y = cy; }
  e.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`;
}

let hudS = '';
function hud() {
  const p = pop(), c = cap();
  const h = RES.map(k => `<div class="r" title="${RN[k]}">${svg(k)}<b>${Math.floor(G.res[k])}</b></div>`).join('') + `<div class="r ${p >= c ? 'full' : ''}" title="Nüfus">${svg('pop')}<b>${p}/${c}</b></div>` + (suVar && G.lit ? `<div class="r ${G.k.su < 1 ? 'full' : ''}" title="Su">${svg('su')}<b>${Math.floor(G.k.su)}</b></div>` : '') + `<button class="r mut" data-k="1" title="Mutluluk: ${mutAd(G.mut)}. Kileri aç" aria-label="Mutluluk ${Math.round(G.mut)}, ${mutAd(G.mut)}. Kileri aç">${YUZ(G.mut)}<b>${Math.round(G.mut)}</b></button>`;
  if (h !== hudS) $('res').innerHTML = hudS = h;
  $('sky').firstElementChild.style.setProperty('--p', tod() * 100 + '%'); const st = `${dayN()}. gün, ${season().n} · ${cagAd()}`; if ($('sky').lastElementChild.textContent !== st) $('sky').lastElementChild.textContent = st;
  if (G.kl) savasHud(); else {
  const gd = guide(), q = quest(), [a, b] = q.p(), qs = gd ? `<div class="gd"><b>${gd.n}</b><span>${off ? how('Hedef ekran dışında, ok yönünde. Haritayı sürükle.', 'Hedef ekran dışında. Ok tuşlarıyla o yöne kaydır.') : gd.d()}</span><u><i style="width:${(G.tut + 1) / GUIDE.length * 100}%"></i></u><button data-g="1">${gd.end ? 'Tamam' : 'Rehberi kapat'}</button></div>` : `<b>${q.n}</b><span>${q.d}${b > 1 ? ` ${Math.max(0, Math.min(a, b)) | 0}/${b}` : ''}</span><u><i style="width:${clamp(a / b, 0, 1) * 100}%"></i></u>`; if ($('quest').dataset.s !== qs) { $('quest').innerHTML = qs; $('quest').dataset.s = qs; }
  }
  $('msgs').style.top = W <= 760 ? $('quest').getBoundingClientRect().bottom + 12 + 'px' : '';
  $('bDunya').hidden = !!G.kl;
  const n = G.units.filter(u => u.k === 'insan' && u.team === BEN && u.st === 'idle' && !u.kac).length; $('bIdle').textContent = 'Boşta ' + n; $('bIdle').disabled = !n; $('bIdle').classList.toggle('on', n > 0); $('bAuto').classList.toggle('on', !!G.auto); { const d = G.w.e.some(e => e.k === 'dus'), n = G.w.e.length; $('bDunya').textContent = n ? `Dünya ${n}` : 'Dünya'; $('bDunya').classList.toggle('teh', d); } $('bArmy').disabled = !G.units.some(u => u.team === BEN && U[u.k].mil);
  $('bPause').innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">${paused ? '<path d="M6 4l14 8-14 8z"/>' : '<path d="M5 4h5v16H5zM14 4h5v16h-5z"/>'}</svg>`; $('bPause').classList.toggle('on', paused);
}
$('res').onpointerdown = e => { if (e.target.closest('[data-k]') && started && !modalOpen) { e.preventDefault(); sfx('click'); kiler(); } }; $('res').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-k]')) { e.preventDefault(); e.stopPropagation(); kiler(); } };
const saatYaz = (p, h) => { paused = p; speed = h; mac.p = p ? 1 : 0; mac.h = h; $('bSpeed').textContent = speed + '×'; $('bSpeed').classList.toggle('on', speed > 1); hud(); };
const setPause = v => { if (macAc()) return emir('saat', v, speed); paused = v; hud(); if (v) say('Duraklatıldı. Emir vermeye devam edebilirsin.', 0, 1800); };
$('bPause').onclick = () => setPause(!paused); $('bSpeed').onclick = () => { const h = speed === 3 ? 1 : speed + 1; if (macAc()) return emir('saat', paused, h); speed = h; $('bSpeed').textContent = speed + '×'; $('bSpeed').classList.toggle('on', speed > 1); };
$('bDunya').onclick = dunya; $('bMenu').onclick = () => menu(); let idleI = 0;
function nextIdle() { const a = G.units.filter(u => u.k === 'insan' && u.team === BEN && u.st === 'idle'); if (!a.length) return; const u = a[idleI++ % a.length]; select([u.id]); go(u.x, u.y); }
const army = () => { const a = G.units.filter(u => u.team === BEN && U[u.k].mil); if (a.length) select(a.map(u => u.id)); };
$('bIdle').onclick = nextIdle; $('bAuto').onclick = () => { emir('ayar', 'auto', !G.auto); hud(); say(G.auto ? 'Boştakiler kendiliğinden işe gidecek' : 'Boştakiler senden emir bekleyecek', 0, 2200); }; $('bArmy').onclick = army; $('bBox').onclick = () => { boxMode = !boxMode; $('bBox').classList.toggle('on', boxMode); };

// ---- girdi ----
let coarse = matchMedia('(pointer:coarse)').matches; const C = $('cv'), ptr = new Map(); let drag = null, pinch = 0, lastTap = [0, 0], keys = new Set();
function pickAt(sx, sy) {
  const [wx, wy] = [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y]; let b = null, bd = coarse ? 26 : 17;
  for (const u of G.units) { if (u.team && !G.vis[ix(u.x | 0, u.y | 0)]) continue; const [x, y] = iso(u.x, u.y), d = Math.hypot(x - wx, (y - 12 - wy) * .8); if (d < bd) { bd = d; b = u; } }
  if (b) return { u: b };
  for (const dy of [0, 10, 22, 34]) {
    const [x, y] = toTile(sx, sy + dy * cam.z), c = ix(x | 0, y | 0); if (!inb(x | 0, y | 0) || x < 0 || y < 0 || !G.exp[c]) continue;
    if (G.occ[c]) { const o = G.by.get(G.occ[c]); if (dy < 23 || o.k === 'kule' || o.s < 4) return { b: o }; } if (G.node[c] && (dy < 23 || G.node[c].t === 'tree')) return { n: c };
  }
  return {};
}
function command(sx, sy) {
  const us = selU(), p = pickAt(sx, sy), [x, y] = toTile(sx, sy), b = selB();
  if (b) { if (!inb(x | 0, y | 0)) return; const ra = p.n !== undefined ? [p.n % N + .5, (p.n / N | 0) + .5] : [x, y]; emir('hedef', b.id, ...ra, p.n); if (mac.misafir) b.ra = ra; addFx({ t: 'ping', x, y }); sfx('order'); return; }
  if (!us.length) return; sfx('order');
  const v = us.filter(u => u.k === 'insan'), o = us.filter(u => u.k !== 'insan'), mv = a => a.length && emir('yuru', idL(a), x, y).forEach(yerIzi), t = p.u || p.b;
  if (t && !dost(t.team, BEN)) { emir('vur', idL(us), t.id); addFx({ t: 'ping', x: t.b ? t.x + t.s / 2 : t.x, y: t.b ? t.y + t.s / 2 : t.y, c: '#ff5a3c' }); return; }
  if (p.b && p.b.team !== BEN) { mv(us); addFx({ t: 'ping', x, y }); return; }   // müttefik yapısı: yanına yürü
  if (p.b) {
    addFx({ t: 'ping', x: p.b.x + p.b.s / 2, y: p.b.y + p.b.s / 2 });
    if (B[p.b.k].ev && p.b.prog >= 1) { const fix = p.b.hp < maxHp(p.b) - 1 ? v : []; if (fix.length) emir('onar', idL(fix), p.b.id); hide(us.filter(u => !fix.includes(u) && !U[u.k].at), p.b); mv(us.filter(u => U[u.k].at)); return; }
    mv(o); if (!v.length) return;
    if (p.b.prog < 1 || p.b.hp < maxHp(p.b) - 1) emir('onar', idL(v), p.b.id); else if (isYeri(p.b)) { const n = Math.max(0, B[p.b.k].is.n - calisan(p.b)), L = v.filter(u => !(u.g && u.g.b === p.b.id)), dolu = L.length > n; if (n) emir('topla', idL(L.slice(0, n)), { b: p.b.id }); if (dolu) say(`${bAd(p.b.k)}: ${B[p.b.k].is.n} kişi çalışabilir`, 0, 2200); } else if (B[p.b.k].drop && v.some(u => u.ca > 0)) emir('don', idL(v)); else mv(v); return;
  }
  if (p.n !== undefined && v.length) { emir('topla', idL(v), { n: p.n }); addFx({ t: 'ping', x: p.n % N + .5, y: (p.n / N | 0) + .5, c: '#ffd25e' }); mv(o); return; }
  const sc = inb(x | 0, y | 0) ? ix(x | 0, y | 0) : -1; if (v.length && sc >= 0 && G.exp[sc] && suKare(sc)) { emir('topla', idL(v), { s: sc }); addFx({ t: 'ping', x, y, c: '#8fdcf0' }); mv(o); return; }
  mv(us); addFx({ t: 'ping', x, y });
}
const hide = (us, b) => { const n = us.length && emir('gir', idL(us), b ? b.id : 0); if (n) say(n === us.length ? 'Evlerde boş yer yok' : `${n} kişiye yer kalmadı`, 1); };
function ghostAt(x, y) { const s = B[placing].s; ui.ghost = { k: placing, x: Math.round(x - s / 2), y: Math.round(y - s / 2) }; }
function cancelPlace() { if (placing) { placing = null; ui.ghost = null; rev++; } }
// misafirin kurduğu yapı haberle gelir; o arada aynı yere ikinci kez yollanmaz
let sonKur = ''; const kurDene = (g, us) => { if (mac.misafir) { if (!canPlace(g.k, g.x, g.y)) return 'Buraya kurulamaz'; if (!can(B[g.k].c)) return 'Kaynak yetmiyor'; } return emir('yer', g.k, g.x, g.y, idL(us)); };
function putDown() { const g = ui.ghost, b = kurDene(g, selU().filter(u => u.k === 'insan')); if (err(b)) return; sfx('built'); if (!B[g.k].multi || !can(B[g.k].c)) cancelPlace(); }
function tap(sx, sy, type, shift) {
  if (placing) { const [x, y] = toTile(sx, sy); if (type === 'mouse') { ghostAt(x, y); putDown(); } else { const o = ui.ghost; ghostAt(x, y); if (o && Math.abs(o.x - ui.ghost.x) < 2 && Math.abs(o.y - ui.ghost.y) < 2) { ui.ghost = o; putDown(); } } return; }
  const p = pickAt(sx, sy), n = performance.now(), dbl = n - lastTap[0] < 330 && p.u && p.u.id === lastTap[1]; lastTap = [n, p.u ? p.u.id : 0];
  if (dbl && p.u.team === BEN) return select(G.units.filter(u => { const [a, b] = toScr(u.x, u.y); return u.team === BEN && u.k === p.u.k && a > 0 && b > 0 && a < W && b < H; }).map(u => u.id));
  if (type !== 'mouse' && selU().length && !(p.u && p.u.team === BEN)) { const v = selU().some(u => u.k === 'insan'); if (!p.b || p.b.team !== BEN || (B[p.b.k].ev && p.b.prog >= 1) || (v && (p.b.prog < 1 || isYeri(p.b) || p.b.hp < maxHp(p.b) - 1 || (B[p.b.k].drop && selU().some(u => u.ca > 1))))) return command(sx, sy); }
  if (!p.u && !p.b && !shift && G.hoy) { const [a, b] = toTile(sx, sy), h = hoyukte(a | 0, b | 0)[0]; if (h) { select([]); return addFx({ t: 'txt', s: `Höyük: ${h.n} dikilitaş, ${h.g}. gün gömüldü`, x: h.x + 2.5, y: h.y + 2.5 }); } }
  const t = p.u || p.b; if (t) { sfx('click'); select([t.id], shift && t.team === BEN && !t.b); } else if (p.n !== undefined && !shift) { select([]); const d = NODE[G.node[p.n].t]; addFx({ t: 'txt', s: `${d.n}: ${Math.ceil(G.node[p.n].a)}`, x: p.n % N + .5, y: (p.n / N | 0) + .5 }); } else if (!shift) select([]);
}
C.addEventListener('pointerdown', e => {
  if (!started) return; ac(); coarse = e.pointerType !== 'mouse'; try { C.setPointerCapture(e.pointerId); } catch { } ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; ui.box = null; return; }
  if (e.button === 2) { if (placing) cancelPlace(); else command(e.clientX, e.clientY); return; }
  drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, pan: e.button === 1 || (coarse && !boxMode), on: false, t: e.pointerType, wall: !coarse && placing && B[placing].multi };
});
C.addEventListener('pointermove', e => {
  if (!started) return; if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch); pinch = d; return; }
  if (e.pointerType === 'mouse') { if (placing) { const [x, y] = toTile(e.clientX, e.clientY); ghostAt(x, y); } else { const p = pickAt(e.clientX, e.clientY); ui.hov = p.n === undefined ? -1 : p.n; C.style.cursor = p.u || p.b || p.n !== undefined ? 'pointer' : 'default'; } }
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on && Math.hypot(dx, dy) > (coarse ? 10 : 5)) drag.on = true; if (!drag.on) return;
  if (drag.wall) { const g = ui.ghost; if (g && canPlace(g.k, g.x, g.y) && can(B[g.k].c) && sonKur !== g.k + g.x + ',' + g.y) { sonKur = g.k + g.x + ',' + g.y; if (err(kurDene(g, selU().filter(u => u.k === 'insan' && u.st !== 'build')))) drag = null; } }
  else if (drag.pan) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); } else if (!placing) ui.box = [drag.x, drag.y, e.clientX, e.clientY];
});
function up(e) {
  ptr.delete(e.pointerId); if (ptr.size) { pinch = 0; drag = null; return; } pinch = 0; const d = drag; drag = null; if (!d) return;
  if (ui.box) { const [a, b, c, f] = ui.box, x0 = Math.min(a, c), x1 = Math.max(a, c), y0 = Math.min(b, f), y1 = Math.max(b, f); ui.box = null; let s = G.units.filter(u => { const [x, y] = toScr(u.x, u.y); return u.team === BEN && x > x0 && x < x1 && y - 8 * cam.z > y0 && y - 14 * cam.z < y1; }); if (s.some(u => U[u.k].mil) && s.some(u => !U[u.k].mil)) s = s.filter(u => U[u.k].mil); if (boxMode && coarse) { boxMode = false; $('bBox').classList.remove('on'); } select(s.map(u => u.id), e.shiftKey); return; }
  if (!d.on && e.type === 'pointerup' && e.button !== 1) tap(e.clientX, e.clientY, d.t, e.shiftKey);
}
C.addEventListener('pointerup', up); C.addEventListener('pointercancel', up); C.addEventListener('contextmenu', e => e.preventDefault());
function zoomAt(x, y, f) { const a = [(x - W / 2) / cam.z + cam.x, (y - H / 2) / cam.z + cam.y]; cam.z = clamp(cam.z * f, .4, 2.2); cam.x = a[0] - (x - W / 2) / cam.z; cam.y = a[1] - (y - H / 2) / cam.z; clampCam(); }
C.addEventListener('wheel', e => { e.preventDefault(); if (started) zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
const mm = e => { if (!(e.buttons & 1) && e.type !== 'pointerdown') return; const r = $('mini').getBoundingClientRect(); cam.x = ((e.clientX - r.left) / r.width - .5) * 2 * N * TW; cam.y = (e.clientY - r.top) / r.height * 2 * N * TH; clampCam(); }; $('mini').onpointerdown = mm; $('mini').onpointermove = mm;
addEventListener('keydown', e => {
  if (!started || e.altKey) return; const k = e.key.toLowerCase();
  if (modalOpen) { if (k === 'escape' && !modal.locked) close(); if (k === ' ' && $('rub')) { e.preventDefault(); if (!e.repeat) MB.querySelector('[data-a=hit]').click(); } return; }
  if (k.startsWith('arrow')) { keys.add(k); e.preventDefault(); return; }
  if (/^[1-9]$/.test(k)) { e.preventDefault(); if (e.ctrlKey || e.metaKey) { groups[k] = [...ui.sel]; say(k + '. grup kuruldu', 0, 1200); } else if (groups[k]) { const g = groups[k].filter(i => G.by.has(i)); if (g.length) select(g); } return; }
  if (e.ctrlKey || e.metaKey || e.repeat) return;
  if (k === ' ') { e.preventDefault(); setPause(!paused); } else if (k === 'escape') { if (placing) cancelPlace(); else select([]); } else if (k === 'h') { const o = ocagim(); if (!o) return; select([o.id]); go(HX + .5, HY + .5); } else if (k === '.') nextIdle(); else if (k === ',') army(); else if (k === 'm') dunya(); else if (k === 'n') salGit();
  else { const i = KEYS.indexOf(k); if (i >= 0) act(i, $('acts').children[i]); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

// ---- kayıt: bu tarayıcı + hesap ----
let cloud = null, cloudOk = false, cloudRead = false, saveInfo = 'Henüz kaydedilmedi', busy = false; const KEY = 'tt-save', KEYS2 = 'tt-savas';
async function initCloud() { try { if (!window.claude?.use) return null; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return null; const id = await user.id(); if (!id) return null; cloud = db.doc(`data/users/${id}/save`); const s = await cloud.get(); cloudRead = true; if (!s.exists) return null; return s.data().s || null; } catch { return null; } }
async function persist(remote) {
  if (!started || G.over || mac.misafir) return; if (G.kl) { store.set(KEYS2, G.bitti || (G.kl[YER].oldu && !mac.kur) ? '' : savasYaz()); return; } const s = save(); store.set(KEY, s); const h = new Date().toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }); saveInfo = `${h}, bu tarayıcıda`;
  if (remote && cloud && cloudOk && !busy) { busy = true; try { await cloud.set({ s, at: Date.now() }); saveInfo = `${h}, hesabında`; } catch { } busy = false; }
}
setInterval(() => persist(false), 15000); setInterval(() => { if (playing()) persist(true); }, 90000);
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(true); }); addEventListener('pagehide', () => { persist(false); if (mac.kur) macYolla({ t: 'kapandi' }); });
const hot = window.claude?.hot; try { hot?.snapshot?.(() => started && !G.kl ? { s: save() } : {}); } catch { }

// ---- döngü ----
let last = 0, acc = 0, hudT = 0, known = false;
function begin() { CES.length = 0; started = true; ui.sal = []; ui.sel.clear(); paused = false; buildGround(); fogUpdate(); go(HX + .5, HY + .5); cam.z = W < 600 ? .95 : 1.25; rev++; hud(); panel(); drawMini($('mini'), ui.sal); persist(true); }
function adim(n) {
  const dt = Math.min(.1, Math.max(0, n - last) / 1000); last = n;
  if (playing()) { acc += dt * speed; let i = 0; while (acc >= .05 && i++ < 8) { tick(.05); acc -= .05; if (modalOpen && !macAc()) { acc = 0; break; } } if (i >= 8) acc = 0; } return dt;
}
// canlı maçta sekme arkada kalsa da kuranın oyunu yürür: işçi zamanlayıcısı kısılmaz
let zamanci = null, vurus = 0; const vur50 = () => { if (!macAc()) return; if (document.hidden && mac.kur && started) adim(performance.now()); if (++vurus % 5 === 0) macNabiz(); };
function zamanAc() { if (zamanci) return; try { zamanci = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)']))); zamanci.onmessage = vur50; zamanci.onerror = () => { zamanci = setInterval(vur50, 50); }; } catch { zamanci = setInterval(vur50, 50); } }
function frame(n) {
  requestAnimationFrame(frame); if (!started) { last = n; return; } quality(n - last); const dt = adim(n);
  if (keys.size) { const v = 900 * dt / cam.z; if (keys.has('arrowleft')) cam.x -= v; if (keys.has('arrowright')) cam.x += v; if (keys.has('arrowup')) cam.y -= v; if (keys.has('arrowdown')) cam.y += v; clampCam(); }
  ui.al = clamp(acc / .05, 0, 1); salCiz(); draw(ui); arrow(); if (n - hudT > 200) { hudT = n; hud(); panel(); drawMini($('mini'), ui.sal); }
}
// ---- klan savaşı ----
const nokta = t => `<i class="kn" style="background:${RENK[t][0]}"></i>`, sv = { n: 1, zor: 1, tk: 0, site: 0, mac: 0 };
const IKI = { 3: 'İkiye iki', 5: 'Üçe üç', 7: 'Dörde dört' };
function savasKur() {
  if (sv.tk === 2 && !sv.mac || sv.tk === 1 && !IKI[sv.n]) sv.tk = 0; if (sv.tk === 2 && sv.n < 2) sv.n = 2;
  const TK = [[0, 'Herkes tek başına'], ...(IKI[sv.n] ? [[1, IKI[sv.n]]] : []), ...(sv.mac ? [[2, 'Birlikte bilgisayara karşı']] : [])], tab = (a, L, s) => `<div class="tabs sar">${L.map(([v, n]) => `<button data-a="${a}:${v}" class="${v === s ? 'on' : ''}" aria-pressed="${v === s}">${n}</button>`).join('')}</div>`;
  modal(`<h2>Klan savaşı</h2><p>Aynı vadide başka klanlarla başlarsın. Rakip ocakları söndüren ya da on iki dikilitaşlık çemberini beş dakika koruyan kazanır. Sonsuz oyunun kaydına dokunulmaz.</p>${MAC_AC ? `<h3>Kiminle?</h3>${tab('mac', [[0, 'Bilgisayara karşı'], [1, 'Arkadaşlarla']], sv.mac)}${sv.mac ? '<p>Bir bağlantı çıkar, arkadaşına yollarsın. Boş kalan yerleri bilgisayar doldurur. Oyunu senin bilgisayarın yürütür; sen çıkarsan durur.</p>' : ''}` : ''}<h3>${sv.mac ? 'Senden başka kaç klan?' : 'Kaç rakip?'}</h3>${tab('n', (sv.tk === 2 ? [2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7]).map(n => [n, n]), sv.n)}${sv.n > 3 ? `<p>Dörtten çok klan daha büyük bir vadide başlar. ${sv.mac ? 'Odayı telefondan değil, bilgisayardan açman iyi olur.' : 'Eski telefonlarda ağırlaşabilir.'}</p>` : ''}<h3>${sv.mac ? 'Bilgisayar klanları' : 'Rakipler'}</h3>${tab('zor', ZOR.map((z, i) => [i, z.n]), sv.zor)}<p>${ZOR[sv.zor].d}.</p>${TK.length > 1 ? `<h3>Takım</h3>${tab('tk', TK, sv.tk)}${sv.tk === 2 ? '<p>Odaya katılan herkes senin takımında olur, boş kalan klanlar size karşı birleşir.</p>' : ''}` : ''}<h3>Vadi</h3>${tab('site', SITES.map((x, i) => [i, x.n]), sv.site)}<button class="btn go" data-a="go">${sv.mac ? 'Odayı aç' : 'Savaşı başlat'}</button>`, {
    mac(v) { sv.mac = +v; savasKur(); }, n(v) { sv.n = +v; savasKur(); }, zor(v) { sv.zor = +v; savasKur(); }, tk(v) { sv.tk = +v; savasKur(); }, site(v) { sv.site = +v; savasKur(); },
    go() { const kl = klanlar(sv.n + 1).map((ad, i) => ({ ad, bot: i > 0, zor: sv.zor, tk: sv.tk === 2 ? +(i > 0) : sv.tk ? i % 2 : i })); if (sv.mac) return odaKur(kl); savasBasla({ site: sv.site, kl }); }
  });
}
const klanlar = n => { const a = [...AD1].sort(() => Math.random() - .5), b = [...AD2].sort(() => Math.random() - .5); return Array.from({ length: n }, (_, i) => `${a[i]} ${b[i]}`); };
function savasBasla(cfg, canli) { yeniSavas(cfg); G.tut = -1; onClose = null; $('title').hidden = true; close(); ac(); if (canli) macBasla(); begin(); saatYaz(false, canli ? 1 : speed); const r = KLAR.filter(k => !dost(k.t, YER)).map(k => k.ad).join(', '); say(`Vadide ${KLAR.length} klan var. ${muttefik()}${r.split(', ').length > 4 ? `${r.split(', ').length} rakibin var.` : `Rakiplerin: ${r}`}`, 0, 7000); }
const muttefik = () => { const L = KLAR.filter(k => k.t !== YER && dost(k.t, YER)).map(k => k.ad); return L.length ? `Müttefikin: ${L.join(', ')}. ` : ''; };
function savasDon() {
  modal(`<h2>Yarım kalan savaş</h2><p>Kaldığın yerden sürdürebilir ya da yeni bir savaş kurabilirsin.</p><button class="btn go" data-a="don">Savaşa dön</button><button class="btn mid" data-a="yeni">Yeni savaş kur</button>`, {
    don() { let j; try { j = savasOku(store.get(KEYS2)); } catch { store.set(KEYS2, ''); say('Savaş kaydı açılamadı', 1); return savasKur(); } $('title').hidden = true; close(); ac(); if (j.mac && MAC_AC && /^[a-z0-9]{10}$/.test(j.mac.oda) && Array.isArray(j.mac.k)) { zamanAc(); macDevam(j.mac); } begin(); saatYaz(false, 1); if (mac.kur) say('Oda yeniden açık. Arkadaşların aynı bağlantıyla dönebilir.', 0, 7000); if (G.pend) totems(); }, yeni: savasKur
  });
}
// ---- canlı maç ----
const macAdres = () => (location.protocol === 'file:' ? 'https://www.gultekinunal.com/tas-tepeler/' : location.href.split(/[?#]/)[0]) + '#mac=' + mac.oda;
const takimli = L => new Set(L.map(k => k.tk)).size < L.length;
const odaListe = (L, ben) => L.map(k => `<div class="row"><div><b>${nokta(k.t)}${esc(k.ad)}</b><span>${k.id && k.id === ben || (k.kur && !ben) ? 'Sen' : k.kur ? 'Oyunu kuran' : k.id ? 'Katıldı' : 'Boş: kimse gelmezse bilgisayar oynar'}${ben && takimli(L) ? `, ${k.tk + 1}. takım` : ''}</span></div>${!ben && L.length > 2 ? `<button class="tkm" data-a="tk:${k.t}" aria-label="${esc(k.ad)}: ${k.tk + 1}. takım. Değiştir">${k.tk + 1}. takım</button>` : ''}</div>`).join('');
function odaKur(kl) { zamanAc(); mac.cfg = { site: sv.site, zor: sv.zor }; macOdaAc(kl.map((k, i) => ({ t: TKM[i], ad: k.ad, tk: k.tk, zor: k.zor, kur: i === 0, id: '', son: 0 }))); mac.cfg = { site: sv.site, zor: sv.zor }; mac.ortak = sv.tk === 2; sv.bag = 0; lobi(); }
function lobi() {
  if (!mac.kur || mac.oyun) return; const K = mac.koltuk; if (mac.ortak) for (const k of K) if (!k.el) k.tk = k.kur || k.id ? 0 : 1;   // birlikte oyunda katılan bizim takıma geçer
  const kay = MB.scrollTop, n = K.filter(k => k.id).length, u = macAdres(), tek = new Set(K.map(k => k.tk)).size < 2;
  modal(`<h2>Canlı maç odası</h2><p>${sv.bag ? 'Bağlantıyı arkadaşlarına yolla. Açan herkes boş bir klana oturur.' : 'Sunucuya bağlanılıyor…'}</p><input class="bagl" readonly value="${esc(u)}" aria-label="Oda bağlantısı"><button class="btn mid" data-a="kop">Bağlantıyı kopyala</button>${navigator.share ? '<button class="btn mid" data-a="pay">Paylaş</button>' : ''}${odaListe(K)}${K.length > 2 ? `<p>${tek ? 'Herkes aynı takımda, karşınızda rakip yok. Bir klanın takımını değiştir.' : 'Takım düğmesine basınca o klan başka takıma geçer.'}</p>` : ''}<button class="btn go" data-a="go" ${tek ? 'disabled' : ''}>${n ? 'Savaşı başlat' : 'Kimseyi beklemeden başlat'}</button><button class="btn mid" data-a="vaz">Odayı kapat</button>`, {
    async kop(v, b) { try { await navigator.clipboard.writeText(u); b.textContent = 'Kopyalandı'; } catch { MB.querySelector('.bagl').select(); b.textContent = 'Seçildi, elle kopyala'; } },
    pay() { navigator.share({ title: 'Taş Tepeler', text: 'Aynı vadide savaşalım mı?', url: u }).catch(() => { }); },
    tk(t) { const k = K.find(k => k.t === +t); k.tk = (k.tk + 1) % K.length; k.el = 1; lobi(); odaYay(); },
    vaz() { macKapat(1); close(); }, go() { savasBasla({ site: mac.cfg.site, kl: mac.koltuk.map(k => ({ ad: k.ad, bot: !k.kur && !k.id, zor: k.zor, tk: k.tk })) }, 1); }
  }, 1); MB.scrollTop = kay;
}
function davet(oda) {
  modal(`<h2>Canlı maça çağrıldın</h2><p>Bir arkadaşın seni aynı vadide klan savaşına çağırıyor. Kendi klanını sen yönetirsin; amaç rakip ocakları söndürmek ya da on iki dikilitaşlık çemberini beş dakika korumak.</p><p>Kendi oyununun kaydına dokunulmaz.</p><button class="btn go" data-a="kat">Katıl</button><button class="btn mid" data-a="vaz">Şimdi değil</button>`, { kat() { ac(); zamanAc(); macKatil(oda); bekleme('Odaya bağlanılıyor…'); }, vaz() { macSil(); close(); nav(store.get(KEY)); } }, 1);
}
let bekliyor = 0; const macSil = () => { if (/^#mac=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); };
function bekleme(s, L) { modal(`<h2>Canlı maç</h2><p>${s}</p>${L || ''}<button class="btn mid" data-a="cik">Ayrıl</button>`, { cik() { if (started) return basaDon(); macKapat(1); close(); nav(store.get(KEY)); } }, 1); bekliyor = 1; }
Object.assign(MACUI, {
  saat(p, h) { const ad = kAd(BEN), d = p !== paused ? `${ad} ${p ? 'oyunu duraklattı' : 'oyunu sürdürdü'}` : h !== speed ? `${ad} hızı ${h}× yaptı` : ''; saatYaz(p, h); if (d) duyur(() => [d + '.', 0]); },
  lobi, durum(ok) { if (mac.kur && !mac.oyun) { sv.bag = ok; lobi(); } else if (started && mac.kur) say(ok ? 'Sunucuyla bağlantı kuruldu.' : 'Sunucuyla bağlantı koptu, yeniden deneniyor.', !ok); else if (mac.misafir && !ok && !(started && G.bitti)) bekleme('Bağlantı koptu, yeniden deneniyor. Bu sırada klanını bilgisayar sürdürür.'); },
  oda(m) { if (started && mac.var) return; if (!mac.var) bekleme(m.oyun ? 'Savaş yükleniyor…' : `Odadasın. ${esc(SITES[m.cfg?.site]?.n || '')} vadisinde savaşı kuran başlatacak.`, odaListe((m.kl || []).filter(k => RENK[k.t]).map(k => ({ ...k, tk: k.tk | 0 })), mac.id)); },
  yok(n) { macKapat(); started = false; bekleme({ surum: 'Oyun sürümleriniz farklı. İkiniz de sayfayı yenileyip yeniden deneyin.', basladi: 'Bu savaş sensiz başlamış. Arkadaşından yeni bir oda açmasını iste.', dolu: 'Bu odada boş yer kalmamış.' }[n] || 'Odaya girilemedi.'); macSil(); },
  basla(once) { if (bekliyor) { bekliyor = 0; modal.locked = false; const f = started; started = false; close(); started = f; } $('title').hidden = true; if (once) { rev++; fogUpdate(); return; } G.tut = -1; begin(); if (!G.kl[YER].oldu) say(`Klanın: ${kAd(YER)}. Rengin ${RENK[YER][1].toLocaleLowerCase('tr')}. ${muttefik()}`, 0, 7000); if (G.pend) totems(); },
  geldi(m) { if (bekliyor && started) { bekliyor = 0; modal.locked = false; close(); } if (!!m.p !== paused || m.h !== speed) saatYaz(!!m.p, m.h); },
  bekle(n) { if (started && !G.bitti) bekleme(n === 'kapandi' ? 'Oyunu kuran ayrıldı, savaş durdu. Geri dönerse kaldığı yerden sürer.' : 'Kurandan haber gelmiyor, bekleniyor. Bağlantısı düzelince savaş sürer.'); else if (!started) bekleme('Oyunu kuran odayı kapattı.'); },
  olay(t, x) { if (t === 'hata') return err(x); if (t === 'age') { const [b, a] = x; if (!AGES[a] || !G.kl[b]) return; if (b === YER) olay('age', a); else say(`${kAd(b)}: ${AGES[a].n}`, 0, 4000); return; } if (t === 'tech' && !Object.hasOwn(T, x)) return; if ((t === 'die' || t === 'fx') && x.team !== YER && !G.vis[ix(x.x | 0, x.y | 0)]) return ui.sel.delete(x.id); olay(t, x); },
});
let klAc = 0;   // telefonda kalabalık klan listesi katlı durur
function savasHud() {
  const kat = W < 700 && KLAR.length > 4, gz = kat && !klAc ? KLAR.filter(k => k.t === YER || !k.oldu && k.G.kut) : KLAR;
  const f = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, h = (kat ? `<button class="kls ince" data-klx="1" aria-expanded="${!!klAc}"><b>${klAc ? 'Listeyi kapat' : `${kSag().length} klan ayakta, göster`}</b></button>` : '') + gz.map(k => `<button class="kls ${KLAR.length > 4 ? 'ince' : ''} ${k.oldu ? 'yok' : ''}" data-kl="${k.t}">${nokta(k.t)}<b>${esc(k.ad)}${k.t === YER ? ' (sen)' : ''}</b><span>${k.oldu ? 'Ocağı söndü' : k.kop ? 'Bağlantısı koptu, bilgisayarda' : k.G.kut ? `Çember tamam, ${f(k.G.kut)} kaldı` : `${AGES[k.G.age].n}, ${k.G.tot.length} taş${k.t !== YER && dost(k.t, YER) ? ', müttefik' : ''}`}</span></button>`).join('');
  if ($('quest').dataset.s !== h) { $('quest').innerHTML = h; $('quest').dataset.s = h; }
}
const savasMenu = () => `<div class="row"><div><b>Müzik</b><span>Gündüz, gece ve akın için ayrı parça</span></div><button data-a="muz">${['Kapalı', 'Kısık', 'Açık'][mz.v]}</button></div><div class="row"><div><b>Sesler</b><span>Balta, kazma, ok, dere, ateş, kuşlar ve gece</span></div><button data-a="snd">${snd.on ? 'Açık' : 'Kapalı'}</button></div><div class="row"><div><b>Boştakiler iş bulsun</b><span>Boş kalan toplayıcı en çok gereken kaynağa gider</span></div><button data-a="auto">${G.auto ? 'Açık' : 'Kapalı'}</button></div><div class="row"><div><b>Kendiliğinden savunma</b><span>Boştaki savaşçılar merkeze saldırana koşar, işçiler kaçıp eve sığınır</span></div><button data-a="sav">${G.sav === 0 ? 'Kapalı' : 'Açık'}</button></div><div class="row"><div><b>${mac.misafir ? 'Ayrıl' : 'Kaydet ve çık'}</b><span>${mac.misafir ? 'Klanını bilgisayar sürdürür, aynı bağlantıyla dönersin' : mac.kur ? 'Savaş herkes için durur, sen dönünce sürer' : 'Savaş bu tarayıcıda bekler'}</span></div><button data-a="bas">Çık</button></div><div class="row"><div><b>Teslim ol</b><span>${macAc() ? 'Ocağın söner, savaş ötekilerle sürer' : 'Bu savaş silinir'}</span></div><button data-a="teslim">Teslim ol</button></div>`;
const savasYardim = '<div class="row"><div><b>Klan savaşı: nasıl kazanılır</b><span>Rakip ocakları söndür ya da on iki dikilitaşı dikip tapınağını beş dakika koru. Çember çağla büyür: Dikilitaş çağında 4, sonraki her çağda 2 taş daha. Ocağı sönen klan dağılır, ambarının üçte biri yıkana kalır.</span></div></div><div class="row"><div><b>Klan savaşı: saldırı</b><span>Savaşçıları seçip rakibin yapısına sağ tıkla ya da dokun. Kapıdan yalnız sahibi ve müttefiki geçer; yol kapalıysa savaşçılar suru döver. Ambara ve stok alanına vuran, malın bir kısmını kendi klanına taşır.</span></div></div>';
const tablo = () => `<div class="nd">${KLAR.map(k => `<p><span>${nokta(k.t)}${esc(k.ad)}${k.t === YER ? ' (sen)' : ''}</span><b>${AGES[k.G.age].n}, ${k.G.tot.length} taş, ${k.G.st.kill} öldürdü, ${k.G.st.lost} kaybetti</b></p>`).join('')}</div>`;
function savasSonu(b) {
  if (!mac.misafir) store.set(KEYS2, ''); macSil(); const iyi = b.tk === TAKIM[YER], takimi = KLAR.filter(k => dost(k.t, YER)).length, ad = KLAR.filter(k => TAKIM[k.t] === b.tk).map(k => k.ad).join(' ve '); sfx(iyi ? 'age' : 'raid'); onClose = null;
  modal(`<h2>${iyi ? takimi > 1 ? 'Vadi sizin' : 'Vadi senin' : 'Savaş bitti'}</h2><p>${iyi ? b.neden === 'cember' ? 'Çember beş dakika ayakta kaldı. Öbür klanlar taşların önünde diz çöktü.' : takimi > 1 ? 'Vadide yalnız sizin ocaklarınız yanıyor.' : 'Vadide yanan son ocak senin.' : b.neden === 'cember' ? `${esc(ad)} çemberini korudu ve vadiyi aldı.` : `Vadide yanan son ocak ${esc(ad)} klanının.`} Savaş ${Math.round(b.t / 60)} dakika sürdü.</p>${tablo()}${mac.misafir ? '' : '<button class="btn go" data-a="yeni">Yeni savaş</button>'}<button class="btn mid" data-a="bas">Giriş ekranı</button>`, { yeni() { basaDon(); savasKur(); }, bas: basaDon }, 1);
}
function elendin() { if (!macAc()) store.set(KEYS2, ''); modal(`<h2>Ocağın söndü</h2><p>Klan dağıldı, ama savaş sürüyor.${mac.kur ? ' Oyunu senin bilgisayarın yürütüyor: çıkarsan herkes için durur.' : ''}</p>${tablo()}<button class="btn go" data-a="close">Savaşı izle</button><button class="btn mid" data-a="bas">Giriş ekranı</button>`, { bas: basaDon }, 1); }
function basaDon() { if (macAc()) { if (mac.kur) persist(false); macKapat(1); } bekliyor = 0; saatYaz(false, 1); onClose = null; started = false; G.pend = null; close(); ui.sel.clear(); $('title').hidden = false; paint(); nav(store.get(KEY)); }
function start(s, y) {
  if (known) cloudOk = true;
  $('title').hidden = true; ac(); let got = null, fresh = !s;
  if (s) try { got = load(s); } catch { fresh = true; }
  if (fresh) { newGame(y ? y.site : 0); G.tut = y && y.reh === 0 ? -1 : 0; if (y) G.dif = y.dif; } begin();
  if (fresh) say(coarse ? 'Bir insana dokunup seç, sonra ağaca ya da çalıya dokun. Haritayı parmağınla kaydır.' : 'Sol tıkla ya da sürükleyerek seç, sağ tıkla gönder. Haritayı ok tuşlarıyla kaydır.', 0, 9000);
  else if (got && Object.keys(got).length) modal(`<h2>Tekrar hoş geldin</h2><p>Sen yokken klan çalıştı:</p><p><b>${Object.entries(got).map(([k, v]) => `+${v} ${RN[k].toLocaleLowerCase('tr')}`).join(', ')}</b></p><button class="btn go" data-a="close">Devam</button>`);
  else if (G.pend) totems();
}
// yeni oyun: tepe, zorluk ve rehber tek pencerede
const yo = { site: 0, dif: 1 };
function yeniOyun(site) {
  if (site !== undefined) yo.site = site; const S = SITES[yo.site], kay = store.get(KEY) || kayitli, tab = (a, L, s) => `<div class="tabs sar">${L.map((n, i) => `<button data-a="${a}:${i}" class="${i === s ? 'on' : ''}" aria-pressed="${i === s}">${n}</button>`).join('')}</div>`;
  modal(`<h2>${S.n}, ateşten önce</h2><p>Dört kişisiniz ve hava kararmadan ateş yakmanız gerek. Çakmaktaşı ve ağaç kampın hemen yanında.</p><h3>Hangi tepede?</h3>${tab('site', SITES.map(x => x.n), yo.site)}<p>${S.p}. ${S.d}</p><h3>Ne kadar zor?</h3>${tab('d', DIFS.map(x => x.n), yo.dif)}<p id="difd">${DIFS[yo.dif].d}. Oyun içinde değiştirebilirsin.</p>${kay ? '<p class="uyar">Kayıtlı oyunun silinir ve bu oyun onun yerine geçer.</p>' : ''}<button class="btn go" data-a="go">Rehberle başla</button><button class="btn mid" data-a="nog">Rehbersiz başla</button>`, {
    site(i) { yo.site = +i; yeniOyun(); }, d(i) { yo.dif = +i; yeniOyun(); }, go() { close(); start(null, { ...yo, reh: 1 }); }, nog() { close(); start(null, { ...yo, reh: 0 }); },
  });
}
initRender(C); const paint = () => { if (started) return; drawTitle($('title').firstElementChild, performance.now() / 1000); if (!calm) requestAnimationFrame(paint); }; paint(); if (calm) addEventListener('resize', paint); requestAnimationFrame(frame);
gzBasla(() => { titC = null; for (const k in icons) delete icons[k]; rev++; if (started) { hud(); panel(); } else { if ($('tanit').firstChild) tanit(); if (calm) paint(); } });   // görseller gelince her şey yeniden çizilir
let kayitli = null;
function nav(s) {
  let o = null; try { if (s) { o = JSON.parse(s); if (!SITES[o.site] || !AGES[o.age]) throw 0; } } catch { s = o = null; } kayitli = s;
  const kart = (id, ad, alt, go) => `<button class="btn${go ? ' go' : ''}" id="${id}"><b>${ad}</b><span>${alt}</span></button>`, od = /^#mac=([a-z0-9]{10})$/.exec(location.hash), sav = store.get(KEYS2);
  let h = od && MAC_AC && !started ? kart('bMac', 'Canlı maça katıl', 'Arkadaşın seni bekliyor', 1) : '';
  if (o) { const p = (o.tot || []).length + (o.gd || 0), k = (o.units || []).filter(u => u.team === 0 && u.k !== 'kopek').length; h += kart('cont', 'Devam et', `${SITES[o.site].n}, ${1 + Math.floor(o.t / DAY)}. gün, ${AGES[o.age].n.toLocaleLowerCase('tr')}. ${k} kişi${p ? `, ${p} dikilitaş` : ''}`, !h); }
  h += kart('fresh', o ? 'Yeni oyun' : 'Oyuna başla', 'Tepeni seç, dört kişi ve sönmüş bir ocakla başla', !h) + kart('bSavas', sav ? 'Klan savaşına dön' : 'Klan savaşı', sav ? 'Yarım kalan savaşın duruyor' : 'Yedi rakibe kadar, bilgisayara ya da arkadaşlarına karşı') + kart('bCode', 'Kayıt kodu', 'Başka cihazdaki oyununu buraya taşı');
  $('nav').innerHTML = h; $('bCode').onclick = codeIn; $('bSavas').onclick = () => store.get(KEYS2) ? savasDon() : savasKur(); $('fresh').onclick = () => yeniOyun(); if (s) $('cont').onclick = () => start(s);
  if (od && $('bMac')) { $('bMac').onclick = () => davet(od[1]); if (!nav.gor) { nav.gor = 1; davet(od[1]); } }
  tanit();
}
// giriş sayfasının aşağısı: çağlar, oynanış, tepeler, ses
const CAGR = ['kurt', 'ates', 'tapinak', 'tarla', 'comlek', 'bakir', 'atli', 'atokcu', 'zirhli'];
const NASIL = [['insan', 'Topla ve pişir', 'Toplayıcılar odun, taş, yiyecek ve su taşır. Buğday değirmende una, fırında ekmeğe dönüşür. Aç kalan klan küser.'], ['atesk', 'Geceyi atlat', 'Karanlıkta kurtlar iner. Ocak ve ateş yerleri çevresini aydınlatır, kışın da ısıtır.'],
  ['tapinak', 'Çemberi kur', 'Diktiğin her taşa bir hayvan seçersin; tilki, boğa ya da turna klana kendi gücünü verir. Tamamlanan çemberi gömüp yenisine başlarsın.'], ['kule', 'Tepeyi savun', 'Akıncılar birkaç yönden gelir. Sur ör, kule dik; mızrakçı, okçu ve atlılarını hizaya sok.']];
function tanit() {
  const g = G, im = k => `<img alt="" src="${icon(k)}">`; let h; if (!G) G = { t: 0, age: 0, site: 0 };
  try { h = `<section><h2>Ateşten kaleye dokuz çağ</h2><ol class="cagl">${AGES.map((a, i) => `<li>${im(CAGR[i])}<b>${a.n}</b><span>${a.d}</span></li>`).join('')}</ol><p>Kale çağından sonra altın çağ basamakları gelir ve oyun sürer. Kaydın bu cihazda kendiliğinden tutulur.</p></section>
<section><h2>Nasıl oynanır</h2><ul class="nasil">${NASIL.map(([k, b, d]) => `<li>${im(k)}<div><b>${b}</b><span>${d}</span></div></li>`).join('')}</ul><dl class="tus">${(coarse ? [['Dokun', 'seç, sonra gideceği yere dokun'], ['Sürükle', 'haritayı kaydır'], ['İki parmak', 'yakınlaş, uzaklaş'], ['Alan seç', 'birkaç kişiyi birden seç']] : [['Sol tık', 'seç, sürükleyerek çoğunu seç'], ['Sağ tık', 'gönder, topla, saldır'], ['Ok tuşları', 'haritayı kaydır'], ['Tekerlek', 'yakınlaş, uzaklaş'], ['Boşluk', 'duraklat'], ['M', 'dünya haritası']]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
<section><h2>Yedi tepe</h2><p>Her vadinin suyu, ormanı, taşı ve sürüsü başkadır. Birini seçip orada başla.</p><div class="tepel">${SITES.map((s, i) => `<button data-s="${i}"><i style="background:linear-gradient(160deg,rgb(${s.g[0]}),rgb(${s.g[1]}))"></i><b>${s.n}</b><em>${s.p}</em><span>${s.d}</span></button>`).join('')}</div></section>
<section class="sesl"><h2>Ses ve müzik</h2><button data-m>Müzik: ${['kapalı', 'kısık', 'açık'][mz.v]}</button><button data-e>Sesler: ${snd.on ? 'açık' : 'kapalı'}</button></section>`; } finally { G = g; }
  const T = $('tanit'); T.innerHTML = h; T.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) return yeniOyun(+b.dataset.s);
    if ('m' in b.dataset) { mz.v = (mz.v + 1) % 3; store.set('tt-muz', String(mz.v)); mzKilit(); b.textContent = 'Müzik: ' + ['kapalı', 'kısık', 'açık'][mz.v]; } else { snd.on = !snd.on; store.set('tt-snd', snd.on ? '1' : '0'); b.textContent = 'Sesler: ' + (snd.on ? 'açık' : 'kapalı'); } };
}
$('asagi').onclick = () => $('tanit').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
function boot(d) {
  if (d && d.s) { start(d.s); initCloud().then(() => { cloudOk = cloudRead; }); return; }
  const l = store.get(KEY); let done = false; const at = s => { try { return JSON.parse(s).at || 0; } catch { return 0; } };
  const f = r => {
    // kayıt geç geldiyse ezmeden önce sor
    if (started) { if (r && at(r) > at(l) + 2000) modal(`<h2>Hesabında bir kayıt var</h2><p>Oyun başladıktan sonra yüklendi. Hangisiyle sürsün?</p><button class="btn go" data-a="old">Hesaptaki kaydı yükle</button><button class="btn" data-a="new">Şimdiki oyunla devam et</button>`, { old() { try { load(r); } catch { } cloudOk = true; close(); begin(); }, new() { cloudOk = true; close(); } }, 1); else cloudOk = cloudRead; return; } if (r && at(r) > at(l) + 2000) nav(r); else if (!done) nav(l); done = true; };
  initCloud().then(r => { known = cloudRead; f(r); }); setTimeout(() => { if (!done) f(null); }, l ? 1500 : 4000);
}
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
$('ver').textContent = 'Beta ' + VER.replace('-beta', '');
new ResizeObserver(() => document.documentElement.style.setProperty('--ust', document.getElementById('top').getBoundingClientRect().bottom + 'px')).observe(document.getElementById('top'));   // telefonda üst çubuk iki üç satıra çıkabilir
addEventListener('hashchange', () => { nav.gor = 0; if (!started) nav(store.get(KEY)); });
window.__tt = { mz, snd, sfx, encode, decode, info, ui, select, start, toScr, tap, go, get G() { return G; } };
}
