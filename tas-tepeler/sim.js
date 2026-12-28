'use strict';
// Simülasyon: çizim ve arayüzden bağımsız. Olayları emit() ile bildirir.
let G = null, M = null;
let emit = () => {};
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ix = (x, y) => y * N + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const DAY = 200, NIGHT0 = .66;     // günün son üçte biri gece

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function noise(seed, sc) {
  const r = rng(seed), S = 40, v = Array.from({ length: S * S }, r);
  return (x, y) => {
    x = x / sc + 3; y = y / sc + 3;
    const x0 = Math.floor(x), y0 = Math.floor(y); let fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const g = (i, j) => v[(j % S) * S + i % S];
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy;
  };
}

// ---- harita ----
// HX, HY: ocağın yeri; KB: eski haritaya göre büyüklük
let HX = N >> 1, HY = N >> 1, KB = 1, PF, RC;
// BEN: kuralların şu an kimin gözünden işlediği. Tek kişilik oyunda hep 0'dır; klan savaşında savas.js değiştirir.
// Takımlar: 0, 3, 4, 5 klanlar; 1 akıncılar; 2 hayvanlar. MX: haritanın ortası, OCAK: bütün ocakların yeri
let BEN = 0, MX = N >> 1, OCAK = [[MX, MX]], TAKIM = new Array(10).fill(0);
const klan = t => t === 0 || t > 2, dost = (a, b) => a === b || (klan(a) && klan(b) && TAKIM[a] === TAKIM[b]);
const enOcak = (x, y) => { let b = 1e9; for (const [a, c] of OCAK) b = Math.min(b, Math.hypot(x - a, y - c)); return b; };
function setN(n) {
  HX = HY = MX = n >> 1; OCAK = [[MX, MX]]; if (PF && n === N) return; N = n; KB = n / 64;
  PF = { g: new Float32Array(n * n), st: new Int32Array(n * n), cl: new Int32Array(n * n), fr: new Int32Array(n * n), run: 0, h: [], f: [] }; RC = new Uint8Array(n * n);
}
setN(N);
const nehir = r => { const k = N > 64 ? 21 : 13, a = r() < .5; return OCAK.length > 1 ? MX : a ? k : N - k; };   // savaşta ırmak ortadan geçer
// dereler: kaynaktan ağza sıralı noktalar. Merkezin 9 karesinden içeri girmez.
function dereler(seed, site) {
  const s = SITES[site % SITES.length], r = rng(seed + 9), side = nehir(r), ph = r() * 6, riv = s.wet >= .8, q = rng(seed + 41), S = q() < .5 ? 1 : -1, R = 11 + q() * 2.5;
  const a = riv ? (side < MX ? 0 : Math.PI) + (q() - .5) * .9 : q() * 6.283, c = Math.cos(a), d = Math.sin(a), P0 = [MX + c * 45 * KB, MX + d * 45 * KB], Q = [MX - d * R * S, MX + c * R * S], P1 = [MX - c * 45 * KB, MX - d * 45 * KB], out = [];
  const trace = (A, B, C, w, k) => {   // A'dan C'ye, B'den geçen kıvrımlı yol
    const L = [], n = Math.round(90 * KB), bx = 2 * B[0] - (A[0] + C[0]) / 2, by = 2 * B[1] - (A[1] + C[1]) / 2, f = q() * 6;
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, tx = 2 * u * (bx - A[0]) + 2 * t * (C[0] - bx), ty = 2 * u * (by - A[1]) + 2 * t * (C[1] - by), l = Math.hypot(tx, ty) || 1, m = (Math.sin(t * 19 + f) * 1.5 + Math.sin(t * 41 + f * 2) * .5) * Math.min(1, u * 8, k ? t * 8 : 1);
      let x = u * u * A[0] + 2 * u * t * bx + t * t * C[0] - ty / l * m, y = u * u * A[1] + 2 * u * t * by + t * t * C[1] + tx / l * m; for (const [ox, oy] of OCAK) { const h = Math.hypot(x - ox, y - oy); if (h < 9.5) { x = ox + (x - ox) / h * 9.5; y = oy + (y - oy) / h * 9.5; } }
      if (riv && Math.abs(x - side - Math.sin(y / 7 + ph) * 4) < 1) { L.push([x, y]); break; }
      if (x > -1 && y > -1 && x < N + 1 && y < N + 1) L.push([x, y]);
    }
    return { p: L, w };
  };
  const M0 = trace(P0, Q, P1, .62, 1); out.push(M0);
  const j = M0.p.reduce((b, p) => Math.hypot(p[0] - Q[0], p[1] - Q[1]) < Math.hypot(b[0] - Q[0], b[1] - Q[1]) ? p : b), e = a + S * (1.57 + (q() - .5) * .5), K = [MX + Math.cos(e) * 27 * KB, MX + Math.sin(e) * 27 * KB];
  out.push(trace(K, [(K[0] + j[0]) / 2 + (q() - .5) * 5, (K[1] + j[1]) / 2 + (q() - .5) * 5], j, .42, 0));
  return out;
}
// hv 2: dereli harita. Eski kayıtlarda hv yoktur, arazileri aynı kalır.
function genTerrain(seed, site, hv) {
  const s = SITES[site % SITES.length], n1 = noise(seed + 1, 9), n2 = noise(seed + 2, 6), n3 = noise(seed + 3, 13);
  const t = new Uint8Array(N * N);   // 0 ot, 1 kuru ot, 2 kaya, 3 su, 4 geçit
  const r = rng(seed + 9), side = nehir(r), ph = r() * 6;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = n1(x, y) > .52 ? 1 : 0;
    const dh = enOcak(x, y);
    if (n2(x, y) * s.rock > .74 && dh > 5) v = 2;
    if (s.wet >= .8) {
      const c = side + Math.sin(y / 7 + ph) * 4;
      if (Math.abs(x - c) < 1.3 + s.wet * .5) v = (y % 17 < 3) ? 4 : 3;
    }
    if (s.wet > 0 && n3(x, y) > .8 && dh > 9 && v !== 4) v = 3;
    t[ix(x, y)] = v;
  }
  if (hv >= 2) for (const { p } of dereler(seed, site)) for (let i = 1; i < p.length; i++) for (let k = 0; k < 4; k++) {   // 5 dere: sığ, yürünür ama yavaşlatır
    const x = Math.floor(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / 4), y = Math.floor(p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / 4); if (inb(x, y) && t[ix(x, y)] < 3) t[ix(x, y)] = 5;
  }
  return t;
}
// Dağlar (6): geçilmez kütleler. Tohumdan hesaplanır, kayda yazılmaz; ocaklardan, ocakların orta yola giden patikasından ve sudan uzak durur.
function daglar(t, seed) {
  const q = rng(seed + 91), L = [], uz = (x, y, r) => OCAK.some(([a, b]) => { const dx = MX - a, dy = MX - b - 3, l = dx * dx + dy * dy || 1, k = clamp(((x - a) * dx + (y - b - 3) * dy) / l, 0, 1); return Math.hypot(x - a, y - b) < 12.5 + r || Math.hypot(x - a - dx * k, y - b - 3 - dy * k) < 3 + r; });
  const koy = (cx, cy, b) => {
    const s = [3, 5, 7][b], x0 = Math.round(cx - s / 2), y0 = Math.round(cy - s / 2); if (x0 < 1 || y0 < 1 || x0 + s > N - 1 || y0 + s > N - 1 || uz(x0 + s / 2, y0 + s / 2, s * .6)) return false;
    for (let y = y0 - 2; y < y0 + s + 2; y++) for (let x = x0 - 2; x < x0 + s + 2; x++) if (inb(x, y) && t[ix(x, y)] >= 3 && (t[ix(x, y)] !== 6 || x >= x0 - 1 && y >= y0 - 1 && x < x0 + s + 1 && y < y0 + s + 1)) return false;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (b < 1 || !((x === 0 || x === s - 1) && (y === 0 || y === s - 1))) t[ix(x0 + x, y0 + y)] = 6; L.push({ x: x0, y: y0, s, b, v: q() * 3 | 0 }); return true;
  };
  const n = Math.round(5 * (N / 90) ** 2);
  for (let i = 0, k = 0; i < 400 && k < n; i++) {   // sıradağ: büyük bir doruk, iki yanında alçalan tepeler
    const x = 4 + q() * (N - 8), y = 4 + q() * (N - 8), a = q() * 6.283; if (!koy(x, y, q() < .7 ? 2 : 1)) continue; k++; let X = x, Y = y;
    for (const [d, b] of [[7.6, 1], [13, 0], [-7.6, 1], [-12.4, 0]]) if (q() < .8) koy(X + Math.cos(a) * d + q() * 2 - 1, Y + Math.sin(a) * d + q() * 2 - 1, b);
  }
  return L;
}
// yükselti: köşe başına piksel. Su, harita kenarı ve kampın çevresi düz. Yokuş yavaşlatır, yüksekten vuran güçlü vurur
const HMAX = 148; let HG = null, FLAT = false;
const hgt = (x, y) => { if (!HG || FLAT) return 0; x = clamp(x, 0, N - .001); y = clamp(y, 0, N - .001); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * (N + 1) + i; return (HG[k] * (1 - u) + HG[k + 1] * u) * (1 - v) + (HG[k + N + 1] * (1 - u) + HG[k + N + 2] * u) * v; };
function buildHeight() {
  const M1 = N + 1, a = noise(G.seed + 31, 10), b = noise(G.seed + 32, 4.5), sm = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, D = new Float32Array(M1 * M1).fill(99), h = new Float32Array(M1 * M1), q = rng(G.seed + 33), T = [];
  for (let i = 0; i < (N > 90 ? 10 * (N / 90) ** 2 | 0 : KB > 1 ? 10 : 5); i++) { const g = q() * 6.283, d = 15 + q() * (N > 90 ? N * .43 - 15 : KB > 1 ? 24 : 12); T.push([MX + Math.cos(g) * d, MX + Math.sin(g) * d, 4 + q() * 2.5, .4 + q() * .35]); }   // belirgin tepeler
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = G.ter[ix(x, y)]; if (t >= 3 && t < 6) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (y + j) * M1 + x + i; D[k] = Math.min(D[k], t === 5 ? 1.4 : 0); } }
  for (const s of [1, -1]) for (let q = 0; q < M1 * M1; q++) { const k = s > 0 ? q : M1 * M1 - 1 - q, x = k % M1, y = k / M1 | 0; for (const [i, j, w] of [[1, 0, 1], [0, 1, 1], [1, 1, 1.41], [-1, 1, 1.41]]) { const X = x - i * s, Y = y - j * s; if (X >= 0 && Y >= 0 && X < M1 && Y < M1) D[k] = Math.min(D[k], D[Y * M1 + X] + w); } }
  for (let y = 0; y < M1; y++) for (let x = 0; x < M1; x++) {
    let v = clamp((a(x, y) * .78 + b(x, y) * .22 - .27) / .46, 0, 1) * .72; for (const [X, Y, R, g] of T) v += g * sm(1.25 - Math.hypot(x - X, y - Y) / R); v = Math.min(1, v);
    const k = v * 4, f = Math.floor(k); v = .3 * v + .7 * (f + sm((k - f - .58) / .42)) / 4;   // basamaklı sırtlar
    const c = sm((enOcak(x - .5, y - .5) - 7) / 7); v = v * c + .36 * (1 - c);
    h[y * M1 + x] = HMAX * v * sm((D[y * M1 + x] - .5) / 5.5) * sm(Math.min(x, y, N - x, N - y) / 7);
  }
  for (const d of G.dag || []) {   // dağın eteği: altındaki zemin düzleşip biraz yükselir
    const X = d.x + d.s / 2, Y = d.y + d.s / 2, R = d.s / 2, z = Math.min(HMAX - 4, h[(Y | 0) * M1 + (X | 0)] * .7 + 14 + d.b * 9);
    for (let y = Math.max(0, d.y - 4); y <= Math.min(N, d.y + d.s + 4); y++) for (let x = Math.max(0, d.x - 4); x <= Math.min(N, d.x + d.s + 4); x++) { const e = Math.max(0, Math.max(Math.abs(x - X), Math.abs(y - Y)) - R), k = y * M1 + x, w = e < .1 ? 1 : (1 - sm(e / 4)) * sm(D[k] / 3); h[k] += (z - h[k]) * w; }
  }
  HG = h;
}
function genMap(seed, site) {
  const s = SITES[site % SITES.length], r = rng(seed + 77), nt = noise(seed + 5, 7), nodes = [];
  G.ter = genTerrain(seed, site, G.hv); G.dag = G.hv >= 3 ? daglar(G.ter, seed) : [];
  G.node = new Array(N * N).fill(null);
  const put = (x, y, t, a) => {
    if (!inb(x, y) || G.ter[ix(x, y)] >= 3 || G.node[ix(x, y)] || enOcak(x, y) < 4.2) return;
    a = a || Math.round(NODE[t].a * (.7 + r() * .6)); G.node[ix(x, y)] = { t, a, m: a };
  };
  const clump = (cx, cy, t, n, sp) => { for (let i = 0; i < n; i++) put(Math.round(cx + (r() + r() - 1) * sp), Math.round(cy + (r() + r() - 1) * sp), t); };
  let cx = MX, cy = MX; const ring = (d0, d1) => { const a = r() * 6.283, d = d0 + r() * (d1 - d0); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; };
  // başlangıç çevresi her zaman oynanabilir olsun
  for ([cx, cy] of OCAK) { clump(...ring(6, 7.5), 'bush', 9, 2.4); clump(...ring(7, 9), 'tree', 16, 3); clump(...ring(7, 9), 'tree', 14, 3);
  clump(...ring(7, 8.5), 'flint', 6, 1.8); clump(...ring(8, 10), 'stone', 9, 2); clump(...ring(7, 10), 'wheat', 14, 3); if (OCAK.length > 1) { clump(...ring(8, 10.5), 'elma', 5, 1.8); clump(...ring(12, 14), 'stone', 8, 2); clump(...ring(11, 14), 'bush', 7, 2.2); } } [cx, cy] = [MX, MX];
  const uz = N > 90 ? N * .46 : KB > 1 ? 41 : 30, ck = KB * KB;   // büyük haritada yataklar da çoğalır ve uzağa yayılır
  for (let i = 0; i < 7 * s.rock * ck; i++) clump(...ring(13, uz), 'stone', 7, 2);
  for (let i = 0; i < 6 * (s.fl || 1) * ck; i++) clump(...ring(13, uz), 'flint', 5, 1.8);
  for (let i = 0; i < 9 * ck; i++) clump(...ring(12, uz), 'bush', 6, 2.2);
  for (let i = 0; i < 9 * ck; i++) clump(...ring(12, uz), 'wheat', 12, 3);
  if (OCAK.length < 2) clump(...ring(8, 10.5), 'elma', 5, 1.8); for (let i = 0; i < 6 * ck; i++) clump(...ring(12, uz), 'elma', 5, 2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (enOcak(x, y) > 9 && nt(x, y) * s.tree > .62 && r() < .5) put(x, y, 'tree');
}
function carve(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) if (inb(x + a, y + b)) {
      const k = ix(x + a, y + b); if (G.ter[k] === 3) { G.ter[k] = 4; G.fords.push(k); } if (G.node[k] && NODE[G.node[k].t].blk) G.node[k] = null; setBlk(k);
    }
  }
}
function setBlk(i) {
  let v = G.ter[i] === 3 || G.ter[i] === 6 ? 1 : 0;
  if (G.node[i] && NODE[G.node[i].t].blk) v = 1;
  const b = G.occ[i] && G.by.get(G.occ[i]);
  if (G.hoy && G.hoy.length && hoyukte(i % N, i / N | 0).length) v = 1;
  if (b) v = B[b.k].walk ? 0 : B[b.k].gate ? 2 : 1;
  G.blk[i] = v;
}
const pass = (i, team) => G.blk[i] === 0 || (G.blk[i] === 2 && klan(team) && (!G.kl || dost(G.by.get(G.occ[i]).team, team)));

// ---- yol bulma ----
function findPath(sx, sy, R, team) {
  const run = ++PF.run, { g, st, cl, fr, h, f } = PF; h.length = f.length = 0;
  const H = i => { const x = i % N, y = i / N | 0, dx = Math.max(R[0] - x, 0, x - R[2]), dy = Math.max(R[1] - y, 0, y - R[3]); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
  const push = (i, v) => { let k = h.length; h.push(i); f.push(v); while (k) { const p = k - 1 >> 1; if (f[p] <= f[k]) break; [h[p], h[k]] = [h[k], h[p]]; [f[p], f[k]] = [f[k], f[p]]; k = p; } };
  const pop = () => {
    const r = h[0], a = h.pop(), b = f.pop();
    if (h.length) { h[0] = a; f[0] = b; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= h.length) break; if (c + 1 < h.length && f[c + 1] < f[c]) c++; if (f[k] <= f[c]) break; [h[c], h[k]] = [h[k], h[c]]; [f[c], f[k]] = [f[k], f[c]]; k = c; } }
    return r;
  };
  const s = ix(clamp(sx | 0, 0, N - 1), clamp(sy | 0, 0, N - 1));
  st[s] = run; g[s] = 0; fr[s] = -1; push(s, H(s));
  let best = s, bh = H(s), ok = false;
  while (h.length) {
    const c = pop(); if (cl[c] === run) continue; cl[c] = run;
    const hc = H(c); if (hc < bh) { bh = hc; best = c; }
    if (hc === 0) { ok = true; best = c; break; }
    const x = c % N, y = c / N | 0;
    for (let d = 0; d < 8; d++) {
      const nx = x + D8[d][0], ny = y + D8[d][1]; if (!inb(nx, ny)) continue;
      const n = ix(nx, ny); if (cl[n] === run || !pass(n, team)) continue;
      if (d > 3 && (!pass(ix(nx, y), team) || !pass(ix(x, ny), team))) continue;
      const ng = g[c] + (d > 3 ? 1.414 : 1); if (st[n] === run && g[n] <= ng) continue;
      st[n] = run; g[n] = ng; fr[n] = c; push(n, ng + H(n));
    }
  }
  const p = []; for (let i = best; i !== -1; i = fr[i]) p.push(i); p.reverse();
  return { p, ok };
}

// ---- kurulum ----
function applyMods() {
  const t = G.tech, p = G.perks, o = G.tot, n = k => o.filter(x => x === k).length, has = k => t[k] || 0;
  const al = 1 + .05 * (G.alt || 0), all = (1 + .08 * (p.el || 0) + .2 * has('bakir') + .2 * has('tuncal') + .05 * has('usta') + .12 * has('cebir') + .2 * has('buhar') + .12 * has('internet')) * al * (G.hiz || 1) * (1 + .09 * G.age);   // her çağ toplamayı %9 artırır
  M = {
    food: all * (1 + .2 * has('pisirme') + .14 * n('boga')), wood: all * (1 + .25 * has('balta') + .14 * n('orumcek')),
    stone: all * (1 + .3 * has('kizak') + .14 * n('koyun')), flint: all * (1 + .3 * n('tilki')),
    atk: al * (1 + .08 * (p.uc || 0)) * (1 + .2 * has('uc') + .3 * has('silah') + .25 * has('tunc') + .3 * has('demirci') + .05 * has('dans') + .1 * n('akrep')),
    hp: al * (1 + .08 * (p.uc || 0)) * (1 + .15 * has('deri') + .25 * has('zirh') + .12 * has('tip') + .15 * has('penisilin') + .12 * has('gen') + .05 * has('dans') + .1 * n('domuz')),
    speed: (1 + .07 * n('turna')) * (1 + .1 * has('yol')), ates: 1 + .2 * has('barut'), isik: 1 + .25 * has('elektrik'), sifa: has('tip') ? 3 : 1, evsifa: has('penisilin') ? 4 : 1, rate: 1 + .09 * n('leopar'), train: (1 + .08 * (p.kusak || 0)) * (1 + .14 * n('ceylan')) * (1 + .35 * has('seri')), res: (1 + .08 * (p.kusak || 0)) * (1 + .2 * has('yazi') + .15 * has('felsefe') + .3 * has('matbaa') + .4 * has('internet')),
    faith: (1 + .25 * has('maya') + .25 * has('felsefe')) * (1 + .25 * n('ordek')), carry: 10 + 8 * has('comlek') + 10 * has('kosum'), nal: 1 + .12 * has('nal'), farm: 1 + .3 * has('orak') + .25 * has('takvim') + .4 * has('gen'), pen: 1 + .4 * has('suru'),
    tower: (1 + .35 * n('yilan')) * (1 + .15 * has('matematik') + .25 * has('barut')), bhp: (1 + .5 * has('kerpic') + .2 * has('matematik')) * (1 + .1 * (G.alt || 0)), harc: 1 + .4 * has('harc'), mal: all * (1 + has('elektrik')), su: 2.6, vult: 15 * n('akbaba'), pil: (1 - .06 * (p.tas || 0)) * (has('maya') ? .8 : 1),
  };
}
// sur, kapı ve kulenin çağa bağlı kademesi: 0 Çömlek … 4 Kale … 10 2000'ler
const kad = (a = G.age) => clamp(a - 4, 0, 10);
const surK = (k, a = G.age, m = M) => k === 'kulube' ? 1 + .3 * evK(a) : B[k].kad ? (1 + .4 * kad(a)) * m.harc : 1;
const cadi = (k, a = G.age) => CADI[k].reduce((n, [c, s]) => a >= c ? s : n, CADI[k][0][1]);
const bAd = k => CADI[k] ? cadi(k) : k === 'kulube' ? EVK[evK()] : KAD[k] ? KAD[k][kad()] : B[k].n;
// birim şimdi yetiştirilebilir mi: çağı gelmiş, yerini yenisi almamış, bilgisi öğrenilmiş
const acik = k => U[k].age <= G.age && !(U[k].bit < G.age) && (!U[k].tech || !!G.tech[U[k].tech]);
// en üst can değişince yaralı yapının can oranı korunur
function oranla(f) { const l = G.blds.filter(b => b.team === BEN).map(b => [b, b.hp / maxHp(b)]); f(); for (const [b, q] of l) b.hp = q * maxHp(b); }
const dif = () => DIFS[G.dif === undefined ? 1 : G.dif];
const diff = () => (1 + .35 * G.run + .12 * G.campLv) * dif().hp;
const season = () => SEAS[(dayN() - 1) % 4];
// günün havası: tohum ve gün belirler, yalnız görüntü. [tür, güç 0-1]; ilkbahar yağmur, yaz toz, sonbahar sis, kış tipi
function weather() {
  const d = dayN(), r = rng(G.seed + d * 7919), s = (d - 1) % 4, a = r(), t = tod(), t0 = s === 2 ? 0 : .12 + r() * .25, t1 = t0 + (s === 2 ? .3 : .22 + r() * .2);
  if ((d === 1 ? 0 : a) > [.85, .5, .8, .8][s] || (d === 1 && G.run === 0) || t < t0 || t > t1) return [s, 0];
  return [s, Math.min(1, (t - t0) / .04, (t1 - t) / .06)];
}
// ---- keşif ----
function addFind() {
  const open = G.finds.map(f => f.k), al = KB > 1 ? 2 : 1, ks = Object.keys(FINDS).filter(k => open.filter(o => o === k).length < al); if (!ks.length) return;
  for (let i = 0; i < 80; i++) {
    const x = rnd(3, N - 3) | 0, y = rnd(3, N - 3) | 0, c = ix(x, y), d = enOcak(x, y);
    if (d < 13 || !RC[c] || G.exp[c] || G.occ[c] || G.blk[c] || G.node[c] || G.finds.some(f => Math.hypot(f.x - x, f.y - y) < 8) || (G.camp && Math.hypot(x - G.camp[0], y - G.camp[1]) < 8)) continue;
    G.finds.push({ k: pick(ks), x, y }); return true;
  }
}
function checkFinds() {
  for (const f of [...G.finds]) for (const u of G.units) if (u.team === BEN && Math.hypot(u.x - f.x - .5, u.y - f.y - .5) < 1.9) {
    G.finds.splice(G.finds.indexOf(f), 1); G.st.finds = (G.st.finds || 0) + 1; let s = FINDS[f.k].d;
    if (f.k === 'magara') for (let i = 0; i < 2; i++) addUnit('insan', u.x, u.y, BEN);
    if (f.k === 'mezar') gain('faith', 45, false);
    if (f.k === 'terk') { gain('wood', 120, false); gain('food', 90, false); }
    if (f.k === 'obsidyen') gain('flint', 70, false);
    if (f.k === 'pinar') { G.buff = Math.max(G.buff, 45); for (const o of G.units) if (o.team === BEN) o.hp = maxHp(o); }
    if (f.k === 'resim') { const busy = G.blds.flatMap(b => b.team === BEN ? b.q.map(q => q.k) : []), ks = Object.keys(T).filter(k => !T[k].inf && T[k].age <= G.age && !G.tech[k] && !busy.includes(k)); if (ks.length) { const k = pick(ks); G.tech[k] = 1; applyMods(); s = `Duvardaki çizimler bir şey öğretti: ${T[k].n} (${T[k].d})`; } else { gain('faith', 40, false); s = '+40 inanç'; } }
    emit('find', { ...f, s }); break;
  }
}
function checkAch() { for (const k in ACH) if (!G.ach[k] && ACH[k].t()) { G.ach[k] = 1; G.her += ACH[k].p; emit('ach', k); } }
// başka klanın yapı ve birimleri kendi bilgisi ve çağıyla ölçülür
const mOf = t => t === BEN ? M : G.kl[t].M, gOf = t => t === BEN || !G.kl || !G.kl[t] ? G : G.kl[t].G;
const maxHp = u => u.b ? B[u.k].hp * (!klan(u.team) ? diff() : mOf(u.team).bhp * surK(u.k, gOf(u.team).age, mOf(u.team))) : U[u.k].hp * (klan(u.team) ? mOf(u.team).hp : u.team === 1 ? .8 + .2 * diff() + .05 * G.raidN : 1);

function newGame(site = 0, carry = {}) {
  const seed = (Math.random() * 1e9) | 0; setN(BOY); savasKapat();
  G = {
    v: 1, n: N, hv: 2, kv: 1, gk: 0, k: yeniKiler(100), mut: 55, yas: 0, alt: 0, seed, site, run: carry.run || 0, t: DAY * .07, id: 1, age: 0, lit: false, res: { food: 100, wood: 0, stone: 0, flint: 0, faith: 0 },
    units: [], ins: [], blds: [], by: new Map(), occ: new Int32Array(N * N), blk: new Uint8Array(N * N), exp: new Uint8Array(N * N), vis: new Uint8Array(N * N), fords: [],
    tech: {}, tot: [], pend: null, perks: carry.perks || {}, her: carry.her || 0, dif: carry.dif === undefined ? 1 : carry.dif, ach: carry.ach || {}, finds: [], best: carry.best || { day: 0, pil: 0, runs: 0 }, q: carry.run ? 100 : 0, gq: null,
    raidT: 420, raidN: 0, campLv: 0, campT: 0, camp: null, evT: 200, buff: 0, auto: !!carry.auto, wolfN: 0, inc: { food: 0, wood: 0, stone: 0, flint: 0, faith: 0 }, got: { food: 0, wood: 0, stone: 0, flint: 0, faith: 0 },
    st: { kill: 0, lost: 0, camps: 0, raids: 0, finds: 0 }, over: false,
  };
  G.k.su = 50; G.k.mizrak = 2; applyMods(); G.w = dunyaKur(carry.w); genMap(seed, site); suBak();
  for (let i = 0; i < N * N; i++) setBlk(i);
  const p = G.perks;
  addBld('ocak', HX - 1, HY - 1, 0, 1); addBld('stok', HX + 3, HY - 2, 0, 1);
  if (p.azik) { G.res.food += 100 * p.azik; G.res.wood += 100 * p.azik; G.res.stone += 40 * p.azik; }
  for (let i = 0; i < 4 + (p.soy || 0); i++) { const a = i / (4 + (p.soy || 0)) * 6.283; addUnit('insan', HX + .5 + Math.cos(a) * 2.6, HY + .5 + Math.sin(a) * 2.6, 0); }
  if (p.kor) { G.lit = true; G.age = 1; }
  placeCamp(); for (let i = 0; i < 5 * KB * KB; i++) spawnHerd(); reveal(); flood(); dereyiGoster(); baliklar(balikN()); for (let i = 0; i < 6 * KB * KB; i++) addFind();
}
function addUnit(k, x, y, team) {
  const u = { id: G.id++, k, x, y, team, hp: 1, st: 'idle', cd: 0, f: 1, tt: rnd(9) }; u.hp = maxHp(u); G.units.push(u); G.by.set(u.id, u); return u;
}
function addBld(k, x, y, team, prog = 0) {
  const b = { id: G.id++, b: 1, k, x, y, s: B[k].s, team, prog, hp: 1, q: [], cd: 0 }; b.hp = maxHp(b) * (prog || .1);
  G.blds.push(b); G.by.set(b.id, b);
  for (let j = 0; j < b.s; j++) for (let i = 0; i < b.s; i++) { const c = ix(x + i, y + j); G.occ[c] = b.id; if (B[k].walk) G.node[c] = null; setBlk(c); }
  return b;
}
function rmBld(b) {
  if (klan(b.team)) goOut(b);
  G.blds.splice(G.blds.indexOf(b), 1); G.by.delete(b.id);
  for (let j = 0; j < b.s; j++) for (let i = 0; i < b.s; i++) { const c = ix(b.x + i, b.y + j); G.occ[c] = 0; setBlk(c); }
}
function placeCamp() {
  const k0 = KB > 1 ? 12 : 6, k1 = N - 3 - k0, cs = [[k0, k0], [k1, k0], [k0, k1], [k1, k1]].filter(c => !G.camp || c[0] !== G.camp[0] || c[1] !== G.camp[1]);
  const [cx, cy] = pick(cs); G.camp = [cx, cy];
  for (let y = cy - 3; y < cy + 6; y++) for (let x = cx - 3; x < cx + 6; x++) if (inb(x, y)) { const k = ix(x, y); if (G.occ[k]) continue; G.node[k] = null; if (G.ter[k] === 3 || G.ter[k] === 5) { G.ter[k] = 4; G.fords.push(k); } setBlk(k); }
  for (const [a, b] of [[-2, 0], [2, -2], [2, 2]]) if (freeRect(cx + a, cy + b, 2)) addBld('rcadir', cx + a, cy + b, 1, 1);
  carve(HX, HY + 3, cx + 1, cy + 1); buildHeight();
  for (let i = 0; i < 3 + 2 * G.campLv; i++) addUnit(i % 3 === 2 ? 'rokcu' : 'rmizrak', cx + rnd(-1, 2), cy + rnd(-1, 2), 1).guard = 1;
}
function freeRect(x, y, s) { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (!inb(x + i, y + j) || G.occ[ix(x + i, y + j)] || G.ter[ix(x + i, y + j)] === 3 || hoyukte(x + i, y + j).length) return false; return true; }
function edgePos(min, max = 99) {
  for (let i = 0; i < 60; i++) { const x = rnd(1, N - 1), y = rnd(1, N - 1); const d = enOcak(x, y), c = ix(x | 0, y | 0); if (d > min && d < max && !G.blk[c] && !(G.kl ? KLAR.some(k => k.G.vis[c]) : G.vis[c])) return [x, y]; }
  return [2.5, HY + .5];
}
function spawnHerd() {
  const s = SITES[G.site % SITES.length], [x, y] = edgePos(9), ox = Math.random() < .28, n = ox ? 2 : 3 + (rnd(3) * s.herd | 0), yl = !ox && G.age >= 5 && Math.random() < .45;
  for (let i = 0; i < n; i++) { const px = clamp(x + rnd(-1.5, 1.5), 0, N - 1), py = clamp(y + rnd(-1.5, 1.5), 0, N - 1); if (!G.blk[ix(px | 0, py | 0)]) addUnit(ox ? 'okuz' : yl ? 'yilki' : 'ceylan', px, py, 2); }
}

// ---- sorgular ----
const can = c => Object.entries(c).every(([k, v]) => elde(k) >= v);
const pay = c => { for (const k in c) ver(k, -c[k]); kilerEsle(); };
const gain = (r, a, count = true, m) => { G.res[r] += a; if (m) G.k[m] += a; if (count) G.got[r] += a; };
const mine = k => G.blds.filter(b => b.team === BEN && b.k === k && b.prog >= 1);
const pop = () => { let n = G.ins.length + disari(); for (const u of G.units) if (u.team === BEN && !u.yar) n++; for (const b of G.blds) if (b.team === BEN) for (const q of b.q) if (q.t === 'u') n++; return n; };
const cap = () => { let n = 6 + 4 * (G.perks.yer || 0); for (const b of G.blds) if (b.team === BEN && b.prog >= 1) n += B[b.k].pop ? B[b.k].pop + evN() : 0; return Math.min(n, 120); };
const temple = () => G.blds.find(b => b.k === 'tapinak' && b.team === BEN && b.prog >= 1), ocagim = () => G.blds.find(b => b.k === 'ocak' && b.team === BEN);
const pillars = () => G.tot.length, dikili = () => pillars() + (G.gd || 0);   // dikili: gömülen çemberler dahil
const dayN = () => 1 + Math.floor((G.t + (G.gk || 0)) / DAY);
const tod = () => (G.t + (G.gk || 0)) % DAY / DAY;
const dark = () => { const t = tod(); return t < .06 ? 1 - t / .06 : t < NIGHT0 - .08 ? 0 : t < NIGHT0 ? (t - NIGHT0 + .08) / .08 : 1; };
const lightR = () => !G.lit ? 0 : G.res.wood > 0 ? 8.5 + Math.min(G.age, 6) * .6 : 4;
// yapıların ışığı: ocak yanıyorsa ve yapı bittiyse; odun yoksa kısılır
const bLight = b => { if (!klan(b.team) || b.prog < 1 || !B[b.k].lt) return 0; const g = gOf(b.team); return g.lit ? B[b.k].lt * (g.res.wood > 0 ? 1 : .6) * (g.tech.elektrik ? 1.25 : 1) : 0; };
const inLight = (x, y) => { if (!G.lit) return false; if (Math.hypot(x - HX - .5, y - HY - .5) < lightR()) return true; for (const b of G.blds) { const r = dost(b.team, BEN) && bLight(b); if (r && Math.hypot(x - b.x - b.s / 2, y - b.y - b.s / 2) < r) return true; } return false; };
const techCost = k => { const l = T[k].inf ? G.tech[k] || 0 : 0, c = {}; for (const r in T[k].c) c[r] = Math.round(T[k].c[r] * Math.pow(1.35, l)); return c; };
const pilCost = () => { const n = pillars() + 5 * (G.gs || 0) + G.blds.reduce((a, b) => a + (b.team === BEN ? b.q.filter(q => q.t === 'p').length : 0), 0); return { stone: Math.round((60 + 28 * n) * M.pil), food: Math.round((50 + 24 * n) * M.pil) }; };
const perkCost = k => Math.round(PERKS[k].c * Math.pow(1.4, G.perks[k] || 0));
const rectOf = o => o.b ? [o.x, o.y, o.x + o.s, o.y + o.s] : [o.x, o.y, o.x, o.y];
const nodeRect = i => { const x = i % N, y = i / N | 0; return [x, y, x + 1, y + 1]; };
const dRect = (u, r) => Math.hypot(Math.max(r[0] - u.x, 0, u.x - r[2]), Math.max(r[1] - u.y, 0, u.y - r[3]));
const dist = (a, b) => dRect(a, rectOf(b));
const foes = (a, b) => { const p = a.team, q = b.team; if (p === q) return false; if (klan(p)) return klan(q) ? TAKIM[p] !== TAKIM[q] : q === 1 || b.k === 'kurt' || !!b.mad; return klan(q) && (p === 1 || a.k === 'kurt'); };
const dusman = o => o.team === 1 || (klan(o.team) && !dost(o.team, BEN));   // silah çekebilecek yabancı
// sıradaki çağ; çağlar bitince altın çağ basamakları
function sonraki() {
  if (AGES[G.age + 1]) return AGES[G.age + 1]; const n = G.alt || 0, c = {}; for (const r in ALTIN.c) c[r] = Math.round(ALTIN.c[r] * Math.pow(1.25, n) / 50) * 50;
  return { ...ALTIN, n: `${n + 1}. gelecek adımı`, c };
}
function ageBlock() {
  const a = sonraki();
  if (a.pop && pop() < a.pop) return `En az ${a.pop} kişi gerekli`;
  if (a.pil && dikili() < a.pil) return `Toplam ${a.pil} dikilitaş gerekli (şimdi ${dikili()})`;
  return '';
}
function canPlace(k, x, y) {
  const s = B[k].s;
  if (G.finds.some(f => f.x >= x && f.y >= y && f.x < x + s && f.y < y + s) || k !== 'tapinak' && hoyukte(x, y, s).length) return false;   // höyüğün üstüne yalnız yeni bir çember kurulur
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const c = ix(x + i, y + j); if (!inb(x + i, y + j) || !G.exp[c] || G.occ[c] || (G.ter[c] >= 3 && !(G.ter[c] === 5 && (k === 'duvar' || B[k].gate))) || (G.node[c] && NODE[G.node[c].t].blk)) return false;
  }
  return true;
}
// ocaktan yürüyerek ulaşılabilen kareler
function flood() {
  RC.fill(0); let best = 0, bk = 1, k = 1;
  for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) {   // ocağın iki yanı ayrı düşmüş olabilir: en geniş taraf sayılır
    const c = ix(HX + i, HY + j); if (!pass(c, BEN) || RC[c]) continue; k++; RC[c] = k; const q = [c]; let n = 1;
    while (q.length) { const c = q.pop(), x = c % N, y = c / N | 0; for (let d = 0; d < 4; d++) { const a = x + D8[d][0], b = y + D8[d][1], m = ix(a, b); if (inb(a, b) && !RC[m] && pass(m, BEN)) { RC[m] = k; q.push(m); n++; } } }
    if (n > best) { best = n; bk = k; }
  }
  if (k > 1) for (let c = 0; c < RC.length; c++) if (RC[c]) RC[c] = RC[c] === bk ? 1 : 0;
}
const open = c => { if (RC[c]) return true; const x = c % N, y = c / N | 0; for (const [a, b] of D8) if (inb(x + a, y + b) && RC[ix(x + a, y + b)]) return true; return false; };
function nearNode(x, y, test, max = 14, skip) {
  let b = -1, bd = max;
  const x0 = Math.max(0, x - max | 0), x1 = Math.min(N - 1, x + max | 0), y0 = Math.max(0, y - max | 0), y1 = Math.min(N - 1, y + max | 0);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const c = ix(i, j), n = G.node[c]; if (!n || n.a <= 0 || c === skip || !G.exp[c] || !test(n) || !open(c)) continue;
    const d = Math.hypot(i + .5 - x, j + .5 - y) + (n.busy || 0) * .8; if (d < bd) { bd = d; b = c; }
  }
  return b;
}

// ---- emirler ----
function stop(u) { u.st = 'idle'; u.path = null; u.tg = 0; u.g = null; u.w = 0; }
const yeni = u => { stop(u); u.home = null; u.kac = 0; u.kb = 0; u.vk = 0; u.yon = 0; };   // yeni emir: eski yer ve kaçış unutulur
// iki nokta arası, omuz payıyla birlikte açık mı?
function los(x0, y0, x1, y1, team) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), n = Math.ceil(d / .22), px = -dy / (d || 1) * .24, py = dx / (d || 1) * .24;
  for (let i = 0; i <= n; i++) { const x = x0 + dx * i / n, y = y0 + dy * i / n; for (let s = -1; s < 2; s++) { const a = Math.floor(x + px * s), b = Math.floor(y + py * s); if (!inb(a, b) || !pass(ix(a, b), team)) return false; } }
  return true;
}
function setPath(u, r, blockedGoal) {
  const R = blockedGoal ? [Math.floor(r[0]) - 1, Math.floor(r[1]) - 1, Math.ceil(r[2]), Math.ceil(r[3])] : [r[0] | 0, r[1] | 0, r[0] | 0, r[1] | 0];
  const o = findPath(u.x, u.y, R, u.team), P = o.p.map(i => [i % N + .5, (i / N | 0) + .5]); P[0] = [u.x, u.y];
  if (!blockedGoal && o.ok) { if (P.length > 1) P[P.length - 1] = [r[0], r[1]]; else P.push([r[0], r[1]]); }
  // zikzakları düz çizgiye indir
  const S = [P[0]]; let a = 0; while (a < P.length - 1) { let b = a + 1; while (b + 1 < P.length && los(...P[a], ...P[b + 1], u.team)) b++; S.push(P[b]); a = b; }
  u.path = S; u.pi = 1; u.ok = o.ok; u.w = 0; return o.ok;
}
function oMove(us, x, y, atk) {
  const n = us.length, w = Math.ceil(Math.sqrt(n));
  us.forEach((u, i) => {
    yeni(u); let tx = clamp(x + (i % w - (w - 1) / 2) * .7, .5, N - .5), ty = clamp(y + ((i / w | 0) - (w - 1) / 2) * .7, .5, N - .5);
    if (!pass(ix(tx | 0, ty | 0), u.team)) { tx = x; ty = y; }
    setPath(u, [tx, ty]); u.st = atk && U[u.k].mil ? 'amove' : 'move'; u.dst = [tx, ty];
  });
}
// diziliş: 0 küme, 1 saf, 2 kol, 3 çember. Yakın dövüşçüler önde ya da dışta, okçular korunaklı yerde durur
const DIZ = ['Küme', 'Saf', 'Kol', 'Çember'], onde = u => U[u.k].r < 2;
function dizYer(us, tip, x, y, a) {   // her birimin yeri: [birim, x, y]
  const c = Math.cos(a), s = Math.sin(a), yan = u => (u.x - x) * -s + (u.y - y) * c, A = us.filter(onde), O = us.filter(u => !onde(u)), out = [], S = .85;
  if (tip === 3) {
    // herkes bulunduğu yöne en yakın yere gider
    const don = l => l.sort((p, q) => { const f = u => (Math.atan2(u.y - y, u.x - x) - a + 9.4248) % 6.2832; return f(p) - f(q); }), D = A.length ? A : O, r = Math.max(1.3, D.length * S / 6.283);
    don(D).forEach((u, i) => { const t = a - 3.1416 + (i + .5) * 6.2832 / D.length; out.push([u, x + Math.cos(t) * r, y + Math.sin(t) * r, t]); });
    if (D === A && O.length) { const q = O.length === 1 ? 0 : Math.max(.45, Math.min(r - .8, O.length * S / 6.283)); don(O).forEach((u, i) => { const t = a - 3.1416 + (i + .5) * 6.2832 / O.length; out.push([u, x + Math.cos(t) * q, y + Math.sin(t) * q, t]); }); }
    return out;
  }
  const rows = [], w = tip === 2 ? 2 : Math.max(4, Math.min(10, Math.ceil(us.length / 2)));
  for (const l of [A, O]) { l.sort((p, q) => (q.x - p.x) * c + (q.y - p.y) * s); for (let i = 0; i < l.length; i += w) rows.push(l.slice(i, i + w).sort((p, q) => yan(p) - yan(q))); }
  rows.forEach((l, j) => l.forEach((u, i) => { const d = ((rows.length - 1) / 2 - j) * S, e = (i - (l.length - 1) / 2) * S; out.push([u, x + c * d - s * e, y + s * d + c * e, a]); }));
  return out;
}
function oDiz(us, x, y, a) {
  const dolu = new Set(), v = Math.min(...us.map(u => U[u.k].sp)), out = dizYer(us, G.diz, x, y, a);
  for (const p of out) {
    let [u, X, Y, t] = p; const c = (X | 0) + ',' + (Y | 0);
    if (!inb(X | 0, Y | 0) || X < 0 || Y < 0 || !pass(ix(X | 0, Y | 0), BEN)) {   // yer kapalıysa en yakın boş kare
      let b = null, bd = 1e9; for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) { const q = Math.floor(X) + i, r = Math.floor(Y) + j; if (!inb(q, r) || !pass(ix(q, r), BEN) || !RC[ix(q, r)] || dolu.has(q + ',' + r)) continue; const d = Math.hypot(q + .5 - X, r + .5 - Y); if (d < bd) { bd = d; b = [q + .5, r + .5]; } }
      [X, Y] = b || [x, y]; dolu.add((X | 0) + ',' + (Y | 0)); p[1] = X; p[2] = Y;
    }
    oMove([u], X, Y, 1); u.vk = v; u.yon = Math.cos(t) - Math.sin(t) >= 0 ? 1 : -1;
  }
  return out;
}
// yürüyüş emri: savaşçılar seçili dizilişle, ötekiler küme hâlinde
function yuru(us, x, y) {
  const S = G.diz ? us.filter(u => U[u.k].mil) : [], o = S.length > 1 ? us.filter(u => !S.includes(u)) : us; if (o.length) oMove(o, x, y, 1); if (S.length < 2) return [];
  const mx = S.reduce((a, u) => a + u.x, 0) / S.length, my = S.reduce((a, u) => a + u.y, 0) / S.length, uz = Math.hypot(x - mx, y - my) > 1; return oDiz(S, x, y, uz ? Math.atan2(y - my, x - mx) : Math.atan2(y - HY, x - HX));
}
// oldukları yerde dizilirler; yüzleri merkezden dışarı bakar
function hizala(us, tip) {
  G.diz = tip; us = us.filter(u => U[u.k].mil); if (us.length < 2) return []; const x = us.reduce((a, u) => a + u.x, 0) / us.length, y = us.reduce((a, u) => a + u.y, 0) / us.length;
  if (!tip) { oMove(us, x, y, 1); return []; } return oDiz(us, x, y, Math.atan2(y - HY, x - HX));
}
function oGather(u, g) {   // g: {n:kare} | {b:çalışma yeri} | {s:su karesi}
  if (u.k !== 'insan') return; const o = g.b && G.by.get(g.b); if (g.b && !isYeri(o)) return;
  const m = g.s !== undefined ? 'su' : g.b ? urun(o) : NODE[G.node[g.n].t].m, r = !m ? NODE[G.node[g.n].t].r : MAL[m].y ? 'food' : m;
  if (u.cr && (u.cr !== r || (u.ml && u.ml !== m))) u.ca = 0;
  yeni(u); u.g = { ...g }; u.cr = r; u.ml = m; u.bos = 0; u.gt = g.s !== undefined ? 'su' : g.b ? 'farm' : G.node[g.n].t; u.st = 'gather'; u.bad = 0;
}
const oBuild = (u, b) => { if (u.k !== 'insan') return; const g = u.g ? { ...u.g, t: u.gt, r: u.cr } : u.st === 'build' ? u.job : null; yeni(u); u.job = g; u.st = 'build'; u.tg = b.id; };
// eve girme: içerideki kişi G.units'ten çıkar, G.ins'te bekler; kimse ona saldıramaz
const inside = b => G.ins.filter(u => u.inb === b.id);
const roomIn = b => b.team === BEN && b.prog >= 1 && B[b.k].ev ? B[b.k].ev - inside(b).length - G.units.filter(u => u.st === 'enter' && u.tg === b.id).length : 0;
const oEnter = (u, b) => { const g = u.g ? { ...u.g, t: u.gt, r: u.cr } : u.st === 'build' ? u.job : null; yeni(u); u.job = g; u.st = 'enter'; u.tg = b.id; };
// önce istenen eve, dolarsa en yakın boş yere; giremeyenlerin sayısını döndürür
function shelter(us, first) {
  us = us.filter(u => !U[u.k].at && !U[u.k].ar);
  let left = 0; us = us.filter(u => u.team === BEN && !(u.st === 'enter' && first && u.tg === first.id)); for (const u of us) if (u.st === 'enter') stop(u);
  for (const u of us) { let b = first && roomIn(first) > 0 ? first : null; if (!b) { let bd = first ? 14 : 1e9; for (const o of G.blds) if (roomIn(o) > 0) { const d = dist(u, o); if (d < bd) { bd = d; b = o; } } } if (b) oEnter(u, b); else left++; }
  return left;
}
function goIn(u, b) { stop(u); u.mv = u.act = 0; u.home = u.back = u.res = null; u.inb = b.id; G.units.splice(G.units.indexOf(u), 1); G.by.delete(u.id); G.ins.push(u); emit('in', b); }
function doorOf(b) {
  const x = b.x + b.s / 2, y = b.y + b.s + .4; if (inb(x | 0, y | 0) && pass(ix(x | 0, y | 0), BEN)) return [x, y];
  for (let r = 1; r < 6; r++) for (let j = -r; j < b.s + r; j++) for (let i = -r; i < b.s + r; i++) if (inb(b.x + i, b.y + j) && pass(ix(b.x + i, b.y + j), BEN)) return [b.x + i + .5, b.y + j + .5];
  return [x, clamp(y, 0, N - .5)];
}
function goOut(b, only) {
  const l = inside(b).filter(u => !only || only(u)); if (!l.length) return 0; const [x, y] = doorOf(b); G.ins = G.ins.filter(u => !l.includes(u));
  l.forEach((u, i) => { delete u.inb; const a = x + (i % 3 - 1) * .35, c = y + (i / 3 | 0) * .35, ok = inb(a | 0, c | 0) && pass(ix(a | 0, c | 0), BEN); u.x = u.px = ok ? a : x; u.y = u.py = ok ? c : y; G.units.push(u); G.by.set(u.id, u); u.kac = 0; isine(u); });
  return l.length;
}
const oAttack = (u, t) => { yeni(u); u.st = 'attack'; u.tg = t.id; u.man = 1; };
// yapı ocağı dış dünyadan koparıyor mu?
function seals(k, x, y) {
  if (B[k].walk || B[k].gate) return false; const sum = () => { let n = 0; for (const v of RC) n += v; return n; };
  flood(); const a = sum(), s = B[k].s, old = []; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const c = ix(x + i, y + j); old.push([c, G.blk[c]]); G.blk[c] = 1; }
  flood(); const b = sum(); for (const [c, v] of old) G.blk[c] = v; flood(); return a > 200 && b < 200;
}
function place(k, x, y, us) {
  if (!canPlace(k, x, y)) return 'Buraya kurulamaz';
  if (!can(B[k].c)) return 'Kaynak yetmiyor';
  if (B[k].one && G.blds.some(b => b.k === k && b.team === BEN)) return 'Bir tapınak yeter';
  if (seals(k, x, y)) return k === 'duvar' ? 'Ocak dışarıya kapanır, araya kapı koy' : 'Burası ocağın yolunu kapatır';
  for (const h of hoyukte(x, y, B[k].s)) hoyukSil(h); pay(B[k].c); const b = addBld(k, x, y, BEN); us.forEach(u => oBuild(u, b)); return b;
}
function enqueue(b, t, k) {
  if (b.q.length >= 6) return 'Sıra dolu';
  let c, s;
  if (t === 'u') { c = U[k].c; s = U[k].t; if (pop() >= cap()) return 'Nüfus dolu, kulübe kur'; }
  if (t === 't') { c = techCost(k); s = T[k].t; if (G.blds.some(o => o.team === BEN && o.q.some(q => q.t === 't' && q.k === k))) return 'Zaten araştırılıyor'; }
  if (t === 'a') { const w = ageBlock(); if (w) return w; if (b.q.some(q => q.t === 'a')) return 'Zaten sürüyor'; const a = sonraki(); c = a.c; s = a.s; }
  if (t === 'p') { if (pillars() + b.q.filter(q => q.t === 'p').length >= 12) return 'Çember tamam'; if (G.kl && pillars() + b.q.filter(q => q.t === 'p').length >= pilSinir()) return `Bu çağda en çok ${pilSinir()} dikilitaş dikilir, çağ atla`; c = pilCost(); s = 22 + pillars() * 2; }
  if (!can(c)) return 'Kaynak yetmiyor';
  pay(c); b.q.push({ t, k, l: s, s, c }); return '';
}
function dequeue(b, i) { const q = b.q[i]; if (!q) return; for (const r in q.c) ver(r, q.c[r]); b.q.splice(i, 1); }
function rite(k) {
  if (!can(RITES[k].c)) return 'İnanç yetmiyor'; pay(RITES[k].c);
  if (k === 'bereket') G.buff = 60;
  if (k === 'yagmur') for (const n of G.node) if (n && (n.t === 'bush' || n.t === 'wheat' || n.t === 'elma' || n.t === 'tree')) n.a = n.m;
  if (k === 'ofke') for (const u of [...G.units]) if ((dusman(u) || u.k === 'kurt') && G.vis[ix(u.x | 0, u.y | 0)]) { emit('fx', { t: 'bolt', x: u.x, y: u.y }); hurt(u, 45, null); }
  emit('rite', k); return '';
}
function light() { if (!can(AGES[1].c)) return false; pay(AGES[1].c); G.lit = true; G.age = 1; emit('age', 1); reveal(); return true; }
function chooseTotem(k) { G.tot.push(k); G.pend = null; applyMods(); emit('pillar', k); }
function buyPerk(k) {
  const c = perkCost(k); if (G.her < c || (G.perks[k] || 0) >= PERKS[k].max) return false; G.her -= c; G.perks[k] = (G.perks[k] || 0) + 1; applyMods();
  if (k === 'soy') addUnit('insan', HX + .5, HY + 2.6, BEN); if (k === 'azik') { gain('food', 100, false); gain('wood', 100, false); gain('stone', 40, false); kilerEsle(); } return true;
}
// Tapınağı gömmek: çember toprağın altında kalır, klan aynı vadide sürer. Gün ve kamp payı bir önceki gömmeden sayılır.
const HOYUK = 8, canBury = () => !G.kl && G.age >= 3 && pillars() >= 8 && !!temple();
const herGain = () => pillars() * 2 + G.age * 3 + (G.alt || 0) * 4 + (Math.max(0, dayN() - (G.gg || 0)) >> 1) + Math.max(0, G.st.camps - (G.gc || 0)) * 4 + (pillars() >= 12 ? 8 : 0);
const hoyukte = (x, y, s = 1) => (G.hoy || []).filter(h => x < h.x + 5 && y < h.y + 5 && x + s > h.x && y + s > h.y);
function hoyukSil(h) { G.hoy.splice(G.hoy.indexOf(h), 1); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) setBlk(ix(h.x + i, h.y + j)); }
function gom() {
  if (!canBury()) return 'Gömmek için Tarım çağı ve 8 dikilitaş gerekli'; const b = temple(); if (b.q.length || G.pend) return 'Önce sıradaki dikilitaş bitsin';
  const h = { x: b.x, y: b.y, n: pillars(), g: dayN(), t0: +G.t.toFixed(1) }, p = herGain(); G.her += p; G.best = { day: Math.max(G.best.day, dayN()), pil: Math.max(G.best.pil, pillars()), runs: G.best.runs + 1 };
  G.gd = (G.gd || 0) + pillars(); G.gs = (G.gs || 0) + 1; G.gg = dayN(); G.gc = G.st.camps; G.run++; G.tot = []; rmBld(b); (G.hoy = G.hoy || []).push(h); if (G.hoy.length > HOYUK) hoyukSil(G.hoy[0]);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const c = ix(b.x + i, b.y + j); G.node[c] = null; setBlk(c); } applyMods(); flood(); emit('gomuldu', { ...h, p }); return p;
}
function carryOver(mult = 1, next = 1) {
  return { run: G.run + next, perks: G.perks, her: G.her + Math.round(herGain() * mult), auto: G.auto, dif: G.dif, ach: G.ach, w: G.w, best: { day: Math.max(G.best.day, dayN()), pil: Math.max(G.best.pil, pillars()), runs: G.best.runs + next } };
}

// ---- kendiliğinden savunma ----
const oto = () => G.sav !== 0;
let TEH = [];   // merkeze ya da yapılara saldıranlar
function tehdit() {
  const bs = G.blds.filter(b => b.team === BEN);
  TEH = !oto() ? [] : G.units.filter(u => {
    if (u.hp <= 0 || !(dusman(u) || (u.k === 'kurt' && u.st === 'attack')) || !G.vis[ix(u.x | 0, u.y | 0)]) return false;
    if (Math.hypot(u.x - HX, u.y - HY) < 13) return true; if (u.guard && u.st !== 'attack') return false;
    return bs.some(b => dist(u, b) < (u.team !== 2 ? 7 : 3));
  });
}
const enYakin = (u, r) => { let b = null, bd = r; for (const o of TEH) if (o.hp > 0) { const d = dist(u, o); if (d < bd) { bd = d; b = o; } } return b; };
// işçinin korktuğu en yakın silahlı düşman (kurt sayılmaz, kampında duran nöbetçi de)
function korku(u, r) { let b = null, bd = r; for (const o of G.units) if (dusman(o) && U[o.k].mil && o.hp > 0 && !(o.guard && o.st !== 'attack')) { const d = Math.hypot(o.x - u.x, o.y - u.y); if (d < bd) { bd = d; b = o; } } return b; }
function kac(u, o) {
  const j = u.g ? { ...u.g, t: u.gt, r: u.cr } : u.job || null, kb = u.st === 'build' ? u.tg : u.kb || 0; let b = null, bd = 16;
  for (const h of G.blds) if (roomIn(h) > 0) { const d = dist(u, h); if (d < bd && d < dist(o, h) + 1) { bd = d; b = h; } }
  if (b) oEnter(u, b);
  else {   // yer yoksa düşmandan uzağa, ocağa doğru
    let best = null, bs = -1e9;
    for (let i = 0; i < 12; i++) { const a = i * .5236, x = u.x + Math.cos(a) * 6, y = u.y + Math.sin(a) * 6; if (x < 1 || y < 1 || x > N - 1 || y > N - 1 || !pass(ix(x | 0, y | 0), BEN) || !RC[ix(x | 0, y | 0)]) continue; let m = 99; for (const e of G.units) if (dusman(e) && U[e.k].mil) m = Math.min(m, Math.hypot(e.x - x, e.y - y)); const s = Math.min(m, 11) - Math.hypot(x - HX, y - HY) * .3; if (s > bs) { bs = s; best = [x, y]; } }
    if (!best) return; oMove([u], ...best);
  }
  u.job = j; u.kb = kb; u.kac = 1; u.kt = G.t; emit('kac', u);
}
// kaçan işçi tehlike geçince bıraktığı işe döner
function isine(u) {
  const b = u.kb && G.by.get(u.kb), j = u.job; u.kac = 0; u.kb = 0;
  if (b && (b.prog < 1 || b.hp < maxHp(b))) { oBuild(u, b); u.job = j; } else if (j) resume(u);
}

// ---- hasar ----
function hurt(t, d, by) {
  if (klan(t.team) && t.team !== BEN) return ile(t.team, () => hurt(t, d, by));   // tepkiyi vurulanın klanı verir
  if (t.hp <= 0) return; t.hp -= d; t.hit = G.t;
  if (t.hp <= 0) return kill(t, by);
  if (t.b || !by || by.b) { if (t.team === BEN) emit('alarm', t); return; }
  if (t.k === 'ceylan' || t.k === 'yilki') { if (t.st !== 'move') { const a = Math.atan2(t.y - by.y, t.x - by.x) + rnd(-.6, .6), x = clamp(t.x + Math.cos(a) * 4, 1, N - 1), y = clamp(t.y + Math.sin(a) * 4, 1, N - 1); oMove([t], x, y); } }
  else if (t.k === 'okuz') { t.mad = 1; if (t.st !== 'attack') oAttack(t, by); }
  else if (oto() && t.k === 'insan' && by.team !== 2 && !t.kac && !(t.man && t.st === 'attack')) kac(t, by);
  else if (!t.kac && t.st !== 'attack' && !(t.st === 'move' && t.team === BEN)) { const g = t.g, h = t.home || (t.team === BEN && t.st === 'idle' ? [t.x, t.y] : null); oAttack(t, by); t.back = g; t.man = 0; t.home = h; }
  if (t.team === BEN) emit('alarm', t);
}
function kill(t, by) {
  t.hp = 0; emit('die', t);
  if (t.b) {
    rmBld(t);
    if (t.k === 'rcadir') { gain('flint', 40); gain('food', 80); if (!G.blds.some(b => b.k === 'rcadir')) { G.st.camps++; G.campLv++; G.campT = 420; gain('faith', 50); emit('camp', 1); } }
    if (t.k === 'ocak') { if (G.kl) return ocakYikildi(t.team, by); G.over = true; emit('over'); }
    if (t.k === 'tapinak') emit('say', 'Tapınak yıkıldı! Dikilitaşların gücü sürüyor, çemberi yeniden kurabilirsin.');
    return;
  }
  G.units.splice(G.units.indexOf(t), 1); G.by.delete(t.id);
  if (t.team === BEN) { G.st.lost++; G.yas = (G.yas || 0) + 1; if (M.vult) gain('faith', M.vult); }
  else G.st.kill++;
  if (G.kl && klan(t.team) && by && klan(by.team)) gOf(by.team).st.kill++;
  const m = U[t.k].meat;
  if (m && by && klan(by.team)) {
    let c = -1; const x = t.x | 0, y = t.y | 0;
    for (const [a, b] of [[0, 0], ...D8]) { const i = ix(x + a, y + b); if (inb(x + a, y + b) && !G.node[i] && !G.occ[i] && !G.blk[i]) { c = i; break; } }
    if (c >= 0) { G.node[c] = { t: 'meat', a: m, m, e: G.t + 150 }; G.exp[c] = 1; if (by.k === 'insan') { for (const u of G.units) if (u.k === 'insan' && u.team === BEN && u.tg === t.id) oGather(u, { n: c }); } } else gain('food', m, true, 'et');
  }
}
const isikta = o => o.team === BEN || !G.kl ? inLight(o.x, o.y) : ile(o.team, () => inLight(o.x, o.y));
function acquire(u, r) {
  let b = null, bd = r;
  for (const o of G.units) if (foes(u, o)) { if (u.team === BEN && !G.vis[ix(o.x | 0, o.y | 0)]) continue; if (u.k === 'kurt' && isikta(o)) continue; const d = dist(u, o); if (d < bd) { bd = d; b = o; } }
  if (!b && u.k !== 'kurt') for (const o of G.blds) if (foes(u, o)) { const d = dist(u, o) + (o.k === 'duvar' ? 2 : 0); if (d < bd) { bd = d; b = o; } }
  return b;
}

// ---- birim döngüsü ----
let budget = 0;
// derede ve yokuş yukarı yavaşlar
function zemin(u) {
  const t = u.path[u.pi]; if (!t) return 1; const dx = t[0] - u.x, dy = t[1] - u.y, d = Math.hypot(dx, dy) || 1, up = hgt(u.x + dx / d * .5, u.y + dy / d * .5) - hgt(u.x, u.y);
  return (G.ter[ix(u.x | 0, u.y | 0)] === 5 ? .6 : 1) * (up > 2 ? Math.max(.7, 1 - (up - 2) * .02) : 1);
}
// yüksekten aşağı vuran güçlenir, aşağıdan yukarı vuran zayıflar
const tepe = (a, b) => 1 + clamp((hgt(a.x, a.y) - hgt(b.x + (b.s || 0) / 2, b.y + (b.s || 0) / 2)) / 200, -.2, .3);
function step(u, dt) {     // yolu izle; bitince true
  if (!u.path) return true;
  let v = (u.vk || U[u.k].sp) * (u.team === BEN ? M.speed * (U[u.k].at ? M.nal : 1) : 1) * dt * zemin(u);
  while (u.pi < u.path.length) {
    const [tx, ty] = u.path[u.pi], dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy), k = d <= v ? 1 : v / d, nx = u.x + dx * k, ny = u.y + dy * k;
    const c = ix(nx | 0, ny | 0), o = ix(u.x | 0, u.y | 0);
    if (c !== o && !pass(c, u.team) && pass(o, u.team)) { u.path = null; u.blocked = 1; return true; }
    if (Math.abs(dx - dy) > .3 * d) u.f = dx > dy ? 1 : -1;
    u.mv = 1; u.x = nx; u.y = ny; if (d > v) return false; v -= d; u.pi++;   // artan adım sonraki parçaya taşınır
  }
  u.path = null; return true;
}
// son adımlar: komşu kareden hedefin dibine kadar düz yürür; önü kapalıysa false
function sokul(u, r, dt) {
  const x = clamp(u.x, r[0], r[2]), y = clamp(u.y, r[1], r[3]), dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, U[u.k].sp * M.speed * dt), nx = u.x + dx / d * v, ny = u.y + dy / d * v;
  const c = ix(nx | 0, ny | 0); if (c !== ix(u.x | 0, u.y | 0) && !pass(c, u.team)) return false; u.x = nx; u.y = ny; u.mv = 1; if (Math.abs(dx - dy) > .3 * d) u.f = dx > dy ? 1 : -1; return true;
}
const YAN = .16;   // işçinin çalıştığı şeye uzaklığı, kare
// tarla ve bahçede herkes kendi yerinde durur
const isNokta = (u, b) => { const k = u.id * 7 % 9, s = b.s, x = b.x + .4 + (k % 3) / 2 * (s - .8), y = b.y + .4 + (k / 3 | 0) / 2 * (s - .8); return [x, y, x, y]; };
// hedef dikdörtgenine yürü; ulaşınca true, ulaşılamıyorsa -1
function reach(u, r, rng, dt) {
  const d = dRect(u, r); if (d <= (u.w ? rng + .35 : rng)) { u.path = null; u.w = 1; return true; }
  u.w = 0; const yer = r[0] === r[2];
  if (!u.path && d < 1.25) { if (sokul(u, r, dt)) return false; if (d <= .85) { u.w = 1; return true; } }
  if (!u.path) { if (budget <= 0) return false; budget--; const near = setPath(u, r, !yer); if (u.path.length <= 1) { u.path = null; if (!near) return -1; u.x += (Math.floor(u.x) + .5 - u.x) * .5; u.y += (Math.floor(u.y) + .5 - u.y) * .5; if (dRect(u, r) <= .85) { u.w = 1; return true; } return -1; } }
  return false;
}
function nextGather(u) {
  const t = u.gt; let c = -1; if (t === 'su') { stop(u); return; }
  if (t !== 'farm') { c = nearNode(u.x, u.y, n => n.t === t, 12, u.bad ? u.g && u.g.n : -1); if (c < 0) c = nearNode(u.x, u.y, n => NODE[n.t].r === u.cr, 26, u.g && u.g.n); }
  if (c >= 0) { const bad = u.bad; oGather(u, { n: c }); u.bad = bad; return; }
  if (u.ca > 0) { u.g = null; u.st = 'ret'; u.path = null; } else stop(u);
}
// kurma bitince önceki işe dön
function resume(u) {
  const j = u.job; u.job = null; if (j.s !== undefined) { oGather(u, { s: j.s }); return true; } if (j.b) { const f = G.by.get(j.b); if (!isYeri(f)) return false; oGather(u, { b: j.b }); return true; }
  let c = G.node[j.n] && G.node[j.n].t === j.t ? j.n : nearNode(j.n % N, j.n / N | 0, n => n.t === j.t, 12); if (c < 0) c = nearNode(u.x, u.y, n => NODE[n.t].r === j.r, 26);
  if (c < 0) return false; oGather(u, { n: c }); return true;
}
function tickUnit(u, dt) {
  const d = U[u.k]; u.mv = 0; u.act = 0; if (u.cd > 0) u.cd -= dt;
  const slow = (Math.floor(G.t * 20) + u.id) % 12 === 0;
  if (slow && u.k === 'insan' && u.team === BEN && oto() && u.st !== 'enter' && budget > 0 && !(u.st === 'attack' && u.man && dusman(G.by.get(u.tg) || u)) && !(u.st === 'move' && (!u.kac || G.t - u.kt < 2))) { const o = korku(u, 6); if (o) { budget--; kac(u, o); } else if (u.kac && u.st === 'idle' && !korku(u, 10)) isine(u); }
  switch (u.st) {
    case 'idle': {
      if (u.yon) { u.f = u.yon; u.yon = 0; u.vk = 0; }
      if (u.team === BEN) { if (d.mil && slow) { const t = acquire(u, 7.5) || enYakin(u, 60); if (t) { const h = u.home || [u.x, u.y]; oAttack(u, t); u.man = 0; u.home = h; } else if (u.home && Math.hypot(u.home[0] - u.x, u.home[1] - u.y) > 2) { const h = u.home; oMove([u], ...h); } } }
      else if (u.team === 1) { if (slow) { const t = acquire(u, u.guard ? 6 : 9); if (t) { oAttack(u, t); u.man = 0; } else if (!u.guard) { const hs = G.blds.filter(b => b.team === BEN); if (hs.length) { u.stuck = (u.stuck || 0) + 1; const w = u.stuck < 2 && AIM[u.aim] ? hs.filter(b => AIM[u.aim].includes(b.k)) : [], near = (a, b) => dist(u, a) < dist(u, b) ? a : b; oAttack(u, w.length ? w.reduce(near) : u.stuck > 1 ? hs.reduce((a, b) => dist(u, a) < dist(u, b) ? a : b) : hs[0]); u.man = 0; } } } }
      else if (u.k === 'kurt') { if (slow) { if (dark() < .4) { const a = Math.atan2(u.y - HY, u.x - HX); oMove([u], clamp(u.x + Math.cos(a) * 12, .5, N - .6), clamp(u.y + Math.sin(a) * 12, .5, N - .6)); u.gone = 1; } else { const t = acquire(u, 16); if (t) { oAttack(u, t); u.man = 0; } else if (Math.random() < .3) { const a = rnd(6.28); oMove([u], clamp(u.x + Math.cos(a) * 5, 1, N - 1), clamp(u.y + Math.sin(a) * 5, 1, N - 1)); } } } }
      else if (Math.random() < dt * .12) { const a = rnd(6.28), x = clamp(u.x + Math.cos(a) * 2.5, 1, N - 1), y = clamp(u.y + Math.sin(a) * 2.5, 1, N - 1); if (!G.blk[ix(x | 0, y | 0)] && budget > 4) { budget--; oMove([u], x, y); } }
      break;
    }
    case 'move': if (step(u, dt)) { if (u.blocked) { u.blocked = 0; setPath(u, u.dst); if (u.path.length < 2) stop(u); } else stop(u); } if (u.gone && (dark() < .1 && !G.vis[ix(u.x | 0, u.y | 0)])) { G.units.splice(G.units.indexOf(u), 1); G.by.delete(u.id); } break;
    case 'amove': {
      if (slow) { const t = acquire(u, 6); if (t) { const z = u.dst; oAttack(u, t); u.man = 0; u.res = z; break; } }
      if (step(u, dt)) { if (u.blocked && u.dst) { u.blocked = 0; setPath(u, u.dst); if (u.path.length < 2) stop(u); } else stop(u); } break;
    }
    case 'gather': {
      const g = u.g; let r, n, b;
      if (g.b) { b = G.by.get(g.b); if (!isYeri(b)) { nextGather(u); break; } r = B[b.k].walk ? isNokta(u, b) : rectOf(b); }
      else if (g.s !== undefined) { if (!suKare(g.s)) { stop(u); break; } r = nodeRect(g.s); }
      else { n = G.node[g.n]; if (!n || n.a <= 0 || n.t !== u.gt) { nextGather(u); break; } r = nodeRect(g.n); }
      const o = reach(u, r, YAN, dt);
      if (o === -1) { u.bad++; if (u.bad > 4) stop(u); else nextGather(u); break; }
      if (o) {
        const su = g.s !== undefined, yer = b && !B[b.k].is.t;
        if (yer ? !isle(u, b, dt) : su && G.k.su >= suMax() * (u.bos ? .85 : 1)) {   // girdi yok ya da depo dolu: bekle
          if (u.ca > 0 && yer) { u.st = 'ret'; u.path = null; u.w = 0; } else { u.bos = (u.bos || 0) + dt; if (G.auto && u.bos > 15) stop(u); } break;
        }
        u.bos = 0; u.act = 1; if (yer) { if (u.ca >= yukU(u)) { u.st = 'ret'; u.path = null; u.w = 0; } break; }
        let v = .95 * dt * mutK() * M[u.cr] * (G.buff > 0 ? 2 : 1) * (G.hung ? .7 : 1);
        if (n && (n.t === 'bush' || n.t === 'wheat' || n.t === 'elma')) v *= season().plant;
        if (b) { b.wk = (b.wk || 0) + 1; v *= season().farm * M.farm * (b.wk0 > B[b.k].is.n ? B[b.k].is.n / b.wk0 : 1); } else if (!su) { v = Math.min(v, n.a); n.a -= v; if (n.a <= 0) { if (n.t === 'elma') n.a = 0; else G.node[g.n] = null; setBlk(g.n); emit('node', { n: g.n, t: n.t }); } }
        u.ca = (u.ca || 0) + v; if (r[0] !== r[2]) u.f = (r[0] + r[2]) / 2 - u.x - ((r[1] + r[3]) / 2 - u.y) >= 0 ? 1 : -1;
        if (u.ca >= M.carry) { u.st = 'ret'; u.path = null; u.w = 0; }
      } else step(u, dt);
      break;
    }
    case 'ret': {
      let b = u.dp && G.by.get(u.dp); if (!b || !u.path) { b = null; let bd = 1e9; for (const o of G.blds) if (o.team === BEN && o.prog >= 1 && kabul(o, u.cr)) { const e = dist(u, o); if (e < bd) { bd = e; b = o; } } if (!b) { stop(u); break; } u.dp = b.id; }
      const o = reach(u, rectOf(b), YAN, dt);
      if (o === -1) { stop(u); break; }
      if (o) { birak(u); emit('drop', u); u.ca = 0; u.bad = 0; if (u.g) { u.st = 'gather'; u.path = null; u.w = 0; } else stop(u); } else step(u, dt);
      break;
    }
    case 'build': {
      const b = G.by.get(u.tg), mh = b && maxHp(b);
      if (!b || (b.prog >= 1 && b.hp >= mh)) { const nb = G.blds.find(o => o.team === BEN && o.prog < 1 && dist(u, o) < 12); if (nb) oBuild(u, nb); else if (isYeri(b) && calisan(b) < B[b.k].is.n) oGather(u, { b: b.id }); else if (u.job && resume(u)) { } else { stop(u); if (b && B[b.k].drop) { const c = nearNode(u.x, u.y, n => kabul(b, NODE[n.t].r), 7); if (c >= 0) oGather(u, { n: c }); } } break; }
      const o = reach(u, rectOf(b), YAN, dt); if (o === -1) { stop(u); break; }
      if (o) {
        u.act = 1; const v = dt / B[b.k].t;
        if (b.prog < 1) { b.prog += v; b.hp = Math.min(mh, b.hp + v * mh * .9); if (b.prog >= 1) { b.prog = 1; b.hp = mh; emit('built', b); } } else b.hp = Math.min(mh, b.hp + v * mh * .5);
      } else step(u, dt);
      break;
    }
    case 'enter': {
      const b = G.by.get(u.tg); if (!b || b.prog < 1 || inside(b).length >= B[b.k].ev) { stop(u); if (u.job) resume(u); break; }
      const o = reach(u, rectOf(b), YAN, dt); if (o === -1) { stop(u); break; }
      if (o) { goIn(u, b); return; } step(u, dt);
      break;
    }
    case 'attack': {
      const t = G.by.get(u.tg);
      if (!t || t.hp <= 0 || (u.k === 'kurt' && !t.b && isikta(t) && Math.random() < dt)) { const g = u.back, z = u.res; u.back = u.res = null; if (g && (g.b || g.s !== undefined || G.node[g.n])) oGather(u, g); else { stop(u); if (z) { u.st = 'amove'; u.dst = z; setPath(u, z); } } break; }
      const prey = u.k === 'insan' && t.team === 2, rg = prey ? 3 : d.r;
      if (dist(u, t) <= rg) {
        u.path = null; u.act = 2; const r = rectOf(t); u.f = (r[0] + r[2]) / 2 - u.x - ((r[1] + r[3]) / 2 - u.y) >= 0 ? 1 : -1;
        if (u.cd <= 0) {
          u.cd = d.cd / (u.team === BEN ? M.rate : 1); u.sw = G.t; const okc = u.team === BEN && d.okh, oksuz = okc && G.k.ok < 1; if (okc && !oksuz) G.k.ok--; if (rg > 2) emit('fx', { t: 'arrow', tas: oksuz, ...(d.mer ? { m: d.mer } : {}), x: u.x, y: u.y, tx: (r[0] + r[2]) / 2, ty: (r[1] + r[3]) / 2 }); else emit('hit', u);
          let a = d.atk * (d.mer && u.team === BEN ? M.ates : 1) * (u.team === BEN ? M.atk : u.team === 1 ? .85 + .15 * diff() + .04 * G.raidN : 1) * (oksuz ? .5 : 1) * (prey ? 2.6 : 1) * (t.b && d.bm || 1) * (d.kars && !t.b && U[t.k].at ? 1.6 : 1) * (t.b && d.r > 2 && !d.bm ? .4 : 1) * (!t.b && U[t.k].ar && !d.bm && d.r > 2 ? .45 : 1) * tepe(u, t); if ((t.k === 'ambar' || t.k === 'stok') && u.team !== BEN) loot(); else if (G.kl && (t.k === 'ambar' || t.k === 'stok')) yagma(t);
          if (d.al) { const X = t.b ? clamp(u.x, r[0], r[2]) : t.x, Y = t.b ? clamp(u.y, r[1], r[3]) : t.y; for (const o of [...G.units]) if (o !== t && o.hp > 0 && foes(u, o) && Math.hypot(o.x - X, o.y - Y) < d.al) hurt(o, a * .5 / (d.bm > 2 ? 1.5 : 1), u); }
          hurt(t, a, u);
        }
      } else {
        u.rp = (u.rp || 0) - dt;
        if ((!u.path || u.rp <= 0) && budget > 0) { budget--; u.rp = t.b ? 4 : .8; const r = rectOf(t); setPath(u, r, true); if (u.path.length < 2) { if (t.b || !u.ok) { u.path = null; if (u.team === 1 || (G.kl && t.team !== 2 && u.team !== 2)) { const w = acquire(u, 4); if (w && w !== t) { u.tg = w.id; } else stop(u); } else stop(u); break; } u.path = null; const dd = dist(u, t) || 1, nx = u.x + (t.x - u.x) / dd * dt * d.sp, ny = u.y + (t.y - u.y) / dd * dt * d.sp; if (pass(ix(nx | 0, ny | 0), u.team)) { u.x = nx; u.y = ny; } } }
        step(u, dt);
        if (!u.man && slow) { const w = acquire(u, u.team === BEN ? 7 : 4); if (w && w !== t && (t.b || dist(u, w) < dist(u, t) - 1.5)) { u.tg = w.id; u.path = null; } else if (u.team === BEN && dist(u, t) > 11 && !TEH.includes(t)) stop(u); }
      }
      break;
    }
  }
  if (u.k === 'saman' && slow) for (const o of G.units) if (o.team === BEN && o.hp < maxHp(o) && Math.hypot(o.x - u.x, o.y - u.y) < 4) o.hp = Math.min(maxHp(o), o.hp + 1.8);
  if (u.team === BEN && slow && u.hp < maxHp(u) && inLight(u.x, u.y)) u.hp = Math.min(maxHp(u), u.hp + .4 * M.sifa);
}
function separate() {
  const g = new Map();
  for (const u of G.units) { const k = ix(u.x | 0, u.y | 0), a = g.get(k); if (a) a.push(u); else g.set(k, [u]); }
  for (const u of G.units) {
    if (u.mv) continue; const cx = u.x | 0, cy = u.y | 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const o of g.get(ix(cx + i, cy + j)) || []) {
      if (o === u) continue; let dx = u.x - o.x, dy = u.y - o.y, d = Math.hypot(dx, dy); const lim = u.act ? .3 : .5; if (d >= lim) continue; if (d < .01) { dx = rnd(-1, 1); dy = rnd(-1, 1); d = 1; }
      const f = Math.max(.004, (lim - d) * .08), nx = clamp(u.x + dx / d * f, .1, N - .1), ny = clamp(u.y + dy / d * f, .1, N - .1); if (pass(ix(nx | 0, ny | 0), u.team)) { u.x = nx; u.y = ny; }
    }
  }
}
function tickBld(b, dt) {
  if (b.team !== BEN || b.prog < 1) return; const d = B[b.k];
  b.wk0 = b.wk; b.wk = 0;
  if (b.k === 'agil') gain('food', .75 * M.pen * dt, true, 'et');
  if (b.k === 'tapinak') gain('faith', (.12 + .05 * pillars()) * M.faith * dt);
  let gar = 0; if (d.ev && G.ins.length) for (const u of G.ins) if (u.inb === b.id) { u.hp = Math.min(maxHp(u), u.hp + 1.5 * M.evsifa * dt); if (U[u.k].mil) gar++; if (u.k === 'saman') gain('faith', .08 * M.faith * dt); }
  if (b.k === 'kule' || (b.k === 'ocak' && G.lit) || gar) {
    b.cd -= dt; if (b.cd <= 0) {
      b.cd = b.k === 'kulube' ? 2.4 / gar : (d.cd || 1.6) / (1 + gar * .3); const lv = b.k === 'kule' ? kad() : 0, r = (d.r || 5.5) + Math.min(lv, 7) * .4, c = { x: b.x + b.s / 2, y: b.y + b.s / 2, team: BEN }; let t = null, bd = r + b.s / 2;
      for (const o of G.units) if (foes(c, o)) { const e = Math.hypot(o.x - c.x, o.y - c.y); if (e < bd) { bd = e; t = o; } }
      const at = o => { emit('fx', { t: 'arrow', ...(G.age > 10 ? { m: 'kursun' } : {}), x: c.x, y: c.y, h: b.k === 'kule' ? 60 + Math.min(lv, 6) * 7 : 20, tx: o.x, ty: o.y }); hurt(o, (d.atk || 5) * (1 + .35 * lv) * M.tower, b); };
      if (t) { at(t); if (lv > 3) { const o = G.units.find(o => o !== t && o.hp > 0 && foes(c, o) && Math.hypot(o.x - c.x, o.y - c.y) < r + .5); if (o) at(o); } }
    }
  }
  const q = b.q[0]; if (!q || (q.t === 'p' && G.pend)) return;
  q.l -= dt * (q.t === 'u' ? M.train : M.res); if (q.l > 0) return; b.q.shift();
  if (q.t === 'u') {
    let x = b.x + b.s / 2, y = b.y + b.s + .4; const o = findPath(x | 0, clamp(y | 0, 0, N - 1), [0, 0, N - 1, N - 1], BEN);
    if (!inb(x | 0, y | 0) || !pass(ix(x | 0, y | 0), BEN)) { out: for (let r = 1; r < 6; r++) for (let j = -r; j < b.s + r; j++) for (let i = -r; i < b.s + r; i++) if (inb(b.x + i, b.y + j) && pass(ix(b.x + i, b.y + j), BEN)) { x = b.x + i + .5; y = b.y + j + .5; break out; } }
    const u = addUnit(q.k, x, y, BEN); emit('born', u);
    if (b.ra) { const c = ix(b.ra[0] | 0, b.ra[1] | 0), n = G.node[c], f = G.by.get(G.occ[c]); if (u.k === 'insan' && n) oGather(u, { n: c }); else if (u.k === 'insan' && isYeri(f)) oGather(u, { b: f.id }); else if (u.k === 'insan' && suKare(c)) oGather(u, { s: c }); else if (u.k === 'insan' && b.rr) { const z = nearNode(b.ra[0], b.ra[1], n => NODE[n.t].r === b.rr, 10); if (z >= 0) oGather(u, { n: z }); else oMove([u], ...b.ra); } else oMove([u], ...b.ra, 1); }
  }
  if (q.t === 't') { oranla(() => { G.tech[q.k] = (G.tech[q.k] || 0) + 1; applyMods(); }); if (q.k === 'uydu') G.exp.fill(1); emit('tech', q.k); }
  if (q.t === 'a') { if (AGES[G.age + 1]) { oranla(() => { G.age++; applyMods(); }); emit('age', G.age); if (G.age === 5) spawnHerd(); } else { oranla(() => { G.alt = (G.alt || 0) + 1; applyMods(); }); emit('altin', G.alt); } }
  if (q.t === 'p') { const ks = Object.keys(TOT).filter(k => G.tot.filter(x => x === k).length < 2); G.pend = []; while (G.pend.length < 3) { const k = pick(ks); if (!G.pend.includes(k)) G.pend.push(k); } emit('pend'); }
}
function reveal() {
  if (G.tech.uydu) { G.vis.fill(1); return; } G.vis.fill(0);
  const eye = (x, y, r) => { const x0 = Math.max(0, x - r | 0), x1 = Math.min(N - 1, x + r | 0), y0 = Math.max(0, y - r | 0), y1 = Math.min(N - 1, y + r | 0); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if ((i + .5 - x) ** 2 + (j + .5 - y) ** 2 < r * r) { const c = ix(i, j); G.vis[c] = 1; G.exp[c] = 1; } };
  const k = dark() > .5 ? .8 : 1;
  for (const u of G.units) if (dost(u.team, BEN)) eye(u.x, u.y, (u.k === 'kopek' ? 9 : 7) * k);
  for (const b of G.blds) if (dost(b.team, BEN)) eye(b.x + b.s / 2, b.y + b.s / 2, b.k === 'ocak' ? 9 : b.prog >= 1 ? B[b.k].vis : Math.min(4, B[b.k].vis));
}
// akıncıların öncelikli hedefleri
const AIM = { yagma: ['ambar', 'stok', 'tarla', 'agil', 'kulube'], yik: ['duvar', 'kapi', 'kule', 'avkampi', 'ahir'] };
// akının geleceği yönler: ilki kamp, sonrakiler haritanın başka kıyıları
function fronts() {
  const L = G.raidN + 1, n = Math.min(dif().fr, 1 + (L > 2) + (L > 6)), o = [[G.camp[0] + 1, G.camp[1] + 1]], ang = p => Math.atan2(p[1] - HY, p[0] - HX);
  for (let i = 0; i < 200 && o.length < n; i++) {
    const a = rnd(6.283), d = rnd(23, 30), x = Math.round(HX + Math.cos(a) * d), y = Math.round(HY + Math.sin(a) * d), c = ix(x, y);
    if (!inb(x, y) || !RC[c] || G.vis[c] || o.some(p => { const e = Math.abs(ang(p) - a) % 6.283; return Math.min(e, 6.283 - e) < 1.2; })) continue;
    o.push([x, y]);
  }
  return o;
}
function raid() {
  G.raidN++; G.st.raids++; const L = G.raidN, n = Math.min(48, Math.max(1, Math.round((1.4 + L * .85 * (.8 + .2 * diff())) * dif().size)));
  const fr = (G.fr && G.fr.length ? G.fr : [[G.camp[0] + 1, G.camp[1] + 1]]).slice(0, Math.max(1, n >> 1)); G.fr = fr; G.frE = G.t + 45;
  for (let i = 0; i < n; i++) {
    const [cx, cy] = fr[i % fr.length], j = i / fr.length | 0, wreck = L > 3 && dif().fr > 1 && i % 6 === 4, atl = G.age >= 6 && dif().fr > 1 && i % 5 === 3;
    let x = cx + rnd(-1.5, 1.5), y = cy + rnd(-1.5, 1.5); if (!inb(x | 0, y | 0) || !pass(ix(x | 0, y | 0), 1)) { x = cx + .5; y = cy + .5; }
    const u = addUnit(wreck ? 'ryikici' : atl ? 'ratli' : j % 3 === 2 && L > 1 ? 'rokcu' : 'rmizrak', x, y, 1); if (wreck) u.aim = 'yik'; else if (L > 1 && dif().fr > 1 && i % 4 === 1) u.aim = 'yagma';
  }
  if (L % 5 === 0) addUnit('reis', fr[0][0], fr[0][1], 1);
  emit('raid', { n, fr });
}
function loot() { for (const r of ['food', 'wood']) G.res[r] = Math.max(0, G.res[r] - 3); if (!(G.lootT > G.t)) { G.lootT = G.t + 40; emit('loot'); } }
// saniyede bir: kışın geceleri ışığın dışındakiler üşür (öldürmez)
function winter1() {
  const d = dif(); if (!d.cold || !G.lit || season().n !== 'kış') return;
  if (dark() > .5) for (const u of G.units) if (u.team === BEN && u.hp > maxHp(u) * .35 && !inLight(u.x, u.y)) u.hp -= d.cold;
}
function autoJob(u) {
  const w = { food: 1, wood: G.age < 1 ? .9 : 1.1, flint: G.age < 1 ? 1.8 : 3.2, stone: G.age < 2 ? 99 : 1.2 };
  const bs = G.blds.find(b => b.team === BEN && b.prog < 1); if (bs) return oBuild(u, bs);
  if (isBul(u)) return;
  const cnt = {}; for (const o of G.units) if (o.k === 'insan' && o.team === BEN && o.g) cnt[o.cr] = (cnt[o.cr] || 0) + 1;
  const need = Object.keys(w).sort((a, b) => (G.res[a] + 90 * (cnt[a] || 0)) * w[a] - (G.res[b] + 90 * (cnt[b] || 0)) * w[b]);
  for (const r of need) { const c = nearNode(HX, HY, n => NODE[n.t].r === r, 30); if (c >= 0) return oGather(u, { n: c }); }
}
function grow(hep = true) {   // hep: yenilenme bütün haritada bir kez işler, damar arama klan başınadır
  // ağaç, yemiş ve buğday yavaşça geri gelir; taş azalınca yeni damar açılır: oyun tükenmesin
  let st = 0, fl = 0; const trees = [];
  for (let i = 0; i < N * N; i++) { const n = G.node[i]; if (!n) continue; const near = Math.hypot(i % N - HX, (i / N | 0) - HY) < 20 && G.exp[i] && open(i); if (near && n.t === 'stone') st += n.a; if (near && n.t === 'flint') fl += n.a; if (!hep) continue; if (n.t === 'tree') { trees.push(i); if (n.a < n.m) n.a = Math.min(n.m, n.a + 1); } if ((n.t === 'bush' || n.t === 'wheat' || n.t === 'elma' || n.t === 'balik') && n.a < n.m) n.a = Math.min(n.m, n.a + 1.6 * season().grow); if (n.t === 'meat' && G.t > n.e) { G.node[i] = null; } }
  const sow = (i, t, a) => { if (i >= 0 && !G.node[i] && !G.occ[i] && !G.blk[i] && G.ter[i] < 3 && !G.units.some(u => ix(u.x | 0, u.y | 0) === i) && enOcak(i % N, i / N | 0) > 5) { G.node[i] = { t, a, m: NODE[t].a }; setBlk(i); emit('node', i); return 1; } };
  for (let k = 0; k < 2; k++) if (trees.length && trees.length < 700 * KB * KB) { const c = pick(trees), d = pick(D8), x = c % N + d[0], y = (c / N | 0) + d[1]; if (inb(x, y)) sow(ix(x, y), 'tree', 25); }
  if (hep && Math.random() < .25) baliklar(balikN());
  for (const [t, v, n] of [['stone', st, 9], ['flint', fl, 6]]) if (v < (t === 'stone' ? 900 : 250)) { const a = rnd(6.28), d = rnd(9, 16); let ok = 0; for (let k = 0; k < n; k++) { const x = Math.round(HX + Math.cos(a) * d + rnd(-2, 2)), y = Math.round(HY + Math.sin(a) * d + rnd(-2, 2)); if (inb(x, y) && sow(ix(x, y), t, NODE[t].a)) ok = 1; } if (ok) emit('say', t === 'stone' ? 'Yeni bir kireçtaşı damarı ortaya çıktı.' : 'Yeni bir çakmaktaşı yatağı bulundu.'); }
}

// ---- olaylar ----
const EV = {
  goc: { n: 'Ceylan göçü', d: 'Ufukta toz bulutu var. Büyük bir sürü ovadan geçiyor.', w: () => 1, o: [['Sürüyü bu yana sür', () => { for (let i = 0; i < 3; i++) spawnHerd(); return 'Sürüler otlağa yayıldı.'; }], ['Sürüye dokunma, ataları an', () => { gain('faith', 25); return '+25 inanç'; }]] },
  komsuAc: { n: 'Komşudan haberci', get d() { return `${klanAdi(G.w.ev)} vadisinde ambar boşalmış. Yiyecek istiyorlar.`; }, w: () => { const L = uzakSira().filter(i => tanidik(i) && G.w.c[i].r > -40); if (G.age < 2 || !L.length) return false; G.w.ev = pick(L); return true; }, o: [['120 yiyecek gönder', () => { if (G.res.food < 120) return 'Yiyecek yetmedi, haberci eli boş döndü.'; G.res.food -= 120; iliski(G.w.ev, 22); return `${klanAdi(G.w.ev)} bunu unutmayacak. Dostluk arttı.`; }], ['Veremeyiz de', () => { iliski(G.w.ev, -8); return `${klanAdi(G.w.ev)} kırıldı.`; }]] },
  komsuMal: { n: 'Yabancı kervan', get d() { const V = VADI[G.w.ev2]; return `${klanAdi(G.w.ev2)} vadisinden bir kervan geldi. 60 ${RN[V.al].toLocaleLowerCase('tr')} karşılığında 100 ${RN[V.ver].toLocaleLowerCase('tr')} veriyorlar.`; }, w: () => { const L = uzakSira().filter(i => tanidik(i) && G.w.c[i].r > 0); if (!G.lit || !L.length) return false; G.w.ev2 = pick(L); return true; }, o: [['Değiş tokuş yap', () => { const V = VADI[G.w.ev2]; if (G.res[V.al] < 60) return 'Yeterli malın yoktu, kervan geçip gitti.'; G.res[V.al] -= 60; gain(V.ver, 100); iliski(G.w.ev2, 6); return `+100 ${RN[V.ver].toLocaleLowerCase('tr')}`; }], ['Yalnız ateşi paylaş', () => { iliski(G.w.ev2, 3); return 'Kervan dinlenip yola koyuldu.'; }]] },
  yabanci: { n: 'Yolcular', d: 'Aç ve yorgun iki yabancı ateşinin ışığını görmüş.', w: () => G.lit, o: [['Ocağa buyur et (60 yiyecek)', () => { if (G.res.food < 60) return 'Yiyecek yetmedi, yolcular uzaklaştı.'; G.res.food -= 60; for (let i = 0; i < 2; i++) addUnit('insan', HX + rnd(-1, 2), HY + 2.6, 0); return 'İki kişi klana katıldı.'; }], ['Yollarına gönder', () => 'Yolcular karanlığa karıştı.']] },
  kuraklik: { n: 'Kuraklık', d: 'Haftalardır yağmur yok. Yemişler kuruyor.', w: () => G.t > 500, o: [['Yağmur ayini yap (40 inanç)', () => { if (G.res.faith < 40) { dry(); return 'İnanç yetmedi. Yemişler ve buğday yarıya indi.'; } G.res.faith -= 40; return 'Bulutlar toplandı, ova kurtuldu.'; }], ['Dayan', () => { dry(); return 'Yabani yemiş ve buğday yarıya indi.'; }]] },
  obsidyen: { n: 'Obsidyen taciri', d: 'Kuzeyden gelen bir gezgin, cam gibi siyah taşlar getirmiş.', w: () => G.age >= 1, o: [['80 yiyeceğe 60 çakmaktaşı', () => { if (G.res.food < 80) return 'Yiyecek yetmedi.'; G.res.food -= 80; gain('flint', 60, false); return '+60 çakmaktaşı'; }], ['100 oduna 60 taş', () => { if (G.res.wood < 100) return 'Odun yetmedi.'; G.res.wood -= 100; gain('stone', 60, false); return '+60 taş'; }], ['Şimdi değil', () => 'Tacir yoluna devam etti.']] },
  salgin: { n: 'Sürüde yavru atma', d: 'Ağılda gebe koyunlar yavru atıyor. Çobanlardan birinin de ateşi gelip gidiyor.', w: () => mine('agil').length, o: [['Hasta hayvanları ayır (120 yiyecek)', () => { G.res.food = Math.max(0, G.res.food - 120); return 'Hastalık ağılda kaldı. İnsanlar iyi.'; }], ['Sütü kaynat, hayvanları tut', () => { if (G.tech.suru) return 'Sürü bakımı bilgisi işe yaradı, kayıp yok.'; for (const u of G.units) if (u.k === 'insan') u.hp *= .75; return 'Süt güvenliydi ama temas yetti: toplayıcılar canının dörtte birini yitirdi.'; }], ['Önemseme', () => { const m = G.tech.suru ? .8 : .45; for (const u of G.units) if (u.k === 'insan') u.hp *= m; return 'Hastalık çobanlardan bütün kampa yayıldı.'; }]] },
  tutulma: { n: 'Güneş tutulması', d: 'Gündüz karardı. Herkes sana bakıyor.', w: () => G.age >= 2, o: [['Taşların başında dans et', () => { gain('faith', 50); return '+50 inanç'; }], ['Savaşçıları topla', () => { addUnit('mizrak', HX, HY + 2.6, 0); addUnit('mizrak', HX + 1, HY + 2.6, 0); return 'İki mızraklı katıldı.'; }]] },
  yavru: { n: 'Öksüz kurt yavruları', d: 'Çocuklar inde iki yavru bulmuş, ocağın başına getirmişler.', w: () => G.lit && G.age >= 1, o: [['Besle (50 yiyecek)', () => { if (G.res.food < 50) return 'Yiyecek yetmedi.'; G.res.food -= 50; addUnit('kopek', HX, HY + 2.6, 0); addUnit('kopek', HX + 1, HY + 2.6, 0); return 'İki köpek artık kampın bekçisi.'; }], ['Doğaya bırak', () => { gain('faith', 15); return '+15 inanç'; }]] },
  mantar: { n: 'Kabarmış lapa', d: 'Unutulan tahıl lapası köpürmüş. Tuhaf ama güzel kokuyor.', w: () => G.age >= 2, o: [['Şölende dağıt', () => { G.buff = 60; return '60 saniye boyunca toplama iki kat.'; }], ['Atalara sun', () => { gain('faith', 35); return '+35 inanç'; }]] },
  haberci: { n: 'Rakip klandan haberci', d: 'Karşı tepenin reisi hediye istiyor. Karşılığında bir süre akın olmayacak.', w: () => G.camp && G.raidN > 1 && G.campT <= 0, o: [['150 yiyecek ver', () => { if (G.res.food < 150) return 'Yiyecek yetmedi, haberci öfkeyle döndü.'; G.res.food -= 150; G.raidT += 240; return 'Bir sonraki akın ertelendi.'; }], ['Reddet', () => { gain('faith', 20); G.raidT = Math.min(G.raidT, 70); return 'Klan gururlu (+20 inanç), ama akın yaklaşıyor.'; }]] },
};
function dry() { for (const n of G.node) if (n && (n.t === 'bush' || n.t === 'elma' || n.t === 'wheat')) n.a *= .5; }

// ---- görevler ----
const cntU = k => G.ins.filter(u => u.k === k).length + G.w.e.reduce((a, e) => a + e.u.filter(u => u.k === k).length, 0) + G.units.filter(u => u.team === BEN && u.k === k).length;
const jobs = r => G.units.filter(u => u.team === BEN && u.g && u.cr === r).length;
const Q = [
  { n: 'Yemiş topla', d: 'Bir toplayıcı seç, yemiş çalısına gönder.', p: () => [jobs('food') ? 1 : 0, 1], r: { food: 20 } },
  { n: 'Odun ve çakmaktaşı biriktir', d: 'Ateş için 20 odun ve 10 çakmaktaşı gerekli.', p: () => [Math.min(20, G.res.wood) + Math.min(10, G.res.flint), 30], r: { food: 20 }, alt: () => G.lit },
  { n: 'Ateşi bul', d: 'Ocağı seç ve “Ateşi yak” düğmesine bas.', p: () => [G.lit ? 1 : 0, 1], r: { food: 60, wood: 30 } },
  { n: 'Kulübe kur', d: 'Toplayıcı seç, alttaki listeden kulübeyi seç.', p: () => [mine('kulube').length, 1], r: { food: 60 } },
  { n: 'Dereden su getir', d: 'Bir toplayıcı seç, dereye gönder. Su ocağa taşınır.', p: () => [suVar ? Math.min(1, suTasiyan()) : 1, 1], r: { food: 50, wood: 30 }, y: 1 },
  { n: 'Klan 8 kişi olsun', d: 'Ocaktan toplayıcı yetiştir.', p: () => [pop(), 8], r: { wood: 60, flint: 15 } },
  { n: 'Av kampı kur, 2 mızraklı yetiştir', d: 'Akınlar yolda.', p: () => [Math.min(1, mine('avkampi').length) + Math.min(2, cntU('mizrak')), 3], r: { food: 80, wood: 60 } },
  { n: 'Silah ustası kur', d: 'Usta mızrak ve ok yapar. Mızraklılar ve okçular bunlarla donanır.', p: () => [mine('silahlik').length, 1], r: { wood: 60, flint: 20 }, y: 1 },
  { n: 'Dikilitaş çağına geç', d: 'Ocaktan çağ atla.', p: () => [G.age >= 2 ? 1 : 0, 1], r: { stone: 80 } },
  { n: 'Tapınak çemberini kur', d: 'Geniş ve düz bir yer seç.', p: () => [mine('tapinak').length, 1], r: { stone: 100, food: 60 } },
  { n: 'İlk 3 dikilitaşı dik', d: 'Tapınağı seç. Her taşa bir hayvan kazınır.', p: () => [dikili(), 3], r: { faith: 30, food: 100 } },
  { n: 'Tarım çağına geç', d: '', p: () => [G.age >= 3 ? 1 : 0, 1], r: { wood: 120 } },
  { n: 'Bir tarla ve bir ağıl kur', d: 'Yiyecek artık av talihine bağlı değil.', p: () => [Math.min(1, mine('tarla').length) + Math.min(1, mine('agil').length), 2], r: { food: 150 } },
  { n: 'İlk ekmeği pişir', d: 'Tarladan tahıl, değirmenden un, fırından ekmek. Her işliğe bir kişi yolla.', p: () => [Math.min(10, G.k.ekmek), 10], r: { food: 150, stone: 60 }, y: 1 },
  { n: 'Rakip kampını yık', d: 'Haritanın bir köşesinde. Mini haritada kırmızı.', p: () => [G.st.camps, 1], r: { faith: 60, stone: 150 } },
  { n: 'Klanı mutlu et', d: 'Üstteki yüze dokun: neyin sevindirdiğini, neyin üzdüğünü gör.', p: () => [Math.min(70, G.mut), 70], r: { faith: 40, food: 100 }, y: 1 },
  { n: '8 dikilitaş dik', d: 'Sonra tapınağı gömebilir, miras puanı alıp yeni bir çembere başlayabilirsin.', p: () => [dikili(), 8], r: { faith: 60 } },
  { n: 'Üç yer keşfet', d: 'Karanlık bölgelere birini gönder.', p: () => [G.st.finds, 3], r: { food: 150, flint: 40 } },
  { n: 'Komşu vadiye kervan gönder', d: '“Dünya” haritasını aç, bir vadi seç.', p: () => [G.w.tic, 1], r: { food: 100, faith: 20 } },
];
function quest() {
  while (G.q < Q.length) { const q = Q[G.q]; if (q.alt && q.alt()) { G.q++; continue; } return q; }
  if (!G.gq) {
    const L = G.gqN = (G.gqN || 0) + 1, o = [];
    o.push({ t: 'got', r: pick(['food', 'wood', 'stone']), n: 300 + 150 * L }); o.push({ t: 'day', n: dayN() + 2 }); o.push({ t: 'kill', n: G.st.kill + 6 + L }); if (pillars() < 12 && G.age > 1) o.push({ t: 'pil', n: dikili() + 1 }); if (pop() < 60) o.push({ t: 'pop', n: pop() + 5 });
    G.gq = pick(o); if (G.gq.t === 'got') G.gq.s = G.got[G.gq.r];
  }
  const g = G.gq, w = 60 + 20 * (G.gqN || 1), r = { food: w, wood: w, faith: 12 };
  if (g.t === 'got') return { n: `${g.n} ${RN[g.r].toLocaleLowerCase('tr')} topla`, d: '', p: () => [G.got[g.r] - g.s, g.n], r };
  if (g.t === 'day') return { n: `${g.n}. güne ulaş`, d: 'Ocağı koru.', p: () => [dayN(), g.n], r };
  if (g.t === 'kill') return { n: 'Kampı savun ve avlan', d: 'Düşman ya da av hayvanı.', p: () => [G.st.kill - g.n + 6 + G.gqN, 6 + G.gqN], r };
  if (g.t === 'pil') return { n: 'Bir dikilitaş daha dik', d: '', p: () => [dikili() - g.n + 1, 1], r };
  return { n: `Klan ${g.n} kişi olsun`, d: '', p: () => [pop(), g.n], r };
}

// ---- ana adım ----
let tickN = 0;
// klanın kendi işleri: ocağın odunu ve saniyelik sayım; klan savaşında her klan için ayrı çağrılır
function ocakYak(dt) {
  if (G.buff > 0) G.buff -= dt;
  const kor = G.perks.kor ? .5 : 1; if (G.lit && dark() > .5) G.res.wood = Math.max(0, G.res.wood - (season().n === 'kış' ? .24 : .12) * kor * dt);
  kilerEsle(); if (G.lit && dark() > .5) { const n = mine('ates').length; if (n) G.res.wood = Math.max(0, G.res.wood - n * .03 * kor * dt); }
}
function saniyelik() {
  for (const r of RES) { const d = G.got[r] - (G.lg ? G.lg[r] : 0); G.inc[r] += (d - G.inc[r]) * .02; } G.lg = { ...G.got };
  if (G.auto) for (const u of G.units) if (u.k === 'insan' && u.team === BEN && u.st === 'idle' && !u.kac) { u.il = (u.il || 0) + 1; if (u.il > 2) { u.il = 0; autoJob(u); break; } }
  if (G.auto && tickN % 200 === 0) {   // kıtlıkta bolluktan işçi kaydır
    isDagit();
    const rs = ['food', 'wood', 'flint', ...(G.age > 1 ? ['stone'] : [])].sort((a, b) => G.res[a] - G.res[b]), lo = rs[0], hi = rs[rs.length - 1];
    if (G.res[lo] < 80 && G.res[hi] > 400) { const u = G.units.find(u => u.k === 'insan' && u.team === BEN && u.st === 'gather' && u.cr === hi && !(u.g && u.g.b && !(hi === 'food' && B[G.by.get(u.g.b)?.k]?.is.t))); if (u) { const c = nearNode(HX, HY, n => NODE[n.t].r === lo, 30); if (c >= 0) oGather(u, { n: c }); } }
  }
  if (!cntU('insan') && G.res.food < 50) { G.lone = (G.lone || 0) + 1; if (G.lone > 25) { G.lone = 0; addUnit('insan', HX + .5, HY + 2.6, BEN); emit('say', 'Yalnız bir gezgin ocağının başına oturdu.'); } }
  winter1(); halk1();
}
const korkanCikar = () => { if (G.ins.some(u => u.kac)) for (const b of [...G.blds]) if (b.team === BEN && B[b.k].ev && !korku({ x: b.x + b.s / 2, y: b.y + b.s / 2 }, 11)) goOut(b, u => u.kac); };
function tick(dt) {
  if (G.kl) return tickSavas(dt);
  if (G.over) return; G.t += dt; tickN++; budget = 14; const wasDark = G.nt; for (const u of G.units) { u.px = u.x; u.py = u.y; }
  ocakYak(dt);
  for (const b of [...G.blds]) tickBld(b, dt);
  for (const u of [...G.units]) if (u.hp > 0) { tickUnit(u, dt); if (u.k === 'saman') gain('faith', .08 * M.faith * dt); }
  separate();
  if (tickN % 8 === 0) reveal();
  if (tickN % 40 === 0) flood(); if (tickN % 80 === 0) sikisan();
  G.nt = dark() > .7;
  if (G.nt && !wasDark) { const n = Math.min(9, 1 + (dayN() >> 1) + G.run + (season().n === 'kış' ? 2 : 0)); for (let i = 0; i < n; i++) addUnit('kurt', ...edgePos(14, 34), 2); emit('night'); }
  if (!G.nt && wasDark) { emit('day', dayN()); if (G.finds.length < 3 * KB) addFind(); if (G.units.filter(u => u.team === 2).length < 22 * KB * KB) for (let i = 0; i < 2 * KB; i++) spawnHerd(); }
  if (G.campT > 0) { G.campT -= dt; if (G.campT <= 0) { placeCamp(); G.raidT = 200; emit('camp', 0); } }
  else if (G.age >= 1) { const o = G.raidT; G.raidT -= dt; if (o > 30 && G.raidT <= 30) { G.fr = fronts(); emit('raidsoon', G.fr); yardim(); } if (G.raidT <= 0) { raid(); G.raidT = Math.max(150, 270 - G.raidN * 4) * dif().gap; } }
  if (tickN % 10 === 0) tehdit();
  if (tickN % 40 === 0) korkanCikar();
  if (tickN % 120 === 0) grow();
  if (tickN % 10 === 0) checkFinds();
  if (tickN % 50 === 0) checkAch();
  if (tickN % 20 === 0) {
    saniyelik(); tickDunya();
    const q = quest(), [a, b] = q.p(); if (a >= b) { for (const r in q.r) gain(r, q.r[r], false); if (G.q < Q.length) G.q++; else G.gq = null; emit('quest', q); }
  }
  G.evT -= dt; if (G.evT <= 0) { G.evT = rnd(130, 210); const ks = Object.keys(EV).filter(k => k !== G.lastEv && EV[k].w()); const k = pick(ks); if (k) { G.lastEv = k; emit('event', k); } }
}

// ---- kayıt ----
function save() {
  const { by, occ, blk, vis, ter, node, exp, units, ins, blds, w, ...o } = G;
  o.nodes = []; node.forEach((n, i) => { if (n) o.nodes.push([i, n.t, Math.round(n.a), n.m, n.e || 0]); });
  let s = ''; for (let i = 0; i < N * N; i += 6) { let v = 0; for (let j = 0; j < 6; j++) v |= (exp[i + j] ? 1 : 0) << j; s += String.fromCharCode(48 + v); } o.exp = s;
  const pk = ({ path, tt, px, py, bk, dt, ...u }) => ({ ...u, x: +u.x.toFixed(2), y: +u.y.toFixed(2), hp: +u.hp.toFixed(1), w: 0 }); o.units = units.map(pk); o.ins = ins.map(pk); o.w = { ...w, e: w.e.map(e => ({ ...e, u: e.u.map(pk) })) }; o.blds = blds; o.at = Date.now();
  return JSON.stringify(o);
}
function load(str) {
  const o = JSON.parse(str); if (o.v !== 1 || !o.units || !o.blds) throw 0;
  setN(o.n || 64); savasKapat(); const e = o.exp; G = { ...o, by: new Map(), occ: new Int32Array(N * N), blk: new Uint8Array(N * N), vis: new Uint8Array(N * N), exp: new Uint8Array(N * N), node: new Array(N * N).fill(null) };
  for (let i = 0; i < N * N; i++) G.exp[i] = (e.charCodeAt(i / 6 | 0) - 48) >> (i % 6) & 1;
  G.ter = genTerrain(G.seed, G.site, G.hv); for (const k of G.fords) G.ter[k] = 4;
  for (const [i, t, a, m, x] of o.nodes) if (NODE[t]) G.node[i] = { t, a: Math.max(1, a), m, ...(x ? { e: x } : {}) }; delete G.nodes;
  for (const b of G.blds) { G.by.set(b.id, b); for (let j = 0; j < b.s; j++) for (let i = 0; i < b.s; i++) G.occ[ix(b.x + i, b.y + j)] = b.id; }
  G.ins = G.ins || []; for (const u of G.ins) u.tt = rnd(9);
  for (const u of G.units) { u.tt = rnd(9); G.by.set(u.id, u); if (u.st === 'move') u.st = 'idle'; if (u.st === 'amove') u.st = 'idle'; }
  for (let i = 0; i < N * N; i++) setBlk(i); buildHeight(); applyMods(); reveal(); flood();
  // eski kayıtlar: yeni alanları tamamla
  kilerYukle(); if (G.dif === undefined) G.dif = 1; G.ach = G.ach || {}; G.st.finds = G.st.finds || 0; if (!G.finds) { G.finds = []; for (let i = 0; i < 6; i++) addFind(); }
  if (!G.kv) { G.kv = 1; for (const b of G.blds) if (b.team === BEN && B[b.k].kad) b.hp *= surK(b.k); }
  if (!G.w) G.w = dunyaKur(); for (const e of G.w.e) for (const u of e.u) u.tt = rnd(9);
  // yokken biriken pay: en çok 8 saat, son gelirin onda biri
  const s = Math.min(8 * 3600, (Date.now() - o.at) / 1000), got = {};
  if (s > 120) for (const r of RES) { const v = Math.min(1500, Math.floor(s * G.inc[r] * .1)); if (v > 4) { G.res[r] += v; got[r] = v; } }
  kilerEsle(); return got;
}

// Dışarıdan gelen kayıt: yabancı metin ya da bozuk değer oyuna giremez
function checkSave(str) {
  const o = JSON.parse(str), has = (t, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k), bad = () => { throw new Error('kayıt bozuk'); };
  const N = o && o.n === undefined ? 64 : o && o.n; if (N !== 64 && N !== BOY) bad();
  const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && num(v, a, b), list = (a, n) => Array.isArray(a) && a.length <= n;
  const walk = (v, d) => {
    if (d > 8) bad();
    if (typeof v === 'string') { if (!/^\w{0,24}$/.test(v)) bad(); } else if (typeof v === 'number') { if (!num(v, -1e13, 1e13)) bad(); }
    else if (v && typeof v === 'object') for (const k in v) { if (!/^\w{1,24}$/.test(k) || k === '__proto__') bad(); if (d || k !== 'exp') walk(v[k], d + 1); }
  };
  if (!o || typeof o !== 'object') bad(); walk(o, 0);
  if (o.v !== 1 || o.over || !int(o.site, 0, SITES.length - 1) || !int(o.seed, 0, 1e9) || !int(o.age, 0, AGES.length - 1) || !num(o.t, 0, 1e9) || !int(o.id, 1, 1e9) || !int(o.run, 0, 1e5) || !num(o.her, 0, 1e7) || !num(o.at, 0, 1e13)) bad();
  if (typeof o.exp !== 'string' || o.exp.length !== Math.ceil(N * N / 6)) bad();
  for (const r of RES) if (!num(o.res[r], 0, 1e9) || !num(o.inc[r], -1e6, 1e6) || !num(o.got[r], 0, 1e12)) bad();
  if (o.ins === undefined) o.ins = []; if (!list(o.ins, 1500)) bad(); for (const u of o.ins) if (u.team !== 0 || !o.blds.some(b => b.id === u.inb && b.team === 0 && has(B, b.k) && B[b.k].ev)) bad();
  if (!list(o.units, 1500) || !list(o.blds, 1500) || !list(o.nodes, N * N) || !list(o.fords, N * N) || !list(o.tot, 12) || !list(o.camp, 2)) bad();
  if (o.hoy !== undefined && (!list(o.hoy, HOYUK) || o.hoy.some(h => !h || !int(h.x, 0, N - 5) || !int(h.y, 0, N - 5) || !int(h.n, 0, 12) || !int(h.g, 1, 1e6) || !num(h.t0, 0, 1e9)))) bad();
  for (const k of ['gd', 'gs', 'gg', 'gc']) if (o[k] !== undefined && !int(o[k], 0, 1e6)) bad();
  if (o.w !== undefined && dunyaBozuk(o)) bad();
  for (const u of [...o.units, ...o.ins, ...(o.w ? o.w.e.flatMap(e => e.u) : [])]) if (!has(U, u.k) || !num(u.x, 0, N - .001) || !num(u.y, 0, N - .001) || !num(u.hp, 0, 1e6) || !int(u.team, 0, 2) || !int(u.id, 1, o.id)) bad();
  for (const b of o.blds) { if (!has(B, b.k) || b.s !== B[b.k].s || !int(b.x, 0, N - b.s) || !int(b.y, 0, N - b.s) || !num(b.prog, 0, 1) || !num(b.hp, 0, 1e6) || !int(b.team, 0, 1) || !int(b.id, 1, o.id) || !list(b.q, 50)) bad(); for (const q of b.q) if (!['u', 't', 'a', 'p'].includes(q.t) || (q.t === 'u' && !has(U, q.k)) || (q.t === 't' && !has(T, q.k)) || !num(q.l, -1e4, 1e5) || !num(q.s, .01, 1e5)) bad(); }
  if (o.k !== undefined) { for (const m in o.k) if (!has(MAL, m)) bad(); for (const m in MAL) if (!num(o.k[m], 0, 1e9)) bad(); }
  if ((o.gk !== undefined && !num(o.gk, -1e9, 1e9)) || (o.mut !== undefined && !num(o.mut, 0, 100)) || (o.yas !== undefined && !num(o.yas, 0, 1e5)) || (o.k !== undefined && (o.mut === undefined || o.gk === undefined || o.gk + o.t < 0))) bad();
  const mal = r => r === undefined || r === null || has(MAL, r) || RES.includes(r);
  for (const u of [...o.units, ...o.ins]) { if (!mal(u.cr) || !mal(u.ml) || (u.ca !== undefined && !num(u.ca, 0, 1e5))) bad(); for (const g of [u.g, u.job, u.back]) if (g && (g.s !== undefined ? !int(g.s, 0, N * N - 1) : g.b === undefined && !int(g.n, 0, N * N - 1))) bad(); }
  for (const b of o.blds) if (b.ur !== undefined && !has(SILH, b.ur)) bad();
  if (!o.blds.some(b => b.k === 'ocak' && b.team === 0)) bad();
  for (const n of o.nodes) if (!list(n, 5) || !int(n[0], 0, N * N - 1) || !has(NODE, n[1]) || !num(n[2], 0, 1e6) || !num(n[3], 0, 1e6)) bad();
  for (const k of o.fords) if (!int(k, 0, N * N - 1)) bad();
  for (const k of [...o.tot, ...(o.pend || [])]) if (!has(TOT, k)) bad();
  for (const [t, m] of [[o.tech, T], [o.perks, PERKS], [o.ach || {}, ACH]]) for (const k in t) if (!has(m, k) || !num(t[k], 0, 1e5)) bad();
  for (const f of o.finds || []) if (!has(FINDS, f.k) || !int(f.x, 0, N - 1) || !int(f.y, 0, N - 1)) bad();
  if (o.fr !== undefined && (!list(o.fr, 3) || o.fr.some(p => !list(p, 2) || p.length !== 2 || !num(p[0], 0, N - 1) || !num(p[1], 0, N - 1)))) bad();
  if (o.hv !== undefined && o.hv !== 2) bad(); if (o.kv !== undefined && o.kv !== 1) bad(); if (o.alt !== undefined && !int(o.alt, 0, 1e4)) bad(); if (o.diz !== undefined && !int(o.diz, 0, 3)) bad(); if (o.sav !== undefined && !int(o.sav, 0, 1)) bad();
  if (o.dif !== undefined && !int(o.dif, 0, DIFS.length - 1)) bad();
  if (o.gq && (!['got', 'day', 'kill', 'pil', 'pop'].includes(o.gq.t) || !num(o.gq.n, 0, 1e9) || (o.gq.t === 'got' && (!RES.includes(o.gq.r) || !num(o.gq.s, 0, 1e12))))) bad();
  return o;
}
