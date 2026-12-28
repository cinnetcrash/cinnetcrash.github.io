'use strict';
// Kiler, işlikler, çağla değişen evler ve ocağın çatısı. render.js'ten sonra yüklenir.

const DUZ = (a, b, u) => ({ a, b, u, d: 'rgba(0,0,0,0)', k: 999, g: 999 });
const KERP = DUZ('#d3a574', '#a0734a', '#e4c193'), TASM = { a: '#cfc5aa', b: '#978b70', u: '#e6dec6', d: 'rgba(76,62,42,.45)', k: 7, g: 11 };
// duvar yüzünde açıklık: s -1 sol yüz, 1 sağ yüz; t yüz boyunca 0-1, z yerden yükseklik
function yuz(c, col, x, y, w, d, s, t0, t1, z0, z1) { const P = t => s < 0 ? [x - w + w * t, y + d * t] : [x + w * t, y + d - d * t], [a, b] = P(t0), [e, f] = P(t1); poly(c, col, a, b - z0, e, f - z0, e, f - z1, a, b - z1); }
function kapi(c, x, y, w, d, s, t0, t1, h) { const e = .035 * Math.sign(t1 - t0); yuz(c, '#5b3c20', x, y, w, d, s, t0 - e, t1 + e, 0, h + 2); yuz(c, '#26140c', x, y, w, d, s, t0, t1, 0, h); }
const kup = (c, x, y, s, col = '#b5623c') => { ell(c, 'rgba(40,20,10,.25)', x + 2 * s, y + 6 * s, 6 * s, 2.6 * s); ell(c, col, x, y, 5.6 * s, 6.8 * s); ell(c, 'rgba(255,220,180,.35)', x - 1.8 * s, y - 1.6 * s, 1.5 * s, 2.8 * s); ell(c, '#5a2a18', x, y - 5.4 * s, 3.3 * s, 1.5 * s); line(c, '#f0dcb0', .8 * s, x - 5 * s, y, x - 2.4 * s, y + 1.4 * s, x + .4 * s, y, x + 3 * s, y + 1.4 * s, x + 5.2 * s, y); };
const cuval = (c, x, y, s) => { blob(c, '#a5855a', x - 5 * s, y + 3 * s, x - 5.5 * s, y - 4 * s, x - 2 * s, y - 8 * s, x + 2.4 * s, y - 8 * s, x + 5.5 * s, y - 4 * s, x + 5 * s, y + 3 * s); blob(c, '#dcc296', x - 4.4 * s, y + 2 * s, x - 4.8 * s, y - 4 * s, x - 2 * s, y - 7 * s, x + 1 * s, y - 7 * s, x + 2.4 * s, y - 2 * s, x + 1 * s, y + 2.4 * s); line(c, '#7a5228', 1.2 * s, x - 2.4 * s, y - 7.4 * s, x + 2.6 * s, y - 7.4 * s); };
// saz örtü: eğik yüzeye sıra sıra sap
function saz(c, ax, ay, bx, by, ex, ey, fx, fy, n, q, C = ['#e2c078', '#b88a48', '#cfa55e', '#96692f']) { for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) { const t = i / n, a = k / 4, b = (k + 1.25) / 4, X = ax + (bx - ax) * t, Y = ay + (by - ay) * t, U = ex + (fx - ex) * t, V = ey + (fy - ey) * t; line(c, C[q() * 4 | 0], 1.5, U + (X - U) * a, V + (Y - V) * a, U + (X - U) * Math.min(1.04, b), V + (Y - V) * Math.min(1.04, b) + q() * 1.5); } }

Object.assign(BS, {
  // ---- evler: 0 dal kulübe (eski), 1 taş temelli, 2 kerpiç, 3 iki katlı, 4 taş konak ----
  ev(k, v) {
    if (!k) return BS.kulube(v);
    return spr('ev' + k + v, 140, 142, 70, 104, c => {
      const q = rng(k * 7 + v), ip = (x0, y0, x1, y1) => { c.strokeStyle = '#7a5a38'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 5, x1, y1); c.stroke(); for (let i = 1; i < 5; i++) { const t = i / 5, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + 4 * t * (1 - t) * 3; poly(c, ['#b5432c', '#d9b98a', '#5f7f78', '#a8623a'][(i + v) % 4], x - 2.6, y, x + 2.6, y + .6, x + 2, y + 8, x - 2.2, y + 7); } };
      if (k === 1) {
        shadow(c, 3, 3, 36, 17); const g = c.createLinearGradient(-32, 0, 32, 0); g.addColorStop(0, '#d8cdae'); g.addColorStop(1, '#8f8266'); c.fillStyle = g; c.beginPath(); c.moveTo(-32, -17); c.lineTo(-32, 0); c.ellipse(0, 0, 32, 15, 0, Math.PI, 0, true); c.lineTo(32, -17); c.fill();
        for (let r = 0; r < 3; r++) for (let i = 0; i <= 13; i++) { const a = (i + (r % 2) * .5) / 13 * 3.1416, x = Math.cos(a) * 31.5, y = Math.sin(a) * 14.6 - r * 5.6; if (a > 3.2) continue; ell(c, '#84785e', x, y + .8, 3.9, 3.1); ell(c, ['#d9cfb2', '#c4b897', '#e6ddc4'][q() * 3 | 0], x - .4, y - .4, 3.4, 2.6); }
        poly(c, '#5b3c20', -9, 16, -9, -9, 9, -9, 9, 16); poly(c, '#26140c', -6.6, 16, -6.6, -7, 6.6, -7, 6.6, 16); poly(c, ['#a8623a', '#8f6a42', '#b98a5a'][v], -6.6, 16, -6.6, -7, 0, -7, -2, 14);
        c.fillStyle = '#9a6d34'; c.beginPath(); c.moveTo(-39, -15); c.lineTo(0, -62); c.lineTo(39, -15); c.ellipse(0, -15, 39, 14, 0, 0, Math.PI); c.fill();
        for (let j = 0; j < 5; j++) for (let i = -17; i < 18; i++) { const u = i / 17, f = 1 - j * .19, x = u * 39 * f, y = -62 + (47 + 14 * Math.sqrt(1 - u * u)) * f; line(c, ['#e6c67e', '#b98a46', '#d2a75e', '#94682f'][q() * 4 | 0], 1.6, x, y, x * .74, y - 11 - q() * 3); } line(c, '#6e4a22', 2, -4, -57, 5, -69); line(c, '#6e4a22', 2, 4, -57, -5, -69);
      } else if (k === 2) {
        shadow(c, 6, 5, 46, 20); prizma(c, 0, 1, 44, 21, 5, { ...TASM, k: 5, g: 8 }); prizma(c, 0, -4, 42, 20, 31, KERP); for (let i = 0; i < 26; i++) { const s = q() < .5 ? -1 : 1; yuz(c, 'rgba(110,70,36,.16)', 0, -4, 42, 20, s, i / 27, i / 27 + .08, 2 + q() * 24, 4 + q() * 24); }
        kapi(c, 0, -4, 42, 20, -1, .42, .66, 21); yuz(c, '#3a2214', 0, -4, 42, 20, 1, .4, .56, 14, 21); for (const s of [-1, 1]) for (let i = 1; i < 7; i++) { const x = s * 42 * i / 7, y = -4 + 20 * (1 - i / 7) - 27; ell(c, '#6e4a22', x, y, 2, 2); ell(c, '#c9a070', x - .3, y - .2, 1.2, 1.2); }
        poly(c, '#b98d5e', -36, -36, 0, -19, 36, -36, 0, -53); poly(c, '#c99e6c', -34, -36, 0, -20, 34, -36, 0, -52); poly(c, '#33200f', -10, -40, 0, -35, 10, -40, 0, -45); line(c, '#8a6239', 1.8, -3, -36, -9, -58); line(c, '#8a6239', 1.8, 4, -39, -2, -61); for (let i = 1; i < 5; i++) line(c, '#a57c4a', 1.4, -3 - i * 1.3, -36 - i * 4.4, 4 - i * 1.3, -39 - i * 4.4);
      } else if (k === 3) {
        shadow(c, 8, 6, 48, 21); prizma(c, 0, 1, 45, 22, 7, { ...TASM, k: 7, g: 9 }); prizma(c, 0, -6, 43, 21, 29, KERP); kapi(c, 0, -6, 43, 21, -1, .5, .74, 21); yuz(c, '#3a2214', 0, -6, 43, 21, 1, .5, .66, 12, 20);
        poly(c, '#c99e6c', -40, -35, 0, -16, 40, -35, 0, -54); prizma(c, 10, -40, 30, 14, 26, DUZ('#dcb285', '#a87c52', '#e8c79c')); kapi(c, 10, -40, 30, 14, -1, .5, .78, 17); yuz(c, '#3a2214', 10, -40, 30, 14, 1, .3, .46, 9, 17); yuz(c, '#3a2214', 10, -40, 30, 14, 1, .62, .78, 9, 17);
        for (let i = 1; i < 6; i++) { ell(c, '#6e4a22', 10 + 30 * i / 6, -40 + 14 * (1 - i / 6) - 22, 1.7, 1.7); ell(c, '#6e4a22', 10 - 30 * i / 6, -40 + 14 * (1 - i / 6) - 22, 1.7, 1.7); } poly(c, '#c99e6c', -15, -66, 10, -54, 35, -66, 10, -78);
        line(c, '#8a6239', 2, -32, 14, -23, -34); line(c, '#8a6239', 2, -24, 18, -15, -30); for (let i = 1; i < 9; i++) line(c, '#a57c4a', 1.5, -32 + i, 14 - i * 5.2, -24 + i, 18 - i * 5.2); kup(c, -30, -40, .7);
      } else {
        shadow(c, 9, 7, 50, 22); prizma(c, 0, 1, 47, 23, 31, TASM); kapi(c, 0, 1, 47, 23, -1, .42, .68, 23); yuz(c, '#e8dfc8', 0, 1, 47, 23, -1, .36, .74, 24.5, 28); yuz(c, '#3a2214', 0, 1, 47, 23, 1, .26, .4, 13, 23); yuz(c, '#3a2214', 0, 1, 47, 23, 1, .62, .76, 13, 23);
        prizma(c, 0, -30, 50, 24.5, 4, DUZ('#8a5f36', '#5f3f22', '#a87a48')); prizma(c, 0, -34, 44, 21.5, 23, DUZ('#e6d3ae', '#b29a72', '#f0e2c4')); for (const s of [-1, 1]) for (const [a, b] of [[.18, .32], [.46, .6], [.74, .88]]) { yuz(c, '#6b4726', 0, -34, 44, 21.5, s, a - .03, b + .03, 6, 19); yuz(c, '#35200f', 0, -34, 44, 21.5, s, a, b, 7.5, 17.5); }
        poly(c, '#a4512f', -51, -54, 0, -29, 0, -80); poly(c, '#7a3820', 0, -29, 51, -54, 0, -80); for (let j = 1; j < 6; j++) { const f = j / 6; line(c, 'rgba(60,20,8,.4)', 1.2, -51 * f, -80 + 26 * f, 0, -80 + 51 * f, 51 * f, -80 + 26 * f); } for (let i = 1; i < 9; i++) { line(c, 'rgba(255,190,140,.22)', 1, 0, -80, -51 + 51 * i / 9, -54 + 25 * i / 9); line(c, 'rgba(40,12,4,.25)', 1, 0, -80, 51 - 51 * i / 9, -54 + 25 * i / 9); } line(c, '#c97a4e', 2.4, 0, -80, 0, -30); ell(c, '#e0b488', 0, -81, 3, 3);
      }
      if (v === 0) ip(38, -14, 60, -4); if (v === 0) line(c, '#6e4a22', 2, 60, 6, 60, -5); if (v === 1) { kup(c, 46, 12, .95); kup(c, 57, 8, .7, '#c97a4e'); } if (v === 2) { for (const [x, y] of [[-54, 6], [-48, 8.5], [-51, 3]]) { ell(c, '#7a5430', x, y, 3.6, 3.4); ell(c, '#d2a878', x, y, 2.5, 2.3); } cuval(c, 48, 12, .9); }
    });
  },
  // ---- ocağın çatısı: arka direkler ayrı, ön yüz ayrı; ateş arada kalır ----
  // ---- okul ve kuşatma atölyesi: çizilmiş görseller gelene kadar yalın bir taş yapı ----
  okul() { return spr('okul4', 206, 150, 103, 96, c => { shadow(c, 9, 7, 76, 34); prizma(c, 0, -2, 70, 35, 34, TASM); kapi(c, 0, -2, 70, 35, -1, .42, .6, 24); poly(c, '#e6dec6', -66, -36, 0, -3, 66, -36, 0, -69); }); },
  dokum() { return BS.okul(); },
  cati(k, on) {
    return spr('cati' + k + (on ? 'o' : 'a'), 170, 190, 85, 150, c => {
      const q = rng(5 + k), P = [[-46, 3], [46, 3], [-27, 22], [27, 22]], A = [[-27, -17], [27, -17]], dir = ([x, y], h) => { if (k > 2) { prizma(c, x, y, 5, 2.6, h, { ...TASM, k: 9, g: 99 }); prizma(c, x, y - h + 3, 6.6, 3.4, 4, DUZ('#e6dec6', '#a89c80', '#f2ecd8')); } else { if (k) stones(c, [[x - 3, y + 1], [x + 3, y + 1], [x, y + 3]], 3.4, 2); line(c, '#4e3018', 5, x, y, x * .985, y - h); line(c, '#94683a', 2, x - 1.2, y - 1, x * .985 - 1.2, y - h); } };
      if (!on) { for (const p of A) dir(p, 66); return; }
      const C = [['#e2c078', '#b88a48', '#cfa55e', '#8f6430'], ['#e8c980', '#bb8d4a', '#d6ae66', '#96692f'], ['#a9794a', '#7a5230', '#94683c', '#5f3e22'], ['#b8593a', '#8a3f26', '#a54c30', '#6d2e1a'], ['#b8593a', '#8a3f26', '#a54c30', '#6d2e1a']][k], Y = -64, R = 63, r = 25, top = -112;
      for (const p of P) dir(p, 70); c.fillStyle = 'rgba(30,14,8,.8)'; c.beginPath(); c.ellipse(0, Y + 3, R - 2, r - 1, 0, 0, Math.PI); c.fill();
      const g = c.createLinearGradient(-R, 0, R, 0); g.addColorStop(0, C[0]); g.addColorStop(.5, C[1]); g.addColorStop(1, C[3]); c.fillStyle = g; c.beginPath(); c.moveTo(-R, Y); c.lineTo(-13, top); c.lineTo(13, top); c.lineTo(R, Y); c.ellipse(0, Y, R, r, 0, 0, Math.PI); c.fill();
      for (let j = 0; j < 6; j++) for (let i = -24; i < 25; i++) { const u = Math.sin(i / 24 * 1.5708), z = Math.sqrt(1 - u * u), f = 1 - j / 6, a = 13 + (R - 13) * f, b = 5 + (r - 5) * f, y = top + (Y - top) * f; const X = u * a, V = y + z * b, f2 = Math.max(0, f - .2), U = u * (13 + (R - 13) * f2), W2 = top + (Y - top) * f2 + z * (5 + (r - 5) * f2); line(c, u > .55 ? C[3] : C[q() * 4 | 0], k > 2 ? 2.2 : 1.7, X, V + q() * 2, U, W2); }
      if (k > 1) for (let j = 1; j < 6; j++) { const f = j / 6; c.strokeStyle = 'rgba(50,18,8,.35)'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(0, top + (Y - top) * f, 13 + (R - 13) * f, 5 + (r - 5) * f, 0, .02, 3.12); c.stroke(); }
      ell(c, '#3a2012', 0, top, 13.500, 5.500); ell(c, '#1a0c06', 0, top + .8, 10.500, 4);   // duman deliği
      if (k < 2) { line(c, '#6e4a22', 2.2, -13, top + 1, -4, top - 13); line(c, '#6e4a22', 2.2, 13, top + 1, 4, top - 13); line(c, '#6e4a22', 2, 0, top + 5, 0, top - 12); }
    });
  },
  ates() { return spr('ates', 76, 56, 38, 34, c => { ell(c, 'rgba(70,40,22,.35)', 0, 0, 28, 13); ell(c, '#4a382a', 0, 0, 15, 7.4); const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; p.push([Math.cos(a) * 15.500, Math.sin(a) * 7.600]); } p.sort((a, b) => a[1] - b[1]); stones(c, p, 3.9, 2.8); line(c, '#6b4a2c', 3.4, -8, 2, 6, -4); line(c, '#8a6239', 3.4, -6, -4, 8, 2); }); },
  // ---- stok alanı: hasır zemin; yığınlar stoka göre büyür ----
  stok() { return spr('stok', 206, 120, 103, 62, c => { poly(c, 'rgba(84,54,30,.5)', -92, 2, 0, 48, 92, 2, 0, -44); poly(c, '#a5855c', -88, 0, 0, 44, 88, 0, 0, -44); for (let i = 1; i < 14; i++) { const t = i / 14; line(c, i % 2 ? '#8a6a44' : '#bb9a6c', 2, -88 + 88 * t, 44 * t, 88 * t, -44 + 44 * t); } for (const [x, y] of [[-88, 0], [0, -44], [88, 0], [0, 44], [-44, -22], [44, -22]]) { line(c, '#5b3c20', 4, x, y, x, y - 17); line(c, '#94683a', 1.6, x - 1, y, x - 1, y - 16); } for (const [a, b, d, e] of [[-88, 0, 0, -44], [0, -44, 88, 0]]) line(c, '#7a5430', 2.2, a, b - 12, d, e - 12); }); },
  yOdun(n) { return spr('yodun' + n, 84, 72, 42, 52, c => { const L = [3, 6, 8, 10][n - 1], K = [1, 2, 4, 5][n - 1]; shadow(c, 3, 2, 10 + L * 2.6, 9); for (let k = 0; k < K; k++) for (let i = 0; i < L - k; i++) { const x = (i - (L - k - 1) / 2) * 6, y = 5 - k * 5.2 + x * .12; line(c, '#5a3a20', 6, x + 8, y - 11, x, y); line(c, '#a47546', 2, x + 7, y - 13, x - 1, y - 2); ell(c, '#6b4726', x, y, 3.1, 3.1); ell(c, '#e2ba84', x, y, 2.3, 2.3); ell(c, '#a5743e', x, y, .9, .9); } }); },
  yTas(n) { return spr('ytas' + n, 80, 66, 40, 46, c => { const K = n, M = DUZ('#ddd2b4', '#a3967a', '#f2ead4'); shadow(c, 3, 3, 12 + n * 5, 7 + n * 1.6); const s = [[-11, -3], [11, -3], [0, 3]]; if (n === 1) { prizma(c, -6, 0, 9, 4.5, 8, M); prizma(c, 9, 4, 8, 4, 7, M); return; } for (let k = 0; k < K; k++) for (const [x, y] of k === K - 1 ? [[0, 0]] : s) prizma(c, x + (k % 2) * 2, y - k * 8.5 + 2, 10.5, 5.2, 8, M); }); },
  yCak(n) { return spr('ycak' + n, 64, 46, 32, 30, c => { const q = rng(n); shadow(c, 2, 2, 9 + n * 4, 4 + n * 1.5); for (let i = 0; i < 5 + n * 7; i++) { const e = q(), a = q() * 6.283, x = Math.cos(a) * e * (6 + n * 4), y = Math.sin(a) * e * (3 + n * 1.4) - (1 - e) * n * 4.5, h = 5 + q() * 4; poly(c, '#24232a', x, y, x + 4, y - 2, x + 2, y - h); poly(c, '#5d5e70', x - 3, y - 1, x, y, x + 2, y - h, x - 1, y - h * .8); } }); },
  ySilah(m, o) { return spr('ysilah' + m + '_' + o, 76, 74, 38, 56, c => { shadow(c, 2, 1, 22, 6); line(c, '#5b3c20', 3, -20, 4, -20, -22); line(c, '#5b3c20', 3, 14, 4, 14, -22); line(c, '#7a5430', 2.6, -22, -18, 16, -18); for (let i = 0; i < m * 2; i++) { const x = -17 + i * 4; line(c, '#94683a', 1.6, x - 3, 5, x + 1, -34); poly(c, '#4a4a58', x - 1, -34, x + 3, -34, x + 1.8, -43); } for (let i = 0; i < o; i++) { const x = 20 + (i % 2) * 8, y = 6 - (i >> 1) * 7; for (let j = -2; j < 3; j++) { line(c, '#c9a56a', 1.1, x + j * 1.4, y, x + j * 1.7, y - 15); line(c, j % 2 ? '#c4483a' : '#f4ead0', 1.7, x + j * 1.6, y - 11, x + j * 1.7, y - 15); } line(c, '#6b4320', 1.6, x - 3.4, y - 5, x + 3.4, y - 5); } }); },
  yKup(n) { return spr('ykup' + n, 64, 50, 32, 32, c => { for (const [x, y, s] of [[-10, -5, 1], [6, -7, 1.05], [-2, 2, 1.1], [13, 1, .95]].slice(0, n)) kup(c, x, y, s); }); },
  erzak(n) { return spr('erzak' + n, 110, 44, 55, 28, c => { for (const [t, x, y] of [['c', -34, 3], ['k', 36, 2], ['c', -26, 8], ['b', 25, 9], ['c', -39, 9], ['k', 44, 7]].slice(0, n)) if (t === 'c') cuval(c, x, y, 1); else if (t === 'k') kup(c, x, y, .9); else { ell(c, '#7a5228', x, y + 1, 7.5, 5); ell(c, '#c39a5e', x, y - 1, 7.5, 3.6); for (const [a, b] of [[-3, -2], [2, -3], [0, -1], [4, -1]]) { ell(c, '#8f5a26', x + a, y + b, 2.6, 1.9); ell(c, '#dba35c', x + a - .3, y + b - .6, 2, 1.3); } } }); },
  // ---- işlikler ----
  silahlik() { return spr('silahlik', 130, 104, 65, 74, c => {
    shadow(c, 5, 5, 46, 20); poly(c, '#b59a70', -46, 0, 0, 23, 46, 0, 0, -23); for (const [x, y] of [[-42, 0], [0, -20], [42, 0]]) line(c, '#5b3c20', 4, x, y, x, y - 34); poly(c, '#8a6238', -42, -2, 0, -22, 0, -46, -42, -30); poly(c, '#6b4a2a', 0, -22, 42, -2, 42, -30, 0, -46);
    for (let i = 0; i < 6; i++) { const x = -36 + i * 5.4, y = -3 - i * 2.6; line(c, '#c79a62', 1.7, x, y, x + 2, y - 30); poly(c, '#33323c', x + .4, y - 30, x + 4, y - 30, x + 2.8, y - 38); } for (let i = 0; i < 3; i++) { const x = 13 + i * 9, y = -20 + i * 4.4; c.strokeStyle = '#b07a42'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 8, -1.4, 1.4); c.stroke(); line(c, '#f2e8d2', .7, x + 1.4, y - 7.8, x + 1.4, y + 7.8); }
    ell(c, '#7a5430', -8, 8, 13, 6); ell(c, '#b98a56', -8, 5, 13, 6); for (const [x, y] of [[-14, 3], [-8, 5], [-3, 3]]) poly(c, '#2b2a31', x - 2, y, x + 2, y + 1, x + 1, y - 6); for (let i = 0; i < 5; i++) line(c, '#c9a56a', 1.4, 14 + i * 2, 10 - i, 28 + i * 2, 1 - i); line(c, '#5b3c20', 4, 0, 21, 0, -14);
    poly(c, '#b98a4a', -50, -28, 0, -4, 50, -28, 0, -54); saz(c, -50, -28, 0, -4, -50 + 50, -54, 50, -28, 26, rng(3)); line(c, '#6e4a22', 2.4, -50, -28, 0, -4, 50, -28);
  }); },
  degirmen() { return spr('degirmen', 130, 100, 65, 70, c => {
    shadow(c, 6, 5, 48, 21); prizma(c, 0, -5, 46, 22, 30, KERP); poly(c, '#c99e6c', -42, -35, 0, -15, 42, -35, 0, -55); kapi(c, 0, -5, 46, 22, 1, .3, .56, 22); yuz(c, '#3a2214', 0, -5, 46, 22, -1, .2, .36, 13, 20); for (let i = 1; i < 7; i++) ell(c, '#6e4a22', -46 * i / 7, -5 + 22 * (1 - i / 7) - 26, 1.8, 1.8);
    ell(c, 'rgba(40,20,10,.3)', -22, 17, 21, 9); ell(c, '#8d8268', -23, 12, 19, 9); ell(c, '#c9bfa4', -23, 8, 19, 9); ell(c, '#f4ecd8', -23, 7.500, 15.500, 7); ell(c, '#958a70', -23, 3, 12, 6); ell(c, '#ded5bc', -23, -1, 12, 6); ell(c, '#4a3a28', -23, -1.4, 2.6, 1.3); line(c, '#6e4a22', 3, -14, -2, -13, -15); line(c, '#a57c4a', 1.2, -14.600, -2, -13.600, -14); cuval(c, 44, 9, 1.05); cuval(c, 34, 14, 1); ell(c, '#fdf8ea', 34, 6.500, 3.4, 1.8);
  }); },
  firin() { return spr('firin', 130, 96, 65, 66, c => {
    shadow(c, 5, 5, 46, 20); poly(c, '#c0a478', -48, 0, 0, 24, 48, 0, 0, -24); prizma(c, -4, -2, 34, 17, 9, { ...TASM, k: 9, g: 9 }); const g = c.createRadialGradient(-14, -34, 4, -4, -18, 34); g.addColorStop(0, '#edc294'); g.addColorStop(.6, '#c08a58'); g.addColorStop(1, '#8a5a34'); c.fillStyle = g; c.beginPath(); c.moveTo(-31, -11); c.bezierCurveTo(-31, -36, -18, -45, -4, -45); c.bezierCurveTo(10, -45, 23, -36, 23, -11); c.ellipse(-4, -11, 27, 13, 0, 0, Math.PI); c.fill();
    ell(c, '#5b3a22', -14, -10, 9.500, 11); ell(c, '#1d0c06', -13.500, -9, 7.500, 9); ell(c, '#ff7a1f', -13.500, -4, 6, 4); ell(c, '#ffc85a', -13.500, -3, 3.8, 2.4); ell(c, '#4a2c1a', 2, -43, 5, 2.4); line(c, 'rgba(90,50,26,.4)', 1, 8, -38, 12, -28, 9, -18);
    prizma(c, 37, 5, 12, 6, 7, DUZ('#a57c4a', '#7a5430', '#c9a070')); for (const [x, y] of [[32, -3], [39, -5], [37, 0], [43, -2]]) { ell(c, '#8f5a26', x, y, 4.2, 2.8); ell(c, '#e0aa62', x - .4, y - .9, 3.3, 1.9); line(c, '#8f5a26', .7, x - 1.6, y - 1.4, x + 1, y - .4); } for (const [x, y] of [[-46, 8], [-40, 11], [-43, 5]]) { line(c, '#5a3a20', 4.4, x, y, x + 9, y - 5); ell(c, '#d2a878', x, y, 2.4, 2.4); } line(c, '#8a6239', 2, -26, 22, -8, 4); poly(c, '#c9a070', -12, 5, -5, 0, -3, 4, -9, 8);
  }); },
  sirahane() { return spr('sirahane', 134, 102, 67, 72, c => {
    shadow(c, 6, 5, 48, 21); prizma(c, 0, -4, 44, 21, 5, { ...TASM, k: 5, g: 9 }); prizma(c, 0, -9, 42, 20, 24, DUZ('#c78a62', '#93603e', '#d8a47c')); kapi(c, 0, -9, 42, 20, 1, .34, .6, 19); yuz(c, '#3a2214', 0, -9, 42, 20, -1, .3, .46, 9, 16); poly(c, '#a5743c', -50, -31, 0, -7, 50, -31, 0, -62); saz(c, -50, -31, 0, -7, 0, -62, 0, -62, 20, rng(9)); saz(c, 0, -7, 50, -31, 0, -62, 0, -62, 20, rng(4), ['#b88a48', '#96692f', '#a57c42', '#7e5626']); line(c, '#6e4a22', 2, 0, -62, 0, -8);
    kup(c, -40, 6, 1.35); kup(c, -25, 13, 1.45, '#c97a4e'); kup(c, -10, 19, 1.2); ell(c, '#7a5228', 36, 13, 11, 7); ell(c, '#c39a5e', 36, 10, 11, 5); for (const [x, y] of [[29, 8], [35, 6], [41, 8], [32, 11], [38, 11], [44, 10], [36, 3]]) { ell(c, '#8f1f22', x, y, 2.9, 2.7); ell(c, '#d8392e', x - .5, y - .6, 2.2, 2); }
  }); },
  bahce(k = 1) { const se = (dayN() - 1) % 4; return spr('bahce' + k + se, 206, 142, 103, 86, c => {
    poly(c, '#8a7a44', -90, 0, 0, 45, 90, 0, 0, -45); const q = rng(6); for (let i = 0; i < 160; i++) { const a = q(), b = q(), x = (a - b) * 88, y = (a + b - 1) * 44; line(c, ['#a3a050', '#7b7c38', '#b7a85c'][q() * 3 | 0], 1.2, x, y, x + q() * 3 - 1.5, y - 3 - q() * 3); }
    for (const [x, y] of [[0, -28], [-32, -12], [32, -12], [-60, 2], [0, 4], [60, 2], [-30, 18], [30, 18], [0, 34]]) elmaCiz(c, x, y, .72, se, k ? 1 : 0, q); for (let i = 0; i <= 8; i++) { const t = i / 8; line(c, '#6b4a2c', 2.4, -90 + 90 * t, 45 * t, -90 + 90 * t, 45 * t - 9); line(c, '#6b4a2c', 2.4, 90 - 90 * t, 45 * t, 90 - 90 * t, 45 * t - 9); } line(c, '#9a7040', 2, -90, -6, 0, 39); line(c, '#9a7040', 2, 90, -6, 0, 39);
  }); },
});
function elmaCiz(c, x, y, s, se, elma, q) {
  c.save(); c.translate(x, y); c.scale(s, s); shadow(c, 3, 1, 17, 7); line(c, '#5a3c22', 5, 0, 1, -1, -15); line(c, '#5a3c22', 3, -1, -12, -9, -23); line(c, '#5a3c22', 3, 0, -12, 9, -23); const F = LEAF[se], P = [];
  for (const [a, b, R] of [[-10, -25, 10], [10, -25, 10], [0, -34, 11], [0, -23, 9]]) { ell(c, F[0], a + 1, b + 2, R, R * .84); for (let i = 0; i < 26; i++) { const e = q() * 6.283, g = Math.sqrt(q()) * R; P.push([a + Math.cos(e) * g, b + Math.sin(e) * g * .84]); } } P.sort((a, b) => b[1] - a[1]);
  for (const [a, b] of P) { const l = -a * .035 - (b + 28) * .07 + q() * .7 - .35; ell(c, l > .45 ? F[2] : l > -.35 ? F[1] : F[0], a, b, 2.5 + q(), 1.8 + q() * .7, q() * 3); }
  if (elma && se < 3) for (const [a, b] of [[-14, -25], [-6, -20], [4, -24], [12, -22], [15, -29], [-9, -33], [2, -38], [8, -33], [-1, -29]]) { ell(c, '#8f1f22', a + .3, b + .4, 2.6, 2.5); ell(c, '#e0402f', a, b, 2.1, 2); ell(c, '#ffb09a', a - .7, b - .7, .7, .6); } c.restore();
}
NS.elma = v => { const se = (dayN() - 1) % 4; return spr('elma' + v + se, 66, 64, 33, 52, c => elmaCiz(c, 0, 0, 1.05, se, v, rng(77))); };
NS.balik = () => spr('balik', 60, 34, 30, 17, c => { for (const [x, y, s, r] of [[-12, -3, 1, .3], [8, 3, 1.1, -.2], [2, -8, .85, .15], [-6, 7, .8, -.1]]) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.globalAlpha = .82; blob(c, '#2c4a55', -7, 0, -2, -3, 5, -2.4, 8, 0, 5, 2.4, -2, 3); poly(c, '#2c4a55', -6, 0, -11, -3, -10, 3); c.globalAlpha = .9; line(c, '#9fc4c4', 1, -3, -1.2, 4, -1.2); c.restore(); } });

const evSpr = o => { const k = evK(gOf(o.team).age); return donemSpr(k, `ev${k}${o.id % 3}`) || BS.ev(Math.min(4, k), o.id % 3); }, catiK = () => evK();
const kat = (v, ...L) => { let n = 0; for (const x of L) if (v >= x) n++; return n; };
// stok alanının üstündeki yığınlar gerçek miktarı gösterir
function stokCiz(c, x, y) {
  const w = kat(G.res.wood, 5, 100, 300, 800), s = kat(G.res.stone, 5, 80, 250, 700), f = kat(G.res.flint, 5, 60, 200), m = kat(G.k.mizrak, 1, 4, 9, 15), o = kat(G.k.ok, 5, 40, 100, 200), v = kat(G.k.sarap, 1, 15, 40, 90);
  if (s) blit(c, BS.yTas(s), x, y - 18); if (w) blit(c, BS.yOdun(w), x - 42, y + 2); if (m || o) blit(c, BS.ySilah(m, o), x + 42, y + 2); if (f) blit(c, BS.yCak(f), x + 2, y + 9); if (v) blit(c, BS.yKup(v), x - 4, y + 26);
}
function ambarCiz(c, x, y) { const n = kat(G.res.food, 20, 90, 200, 400, 800, 1500); if (n) blit(c, BS.erzak(n), x, y + 3); }
// ocak ve ateş yeri: taş çember, alev, üstünde çatı
function catiCiz(c, x, y, s, on) { const e = evK(gOf(KT).age), k = klanSpr(donemSpr(e, `cati${e}${'ao'[on]}`) || BS.cati(Math.min(4, e), on), KT, 'cati'); c.save(); c.translate(x, y); c.scale(s, s); c.drawImage(far ? k.l : k.c, -k.ox, -k.oy, k.w, k.h); c.restore(); }
function balikCiz(c, x, y, i, t) {
  const p = calm ? 0 : t * .5 + i; c.save(); c.globalAlpha = .75; const s = NS.balik(); c.translate(x + Math.sin(p) * 7, y + Math.cos(p * .8) * 3); c.scale(Math.cos(p) > 0 ? 1 : -1, 1); blit(c, s, 0, 0); c.restore();
  const q = calm ? .5 : (t * .55 + i * .37) % 1; c.strokeStyle = `rgba(230,246,240,${.7 * (1 - q)})`; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x + (i % 5 - 2) * 4, y + (i % 3 - 1) * 4, 4 + q * 15, 2 + q * 7, 0, 0, 7); c.stroke();
  const a = calm ? 9 : (t * .23 + i * .61) % 1 * 9; if (a < 1) { const h = Math.sin(a * 3.14) * 18, X = x - 10 + a * 22, Y = y - h; c.save(); c.translate(X, Y); c.rotate(-1 + a * 2.2); blob(c, '#5f8a92', -7, 0, -2, -3, 5, -2.2, 8, 0, 5, 2.2, -2, 3); poly(c, '#5f8a92', -6, 0, -11, -3, -10, 3); line(c, '#e6f2ee', 1.4, -3, 1, 5, .8); c.restore(); }
}
