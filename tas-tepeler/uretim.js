'use strict';
// Kiler, üretim zinciri, su, mutluluk ve ev kademeleri. sim.js'ten sonra yüklenir.

// ---- kiler ----
// G.k: malların dökümü. y:1 olanların toplamı her zaman G.res.food'dur.
const YEM = Object.keys(MAL).filter(k => MAL[k].y);
const yeniKiler = food => { const k = {}; for (const m in MAL) k[m] = 0; k.meyve = food; return k; };
const dep = r => r in G.res ? G.res : G.k;
const elde = r => dep(r)[r] || 0;
const ver = (r, a) => { dep(r)[r] += a; };
// Bedel ödeme, yağma ve olaylar yalnız toplam yiyeceği değiştirir; döküm burada ona uydurulur.
function kilerEsle() {
  const k = G.k; let s = 0; for (const m of YEM) { if (k[m] < 0) k[m] = 0; s += k[m]; }
  const d = G.res.food - s; if (Math.abs(d) < 1e-6) return;
  if (d > 0) k.meyve += d; else { const q = s > 0 ? Math.max(0, G.res.food) / s : 0; for (const m of YEM) k[m] *= q; }
}
const yemAl = (m, a) => { a = Math.min(a, G.k[m]); G.k[m] -= a; G.res.food = Math.max(0, G.res.food - a); return a; };
// hangi yapı neyi kabul eder: ocak her şeyi, ambar yiyecek ve içkiyi, stok alanı gerisini. Su yalnız ocağa gider.
function kabul(b, r) {
  const d = B[b.k].drop; if (!d) return false; if (d === 1) return true; if (r === 'su') return false;
  const gida = r === 'food' || r === 'sarap'; return d === 'gida' ? gida || !!G.hep : !gida;
}
function birak(u) {
  const r = u.cr; if (r === 'food') gain('food', u.ca, true, u.ml || 'meyve'); else if (r === 'su') G.k.su = Math.min(suMax(), G.k.su + u.ca); else if (r in G.res) gain(r, u.ca); else if (r in G.k) G.k[r] += u.ca;
}

// ---- su ----
const suKare = c => G.ter[c] === 5 || G.ter[c] === 3;
let suVar = false; const suBak = () => { suVar = false; for (let i = 0; i < N * N; i++) if (suKare(i)) { suVar = true; break; } };
const suMax = () => 60 + pop() * 4;
function yakinSu(x, y, max = 45, hepsi) {
  let b = -1, bd = max; for (let i = 0; i < N * N; i++) if (suKare(i) && (hepsi || G.exp[i])) { const d = Math.hypot(i % N + .5 - x, (i / N | 0) + .5 - y); if (d < bd && open(i)) { bd = d; b = i; } } return b;
}
// klan en yakın derenin yerini baştan bilir
function dereyiGoster() { const c = yakinSu(HX, HY, 60, 1); if (c < 0) return; const x = c % N, y = c / N | 0; for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) if (i * i + j * j < 18 && inb(x + i, y + j)) G.exp[ix(x + i, y + j)] = 1; }
const suTasiyan = () => G.units.filter(u => u.team === BEN && u.g && u.g.s !== undefined).length;
function baliklar(n) {
  let k = 0; for (const o of G.node) if (o && o.t === 'balik') k++;
  for (let i = 0; i < 400 && k < n; i++) { const a = rnd(6.283), d = i < 200 ? rnd(8, 24) : rnd(8, N / 2), x = Math.floor(HX + Math.cos(a) * d), y = Math.floor(HY + Math.sin(a) * d); if (!inb(x, y)) continue; const c = ix(x, y); if (!suKare(c) || G.node[c] || G.occ[c] || !open(c)) continue; if ([...D8, [2, 0], [-2, 0], [0, 2], [0, -2]].some(([p, q]) => inb(x + p, y + q) && G.node[ix(x + p, y + q)] && G.node[ix(x + p, y + q)].t === 'balik')) continue; G.node[c] = { t: 'balik', a: NODE.balik.a, m: NODE.balik.a }; k++; }
}
const balikN = () => Math.round(6 * KB * KB);

// ---- çalışma yerleri ----
const isYeri = b => b && b.team === BEN && b.prog >= 1 && B[b.k].is;
const calisan = b => G.units.filter(u => u.g && u.g.b === b.id).length;
const SILH = { mizrak: 20, ok: 250 };   // ustalar bu kadar biriktirince durur
const TARIF = {
  un: { g: { tahil: 1 }, c: 'un', s: 1.1 }, ekmek: { g: { un: 1 }, c: 'ekmek', s: .8, o: 1.5 }, sarap: { g: { elma: 2 }, c: 'sarap', s: 1.8 },
  mizrak: { g: { wood: 20, flint: 4 }, c: 'mizrak', s: 9, yuk: 2 }, ok: { g: { wood: .8, flint: .2 }, c: 'ok', s: .9, yuk: 20 },
};
function tarif(b) {
  const c = B[b.k].is.c; if (c !== 'silah') return TARIF[c]; if (b.ur) return TARIF[b.ur];
  return G.age < 2 || G.k.mizrak / 6 <= G.k.ok / 60 ? TARIF.mizrak : TARIF.ok;
}
const girdiVar = t => Object.keys(t.g).every(r => elde(r) > t.g[r] * .25 + (r === 'wood' ? 8 : 0)) && !(t.c in SILH && G.k[t.c] >= SILH[t.c]);
const eksik = b => { const t = tarif(b); if (t.c in SILH && G.k[t.c] >= SILH[t.c]) return 'Depo dolu, usta bekliyor'; const r = Object.keys(t.g).find(r => !(elde(r) > t.g[r] * .25 + (r === 'wood' ? 8 : 0))); return r ? `${RN[r]} bekleniyor` : ''; };
const urun = b => { const d = B[b.k].is; return d.t ? d.c : tarif(b).c; };
// işlikte bir adım: girdiyi depodan düşer, ürün işçinin elinde birikir. false: girdi yok
function isle(u, b, dt) {
  const t = u.ca > 0 && TARIF[u.ml || u.cr] || tarif(b), y = MAL[t.c].y; if (!girdiVar(t)) return false;
  u.cr = y ? 'food' : t.c; u.ml = t.c; const a = dt / t.s * M.mal * mutK();
  for (const r in t.g) if (MAL[r]) yemAl(r, t.g[r] * a); else G.res[r] = Math.max(0, G.res[r] - t.g[r] * a);
  u.ca = (u.ca || 0) + a * (t.o || 1); b.wk = (b.wk || 0) + 1; return true;
}
const yukU = u => (TARIF[u.ml] && TARIF[u.ml].yuk) || M.carry;
// yapıya en uygun işçiyi yollar: önce boştakiler, sonra en yakın toplayıcı
function isciBul(x, y) { let b = null, bd = 1e9; for (const u of G.units) if (u.k === 'insan' && u.team === BEN && !u.kac && (u.st === 'idle' || ((u.st === 'gather' || u.st === 'ret') && u.g && u.g.n !== undefined))) { const d = Math.hypot(u.x - x, u.y - y) + (u.st === 'idle' ? 0 : 30); if (d < bd) { bd = d; b = u; } } return b; }
function isciCagir(b) { if (calisan(b) >= B[b.k].is.n) return 'Yer dolu'; const u = isciBul(b.x + 1, b.y + 1); if (!u) return 'Uygun işçi yok'; oGather(u, { b: b.id }); return ''; }
function suyaYolla() { if (!suVar) return 'Bu vadide dere yok'; const c = yakinSu(HX, HY); if (c < 0) return 'Önce dereyi keşfet'; const u = isciBul(HX, HY); if (!u) return 'Uygun işçi yok'; oGather(u, { s: c }); return ''; }
// boştakiler için: su, tarla ve işlikler
function isBul(u) {
  if (G.lit && suVar && !G.tech.kemer && G.k.su < pop() * 4 && suTasiyan() < 1 + (pop() / 28 | 0)) { const c = yakinSu(HX, HY); if (c >= 0) { oGather(u, { s: c }); return true; } }
  for (const b of G.blds) { if (!isYeri(b)) continue; const d = B[b.k].is; if (calisan(b) >= d.n) continue; if (d.t || (girdiVar(tarif(b)) && (d.c === 'silah' ? G.k.mizrak < 5 || (G.age > 1 && G.k.ok < 80) : elde(Object.keys(tarif(b).g)[0]) > 20))) { oGather(u, { b: b.id }); return true; } }
  return false;
}

// on saniyede bir: boş kalan işliğe ve tarlaya, yabanda yiyecek toplayanlardan biri geçer
function isDagit() {
  const isci = G.units.filter(u => u.k === 'insan' && u.team === BEN && u.st === 'gather' && !u.kac && u.g), yaban = isci.filter(u => u.cr === 'food' && u.g.n !== undefined), ekin = isci.filter(u => { const b = u.g.b && G.by.get(u.g.b); return b && B[b.k].is.t; });
  let b = G.blds.find(b => isYeri(b) && !B[b.k].is.t && !calisan(b) && girdiVar(tarif(b)) && (b.k === 'silahlik' ? G.k.mizrak < 5 || (G.age > 1 && G.k.ok < 80) : elde(Object.keys(tarif(b).g)[0]) > 20)), L = yaban.length > 1 || !b ? yaban : ekin;
  if (!b) { if (yaban.length < 3 || G.res.food > 400 + pop() * 20) return; b = G.blds.filter(b => isYeri(b) && B[b.k].is.t && calisan(b) < B[b.k].is.n).sort((p, q) => calisan(p) - calisan(q))[0]; } if (!b || !L.length) return;
  L.sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)); oGather(L[0], { b: b.id });
}

// ---- sofra ve mutluluk: saniyede bir ----
const SOFRA = ['ekmek', 'et', 'balik', 'meyve', 'elma', 'tahil'], YE = [.005, .008, .011];
function sofra() {
  if (!G.lit) { G.sof = 1; return; }
  const p = pop(), d = dif(), kis = d.cold && season().n === 'kış'; let a = p * (YE[G.dif === undefined ? 1 : G.dif] + (kis ? d.eat : 0)), L = SOFRA.filter(m => G.k[m] > .5); G.sof = L.length; G.ekm = L.includes('ekmek') ? 1 : 0;
  if (!L.length) L = ['un']; let kal = 0; for (const m of L) kal += a / L.length - yemAl(m, a / L.length); for (const m of [...SOFRA, 'un']) if (kal > 1e-9) kal -= yemAl(m, kal);
  G.hung = G.res.food <= 0 ? 1 : 0; if (G.hung && !(G.hungT > G.t)) { G.hungT = G.t + 60; emit('hung'); }
  G.k.su = clamp(G.k.su - p * .011 + (G.tech.kemer ? p * .02 : 0), 0, suMax()); if (suVar && G.k.su <= 0 && !(G.susT > G.t)) { G.susT = G.t + 120; emit('susuz'); }
  G.icki = G.k.sarap > 0 ? 1 : 0; G.k.sarap = Math.max(0, G.k.sarap - p * .003);
}
function mutluluk() {   // [neden, puan] dökümü
  const L = [['Birlikte yaşam', 45]], e = (n, v) => { v = Math.round(v); if (v) L.push([n, v]); }, c = G.sof || 0;
  if (G.hung) e('Klan aç', -30); else if (c > 1) e(`Sofrada ${c} çeşit yiyecek`, Math.min(4, c - 1) * 4);
  if (G.ekm) e('Taze ekmek', 6); if (G.icki) e('Elma şarabı', 8); if (suVar && G.lit) e(G.k.su > 0 ? 'Bol su' : 'Su bitti', G.k.su > 0 ? 5 : -18); if (G.tech.kemer) e('Su kemeri', 5);
  if (mine('kulube').length) e(EVK[evK()], evN() * 3); if (pop() > cap()) e('Herkese ev yetmiyor', -8);
  e('Ateş başı sohbetleri', Math.min(2, mine('ates').length) * 3); if (temple()) e('Tapınak ve dikilitaşlar', 3 + Math.min(6, pillars() / 2)); if (!G.lit && dark() > .5) e('Karanlıkta ateşsiz', -12);
  e('Kayıpların yası', -Math.min(20, (G.yas || 0) * 3)); return L;
}
const mutHedef = () => clamp(mutluluk().reduce((a, [, v]) => a + v, 0), 0, 100);
const mutK = () => .85 + .003 * (G.mut === undefined ? 50 : G.mut);   // 0: −%15, 50: olağan, 100: +%15
const mutAd = v => v >= 80 ? 'Çok mutlu' : v >= 60 ? 'Mutlu' : v >= 40 ? 'İdare ediyor' : v >= 20 ? 'Mutsuz' : 'Çok mutsuz';
function halk1() {
  sofra(); G.yas = Math.max(0, (G.yas || 0) - 1 / 45); const o = G.mut; G.mut += clamp(mutHedef() - G.mut, -.5, .35);
  if (o >= 30 && G.mut < 30) emit('mut', 0); if (o < 75 && G.mut >= 75) emit('mut', 1);
}

// ---- evler çağla iyileşir ----
const evK = (a = G.age) => a >= 9 ? Math.min(a - 4, 10) : a >= 8 ? 4 : a >= 6 ? 3 : a >= 4 ? 2 : a >= 3 ? 1 : 0;

const evN = () => Math.min(6, evK());   // evin kattığı ek nüfus ve mutluluk payı

// yapıların arasında küçük bir boşlukta kapalı kalan kişi en yakın açık yere çıkar; surla kapatılmış geniş yerler sayılmaz
function sikisan() {
  for (const u of G.units) {
    if (u.team !== BEN) continue; const c0 = ix(u.x | 0, u.y | 0); if (RC[c0]) continue;
    const S = new Set([c0]), L = [c0]; while (L.length && S.size < 40) { const c = L.pop(), x = c % N, y = c / N | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + a, y + b)) { const d = ix(x + a, y + b); if (!G.blk[d] && !S.has(d)) { S.add(d); L.push(d); } } } if (S.size >= 40) continue;
    let b = -1, bd = 9; for (let j = -8; j < 9; j++) for (let i = -8; i < 9; i++) { const x = (u.x | 0) + i, y = (u.y | 0) + j; if (inb(x, y) && RC[ix(x, y)] && !G.blk[ix(x, y)]) { const d = Math.hypot(i, j); if (d < bd) { bd = d; b = ix(x, y); } } }
    if (b >= 0) { u.x = u.px = b % N + .5; u.y = u.py = (b / N | 0) + .5; u.path = null; }
  }
}

// ---- eski kayıtlar ----
function kilerYukle() {
  if (!G.k) {   // 0.16 ve öncesi
    const f = G.res.food; G.k = yeniKiler(0); G.k.meyve = f * .4; G.k.tahil = f * .3; G.k.et = f * .3; G.k.su = 80; G.k.mizrak = 10; G.k.ok = 120; G.hep = 1; G.mut = 55; G.yas = 0;
    G.gk = G.t / 270 * DAY - G.t;   // günler kısaldı: gün sayısı ve saat aynı kalsın
    for (const u of [...G.units, ...G.ins]) if (u.cr === 'food') u.ml = 'meyve';
    for (const b of G.blds) if (b.team === BEN && b.k === 'kulube') b.hp *= surK('kulube');
    if (G.q < 15) { let n = G.q; for (let i = 0; i < Q.length; i++) if (!Q[i].y && n-- === 0) { G.q = i; break; } } else G.q = Math.max(G.q, Q.length);
    for (let k = 0, i = 0; k < 14 && i < 500; i++) { const a = rnd(6.283), d = rnd(9, 30), x = Math.round(HX + Math.cos(a) * d), y = Math.round(HY + Math.sin(a) * d), c = inb(x, y) ? ix(x, y) : -1; if (c >= 0 && G.ter[c] < 3 && !G.node[c] && !G.occ[c] && !G.units.some(u => ix(u.x | 0, u.y | 0) === c)) { G.node[c] = { t: 'elma', a: NODE.elma.a, m: NODE.elma.a }; setBlk(c); k++; } } flood();
  }
  for (const m in MAL) if (!(G.k[m] >= 0)) G.k[m] = 0; suBak(); if (!G.node.some(n => n && n.t === 'balik')) baliklar(balikN());
}
