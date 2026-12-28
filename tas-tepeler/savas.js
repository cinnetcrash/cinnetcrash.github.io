'use strict';
// Klan savaşı: aynı vadide 2-8 klan. Harita, birimler ve zaman ortaktır (O); her klanın kendi G nesnesi O'dan türer.
// gec(t) motoru t klanının gözüne geçirir. Dinlenme hâlinde bağlam hep YER'dir: ekrana bakan klan.
const TKM = [0, 3, 4, 5, 6, 7, 8, 9], RENK = { 0: ['#d8432b', 'Kırmızı'], 3: ['#2f86dc', 'Mavi'], 4: ['#3aa655', 'Yeşil'], 5: ['#a557d6', 'Mor'], 6: ['#f4c31c', 'Sarı'], 7: ['#22d0c6', 'Turkuaz'], 8: ['#f6f4ee', 'Beyaz'], 9: ['#ff7fc0', 'Pembe'] };
const ZOR = [
  { n: 'Kolay', d: 'Yavaş toplar, küçük birliklerle geç saldırır', hiz: .75, ara: 2, isci: 16, as: .45, en: 14, ilk: 960, sik: 480, az: 4 },
  { n: 'Orta', d: 'Senin gibi toplar, on dakikadan sonra saldırır', hiz: 1, ara: 1, isci: 24, as: .85, en: 28, ilk: 660, sik: 330, az: 6 },
  { n: 'Zor', d: '%15 hızlı toplar, erken ve kalabalık saldırır', hiz: 1.15, ara: 1, isci: 30, as: 1.3, en: 45, ilk: 450, sik: 210, az: 7 },
];
const KUT = 300;                 // tamamlanan çemberin korunacağı süre, saniye
const pilSinir = () => PILS[Math.min(G.age, PILS.length - 1)];   // çember çağlarla büyür: Dikilitaş 4 … 2000'ler 12
let YER = 0, KLAR = [];
const kAd = t => { const k = G.kl && G.kl[t]; return k ? k.ad : ''; }, kSag = () => KLAR.filter(k => !k.oldu);

function gec(t) {
  if (t === BEN) return; const a = G.kl[BEN], b = G.kl[t]; a.M = M; a.TEH = TEH;
  G = b.G; M = b.M; TEH = b.TEH; RC = b.RC; HX = b.x; HY = b.y; BEN = t;
}
function ile(t, f) { if (t === BEN) return f(); const e = BEN; gec(t); try { return f(); } finally { gec(e); } }
// tek kişilik oyuna dönerken
function savasKapat() { BEN = YER = 0; KLAR = []; TAKIM = new Array(10).fill(0); TEH = []; if (PF && !(RC && RC.tek)) { RC = new Uint8Array(N * N); RC.tek = 1; } }

const SAYI = ['t', 'id', 'nt', 'bitti'];     // ortak sayılar: klan nesnesinden yazılınca tabana gider
function ortak(o) { const p = {}; for (const k of SAYI) { p[k] = o[k]; Object.defineProperty(o, k, { get: () => p[k], set: v => { p[k] = v; }, enumerable: true }); } return o; }
const klanAlan = () => ({
  k: yeniKiler(200), mut: 60, yas: 0, alt: 0, age: 1, lit: true, res: { food: 200, wood: 150, stone: 40, flint: 30, faith: 0 }, ins: [], exp: new Uint8Array(N * N), vis: new Uint8Array(N * N),
  tech: {}, tot: [], pend: null, perks: {}, her: 0, q: 0, gq: null, buff: 0, auto: true, inc: { food: 0, wood: 0, stone: 0, flint: 0, faith: 0 }, got: { food: 0, wood: 0, stone: 0, flint: 0, faith: 0 },
  st: { kill: 0, lost: 0, camps: 0, raids: 0, finds: 0 }, w: { c: [], e: [], n: 1, tic: 0, zafer: 0, onceki: 0 }, kut: 0, bt: { nx: 0, hed: -1, n0: 0, kuy: [], s: 0 },
});
// başlangıç yerleri vadiyi halka gibi dolaşır; aynı takımdakiler yan yana düşer
function yerler(n, tk) {
  const kar = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, a = Math.round(N * .225), b = N - a - 1, r = Math.random() * 4 | 0, bas = Math.random() * 8 | 0, o = N >> 1, u = Math.round(N * .36), k = Math.round(N * .147), y = Math.round(N * .19), d = Math.round(N * .335);
  // beşten sonra altı ya da sekiz yer; ırmak ortadan geçtiği için hiçbiri orta çizgiye düşmez
  const H = n > 6 ? [[-k, -u], [k, -u], [u, -k], [u, k], [k, u], [-k, u], [-u, k], [-u, -k]].map(p => p.map(v => o + v)) : n > 4 ? [[-y, -d], [y, -d], [u, 0], [y, d], [-y, d], [-u, 0]].map(p => p.map(v => o + v)) : [[a, a], [b, a], [b, b], [a, b]], m = H.length, L = n === 2 ? [H[r], H[(r + 2) % 4]] : H.map((_, i) => H[(i + (m > 4 ? bas : r)) % m]).slice(0, n);
  const sira = kar(tk.map((_, i) => i)); if (new Set(tk).size < n) { const T = kar([...new Set(tk)]); sira.sort((x, y) => T.indexOf(tk[x]) - T.indexOf(tk[y])); }
  const out = []; sira.forEach((k, i) => { out[k] = L[i]; }); return out;
}

// ileri çağdan başlama: önceki çağların bilgisi, taşları ve birkaç yapı hazır gelir
const BASC = [1, 5, 9, 12];
function ileriBasla(c) {
  if (!(c > 1)) return; G.age = c; for (const k in T) if (!T[k].inf && T[k].age < c && T[k].age) G.tech[k] = 1; const L = Object.keys(TOT), n = Math.min(PILS[c - 1], AGES[c].pil || 0); for (let i = 0; i < n; i++) G.tot.push(L[(i * 5 + BEN) % 12]); applyMods();
  const m = 1 + c * .45; for (const r of ['food', 'wood', 'stone', 'flint']) G.res[r] = Math.round((G.res[r] + 60) * m); G.res.faith = 60 + c * 12; G.k = { ...yeniKiler(G.res.food), su: 80, mizrak: 10, ok: 120, un: 0 };
  for (const k of ['tapinak', 'kulube', 'kulube', 'kulube', 'ambar', 'avkampi', 'atolye', 'silahlik', ...(c > 5 ? ['kulube', 'kulube', 'tarla', 'tarla', 'okul', 'ahir'] : [])]) { const p = bosYer(k); if (p) addBld(k, ...p, BEN, 1); }
}
// cfg: { site, cag, kl: [{ ad, bot, zor, tk }] }; ilk klan 0 numaralı takımdır
function yeniSavas(cfg) {
  setN(savasBoy(cfg.kl.length)); savasKapat(); const seed = (Math.random() * 1e9) | 0, n = cfg.kl.length; OCAK = yerler(n, cfg.kl.map(c => c.tk)); TAKIM = [0, -1, -2, 0, 0, 0, 0, 0, 0, 0]; cfg.kl.forEach((c, i) => { TAKIM[TKM[i]] = c.tk; });
  const o = { v: 1, n: N, hv: 3, kv: 1, gk: 0, seed, site: cfg.site, run: 0, t: DAY * .07, id: 1, nt: false, bitti: 0, dif: 1, ach: {}, best: { day: 0, pil: 0, runs: 0 }, units: [], blds: [], by: new Map(), occ: new Int32Array(N * N), blk: new Uint8Array(N * N), fords: [], finds: [], camp: null, raidT: 1e9, raidN: 0, campLv: 0, campT: 0, evT: 1e9, over: false, kl: {} };
  G = o; genMap(seed, cfg.site); for (let i = 0; i < N * N; i++) setBlk(i); suBak(); for (const [x, y] of OCAK) carve(x, y + 3, MX, MX); buildHeight(); ortak(o);
  cfg.kl.forEach((c, i) => klanKur(o, { t: TKM[i], ad: c.ad, bot: c.bot ? 1 : 0, zor: c.zor === undefined ? 1 : c.zor, oldu: 0, x: OCAK[i][0], y: OCAK[i][1] }, klanAlan()));
  ilkBag(0); for (const k of KLAR) {
    gec(k.t); addBld('ocak', HX - 1, HY - 1, BEN, 1); addBld('stok', HX + 3, HY - 2, BEN, 1); G.k.su = 50; G.k.mizrak = 4; G.k.ok = 20; if (k.bot) G.bt.nx = ZOR[k.zor].ilk * rnd(.9, 1.15);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; addUnit('insan', HX + .5 + Math.cos(a) * 2.6, HY + .5 + Math.sin(a) * 2.6, BEN); }
  }
  for (const k of KLAR) { gec(k.t); reveal(); if (cfg.cag > 1) { flood(); ileriBasla(cfg.cag); for (let i = 0; i < 6; i++) addUnit('insan', HX - .8 + i * .5, HY + 2.8, BEN); reveal(); } flood(); dereyiGoster(); baliklar(balikN() * (KLAR.indexOf(k) + 1) / n); }
  gec(0); for (let i = 0; i < 6 * KB * KB; i++) spawnHerd(); for (let i = 0; i < 6 * KB * KB; i++) addFind();
}
function klanKur(o, k, g) { k.G = Object.assign(Object.create(o), g); k.TEH = []; k.RC = new Uint8Array(N * N); k.M = null; o.kl[k.t] = k; KLAR.push(k); const e = G; G = k.G; if (k.bot) G.hiz = ZOR[k.zor].hiz; else delete G.hiz; applyMods(); k.M = M; G = e; }
function ilkBag(t) { const k = KLAR.find(k => k.t === t); BEN = YER = t; G = k.G; M = k.M; TEH = k.TEH; RC = k.RC; HX = k.x; HY = k.y; }

// ---- ana adım ----
function tickSavas(dt) {
  if (G.bitti) return; if (mac.misafir) return macTick(dt); G.t += dt; tickN++; const wasDark = G.nt, KO = new Map(), DG = []; for (const k of KLAR) KO.set(k.t, []);
  for (const u of G.units) { u.px = u.x; u.py = u.y; (KO.get(u.team) || DG).push(u); }
  const s = KLAR.length > 4 ? 5 : 10; KLAR.forEach((k, i) => {   // ağır işler klanlara bölüştürülür, aynı adıma yığılmaz
    if (k.oldu) return; gec(k.t); budget = 9; const ofs = tickN + i * (s / 5);
    ocakYak(dt); for (const b of [...G.blds]) if (b.team === BEN) tickBld(b, dt);
    for (const u of KO.get(k.t)) if (u.hp > 0 && u.inb === undefined) { tickUnit(u, dt); if (u.k === 'saman') gain('faith', .08 * M.faith * dt); }
    if (ofs % 8 === 0) reveal(); if ((tickN + i * s) % 40 === 0) flood(); if ((tickN + i * s * 2) % 80 === 0) sikisan();
    if (ofs % 10 === 0) { tehdit(); checkFinds(); } if ((tickN + i * s) % 40 === 0) korkanCikar(); if ((tickN + i * s) % 120 === 0) grow(i === 0);
    if (k.bot) { if (G.bt.kuy.length) yolla(); if ((tickN + i * s) % (40 * ZOR[k.zor].ara) === 0) botDusun(k); }
    if (tickN % 20 === 0) { saniyelik(); cember(k); }
  });
  gec(YER); budget = 10; for (const u of DG) if (u.hp > 0) tickUnit(u, dt); separate();
  G.nt = dark() > .7;
  if (G.nt && !wasDark) { const n = Math.min(12, (1 + (dayN() >> 1)) * kSag().length); for (let i = 0; i < n; i++) addUnit('kurt', ...edgePos(13, 34), 2); emit('night'); }
  if (!G.nt && wasDark) { emit('day', dayN()); if (G.finds.length < 3 * KB) addFind(); if (G.units.filter(u => u.team === 2).length < 22 * KB * KB) for (let i = 0; i < 3 * KB; i++) spawnHerd(); }
}
// herkes haberi kendi gözünden duyar: f(takım) -> [yazı, kötü mü]
const duyur = (f, ses) => { const [s, bad] = f(YER); ile(YER, () => emit('duyuru', { s, bad, ses })); if (mac.kur) for (const k of KLAR) if (k.uz && !k.kop) { const [s, bad] = f(k.t); mac.e.push([k.t, 'duyuru', { s, bad, ses }]); } };
// on iki dikilitaşlı çemberi beş dakika ayakta tutan kazanır
function cember(k) {
  if (pillars() >= 12 && temple()) {
    if (!G.kut) { G.kut = KUT; const b = temple(); for (const o of KLAR) if (o !== k) for (let y = -3; y < 8; y++) for (let x = -3; x < 8; x++) if (inb(b.x + x, b.y + y)) o.G.exp[ix(b.x + x, b.y + y)] = 1; duyur(t => [k.t === t ? 'Çember tamamlandı! Tapınağı beş dakika korursan vadi senin.' : dost(k.t, t) ? `Müttefikin ${k.ad} çemberi tamamladı. Tapınağını beş dakika koruyun.` : `${k.ad} çemberi tamamladı. Beş dakika içinde tapınağını yıkmazsanız vadi onun olur.`, dost(k.t, t) ? 0 : 1], 1); }
    else if (--G.kut <= 0) { G.kut = 0; kazandi(k.t, 'cember'); } else if (G.kut === 60) duyur(t => [`${k.ad} çemberi için son bir dakika.`, dost(k.t, t) ? 0 : 1], 1);
  } else if (G.kut) { G.kut = 0; duyur(t => [`${k.ad} tapınağı yıkıldı, geri sayım durdu.`, dost(k.t, t) ? 1 : 0], 1); }
}
function kazandi(t, neden) { if (G.bitti) return; G.bitti = { tk: TAKIM[t], neden, t: Math.round(G.t) }; const e = BEN; gec(YER); emit('savasBitti', G.bitti); gec(e); }
// ocağı sönen klan dağılır, ambarının üçte biri yıkana kalır
function ocakYikildi(t, by) {
  const k = G.kl[t]; if (k.oldu) return; k.oldu = 1; const g = by && klan(by.team) ? gOf(by.team) : null; if (g) for (const r of RES) g.res[r] += Math.round(G.res[r] / 3);
  const e = BEN; gec(t); for (const b of G.blds.filter(b => b.team === t)) { b.hp = 0; emit('fx', { t: 'puff', x: b.x + b.s / 2, y: b.y + b.s / 2, r: 50 }); rmBld(b); }
  for (const u of G.units.filter(u => u.team === t)) { u.hp = 0; G.units.splice(G.units.indexOf(u), 1); G.by.delete(u.id); } G.ins = []; G.kut = 0; gec(e);
  duyur(q => [t === q ? 'Ocağın söndü, klan dağıldı.' : `${k.ad} ocağı söndü. Klan vadiden çekildi.`, dost(t, q) ? 1 : 0], 1);
  const L = new Set(kSag().map(k => TAKIM[k.t])); if (L.size === 1) kazandi(kSag()[0].t, 'ocak'); else if (t === YER) ile(YER, () => { G.exp.fill(1); G.vis.fill(1); emit('elendin'); });
}
function yagma(t) { const g = gOf(t.team); for (const r of ['food', 'wood']) { const a = Math.min(4, g.res[r]); g.res[r] -= a; G.res[r] += a; } if (!(g.lootT > G.t)) { g.lootT = G.t + 40; ile(t.team, () => emit('loot')); } }

// ---- bilgisayar klanı: oyuncuyla aynı kurallarla toplar, kurar, çağ atlar, saldırır ----
const TOTSIRA = ['boga', 'koyun', 'orumcek', 'ceylan', 'akrep', 'domuz', 'leopar', 'ordek', 'tilki', 'yilan', 'turna', 'akbaba'];
const DUZEN = [   // [yapı, kaç tane, en az çağ]
  ['avkampi', 1, 1], ['silahlik', 1, 1], ['ambar', 1, 1], ['tapinak', 1, 2], ['atolye', 1, 2], ['ates', 1, 2], ['tarla', 2, 3], ['degirmen', 1, 3], ['firin', 1, 3], ['tarla', 4, 3], ['agil', 2, 3], ['bahce', 1, 3], ['sirahane', 1, 3], ['kule', 2, 4], ['avkampi', 2, 4], ['tarla', 6, 4], ['agil', 3, 4], ['ahir', 1, 6], ['okul', 1, 6], ['kule', 4, 5], ['dokum', 1, 9], ['avkampi', 3, 9], ['tarla', 8, 9], ['dokum', 2, 11], ['kule', 6, 10],
];
function bosYer(k) { for (let r = 3; r < 19; r++) for (let q = 0; q < 24; q++) { const x = Math.round(HX + rnd(-r, r)), y = Math.round(HY + rnd(-r, r)); if (Math.max(Math.abs(x - HX), Math.abs(y - HY)) > (B[k].s > 2 ? 4 : 3) && canPlace(k, x, y)) return [x, y]; } return null; }
function yolla() { const L = G.bt.kuy.splice(0, 2); for (const [id, x, y, s] of L) { const u = G.by.get(id); if (u && u.hp > 0) oMove([u], x + rnd(-1.6, 1.6), y + rnd(-1.6, 1.6), s); } }
function botDusun(k) {
  const z = ZOR[k.zor], bt = G.bt, h = ocagim(); if (!h) return; if (G.pend) chooseTotem([...G.pend].sort((a, b) => TOTSIRA.indexOf(a) - TOTSIRA.indexOf(b))[0]);
  const U1 = G.units.filter(u => u.team === BEN), vs = U1.filter(u => u.k === 'insan'), ml = U1.filter(u => U[u.k].mil), bl = G.blds.filter(b => b.team === BEN), say = q => bl.reduce((n, b) => n + (b.k === q), 0), yarim = bl.filter(b => b.prog < 1).length;
  // çağ parası biriktirilirken yeni yapı ve asker için bir pay bırakılır
  const hedef = !ageBlock() && !h.q.some(q => q.t === 'a') && sonraki().c || {}, bol = c => Object.keys(c).every(r => elde(r) >= c[r] + (G.t > 240 ? (hedef[r] || 0) * .7 : 0));
  const kur = q => { if (!can(B[q].c)) return false; const p = bosYer(q); if (!p) return false; const w = vs.filter(u => !u.kac && u.st !== 'build').sort((a, b) => Math.hypot(a.x - p[0], a.y - p[1]) - Math.hypot(b.x - p[0], b.y - p[1])).slice(0, B[q].s > 2 ? 3 : 2); return typeof place(q, ...p, w) !== 'string'; };
  if (yarim < 2) {
    if (cap() - pop() < 3 + G.age && cap() < 110 && !bl.some(b => b.k === 'kulube' && b.prog < 1)) kur('kulube');
    else { const d = DUZEN.find(([q, n, a]) => G.age >= a && say(q) < n && !(q === 'ates' && G.t < 300)); if (d && (d[2] < 3 || bol(B[d[0]].c) || d[0] === 'tapinak')) kur(d[0]); }
  }
  const yarali = bl.find(b => b.prog >= 1 && b.hp < maxHp(b) * .6 && !TEH.length); if (yarali && !vs.some(u => u.st === 'build' && u.tg === yarali.id)) { const u = isciBul(yarali.x, yarali.y); if (u) oBuild(u, yarali); }
  if (!ageBlock() && !h.q.some(q => q.t === 'a')) enqueue(h, 'a');
  // sıradaki çağın en çok eksik kaynağına, bol olandan işçi kaydır
  if (++bt.s % 5 === 0) {
    const c = sonraki().c || {}, ek = r => (c[r] || 60) * 1.3 - G.res[r], RS = ['food', 'wood', 'stone', 'flint'].filter(r => r !== 'stone' || G.age > 1), lo = RS.reduce((a, b) => ek(a) / (c[a] || 60) >= ek(b) / (c[b] || 60) ? a : b), hi = RS.reduce((a, b) => G.res[a] - (c[a] || 60) >= G.res[b] - (c[b] || 60) ? a : b);
    if (lo !== hi && ek(lo) > 0 && G.res[hi] > (c[hi] || 60) * 1.5 + 200) { const L = vs.filter(u => u.g && u.cr === hi && u.g.b === undefined && !u.kac), T1 = vs.filter(u => u.g && u.cr === hi && u.g.b !== undefined && B[(G.by.get(u.g.b) || { k: 'ocak' }).k].is?.t); let m = G.res[hi] > 2000 ? 3 : 1; const n = nearNode(HX, HY, n => NODE[n.t].r === lo, 48); if (n >= 0 && vs.filter(u => u.cr === lo && u.g).length < vs.length * .5) for (const u of [...L, ...T1]) if (m-- > 0) oGather(u, { n }); }
  }
  if (vs.length < z.isci + G.age && h.q.length < 1) enqueue(h, 'u', 'insan');
  const t = temple(); if (t && !t.q.length && pillars() < 12) enqueue(t, 'p');
  const dk = G.t / 60, ist = Math.min(z.en, 2 + Math.max(0, dk - 3) * z.as) + TEH.length;
  if (ml.length < ist) for (const b of bl) if (b.prog >= 1 && (b.k === 'avkampi' || b.k === 'ahir' || b.k === 'dokum' && ml.filter(u => U[u.k].ar).length < ist * .35) && !b.q.length) {
    const L = ({ ahir: ['sovalye', 'zirhli', 'atli', 'atokcu'], dokum: ['tank2', 'tank', 'top', 'balista'] }[b.k] || ['asker', 'piyade', 'tufekli', 'lejyoner', 'arbaletci', 'demir', 'savasci', 'okcu', 'mizrak']).filter(q => acik(q) && can(U[q].c) && (ml.length < 4 + TEH.length || bol(U[q].c))); if (L.length) enqueue(b, 'u', L[Math.random() < .6 ? 0 : Math.random() * L.length | 0]);
  }
  for (const b of bl) if (b.prog >= 1 && !b.q.length && (b.k !== 'ocak' || vs.length > 9)) { const L = Object.keys(T).filter(q => T[q].at === b.k && T[q].age <= G.age && (!G.tech[q] || (T[q].inf && G.age > 7)) && bol(techCost(q))); if (L.length && Math.random() < .35) enqueue(b, 't', L[0]); }
  // sefer: hedef seç, birlikte yürü, ağır kayıpta dön
  const sf = ml.filter(u => u.sf);
  if (bt.hed >= 0) {
    const d = G.kl[bt.hed];
    if (d.oldu || !sf.length || sf.length < bt.n0 * .35 || (TEH.length > 4 && ml.length - sf.length < TEH.length)) { for (const u of sf) { delete u.sf; bt.kuy.push([u.id, HX + 2, HY + 5, 1]); } bt.hed = -1; bt.nx = G.t + z.sik * rnd(.8, 1.2); }
    else for (const u of sf) if (u.st === 'idle') {
      let b = null, bd = 1e9; for (const o of G.blds) if (o.team === bt.hed) { const e = dist(u, o) + (o.k === 'ocak' ? -6 : o.k === 'duvar' ? 6 : 0); if (e < bd) { bd = e; b = o; } }
      if (b && dist(u, b) < 16) { oAttack(u, b); u.man = 0; u.home = null; } else bt.kuy.push([u.id, d.x, d.y + 3, 1]);
    }
  } else if (G.t > bt.nx && !TEH.length) {
    const L = ml.filter(u => u.st === 'idle' || u.st === 'move'), D = kSag().filter(o => !dost(o.t, BEN)), g = guc(L), evde = Math.min(3, L.length >> 2);
    if (L.length - evde >= z.az && D.length) {
      const acil = D.find(o => o.G.kut), gz = o => ile(o.t, () => guc(bosAsker())) * 1.3 + ile(o.t, () => mine('kule').length) * 2.5 + 3, puan = o => gz(o) + Math.hypot(o.x - HX, o.y - HY) * .12, d = acil || D.sort((a, b) => puan(a) - puan(b))[0];
      if (acil || g > gz(d) * .75 || L.length >= z.en - 4) { bt.hed = d.t; bt.n0 = L.length - evde; L.sort((a, b) => uGuc(b) - uGuc(a)).slice(0, bt.n0).forEach(u => { u.sf = 1; bt.kuy.push([u.id, d.x, d.y + 3, 1]); }); } else bt.nx = G.t + 60;
    } else bt.nx = G.t + 45;
  }
}

// ---- kayıt ----
const bitYaz = a => { let s = ''; for (let i = 0; i < a.length; i += 6) { let v = 0; for (let j = 0; j < 6; j++) v |= (a[i + j] ? 1 : 0) << j; s += String.fromCharCode(48 + v); } return s; }, bitOku = (s, a) => { for (let i = 0; i < a.length; i++) a[i] = (s.charCodeAt(i / 6 | 0) - 48) >> (i % 6) & 1; return a; };
const birimYaz = ({ path, tt, px, py, bk, dt, ...u }) => ({ ...u, x: +u.x.toFixed(2), y: +u.y.toFixed(2), hp: +u.hp.toFixed(1), w: 0 });
function savasYaz(tam) {
  const o = G, d = []; o.node.forEach((n, i) => { if (n) d.push([i, n.t, Math.round(n.a), n.m, n.e || 0]); });
  return JSON.stringify({
    s: 1, ...(mac.kur && !tam ? { mac: { oda: mac.oda, k: mac.koltuk.filter(k => k.id).map(k => [k.t, k.id]) } } : {}), yer: YER, at: Date.now(), n: N, hv: o.hv, seed: o.seed, site: o.site, t: o.t, id: o.id, nt: o.nt, bitti: o.bitti, fords: o.fords, finds: o.finds, ocak: OCAK, takim: TAKIM, units: o.units.map(birimYaz), blds: o.blds, nodes: d,
    kl: KLAR.map(k => { const { exp, vis, ins, ...g } = k.G, own = {}; for (const f in g) if (Object.prototype.hasOwnProperty.call(k.G, f)) own[f] = g[f]; return { t: k.t, ad: k.ad, bot: k.bot, zor: k.zor, oldu: k.oldu, uz: k.uz, kop: k.kop, x: k.x, y: k.y, exp: bitYaz(exp), ins: ins.map(birimYaz), g: own }; }),
  });
}
function savasOku(str) {
  const j = JSON.parse(str); if (j.s !== 1 || !SITES[j.site] || !Array.isArray(j.kl) || j.kl.length < 2 || j.kl.length > 8 || j.n !== savasBoy(j.kl.length)) throw new Error('savaş kaydı bozuk');
  setN(j.n); savasKapat(); OCAK = j.ocak; TAKIM = j.takim;
  const o = { v: 1, n: N, hv: j.hv === 3 ? 3 : 2, kv: 1, gk: 0, seed: j.seed, site: j.site, run: 0, t: j.t, id: j.id, nt: j.nt, bitti: j.bitti, dif: 1, ach: {}, best: { day: 0, pil: 0, runs: 0 }, units: j.units, blds: j.blds, by: new Map(), occ: new Int32Array(N * N), blk: new Uint8Array(N * N), node: new Array(N * N).fill(null), fords: j.fords, finds: j.finds, camp: null, raidT: 1e9, raidN: 0, campLv: 0, campT: 0, evT: 1e9, over: false, kl: {} };
  G = o; o.ter = genTerrain(o.seed, o.site, o.hv); o.dag = o.hv === 3 ? daglar(o.ter, o.seed) : []; for (const k of o.fords) o.ter[k] = 4; for (const [i, t, a, m, x] of j.nodes) if (NODE[t]) o.node[i] = { t, a: Math.max(1, a), m, ...(x ? { e: x } : {}) };
  for (const b of o.blds) { o.by.set(b.id, b); for (let y = 0; y < b.s; y++) for (let x = 0; x < b.s; x++) o.occ[ix(b.x + x, b.y + y)] = b.id; }
  for (const u of o.units) { u.tt = rnd(9); o.by.set(u.id, u); if (u.st === 'move' || u.st === 'amove') u.st = 'idle'; }
  for (let i = 0; i < N * N; i++) setBlk(i); suBak(); buildHeight(); ortak(o);
  for (const { exp, ins, g, ...k } of j.kl) { for (const u of ins) u.tt = rnd(9); klanKur(o, k, { ...g, ins, exp: bitOku(exp, new Uint8Array(N * N)), vis: new Uint8Array(N * N) }); }
  ilkBag(j.yer); for (const k of KLAR) if (!k.oldu) { gec(k.t); reveal(); flood(); } gec(YER); if (G.kl[YER].oldu) G.vis.fill(1); return j;
}
