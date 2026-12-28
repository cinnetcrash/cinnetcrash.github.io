'use strict';
// Çizim: izometrik dünya, önbellekli yapı görselleri, sis ve gece ışığı.
const TW = 32, TH = 16;
const cam = { x: 0, y: 0, z: 1 };
let cv, cx2, W = 0, H = 0, DPR = 1, ground, miniC, fogC, fogX, nightC, nightX, waterT = [], waterP, DERE = [], DEC = [], shC, shX;
let AL = 1;                          // iki simülasyon adımı arasındaki oran
const at = u => u.px === undefined || Math.abs(u.x - u.px) + Math.abs(u.y - u.py) > 1 ? [u.x, u.y] : [u.px + (u.x - u.px) * AL, u.py + (u.y - u.py) * AL];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isoF = (x, y) => [(x - y) * TW, (x + y) * TH];
const iso = (x, y) => [(x - y) * TW, (x + y) * TH - hgt(x, y)];
// dünya pikselinden kareye: öndeki yamaç kazanır
const w2t = (a, b) => { a /= TW; if (HG && !FLAT) for (let h = HMAX; h > 0; h -= 2) { const q = (b + h) / TH, x = (a + q) / 2, y = (q - a) / 2; if (x >= 0 && y >= 0 && x < N && y < N && hgt(x, y) >= h) return [x, y]; } b /= TH; return [(a + b) / 2, (b - a) / 2]; };
const toScr = (x, y) => { const [a, b] = iso(x, y); return [(a - cam.x) * cam.z + W / 2, (b - cam.y) * cam.z + H / 2]; };
const toTile = (sx, sy) => w2t((sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = (c, m = 1) => `rgb(${c.map(v => clamp(v * m, 0, 255) | 0)})`;
function poly(c, f, ...p) { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function ell(c, f, x, y, a, b, r = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); }
function line(c, s, w, ...p) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }

const FW = 512, FH = 256; let fogW, fogWX, fogIm, fogL, fogU, PATHS = new WeakMap();

// ---- zemin ----
// düz çizilmiş zemini yükseltiye göre yukarı iter; öndeki satır arkadakini örter
function warpGround() {
  const w = ground.width, h = ground.height, c = ground.getContext('2d'), C = 16, olc = w / (2 * N * TW), gw = w / C + 1, gh = h / C + 1, g = new Float32Array(gw * gh); c.setTransform(1, 0, 0, 1, 0, 0);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const p = (i * C / olc - N * TW) / TW, q = j * C / olc / TH; g[j * gw + i] = hgt((p + q) / 2, (q - p) / 2) * olc; }
  for (let i0 = 0; i0 < gw - 1; i0 += 40) {   // dikey şeritler hâlinde: büyük haritada bellek taşmasın
    const ni = Math.min(40, gw - 1 - i0), sw = ni * C, a = c.getImageData(i0 * C, 0, sw, h), out = c.createImageData(sw, h), S = new Uint32Array(a.data.buffer), O = new Uint32Array(out.data.buffer), top = new Int16Array(sw).fill(h);
    for (let y = h - 1; y >= 0; y--) { const j = y / C | 0, v = y / C - j; for (let i = 0; i < ni; i++) { const k = j * gw + i + i0, l = g[k] * (1 - v) + g[k + gw] * v, r = g[k + 1] * (1 - v) + g[k + gw + 1] * v; for (let n = 0; n < C; n++) { const x = i * C + n, d = Math.max(0, y - (l + (r - l) * n / C) + .5 | 0); if (d >= top[x]) continue; const s = S[y * sw + x]; for (let e = d; e < top[x]; e++) O[e * sw + x] = s; top[x] = d; } } }
    c.putImageData(out, i0 * C, 0);
  }
}
function buildGround() {
  buildHeight(); PATHS = new WeakMap(); zemP = null; const orn = gzVar('cim');
  const R = 8, S = N * R, s = SITES[G.site % SITES.length], n1 = noise(G.seed + 21, 5), n2 = noise(G.seed + 22, 2.2), n3 = noise(G.seed + 23, .55), lo = mk(S, S), lx = lo.getContext('2d'), im = lx.createImageData(S, S);
  waterT = []; const T = new Uint8Array(S * S), V = new Float32Array(S * S), F = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const fx = x / R, fy = y / R, o = y * S + x; F[o] = n3(fx, fy); V[o] = n1(fx, fy) * .7 + n2(fx, fy) * .3;
    T[o] = G.ter[ix(clamp(fx + (n2(fx + 9, fy) - .5) * 1.7 + (F[o] - .5) * .35, 0, N - 1) | 0, clamp(fy + (n2(fx, fy + 9) - .5) * 1.7 + (F[o] - .5) * .35, 0, N - 1) | 0)]; if (T[o] === 6) T[o] = 2;
  }
  // derelerin kıyıya uzaklığı (kare); eksi değer suyun içi
  const DS = new Float32Array(S * S).fill(9); DERE = [];
  if (G.hv >= 2) for (const { p, w } of dereler(G.seed, G.site)) {
    const yol = new Path2D(); let a0 = 1;
    const par = []; let ox = 0, oy = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i]; if (!inb(x | 0, y | 0) || G.ter[ix(x | 0, y | 0)] === 3) { a0 = 1; continue; } const [a, b] = iso(x, y); if (a0) yol.moveTo(a, b); else { yol.lineTo(a, b); par.push([ox, oy, a, b]); } ox = a; oy = b; a0 = 0; } DERE.push({ yol, w, par });
    for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(l * 6)); for (let k = 0; k < n; k++) { const X = (p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / n) * R, Y = (p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / n) * R; for (let y = Math.max(0, Y - 16 | 0); y <= Math.min(S - 1, Y + 16); y++) for (let x = Math.max(0, X - 16 | 0); x <= Math.min(S - 1, X + 16); x++) { const d = Math.hypot(x - X, y - Y) / R - w, o = y * S + x; if (d < DS[o]) DS[o] = d; } } }
  }
  const q = (x, y) => clamp(y, 0, S - 1) * S + clamp(x, 0, S - 1), near = (x, y, d, k) => { let n = 0; for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) if (T[q(x + a, y + b)] === k) n++; return n / 8; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const p = y * S + x, t = T[p], v = V[p], f = F[p], g = s.g, k = clamp((t === 1 ? .1 : .65) + (v - .5) * 1.1, 0, 1); let c = [0, 1, 2].map(i => g[0][i] * (1 - k) + g[1][i] * k);
    let m = .84 + v * .16 + f * .13 + clamp((V[q(x + 3, y + 3)] - V[q(x - 3, y - 3)]) * -1.1, -.13, .13);   // kuzeybatıdan gelen ışık
    if (t === 2) { c = [206, 194, 166]; m += (f - .5) * .12; }
    else if (t === 4) c = [168, 158, 124];
    else if (t === 3) { const d = near(x, y, 3, 3) * .35 + near(x, y, 7, 3) * .65; c = [118 - 78 * d, 172 - 66 * d, 160 - 44 * d]; m = .95 + f * .07; if (near(x, y, 1, 3) < 1) { c = [222, 230, 206]; m = 1; } }
    if (t !== 3) {   // yamaç: ışığa bakan yüz parlak, dik yerde katmanlı kireçtaşı
      const X = x / R, Y = y / R, h = hgt(X, Y), gx = (hgt(X + .5, Y) - hgt(X - .5, Y)), gy = (hgt(X, Y + .5) - hgt(X, Y - .5)), st = clamp((Math.hypot(gx, gy) - 13) / 9, 0, 1); m += clamp(gx * .013 - gy * .009, -.34, .13);
      if (st > 0 && t < 2) { const l = Math.sin(h * .62 + f * 3) * .5 + .5, z = [176 + l * 34, 160 + l * 32, 128 + l * 28]; c = c.map((q, i) => q * (1 - st * .85) + z[i] * st * .85); m -= st * (1 - l) * .14; }
    }
    if (t !== 3) { const w = near(x, y, 2, 3) * .6 + near(x, y, 5, 3) * .4; if (w) { const e = Math.min(1, w * 2); c = c.map((z, i) => z * (1 - e) + [170, 146, 104][i] * e); m = m * (1 - e * .5) + .5 * e; } else if (t !== 2) { const e = near(x, y, 2, 2) * .5; c = c.map((z, i) => z * (1 - e) + [190, 172, 128][i] * e); } }
    if (DS[p] < 1.7 && t !== 3) {
      const e = DS[p] + (f - .5) * .3 + (v - .5) * .3, kar = (z, a) => { c = c.map((q, i) => q * (1 - a) + z[i] * a); };
      if (e > .32) kar([98, 130, 58], .6 * (1 - (e - .32) / 1.6)); else { kar(f > .56 ? [176, 164, 134] : [126, 108, 76], .85 * Math.min(1, (.42 - e) / .2)); m = .9 + f * .22; }
      const su = clamp((.1 - e) / .2, 0, 1); if (su) { const d = clamp((-e - .04) / .42, 0, 1), k = f > .66 ? .4 : 0, z = [160 - 56 * d, 198 - 36 * d, 180 - 20 * d].map((q, i) => q * (1 - k) + [150, 138, 112][i] * k); kar(z, su); m = m * (1 - su) + (.96 + f * .1) * su; }
      else if (e < .32) { kar(f > .56 ? [176, 164, 134] : [126, 108, 76], .85); m = .9 + f * .22; } else kar([98, 130, 58], .6 * (1 - (e - .32) / 1.6));
    }
    const o = p * 4; im.data[o] = c[0] * m; im.data[o + 1] = c[1] * m; im.data[o + 2] = c[2] * m; im.data[o + 3] = 255;
  }
  lx.putImageData(im, 0, 0);
  if (ground) ground.width = ground.height = 0;   // eski zeminin belleğini hemen bırak
  const gen = Math.min(5760, N * TW * 2); ground = mk(gen, gen / 2); const c = ground.getContext('2d'); c.scale(gen / (N * TW * 2), gen / (N * TW * 2)); c.save();   // telefonların tuval sınırı 16 milyon piksel: büyük vadide zemin küçük çizilip büyütülür
  c.translate(N * TW, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.transform(TW / R, TH / R, -TW / R, TH / R, 0, 0); c.drawImage(lo, 0, 0); c.restore(); c.translate(N * TW, 0);
  const r = rng(G.seed + 5);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const t = G.ter[ix(x, y)]; if (t === 3) { waterT.push([x, y]); continue; } if (t === 5) continue;
    const bloom = n2(x + 40, y) > .62 ? ['#d8452e', '#f0c84a', '#f4ead8'][(n1(x, y + 40) * 9 | 0) % 3] : null;
    if (!orn) for (let i = 0; i < 5; i++) {
      const [a, b] = isoF(x + r(), y + r()), q = r();
      if (t === 2) { if (q < .4) { line(c, 'rgba(110,96,74,.35)', 1, a, b, a + 6 + q * 14, b + 2, a + 12 + q * 10, b - 1); } else if (q < .6) { ell(c, '#b9ac8b', a, b, 4, 2.2); ell(c, '#ded3b6', a - 1, b - 1, 3, 1.5); } }
      else if (t === 4) { ell(c, '#c8bd9c', a, b, 5, 2.6); }
      else if (q < .55) { const h = 3 + r() * 5, col = q < .2 ? 'rgba(226,200,120,.75)' : 'rgba(104,108,48,.55)'; line(c, col, 1, a - 2, b, a - 3.5, b - h * .8); line(c, col, 1, a, b, a, b - h); line(c, col, 1, a + 2, b, a + 3.5, b - h * .7); if (bloom && q < .2) { ell(c, 'rgba(60,40,20,.35)', a + .6, b - h + 1, 1.8, 1.4); ell(c, bloom, a, b - h, 1.7, 1.5); } }
      else if (q > .97) { ell(c, '#a89a78', a, b, 3, 1.8); ell(c, '#cfc3a2', a - .7, b - .7, 2, 1.1); }
    }
  }
  // süs bitkileri ve taşlar: yalnız görüntü, yolu kapatmaz
  DEC = []; const dr = rng(G.seed + 77), wet = (x, y) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inb(x + i, y + j) && (G.ter[ix(x + i, y + j)] === 3 || G.ter[ix(x + i, y + j)] === 5)) return true; return false; };
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const t = G.ter[ix(x, y)], a = dr(), px = x + dr(), py = y + dr(), v = dr() * 3 | 0; if (t === 5 && a < .3) DEC.push([px, py, 'cakil', v]); if (t >= 3) continue;
    if (wet(x, y)) { if (a < (G.hv >= 2 ? .3 : .6)) DEC.push([px, py, 'kamis', v]); } else if (t === 2) { if (a < .07) DEC.push([px, py, 'cakil', v]); } else if (n2(x, y) > .55 ? a < .34 : a < .07) DEC.push([px, py, a < .02 ? 'cali' : 'ot', v]); else if (a > .994) DEC.push([px, py, dr() < .5 ? 'kutuk' : 'kafatasi', 0]);
  }
  waterP = new Path2D(); for (const [x, y] of waterT) { let ok = true; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + i, y + j) && G.ter[ix(x + i, y + j)] !== 3) ok = false; if (!ok) continue; const [a, b] = iso(x, y); waterP.moveTo(a, b - .5); waterP.lineTo(a + TW + .5, b + TH); waterP.lineTo(a, b + 2 * TH + .5); waterP.lineTo(a - TW - .5, b + TH); waterP.closePath(); }
  miniC = mk(400, 200); const mx = miniC.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(ground, 0, 0, 400, 200); warpGround();
  fogC = mk(N, N); fogX = fogC.getContext('2d'); fogW = mk(FW, FH); fogWX = fogW.getContext('2d'); fogIm = fogWX.createImageData(FW, FH); fogL = new Uint16Array(FW * FH); fogU = new Float32Array(FW * FH * 2);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const [x, y] = w2t(((i + .5) / FW * 2 - 1) * N * TW, (j + .5) / FH * 2 * N * TH), X = clamp(x - .5, 0, N - 1.001), Y = clamp(y - .5, 0, N - 1.001), k = j * FW + i; fogL[k] = ix(X | 0, Y | 0); fogU[k * 2] = X % 1; fogU[k * 2 + 1] = Y % 1; fogIm.data[k * 4] = 44; fogIm.data[k * 4 + 1] = 22; fogIm.data[k * 4 + 2] = 18; }
}

// ---- görseller ----
const SP = {};
// k: anahtar, w,h: boyut, (ox,oy): dayanak
const winter = () => !!G && G.t > 0 && (dayN() - 1) % 4 === 3;
function spr(k, w, h, ox, oy, fn) {
  const sn = winter() && !/^(ocak|meat|findpinar|agil)/.test(k), K = sn ? k + '*' : k; w += 28; ox += 14;
  if (!SP[K]) SP[K] = gzAl(K);
  if (!SP[K] && !fn) return null; if (!SP[K]) { const c = mk(w * 3, h * 3), x = c.getContext('2d'); x.scale(3, 3); x.translate(ox, oy); fn(x); const f = finish(c, sn), l = mk(w, h), y = l.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(f, 0, 0, w, h); SP[K] = { c: f, l, s: silh(f, w, h), w, h, ox, oy }; } return SP[K];
}
// düşen gölge için siyah silüet
function silh(f, w, h) { const c = mk(w, h), x = c.getContext('2d'); x.drawImage(f, 0, 0, w, h); const im = x.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = d[i + 3] > 150 ? 255 : 0; } x.putImageData(im, 0, 0); return c; }
// her görsele aynı ışık: sol üst kenar aydınlık, sağ alt koyu, hafif doku; kışın üstte kar
function finish(src, snow) {
  const w = src.width, h = src.height, im = src.getContext('2d').getImageData(0, 0, w, h), d = im.data, A = new Uint8Array(w * h), r = rng(w * 7 + h);
  for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3] > 200 ? 1 : 0; const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && A[y * w + x];
  for (let x = 0; x < w; x++) { let top = -99; const deep = 9 + Math.sin(x * .33) * 3 + Math.sin(x * .13) * 3;
    for (let y = 0; y < h; y++) {
      const i = y * w + x; if (!A[i]) continue; if (!on(x, y - 1)) top = y; const o = i * 4; let m = .955 + r() * .09;
      if (!on(x - 3, y - 3)) m *= 1.17; if (!on(x + 3, y + 3)) m *= .74; if (!on(x + 1, y) || !on(x - 1, y) || !on(x, y + 1)) m *= .78;
      for (let j = 0; j < 3; j++) d[o + j] = clamp(d[o + j] * m, 0, 255);
      if (snow && y - top < deep && y < h * .8) { const e = y - top > deep - 3 ? .55 : .93; d[o] += (240 - d[o]) * e; d[o + 1] += (245 - d[o + 1]) * e; d[o + 2] += (250 - d[o + 2]) * e; }
    } }
  const c = mk(w, h); c.getContext('2d').putImageData(im, 0, 0); return c;
}
let far = false;   // uzak görünümde küçük görsel, az ayrıntı
const blit = (c, s, x, y) => c.drawImage(far ? s.l : s.c, x - s.ox, y - s.oy, s.w, s.h);
const shadow = (c, x, y, a, b) => { ell(c, 'rgba(40,20,10,.15)', x + a * .42, y + b * .28, a * 1.1, b * .95, .06); ell(c, 'rgba(40,20,10,.24)', x + a * .18, y + b * .16, a * .95, b); };

function relief(c, k) {   // dikilitaş kabartmaları; 10x10 kutu, merkez 0,0
  const s = '#7a6848'; c.strokeStyle = c.fillStyle = s; c.lineWidth = 1.5; c.lineCap = c.lineJoin = 'round';
  const L = (...p) => line(c, s, 1.5, ...p), E = (x, y, a, b, r) => ell(c, s, x, y, a, b, r);
  ({
    tilki() { E(0, 0, 3.6, 1.6, -.3); E(-3.6, -1.8, 1.5, 1.2); L(-4.4, -2.6, -4.6, -4); L(3, 1, 5, -2.6); L(-2, 1, -2.4, 4); L(2, 1, 2.4, 4); },
    domuz() { E(0, -.4, 4, 2.6); E(-4, .6, 1.6, 1.3); L(-2, 2, -2, 4); L(2, 2, 2, 4); L(-5, 1, -5.6, -.6); },
    turna() { E(.6, 0, 2.6, 1.7, .3); L(-1.4, -.6, -2, -4, -3, -4.6, -5, -4); L(.6, 1.5, .2, 5); L(1.6, 1.5, 2, 5); },
    akbaba() { E(0, 0, 1.8, 2.8); L(-1, -1, -5, -3, -4.6, 1); L(1, -1, 5, -3, 4.6, 1); E(0, -3.6, 1.2, 1.2); L(.6, -3.6, 2.6, -3); E(4.6, 3.4, 1.3, 1.3); },
    yilan() { L(-4, 4, -1.6, 2.4, -3.4, 0, -.6, -1.6, -2, -4); L(1, 4, 3.4, 2.4, 1.4, 0, 4, -1.6, 2.6, -4); },
    akrep() { E(0, .6, 1.8, 2.4); L(0, -2, 1.6, -4, 3.6, -3); L(-1.4, 2.4, -3.6, 3.4, -3, 5); L(1.4, 2.4, 3.6, 3.4, 3, 5); L(-1.6, 0, -4, -.6); L(1.6, 0, 4, -.6); },
    boga() { E(.6, .4, 3.8, 2.4); E(-3.6, -.6, 1.6, 1.8); L(-4, -2, -5.4, -4.4, -3.4, -4.8); L(-1.6, 2, -1.8, 4.6); L(3, 2, 3.2, 4.6); },
    leopar() { E(0, 0, 4, 1.7); E(-4, -1.6, 1.6, 1.5); L(3.6, 0, 5, -3, 3.6, -4.6); L(-2.6, 1, -3.4, 4); L(2.4, 1, 3.4, 4); },
    ceylan() { E(.4, .4, 3, 1.6); L(-2, 0, -3.4, -2.6); L(-3.4, -2.6, -2.4, -5); L(-3.4, -2.6, -4, -5); L(-1.4, 1.6, -2, 5); L(2.4, 1.6, 2.8, 5); },
    orumcek() { E(0, 0, 1.8, 2.2); for (const a of [-1, 1]) for (const b of [-2.6, -.8, 1, 2.8]) L(0, b * .3, a * 3.2, b * 1.1 - .8, a * 4.4, b * 1.3 + 1); },
    ordek() { E(.6, 1, 3.6, 2); E(-3, -1.8, 1.4, 1.3); L(-4, -1.8, -5.4, -1.2); L(3.6, 0, 5, -1.6); },
    koyun() { E(.6, 0, 3.6, 2.5); E(-3.4, -1, 1.5, 1.4); L(-3.4, -2.2, -1.8, -3.4, -1.2, -1.8); L(-1.2, 2, -1.2, 4.6); L(2.4, 2, 2.4, 4.6); },
  })[k]();
}
function tpillar(c, x, y, h, k) {   // T biçimli dikilitaş; taban merkezi x,y
  const w = h * .15, d = h * .09, H = h * .24, ow = h * .3;
  c.save(); c.translate(x, y); poly(c, 'rgba(40,20,10,.28)', -w, 0, w + d, -d * .5, w + d + h * .4, h * .1, w + h * .22, h * .16);
  poly(c, '#a8946a', w, 0, w + d, -d * .6, w + d, -h + H - d * .6, w, -h + H);
  const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#f0e4c4'); g.addColorStop(1, '#d6c59c'); poly(c, g, -w, 0, w, 0, w, -h + H, -w, -h + H);
  poly(c, '#a08a60', ow, -h + H, ow + d, -h + H - d * .6, ow + d, -h - d * .6, ow, -h);
  poly(c, '#f8efd6', -ow, -h, -ow + d, -h - d * .6, ow + d, -h - d * .6, ow, -h);
  poly(c, '#e4d5b0', -ow, -h + H, -ow + h * .02, -h, ow, -h, ow, -h + H); poly(c, '#bca97e', -ow, -h + H, ow, -h + H, ow, -h + H + 1.4, -ow, -h + H + 1.4);
  if (winter()) poly(c, '#f4f8fa', -ow - .6, -h + h * .035, -ow + d, -h - d * .6 - 1.4, ow + d, -h - d * .6 - 1.4, ow + .6, -h + h * .02, ow * .4, -h + h * .05, -ow * .3, -h + h * .03);
  if (h >= 60) {   // ortadaki ikizler: kollar, eller, kemer
    const W = Math.max(1, h * .022); line(c, '#8f7c56', W, -w * .92, -h * .66, -w * .78, -h * .36, -w * .15, -h * .2); line(c, '#8f7c56', W, w * .92, -h * .66, w * .78, -h * .36, w * .15, -h * .2); poly(c, '#b8a57a', -w, -h * .14, w, -h * .14, w, -h * .1, -w, -h * .1); for (let i = -2; i < 3; i++) line(c, '#8f7c56', W * .7, i * w * .36, -h * .135, i * w * .36 + w * .1, -h * .105); poly(c, '#a8946a', -w * .2, -h * .1, w * .2, -h * .1, w * .12, -h * .03, -w * .12, -h * .03);
  }
  if (k) { c.translate(0, -h * .47); const q = h / 38; c.scale(q * .52, q * .72); relief(c, k); }
  c.restore();
}
function stones(c, pts, r, h) { for (const [x, y] of pts) { ell(c, '#8f7d5a', x, y + 1, r, r * .62); ell(c, '#c9b88f', x - .3, y - h, r * .95, r * .6); ell(c, '#e6d8b4', x - r * .25, y - h - r * .15, r * .55, r * .3); } }
function dome(c, w, h, base, dk) {
  shadow(c, 2, 2, w, w * .5); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, base); g.addColorStop(1, dk);
  c.fillStyle = g; c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w * .95, -h * .8, -w * .4, -h, 0, -h); c.bezierCurveTo(w * .4, -h, w * .95, -h * .8, w, 0); c.ellipse(0, 0, w, w * .46, 0, 0, Math.PI); c.fill();
}
// sur ve kulelerin çağa göre örgüsü: a sol yüz, b sağ yüz, u üst, d derz; k sıra yüksekliği, g taş boyu
const ORG = [null, { h: 25, a: '#c99a66', b: '#96683e', u: '#dfb988', d: 'rgba(84,48,22,.45)', k: 5, g: 8 }, { h: 27, a: '#d3b078', b: '#9b7a49', u: '#e8cf9c', d: 'rgba(84,56,26,.45)', k: 6, g: 9 }, { h: 31, a: '#cfc8b4', b: '#918a78', u: '#e8e2d0', d: 'rgba(66,60,48,.5)', k: 8, g: 13 }, { h: 37, a: '#c3c4c0', b: '#80827f', u: '#e2e3de', d: 'rgba(44,46,48,.5)', k: 9, g: 15 }];
function prizma(c, x, y, w, d, h, m) {   // örgülü taş blok: taban merkezi x,y
  poly(c, m.a, x - w, y, x, y + d, x, y + d - h, x - w, y - h); poly(c, m.b, x, y + d, x + w, y, x + w, y - h, x, y + d - h); poly(c, m.u, x - w, y - h, x, y + d - h, x + w, y - h, x, y - d - h);
  for (let i = 1, Y = m.k; Y < h - 1; i++, Y += m.k) { line(c, m.d, 1, x - w, y - Y, x, y + d - Y); line(c, m.d, 1, x, y + d - Y, x + w, y - Y); }
  for (let i = 0, Y = 0; Y < h - 2; i++, Y += m.k) for (let q = m.g * (i % 2 ? .5 : 1); q < w - 1; q += m.g) { const t = Math.min(m.k, h - Y), e = q / w * d; line(c, m.d, 1, x - w + q, y + e - Y, x - w + q, y + e - Y - t); line(c, m.d, 1, x + q, y + d - e - Y, x + q, y + d - e - Y - t); }
}
function mazgal(c, h, w, m, y0, ince) {   // üst kenara diş dizer: önce arka, sonra ön
  const s = ince ? 3.6 : 5, q = w - s, D = { ...m, k: 99, g: 99 }, P = (x, y) => prizma(c, x, y0 + y - h, s, s / 2, 7, D), L = ince ? [[0, -q / 2], [-q / 2, -q / 4], [q / 2, -q / 4], [-q, 0], [q, 0], [-q / 2, q / 4], [q / 2, q / 4], [0, q / 2]] : [[-q * .33, -q * .335], [q * .33, -q * .335], [-q * .72, -q * .14], [q * .72, -q * .14], [-q * .72, q * .14], [q * .72, q * .14], [-q * .33, q * .335], [q * .33, q * .335]];
  for (const [x, y] of L) P(x, y - .5);
}
const at0 = (c, x, y, a, b) => { blob(c, a, x - 4, y + 3, x - 3, y - 8, x + 2, y - 13, x + 5, y - 11, x + 4, y - 3, x + 4, y + 3); blob(c, a, x, y - 13, x + 5, y - 14, x + 10, y - 8, x + 8, y - 5.500, x + 3, y - 8); line(c, b, 2, x - 1, y - 12, x - 4, y - 2); ell(c, '#120a08', x + 5.400, y - 10.500, .8, .8); };
const BS = {
  ocak() { return spr('ocak', 130, 90, 65, 50, c => { ell(c, 'rgba(70,40,22,.35)', 0, 0, 46, 23); ell(c, '#5a4632', 0, 0, 25, 12.5); ell(c, '#33261c', 0, 0, 19, 9); const p = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 - 1.6; p.push([Math.cos(a) * 25, Math.sin(a) * 12.5]); } p.sort((a, b) => a[1] - b[1]); stones(c, p, 5.2, 4); line(c, '#6b4a2c', 5, -12, 3, 9, -6); line(c, '#8a6239', 5, -10, -5, 12, 3); line(c, '#a57c4a', 1.4, -10, -6.4, 11, 1.4); line(c, '#6b4a2c', 6, -52, 6, -34, 14); line(c, '#8a6239', 6, 34, 15, 52, 6); }); },
  kulube(v = 0) { return spr('kulube' + v, 124, 92, 62, 60, c => {
    dome(c, 29, 41, '#cfa862', '#82592a'); const q = rng(4 + v);
    // taş temel
    for (let i = 0; i <= 12; i++) { const a = i / 12 * 3.1416, x = Math.cos(a) * 29, y = Math.sin(a) * 13.4; ell(c, '#83714f', x, y + 1, 4, 3); ell(c, ['#cdbc93', '#bba981', '#dccda6'][i % 3], x - .4, y - 1.6, 3.8, 2.7); }
    // kat kat saz
    for (let k = 0; k < 6; k++) { const w = 28.5 - k * k * .82, y0 = 8 - k * 7.7; for (let i = -19; i < 20; i++) { const u = i / 19.5, x = u * w, y = y0 - 6 - Math.abs(u) * 6; line(c, ['#e6c67e', '#b98a46', '#d2a75e', '#94682f'][q() * 4 | 0], 1.5, x, y + 5 + q() * 3, x * .88 + q() - .5, y - 4 - q() * 3); } if (k && k < 5) { c.strokeStyle = 'rgba(74,44,16,.4)'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(0, y0 - 9, w * .97, 9 - k, 0, .1, 3.04); c.stroke(); } }
    line(c, '#6e4a22', 2, 0, -39, -5, -48); line(c, '#6e4a22', 2, 0, -39, 5, -48); line(c, '#6e4a22', 1.6, -4, -40, 4, -40);
    // kapı ve deri perde
    poly(c, '#5b3c20', -9, 14, -8, -8, 0, -13, 8, -8, 9, 14); poly(c, '#24130c', -6.5, 14, -6, -6, 0, -10, 6, -6, 6.5, 14); poly(c, ['#a8623a', '#8f6a42', '#b98a5a'][v], -6.5, 14, -6, -6, 0, -10, 1, -4, -2, 13); line(c, 'rgba(255,230,190,.5)', 1, -5, -3, -4, 9);
    if (v === 0) { for (const x of [36, 54]) line(c, '#6e4a22', 2, x, 10 - (x - 36) * .3, x, -16 - (x - 36) * .3); line(c, '#6e4a22', 2, 35, -15, 55, -21); poly(c, '#c08a58', 38, -14, 52, -18, 51, 0, 45, 4, 39, 3); poly(c, '#dcae7c', 38, -14, 44, -16, 42, 2, 39, 3); ell(c, '#c97a4e', -37, 8, 5, 6); ell(c, '#5a2a18', -37, 3.6, 3, 1.4); }
    if (v === 1) { for (const [x, y] of [[-46, 6], [-40, 8], [-34, 10], [-43, 2], [-37, 4], [-40, -2]]) { ell(c, '#7a5430', x, y, 3.6, 3.4); ell(c, '#d2a878', x, y, 2.5, 2.3); ell(c, '#8a6239', x, y, 1, .9); } ell(c, '#b5623c', 38, 8, 6, 7); ell(c, '#5a2a18', 38, 3, 3.6, 1.7); line(c, '#f0dcb0', 1, 33, 8, 36, 10, 39, 8, 42, 10); ell(c, '#c97a4e', 48, 11, 4, 4.6); ell(c, '#5a2a18', 48, 8, 2.4, 1.1); }
    if (v === 2) { line(c, '#6e4a22', 2, -52, 8, -48, -16); line(c, '#6e4a22', 2, -34, 13, -37, -12); line(c, '#6e4a22', 1.6, -50, -14, -35, -10); for (let i = 0; i < 4; i++) { poly(c, '#9c3f2c', -47 + i * 3.4, -13 + i, -44.6 + i * 3.4, -12.4 + i, -45 + i * 3.4, -3 + i, -47 + i * 3.4, -4 + i); } ell(c, '#8a6239', 40, 10, 7, 4.6); ell(c, '#c9a060', 40, 7, 7, 3.4); for (const [x, y] of [[37, 6], [41, 5], [43, 7], [39, 8]]) ell(c, '#b3263a', x, y, 1.7, 1.5); }
  }); },
  ambar() { return spr('ambar', 90, 84, 45, 56, c => { shadow(c, 3, 2, 27, 13); const g = c.createLinearGradient(-24, 0, 24, 0); g.addColorStop(0, '#d8bd8c'); g.addColorStop(1, '#96774a'); c.fillStyle = g; c.beginPath(); c.moveTo(-23, -22); c.lineTo(-24, 0); c.ellipse(0, 0, 24, 12, 0, Math.PI, 0, true); c.lineTo(23, -22); c.fill(); poly(c, '#4a2f1a', -6, 11, -6, -8, 6, -8, 6, 11); const r = c.createLinearGradient(-30, 0, 30, 0); r.addColorStop(0, '#d2a552'); r.addColorStop(1, '#8a5e26'); c.fillStyle = r; c.beginPath(); c.moveTo(-31, -20); c.lineTo(0, -50); c.lineTo(31, -20); c.ellipse(0, -20, 31, 11, 0, 0, Math.PI); c.fill(); const q = rng(8); for (let k = 0; k < 4; k++) for (let i = -14; i < 15; i++) { const u = i / 14, f = 1 - k * .24, x = u * 30 * f, y = -50 + (30 + 10 * Math.sqrt(1 - u * u)) * f; line(c, ['rgba(255,226,150,.5)', 'rgba(90,54,18,.5)', 'rgba(196,146,72,.7)'][q() * 3 | 0], 1, x, y, x * .76, y - 8 - q() * 3); } for (const x of [-15, 15]) line(c, 'rgba(90,60,30,.35)', 1, x, -8, x + 3, -1, x + 1, 5); ell(c, '#b5623c', 24, 10, 6, 7); ell(c, '#5a2a18', 24, 5, 3.6, 1.7); ell(c, '#c97a4e', -25, 11, 5, 6); ell(c, '#5a2a18', -25, 7, 3, 1.4); }); },
  avkampi() { return spr('avkampi', 100, 84, 50, 56, c => { shadow(c, 4, 4, 32, 14); poly(c, '#b98a5a', -32, 6, -4, 16, 0, -40); poly(c, '#7c5230', -4, 16, 30, 2, 0, -40); poly(c, '#2f1c10', -20, 10.5, -9, 14, -6, -10); line(c, '#5b3c20', 2, -5, 16, 3, -48); line(c, '#5b3c20', 2, 5, -44, -3, -36); line(c, 'rgba(70,36,14,.5)', 1.2, 6, 9, 3, -22); for (let i = 0; i < 6; i++) { line(c, 'rgba(255,220,170,.35)', 1, -28 + i * 4.6, 5 + i * 1.6, -3 - i * .3, -32 + i * 7); line(c, '#e8d3a4', 1, 1 + i * .2, 8 - i * 7, 4, 7 - i * 7); } ell(c, 'rgba(150,40,28,.8)', 14, -4, 4, 5); line(c, 'rgba(150,40,28,.8)', 1.6, 8, -14, 12, -18, 16, -15); line(c, '#6e4a22', 2, 26, 16, 26, -8); line(c, '#6e4a22', 2, 42, 8, 42, -14); line(c, '#6e4a22', 2, 26, -7, 42, -13); poly(c, '#c49a68', 29, -8, 39, -12, 38, 1, 30, 4); line(c, '#8a6239', 1.6, -38, 14, -30, -20); poly(c, '#eee3c8', -30, -26, -27.6, -19, -32, -20); line(c, '#8a6239', 1.6, -34, 16, -38, -18); poly(c, '#eee3c8', -39, -24, -35.8, -18, -40, -17); }); },
  atolye() { return spr('atolye', 96, 80, 48, 52, c => { shadow(c, 4, 4, 34, 15); poly(c, '#c8b58c', -34, 0, 0, 17, 34, 0, 0, -17); for (const [x, y] of [[0, -14], [-30, 0], [30, 0], [0, 14]]) line(c, '#6b4a2c', 3, x, y, x, y - 28); tpillar(c, -9, 6, 26); poly(c, '#d8b469', -37, -26, 0, -9, 37, -26, 0, -47); poly(c, '#a5782f', -37, -26, 0, -9, 0, -5, -37, -22); poly(c, '#7e5820', 0, -9, 37, -26, 37, -22, 0, -5); for (let i = 1; i < 7; i++) line(c, 'rgba(90,56,18,.35)', 1, -37 + i * 5.3, -26 + i * 2.4, i * 5.3, -47 + i * 3); stones(c, [[14, 10], [20, 6], [9, 13]], 3.4, 2); }); },
  agil() { return spr('agil', 150, 96, 75, 50, c => { poly(c, '#a98d5c', -46, 0, 0, 23, 46, 0, 0, -23); const f = (x0, y0, x1, y1) => { for (let i = 0; i <= 5; i++) { const x = x0 + (x1 - x0) * i / 5, y = y0 + (y1 - y0) * i / 5; line(c, '#6b4a2c', 2.6, x, y, x, y - 13); } line(c, '#9a7040', 2.2, x0, y0 - 10, x1, y1 - 10); line(c, '#83592f', 2.2, x0, y0 - 5, x1, y1 - 5); }; f(-46, 0, 0, -23); f(0, -23, 46, 0); for (const [x, y, d] of [[-14, -4, 1], [10, -7, -1], [18, 4, 1], [-4, 9, -1]]) sheep(c, x, y, d); f(-46, 0, 0, 23); f(0, 23, 46, 0); }); },
  tarla(v) { return spr('tarla' + v, 140, 84, 70, 42, c => { poly(c, '#8b6238', -62, 0, 0, 31, 62, 0, 0, -31); for (let i = 0; i < 8; i++) { const t = (i + .5) / 8; line(c, '#70492a', 2, -62 + 62 * t, 31 * t, 62 * t, -31 + 31 * t); } if (v) for (let j = 0; j < 8; j++) for (let i = 0; i < 13; i++) { const a = (j + .5) / 8, b = (i + .5) / 13, x = (a - b) * 62, y = (a + b - 1) * 31, h = 5 + v * 4 + (i * 7 + j * 3) % 3; line(c, v > 1 ? '#c9962f' : '#8c9a3c', 1.3, x, y, x + 1, y - h); if (v > 1) ell(c, '#efc659', x + 1.4, y - h, 1.5, 3, .3); } }); },
  kule(v) { if (v) return spr('kule' + v, 72, 168, 36, 150, c => {
    const m = ORG[v], h = 60 + v * 7, w = 14 + v * 1.3; shadow(c, 6, 1, w + 5, 10); if (v > 2) prizma(c, 0, 0, w + 4, (w + 4) / 2, 9, m); prizma(c, 0, 0, w, w / 2, h, m);
    poly(c, '#24130c', -w * .5 - 3, w * .25 + 1, -w * .5 - 3, w * .25 - 13, -w * .5 + 3, w * .25 - 10, -w * .5 + 3, w * .25 + 4); for (const y of [.45, .72]) { line(c, '#24130c', 2.4, w * .5, w * .25 - h * y, w * .5, w * .25 - h * y - 8); line(c, '#24130c', 2.4, -w * .5, w * .25 - h * y - 5, -w * .5, w * .25 - h * y - 13); }
    const q = w + 5; c.save(); c.translate(0, -h); prizma(c, 0, 0, q, q / 2, 9, m); c.restore(); const H = h + 9;
    if (v < 3) { if (v > 1) mazgal(c, H, q, m, 0, 1); for (const [x, y] of [[-q + 3, 0], [q - 3, 0], [0, q / 2 - 2]]) line(c, '#5b3c20', 2, x, y - H, x, y - H - 15); poly(c, '#d2a552', -q - 3, -H - 13, 0, -H - 2, 0, -H - 31); poly(c, '#94692f', 0, -H - 2, q + 3, -H - 13, 0, -H - 31); }
    else { mazgal(c, H, q, m, 0, 1); line(c, '#5b3c20', 1.8, 0, -H, 0, -H - 30); poly(c, v > 3 ? '#c4362a' : '#b8482c', 0, -H - 30, 17, -H - 26, 0, -H - 17); if (v > 3) ell(c, '#f0c860', 5, -H - 24.5, 2, 2); }
    poly(c, '#b8482c', w * .3, w * .35 - h * .62, w * .72, w * .14 - h * .62, w * .72, w * .14 - h * .4, w * .5, w * .25 - h * .36, w * .3, w * .35 - h * .4); ell(c, '#f4e2b4', w * .5, w * .25 - h * .52, 1.8, 2);
  }); return spr('kule', 60, 116, 30, 98, c => { shadow(c, 6, 0, 18, 9); poly(c, '#cdb98c', -15, -2, 0, 7, 0, -58, -12, -64); poly(c, '#927b51', 0, 7, 15, -2, 12, -64, 0, -58); for (let i = 0; i < 7; i++) { line(c, 'rgba(90,70,40,.4)', 1, -14.6 + i * .3, -10 - i * 8.6, 0, -2 - i * 8.6); line(c, 'rgba(60,44,24,.4)', 1, 0, -2 - i * 8.6, 14.6 - i * .3, -10 - i * 8.6); } poly(c, '#7a5430', -18, -65, 0, -56, 18, -65, 0, -74); for (const [x, y] of [[-16, -65], [16, -65], [0, -57], [0, -73]]) line(c, '#5b3c20', 2, x, y, x, y - 15); line(c, '#8a6239', 1.8, -17, -70, 0, -61, 17, -70); poly(c, '#24130c', -4, 3, -4, -9, 1, -7, 1, 6); poly(c, '#b8482c', 4, -52, 12, -56, 11, -34, 7.5, -37, 4, -31); ell(c, '#f4e2b4', 8, -46, 1.8, 2); poly(c, '#d2a552', -21, -78, 0, -68, 0, -94); poly(c, '#94692f', 0, -68, 21, -78, 0, -94); }); },
  duvar(v) { if (v) return spr('duvar' + v, 80, 96, 40, 74, c => { shadow(c, 5, 2, 31, 14); const m = ORG[v], h = m.h; prizma(c, 0, -.5, 31, 15.5, h, m); if (v > 1) mazgal(c, h, 31, m, 0); else for (const x of [-22, -12, -4]) line(c, '#5b3c20', 2.6, x, -h + 6 + (x + 31) * .5, x - 2, -h + 7 + (x + 31) * .5); }); return spr('duvar', 76, 60, 38, 38, c => { shadow(c, 4, 2, 30, 14); poly(c, '#cbb88e', -31, -1, 0, 15, 0, -7, -31, -22); poly(c, '#93805a', 0, 15, 31, -1, 31, -22, 0, -7); poly(c, '#e9dcb9', -31, -22, 0, -7, 31, -22, 0, -37); for (const y of [0, 8]) { line(c, 'rgba(94,76,46,.55)', 1, -31, -15 + y, 0, 1 + y); line(c, 'rgba(58,44,24,.5)', 1, 0, 1 + y, 31, -15 + y); } for (const [x, y] of [[-20, -10], [-9, -2], [-15, 1], [-24, -1]]) line(c, 'rgba(94,76,46,.55)', 1, x, y, x, y + 6); for (const [x, y] of [[20, -10], [9, -2], [15, 1], [24, -1]]) line(c, 'rgba(58,44,24,.5)', 1, x, y, x, y + 6); }); },
  kapi(v) { if (v) return spr('kapi' + v, 80, 112, 40, 90, c => {
    const m = ORG[v], h = m.h + 4, P = (x, y) => prizma(c, x, y, 8, 4, h, m); poly(c, '#a08a60', -31, -1, 0, 15, 31, -1, 0, -16); P(0, -12); P(-23, -.5); P(23, -.5);
    for (const s of [-1, 1]) { poly(c, s < 0 ? '#6b4526' : '#4f3119', s * 21, 0, s * 5, 8, s * 5, 8 - h * .72, s * 21, -h * .72); for (const y of [.18, .52]) line(c, ['', '#d08a4a', '#e0b048', '#aab4be', '#c2ccd6'][v], 1.8, s * 21, -h * y, s * 5, 8 - h * y); for (const x of [10, 15]) line(c, 'rgba(20,10,4,.45)', 1, s * x, 5.5 - (x - 10) * .5, s * x, 5.5 - (x - 10) * .5 - h * .7); }
    P(0, 11); c.save(); c.translate(0, -h); prizma(c, 0, -.5, 32, 16, 8, m); c.restore(); if (v > 1) mazgal(c, h + 8, 31, m, 0);
  }); return spr('kapi', 76, 72, 38, 52, c => { poly(c, '#b09a6c', -31, -1, 0, 15, 31, -1, 0, -16); for (const [x, y] of [[0, -14], [-29, 0], [29, 0], [0, 14]]) { line(c, '#5b3c20', 6, x, y, x, y - 30); line(c, '#8a6239', 2, x - 1.4, y, x - 1.4, y - 30); } poly(c, '#a5782f', -32, -29, 0, -14, 32, -29, 0, -45); poly(c, '#7e5820', -32, -29, 0, -14, 32, -29, 32, -25, 0, -10, -32, -25); }); },
  ahir() { return spr('ahir', 130, 112, 65, 74, c => {
    shadow(c, 5, 4, 48, 21); poly(c, '#a98d5c', -47, 0, 0, 23.5, 47, 0, 0, -23.5); poly(c, '#c9b184', -42, -1, -6, 17, -6, -9, -42, -27); poly(c, '#8a734c', -6, 17, 36, -4, 36, -30, -6, -9);
    for (const x of [-42, -24, -6]) line(c, '#5b3c20', 3, x, (x + 42) * .5 - 1, x, (x + 42) * .5 - 28); line(c, '#5b3c20', 3, 36, -4, 36, -31);
    poly(c, '#24130c', 2, 13, 18, 5, 18, -14, 2, -6); poly(c, '#24130c', 21, 3.5, 33, -2.5, 33, -20, 21, -14); at0(c, 10, 6, '#7a4a28', '#2a1810'); at0(c, 28, -3, '#c9a06a', '#f0e2c0'); line(c, '#8a6239', 2.4, 1, 8, 19, -1); line(c, '#8a6239', 2.4, 20, -1.5, 34, -8.500);
    poly(c, '#d8b469', -48, -25, -8, -5, -2, -44, -40, -62); poly(c, '#9a7030', -8, -5, 42, -30, -2, -44); poly(c, '#7e5820', -48, -25, -8, -5, -8, -1, -48, -21); poly(c, '#5f4016', -8, -5, 42, -30, 42, -26, -8, -1);
    const q = rng(21); for (let i = 0; i < 70; i++) { const a = q(), b = q(), x = -48 + a * 40 + b * 7, y = -25 + a * 20 - b * 37; line(c, ['rgba(255,230,150,.5)', 'rgba(90,54,18,.45)', 'rgba(150,104,44,.6)'][q() * 3 | 0], 1.1, x, y, x + 1.4, y - 7); }
    poly(c, '#e0c060', -36, 14, -26, 19, -18, 14, -28, 8); poly(c, '#b98f36', -36, 14, -26, 19, -26, 25, -36, 20); poly(c, '#94702a', -26, 19, -18, 14, -18, 20, -26, 25);
  }); },
  rcadir() { return spr('rcadir', 100, 84, 50, 56, c => { shadow(c, 4, 4, 32, 14); poly(c, '#8e3a2e', -32, 4, 0, 16, 2, -38); poly(c, '#55201c', 0, 16, 32, 2, 2, -38); poly(c, '#1f0e0b', -20, 8.5, -8, 13, -4, -10); line(c, '#3c2616', 2, 0, 16, 5, -47); line(c, '#3c2616', 2, 6, -44, -2, -34); line(c, '#e8d9b4', 1.6, 6, 6, 13, -4, 18, 4, 24, -4); ell(c, '#eadfc4', 40, 6, 4.4, 4); ell(c, '#2a1410', 38.6, 6, 1, 1.2); ell(c, '#2a1410', 41.6, 6, 1, 1.2); line(c, '#3c2616', 2, 40, 18, 40, 10); }); },
};
function sheep(c, x, y, d) { shadow(c, x, y + 1, 7, 3); for (const i of [-3, 3]) line(c, '#4a382a', 1.6, x + i, y, x + i, y - 4); ell(c, '#c9b998', x, y - 6.4, 7, 4.8); ell(c, '#efe5cc', x - .6, y - 7.6, 6, 3.8); ell(c, '#4a382a', x + 7 * d, y - 8, 2.6, 2.2); }
const RING = Array.from({ length: 10 }, (_, i) => { const a = (i + .5) / 10 * 6.283 - 1.57; return [Math.cos(a) * 62, Math.sin(a) * 31]; });
const PORD = [0, 1, 7, 4, 9, 2, 5, 8, 3, 6, 11, 10];   // dikiliş sırası: önce ortadaki ikizler
function pilPos(n) { const p = PORD[n]; return p < 2 ? [p ? 17 : -17, p ? 3 : -3, 64] : [...RING[p - 2], 40]; }
const pilSpr = (h, k) => spr('pil' + h + k, h * 1.3, h * 1.3, h * .5, h * 1.15, c => tpillar(c, 0, 0, h, k));
// gömülü çember: dikilitaşların başı topraktan görünen yayvan tepe. Gömüldüğünde yavaşça yükselir
function drawHoyuk(c, h, X, Y) {
  const p = clamp((G.t - h.t0) / 4, 0, 1), e = calm ? 1 : 1 - (1 - p) * (1 - p);
  const s = spr('hoyuk' + G.site + h.n, 320, 200, 160, 116, c => {
    const q = rng(41 + h.n), g = SITES[G.site].g, R = (a, k, o = 1) => `rgba(${a.map(v => clamp(v * k, 0, 255) | 0)},${o})`, W = 132, H = 62;
    ell(c, 'rgba(40,22,10,.10)', 5, 7, W + 14, H + 9); ell(c, 'rgba(40,22,10,.16)', 5, 6, W + 5, H + 4);
    const yol = () => { c.beginPath(); c.moveTo(-W, 4); c.bezierCurveTo(-W + 6, -16, -92, -48, -52, -64); c.bezierCurveTo(-26, -75, 26, -76, 54, -64); c.bezierCurveTo(94, -47, W - 6, -14, W, 4); c.bezierCurveTo(W - 6, 38, 74, H, 0, H); c.bezierCurveTo(-74, H, -W + 6, 38, -W, 4); c.closePath(); };
    yol(); const t = c.createLinearGradient(-90, -80, 80, 66); t.addColorStop(0, R(g[0], 1.16)); t.addColorStop(.5, R(g[0], .94)); t.addColorStop(1, R(g[1], .66)); c.fillStyle = t; c.fill(); c.save(); yol(); c.clip();
    for (let i = 0; i < 260; i++) { const a = q() * 6.283, r = Math.sqrt(q()), x = Math.cos(a) * r * W, y = Math.sin(a) * r * 66 - 4; ell(c, q() < .5 ? R(g[0], 1.24, .22) : R(g[1], .6, .2), x, y, 4 + q() * 9, 1.6 + q() * 3); }
    for (let i = 0; i < 7; i++) { c.strokeStyle = R(g[1], .55, .16); c.lineWidth = 2; c.beginPath(); c.ellipse(0, 6 - i * 9, W - i * 15, 58 - i * 7, 0, .1, 3.04); c.stroke(); }
    for (let i = 0; i < 210; i++) { const a = q() * 6.283, r = Math.sqrt(q()), x = Math.cos(a) * r * W * .97, y = Math.sin(a) * r * 64 - 4, b = 3 + q() * 5, m = q(); line(c, m < .4 ? R(g[0], 1.3, .8) : m < .75 ? R(g[1], 1.02, .9) : R(g[1], .7, .8), 1, x, y, x + (q() - .5) * 4, y - b); }
    for (let i = 0; i < 26; i++) { const a = q() * 6.283, r = .35 + q() * .6, x = Math.cos(a) * r * W, y = Math.sin(a) * r * 60 - 2, z = 1.6 + q() * 3.4; ell(c, 'rgba(40,24,12,.35)', x + 1, y + 1, z * 1.2, z * .7); ell(c, '#b5a27a', x, y, z, z * .72); ell(c, '#dccda4', x - z * .25, y - z * .22, z * .6, z * .36); }
    c.restore();
    const n = clamp(h.n >> 1, 4, 6), T = [[0, -44, 1.25], [-27, -34, 1.05], [28, -36, 1.1], [-56, -16, .9], [58, -14, .95], [4, -10, .85]].slice(0, n).sort((a, b) => a[1] - b[1]);   // T başlı taşların topraktan çıkan uçları
    for (const [x, y, k] of T) { ell(c, 'rgba(40,22,10,.4)', x + 7 * k, y + 2, 15 * k, 4.5 * k); poly(c, '#8f7c58', x + 5 * k, y - 11 * k, x + 8 * k, y - 13 * k, x + 8 * k, y - 1, x + 5 * k, y + 1); poly(c, '#c9b88f', x - 5 * k, y - 11 * k, x + 5 * k, y - 11 * k, x + 5 * k, y + 1, x - 5 * k, y + 1);
      poly(c, '#d9c99d', x - 12 * k, y - 20 * k, x + 11 * k, y - 21 * k, x + 11 * k, y - 11 * k, x - 12 * k, y - 10 * k); poly(c, '#efe2bd', x - 12 * k, y - 20 * k, x - 9 * k, y - 23 * k, x + 14 * k, y - 24 * k, x + 11 * k, y - 21 * k); poly(c, '#97845e', x + 11 * k, y - 21 * k, x + 14 * k, y - 24 * k, x + 14 * k, y - 14 * k, x + 11 * k, y - 11 * k);
      ell(c, R(g[0], .92), x, y + 1.5, 11 * k, 3.4 * k); for (let i = 0; i < 5; i++) line(c, R(g[1], 1.05), 1.2, x - 8 * k + i * 4 * k, y + 2, x - 9 * k + i * 4.4 * k, y - 4); }
  });
  if (e >= 1) return blit(c, s, X, Y); c.save(); c.translate(X, Y + 20 * (1 - e)); c.scale(.8 + .2 * e, Math.max(.05, e)); blit(c, s, 0, 0); c.restore();
}
function drawTemple(c, X, Y, done, tot) {
  if (gzVar('tapwall')) return gzTapinak(c, X, Y, tot);
  const x = 0, y = 0; c.save(); c.translate(X, Y); c.scale(1.5, 1.5);
  const wall = spr('tapwall', 200, 124, 100, 66, c => {
    ell(c, 'rgba(40,20,10,.25)', 6, 5, 88, 45); ell(c, '#a9946a', 0, 2, 87, 43); ell(c, '#c9b587', 0, 0, 84, 41); const q = rng(12), ring = (R, r2, n, h, sz) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283; if (a > 1.32 && a < 1.82) continue; p.push([Math.cos(a) * R, Math.sin(a) * r2, h + q() * 2, sz * (.85 + q() * .3)]); } p.sort((a, b) => a[1] - b[1]); for (const [x, y, h, z] of p) { ell(c, '#8a7853', x, y + 1, z, z * .62); poly(c, '#a5936a', x - z, y, x + z, y, x + z * .95, y - h, x - z * .95, y - h); poly(c, '#c4b286', x - z, y, x, y + z * .3, x, y - h, x - z * .95, y - h); ell(c, '#e4d6b0', x, y - h, z * .95, z * .52); } };
    ring(80, 38.5, 50, 5, 5.6); ell(c, '#8f7c56', 0, 1, 71, 34.500); ell(c, '#dccda4', 0, 2.500, 69, 33);
    for (let i = 0; i < 90; i++) { const a = q() * 6.283, e = Math.sqrt(q()), X = Math.cos(a) * e * 66, Y = 2.5 + Math.sin(a) * e * 31; ell(c, q() < .5 ? 'rgba(255,246,216,.45)' : 'rgba(150,128,86,.3)', X, Y, 3 + q() * 4, 1.6 + q() * 1.6); }
    c.strokeStyle = 'rgba(130,108,70,.4)'; c.lineWidth = 1; for (const e of [.45, .78]) { c.beginPath(); c.ellipse(0, 2.5, 69 * e, 33 * e, 0, 0, 7); c.stroke(); } poly(c, '#b7a478', -9, 32, 9, 32, 13, 44, -13, 44); for (const y of [35, 39]) line(c, '#8f7c56', 1, -10, y, 10, y);
    ell(c, '#c2ae80', 0, 3, 31, 12); ell(c, '#efe2bd', 0, 1.500, 30, 11.500);
  });
  blit(c, wall, x, y); const ps = tot.slice(0, 12).map((k, i) => [...pilPos(i), k]).sort((a, b) => a[1] - b[1]);
  for (const [a, b, h, k] of ps) blit(c, pilSpr(h, k), x + a, y + b);
  c.restore();
}
const FS = {   // keşif yerleri
  magara: c => { shadow(c, 4, 2, 32, 13); c.fillStyle = '#9c8a66'; c.beginPath(); c.moveTo(-34, 4); c.bezierCurveTo(-34, -30, -10, -42, 6, -36); c.bezierCurveTo(30, -34, 36, -10, 34, 4); c.ellipse(0, 4, 34, 11, 0, 0, Math.PI); c.fill(); c.fillStyle = '#d8c9a2'; c.beginPath(); c.moveTo(-32, 0); c.bezierCurveTo(-30, -28, -10, -40, 4, -35); c.bezierCurveTo(-8, -26, -16, -14, -17, 6); c.fill(); c.fillStyle = '#1c0f0c'; c.beginPath(); c.moveTo(-12, 13); c.bezierCurveTo(-13, -14, 13, -18, 15, 12); c.fill(); },
  mezar: c => { shadow(c, 3, 2, 24, 10); stones(c, [[-18, -4], [0, -9], [18, -4], [-20, 4], [20, 4], [-10, 10], [10, 10]], 5, 3); for (const [x, y] of [[-7, -1], [7, -1], [0, 5]]) { ell(c, '#f4ead0', x, y - 4, 5, 4.6); ell(c, '#2a1410', x - 1.8, y - 4, 1.2, 1.3); ell(c, '#2a1410', x + 1.8, y - 4, 1.2, 1.3); } },
  terk: c => { shadow(c, 3, 2, 28, 11); poly(c, '#8a6a48', -26, 4, 2, 12, -8, -16); poly(c, '#5a3f28', 2, 12, 16, 2, -8, -16); line(c, '#5b3c20', 2, -10, 8, -5, -26); line(c, '#5b3c20', 2, 8, 10, 26, -12); ell(c, '#33261c', 22, 8, 8, 4); stones(c, [[15, 8], [22, 4], [29, 8], [22, 12]], 2.6, 2); },
  pinar: c => { ell(c, '#b8a988', 0, 0, 30, 15); ell(c, '#3f9a9c', 0, 0, 23, 11); ell(c, '#8fdcd2', -4, -2, 13, 5); stones(c, [[-24, -4], [-12, -11], [8, -12], [23, -5], [25, 5], [-22, 8]], 5, 3); },
  obsidyen: c => { shadow(c, 3, 2, 26, 11); for (const [x, y, h] of [[-14, 0, 22], [0, 4, 34], [13, 1, 24], [-4, -4, 26]]) { poly(c, '#141218', x, y, x + 9, y - 4, x + 3, y - h); poly(c, '#3a3547', x - 8, y - 3, x, y, x + 3, y - h, x - 2, y - h * .8); line(c, '#b7a8e0', 1.2, x - 1, y - h * .8, x, y - 4); } },
  resim: c => { shadow(c, 4, 2, 30, 12); poly(c, '#9c8a66', 14, 8, 30, -2, 26, -36, 12, -34); poly(c, '#e0d0a8', -28, 2, 14, 8, 12, -34, -22, -40); c.save(); c.translate(-6, -16); c.scale(2.2, 2.2); relief(c, 'boga'); c.restore(); for (const [x, y] of [[-20, -31], [4, -28]]) ell(c, '#b8402c', x, y, 2.6, 3); },
};
const DS = {
  ot: (c, v) => { const q = rng(v + 3); for (let i = 0; i < 17; i++) { const x = q() * 18 - 9, y = q() * 5 - 2, h = 6 + q() * 9, k = (q() - .5) * 8; c.strokeStyle = ['#6d7434', '#93913f', '#b9a653', '#565f2c'][q() * 4 | 0]; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * .6, x + k, y - h); c.stroke(); } if (v === 1) for (const [x, y] of [[-6, -10], [2, -13], [7, -8]]) { ell(c, '#d8452e', x, y, 2, 1.7); ell(c, '#2a1410', x, y, .7, .6); } if (v === 2) for (const [x, y] of [[-5, -11], [3, -9], [8, -12]]) { ell(c, '#f3e9d6', x, y, 1.8, 1.5); ell(c, '#e0a83a', x, y, .7, .6); } },
  kamis: (c, v) => { const q = rng(v + 9); for (let i = 0; i < 15; i++) { const x = q() * 22 - 11, y = q() * 6 - 3, h = 14 + q() * 14, k = (q() - .5) * 7; c.strokeStyle = ['#5f7038', '#7f8a44', '#4d5c30'][q() * 3 | 0]; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * .6, x + k, y - h); c.stroke(); if (i % 4 === 0) ell(c, '#7a4a26', x + k * .9, y - h * .93, 1.5, 3.8, k * .04); } },
  cakil: (c, v) => { shadow(c, 0, 0, 8, 3); for (const [x, y, R] of [[[-4, -1, 4.6], [4, 1, 3.4]], [[0, -1, 5.4], [-7, 1, 2.4]], [[3, -1, 4.4], [-3, 1, 3], [8, 2, 2]]][v]) { ell(c, '#8f8266', x, y, R, R * .66); ell(c, '#cfc4a4', x - R * .15, y - R * .22, R * .78, R * .42); } },
  cali: (c, v) => { const q = rng(v + 31); for (let i = 0; i < 34; i++) { const a = q() * 6.283, e = Math.sqrt(q()) * 9; ell(c, ['#6b7038', '#8d8b4a', '#53592c'][q() * 3 | 0], Math.cos(a) * e, -6 + Math.sin(a) * e * .6, 2, 1.3, q() * 3); } },
  kutuk: c => { shadow(c, 0, 1, 18, 5); line(c, '#5a3f28', 7, -15, -1, 13, -7); line(c, '#8a6844', 2.4, -14, -3, 11, -9); line(c, '#5a3f28', 3, 2, -6, 6, -15); ell(c, '#c9a878', 14, -7, 2.6, 3.6); ell(c, '#8a6844', 14, -7, 1.2, 1.8); },
  kafatasi: c => { shadow(c, 0, 0, 9, 3); line(c, '#cbb88f', 2.4, -3, -7, -9, -9, -11, -14); line(c, '#cbb88f', 2.4, 3, -7, 9, -9, 11, -14); poly(c, '#efe5cc', -4, -9, 4, -9, 3, -2, 1.6, 1, -1.6, 1, -3, -2); ell(c, '#3a2418', -2, -5.500, 1, 1.3); ell(c, '#3a2418', 2, -5.500, 1, 1.3); },
};
const decSpr = (k, v) => spr('d' + k + v, 40, 44, 20, 34, c => { const s = k === 'ot' || k === 'cali' ? .8 : 1; c.scale(s, s); DS[k](c, v); });
const findSpr = k => spr('find' + k, 90, 80, 45, 52, FS[k]);
const LEAF = [['#4b5a28', '#6f7f36', '#94a04c'], ['#4b5a28', '#6f7f36', '#94a04c'], ['#7a4a1e', '#b8702a', '#e0a040'], ['#5f6a58', '#a9b3a6', '#f2f5f2']];
const NS = {
  tree(v) { if (v > 2) return spr('ardic' + v, 60, 92, 30, 78, c => {   // ardıç: koyu, her mevsim yeşil
      const r = rng(v * 9), s = v > 3 ? 1.1 : .9; shadow(c, 3, 1, 15 * s, 7 * s); c.scale(s, s); line(c, '#4e3520', 4.5, 0, 1, 0, -14); for (let k = 0; k < 7; k++) { const y = -9 - k * 8, w = 15 - k * 1.9; for (let i = 0; i < 26; i++) { const u = r() * 2 - 1, x = u * w, Y = y - r() * 9 + Math.abs(u) * 4; ell(c, -x * .06 + r() > .75 ? '#7d8f52' : -x * .06 + r() > .25 ? '#53683a' : '#37482a', x, Y, 2.6, 1.7, u * .7); } } });
    const se = (dayN() - 1) % 4, F = LEAF[se]; return spr('tree' + v + (se < 2 ? 0 : se), 70, 84, 35, 70, c => { const s = [1, .86, 1.12][v]; shadow(c, 4, 1, 20 * s, 9 * s); c.scale(s, s); poly(c, '#5a3c22', -4.500, 1, -2.4, -8, -2, -18, 2, -18, 1.8, -7, 4.500, 1, 0, 2.4); line(c, '#5a3c22', 3, -1, -14, -10, -27); line(c, '#5a3c22', 3, 0, -14, 9, -28); line(c, '#94704a', 1.2, -2.4, -1, -1.4, -9, -1.2, -16); const r = rng(91 + v * 17), P = [];
    for (const [x, y, R] of [[[-11, -28, 10], [10, -29, 11], [0, -39, 12], [-2, -26, 10]], [[-8, -26, 10], [9, -30, 10], [-1, -36, 12], [3, -25, 9]], [[-13, -30, 10], [11, -27, 11], [-4, -41, 10], [6, -38, 11], [0, -27, 11]]][v]) { ell(c, F[0], x + 1, y + 2, R, R * .82); for (let i = 0; i < 30; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * R; P.push([x + Math.cos(a) * q, y + Math.sin(a) * q * .82]); } }
    P.sort((a, b) => b[1] - a[1]); for (const [x, y] of P) { const l = -x * .035 - (y + 31) * .07 + r() * .7 - .35; ell(c, l > .45 ? F[2] : l > -.35 ? F[1] : F[0], x, y, 2.3 + r() * 1.3, 1.6 + r() * .8, r() * 3); } if (se < 2) for (const [x, y] of [[-12, -24], [4, -26], [10, -33], [-3, -40], [-6, -31]]) ell(c, '#d98a5a', x, y, 1.6, 1.4); }); },
  bush(v) { return spr('bush' + v, 48, 40, 24, 28, c => { shadow(c, 2, 1, 14, 6); for (const [x, y, r] of [[-7, -5, 8], [7, -5, 8], [0, -10, 9]]) { ell(c, '#46552a', x + 1, y + 1.4, r, r * .78); const q = rng(x * 3 + 50); for (let i = 0; i < 26; i++) { const a = q() * 6.283, e = Math.sqrt(q()) * r * .92, X = Math.cos(a) * e, Y = Math.sin(a) * e * .76; ell(c, -X - Y * 1.4 + q() * 5 > 3 ? '#a3b050' : -X - Y > -4 ? '#7b8a3c' : '#5a6a30', x + X, y + Y, 2, 1.3, q() * 3); } } if (v) for (const [x, y] of [[-9, -6], [-3, -11], [3, -5], [8, -8], [0, -15], [-6, -2], [10, -3], [5, -12]]) { ell(c, '#b3263a', x, y, 2, 1.9); ell(c, '#f08a86', x - .5, y - .6, .7, .6); } }); },
  wheat(v) { return spr('wheat' + v, 48, 36, 24, 26, c => { for (let i = 0; i < 13; i++) { const x = (i * 7.3 % 22) - 11, y = (i * 5.1 % 9) - 4, h = 9 + i * 3 % 6, k = (i % 3 - 1) * 2; line(c, '#b48a34', 1.1, x, y, x + k, y - h); if (v) ell(c, '#ecc25c', x + k, y - h - 1, 1.4, 3, k * .12); } }); },
  stone(v) { return spr('stone' + v, 66, 52, 33, 36, c => { const s = [.72, .9, 1.08][v]; c.scale(s, s); shadow(c, 4, 2, 24, 11); poly(c, '#a8987a', 2, 11, 25, -1, 21, -18, 4, -10); poly(c, '#d5c8a6', -26, 0, 2, 11, 4, -10, -19, -17); poly(c, '#f4ead0', -19, -17, 4, -10, 21, -18, 0, -27); line(c, '#8a7a5a', 1, -10, 5, -7, -12); line(c, '#8a7a5a', 1, 12, 5, 13, -12); poly(c, '#c5b792', 12, 15, 24, 10, 24, 4, 13, 7); poly(c, '#ece0c0', 13, 7, 24, 4, 18, 1, 8, 4); }); },
  flint(v) { return spr('flint' + v, 60, 46, 30, 32, c => { const s = v ? 1 : .75; c.scale(s, s); shadow(c, 3, 1, 20, 9); ell(c, '#cbbd98', 0, 0, 20, 9); for (const [x, y, h] of [[-9, 0, 14], [1, 3, 20], [10, 0, 12], [-2, -4, 12]]) { poly(c, '#2b2a31', x, y, x + 7, y - 3, x + 3, y - h); poly(c, '#565766', x - 6, y - 2, x, y, x + 3, y - h, x - 2, y - h * .8); line(c, '#a9adc0', .9, x - 1, y - h * .8, x, y - 3); } }); },
  meat() { return spr('meat', 40, 30, 20, 20, c => { shadow(c, 1, 1, 12, 5); ell(c, '#8f3b2a', 0, -4, 11, 6); ell(c, '#c4624a', -2, -6, 7, 3.4); for (const x of [-4, 0, 4]) line(c, '#f0e2c8', 1.6, x, -8, x + 1.6, -1); line(c, '#f0e2c8', 2.4, 9, -4, 15, -8); }); },
};
const nodeSpr = (n, i) => { const f = n.a / n.m; return n.t === 'tree' ? NS.tree(i * 7 % 11 > 8 ? 3 + i % 2 : i * 7 % 3) : n.t === 'bush' ? NS.bush(f > .3 ? 1 : 0) : n.t === 'wheat' ? NS.wheat(f > .3 ? 1 : 0) : n.t === 'stone' ? NS.stone(f > .6 ? 2 : f > .25 ? 1 : 0) : n.t === 'flint' ? NS.flint(f > .4 ? 1 : 0) : n.t === 'elma' ? NS.elma(f > .15 ? 1 : 0) : n.t === 'balik' ? NS.balik() : NS.meat(); };

// ---- birimler ----
const SKIN = ['#b57a4c', '#9c643c', '#c68c5c'], HIDE = { insan: '#a9713a', mizrak: '#b8482c', okcu: '#4f7a5a', saman: '#ece0c4', savasci: '#c9743a', rmizrak: '#3d3a5c', rokcu: '#5a4a78', reis: '#231d3a', ryikici: '#4a2530', demir: '#5a6470', atli: '#a8452e', atokcu: '#4f7a5a', zirhli: '#6a7480', ratli: '#3d3a5c', lejyoner: '#a8322a', arbaletci: '#7a5a3a', sovalye: '#8a94a0', tufekli: '#a8322a', piyade: '#5c5a3c', asker: '#6a6a4c' };
const iri = k => U[k].at || U[k].ar;   // atlı ya da araç
const DON = [['#8a5530', '#2a1810'], ['#5c3a24', '#1c100a'], ['#c09058', '#f0e0bc'], ['#3e302a', '#17100d'], ['#b8aa98', '#6a5e52']];   // at donları: gövde, yele
// yumuşak gövde: noktalardan geçen kapalı eğri
function blob(c, f, ...p) { const n = p.length / 2, X = i => p[(i % n) * 2], Y = i => p[(i % n) * 2 + 1]; c.fillStyle = f; c.beginPath(); c.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let i = 1; i <= n; i++) c.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); c.fill(); }
const UF = new Map(), FRN = 8;
const yukR = u => u.ml || (u.cr === 'food' ? 'meyve' : u.cr);   // sırttaki yük
const alet = u => u.st !== 'gather' ? '' : u.ml === 'balik' ? 'b' : u.cr === 'su' || u.ml === 'un' || u.ml === 'ekmek' || u.ml === 'sarap' || u.ml === 'elma' || u.ml === 'meyve' ? 'e' : u.cr === 'food' ? 'f' : '';   // elindeki: zıpkın, boş el, orak, balta
// klan savaşı: yapılar klanın renginde, birimin ayağında renkli halka
const isikli = b => (dost(b.team, BEN) || G.exp[ix(b.x, b.y)]) && bLight(b), gorur = k => dost(k.t, BEN) || G.exp[ix(k.x, k.y)];
// Yapının kendi rengi kalır; klan rengi çatıda ya da duvarda, yapının çizgisini izleyen ince bir kuşaktır.
// [kalınlık, sol x, y, orta x, y, sağ x, y] kırık çizgi; [kalınlık, 'y', x, y, rx, ry, başı, sonu] öne bakan yay
const SERIT = {
  ev0: [[6, 'y', 0, -32, 29, 10]], ev1: [[6, 'y', 0, -30, 36, 16, -.3, 3.44]], ev2: [[5, -49, -27, 0, -2, 49, -27]], ev3: [[4, -53, -26, 0, 0, 53, -26], [4, -20, -53, 16, -35, 51, -52]], ev4: [[7, -48, -57, 1, -33, 48, -57]],
  cati: [[8, 'y', 0, -78, 55, 25, -.3, 3.44]], ambar: [[6, 'y', 0, -41, 32, 15, -.3, 3.44]], silahlik: [[6, -43, -40, 1, -19, 44, -39]], atolye: [[6, -41, -38, 1, -18, 40, -38]], sirahane: [[6, -41, -34, 1, -13, 41, -33]],
  avkampi: [[6, 'y', 0, -26, 14, 5]], degirmen: [[5, -46, -25, 0, -2, 46, -24]], firin: [[5, 'y', 1, -20, 21.5, 8]], ahir: [[6, -52, -53, -8, -31, 38, -9]], agil: [[5, 20, -29, 38, -20, 58, -10]], stok: [[5, -90, -5, 0, 39, 90, -5]],
  tapwall: [[7, 'y', 0, -13, 130, 60, 0, 1.29], [7, 'y', 0, -13, 130, 60, 1.85, 3.14]],
  duvar0: [[4, -36, -14, 0, 4, 36, -14]], duvar1: [[4, -36, -21, 0, -3, 36, -21]], duvar2: [[4, -36, -20, 0, -2, 36, -20]], duvar3: [[4, -36, -23, 0, -5, 36, -23]], duvar4: [[4, -36, -23, 0, -5, 36, -23]],
  kapi0: [[4, -33, -34, 1, -17, 34, -34]], kapi1: [[4, -36, -35, 0, -17, 36, -35]], kapi2: [[4, -36, -37, 0, -19, 36, -37]], kapi3: [[4, -36, -42, 0, -24, 36, -42]], kapi4: [[4, -36, -42, 0, -24, 36, -42]],
  kule0: [[5, -27, -89, 0, -77, 28, -90]], kule1: [[5, -29, -94, 0, -80, 29, -94]], kule2: [[5, -30, -101, 0, -86, 29, -101]], kule3: [[5, -36, -76, 0, -58, 36, -76]], kule4: [[5, -36, -76, 0, -58, 36, -76]],
  // Klasik çağ ve sonrası: araclar/gorsel/donem.py yazar
  okul4: [[6, -35.8, -42.3, 31.4, -8.7, 71, -28.6]], ev5: [[4, -52.5, -26.1, 1.3, 0.8, 52.5, -24.8]], duvar5: [[4, -33.3, -20.7, 2.2, -3, 33.3, -18.5]], kapi5: [[4, -32.6, -39.2, 1.6, -22.1, 32.6, -37.6]],
  kule5: [[5, -27.8, -65, 2.2, -50, 27.8, -62.8]], okul5: [[6, -65.9, -47.9, 9.6, -10.1, 69.8, -40.2]], dokum5: [[6, -28.2, -47, 42.2, -11.8, 74.2, -27.8]], ahir5: [[6, -35.8, -44.1, 39.7, -6.4, 75.5, -24.3]],
  degirmen5: [[5, -35.8, -24.2, 2.6, -5, 39.7, -23.6]], firin5: [[5, -35.8, -22.9, 5.1, -2.5, 43.5, -21.7]], sirahane5: [[5, -35.2, -25.3, 7, -4.2, 44.2, -22.8]], ambar5: [[5, -41.6, -28.2, 3.2, -5.8, 44.2, -26.3]],
  avkampi5: [[5, -25.6, -31.5, 19.2, -9.1, 48.6, -23.9]], atolye5: [[5, -30.7, -28.7, 12.8, -7, 47.4, -24.3]], silahlik5: [[5, -28.2, -24.2, 11.5, -4.4, 47.4, -22.3]], ev6: [[4, -51.2, -23, 1.3, 3.3, 51.2, -21.7]],
  duvar6: [[4, -33.3, -22.7, 2.2, -4.9, 33.3, -20.4]], kapi6: [[4, -32.6, -45.5, 1.6, -28.4, 32.6, -43.9]], kule6: [[5, 'y', 0, -63.9, 23.5, 11.5, -0.2, 3.3]], okul6: [[6, -61.1, -30.4, 10.6, 5.5, 71.4, -24.9]],
  dokum6: [[6, -28.2, -47, 42.2, -11.8, 74.2, -27.8]], ahir6: [[6, -35.8, -44.1, 39.7, -6.4, 75.5, -24.3]], degirmen6: [[5, 'y', 1.6, -32.9, 24, 12, -0.2, 3.3]], firin6: [[5, -35.8, -22.9, 5.1, -2.5, 43.5, -21.7]],
  sirahane6: [[5, -35.2, -25.3, 7, -4.2, 44.2, -22.8]], ambar6: [[5, -41.6, -23.5, 3.2, -1.1, 44.2, -21.6]], avkampi6: [[5, -25.6, -35.5, 19.2, -13.1, 48.6, -27.8]], atolye6: [[5, -30.7, -28.7, 12.8, -7, 47.4, -24.3]],
  silahlik6: [[5, -28.2, -24.2, 11.5, -4.4, 47.4, -22.3]], ev7: [[4, -51.8, -23.4, 1.3, 3.2, 51.8, -22.1]], duvar7: [[4, -33.3, -21.5, 2.2, -3.7, 33.3, -19.3]], kapi7: [[4, -32.6, -36.1, 1.6, -19, 32.6, -34.5]],
  kule7: [[5, -28.5, -32.9, 1.6, -17.9, 28.5, -31.3]], okul7: [[6, -62.1, -32.2, 12.2, 4.9, 74.9, -26.5]], dokum7: [[6, -33.3, -48.3, 27.5, -17.9, 63.4, -35.9]], ahir7: [[6, -35.8, -44.1, 39.7, -6.4, 75.5, -24.3]],
  degirmen7: [[5, 'y', 1.6, -32.9, 24, 12, -0.2, 3.3]], firin7: [[5, -35.8, -22.9, 5.1, -2.5, 43.5, -21.7]], sirahane7: [[5, -35.2, -25.3, 7, -4.2, 44.2, -22.8]], ambar7: [[5, -41.6, -22, 3.2, 0.4, 44.2, -20.1]],
  avkampi7: [[5, -26.2, -26.4, 19.8, -3.3, 49.3, -18.1]], atolye7: [[5, -30.7, -28.7, 12.8, -7, 47.4, -24.3]], silahlik7: [[5, -28.2, -24.2, 11.5, -4.4, 47.4, -22.3]], ev8: [[4, -46.7, -23.1, 0.6, 0.6, 46.7, -22.4]],
  duvar8: [[4, -31, -17.6, 0, -2.1, 31, -17.6]], kapi8: [[4, -31, -38.4, 0, -22.9, 31, -38.4]], kule8: [[5, -23.4, -49.1, 0.3, -37.3, 23.4, -48.8]], okul8: [[6, -42.2, -36.9, 30.7, -0.4, 70.4, -20.3]],
  dokum8: [[6, -42.9, -47.3, 32.6, -9.5, 77.4, -31.9]], ahir8: [[6, -35.8, -44.1, 39.7, -6.4, 75.5, -24.3]], degirmen8: [[5, -35.8, -25, 2.6, -5.8, 39.7, -24.4]], firin8: [[5, -35.8, -22.9, 5.1, -2.5, 43.5, -21.7]],
  sirahane8: [[5, -35.2, -25.3, 7, -4.2, 44.2, -22.8]], ambar8: [[5, -41.6, -30.6, 3.2, -8.2, 44.2, -28.7]], avkampi8: [[5, -26.2, -28.1, 19.8, -5.1, 49.3, -19.8]], atolye8: [[5, -30.7, -31.9, 12.8, -10.1, 47.4, -27.4]],
  silahlik8: [[5, -28.2, -28.1, 11.5, -8.3, 47.4, -26.2]], ev9: [[4, -48, -19.9, 0.6, 4.4, 48, -19.3]], duvar9: [[4, -31, -19.6, 0, -4.1, 31, -19.6]], kapi9: [[4, -31, -37.6, 0, -22.1, 31, -37.6]],
  kule9: [[5, -25.6, -36.4, 0, -23.6, 25.6, -36.4]], okul9: [[6, -40.3, -37.3, 33.9, -0.2, 72.3, -19.4]], dokum9: [[6, -42.9, -46.5, 32.6, -8.7, 77.4, -31.1]], ahir9: [[6, -35.8, -44.1, 39.7, -6.4, 75.5, -24.3]],
  degirmen9: [[5, -35.8, -26.6, 2.6, -7.4, 39.7, -25.9]], firin9: [[5, -35.8, -25.3, 5.1, -4.8, 43.5, -24]], sirahane9: [[5, -35.2, -28.5, 7, -7.3, 44.2, -25.9]], ambar9: [[5, -48.6, -15.8, -26.2, -4.6, -7.7, -13.9]],
  avkampi9: [[5, -26.9, -27.1, 20.5, -3.4, 49.9, -18.1]], atolye9: [[5, -30.7, -31.9, 12.8, -10.1, 47.4, -27.4]], silahlik9: [[5, -28.2, -28.1, 11.5, -8.3, 47.4, -26.2]], ev10: [[4, -47, -18.7, 1, 5.3, 47, -17.7]],
  duvar10: [[4, -31, -16.5, 0, -0.9, 31, -16.5]], kapi10: [[4, -31, -40.8, 0, -25.2, 31, -40.8]], kule10: [[5, -20.8, -26, 0.3, -15.5, 20.8, -25.7]], okul10: [[6, -35.2, -33.8, 35.2, 1.4, 71, -16.5]],
  dokum10: [[6, -42.9, -49.6, 32.6, -11.9, 77.4, -34.3]], ahir10: [[6, -35.8, -44.1, 39.7, -6.4, 75.5, -24.3]], degirmen10: [[5, -35.8, -24.2, 2.6, -5, 39.7, -23.6]], firin10: [[5, -35.8, -25.3, 5.1, -4.8, 43.5, -24]],
  sirahane10: [[5, -35.2, -28.5, 7, -7.3, 44.2, -25.9]], ambar10: [[5, -48.6, -15.8, -26.2, -4.6, -7.7, -13.9]], avkampi10: [[5, -26.9, -27.5, 20.5, -3.8, 49.9, -18.5]], atolye10: [[5, -30.7, -31.9, 12.8, -10.1, 47.4, -27.4]],
  silahlik10: [[5, -28.2, -28.1, 11.5, -8.3, 47.4, -26.2]],
};
const KBOYA = new WeakMap(); let KT = -1;   // KT: o an çizilen yapının klanı
const seritAd = k => k === 'kulube' ? 'ev' + Math.min(4, evK(gOf(KT).age)) : B[k].kad ? k + Math.min(4, kad(gOf(KT).age)) : k === 'okul' || k === 'dokum' ? 'okul4' : k;   // çağ görselinin kendi kuşağı s.sa ile gelir
function klanSpr(s, t, ad) {
  if (s) ad = s.sa || ad; const S = SERIT[ad]; if (!G.kl || !klan(t) || !s || !S) return s; let m = KBOYA.get(s); if (!m) KBOYA.set(s, m = {}); if (m[t]) return m[t];
  const kn = t === 8 ? [66, 44, 32] : [246, 232, 200], R = [1, 3, 5].map(i => parseInt(RENK[t][0].slice(i, i + 2), 16)), bez = ad.startsWith('kule'), boya = c => {
    const o = mk(c.width, c.height), x = o.getContext('2d'), q = mk(c.width, c.height), y = q.getContext('2d'), z = c.width / s.w; x.drawImage(c, 0, 0); y.scale(z, z); y.translate(s.ox, s.oy);
    const yol = (L, h) => { y.lineWidth = h; y.beginPath(); if (L[1] === 'y') y.ellipse(L[2], L[3], L[4], L[5], 0, L[6] || 0, L[7] || Math.PI); else { y.moveTo(L[1], L[2]); y.lineTo(L[3], L[4]); y.lineTo(L[5], L[6]); } y.stroke(); };
    for (const L of S) { y.strokeStyle = '#00f'; yol(L, L[0] + 1.6); y.strokeStyle = '#f00'; yol(L, L[0]); }   // kırmızı: kuşak, mavi: açık renk kenarı
    const im = x.getImageData(0, 0, o.width, o.height), d = im.data, e = y.getImageData(0, 0, o.width, o.height).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 120) continue; const kz = bez && d[i] > 70 && d[i] > d[i + 1] * 2.1 && d[i] > d[i + 2] * 2, k = kz ? 1 : e[i + 3] / 255; if (k < .02) continue; const ic = kz ? 1 : e[i] / Math.max(1, e[i] + e[i + 2]), v = kz ? d[i] / 170 : .26 + (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 205;
      for (let j = 0; j < 3; j++) d[i + j] += (Math.min(255, (R[j] * ic + kn[j] * (1 - ic)) * v) - d[i + j]) * k * .94;
    }
    x.putImageData(im, 0, 0); return o; };
  return m[t] = { ...s, c: boya(s.c), l: boya(s.l) };
}
function halkaCiz(c, u, x, y) { const at = iri(u.k), r = RENK[u.team][0], a = U[u.k].ar ? 23 : at ? 17 : 10, b = U[u.k].ar ? 11 : at ? 8 : 4.8; c.globalAlpha = .34; ell(c, r, x, y, a, b); c.globalAlpha = 1; c.strokeStyle = r; c.lineWidth = far ? 2.4 : 1.7; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.stroke(); }
function drawUnit(c, u, t) {
  const [x, y] = iso(...at(u)), s = unitSpr(u, t), nef = s.g && !calm && !u.mv && !u.act ? 1 + Math.sin(t * 1.9 + u.id * 1.7) * .008 : 1; shadow(c, x, y, iri(u.k) ? 15 : u.team === 2 || u.k === 'kopek' ? 10 : 7, iri(u.k) ? 5 : 3.4);
  if (G.kl && klan(u.team)) halkaCiz(c, u, x, y);
  c.save(); c.translate(x, y); c.scale(u.f, nef); c.drawImage(far ? s.l : s.c, -s.ox, -s.oy, s.w, s.h); c.restore();
}
const UMAX = matchMedia('(pointer:coarse)').matches ? 420 : 700;
function unitSpr(u, t) {
  const g = gzBirim(u, t); if (g) return g; if (GZB[u.k]) return unitSpr({ ...u, k: GZB[u.k][1] }, t);
  const two = 6.2832, ph = (v, o) => Math.floor(((v + o) % two) / two * FRN), a = u.mv ? ph(t * 11, u.id) : -1, b = u.act ? ph(t * 9, u.id) : -1, man = !!HIDE[u.k], dt = u.sw ? G.t - u.sw : 9, atk = !man ? dt < .25 ? 1 : 0 : dt >= 0 && dt < .42 ? 1 + (dt / .14 | 0) : 0, su = u.k === 'insan' && u.cr === 'su', work = u.st === 'gather' || u.st === 'build' ? 1 : u.st === 'attack' ? 2 : 0;
  if (man && (!u.dt || t - u.dt > .12)) { u.dt = t; yonBul(u); }   // arkası dönük mü
  const n = man && !far && !calm && a < 0 && b < 0 ? Math.floor((t * .9 + u.id * .37) % 1 * 4) : -1, B = man && work === 2 && u.k !== 'insan' && b >= 0 ? 0 : b, is = u.act ? work : 0;
  const K = [u.k, man ? u.id % 6 : 0, a, B, atk, n, u.team, man ? is + (u.bk ? 'k' : '') : '', u.k === 'insan' ? (work === 1 ? alet(u) : '') + (u.ca > 1 || su ? yukR(u) : '') : ''].join();
  let s = UF.get(K); if (s) { s.t = t; return s; }
  if (UF.size > UMAX) { const L = [...UF].sort((p, q) => p[1].t - q[1].t); for (let i = 0; i < L.length / 3; i++) UF.delete(L[i][0]); }   // en uzun süredir görünmeyenler gider
  const at = U[u.k].at, k = man && !at ? 4 : 3, [w, h, ox, oy] = man && !at ? [64, 62, 27, 55] : [84, 82, 38, 73], m = mk(w * k, h * k), x = m.getContext('2d'); x.scale(k, k); x.translate(ox, oy); const wv = i => i < 0 ? 0 : Math.sin((i + .5) / FRN * two);
  if (at || !man) paintUnit(x, u, wv(a), wv(b), atk ? 1 : 0, work);
  if (man) { if (at) x.translate(-1.5, -9 - Math.abs(wv(a)) * .8); insanCiz(x, u, { a: at ? -1 : a, F: FRN, b: B, n, atk, is, ark: u.bk && !at, bin: at, yem: u.st === 'gather' ? alet(u) : '', s: .94 * ({ reis: 1.26, savasci: 1.05, demir: 1.07, ryikici: 1.14 }[u.k] || 1) }); }
  const f = finish(m, false), o = mk(w * k, h * k), q = o.getContext('2d'), z = man ? 1.9 : 2; for (let i = 0; i < 8; i++) q.drawImage(f, Math.cos(i * .7854) * z, Math.sin(i * .7854) * z); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(38,16,10,.86)'; q.fillRect(0, 0, w * k, h * k); q.globalCompositeOperation = 'source-over'; q.drawImage(f, 0, 0);
  const l = mk(w, h), y = l.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(o, 0, 0, w, h); s = { c: o, l, s: silh(o, w, h), w, h, ox, oy, t }; UF.set(K, s); return s;
}
// ekranda yukarı giden ya da yukarıdaki hedefe vuran kişi arkadan görünür
function yonBul(u) {
  let dx = 0, dy = 0; const g = u.act && u.tg && G.by && G.by.get(u.tg);
  if (g) { const r = rectOf(g); dx = (r[0] + r[2]) / 2 - u.x; dy = (r[1] + r[3]) / 2 - u.y; } else if (u.act && u.g && u.g.n !== undefined) { dx = u.g.n % N + .5 - u.x; dy = (u.g.n / N | 0) + .5 - u.y; } else if (u.act && u.g && u.g.s !== undefined) { dx = u.g.s % N + .5 - u.x; dy = (u.g.s / N | 0) + .5 - u.y; } else if (u.mv && u.px !== undefined) { dx = u.x - u.px; dy = u.y - u.py; }
  gzYon(u, dx, dy); const e = dx + dy; if (Math.hypot(dx, dy) > .004) u.bk = e < -.35 * Math.abs(dx - dy) ? 1 : 0;
}
function paintUnit(c, u, wk, sw, atk, work) {
  const legs = (col, w, L, h) => { for (const [x, s] of L) { const k = wk * 3.4 * s; line(c, col, w, x, -h, x + k * .3 - .6, -h * .5, x + k, 0); } };
  const bin = U[u.k].at;
  if (bin) {   // at: gövde, boyun, baş, yele, kuyruk; zırhlıda örtü
    const [a, b] = DON[u.id % 6 % 5], kd = 'rgba(0,0,0,.22)', B4 = (col, x, s, y) => { const k = wk * 5 * s; c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + k * .2 + 1, -7); c.lineTo(x + k, -1); c.stroke(); line(c, '#1c120e', 3, x + k, -.8, x + k + 1.4, -.6); };
    B4(b === '#f0e0bc' ? '#94683a' : b, -9, -1, -13); B4(b === '#f0e0bc' ? '#94683a' : b, 8, 1, -13); c.strokeStyle = b; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-14, -18); c.quadraticCurveTo(-20, -16 + wk, -19, -6 + wk * 2); c.stroke();
    blob(c, a, -15, -17, -11, -22, -3, -20.500, 6, -21.500, 12, -20, 13, -13, 6, -10, -5, -10.500, -13, -11); blob(c, kd, -13, -12.500, -4, -12.500, 6, -12.500, 12, -14, 6, -10, -5, -10.500); B4(a, -11, 1, -13); B4(a, 10, -1, -13);
    blob(c, a, 7, -14, 7, -22, 12, -30, 17, -32, 17, -26, 14, -17, 12, -13); blob(c, a, 13, -33, 18, -33.500, 25, -26, 24, -22.500, 20, -23, 15, -27); poly(c, a, 14, -32, 14, -37, 17, -33); line(c, b, 3, 13, -33, 9, -27, 7, -21); line(c, b, 1.8, 16, -34, 18.500, -30); ell(c, '#120a08', 18.600, -29.300, .9, 1); ell(c, kd, 23.800, -24.600, 1, .8);
    if (u.k === 'yilki') return; // koşum takımı
    const ort = u.k === 'zirhli' ? '#8d98a3' : u.team ? '#4a2530' : '#c4483a'; if (u.k === 'zirhli') { poly(c, ort, -14, -20, 12, -20, 13, -8, 6, -6, -3, -7, -14, -7); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) ell(c, j % 2 ? '#6d7883' : '#c6d0d9', -12 + i * 3.300 + j % 2 * 1.5, -17.500 + j * 3.600, 1.300, 1.500); blob(c, '#aab4be', 15, -32, 19, -32, 23, -26, 19, -26); } else { poly(c, ort, -7, -21, 5, -21, 6, -12, -8, -12); line(c, '#f0dcb0', 1.200, -7.500, -13.500, 5.700, -13.500); }
    line(c, '#3a2416', 1.200, 22, -25, 14, -23, 5, -25);
  }
  if (u.k === 'kurt' || u.k === 'kopek') {
    const K = u.k === 'kurt', a = K ? '#5f5952' : '#b0763e', b = K ? '#8f877c' : '#dba768', l = K ? '#cfc7b8' : '#f3dcb4', X = atk * 3;
    legs(K ? '#48433d' : '#8f5d2e', 2.1, [[-5, -1], [6, 1]], 7); legs(a, 2.4, [[-7, 1], [4, -1]], 7); blob(c, a, -10, -11, -4, -13, 4, -14, 9, -13, 9, -7, 3, -5, -4, -7, -9, -6); blob(c, b, -8, -11.500, 0, -13.500, 7, -13, 4, -10, -4, -9.500); blob(c, l, 3, -8, 8, -9, 8, -6, 4, -5.500);
    if (K) blob(c, a, -9, -11, -14, -9 + wk, -17, -4 + wk, -13, -5, -9, -8); else { c.strokeStyle = a; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-9, -11); c.quadraticCurveTo(-14, -13, -12, -18 + wk); c.stroke(); }
    blob(c, a, 6 + X, -16, 11 + X, -17, 14 + X, -14, 12 + X, -11, 7 + X, -11); blob(c, l, 11 + X, -13.500, 16 + X, -12.500, 15 + X, -10.800, 11 + X, -10.800); ell(c, '#1c120e', 15.800 + X, -12.300, .9, .8); poly(c, a, 7 + X, -15.500, 7.500 + X, -20, 10 + X, -16); poly(c, b, 9.500 + X, -16, 10.800 + X, -19.500, 12 + X, -15.500); ell(c, K ? '#ffd84a' : '#24140c', 11.500 + X, -14.200, .9, .9);
  } else if (u.k === 'ceylan') {
    legs('#94602f', 1.5, [[-4, -1], [5, 1]], 9); legs('#b57d42', 1.7, [[-6, 1], [3, -1]], 9); blob(c, '#c48c4e', -9, -12, -3, -15, 5, -14.500, 8, -12, 5, -8, -3, -8.500, -8, -8); blob(c, '#f6ead0', -6, -9.500, 2, -9.800, 5, -8.300, -2, -7.300); line(c, '#7a4a22', 1.2, -5, -10.400, 4, -10.800); poly(c, '#f6ead0', -9.500, -12, -11, -8.500, -8, -9);
    blob(c, '#c48c4e', 4, -14, 7, -20, 10, -20.500, 9, -14, 7, -11); blob(c, '#c48c4e', 7, -21, 11, -22, 15, -19, 13, -17.500, 8, -18); line(c, '#f6ead0', 1, 10, -19.400, 13, -18.400); ell(c, '#1c120e', 14.300, -18.600, .8, .7); ell(c, '#1c120e', 10.400, -20, .8, .9); poly(c, '#a56f38', 7, -20.500, 3.500, -22.500, 6, -18.800); c.strokeStyle = '#3a2818'; c.lineWidth = 1.4; for (const [a, b] of [[7.6, -4], [9.8, 1.6]]) { c.beginPath(); c.moveTo(a, -21.500); c.bezierCurveTo(a + b, -25, a + b * 1.3, -28, a + b * .5, -31.500); c.stroke(); }
  } else if (u.k === 'okuz') {
    legs('#1f1410', 3.2, [[-7, -1], [9, 1]], 10); legs('#33211a', 3.600, [[-10, 1], [6, -1]], 10); blob(c, '#46301f', -16, -15, -8, -22, 2, -25, 10, -23, 15, -15, 10, -7, 0, -6, -12, -7); blob(c, '#6d4d35', -13, -17, -4, -22, 5, -24, 9, -21, 2, -17, -8, -15); for (let i = 0; i < 9; i++) line(c, '#2c1b12', 1.200, 1 + i * 1.300, -9, 0 + i * 1.400, -5.500 + i % 2); line(c, '#33211a', 1.6, -15, -15, -18, -6 + wk); ell(c, '#1f1410', -18, -5 + wk, 1.500, 2.4);
    blob(c, '#33211a', 10, -20, 17, -20, 21, -13, 19, -8, 14, -10, 10, -14); blob(c, '#8d745e', 18, -12, 22, -11.500, 21, -8, 18, -8); ell(c, '#120a08', 21, -10.500, .8, .8); ell(c, '#f0b040', 16.500, -15.500, 1, 1); c.strokeStyle = '#efe3c6'; c.lineWidth = 2.6; for (const [a, b] of [[12, -3], [17, 3]]) { c.beginPath(); c.moveTo(a, -19); c.bezierCurveTo(a + b, -22, a + b * 2.4, -25, a + b * 1.500 + 2, -29); c.stroke(); } poly(c, '#33211a', 10, -17, 6, -16, 10, -13.500);
  }
}
// ---- insanlar ----
// Eklemli gövde: kalça, diz, omuz ve dirsek ayrı hesaplanır. Önden ve arkadan görünüş, yürüyüş, çalışma ve vuruş kareleri vardır.
const TON = {}; const ton = (h, m) => TON[h + m] || (TON[h + m] = '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(h.slice(i, i + 2), 16) * m), 0, 255).toString(16).padStart(2, '0')).join(''));
function seg(c, f, x1, y1, r1, x2, y2, r2) { const a = Math.atan2(y2 - y1, x2 - x1), n = -Math.sin(a), m = Math.cos(a); c.fillStyle = f; c.beginPath(); c.moveTo(x1 + n * r1, y1 + m * r1); c.lineTo(x2 + n * r2, y2 + m * r2); c.arc(x2, y2, r2, a + 1.5708, a - 1.5708, true); c.lineTo(x1 - n * r1, y1 - m * r1); c.arc(x1, y1, r1, a - 1.5708, a - 4.7124, true); c.fill(); }
// iki parçalı uzuv; yön dizin ya da dirseğin büküldüğü taraf
function uzuv(c, f, x1, y1, x2, y2, L, r1, r2, r3, yon, alt) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.min(L, Math.hypot(dx, dy)) || .1, h = Math.sqrt(Math.max(0, L * L / 4 - d * d / 4)), x = (x1 + x2) / 2 + dy / d * h * yon, y = (y1 + y2) / 2 - dx / d * h * yon, k = ton(f, .74), g = alt || f;
  seg(c, k, x1, y1, r1, x, y, r2); seg(c, ton(g, .74), x, y, r2, x2, y2, r3); seg(c, f, x1 - r1 * .22, y1 - .1, r1 * .74, x - r2 * .2, y, r2 * .74); seg(c, g, x - r2 * .2, y, r2 * .74, x2 - r3 * .2, y2, r3 * .74);
  line(c, 'rgba(255,238,208,.3)', r2 * .42, x1 - r1 * .42, y1, x - r2 * .42, y); return [x, y];
}
function mizrakCiz(c, x, y, a, geri, ileri, uc) {   // x,y: el
  const s = Math.sin(a), k = Math.cos(a), P = (d, e) => [x + k * d - s * e, y + s * d + k * e]; line(c, '#4a2c16', 1.5, ...P(-geri, 0), ...P(ileri, 0)); line(c, '#94683a', .8, ...P(-geri, -.25), ...P(ileri, -.25));
  line(c, '#e0c89a', 1.7, ...P(ileri - 1.4, 0), ...P(ileri - .2, 0)); poly(c, uc, ...P(ileri - .4, -1.4), ...P(ileri + 1.6, -1.9), ...P(ileri + 6, 0), ...P(ileri + 1.6, 1.9), ...P(ileri - .4, 1.4)); poly(c, 'rgba(255,255,255,.45)', ...P(ileri + .2, -1), ...P(ileri + 1.7, -1.4), ...P(ileri + 5.4, 0), ...P(ileri + .2, 0));
}
function kalkan(c, x, y, tur, arka) {
  if (tur === 'deri') { ell(c, '#4a2a18', x, y, 4.7, 6.2); ell(c, arka ? '#8a5c34' : '#d9b07e', x - .2, y - .2, 4.1, 5.6); if (arka) { line(c, '#4a2a18', 1, x - 3, y - 3, x + 3, y + 3); return; } blob(c, '#7a3f24', x - 3.4, y - 3, x - .4, y - 5, x + .6, y - 2.4, x - 1.6, y - .4); blob(c, '#7a3f24', x + .6, y + .6, x + 3, y - .4, x + 2.4, y + 3.4, x, y + 3.6); ell(c, 'rgba(255,240,210,.4)', x - 1.8, y - 3.2, 1.3, 1.5); for (let i = 0; i < 8; i++) ell(c, '#4a2a18', x + Math.cos(i * .785) * 3.7, y + Math.sin(i * .785) * 5.1, .32, .32); }
  else { const [k, a, b] = tur === 'demir' ? ['#4d5661', '#b23a28', '#dfe6ec'] : ['#7a3f1c', '#d9823e', '#f6bd7c']; ell(c, k, x, y, 5, 5.9); ell(c, arka ? '#7a5430' : a, x - .1, y - .1, 4.2, 5); if (arka) { line(c, '#3a2416', 1, x - 3, y, x + 3, y); return; } if (tur === 'demir') { poly(c, '#e9dcc0', x - .7, y - 4.8, x + .7, y - 4.8, x + .7, y + 4.8, x - .7, y + 4.8); poly(c, '#e9dcc0', x - 4, y - .7, x + 4, y - .7, x + 4, y + .7, x - 4, y + .7); } else { c.strokeStyle = '#a6561f'; c.lineWidth = .6; c.beginPath(); c.ellipse(x, y, 2.9, 3.6, 0, 0, 7); c.stroke(); } ell(c, k, x, y, 1.7, 2); ell(c, b, x - .3, y - .4, 1.1, 1.3); ell(c, 'rgba(255,255,255,.35)', x - 2, y - 2.9, 1.2, 1.1); }
}
function insanCiz(c, u, o) {
  const v = u.id % 6, sk = SKIN[u.id % 3], hd = u.k === 'insan' ? ['#8a4a30', '#c9aa78', '#6c6f48', '#94553a', '#b98f56', '#59666a'][v] : HIDE[u.k], T1 = u.team === 1, W = o.a >= 0 ? (o.a + .5) / o.F * 6.2832 : 0, yur = o.a >= 0, ark = o.ark, bin = o.bin, ka = k => u.k === k;
  const kadin = v % 2 === 1 && /^(insan|okcu|saman|rokcu)$/.test(u.k), zirh = ka('demir') || ka('zirhli'), bakir = ka('savasci') || ka('reis'), sac = ka('saman') ? '#8d8378' : ['#2c1c14', '#3a2316', '#1d1310', '#59351c', '#2c1c14', '#6b4424'][v];
  c.scale(o.s, o.s);
  const nef = o.n >= 0 ? Math.sin(o.n / 4 * 6.2832) * .28 : 0, bob = yur ? -Math.abs(Math.sin(W)) * .9 : nef * .5, eg = yur && !bin ? .9 : 0, hy = -13.2 + (yur ? bob * .6 : 0), oy = -23 + bob, kum = kadin ? 3.3 : zirh || ka('ryikici') ? 4.7 : 4.1;
  const uz = [0, 1, .65, .25][o.atk], is = o.b >= 0 ? Math.sin((o.b + .5) / 8 * 6.2832) : 0, q = (is + 1) / 2, sav = o.is === 2;
  // bacaklar
  const bez = zirh ? '#4a3a30' : bakir ? '#6b4630' : T1 ? '#4a3040' : sk, bacak = (hx, f) => { let x = hx * 1.25, y = -.9; if (yur) { x = Math.cos(W + f) * 4.6; y -= Math.max(0, Math.sin(W + f)) * 2.6; } else if (o.b >= 0 || o.atk) x = hx * 2; uzuv(c, bez, hx, hy, x, y - .8, 12.6, 2, 1.55, 1.05, 1, zirh ? '#8a96a2' : bez); seg(c, '#3e2616', x - .3, y - .1, 1.15, x + 2, y + .2, .85); line(c, '#8a5c36', .7, x - .9, y - 2, x + 1, y - 2.2); line(c, '#8a5c36', .6, x - .8, y - 3.2, x + .9, y - 3.4); };
  if (bin) { uzuv(c, bez, .4, hy, 2.4, hy + 11, 13, 2.1, 1.6, 1.1, 1.1, zirh ? '#8a96a2' : bez); seg(c, '#3e2616', 2.2, hy + 11.6, 1.2, 4.8, hy + 12, .9); }
  const ox = eg, bx = ox + (kadin ? .1 : .3), sX = -kum + ox + .5, gX = kum + ox - .5, by = oy - 5.3;   // sol omuz, sağ omuz, baş
  // sırttakiler (önden bakınca gövdenin arkasında kalır)
  const pel = T1 ? '#3a2434' : ka('saman') ? '#6a5a4c' : bakir ? '#a03a26' : zirh ? '#8e2c20' : ka('okcu') || ka('atokcu') ? '#3f5e46' : ka('mizrak') || ka('atli') ? '#7a5232' : null, dal = Math.sin(W * 2 + 1) * (yur ? 1.2 : .2) + (yur ? 1.6 : 0);
  const pelerin = () => { if (!pel) return; const g = c.createLinearGradient(-6, 0, 6, 0); g.addColorStop(0, ton(pel, 1.18)); g.addColorStop(1, ton(pel, .66)); c.fillStyle = g; c.beginPath(); c.moveTo(sX - .3, oy - 1); c.quadraticCurveTo(sX - 2.4 - dal * .5, oy + 8, sX - 1.6 - dal, -6.5 + bob); c.quadraticCurveTo(-1 - dal * .5, -4.6 + bob, gX - (ark ? -.6 : 2) - dal * .4, -6.6 + bob); c.quadraticCurveTo(gX + .8, oy + 7, gX + .2, oy - 1); c.fill(); for (const i of [-2, .6, 2.6]) line(c, 'rgba(0,0,0,.2)', .5, i + ox, oy + 3, i - .6 - dal * .7, -7.4 + bob); if (ka('saman') || T1) for (let i = 0; i < 7; i++) line(c, ton(pel, 1.4), .7, -5 + i * 1.5 - dal * .8, -7 + bob, -5.2 + i * 1.5 - dal * .8, -5.4 + bob); };
  const okluk = () => { if (!/okcu/.test(u.k)) return; seg(c, '#4e2f18', -4.4 + ox, oy - 1.6, 1.7, -1.4 + ox, oy + 8, 1.4); seg(c, '#8a5a30', -4.7 + ox, oy - 1.4, 1, -1.8 + ox, oy + 7.6, .8); for (const [i, r] of [[-6, '#f4ead0'], [-4.6, '#c4483a'], [-3.3, '#f4ead0']]) { line(c, '#c9a56a', .5, i + 1 + ox, oy - 1.6, i + ox, oy - 5); line(c, r, 1.1, i + .2 + ox, oy - 3.8, i - .2 + ox, oy - 5.4); } };
  const sepet = () => { if (!(ka('insan') && (u.ca > 1 || u.cr === 'su'))) return; const ne = yukR(u); if (ne === 'su' || ne === 'sarap') { const X = -5 + ox, Y = oy + 4; ell(c, '#6b3018', X, Y, 4.4, 5.8); ell(c, '#b5623c', X - .3, Y - .3, 3.8, 5.2); ell(c, '#5a2a18', X, Y - 5, 2.6, 1.3); if (u.ca > 1) ell(c, ne === 'su' ? '#7cc4d8' : '#e0a040', X, Y - 5, 1.9, .9); line(c, '#f0dcb0', .7, X - 3.4, Y, X, Y + 1.2, X + 3.4, Y); return; } const r = { meyve: '#b3263a', elma: '#d8392e', tahil: '#e2b850', un: '#fbf4e2', ekmek: '#cf934a', et: '#a8452e', balik: '#7fa3a8', wood: '#8a6038', stone: '#eadfc4', flint: '#4a4a58', mizrak: '#94683a', ok: '#d9b87c' }[ne] || '#c4483a', x = -5.2 + ox, y = oy + 4; if (u.cr === 'wood') for (let i = 0; i < 4; i++) { line(c, '#4a2c16', 2, x - 2 + i, y - 6 + i * .4, x - 1.2 + i * .9, y + 1); line(c, '#9a7044', 1.1, x - 2.2 + i, y - 6 + i * .4, x - 1.4 + i * .9, y + .6); } else for (const [a, b] of [[-1.8, -3.6], [.4, -4.3], [2, -3.4], [-.4, -5.2]]) { ell(c, ton(r, .7), x + a, y + b, 1.5, 1.4); ell(c, r, x + a - .2, y + b - .2, 1.1, 1); } poly(c, '#7a5228', x - 3.6, y - 3, x + 3.4, y - 3, x + 2.5, y + 4.4, x - 2.6, y + 4.4); poly(c, '#b98a4c', x - 3.6, y - 3, x + .6, y - 3, x + .3, y + 4.4, x - 2.6, y + 4.4); for (let i = 0; i < 3; i++) line(c, 'rgba(60,34,12,.5)', .5, x - 3.3 + i * .3, y - .8 + i * 1.8, x + 3 - i * .2, y - .8 + i * 1.8); line(c, '#e2bd7c', 1, x - 3.6, y - 3, x + 3.4, y - 3); };
  if (!ark) { pelerin(); okluk(); sepet(); }
  // kollar: elin yeri işe göre değişir
  let ex, ey, sil = null, x2 = sX - .9 + (yur ? Math.cos(W) * 2.6 : -.3), y2 = oy + 8.6 + nef; const L = 9.4;
  if (/okcu/.test(u.k)) { const ger = sav ? (o.atk === 1 ? 0 : o.atk ? .35 : .9) : 0; ex = gX + (sav ? 8 : 4.6); ey = oy + (sav ? .6 : 5.6); if (sav) { x2 = ex - 2.5 - ger * 6.4; y2 = ey; } sil = () => { const r = sav ? 7.8 : 7.2, e = sav ? 0 : .3; c.save(); c.translate(ex, ey); c.rotate(e); c.strokeStyle = '#4a2c16'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-2.6, -r); c.quadraticCurveTo(2.6, -r * .6, .4, 0); c.quadraticCurveTo(2.6, r * .6, -2.6, r); c.stroke(); c.strokeStyle = '#b07a42'; c.lineWidth = .8; c.stroke(); const g = sav ? -2.5 - ger * 6.4 : -2.6; line(c, '#f2e8d2', .45, -2.6, -r, g, 0, -2.6, r); if (sav && ger > .5) { line(c, '#d9b87c', .7, g, 0, 3.6, 0); poly(c, '#3a3a46', 3.4, -1, 6, 0, 3.4, 1); } c.restore(); }; }
  else if (ka('insan')) {
    if (o.is === 1 || sav) { const a = -1.5 + q * 1.9; ex = gX + Math.cos(a) * 6.8; ey = oy + 1 + Math.sin(a) * 6.6; x2 = ex - 3.2; y2 = ey + 2.6; sil = () => { const t = -2.1 + q * 2.1, k = Math.cos(t), s = Math.sin(t), P = (d, e) => [ex + k * d - s * e, ey + s * d + k * e]; if (o.yem === 'e') return; if (o.yem === 'b') { mizrakCiz(c, ex, ey, .5 + q * .35, 9, 9, '#e8dcc0'); return; } if (o.yem) { line(c, '#4a2c16', 1.7, ...P(-1.5, 0), ...P(2, 0)); c.strokeStyle = '#5a5a66'; c.lineWidth = 1.5; c.beginPath(); c.arc(...P(4.6, .4), 3.2, t + 2.6, t + 6); c.stroke(); c.strokeStyle = '#d9dcea'; c.lineWidth = .5; c.stroke(); } else { line(c, '#4a2c16', 1.8, ...P(-3.6, 0), ...P(7, 0)); line(c, '#a5743e', 1, ...P(-3.6, -.2), ...P(7, -.2)); if (!sav) { poly(c, '#5a5a66', ...P(4.6, -1.2), ...P(8, -1.4), ...P(8.8, 4.6), ...P(4.2, 4)); poly(c, '#b9bcc9', ...P(4.4, 2.8), ...P(8.5, 3), ...P(8.8, 4.6), ...P(4.2, 4)); line(c, '#e0c89a', .8, ...P(5, -1), ...P(7.4, 1)); } } }; }
    else { ex = gX + 1 - (yur ? Math.cos(W) * 2.6 : 0); ey = oy + 8.6 + nef; }
  } else if (ka('saman')) { ex = gX + 3.4; ey = oy + 3.6; sil = () => { line(c, '#4a2c16', 1.6, ex + .4, 0, ex, oy - 8); line(c, '#9a7044', .8, ex + .2, 0, ex - .2, oy - 8); ell(c, '#eee3c8', ex, oy - 9.4, 1.9, 2.1); ell(c, '#2a1410', ex + .5, oy - 9.6, .5, .6); ell(c, '#ff9a3c', ex, oy - 12.6, 1.6, 2.2); ell(c, '#fff0b0', ex, oy - 12.2, .8, 1.2); line(c, '#c4483a', .8, ex, oy - 6, ex + 2.4, oy - 3); line(c, '#f4ead0', .8, ex, oy - 6.4, ex + 1.4, oy - 2.4); }; }
  else if (ka('demir')) { ex = gX + (sav ? 2.4 + uz * 4.6 : 1.6); ey = oy + (sav ? 1.6 + uz * 1.4 : 7); sil = () => { const t = sav ? -1.25 + uz * 1.35 : -1.1, k = Math.cos(t), s = Math.sin(t), P = (d, e) => [ex + k * d - s * e, ey + s * d + k * e]; line(c, '#3a2416', 1.7, ...P(-2, 0), ...P(1, 0)); line(c, '#c99a4a', 1.4, ...P(1.3, -2.1), ...P(1.3, 2.1)); poly(c, '#8b97a3', ...P(1.8, -1.2), ...P(12, -.9), ...P(14.6, 0), ...P(12, .9), ...P(1.8, 1.2)); poly(c, '#eef3f7', ...P(1.8, -1), ...P(12, -.8), ...P(14.6, 0), ...P(1.8, 0)); }; }
  else if (ka('ryikici')) { const a = sav ? -1.7 + uz * 2 : -.4; ex = gX + (sav ? Math.cos(a) * 6 : 3); ey = oy + (sav ? Math.sin(a) * 6 : 5); x2 = ex - 4; y2 = ey + 3.2; sil = () => { const t = sav ? -1.9 + uz * 2.2 : -1.2, k = Math.cos(t), s = Math.sin(t), P = (d, e) => [ex + k * d - s * e, ey + s * d + k * e]; line(c, '#3a2212', 2.1, ...P(-6, 0), ...P(10, 0)); line(c, '#8a5c34', 1.1, ...P(-6, -.3), ...P(10, -.3)); poly(c, '#4a4a56', ...P(7.4, -4.6), ...P(12.6, -4.2), ...P(12.8, 4.4), ...P(7.2, 4.6)); poly(c, '#8f909e', ...P(7.4, -4.6), ...P(10, -4.4), ...P(10, 4.4), ...P(7.2, 4.6)); line(c, '#e0c89a', 1, ...P(8, -2), ...P(12, 2)); line(c, '#e0c89a', 1, ...P(8, 2), ...P(12, -2)); }; }
  else { const uc = bakir ? '#f0913e' : ka('atli') ? '#e8bd58' : ka('zirhli') ? '#dfe6ec' : '#4a4a58'; ex = gX + (sav ? 1.6 + uz * 6 : 3); ey = oy + (sav ? 3 : 5.4); const t = sav ? -.12 : bin ? -.85 : yur ? -1.15 : -1.48; sil = () => mizrakCiz(c, ex, ey, t, sav ? 9 : bin ? 9 : 12, sav ? 10 : bin ? 12 : 13.5, uc); }
  const kolR = zirh ? '#7d8893' : ka('saman') ? pel : sk, silKol = () => { if (sil) sil(); uzuv(c, kolR, gX, oy + .4, ex, ey, Math.max(L, Math.hypot(ex - gX, ey - oy)), 1.55, 1.25, .95, sav ? -1 : -.8, zirh ? '#5d6874' : sk); ell(c, ton(sk, .82), ex, ey, 1.15, 1.15); ell(c, sk, ex - .2, ey - .2, .85, .85); if (bakir) line(c, '#e08a46', 1.5, (gX + ex) / 2 + 1, (oy + ey) / 2 + 1.6, (gX + ex) / 2 + 1.6, (oy + ey) / 2 + 2); };
  const kl = ka('mizrak') || ka('atli') || ka('rmizrak') && v % 3 === 0 ? 'deri' : bakir ? 'bakir' : zirh ? 'demir' : null;
  if (kl) { x2 = sX + (sav ? 1.8 : .2); y2 = oy + 6; }
  const digKol = () => { uzuv(c, kolR, sX, oy + .4, x2, y2, Math.max(L, Math.hypot(x2 - sX, y2 - oy)), 1.55, 1.2, .95, /okcu/.test(u.k) && sav ? -1 : .9, zirh ? '#5d6874' : sk); ell(c, sk, x2, y2, 1, 1); };
  if (ark) { silKol(); if (kl) { digKol(); kalkan(c, x2 - .6, y2 + .4, kl, true); } }
  if (!bin) { bacak(-1.6, 3.1416); bacak(1.6, 0); }
  if (!kl && !(ka('insan') && o.b >= 0) && !(/okcu/.test(u.k) && sav) && !ka('ryikici')) digKol();
  // gövde ve giysi
  const etek = bin ? hy + 3 : kadin ? -5.4 + bob * .5 : ka('saman') ? -3.6 : zirh ? -8 : -7.4 + bob * .5, sal = yur ? Math.sin(W) * .9 : 0, G1 = (f, x = 5) => { const g = c.createLinearGradient(-x, oy, x, oy + 4); g.addColorStop(0, ton(f, 1.2)); g.addColorStop(.45, f); g.addColorStop(1, ton(f, .62)); return g; };
  seg(c, ton(sk, .72), bx - .1, oy - 2.6, 1.35, bx - .2, oy + .4, 1.7);
  const beden = f => { c.fillStyle = f; c.beginPath(); c.moveTo(bx - 1.6, oy - 1.5); c.quadraticCurveTo(sX - 1.6, oy - 1.4, sX - .9, oy + 1.8); c.quadraticCurveTo(-3.4 + ox * .6, oy + 5.5, -3.1, hy - .6); c.lineTo(3.3, hy - .6); c.quadraticCurveTo(3.6 + ox * .6, oy + 5.5, gX + .9, oy + 1.8); c.quadraticCurveTo(gX + 1.6, oy - 1.4, bx + 1.6, oy - 1.5); c.fill(); };
  const alt = f => { c.fillStyle = f; c.beginPath(); c.moveTo(-3.3, hy - 1.6); c.quadraticCurveTo(-4.4, (hy + etek) / 2, -4.7 + sal * .5, etek); for (let i = 1; i <= 6; i++) c.lineTo(-4.7 + sal * .5 + i * 1.6, etek + (i % 2 ? 1 : 0)); c.quadraticCurveTo(4.4, (hy + etek) / 2, 3.5, hy - 1.6); c.fill(); };
  const acik = !kadin && ka('insan') && v !== 2 || ka('mizrak') && v % 2 === 0 || ka('ryikici');
  alt(G1(hd)); for (const i of [-2.4, .2, 2.4]) line(c, 'rgba(30,10,4,.24)', .55, i, hy, i * 1.25 + sal * .5, etek - .3);
  if (!zirh && !ka('saman')) for (let i = 0; i < 6; i++) line(c, 'rgba(244,226,186,.7)', .6, -4.2 + sal * .5 + i * 1.65, etek - .4, -4.3 + sal * .5 + i * 1.65, etek + 1.3);
  if (acik && !ark) { beden(G1(sk)); line(c, 'rgba(70,28,10,.32)', .6, bx + .1, oy + 1.6, bx, hy - 3); c.strokeStyle = 'rgba(70,28,10,.3)'; c.lineWidth = .6; c.beginPath(); c.arc(bx - 1.9, oy + 2.4, 1.8, .4, 2.7); c.stroke(); c.beginPath(); c.arc(bx + 2, oy + 2.4, 1.8, .4, 2.7); c.stroke(); c.fillStyle = G1(hd); c.beginPath(); c.moveTo(sX - .8, oy - .6); c.lineTo(sX + 2.4, oy - 1.4); c.lineTo(3.6, hy - 1); c.lineTo(-3.2, hy - .6); c.lineTo(-3.5, oy + 5); c.fill(); line(c, 'rgba(246,230,192,.75)', .8, sX + 2.5, oy - 1.2, 3.6, hy - 1.4); }
  else beden(G1(hd));
  if (zirh) { for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - (j > 2); i++) { const x = -3 + ox * .8 + i * 1.6 + (j % 2) * .7, y = oy + .6 + j * 1.9; ell(c, '#55606b', x, y + .3, 1.05, 1.2); ell(c, i < 2 ? '#dbe3ea' : '#96a2ae', x - .1, y, .85, .95); } ell(c, '#6d7985', sX, oy + .4, 2.2, 1.9); ell(c, '#c9d3dc', sX - .4, oy, 1.6, 1.3); ell(c, '#6d7985', gX, oy + .4, 2.2, 1.9); ell(c, '#aab6c1', gX - .4, oy, 1.6, 1.3); }
  if (bakir && !ark) { ell(c, '#8a4a1c', bx, oy + 3.6, 2.9, 3); ell(c, '#e9954e', bx - .2, oy + 3.4, 2.4, 2.5); ell(c, 'rgba(255,240,210,.55)', bx - .9, oy + 2.6, .9, .8); }
  line(c, ton(T1 ? '#7a3040' : '#6b4320', 1), 1.7, -3.2, hy - 1.6, 3.4, hy - 1.4); line(c, 'rgba(255,226,170,.55)', .5, -3, hy - 2, 3.2, hy - 1.8); if (!ark) { ell(c, bakir || ka('atli') ? '#f0b45c' : zirh ? '#dfe6ec' : '#efe0bd', .8, hy - 1.5, .95, .9); if (ka('insan')) { ell(c, '#5a3820', -2.6, hy + .8, 1.4, 1.7); ell(c, '#8f6238', -2.8, hy + .5, 1, 1.2); } }
  if (!zirh && !ark && !acik && !ka('saman')) for (let i = 0; i < 5; i++) ell(c, i % 2 ? '#f4ead0' : T1 ? '#7f6fb0' : '#c4483a', bx - 2 + i, oy - .3 + Math.sin(i * .8) * 1.1, .55, .55);
  if (acik && !ark) for (let i = 0; i < 5; i++) ell(c, i % 2 ? '#f4ead0' : '#a08050', bx - 1.8 + i * .9, oy - .4 + Math.sin(i * .8) * 1.2, .45, .55);
  if (ark) { pelerin(); okluk(); sepet(); }
  if (ka('saman') && !ark || T1 && !ka('rokcu') && !ark) for (let i = 0; i < 9; i++) line(c, i % 2 ? ton(pel, 1.5) : ton(pel, 1.15), 1.3, sX - .6 + i * (gX - sX + 1.2) / 8, oy - 1.2, sX - .9 + i * (gX - sX + 1.8) / 8, oy + 1.3 + i % 2 * .7);
  // baş
  c.save(); c.translate(bx + .4, by + nef * .3); if (ark) c.scale(.96, 1);
  const uzun = kadin || v === 4, sacAlt = () => { if (!uzun || zirh) return; blob(c, ton(sac, .8), -3.3, -2, -3.6, 2.5, -4.4 - dal * .3, 7.4, -2 - dal * .2, 8.2, .4, 5, 0, -1); line(c, ton(sac, 1.35), .5, -2.9, 0, -3.3 - dal * .2, 6.4); }; if (!ark) sacAlt();
  ell(c, ton(sk, .74), .05, 0, 3.15, 3.75); ell(c, sk, -.15, -.15, 2.8, 3.4); ell(c, 'rgba(255,232,200,.3)', -.7, -.9, 1.5, 1.8);
  if (!ark) {
    poly(c, ton(sk, .74), -.6, 2.6, 1.9, 2.5, .9, 3.9, .2, 3.9); seg(c, ton(sk, .9), 2.5, -.3, .3, 3.25, .8, .62); ell(c, sk, 3.05, .6, .5, .45);
    for (const x of [.55, 2.1]) { ell(c, '#fbf3e4', x, -.55, .62, .5); ell(c, '#24120c', x + .16, -.5, .36, .45); line(c, ton(sac, .8), .5, x - .6, -1.5, x + .6, -1.45 + (T1 ? .35 : 0)); } line(c, T1 ? '#5a2018' : ton(sk, .52), .5, .7, 2, 2.1, 1.9); ell(c, 'rgba(200,80,50,.2)', .1, .8, .9, .6); ell(c, ton(sk, .84), -1.9, .3, .65, .95);
    if (!kadin && !zirh && v !== 2 || ka('reis')) { blob(c, sac, -1.6, .8, -.6, 1.4, .8, 1.2, 2.3, 1.2, 2.7, 2.2, 1.6, 4.7, .2, 5, -1.3, 3.1); line(c, ton(sac, 1.5), .4, .4, 2.8, .7, 4.2); line(c, ton(sk, .55), .5, .9, 2, 2, 1.95); }
    if (T1) { line(c, '#e8e0d4', .6, -.6, .9, .5, .5); line(c, '#e8e0d4', .6, -.5, 1.7, .5, 1.2); line(c, '#d8402c', .8, 1.3, -3, 1.4, -1.7); } if (ka('saman')) { line(c, '#f4ead0', .7, -.4, .5, 1, .9); line(c, '#c4483a', .7, 1.4, -3, 1.4, -1.7); line(c, '#f4ead0', .5, 1.4, 2.6, 1.4, 3.4); }
  }
  c.fillStyle = sac; c.beginPath(); if (ark) { c.ellipse(-.1, -.5, 3.5, 3.9, 0, 0, 7); c.fill(); if (!uzun) blob(c, sac, -2.8, 1, -2, 3.6, 1.6, 3.6, 2.6, 1); sacAlt(); } else { c.moveTo(3, -1.9); c.quadraticCurveTo(1, -2.9, -.7, -2.1); c.quadraticCurveTo(-1.5, -1.2, -1.5, .4); c.quadraticCurveTo(-2.4, 2.6, -3.3, 1.6); c.quadraticCurveTo(-4.3, -3.8, -.4, -4.5); c.quadraticCurveTo(2.9, -4.6, 3, -1.9); c.fill(); }
  c.strokeStyle = ton(sac, 1.6); c.lineWidth = .45; for (const i of [0, 1, 2]) { c.beginPath(); c.arc(-.3 + i * .5, -.6, 3.1 - i * .5, 3.5 + i * .2, 4.6 + i * .15); c.stroke(); }
  if (!zirh && !bakir) {
    if (v === 0 || v === 5 || T1) { line(c, T1 ? '#d8402c' : '#d9ae5c', 1, -3.3, -1.9, 0, -2.5, 3.1, -2.1); } if (v === 2 && !T1) { ell(c, ton(sac, .85), -3, -3.4, 1.7, 1.6); ell(c, sac, -3.2, -3.7, 1.2, 1.1); line(c, '#efe0bd', .6, -4.6, -4.8, -1.6, -2.4); }
    if (kadin && !ark && !ka('saman')) { ell(c, '#e8d9b4', -1.9, 1.6, .5, .6); for (let i = 0; i < 3; i++) ell(c, i % 2 ? '#c4483a' : '#f4ead0', -3.2 - dal * .1, 2.6 + i * 1.3, .5, .45); } if (ka('mizrak') || ka('rmizrak') || ka('atli') || ka('ratli')) { poly(c, T1 ? '#2b2436' : '#f4ead0', -2.4, -3.2, -4.8, -8, -3, -7.6, -1.4, -3.6); line(c, T1 ? '#d8402c' : '#a83a28', .7, -3.8, -7.4, -4.6, -8.2); line(c, 'rgba(90,60,30,.6)', .4, -2, -3.8, -3.9, -7.4); }
  }
  if (ka('saman')) { blob(c, '#7a5a3c', -3.6, -1.6, -3.4, -4.8, 0, -5.6, 3.2, -4.4, 3.1, -2.2, 0, -3); for (const s of [-1, 1]) { line(c, '#5a4632', 1.3, s * 1.7, -4.6, s * 3.2, -8, s * 2.6, -11.4); line(c, '#e8dcc0', .75, s * 1.6, -4.6, s * 3.1, -8, s * 2.5, -11.4); line(c, '#5a4632', 1, s * 3.1, -7.6, s * 5.6, -9.6); line(c, '#e8dcc0', .6, s * 3, -7.6, s * 5.5, -9.6); line(c, '#e8dcc0', .6, s * 2.9, -9.4, s * 4.4, -11.8); } }
  if (bakir) { c.fillStyle = '#8a4a1c'; c.beginPath(); c.ellipse(-.1, -2, 3.9, 3.6, 0, 3, 6.42); c.fill(); c.fillStyle = '#e9954e'; c.beginPath(); c.ellipse(-.4, -2.1, 3.2, 3, 0, 3.05, 6.35); c.fill(); line(c, '#8a4a1c', 1, -3.8, -1.7, 3.7, -1.6); line(c, 'rgba(255,240,214,.8)', .7, -2, -4, -.6, -4.7); if (ka('reis')) for (const i of [-2.4, -.8, .8, 2.4]) { line(c, '#2b2436', 1.6, i, -4.8, i * 1.7, -10); line(c, '#d8402c', .8, i * 1.4, -8, i * 1.7, -10); } }
  if (zirh) { c.fillStyle = '#5b6671'; c.beginPath(); c.ellipse(-.1, -1.5, 3.9, 4.2, 0, 2.9, 6.5); c.fill(); if (ark) ell(c, '#5b6671', 0, -.4, 3.7, 3.7); c.fillStyle = '#b3bfca'; c.beginPath(); c.ellipse(-.4, -1.7, 3.2, 3.5, 0, 3, 6.4); c.fill(); line(c, '#4a545e', 1, -3.8, -1.2, 3.8, -1.1); poly(c, '#7b8792', -3.7, -1, -1.7, -1, -1.9, 2.8, -3.2, 2.2); if (!ark) line(c, '#8a96a2', .9, 1.8, -1, 2.1, 1); line(c, 'rgba(255,255,255,.8)', .7, -2.1, -4, -.9, -4.7); c.fillStyle = ka('zirhli') ? '#c4362a' : '#b8482c'; c.beginPath(); c.moveTo(1.6, -5.2); c.quadraticCurveTo(-1, -9, -5, -6.6); c.quadraticCurveTo(-5.6, -3, -4.8, -1.4); c.quadraticCurveTo(-3.8, -5.2, 1.6, -5.2); c.fill(); }
  c.restore();
  if (!ark) { if (kl) { digKol(); kalkan(c, x2 - .3, y2 + .6, kl); } if (ka('insan') && o.b >= 0 || ka('ryikici') || /okcu/.test(u.k) && sav) digKol(); silKol(); }
}
// ölenler beş saniye yerde kalır, sonra solup gider; atlının atı da yanına düşer
const CES = [], CSN = 5, insanMi = u => !u.b && !!HIDE[u.k], cesetli = u => !u.b && (HIDE[u.k] || U[u.k].ar);
function ceset(u) { if (CES.length > 80) CES.shift(); CES.push({ k: u.k, x: u.x, y: u.y, f: u.f || 1, yk: u.yk, id: u.id, team: u.team, cr: null, st: 'idle', t0: G.t }); }
function drawCeset(c, o, x, y) {
  const s = G.t - o.t0, d = Math.min(1, s / .35), a = clamp((CSN + .6 - s) / .6, 0, 1), yat = (k, dx, dy, r) => { const p = unitSpr({ ...o, k }, 0); c.save(); c.translate(x + dx * o.f, y + dy); c.scale(o.f, .72 + .28 * (1 - d)); c.rotate(-r * d * d); c.drawImage(p.c, -p.ox, -p.oy, p.w, p.h); c.restore(); };
  if (gzCeset(c, o, x, y, a, s)) return; if (GZB[o.k]) return drawCeset(c, { ...o, k: GZB[o.k][1] }, x, y);
  c.save(); c.globalAlpha = a; ell(c, 'rgba(40,20,10,.22)', x - 9 * o.f * d, y + 1, 8 + 9 * d, 4 + d); c.filter = 'none';
  if (U[o.k].at) { yat('yilki', 6, 5, 1.45); yat(o.k === 'atokcu' ? 'okcu' : o.k === 'ratli' ? 'rmizrak' : o.k === 'zirhli' ? 'demir' : 'mizrak', -8, 10, 1.5); } else yat(o.k, 8, 3, 1.5); c.restore();
}
let glowC = null; const glow = () => { if (!glowC) { glowC = mk(128, 128); const x = glowC.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,90,1)'); g.addColorStop(.35, 'rgba(255,130,40,.42)'); g.addColorStop(1, 'rgba(255,80,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } return glowC; };
function light2(c, x, y, r, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a, 0, 1); c.drawImage(glow(), x - r, y - r * .8, r * 2, r * 1.6); c.restore(); }
function flame(c, x, y, s, t) {
  light2(c, x, y - 12 * s, 44 * s, .5); if (calm) t = 1;
  if (gzVar('alev')) return gzAlev(c, x, y, s, t);
  const f = (k, col, w, h, dx) => { const j = Math.sin(t * 9 + k * 2) * 2.4 + Math.sin(t * 15 + k) * 1.4, X = x + dx * s, H = (h + j * 1.4) * s, W = w * s; c.fillStyle = col; c.beginPath(); c.moveTo(X, y + 3 * s); c.bezierCurveTo(X - W * 1.5, y + 2 * s, X - W * 1.1, y - H * .45, X + (j * .5 - w * .15) * s, y - H * .62); c.quadraticCurveTo(X + (j * .4) * s, y - H * .8, X + j * s, y - H); c.quadraticCurveTo(X + W * .5 + j * .5 * s, y - H * .7, X + W * .8, y - H * .42); c.bezierCurveTo(X + W * 1.5, y - H * .1, X + W * .9, y + 3 * s, X, y + 3 * s); c.fill(); };
  f(7, '#c42e16', 6, 24, -6); f(5, '#c42e16', 6, 21, 6.500); f(1, '#dc3f1a', 9.500, 37, 0); f(8, '#ff7a1f', 4, 17, -5); f(6, '#ff7a1f', 4, 15, 5); f(2, '#ff8a24', 7, 28, 0); f(3, '#ffc23d', 4.800, 19, .5); f(4, '#fff3b8', 2.600, 10, 0);
}
let puffC = null; const puff = () => { if (!puffC) { puffC = mk(64, 64); const x = puffC.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(228,216,204,.9)'); g.addColorStop(.5, 'rgba(222,208,196,.45)'); g.addColorStop(1, 'rgba(216,200,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return puffC; };
function smoke(c, x, y, t, s, id) { c.save(); for (let i = 0; i < 9; i++) { const p = (t * .13 + i / 9 + id * .37) % 1, r = (5 + p * 15) * s; c.globalAlpha = Math.sin(p * 3.14) * .34 * Math.min(1, s); c.drawImage(puff(), x + p * 24 * s + Math.sin(t * .9 + i * 2 + id) * 5 * p - r, y - p * 62 * s - r * .8, r * 2, r * 1.6); } c.restore(); }
let cloudC = null; const cloud = () => { if (!cloudC) { cloudC = mk(256, 128); const x = cloudC.getContext('2d'); for (const [a, b, q] of [[80, 66, 60], [130, 56, 58], [175, 70, 56], [120, 80, 46]]) { x.save(); x.translate(a, b); x.scale(1, .6); const g = x.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, 'rgba(40,24,30,.5)'); g.addColorStop(1, 'rgba(40,24,30,0)'); x.fillStyle = g; x.fillRect(-q, -q, q * 2, q * 2); x.restore(); } } return cloudC; };
function bar(c, x, y, w, f, col) { c.fillStyle = 'rgba(30,12,8,.75)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); c.fillStyle = col; c.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 3); }

// ---- kare ----
const FX = []; let fogOld = 0;
// kare hızı düşerse süsleri sırayla kapatır, yetmezse çözünürlüğü düşürür: 2 hepsi, 1 zemin tanesi ve su dokusu yok, 0 düşen gölge, ot ve patika da yok
let QL = 2, qE = 16, qN = 0, DMAX = 2;
function quality(ms) { if (ms > 250) return; qE += (ms - qE) * .08; qN += ms; if (qN < 2500 || qE < 27) return; qN = 0; if (QL > 0) QL--; else if (DPR > 1) { DMAX = Math.max(1, DPR - .5); resize(); } else return; qE = 16; }
function addFx(f) { if (FX.length < 160) { f.t0 = performance.now() / 1000; FX.push(f); } }
function resize() { DPR = Math.min(DMAX, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; nightC = mk(Math.ceil(W / 4), Math.ceil(H / 4)); nightX = nightC.getContext('2d'); shC = mk(Math.ceil(W / 2), Math.ceil(H / 2)); shX = shC.getContext('2d'); }
function initRender(c) { cv = c; cx2 = c.getContext('2d', { alpha: false }); resize(); addEventListener('resize', resize); }
let wavP = null, graP = null;
function waveTile() { const c = mk(256, 256), x = c.getContext('2d'), q = rng(5); x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = q() * 256, b = q() * 256, w = 12 + q() * 30; x.strokeStyle = q() < .6 ? 'rgba(200,238,226,.4)' : 'rgba(10,50,64,.4)'; x.lineWidth = 2 + q() * 2.5; for (const dx of [0, -256]) for (const dy of [0, -256]) { x.beginPath(); x.moveTo(a + dx, b + dy); x.quadraticCurveTo(a + w / 2 + dx, b - 9 + dy, a + w + dx, b + dy); x.stroke(); } } return c; }
function grainTile() { const c = mk(384, 384), x = c.getContext('2d'), q = rng(6); for (let i = 0; i < 2600; i++) { x.fillStyle = q() < .5 ? 'rgba(255,246,214,.11)' : 'rgba(50,30,14,.12)'; x.beginPath(); x.ellipse(q() * 384, q() * 384, 1 + q() * 3, .8 + q() * 1.4, 0, 0, 7); x.fill(); } return c; }
// düşen gölgeler: gündüz güneşten, gece ocaktan dışa doğru
function castAll(c, L, t) {
  const dk = dark(), day = dk < .5, a = day ? .4 * (1 - dk * 2) : G.lit ? .42 * (dk * 2 - 1) : 0; if (a < .02) return;
  const q = shX, z = cam.z / 2, p = clamp(tod() / NIGHT0, 0, 1) * 2 - 1, sx = .62 + .75 * Math.pow(Math.abs(p), 1.6), sy = gzHazir ? -.2 : .34, R = lightR(), [hx, hy] = iso(HX + .5, HY + .5);
  q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, shC.width, shC.height); const base = () => q.setTransform(z, 0, 0, z, W / 4 - cam.x * z, H / 4 - cam.y * z);
  const put = (s, x, y, f, k) => { let X = sx, Y = sy; if (!day) { const dx = x - hx, dy = y - hy, d = Math.hypot(dx, dy * 2) || 1, e = d / TW / 1.41; if (e > R * 1.1 || e < 1) return; q.globalAlpha = 1 - e / R / 1.1; X = dx / d * 1.15; Y = dy / d * 1.15; if (Math.abs(Y) < .1) Y = Y < 0 ? -.1 : .1; } base(); q.transform(k * f, 0, -X * k, -Y * k, x, y); q.drawImage(s.s, -s.ox, -s.oy, s.w, s.h); };
  for (const [, k, o, x, y, i] of L) {
    if (k === 7) { if (day) put(dagSpr(o), x, y, 1, 1); } else if (k === 0) { if (o.t !== 'balik') put(nodeSpr(o, i), x, y, 1, 1); } else if (k === 3) put(findSpr(o.k), x, y, 1, 1); else if (k === 2) put(unitSpr(o, t), x, y, o.f, 1);
    else if (k === 1 && o.prog >= 1) { if (o.k === 'tapinak') gOf(o.team).tot.slice(0, 12).forEach((m, n) => { const [a, b, h] = pilPos(n); put(pilSpr(h, m), x + a * 1.5, y + b * 1.5, 1, gzVar('tapwall') ? 1 : 1.5); }); else if (!/^(tarla|ocak|agil|stok|ates|bahce)$/.test(o.k)) put(bSpr(o), x, y, 1, 1); }
  }
  q.globalAlpha = 1; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = day ? '#28140f' : '#160818'; q.fillRect(0, 0, shC.width, shC.height); q.globalCompositeOperation = 'source-over';
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(shC, 0, 0, shC.width * 2 * DPR, shC.height * 2 * DPR); c.restore();
}
function fogUpdate() {
  const im = fogX.createImageData(N, N), d = im.data; for (let i = 0; i < N * N; i++) { d[i * 4] = 44; d[i * 4 + 1] = 22; d[i * 4 + 2] = 18; d[i * 4 + 3] = G.vis[i] ? 0 : G.exp[i] ? 88 : 255; } fogX.putImageData(im, 0, 0);
  const o = fogIm.data; for (let k = 0; k < FW * FH; k++) { const p = fogL[k], u = fogU[k * 2], v = fogU[k * 2 + 1], a = d[p * 4 + 3], b = d[p * 4 + 7], e = d[(p + N) * 4 + 3], f = d[(p + N) * 4 + 7]; o[k * 4 + 3] = a === b && a === e && a === f ? a : (a * (1 - u) + b * u) * (1 - v) + (e * (1 - u) + f * u) * v; } fogWX.putImageData(fogIm, 0, 0);
}
// yapıların çevresinde çiğnenmiş toprak ve ocağa inen patika
let dirtC = null; const dirt = () => { if (!dirtC) { dirtC = mk(128, 128); const x = dirtC.getContext('2d'), q = rng(3); for (let i = 0; i < 70; i++) { const a = q() * 6.283, e = Math.sqrt(q()) * 40, R = 10 + q() * 14, X = 64 + Math.cos(a) * e, Y = 64 + Math.sin(a) * e, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(156,128,88,.3)'); g.addColorStop(1, 'rgba(156,128,88,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); } } return dirtC; };
function drawDirt(c, on) {
  for (const b of G.blds) {
    if (b.s < 2 || b.k === 'tarla' || b.k === 'bahce' || (b.team !== BEN && !G.exp[ix(b.x, b.y)])) continue; const mx = b.x + b.s / 2, my = b.y + b.s / 2, [x, y] = iso(mx, my), R = b.s * TW * (b.k === 'ocak' ? 1.5 : 1.25);
    if (b.team === BEN && b.k !== 'ocak' && b.prog >= 1) {
      let p = PATHS.get(b); if (!p) { p = []; const q = rng(b.id * 13), mid = o => [o.x + o.s / 2, o.y + o.s / 2], far0 = Math.hypot(HX - mx, HY - my); let to = [HX + .5, HY + .5], bd = far0; for (const o of G.blds) if (o !== b && o.team === BEN && o.s > 1) { const [a, e] = mid(o), d = Math.hypot(a - mx, e - my); if (d < bd && Math.hypot(HX - a, HY - e) < far0 - .5) { bd = d; to = [a, e]; } } const dx = to[0] - mx, dy = to[1] - my, k = (q() < .5 ? -1 : 1) * (.12 + q() * .14); for (let i = 0; i <= 12; i++) { const t = i / 12, w = Math.sin(t * 3.14) * k; p.push(...iso(mx + dx * t - dy * w, my + dy * t + dx * w)); } PATHS.set(b, p); }
      if (Math.hypot(HX - mx, HY - my) < 17) { line(c, 'rgba(150,122,84,.2)', 17, ...p); line(c, 'rgba(166,138,98,.24)', 10, ...p); line(c, 'rgba(192,166,122,.24)', 4, ...p); }
    }
    if (on(x, y)) c.drawImage(dirt(), x - R, y - R / 2, R * 2, R);
  }
}
const DYAPI = { okul: 1, dokum: 1, ahir: 1, degirmen: 1, firin: 1, sirahane: 1, ambar: 1, avkampi: 1, atolye: 1, silahlik: 1 };   // çağla biçimi değişen işlikler
const bSpr = o => { const a = gOf(o.team).age, k = evK(a); return o.k === 'kulube' ? evSpr(o) : B[o.k].kad ? donemSpr(kad(a), o.k + kad(a)) || BS[o.k](Math.min(4, kad(a))) : k > 4 && DYAPI[o.k] && donemSpr(k, o.k + k) || BS[o.k](); };
// kuruluş: temel, duvar, çatı; her üçte birde bir sonraki aşama
const asamaSpr = o => { if (o.s < 2 || B[o.k].walk || o.k === 'tapinak') return null; const k = evK(gOf(o.team).age), n = 1 + Math.min(2, o.prog * 3 | 0); return k > 4 && donemSpr(k, `as${k}${n}`) || (gzVar(`as${Math.min(k, 4)}${n}`) ? spr(`as${Math.min(k, 4)}${n}`, 0, 0, 0, 0) : null); };
// dağ: çizilmiş kütle gelene kadar yalın yüzlü bir tepe
const dagSpr = d => { gzIste('dag'); const a = d.s * TW, h = [70, 130, 190][d.b]; return spr(`dag${d.b}${d.v}`, a * 2 + 20, a + h + 30, a + 10, a / 2 + h + 10, c => { shadow(c, 8, 4, a * .95, a * .46); poly(c, '#8f8468', 0, a / 2, a, 0, a * .3, -h * .6, -a * .06, -h); poly(c, '#d2c7a6', -a, 0, 0, a / 2, -a * .06, -h, -a * .42, -h * .55); poly(c, '#efe6cc', -a * .42, -h * .55, -a * .06, -h, 0, -h * .3); }); };
// hava: ilkbahar yağmuru, yaz tozu, sonbahar sisi, kış tipisi
function drawWeather(c, t) {
  const [k, a] = weather(); if (a <= 0) return; const z = cam.z, wr = (v, m) => ((v % m) + m) % m, n = Math.min(260, W * H / 5200) * (QL ? 1 : .35) * a | 0;
  c.fillStyle = [`rgba(26,40,62,${.24 * a})`, `rgba(196,180,156,${.12 * a})`, `rgba(214,216,212,${.16 * a})`, `rgba(226,234,242,${.2 * a})`][k]; c.fillRect(0, 0, W, H); if (calm) return;
  if (k === 0) {
    c.strokeStyle = 'rgba(206,224,240,.42)'; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < n; i++) { const x = wr(i * 137.5 - t * 190 - cam.x * z * .8, W + 40), y = wr(i * 71.3 + t * (820 + i % 7 * 40) - cam.y * z * .8, H + 40), l = 13 + i % 4 * 4; c.moveTo(x, y); c.lineTo(x - l * .24, y + l); } c.stroke();
    if (QL) c.strokeStyle = 'rgba(214,232,244,.5)'; if (QL) for (let i = 0; i < n / 5; i++) { const p = (t * 2.4 + i * .37) % 1, g = Math.floor(t * 2.4 + i * .37), x = wr(i * 311 + g * 173 - cam.x * z, W), y = wr(i * 197 + g * 89 - cam.y * z, H); c.globalAlpha = 1 - p; c.beginPath(); c.ellipse(x, y, 1 + p * 6 * z, .5 + p * 3 * z, 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
  } else if (k === 3) {
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < n; i++) { const r = 1.2 + i % 4 * .8, x = wr(i * 137.5 - t * (210 + i % 5 * 30) - cam.x * z * .7, W), y = wr(i * 71.3 + t * (120 + i % 6 * 22) + Math.sin(t * 2 + i) * 12 - cam.y * z * .7, H); c.fillRect(x, y, r * 2.2, r); }
  } else for (let i = 0; i < 9; i++) { const w = 620, x = wr(i * 331 + t * (k === 1 ? 70 : 14) - cam.x * z * .6, W + w) - w, y = wr(i * 173 - cam.y * z * .6, H + 260) - 200; c.globalAlpha = (k === 1 ? .16 : .3) * a; c.drawImage(mist(), x, y, w, 260); c.globalAlpha = 1; }
}
let mistC = null; const mist = () => { if (!mistC) { mistC = mk(256, 128); const x = mistC.getContext('2d'); for (const [a, b, q] of [[70, 66, 56], [128, 58, 62], [186, 70, 54]]) { x.save(); x.translate(a, b); x.scale(1, .6); const g = x.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, 'rgba(232,230,222,.8)'); g.addColorStop(1, 'rgba(232,230,222,0)'); x.fillStyle = g; x.fillRect(-q, -q, q * 2, q * 2); x.restore(); } } return mistC; };
const BACA = { ev0: [0, 42], ev1: [0, 66], ev2: [0, 56], ev3: [0, 78], ev4: [0, 80], ev6: [19, 82], ev7: [3, 68], ev8: [-9, 77], dokum7: [49, 68], dokum8: [9, 109], dokum9: [2, 99] };   // dumanın çıktığı yer
function draw(ui) {
  const t = performance.now() / 1000, c = cx2, z = cam.z; AL = ui.al === undefined ? 1 : ui.al;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#2c1612'; c.fillRect(0, 0, W, H);
  far = z * DPR <= 1;
  const base = () => c.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 - cam.x * z), DPR * (H / 2 - cam.y * z));
  base(); c.drawImage(ground, -N * TW, 0, 2 * N * TW, 2 * N * TH);
  const se = (dayN() - 1) % 4, tint = ['rgba(120,170,60,.1)', '', 'rgba(200,110,30,.16)', gzHazir ? 'rgba(236,242,250,.72)' : 'rgba(238,243,248,.5)'][se]; if (tint) poly(c, tint, 0, 0, N * TW, N * TH, 0, 2 * N * TH, -N * TW, N * TH);
  const vx0 = cam.x - W / 2 / z - 90, vx1 = cam.x + W / 2 / z + 90, vy0 = cam.y - H / 2 / z - 60, vy1 = cam.y + H / 2 / z + 110, on = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
  if (QL && !far && waterP && gzVar('dalga')) gzSu(c, t); else if (QL > 1 && !far && waterP) { if (!wavP) wavP = c.createPattern(waveTile(), 'repeat'); for (const [k, vx, vy, a] of [[1, 9, 3, .5], [1.7, -6, 4, .32]]) { const m = new DOMMatrix([k / 2, 0, 0, k / 4, calm ? 0 : t * vx, calm ? 0 : t * vy]); wavP.setTransform(m); c.globalAlpha = a; c.fillStyle = wavP; c.fill(waterP); } c.globalAlpha = 1; }
  if (z * DPR > .8 && gzZemin(c, vx0, vx1, vy0, vy1, se === 3)); else if (QL > 1 && z * DPR > 1.2) { if (!graP) graP = c.createPattern(grainTile(), 'repeat'); graP.setTransform(new DOMMatrix([1 / 3, 0, 0, 1 / 3, 0, 0])); c.fillStyle = graP; c.beginPath(); c.moveTo(0, 0); c.lineTo(N * TW, N * TH); c.lineTo(0, 2 * N * TH); c.lineTo(-N * TW, N * TH); c.fill(); }
  for (const [x, y] of waterT) { if ((x * 3 + y * 5) % 3) continue; const [a, b] = iso(x + .5, y + .5); if (on(a, b)) { const s = calm ? 0 : Math.sin(t * 1.3 + x + y * 2); line(c, `rgba(214,240,228,${.18 + s * .12})`, 1.4, a - 9 + s * 4, b, a + 7 + s * 4, b); const g = calm ? 0 : Math.sin(t * 2.1 + x * 5 + y * 3); if (g > .75) ell(c, `rgba(255,252,226,${(g - .75) * 3})`, a + (x * 7 % 13) - 6, b + 5, 2.4, .9); } }
  if (!far && !gzVar('dalga')) for (const { yol, w } of DERE) {   // akan su: aşağı kayan ışık çizgileri
    c.lineCap = 'round'; for (const [k, l, g, h, a] of [[.42, 9, 25, 20, .34], [.16, 4, 31, 31, .5]]) { c.setLineDash([l, g]); c.lineDashOffset = calm ? 0 : -t * h; c.lineWidth = w * 9 * k; c.strokeStyle = `rgba(226,246,240,${a})`; c.stroke(yol); }
    c.setLineDash([]);
  }
  if (QL) drawDirt(c, on);
  const L = [];
  for (let i = 0; i < N * N; i++) { const n = G.node[i]; if (!n || !G.exp[i]) continue; const x = i % N, y = i / N | 0, [a, b] = iso(x + .5, y + .5); if (on(a, b)) L.push([x + y + 1, 0, n, a, b, i]); }
  for (const f of G.finds) if (G.exp[ix(f.x, f.y)]) { const [a, b] = iso(f.x + .5, f.y + .5); if (on(a, b)) L.push([f.x + f.y + 1, 3, f, a, b]); }
  if (QL && !far) for (const d of DEC) { const i = ix(d[0] | 0, d[1] | 0); if (!G.exp[i] || G.node[i] || G.occ[i] || G.hoy && hoyukte(d[0] | 0, d[1] | 0).length) continue; const [a, b] = iso(d[0], d[1]); if (on(a, b)) L.push([d[0] + d[1], 4, d, a, b]); }
  for (const b of G.blds) { const [x, y] = iso(b.x + b.s / 2, b.y + b.s / 2); if (on(x, y) && (b.team === BEN || G.exp[ix(b.x, b.y)])) { if (B[b.k].walk) L.push([0, 1, b, x, y]); else if (b.k === 'tapinak') L.push([b.x + b.y + 2, 1, b, x, y]); else L.push([b.x + b.y + b.s, 1, b, x, y]); } }
  for (const d of G.dag || []) { if (!d.gor && !(d.gor = dagGor(d))) continue; const [x, y] = iso(d.x + d.s / 2, d.y + d.s / 2), r = d.s * TW * 1.3; if (x > vx0 - r && x < vx1 + r && y > vy0 - r && y < vy1 + r + 200) L.push([d.x + d.y + d.s, 7, d, x, y]); }
  for (let i = CES.length - 1; i >= 0; i--) { const o = CES[i], s = G.t - o.t0; if (s < 0 || s > CSN + .6) { CES.splice(i, 1); continue; } if (o.team !== BEN && !G.vis[ix(o.x | 0, o.y | 0)]) continue; const [x, y] = iso(o.x, o.y); if (on(x, y)) L.push([o.x + o.y - .6, 5, o, x, y]); }
  for (const u of G.units) { if (u.team !== BEN && !G.vis[ix(u.x | 0, u.y | 0)]) continue; const [ax, ay] = at(u), [x, y] = iso(ax, ay); if (on(x, y)) L.push([ax + ay, 2, u, x, y]); }
  for (const h of G.hoy || []) { const [x, y] = iso(h.x + 2.5, h.y + 2.5); if (on(x, y)) L.push([h.x + h.y + 5, 6, h, x, y]); }
  L.sort((a, b) => a[0] - b[0]);
  if (QL && z > .6) castAll(c, L, t);
  for (const [, k, o, x, y, i] of L) {
    if (k === 4) { const s = decSpr(o[2], o[3]); if (calm || z < .8 || (o[2] !== 'ot' && o[2] !== 'kamis')) blit(c, s, x, y); else { c.save(); c.transform(1, 0, Math.sin(t * 1.7 + x * .03 + y * .02) * .1, 1, x, y); blit(c, s, 0, 0); c.restore(); } continue; }
    if (k === 5) { drawCeset(c, o, x, y); continue; }
    if (k === 6) { drawHoyuk(c, o, x, y); continue; }
    if (k === 7) { dagCiz(c, o, x, y); continue; }
    if (k === 3) { const g = calm ? .5 : .5 + Math.sin(t * 2.5) * .25; c.strokeStyle = `rgba(255,236,150,${g})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, 42, 21, 0, 0, 7); c.stroke(); blit(c, findSpr(o.k), x, y); }
    else if (k === 0) {
      if (ui.hov === i) ell(c, 'rgba(255,240,200,.35)', x, y, 22, 11);
      if (o.t === 'balik') balikCiz(c, x, y, i, t); else if (calm || z < .8 || (o.t !== 'tree' && o.t !== 'wheat')) blit(c, nodeSpr(o, i), x, y); else { const w = (Math.sin(t * 1.1 + x * .013 + y * .02) + Math.sin(t * 2.3 + x * .05) * .4) * (o.t === 'tree' ? .022 : .09); c.save(); c.transform(1, 0, w, 1, x, y); blit(c, nodeSpr(o, i), 0, 0); c.restore(); }
    }
    else if (k === 1) {
      const g = gOf(o.team); KT = o.team;
      if (ui.sel.has(o.id)) { c.strokeStyle = !dost(o.team, BEN) ? '#ff5a3c' : '#fff3c8'; c.lineWidth = 2; const s = o.s * TW, q = s / 2; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + s, y); c.lineTo(x, y + q); c.lineTo(x - s, y); c.closePath(); c.stroke(); }
      const as = o.prog < 1 && asamaSpr(o); if (o.prog < 1) { const s = o.s * TW; poly(c, 'rgba(120,84,48,.55)', x, y - s / 2, x + s, y, x, y + s / 2, x - s, y); c.save(); if (!as) c.globalAlpha = .3 + .7 * o.prog; }
      if (as) { c.translate(x, y); c.scale(o.s / 2, o.s / 2); blit(c, as, 0, 0); } else if (o.k === 'tapinak') drawTemple(c, x, y, o.prog, o.prog >= 1 ? g.tot : []); else if (o.k === 'tarla') blit(c, BS.tarla(o.prog < 1 ? 0 : o.wk0 ? 2 : 1), x, y); else blit(c, klanSpr(bSpr(o), o.team, seritAd(o.k)), x, y);
      if (o.prog < 1) { c.restore(); bar(c, x, y - o.s * 14 - 14, 44, o.prog, '#ffc23d'); }
      if (o.prog >= 1 && (o.k === 'stok' || o.k === 'ambar')) ile(o.team, () => o.k === 'stok' ? stokCiz(c, x, y) : ambarCiz(c, x, y));
      if (o.k === 'ocak' && g.lit) { catiCiz(c, x, y, 1, 0); flame(c, x, y + 2, g.res.wood > 0 || dark() < .5 ? 1.05 : .5, t); catiCiz(c, x, y, 1, 1); }
      if (o.k === 'ates' && o.prog >= 1) { catiCiz(c, x, y, .58, 0); if (g.lit) flame(c, x, y + 1, g.res.wood > 0 || dark() < .5 ? .6 : .3, t); catiCiz(c, x, y, .58, 1); }
      if (!calm && z > .65 && klan(o.team) && o.prog >= 1) { if (o.k === 'ocak' && g.lit) { smoke(c, x, y - 114, t, 1, 0); for (let e = 0; e < 4; e++) { const p = (t * .45 + e * .25) % 1; ell(c, `rgba(255,${190 - p * 90 | 0},70,${(1 - p) * .9})`, x + Math.sin(t * 2 + e * 2.4) * 7 * p + (e - 1.5) * 4, y - 114 - p * 40, 1.3, 1.3); } } else if (o.k === 'ates' && g.lit) smoke(c, x, y - 66, t, .6, o.id); else if (o.k === 'firin' && o.wk0) smoke(c, x + 2, y - 46, t, .7, o.id); else if (o.k === 'dokum' || o.k === 'kulube' && g.lit) { const e = BACA[(o.k === 'dokum' ? 'dokum' : 'ev') + evK(g.age)]; if (e) smoke(c, x + e[0], y - e[1], t, o.k === 'dokum' ? 1 : .5, o.id); } }
      if (o.prog >= 1 && o.hp < maxHp(o) - 1) bar(c, x, y - o.s * 14 - 20, 44, o.hp / maxHp(o), !dost(o.team, BEN) ? '#ff5a3c' : '#a8c94a');
      if (o.team === BEN && G.ins.length && B[o.k].ev) { const n = inside(o).length; if (n) { const Y = y - o.s * 14 - (o.k === 'kule' ? 78 + Math.min(4, kad()) * 14 : 34); c.fillStyle = 'rgba(66,22,17,.88)'; c.beginPath(); c.roundRect(x - 20, Y - 9, 40, 18, 9); c.fill(); ell(c, '#fdf0d8', x - 10, Y - 3.500, 2.6, 2.6); ell(c, '#fdf0d8', x - 10, Y + 3.600, 4.4, 3.2); c.fillStyle = '#fff3c8'; c.font = '800 12px "Alegreya Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n + '/' + B[o.k].ev, x + 6, Y + .5); } }
      if (o.team === BEN && o.q.length) bar(c, x, y - o.s * 14 - 12, 44, 1 - o.q[0].l / o.q[0].s, '#7ed0c4');
    } else {
      const s = ui.sel.has(o.id); if (s) { c.strokeStyle = !dost(o.team, BEN) ? '#ff5a3c' : '#fff3c8'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(x, y, U[o.k].ar ? 25 : U[o.k].at ? 19 : 11, U[o.k].ar ? 12 : U[o.k].at ? 9 : 5.5, 0, 0, 7); c.stroke(); }
      drawUnit(c, o, t); if (s || o.hp < maxHp(o) - .5) bar(c, x, y - (iri(o.k) ? 50 : 38), 20, o.hp / maxHp(o), dost(o.team, BEN) ? '#a8c94a' : '#ff5a3c');
    }
  }
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i], a = (t - f.t0) / (f.t === 'arrow' ? f.m === 'gulle' ? .4 : f.m === 'kursun' ? .16 : .28 : f.t === 'txt' ? 1.4 : .7); if (a >= 1) { if (f.m === 'gulle') { FX[i] = { t: 'pat', x: f.tx, y: f.ty, t0: t }; continue; } FX.splice(i, 1); continue; }
    const [x, y] = iso(f.x, f.y);
    if (f.t === 'pat') { light2(c, x, y - 8, 60 * (1 - a), .9 * (1 - a)); for (let k = 0; k < 9; k++) { const r = (8 + k % 3 * 7) * Math.sqrt(a); ell(c, `rgba(${k % 2 ? '96,78,62' : '150,132,110'},${.7 * (1 - a)})`, x + Math.cos(k * .7) * r, y + Math.sin(k * .7) * r * .5 - 26 * a * (k % 3), 5 + 7 * a, 4 + 6 * a); } continue; }
    if (f.m === 'kursun' || f.m === 'gulle') {   // namlu alevi, iz ve gülle
      const [p, q] = iso(f.tx, f.ty), h = f.h || (f.m === 'gulle' ? 20 : 17), g = f.m === 'gulle', X = x + (p - x) * a, Y = y + (q - y) * a - h * (1 - a) - 8 * a - (g ? Math.sin(a * 3.14) * 14 : 0), n = Math.hypot(p - x, q - y) || 1, d = [(p - x) / n, (q - y) / n], w = g ? 20 : 9;
      if (a < .45) { light2(c, x + d[0] * w, y - h + d[1] * w, g ? 34 : 17, .9 * (1 - a * 2)); ell(c, `rgba(226,220,210,${.5 - a})`, x + d[0] * (w + a * 14), y - h + d[1] * (w + a * 14) - a * 10, (g ? 9 : 4) * (.6 + a), (g ? 7 : 3) * (.6 + a)); }
      if (g) ell(c, '#241d1c', X, Y, 2.6, 2.6); else line(c, 'rgba(255,232,170,.9)', 1.3, X, Y, X - d[0] * 16, Y - d[1] * 16); continue;
    }
    if (f.t === 'arrow') { const [p, q] = iso(f.tx, f.ty), h = (f.h || 16) * (1 - a) + 10 * a + Math.sin(a * 3.14) * 16, X = x + (p - x) * a, Y = y + (q - y) * a - h, n = Math.hypot(p - x, q - y) || 1; if (f.tas) ell(c, '#8d8270', X, Y, 2.4, 2.2); else { const l = f.m === 'dev' ? 24 : 11; line(c, f.m === 'dev' ? '#8a6239' : '#f4e6c2', f.m === 'dev' ? 3 : 1.8, X, Y, X - (p - x) / n * l, Y - (q - y) / n * l); } }
    if (f.t === 'puff') for (let k = 0; k < 7; k++) ell(c, `rgba(220,200,160,${.6 * (1 - a)})`, x + Math.cos(k * .9) * (f.r || 14) * a, y + Math.sin(k * .9) * (f.r || 14) * .5 * a - 8 * a, 5 * (1 + a), 4 * (1 + a));
    if (f.t === 'bolt') { line(c, `rgba(255,236,160,${1 - a})`, 3, x + 8, y - 300, x - 9, y - 190, x + 7, y - 110, x - 5, y - 50, x, y - 6); ell(c, `rgba(255,200,80,${.6 * (1 - a)})`, x, y, 24 * a, 12 * a); }
    if (f.t === 'ping') { c.strokeStyle = f.c || '#fff3c8'; c.globalAlpha = 1 - a; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, (18 * (1 - a) + 3) * (f.r || 1), (9 * (1 - a) + 1.5) * (f.r || 1), 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (f.t === 'txt') { c.globalAlpha = 1 - a * a; c.font = '700 13px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; c.strokeStyle = 'rgba(44,18,12,.9)'; c.lineWidth = 3; c.strokeText(f.s, x, y - 34 - a * 22); c.fillStyle = f.c || '#fff3c8'; c.fillText(f.s, x, y - 34 - a * 22); c.globalAlpha = 1; }
  }
  const dy = dark(); if (!calm && z > .65 && dy < .5) { c.globalAlpha = .3 * (1 - dy * 2); for (let i = 0; i < 5; i++) { const w = 2 * N * TW + 900, x = (i * 937 + t * 11) % w - N * TW - 450, y = (i * 613) % (2 * N * TH); if (x + 720 > vx0 && x < vx1 && y + 360 > vy0 && y < vy1) c.drawImage(cloud(), x, y, 720, 360); } c.globalAlpha = 1; }
  // sis
  if (t - fogOld > .25) { fogOld = t; fogUpdate(); }
  c.imageSmoothingEnabled = true; c.drawImage(fogW, -N * TW, 0, 2 * N * TW, 2 * N * TH);
  // yerleştirme hayaleti
  if (ui.ghost) { const { k, x, y } = ui.ghost, s = B[k].s, ok = canPlace(k, x, y) && can(B[k].c), [a, b] = iso(x + s / 2, y + s / 2), q = s * TW; poly(c, ok ? 'rgba(190,220,90,.45)' : 'rgba(230,60,30,.5)', a, b - q / 2, a + q, b, a, b + q / 2, a - q, b); c.globalAlpha = .75; KT = BEN; if (k === 'tapinak') drawTemple(c, a, b, 1, []); else blit(c, k === 'tarla' ? BS.tarla(2) : klanSpr(bSpr({ k, id: 0, team: BEN }), BEN, seritAd(k)), a, b); c.globalAlpha = 1; }
  if (ui.one && ui.one.ra) { const [a, b] = iso(...ui.one.ra); line(c, '#6b4320', 2, a, b, a, b - 24); poly(c, '#d8402c', a, b - 24, a + 14, b - 19, a, b - 14); }
  // gün batımı ve gece
  const dk = dark(); c.setTransform(1, 0, 0, 1, 0, 0);
  const hr = tod(), warm = Math.max(0, 1 - Math.abs(hr - (NIGHT0 - .07)) / .1, 1 - Math.abs(hr - .04) / .06); if (warm > .01) { c.fillStyle = `rgba(255,124,70,${.09 * warm})`; c.fillRect(0, 0, cv.width, cv.height); }
  if (dk > .01) {
    const q = nightX, w = nightC.width, h = nightC.height; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.fillStyle = `rgba(20,14,54,${.72 * dk})`; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { const [sx, sy] = toScr(x, y), R = r * TW * 1.25 * z / 4; q.save(); q.translate(sx / 4, sy / 4); q.scale(1, .55); const g = q.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.55, `rgba(0,0,0,${a * .75})`); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(-R, -R, R * 2, R * 2); q.restore(); };
    const fl = calm ? 1 : 1 + Math.sin(t * 7) * .012 + Math.sin(t * 11.3) * .01;
    if (G.lit) hole(HX + .5, HY + .5, lightR() * 1.15 * fl, .84); for (const k of KLAR) if (k.t !== BEN && !k.oldu && k.G.lit && gorur(k)) hole(k.x + .5, k.y + .5, 9 * fl, .74); for (const b of G.blds) { const r = isikli(b); if (r) hole(b.x + b.s / 2, b.y + b.s / 2, r * 1.15 * fl, .72); } for (const b of G.blds) if (b.team === 1) hole(b.x + 1, b.y + 1, 3, .6);
    c.imageSmoothingEnabled = true; c.drawImage(nightC, 0, 0, cv.width, cv.height);
    if (G.lit) { const [sx, sy] = toScr(HX + .5, HY + .5), R = lightR() * TW * z * fl; c.save(); c.setTransform(DPR, 0, 0, DPR * .55, DPR * sx, DPR * sy); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(255,128,84,${.11 * dk})`); g.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore(); }
    base(); if (G.lit) for (const b of G.blds) if (isikli(b)) { const [x, y] = iso(b.x + b.s / 2, b.y + b.s / 2), f = calm ? 1 : .9 + Math.sin(t * 6 + b.id) * .1; const R = bLight(b) * TW; if (x > vx0 - R && x < vx1 + R && y > vy0 - R && y < vy1 + R) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(.07 * dk * f, 0, 1); c.drawImage(glow(), x - R, y - R * .55, R * 2, R * 1.1); c.restore(); if (b.k !== 'tapinak') light2(c, x, y + (b.k === 'kule' ? -70 : 2), b.k === 'ates' ? 60 : 22, .5 * dk * f); } }
    for (const u of G.units) if (u.k === 'saman' && u.team === BEN) { const [x, y] = iso(...at(u)); light2(c, x + 7 * u.f, y - 26, 30, .7 * dk); }
    if (!calm && z > .65 && se < 3) for (const d of DEC) if (d[2] === 'ot' && G.vis[ix(d[0] | 0, d[1] | 0)]) { const p = Math.sin(t * 1.3 + d[0] * 9 + d[1] * 5); if (p < .2) continue; const [x, y] = iso(d[0], d[1]); if (on(x, y)) { const X = x + Math.sin(t * .7 + d[0]) * 16, Y = y - 16 + Math.sin(t * .9 + d[1]) * 9; light2(c, X, Y, 7, p * dk); ell(c, `rgba(240,255,150,${p * dk})`, X, Y, 1.1, 1.1); } }
  }
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!calm && (se === 3 || se === 2)) {   // kar ve savrulan yaprak
    c.fillStyle = se === 3 ? 'rgba(255,255,255,.8)' : 'rgba(216,132,48,.75)'; const n = se === 3 ? 90 : 16;
    for (let i = 0; i < n; i++) { const r = 1 + i % 3 * .7, x = ((i * 137.5 + Math.sin(t * .8 + i) * 26 + t * (se === 3 ? 14 : 46) - cam.x * z * .4) % W + W) % W, y = ((i * 71.3 + t * (34 + i % 5 * 9) - cam.y * z * .4) % H + H) % H; if (se === 3) { c.fillRect(x, y, r * 1.4, r * 1.4); } else { c.beginPath(); c.ellipse(x, y, 4, 1.8, t * 2 + i, 0, 7); c.fill(); } }
  }
  drawWeather(c, t);
  for (const s of ui.sal) {   // saldırı yeri: yere yayılan kırmızı halka ve üstünde işaret
    const [x, y] = toScr(s.x, s.y); if (x < -80 || y < -80 || x > W + 80 || y > H + 80) continue; const k = Math.max(.7, z);
    for (const o of calm ? [.5] : [0, .5]) { const q = calm ? .5 : (t * .8 + o) % 1; c.globalAlpha = calm ? .9 : 1 - q; c.strokeStyle = '#ff3a1c'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(x, y, (16 + 44 * q) * k, (8 + 22 * q) * k, 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
    const Y = y - 74 * k - (calm ? 0 : Math.abs(Math.sin(t * 4)) * 6); c.fillStyle = '#e33d1e'; c.strokeStyle = '#fff3c8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, Y + 21); c.lineTo(x - 7, Y + 11); c.arc(x, Y, 13, 2.13, 1.01); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 1.8, Y - 8, 3.6, 9); c.fillRect(x - 1.8, Y + 3.5, 3.6, 3.6);
  }
  if (ui.box) { const b = ui.box; c.fillStyle = 'rgba(255,243,200,.14)'; c.strokeStyle = '#fff3c8'; c.lineWidth = 1.5; c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }
}
const dagGor = d => { for (let y = d.y - 1; y <= d.y + d.s; y++) for (let x = d.x - 1; x <= d.x + d.s; x++) if (inb(x, y) && G.exp[ix(x, y)]) return true; return false; };
// arkasında bizden biri varsa dağ saydamlaşır
function dagCiz(c, d, x, y) {
  const s = dagSpr(d); if (!s) return; let ar = 0; const g = s.w * .42; for (const u of G.units) if (u.team === BEN && u.x + u.y < d.x + d.y + d.s) { const [a, b] = iso(u.x, u.y); if (Math.abs(a - x) < g && b < y && b > y - s.oy * .82) { ar = 1; break; } }
  d.al = d.al === undefined ? 1 : d.al + clamp((ar ? .5 : 1) - d.al, -.06, .06); c.save(); c.globalAlpha = d.al; blit(c, s, x, y); c.restore();
}
function drawMini(m, sal = []) {
  const c = m.getContext('2d'), w = m.width, h = m.height, k = w / (2 * N); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2c1612'; c.fillRect(0, 0, w, h);
  c.imageSmoothingEnabled = true; c.drawImage(miniC, 0, 0, w, h); c.setTransform(k, h / (2 * N), -k, h / (2 * N), w / 2, 0);
  for (let i = 0; i < N * N; i++) { const n = G.node[i]; if (n && G.exp[i]) { c.fillStyle = { tree: '#5c6b2c', bush: '#b3263a', wheat: '#ecc25c', stone: '#fff8e4', flint: '#2b2a31', meat: '#8f3b2a' }[n.t]; c.fillRect(i % N, i / N | 0, 1, 1); } }
  for (const d of G.dag || []) if (d.gor) { c.fillStyle = '#6f6450'; c.beginPath(); c.arc(d.x + d.s / 2, d.y + d.s / 2, d.s * .52, 0, 7); c.fill(); c.fillStyle = '#d8cdb0'; c.beginPath(); c.arc(d.x + d.s * .4, d.y + d.s * .4, d.s * .26, 0, 7); c.fill(); }
  c.drawImage(fogC, 0, 0);
  for (const h of G.hoy || []) { c.fillStyle = '#8a6a3c'; c.beginPath(); c.arc(h.x + 2.5, h.y + 2.5, 2.7, 0, 7); c.fill(); }
  for (const b of G.blds) if (b.team === BEN || G.exp[ix(b.x, b.y)]) { c.fillStyle = G.kl && klan(b.team) ? RENK[b.team][0] : b.team !== BEN ? '#ff4a2c' : '#fff3c8'; c.fillRect(b.x - .4, b.y - .4, b.s + .8, b.s + .8); }
  for (const k of KLAR) if (!k.oldu && gorur(k)) { c.fillStyle = RENK[k.t][0]; c.strokeStyle = '#fff3c8'; c.lineWidth = .9; c.beginPath(); c.arc(k.x + .5, k.y + .5, 3.2 + (k.G.kut && !calm ? 1.6 + Math.sin(performance.now() / 180) * 1.6 : 0), 0, 7); c.fill(); c.stroke(); }
  for (const f of G.finds) if (G.exp[ix(f.x, f.y)]) { c.fillStyle = '#6ff0e0'; c.fillRect(f.x - 1, f.y - 1, 3, 3); }
  if (G.campT <= 0 && G.raidN) { c.fillStyle = '#ff4a2c'; c.fillRect(G.camp[0] - 1, G.camp[1] - 1, 3.5, 3.5); }
  if (G.fr && (G.raidT <= 30 || G.t < (G.frE || 0)) && Math.sin(performance.now() / 160) > -.4) for (const [x, y] of G.fr) { c.fillStyle = '#ff2c10'; c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); c.strokeStyle = '#fff3c8'; c.lineWidth = 1; c.stroke(); }
  for (const u of G.units) if (u.team === BEN || G.vis[ix(u.x | 0, u.y | 0)]) { c.fillStyle = G.kl && klan(u.team) ? RENK[u.team][0] : u.team === BEN ? '#ffb13d' : u.team === 1 || u.k === 'kurt' ? '#ff2c10' : '#e8d9b0'; c.fillRect(u.x - .7, u.y - .7, 1.5, 1.5); }
  for (const q of sal) { const p = calm ? .5 : performance.now() / 700 % 1; c.strokeStyle = '#ff2c10'; c.lineWidth = 1.4; c.beginPath(); c.arc(q.x, q.y, 2 + 5 * p, 0, 7); c.stroke(); c.fillStyle = '#ff2c10'; c.beginPath(); c.arc(q.x, q.y, 2, 0, 7); c.fill(); c.strokeStyle = '#fff3c8'; c.lineWidth = .7; c.stroke(); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.strokeStyle = '#fff3c8'; c.lineWidth = 2; const sx = w / (2 * N * TW), sy = h / (2 * N * TH); c.strokeRect((cam.x - W / 2 / cam.z) * sx + w / 2, (cam.y - H / 2 / cam.z) * sy, W / cam.z * sx, H / cam.z * sy);
}

// ---- giriş tablosu: alacakaranlıkta Göbeklitepe ----
let titC = null;
function drawTitle(cvs, t = 1) {
  const w = Math.round(cvs.clientWidth * DPR), h = Math.round(cvs.clientHeight * DPR); if (!w || !h) return; if (tabloVar) return gzTablo(cvs.getContext('2d'), w, h, t); if (cvs.width !== w || cvs.height !== h || !titC) { cvs.width = w; cvs.height = h; titC = mk(w, h); titleBack(titC.getContext('2d'), w, h); }
  const c = cvs.getContext('2d'), hz = h * .5, S = Math.min(w, h * 1.3) / 1000, px = w * .5, fx = px, fy = hz + 172 * S; c.drawImage(titC, 0, 0); const n = calm ? 1 : .88 + Math.sin(t * 7) * .06 + Math.sin(t * 12.3) * .05;
  for (let i = 0; i < 40; i++) { const x = (i * 397 % 997) / 997 * w, y = Math.pow((i * 211 % 409) / 409, 2) * hz * .5, k = calm ? .5 : .5 + Math.sin(t * (1 + i % 4 * .5) + i) * .4; ell(c, `rgba(255,238,206,${k * .8})`, x, y, (1 + i % 3 * .5) * S * 1.3, (1 + i % 3 * .5) * S * 1.3); }
  if (!calm) for (let i = 0; i < 5; i++) { const x = ((i * .037 + t * .012) % 1.2 - .1) * w, y = hz * (.42 + i * .025) + Math.sin(t * .6 + i) * 6 * S, f = Math.sin(t * 5 + i * 1.7) * 6 * S; line(c, 'rgba(60,20,34,.75)', 2.6 * S, x - 12 * S, y - f, x, y, x + 12 * S, y - f); }
  light2(c, fx, fy - 10 * S, 300 * S * n, .26 * n); light2(c, fx, fy - 40 * S, 110 * S * n, .35); smoke(c, fx, fy - 100 * S, t, 3.2 * S, 0);
  c.save(); c.translate(fx, fy); c.scale(S * 1.9, S * 1.9); flame(c, 0, 4, 1.45, t); c.restore();
  if (!calm) for (let i = 0; i < 26; i++) { const p = (t * (.16 + i % 5 * .03) + i * .137) % 1; ell(c, `rgba(255,${200 - p * 110 | 0},80,${(1 - p) * .95})`, fx + (Math.sin(t * 1.3 + i * 2.1) * 70 * p + (i % 7 - 3) * 7) * S, fy - (30 + p * 330) * S, 2.3 * S, 2.3 * S); }
}
function titleBack(c, w, h) {
  const r = rng(7), hz = h * .5, S = Math.min(w, h * 1.3) / 1000, px = w * .5, sunX = w * .74, sunY = hz - 34 * S;
  let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#2f1b45'); g.addColorStop(.3, '#74294c'); g.addColorStop(.6, '#c84c35'); g.addColorStop(.85, '#f3923f'); g.addColorStop(1, '#ffd07a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, 620 * S); g.addColorStop(0, 'rgba(255,190,90,.75)'); g.addColorStop(.3, 'rgba(255,130,50,.28)'); g.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 11; i++) { const a = -3.05 + i * .29, b = .025 + r() * .04, R = 900 * S; poly(c, 'rgba(255,180,100,.045)', sunX, sunY, sunX + Math.cos(a - b) * R, sunY + Math.sin(a - b) * R, sunX + Math.cos(a + b) * R, sunY + Math.sin(a + b) * R); } c.restore();
  for (let i = 0; i < 16; i++) { const x = r() * w, y = hz * (.3 + r() * .5), W = (90 + r() * 190) * S; ell(c, `rgba(${i % 2 ? '255,176,110' : '120,40,70'},.2)`, x, y, W, 5 * S + r() * 7 * S); ell(c, 'rgba(255,200,140,.16)', x + W * .3, y - 5 * S, W * .5, 4 * S); }
  ell(c, '#fff0c4', sunX, sunY, 60 * S, 60 * S);
  for (const [y, a, col, mist] of [[-34, 50, '#cf7447', '#e8955a'], [-12, 42, '#b05a3e', '#c96f48'], [10, 34, '#8f4238', '#a85540'], [36, 26, '#6d2c30', '#7d3834']]) { const f = x => hz + (y - Math.sin(x / S / 170 + a) * a * .6 - Math.sin(x / S / 71 + a * 2) * a * .25 - Math.sin(x / S / 23 + a) * a * .06) * S; g = c.createLinearGradient(0, hz + (y - a) * S, 0, hz + (y + 90) * S); g.addColorStop(0, col); g.addColorStop(1, mist); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, f(x)); c.lineTo(w, h); c.fill(); }
  const gy = x => { const u = x / w; return hz + (1 - u) * (1 - u) * 100 * S + 2 * u * (1 - u) * 10 * S + u * u * 110 * S; };
  g = c.createLinearGradient(0, hz, 0, h); g.addColorStop(0, '#9a5230'); g.addColorStop(.4, '#6b3220'); g.addColorStop(1, '#2c1214'); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.lineTo(0, hz + 100 * S); c.quadraticCurveTo(px, hz + 10 * S, w, hz + 110 * S); c.lineTo(w, h); c.fill();
  for (let i = 0; i < 900; i++) { const x = r() * w, y0 = gy(x) + 8 * S, y = y0 + Math.pow(r(), 1.6) * (h - y0), k = .5 + (y - hz) / h * 2.2; if (r() < .8) { const H = (6 + r() * 9) * S * k; line(c, r() < .4 ? 'rgba(255,170,90,.2)' : 'rgba(30,10,12,.3)', 1.3 * S * k, x, y, x + (r() - .5) * 8 * S * k, y - H); } else { ell(c, 'rgba(40,16,14,.45)', x, y, 5 * S * k, 2.4 * S * k); ell(c, 'rgba(210,140,90,.35)', x - S * k, y - 1.4 * S * k, 3.4 * S * k, 1.4 * S * k); } }
  c.save(); c.translate(px, hz + 150 * S); c.scale(S * 1.1, S * 1.1);
  ell(c, 'rgba(30,10,10,.5)', 12, 10, 418, 86); ell(c, '#6a3421', 0, 0, 400, 78); ell(c, '#a5683c', 0, 4, 370, 68); const gl = c.createRadialGradient(0, 14, 0, 0, 14, 330); gl.addColorStop(0, 'rgba(255,170,80,.8)'); gl.addColorStop(1, 'rgba(255,120,40,0)'); c.save(); c.beginPath(); c.ellipse(0, 4, 370, 68, 0, 0, 7); c.clip(); c.fillStyle = gl; c.fillRect(-370, -80, 740, 170); for (let i = 0; i < 120; i++) ell(c, r() < .5 ? 'rgba(255,220,150,.16)' : 'rgba(90,40,20,.18)', r() * 740 - 370, r() * 136 - 64, 8 + r() * 16, 3 + r() * 4); c.restore();
  const wall = []; for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283; if (a > 1.2 && a < 1.94) continue; wall.push([Math.cos(a) * 386, 2 + Math.sin(a) * 73]); } const back = wall.filter(p => p[1] < 24).sort((a, b) => a[1] - b[1]), front = wall.filter(p => p[1] >= 24).sort((a, b) => a[1] - b[1]); const st = P => { for (const [x, y] of P) { const z = 17 + r() * 6; ell(c, '#4a2418', x, y + 4, z, z * .6); poly(c, '#8a5a3a', x - z, y, x + z, y, x + z * .9, y - 15, x - z * .9, y - 15); ell(c, y < 24 ? '#d49a66' : '#b07a50', x, y - 15, z * .92, z * .46); } }; st(back);
  const ks = Object.keys(TOT); [[-190, -52, 122], [190, -52, 122], [-300, -20, 130], [300, -20, 130]].forEach((p, i) => tpillar(c, ...p, ks[i + 3])); tpillar(c, -92, -6, 270, 'tilki'); tpillar(c, 92, -6, 270, 'boga'); st(front);
  c.restore(); c.save(); c.translate(px, hz + 172 * S); c.scale(S * 1.9, S * 1.9); for (const [x, y] of [[-22, 0], [-14, 6], [0, 8], [14, 6], [22, 0]]) stones(c, [[x, y]], 6, 4); c.restore();
  c.save(); c.translate(px, hz + 176 * S); c.scale(S * 2.5, S * 2.5); const old = G, o2 = far; far = false; FLAT = true; G = { t: 0 };
  for (const [x, y, f, k, id] of [[-104, 6, 1, 'okcu', 5], [80, 12, -1, 'mizrak', 1], [-74, 14, 1, 'saman', 2], [106, 20, -1, 'kopek', 6], [132, 8, -1, 'insan', 4], [-134, 14, 1, 'insan', 3]]) { const u = { x: (x / TW + y / TH) / 2, y: (y / TH - x / TW) / 2, f, k, id, team: 0, st: 'idle' }; drawUnit(c, u, 0); } G = old; far = o2; FLAT = false; c.restore();
  g = c.createRadialGradient(px, h * .55, Math.min(w, h) * .4, px, h * .55, Math.max(w, h) * .75); g.addColorStop(0, 'rgba(24,6,16,0)'); g.addColorStop(1, 'rgba(24,6,16,.55)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
