'use strict';
// Dünya haritasının çizimi: Akdeniz'den Batman'a. Yer şekilleri gerçeğe yakın, uzaklıklar temsilidir.
const DW = 1000, DH = 520;
const TOROS = [[40, 330, 40], [120, 322, 42], [205, 318, 46], [280, 285, 50], [360, 268, 54], [430, 226, 52], [500, 178, 50], [575, 146, 46], [640, 146, 34], [720, 112, 44], [800, 104, 46], [880, 84, 50], [1000, 70, 60], [470, 268, 32], [452, 312, 24], [380, 112, 26], [292, 186, 17], [812, 238, 30], [700, 226, 13], [820, 318, 13], [560, 60, 40], [480, 60, 30]];   // x, y, genişlik
const FIRAT = [720, -10, 700, 40, 640, 62, 606, 96, 612, 142, 566, 176, 554, 222, 560, 280, 548, 340, 582, 396, 640, 404, 716, 446, 800, 470, 880, 530];
const DICLE = [716, 128, 752, 146, 806, 178, 838, 208, 890, 206, 940, 216, 978, 262, 1010, 320];
const KIZIL = [470, 0, 430, 60, 372, 78, 318, 96, 262, 104, 222, 84, 190, 30, 196, -10];
const DENIZ = [-10, 420, 60, 398, 130, 402, 184, 440, 232, 424, 270, 388, 318, 368, 366, 384, 410, 398, 436, 376, 462, 392, 440, 432, 452, 474, 444, 530, -10, 530];
let dZemin = null;
function smooth(c, p, kapa) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length - 2; i += 2) { const e = i + 2 >= p.length - 1; c.quadraticCurveTo(p[i], p[i + 1], e ? p[i + 2] : (p[i] + p[i + 2]) / 2, e ? p[i + 3] : (p[i + 1] + p[i + 3]) / 2); } c.lineTo(p[p.length - 2], p[p.length - 1]); if (kapa) c.closePath(); }
function dunyaZemin() {
  if (dZemin) return dZemin;
  const n1 = noise(71, 90), n2 = noise(72, 34), n3 = noise(73, 13), n4 = noise(74, 5), w = DW, h = DH, H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0; const wx = x + (n2(x, y) - .5) * 34, wy = y + (n2(y + 300, x) - .5) * 30;
    for (const [a, b, r] of TOROS) { const d = ((wx - a) ** 2 + ((wy - b) * 1.25) ** 2) / (r * r * 1.9); if (d < 6) m = Math.max(m, Math.exp(-d) * Math.min(1, r / 38)); }
    const wo = (n3(x * .8, y * .8) - .5) * 26, u = x * .82 + y * .57 + wo, v = 620 - x * .57 + y * .82 + (n3(y + 60, x * .7) - .5) * 26, sirt = 1 - Math.abs(n2(u * 1.5, v * 1.9) * 2 - 1), k = 1 - Math.abs(n1(u * 1.7, v * 2.2) * 2 - 1);
    H[y * w + x] = n1(x, y) * 13 + n2(x, y) * 6 + n4(x, y) * .7 + m * (22 + sirt * sirt * 24 + k * k * 34 + n3(u, v) * 9);
  }
  const c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, z = H[i], gx = (H[Math.min(i + 1, w * h - 1)] - H[Math.max(0, i - 1)]), gy = (H[Math.min(i + w, w * h - 1)] - H[Math.max(0, i - w)]), hs = clamp(1 - gx * .085 - gy * .075, .45, 1.45);
    const kur = clamp((y - 250) / 260 + (n1(x, y) - .5) * .5, 0, 1), ye = clamp((n2(x + 90, y) - .35) * 1.6, 0, 1);
    let r = 160 + kur * 50 - ye * 26, gg = 156 + kur * 22 - ye * 6, b = 88 + kur * 32 - ye * 14;                       // yeşil bozkırdan güney kuraklığına
    const d = clamp((z - 24) / 22, 0, 1), kar = clamp((z - 62) / 10, 0, 1); r += (142 - r) * d; gg += (132 - gg) * d; b += (108 - b) * d; r += (240 - r) * kar; gg += (240 - gg) * kar; b += (236 - b) * kar;
    D[i * 4] = r * hs; D[i * 4 + 1] = gg * hs; D[i * 4 + 2] = b * hs; D[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0); g.lineJoin = g.lineCap = 'round';
  const su = (p, k) => { for (const [s, v] of [['rgba(120,150,78,.4)', k + 12], ['rgba(74,120,110,.55)', k + 3], ['#3f8f9c', k], ['rgba(150,214,214,.5)', k * .3]]) { smooth(g, p); g.strokeStyle = s; g.lineWidth = v; g.stroke(); } };
  su(KIZIL, 4); su(DICLE, 5.5); su(FIRAT, 7);
  for (const [x, y, a, b2, r] of [[204, 124, 26, 13, 1.1], [54, 268, 16, 26, .2]]) { ell(g, 'rgba(226,222,196,.7)', x, y, a + 5, b2 + 5, r); ell(g, '#58a3a8', x, y, a, b2, r); }
  smooth(g, DENIZ, 1); g.strokeStyle = 'rgba(240,226,178,.75)'; g.lineWidth = 9; g.stroke(); const q = g.createLinearGradient(0, 380, 0, 520); q.addColorStop(0, '#3f97a4'); q.addColorStop(1, '#1f5872'); g.fillStyle = q; g.fill();
  g.save(); smooth(g, DENIZ, 1); g.clip(); for (let i = 1; i < 4; i++) { smooth(g, DENIZ, 1); g.strokeStyle = `rgba(190,232,226,${.2 / i})`; g.lineWidth = 16 * i; g.stroke(); } const f = rng(9); for (let i = 0; i < 130; i++) { const x = f() * 460, y = 400 + f() * 120; line(g, 'rgba(214,240,236,.22)', 1.2, x, y, x + 5 + f() * 9, y); } g.restore();
  const t = rng(31); for (let i = 0; i < 2600; i++) { const x = t() * w, y = t() * h, z = H[(y | 0) * w + (x | 0)], ku = n2(x + 90, y); if (ku < .5 + y / 1500 || z > 58 || z < 9) continue; const s = 1.5 + t() * 1.6; ell(g, 'rgba(40,44,22,.3)', x + 1.4, y + 1.2, s * 1.2, s * .6); ell(g, t() < .5 ? '#6b8038' : '#587030', x, y - s * .6, s, s * 1.15); ell(g, 'rgba(178,190,96,.55)', x - s * .3, y - s, s * .45, s * .45); }
  // ağaç suya taşmasın: denizi üstten yeniden boya
  g.save(); smooth(g, DENIZ, 1); g.fillStyle = q; g.fill(); g.restore();
  return dZemin = c;
}
const yolOrta = (a, b) => [(a.x + b.x) / 2 + (b.y - a.y) * .08, (a.y + b.y) / 2 - Math.abs(b.x - a.x) * .13];
function yolda(a, b, t) { const [mx, my] = yolOrta(a, b), s = 1 - t; return [s * s * a.x + 2 * s * t * mx + t * t * b.x, s * s * a.y + 2 * s * t * my + t * t * b.y]; }
function dKoy(c, x, y, n, ev) {      // küçük köy; ev: oyuncunun ocağı
  ell(c, 'rgba(52,34,16,.32)', x, y + 3, 21, 9); ell(c, 'rgba(188,150,98,.55)', x, y + 1, 19, 8); const r = rng(n * 77 + 5), L = [[-10, -1], [9, 0], [0, 4], [-3, -5], [13, -5]].slice(0, ev ? 3 : 3 + (r() * 3 | 0)).sort((a, b) => a[1] - b[1]);
  for (const [a, b] of L) { const X = x + a, Y = y + b; ell(c, 'rgba(40,24,10,.35)', X + 2, Y + 1, 6.4, 2.6); c.fillStyle = '#e2cfa0'; c.fillRect(X - 4.6, Y - 4.6, 9.2, 5); ell(c, '#c9b381', X, Y + .3, 4.6, 1.6); c.fillStyle = '#4a2a18'; c.fillRect(X - 1.2, Y - 3.4, 2.4, 4.4); poly(c, '#c1913f', X - 6.8, Y - 4, X, Y - 12.5, X + 6.8, Y - 4); poly(c, '#e0b75f', X - 6.8, Y - 4, X, Y - 12.5, X - .6, Y - 3.6); }
}
function dunyaCiz(cv, sec, t = 0) {
  const c = cv.getContext('2d'), k = cv.width / DW; c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(dunyaZemin(), 0, 0);
  const ev = VADI[G.site], bil = i => i === G.site || tanidik(i);
  // bilinmeyen topraklar
  const m = dunyaCiz.m || (dunyaCiz.m = mk(500, 260)), g = m.getContext('2d'); g.setTransform(.5, 0, 0, .5, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, DW, DH); g.fillStyle = 'rgba(48,26,24,.78)'; g.fillRect(0, 0, DW, DH); g.globalCompositeOperation = 'destination-out';
  VADI.forEach((v, i) => { if (!bil(i)) return; const r = i === G.site ? 170 : 125, q = g.createRadialGradient(v.x, v.y, r * .45, v.x, v.y, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(v.x - r, v.y - r, r * 2, r * 2); }); c.drawImage(m, 0, 0, DW, DH);
  const rota = (i, s, w, d) => { const b = VADI[i], [mx, my] = yolOrta(ev, b); c.setLineDash(d); c.lineCap = 'round'; c.beginPath(); c.moveTo(ev.x, ev.y); c.quadraticCurveTo(mx, my, b.x, b.y); c.strokeStyle = 'rgba(50,22,12,.5)'; c.lineWidth = w + 2.5; c.stroke(); c.strokeStyle = s; c.lineWidth = w; c.stroke(); c.setLineDash([]); };
  if (sec !== null && sec !== G.site && bil(sec)) rota(sec, '#ffe9b0', 2.6, [2, 8]); for (const v of new Set(G.w.e.map(e => e.v))) rota(v, G.w.e.some(e => e.v === v && e.k === 'dus') ? '#ff6a48' : '#ffd25e', 2.6, [8, 7]);
  c.textAlign = 'center'; c.lineJoin = 'round'; const yaz = (s, x, y, f, p = 700, z = 17) => { c.font = `${p} ${z}px "Alegreya Sans",sans-serif`; c.strokeStyle = 'rgba(44,18,12,.85)'; c.lineWidth = 4.5; c.strokeText(s, x, y); c.fillStyle = f; c.fillText(s, x, y); };
  c.globalAlpha = .8; for (const [s, x, y, a] of [['Akdeniz', 330, 460, 0], ['Toroslar', 226, 300, 0], ['Fırat', 536, 262, -1.45], ['Dicle', 944, 268, .95]]) { c.save(); c.translate(x, y); c.rotate(a); c.font = 'italic 500 16px "Alegreya Sans",sans-serif'; c.fillStyle = '#fff4d4'; c.strokeStyle = 'rgba(40,30,20,.5)'; c.lineWidth = 3; c.strokeText(s, 0, 0); c.fillText(s, 0, 0); c.restore(); } c.globalAlpha = 1;
  VADI.forEach((v, i) => {
    if (!bil(i)) { ell(c, 'rgba(253,240,216,.2)', v.x, v.y, 13, 13); yaz('?', v.x, v.y + 7, '#e9cfa4', 800, 20); return; }
    const o = G.w.c[i], renk = i === G.site ? '#ff8a2b' : oyuncu(i) ? (cevDost(oyuncu(i)) ? '#ffd25e' : '#7fd0ff') : o.al ? '#ffd25e' : o.r >= 40 ? '#9ed06a' : o.r > -40 ? '#f3e2bd' : '#ff5a3a';
    c.beginPath(); c.ellipse(v.x, v.y + 1, 25, 11.5, 0, 0, 7); c.strokeStyle = 'rgba(44,18,12,.6)'; c.lineWidth = i === sec ? 7 : 5; c.stroke(); c.strokeStyle = renk; c.lineWidth = i === sec ? 4.5 : 2.6; c.stroke();
    dKoy(c, v.x, v.y, i, i === G.site); if (i === G.site) { c.save(); c.translate(v.x, v.y + 2); flame(c, 0, 0, .62, t + 1); c.restore(); }
    yaz(klanAdi(i), v.x, v.y + 29, i === G.site ? '#ffd9a0' : oyuncu(i) ? '#bfe8ff' : '#fff6e0', 800);
  });
  for (const e of G.w.e) {        // yoldakiler
    let p = clamp((G.t - e.t0) / Math.max(1, e.t1 - e.t0), 0, 1); if (e.d || e.k === 'dus') p = 1 - p; const [x, y] = yolda(ev, VADI[e.v], p), sol = (VADI[e.v].x > ev.x) === !(e.d || e.k === 'dus') ? 1 : -1, n = Math.min(4, e.u.length || e.a);
    for (let i = n - 1; i >= 0; i--) { c.save(); c.translate(x - sol * (i - (n - 1) / 2) * 11, y + (i % 2) * 4); c.scale(1.05 * sol, 1.05); const u = e.u[i] || { k: i % 3 === 2 ? 'rokcu' : 'rmizrak', id: i + 3, team: 1 }; const s = unitSpr({ ...u, x: 0, y: 0, f: 1, yk: 1, px: undefined, st: 'move', mv: 1, tt: i, cr: null, ca: 0 }, t + i); shadow(c, 0, 0, 7, 3.4); c.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); c.restore(); }
  }
}
const dunyaVur = (x, y) => { let b = null, bd = 44; VADI.forEach((v, i) => { const d = Math.hypot(v.x - x, v.y + 6 - y); if (d < bd) { bd = d; b = i; } }); return b; };
