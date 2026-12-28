'use strict';
// Önceden çizilmiş görseller: modeller Blender'da kuruldu (araclar/gorsel), oyunun açısından resmi çekildi, gorsel/*.js içinde atlas olarak durur.
// Yüklenene kadar ya da yüklenemezse oyun eski, elle çizilen görsellerle sürer.
const GS = new Map(), GZD = {};   // anahtar -> [resim, x, y, w, h, ox, oy]
let gzHazir = false;
const gzVar = k => GS.has(k);
// Çağ atlasları (cag9 … cag14, kışlıkları k ile biter) ve dağlar gerektikçe yüklenir; o zamana kadar bir önceki görsel durur.
// GZA: görselin hangi atlastan geldiği, GZT: atlasın son istendiği an. Bellek şişmesin diye uzun süredir istenmeyen çağ bırakılır.
const GZA = new Map(), GZT = new Map(); let gzGeldi = () => { };
function gzIste(ad) { const n = performance.now(); if (GZT.has(ad)) { GZT.set(ad, n); return true; } gzYukle(ad); return false; }
function gzBirak() {
  const L = [...GZT].filter(([a, t]) => /^cag/.test(a) && performance.now() - t > 40000).sort((a, b) => a[1] - b[1]); let n = [...GZT.keys()].filter(a => /^cag/.test(a)).length;
  for (const [ad] of L) { if (n-- <= 6) return; const R = new Set(); for (const [k, a] of GZA) if (a === ad) { R.add(GS.get(k)[0]); GS.delete(k); GZA.delete(k); } for (const m of R) m.close?.(); GZT.delete(ad); delete GZD[ad]; }
}
function gzYukle(ad) {
  return GZD[ad] || (GZD[ad] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = `gorsel/${ad}.js?v=${VER}`; s.onload = ok; s.onerror = no; document.head.append(s); }).then(async () => {
    const R = await Promise.all(self.GZ[ad].map(async a => { let m = new Image(); m.src = a.im; await m.decode(); try { m = await createImageBitmap(m); } catch (e) { /* resmin kendisi kullanılır */ } return [m, a.k]; }));
    for (const [m, L] of R) for (const k in L) { GS.set(k, [m, ...L[k]]); GZA.set(k, ad); }   // hepsi birden: yarım yüklü atlasla çizim olmaz
    delete self.GZ[ad]; GZT.set(ad, performance.now()); if (/^(cag|dag)/.test(ad)) { for (const [, L] of R) for (const k in L) delete SP[k]; UF.clear(); gzBirak(); gzGeldi(); return true; }
    for (const k in SP) if (ad !== 'kis' || k.endsWith('*')) delete SP[k]; UF.clear(); return true;
  }).catch(() => { console.warn('görsel yüklenemedi: ' + ad); setTimeout(() => { delete GZD[ad]; }, 20000); return false; }));
}
function gzBasla(bitti) { return Promise.all(['bina', 'zemin', 'halk', 'asker'].map(gzYukle)).then(() => { gzHazir = true; bitti(); }); }
// atlastan tek görsel: c 3 kat, l 1 kat, s gölge için siyah silüet
function gzKes(k, sert) {
  const [m, X, Y, w, h, ox, oy, q3 = 3] = GS.get(k), c = mk(w, h), W = Math.ceil(w / q3), H = Math.ceil(h / q3), l = mk(W, H), y = l.getContext('2d'); c.getContext('2d').drawImage(m, X, Y, w, h, 0, 0, w, h);
  y.imageSmoothingQuality = 'high'; y.drawImage(m, X, Y, w, h, 0, 0, w / q3, h / q3); let s;
  if (sert) s = silh(c, W, H); else { s = mk(W, H); const q = s.getContext('2d'); q.drawImage(l, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillRect(0, 0, W, H); }
  return { c, l, s, w: w / q3, h: h / q3, ox: ox / q3, oy: oy / q3, g: 1 };
}
// yapı ve doğa; K kışın * ile biter
function gzAl(K) {
  K = K.replace(/^(bahce|elma)10/, (_, a) => a + '11').replace(/^(bahce|elma)13/, (_, a) => a + '03');   // kışın meyve olmaz
  if (GS.has(K)) return gzKes(K, true); if (!K.endsWith('*')) return null;
  const k = K.slice(0, -1), a = GZA.get(k) || ''; gzIste(/^(cag|dag)/.test(a) ? a + 'k' : 'kis'); return GS.has(k) ? gzKes(k, true) : null;
}
// Klasik çağdan sonraki mimari: k basamağının (5 … 10) çizilmiş yapısı; atlas gelmediyse null
function donemSpr(k, ad) { if (k < 5 || !gzHazir || !gzIste('cag' + (k + 4)) || !GS.has(ad)) return null; const s = spr(ad, 0, 0, 0, 0); s.sa = ad.replace(/^(ev(?:10|[5-9]))\d$/, '$1'); return s; }
// ---- birimler: 5 yön çizili, öteki 3'ü aynalanır ----
const HALK = ['e0', 'k0', 'e1', 'k1'], GZK = { dur: 1, yuru: 8, kes: 6, topla: 4, bic: 4, zip: 4, vur: 4 };
// yeni çağ birimi -> [atlası, atlas gelene kadar yerine çizilen]
const GZB = { lejyoner: [9, 'demir'], balista: [9, 'zirhli'], arbaletci: [10, 'okcu'], sovalye: [10, 'zirhli'], tufekli: [11, 'okcu'], top: [11, 'zirhli'], piyade: [12, 'demir'], tank: [13, 'zirhli'], asker: [14, 'demir'], tank2: [14, 'zirhli'] };
const gzHalk = u => { const a = gOf(u.team).age; if (a > 8) { const s = a > 13 ? 9 : Math.min(a, 12) - 4; if (gzIste('cag' + (a > 13 ? 14 : Math.min(a, 12)))) return 'ek'[u.id % 2] + s; } return HALK[u.id % 4]; };
const gzAd = u => u.k === 'insan' ? gzHalk(u) : GZB[u.k] ? gzIste('cag' + GZB[u.k][0]) ? u.k : GZB[u.k][1] : u.k === 'yilki' ? 'yilki' + u.id % 3 : u.k === 'kopek' ? 'kopek' + u.id % 2 : HIDE[u.k] ? u.k : u.k + '0';
function gzYon(u, dx, dy) {   // karo yönü -> çizili yön (0 bize doğru … 4 bizden öteye) ve ayna
  const s = dx - dy, r = Math.hypot(dx, dy); if (r < .004) return; const f = Math.abs(s) < r * .15 ? u.f || 1 : s < 0 ? -1 : 1, a = Math.atan2(-(dx + dy), Math.abs(s)) / Math.PI * 4 + 2;
  if (u.yk === undefined || Math.abs(a - u.yk) > .62) u.yk = clamp(Math.round(a), 0, 4); u.f = f;
}
function gzBirim(u, t) {
  const ad = gzAd(u); if (!GS.has(ad + '/dur0/1')) return null;
  if (!u.dt || t - u.dt > .1) { u.dt = t; yonBul(u); }
  const ar = U[u.k].ar && ad === u.k, man = !!HIDE[u.k], yk = u.yk === undefined ? 1 : u.yk, dt = u.sw ? G.t - u.sw : 9, i = (n, v) => Math.floor((t * v + u.id * .37) % 1 * n); let h = 'dur', n = 0, yk2 = '';
  if (ar) { if (dt < .22) { h = 'vur'; n = 1; } } else if (u.mv) { h = 'yuru'; n = i(8, 1.75); }
  else if (!man) { if (dt < .25) { h = 'vur'; n = 1; } else if (u.act && u.st === 'attack') h = 'vur'; if (!GS.has(`${ad}/${h}${n}/${yk}`)) { h = 'dur'; n = 0; } }
  else if (u.k === 'insan') { if (u.act && (u.st === 'gather' || u.st === 'build' || u.st === 'attack')) { h = { b: 'zip', e: 'topla', f: 'bic' }[alet(u)] || 'kes'; n = i(GZK[h], h === 'kes' ? 1.35 : .8); } }
  else if (dt >= 0 && dt < .42) { h = 'vur'; n = 1 + (dt / .14 | 0); } else if (u.act && u.st === 'attack') h = 'vur';
  if (u.k === 'insan' && (h === 'dur' || h === 'yuru') && (u.ca > 1 || u.cr === 'su' && u.act)) { const y = yukR(u); if (GS.has(`yuk/${y}/${yk}`)) yk2 = y; }
  const kr = G.kl && klan(u.team) ? u.team + 1 : 0, K = `${ad}/${h}${n}/${yk}` + (yk2 && '+' + yk2) + (kr ? '~' + kr : ''); let s = UF.get(K); if (s) { s.t = t; return s; }
  if (UF.size > (KLAR.length > 4 ? UMAX * 3 : UMAX)) { const L = [...UF].sort((p, q) => p[1].t - q[1].t); for (let i = 0; i < L.length / 3; i++) UF.delete(L[i][0]); }
  s = yk2 ? gzYuklu(`${ad}/${h}${n}/${yk}`, `yuk/${yk2}/${yk}`, yk > 1) : gzKes(`${ad}/${h}${n}/${yk}`); if (kr) gzBoya(s.c, RENK[u.team][0], !!GZB[u.k] || /^[ek][5-9]$/.test(ad)); s = gzKenar(s); s.t = t; UF.set(K, s); return s;
}
// klan rengi: kumaştaki kırmızılar ve yeşiller klanın rengine döner, ışık gölge aynı kalır
function gzBoya(c, r, al) {   // al: yalnız kırmızılar (haki üniforma ve zırh boyanmaz)
  const x = c.getContext('2d'), m = x.getImageData(0, 0, c.width, c.height), d = m.data, R = [1, 3, 5].map(i => parseInt(r.slice(i, i + 2), 16)), tp = Math.max(...R);
  for (let i = 0; i < d.length; i += 4) { const a = d[i], b = d[i + 1], e = d[i + 2]; if (d[i + 3] < 9) continue; const kz = a >= 56 && b <= a * .56 && e <= a * .62; if (!kz && (al || !(b > 40 && b > a * 1.05 && b > e * 1.04))) continue; const k = kz ? Math.min(1, (1 - b / a - .44) * 7) : Math.min(1, (b / a - 1.05) * 12), v = (kz ? a : b * 1.45) / tp; for (let j = 0; j < 3; j++) d[i + j] += (Math.min(255, R[j] * v) - d[i + j]) * k; }
  x.putImageData(m, 0, 0);
}
function gzKenar(a) {   // uzaktan seçilsin diye ince koyu kenar ve bir tutam büyük boy
  const w = a.c.width + 6, h = a.c.height + 6, g = mk(w, h), y = g.getContext('2d'), o = mk(w, h), x = o.getContext('2d'); y.drawImage(a.c, 3, 3); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1c0d08'; y.fillRect(0, 0, w, h);
  x.globalAlpha = .26; for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) x.drawImage(g, i, j); x.globalAlpha = 1; x.drawImage(a.c, 3, 3);
  const l = mk(Math.ceil(w / 3), Math.ceil(h / 3)), z = l.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(o, 0, 0, w / 3, h / 3); const k = 1.1; return { c: o, l, s: a.s, w: w / 3 * k, h: h / 3 * k, ox: (a.ox + 1) * k, oy: (a.oy + 1) * k, g: 1 };
}
function gzYuklu(a, b, ust) {   // sırtında yük taşıyan kişi: arkası dönükse yük üstte
  const A = GS.get(a), B = GS.get(b), ox = Math.max(A[5], B[5]), oy = Math.max(A[6], B[6]), w = Math.ceil(ox + Math.max(A[3] - A[5], B[3] - B[5])), h = Math.ceil(oy + Math.max(A[4] - A[6], B[4] - B[6])), c = mk(w, h), x = c.getContext('2d'), W = Math.ceil(w / 3), H = Math.ceil(h / 3), l = mk(W, H), y = l.getContext('2d'), s = mk(W, H), q = s.getContext('2d');
  for (const g of ust ? [A, B] : [B, A]) x.drawImage(g[0], g[1], g[2], g[3], g[4], ox - g[5], oy - g[6], g[3], g[4]);
  y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, w / 3, h / 3); q.drawImage(l, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillRect(0, 0, W, H); return { c, l, s, w: w / 3, h: h / 3, ox: ox / 3, oy: oy / 3, g: 1 };
}
function gzCeset(c, o, x, y, a, s) {   // önce sendeler, sonra yatar
  if (U[o.k].ar && gzAd(o) === o.k && GS.has(o.k + '/dur0/1')) {   // vurulan araç: kararmış enkaz, tüten duman
    const K = o.k + '/enkaz', kk = `${o.k}/dur0/${o.yk === undefined ? 1 : o.yk}`; let p = UF.get(K + kk); if (!p) { p = gzKenar(gzKes(kk)); const q = p.c.getContext('2d'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(24,18,16,.74)'; q.fillRect(0, 0, p.c.width, p.c.height); UF.set(K + kk, p); } p.t = performance.now() / 1000;
    c.save(); c.globalAlpha = a; ell(c, 'rgba(30,16,10,.4)', x, y, 26, 12); c.translate(x, y + 2); c.scale(o.f, .92); c.drawImage(p.c, -p.ox, -p.oy, p.w, p.h); c.restore(); if (!calm) { c.save(); c.globalAlpha = a; smoke(c, x, y - 16, p.t, .9, o.id); if (s < 3) flame(c, x + 3, y - 8, .5 * (1 - s / 3), p.t); c.restore(); } return true;
  }
  const ad = gzAd(o), k = `${ad}/${s < .22 ? 'dus0' : 'yat0'}/${o.yk > 2 ? 3 : 1}`; if (!GS.has(k)) return false;
  let p = UF.get(k); if (!p) { p = gzKenar(gzKes(k)); UF.set(k, p); } p.t = performance.now() / 1000; c.save(); c.globalAlpha = a; if (s >= .22) ell(c, 'rgba(40,20,10,.25)', x, y, 15, 7); c.translate(x, y); c.scale(o.f, 1); c.drawImage(far ? p.l : p.c, -p.ox, -p.oy, p.w, p.h); c.restore(); return true;
}
// ---- tapınak: modeller gerçek ölçüsünde ----
function gzTapinak(c, X, Y, tot) {
  blit(c, klanSpr(spr('tapwall', 0, 0, 0, 0), KT, 'tapwall'), X, Y); const ps = tot.slice(0, 12).map((k, i) => [...pilPos(i), k]).sort((a, b) => a[1] - b[1]); for (const [a, b, h, k] of ps) blit(c, pilSpr(h, k), X + a * 1.5, Y + b * 1.5);
}
// ---- zemin örtüsü: arazi türüne göre yinelenen ot, taş ve çakıl ----
let zemP = null, benP = null; const ZPR = 12;
const zemYol = () => {   // görünen parça kadar çizmek için ZPR karoluk bloklar
  zemP = []; const T = { 0: 'cim', 1: 'kuru', 2: 'kaya', 4: 'cakil', 6: 'kaya' };
  for (let j = 0; j < N; j += ZPR) for (let i = 0; i < N; i += ZPR) { const P = {}; let ust = 1e9, alt = -1e9; for (let y = j; y < Math.min(N, j + ZPR); y++) for (let x = i; x < Math.min(N, i + ZPR); x++) { const t = T[G.ter[ix(x, y)]]; if (!t) continue; const p = P[t] || (P[t] = new Path2D()), a = iso(x, y), b = iso(x + 1, y), d = iso(x + 1, y + 1), e = iso(x, y + 1); p.moveTo(...a); p.lineTo(...b); p.lineTo(...d); p.lineTo(...e); p.closePath(); ust = Math.min(ust, a[1], b[1], e[1]); alt = Math.max(alt, d[1], b[1], e[1]); }
    zemP.push([(i - j - ZPR) * TW, (i - j + ZPR) * TW, ust, alt, P]); }
};
const ZEM = {};
function gzZemin(c, x0, x1, y0, y1, kar) {
  if (!GS.has('cim')) return false; if (!zemP) zemYol(); const m = new DOMMatrix([1 / 3, 0, 0, 1 / 3, 0, 0]);
  if (QL) { if (!benP) benP = c.createPattern(gzKes('benek').c, 'repeat'); benP.setTransform(m); c.globalAlpha = kar ? .3 : .7; c.fillStyle = benP; c.beginPath(); c.moveTo(0, 0); c.lineTo(N * TW, N * TH); c.lineTo(0, 2 * N * TH); c.lineTo(-N * TW, N * TH); c.fill(); }
  for (const [a, b, d, e, P] of zemP) if (b > x0 && a < x1 && e > y0 && d < y1) for (const t in P) { let q = ZEM[t]; if (!q) q = ZEM[t] = c.createPattern(gzKes(t).c, 'repeat'); q.setTransform(m); c.globalAlpha = kar ? .2 : .85; c.fillStyle = q; c.fill(P[t]); }
  c.globalAlpha = 1; return true;
}
let alevC = null, suP = null;
function gzAlev(c, x, y, s, t) {   // 20 karelik gerçekçi alev; iki kare arası yumuşak geçiş
  if (!alevC) { const A = gzKes('alev').c; alevC = [1, .5].map(k => Array.from({ length: 20 }, (_, i) => { const m = mk(150 * k, 210 * k), g = m.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(A, i * 150, 0, 150, 210, 0, 0, 150 * k, 210 * k); return m; })); }
  const f = t * 15 % 20, i = f | 0, a = c.globalAlpha, W = 32 * s, H = 45 * s, L = alevC[W * c.getTransform().a < 80 ? 1 : 0], X = x - W / 2, Y = y - H + 4 * s;
  c.drawImage(L[i], X, Y, W, H); if (QL > 1) { c.globalAlpha = a * (f - i); c.drawImage(L[(i + 1) % 20], X, Y, W, H); c.globalAlpha = a; }
}
let suK = '', suD = null, suF = null, suG = null;
function gzSu(c, t) {   // iki yönden kayan ışıltılı dalga; yalnız görünen su çizilir
  if (!suP) suP = c.createPattern(gzKes('dalga').c, 'repeat'); const v = calm ? 0 : t, B = 160, x0 = Math.floor((cam.x - W / 2 / cam.z) / B) * B - 64, x1 = Math.ceil((cam.x + W / 2 / cam.z) / B) * B + 64, y0 = Math.floor((cam.y - H / 2 / cam.z) / B) * B - 64, y1 = Math.ceil((cam.y + H / 2 / cam.z) / B) * B + 64, K = [x0, x1, y0, y1].join();
  if (K !== suK || suG !== waterP) {
    suK = K; suG = waterP; suF = waterT.some(([x, y]) => { const [a, b] = iso(x, y); return a > x0 && a < x1 && b > y0 && b < y1; });
    suD = DERE.map(({ par, w }) => { const p = new Path2D(); let n = 0, q = [NaN]; for (const [a, b, e, f] of par) if (Math.max(a, e) > x0 && Math.min(a, e) < x1 && Math.max(b, f) > y0 && Math.min(b, f) < y1) { if (q[0] !== a || q[1] !== b) p.moveTo(a, b); p.lineTo(e, f); q = [e, f]; n++; } return n && [p, w]; }).filter(Boolean);
  }
  if (!suF && !suD.length) return;
  for (const [k, vx, vy, a] of QL > 1 ? [[.42, 7, 3, .55], [.29, -5, 3.5, .45]] : [[.42, 7, 3, .7]]) { suP.setTransform(new DOMMatrix([k, 0, 0, k / 2, v * vx, v * vy])); c.globalAlpha = a; c.fillStyle = suP; if (suF) c.fill(waterP); c.strokeStyle = suP; c.lineCap = c.lineJoin = 'round'; for (const [yol, w] of suD) { c.lineWidth = w * TW * 1.5; c.stroke(yol); } } c.globalAlpha = 1;
}
// ---- giriş tablosu: çizilmiş sahne (saydam gökyüzü) + canlı ateş, duman ve kıvılcım ----
const TABLO = new Image(); let tabloVar = false; TABLO.onload = () => { tabloVar = true; }; TABLO.src = 'gorsel/baslik.webp?v=' + VER;
const tabloYer = (w, h) => { const d = (h / DPR < 481 ? 60 : w / DPR > 700 ? 104 : 196) * DPR, k = Math.max(w / 2400, (h - d) * .86 / 1350); return [k, (w - 2400 * k) / 2, h - d - 1350 * k]; };   // altta düğmelere yer kalır
function gzTablo(c, w, h, t) {
  const [k, x0, y0] = tabloYer(w, h);
  if (cvYeni(c.canvas, w, h)) { const o = titC.getContext('2d'), uf = y0 + 330 * k, sx = Math.min(w * .82, x0 + 1750 * k), g = o.createLinearGradient(0, 0, 0, uf); for (const [a, b] of [[0, '#1c1436'], [.35, '#4a2350'], [.65, '#a2404a'], [.85, '#e57a45'], [1, '#ffc27a']]) g.addColorStop(a, b); o.fillStyle = g; o.fillRect(0, 0, w, h);
    const q = rng(7); for (let i = 0; i < 26; i++) { const x = q() * w, y = uf * (.25 + q() * .65), W = (120 + q() * 420) * k; ell(o, `rgba(${i % 2 ? '255,176,120' : '96,36,70'},.13)`, x, y, W, (6 + q() * 13) * k); }
    o.save(); o.globalCompositeOperation = 'lighter'; const s = o.createRadialGradient(sx, uf, 0, sx, uf, 900 * k); s.addColorStop(0, 'rgba(255,196,110,.9)'); s.addColorStop(.25, 'rgba(255,130,60,.35)'); s.addColorStop(1, 'rgba(255,90,40,0)'); o.fillStyle = s; o.fillRect(0, 0, w, h); o.restore(); o.imageSmoothingQuality = 'high'; o.drawImage(TABLO, x0, y0, 2400 * k, 1350 * k); const ya = y0 + 1350 * k; o.save(); o.beginPath(); o.rect(0, ya - 1, w, h - ya + 2); o.clip(); o.translate(0, 2 * ya - 2); o.scale(1, -1); o.drawImage(TABLO, x0, y0, 2400 * k, 1350 * k); o.restore(); const gb = o.createLinearGradient(0, ya - 90 * k, 0, h); gb.addColorStop(0, 'rgba(30,11,12,0)'); gb.addColorStop(1, 'rgba(30,11,12,.92)'); o.fillStyle = gb; o.fillRect(0, ya - 90 * k, w, h - ya + 90 * k);
    const v = o.createRadialGradient(w / 2, h * .6, Math.min(w, h) * .45, w / 2, h * .6, Math.max(w, h) * .8); v.addColorStop(0, 'rgba(20,6,16,0)'); v.addColorStop(1, 'rgba(20,6,16,.6)'); o.fillStyle = v; o.fillRect(0, 0, w, h); }
  c.drawImage(titC, 0, 0); const fx = x0 + 1200 * k, fy = y0 + 1192 * k, n = calm ? 1 : .88 + Math.sin(t * 7) * .06 + Math.sin(t * 12.3) * .05;
  for (let i = 0; i < 40; i++) { const x = (i * 397 % 997) / 997 * w, y = Math.pow((i * 211 % 409) / 409, 1.6) * (y0 + 150 * k), a = calm ? .5 : .5 + Math.sin(t * (1 + i % 4 * .5) + i) * .4; ell(c, `rgba(255,238,206,${a * .7})`, x, y, (1 + i % 3 * .6) * 1.7 * k, (1 + i % 3 * .6) * 1.7 * k); }
  light2(c, fx, fy - 30 * k, 620 * k * n, .30 * n); smoke(c, fx, fy - 260 * k, t, 6 * k, 0); flame(c, fx, fy, 6.2 * k, t);
  if (!calm) for (let i = 0; i < 26; i++) { const p = (t * (.16 + i % 5 * .03) + i * .137) % 1; ell(c, `rgba(255,${200 - p * 110 | 0},80,${(1 - p) * .95})`, fx + (Math.sin(t * 1.3 + i * 2.1) * 150 * p + (i % 7 - 3) * 13) * k, fy - (90 + p * 760) * k, 4 * k, 4 * k); }
}
function cvYeni(cv, w, h) { if (cv.width === w && cv.height === h && titC) return false; cv.width = w; cv.height = h; titC = mk(w, h); return true; }
