'use strict';
// Büyük dünya: komşu vadiler, kervanlar, akıncılar. Oyun kuralı burada, çizimi harita.js'te.
// İlk yedi vadi SITES ile aynı sıradadır; oyuncu hangisindeyse orası "ev" olur, ötekiler komşu klan.
// x, y: harita üstündeki yer (1000×520). Yerleşimler gerçek, Urfa çevresindeki uzaklıklar okunsun diye açıldı.
const VADI = [
  { x: 690, y: 262, ver: 'stone', al: 'food', b: 9, m: 10 },
  { x: 785, y: 322, ver: 'stone', al: 'wood', b: 10, m: -8 },
  { x: 588, y: 312, ver: 'food', al: 'flint', b: 7, m: 14 },
  { x: 604, y: 204, ver: 'food', al: 'stone', b: 6, m: 18 },
  { x: 778, y: 168, ver: 'wood', al: 'flint', b: 9, m: 4 },
  { x: 272, y: 150, ver: 'flint', al: 'food', b: 8, m: 8 },
  { x: 118, y: 232, ver: 'food', al: 'stone', b: 13, m: 6 },
  { n: 'Körtik Tepe', p: 'Bismil', d: 'Dicle kıyısının taş kap ustaları.', x: 878, y: 232, ver: 'stone', al: 'food', b: 8, m: 6 },
  { n: 'Hallan Çemi', p: 'Batman', d: 'Dağ eteğinde küçük, içine kapanık bir köy.', x: 922, y: 128, ver: 'wood', al: 'stone', b: 7, m: -14 },
  { n: 'Cafer Höyük', p: 'Malatya', d: 'Obsidyen yolunun durağı.', x: 664, y: 104, ver: 'flint', al: 'food', b: 7, m: 2 },
  { n: 'Yumuktepe', p: 'Mersin', d: 'Deniz kıyısı. Sofrası bol, ormanı az.', x: 338, y: 346, ver: 'food', al: 'wood', b: 8, m: 10 },
  { n: 'Abu Hureyra', p: 'Fırat ovası', d: 'Kalabalık çiftçi köyü. Sınırına kimseyi yaklaştırmaz.', x: 648, y: 432, ver: 'food', al: 'flint', b: 14, m: -16 },
];
const vadi = i => i < SITES.length ? { ...SITES[i], ...VADI[i] } : VADI[i];
const DEGER = { food: 1, wood: 1, stone: 1.3, flint: 1.7 };      // değiş tokuş değeri
const YUK = 40;                                                 // bir kişinin taşıdığı
const uzak = i => Math.hypot(VADI[i].x - VADI[G.site].x, VADI[i].y - VADI[G.site].y);
const yolSure = i => Math.round(35 + uzak(i) * .28);            // tek yön, saniye
const tanidik = i => i !== G.site && uzakSira().indexOf(i) < 2 + G.age * 2;
function uzakSira() { return VADI.map((_, i) => i).filter(i => i !== G.site).sort((a, b) => uzak(a) - uzak(b)); }
const klanAdi = i => (oyuncu(i) ? cevAd(oyuncu(i)) : vadi(i).n);
const yolAdi = e => (e.o ? cevAd(e.o) : klanAdi(e.v));         // yolculuğun gittiği klan; komşu değişse de adı kalır
const tavir = c => c.al ? 'Müttefik' : c.r >= 40 ? 'Dost' : c.r >= 10 ? 'Tanıdık' : c.r > -40 ? 'Mesafeli' : 'Düşman';
const yeniKlan = i => ({ r: VADI[i].m, s: VADI[i].b, l: 1, al: 0 });

function dunyaKur(eski) {
  const w = { c: [], e: [], n: 1, tic: 0, zafer: 0, onceki: G.site };
  for (let i = 0; i < VADI.length; i++) w.c.push(eski && eski.c[i] ? { ...eski.c[i] } : yeniKlan(i));
  if (eski) { w.tic = eski.tic; w.zafer = eski.zafer; if (eski.onceki !== G.site) Object.assign(w.c[eski.onceki], { r: 45, s: VADI[eski.onceki].b, l: 1, al: 0 }); }   // geride kalan akrabalar
  return w;
}

// ---- güç: bir mızraklı = 1 ----
const uGuc = u => Math.sqrt(U[u.k].hp * M.hp * U[u.k].atk * M.atk / 525) * Math.min(1, .35 + .65 * u.hp / maxHp(u));
const guc = us => us.reduce((a, u) => a + uGuc(u), 0);
const klanGuc = i => G.w.c[i].s;
const hedefGuc = i => VADI[i].b * (1 + .25 * G.run) + .9 * dayN() * (.6 + .4 * dif().size);
const tahmin = (a, b) => { const q = a / b; return q >= 1.7 ? 'Kolay' : q >= 1.15 ? 'Üstünsün' : q >= .85 ? 'Başa baş' : q >= .55 ? 'Zor' : 'Umutsuz'; };

// ---- yola çıkma ----
const disari = () => { let n = 0; for (const e of G.w.e) n += e.u.length; return n; };
const bosIsci = () => G.units.filter(u => u.team === BEN && u.k === 'insan').sort((a, b) => (a.st !== 'idle') - (b.st !== 'idle'));
const bosAsker = () => G.units.filter(u => u.team === BEN && U[u.k].mil && !u.yar).sort((a, b) => uGuc(b) - uGuc(a));
function gonder(k, v, us, ek) {
  for (const u of us) { const g = u.g ? { ...u.g, t: u.gt, r: u.cr } : null; stop(u); u.job = g; u.mv = u.act = 0; u.home = u.back = u.res = null; G.units.splice(G.units.indexOf(u), 1); G.by.delete(u.id); }
  const p = oyuncu(v); if (p) ek.o = { id: p.id, ad1: p.ad1, ad2: p.ad2 };
  const e = { id: G.w.n++, k, v, t0: G.t, t1: G.t + yolSure(v), d: 0, u: us, m: {}, ...ek }; G.w.e.push(e); emit('yol', e); return e;
}
// karşılığında ne kadar gelir; r yoksa hediyedir
function takas(v, ne, ist, n) {
  const c = G.w.c[v], V = VADI[v]; if (!ist) return 0;
  if (oyuncu(v)) return Math.max(1, Math.round(n * DEGER[ne] / DEGER[ist] * 1.2));   // gerçek oyuncuyla: iki ambar da kazanır
  return Math.max(1, Math.round(n * DEGER[ne] / DEGER[ist] * (ne === V.al ? 1.35 : .8) * (ist === V.ver ? 1.35 : .8) * (1 + clamp(c.r, -40, 100) / 300 + (c.al ? .1 : 0)) * (.7 + .3 * c.l)));
}
function kervan(v, ne, ist, n, muh = 0) {
  if (!tanidik(v)) return 'Bu vadinin yolunu henüz bilmiyorsun'; const c = G.w.c[v]; if (!oyuncu(v) && c.r <= -40 && ist) return 'Düşman klan ticaret yapmaz. Önce hediye gönder.';
  if (!DEGER[ne] || (ist && !DEGER[ist]) || ne === ist) return 'Farklı bir mal seç'; if (G.w.e.filter(e => e.k !== 'dus').length >= 4) return 'Aynı anda en çok dört yolculuk olur';
  const w = bosIsci(), g = bosAsker(); if (w.length < n + 1) return 'En az bir toplayıcı ocakta kalmalı'; if (g.length < muh) return 'Yeterli savaşçı yok';
  const a = n * YUK; if (G.res[ne] < a) return `${a} ${RN[ne].toLocaleLowerCase('tr')} gerekli`;
  G.res[ne] -= a; gonder('ker', v, [...w.slice(0, n), ...g.slice(g.length - muh)], { ne, ist: ist || '', a }); return '';
}
function akinci(v, n) {
  if (!tanidik(v)) return 'Bu vadinin yolunu henüz bilmiyorsun'; if (oyuncu(v) ? cevDost(oyuncu(v)) : G.w.c[v].al) return 'Müttefikine saldıramazsın'; if (oyuncu(v)?.kalkan) return 'Bu klan şu an koruma altında'; if (oyuncu(v) && n > 20) return 'Oyunculara en çok 20 savaşçı gönderilir'; if (G.w.e.filter(e => e.k !== 'dus').length >= 4) return 'Aynı anda en çok dört yolculuk olur';
  const g = bosAsker(); if (!n || g.length < n) return 'Yeterli savaşçı yok'; gonder('ak', v, g.slice(0, n), {}); return '';
}
const ITT = { food: 150, faith: 60 };
function ittifak(v) {
  const c = G.w.c[v]; if (c.al) return 'Zaten müttefiksiniz'; if (c.r < 60) return 'Önce dostluğu 60’a çıkar'; if (G.w.c.filter((o, i) => i !== G.site && o.al).length >= 3) return 'En çok üç müttefikin olabilir';
  if (!can(ITT)) return '150 yiyecek ve 60 inanç gerekli'; pay(ITT); c.al = 1; emit('itt', v); return '';
}
function geriCagir(id) { const e = G.w.e.find(e => e.id === id); if (!e || e.d || e.k === 'dus' || cevMesgul(e)) return; const gec = G.t - e.t0; e.d = 1; e.t0 = G.t - (yolSure(e.v) - gec); e.t1 = G.t + gec; if (e.k === 'ker') { e.m[e.ne] = e.a; e.ist = ''; } }

// ---- yol üstünde ve varışta ----
const iliski = (v, d) => { const c = G.w.c[v]; c.r = clamp(c.r + d, -100, 100); if (c.al && c.r < 30) { c.al = 0; emit('say', `${klanAdi(v)} ile ittifak bozuldu.`); } };
const eksilt = (e, pay0) => { let n = 0; for (const u of [...e.u]) { if (Math.random() < pay0 && e.u.length > 1) { e.u.splice(e.u.indexOf(u), 1); n++; G.st.lost++; } else u.hp = Math.max(1, u.hp * rnd(.55, .95)); } return n; };
function pusu(e) {     // düşman klanların yakınından geçen kervan soyulabilir
  let p = .03; const A = VADI[G.site], Z = VADI[e.v];
  G.w.c.forEach((c, i) => { if (i === G.site || i === e.v || c.r > -40 || oyuncu(i)) return; const t = clamp(((VADI[i].x - A.x) * (Z.x - A.x) + (VADI[i].y - A.y) * (Z.y - A.y)) / ((Z.x - A.x) ** 2 + (Z.y - A.y) ** 2 || 1), 0, 1); if (Math.hypot(A.x + (Z.x - A.x) * t - VADI[i].x, A.y + (Z.y - A.y) * t - VADI[i].y) < 110) p += .22; });
  if (Math.random() > p) return; const g = e.u.filter(u => U[u.k].mil);
  if (guc(g) >= 2 || Math.random() < guc(g) * .4) { emit('haber', { s: `${klanAdi(e.v)} kervanına pusu kuruldu, muhafızlar püskürttü.` }); return; }
  e.a = Math.round(e.a / 2); const n = e.u.length > 2 && Math.random() < .5 ? eksilt(e, .3) : 0;
  emit('haber', { s: `${klanAdi(e.v)} kervanı pusuya düştü: malın yarısı gitti${n ? `, ${n} kişi öldü` : ''}.`, bad: 1 });
}
function varis(e) {
  const c = G.w.c[e.v], ad = klanAdi(e.v);
  if (e.k === 'dus') { G.w.e.splice(G.w.e.indexOf(e), 1); baskin(e); return; }
  if (e.o) { cevVar(e); return; }
  if (e.k === 'ker') {
    pusu(e); const say0 = e.a * DEGER[e.ne];
    if (e.ist) { const n = takas(e.v, e.ne, e.ist, e.a); e.m = { [e.ist]: n }; iliski(e.v, 3 + Math.min(6, say0 / 30)); c.l = Math.max(0, c.l - say0 / 700); G.w.tic++; emit('haber', { s: `Kervan ${ad} vadisine vardı: ${n} ${RN[e.ist].toLocaleLowerCase('tr')} ile dönüyor.` }); }
    else { iliski(e.v, Math.min(35, say0 / (e.ne === VADI[e.v].al ? 5 : 8))); emit('haber', { s: `${ad} hediyeni aldı. Şimdi: ${tavir(c).toLocaleLowerCase('tr')}.` }); }
  } else {
    const a = guc(e.u) * rnd(.88, 1.12), b = c.s, q = a / b, kazan = q >= 1; e.kz = kazan ? 1 : 0;
    const n = eksilt(e, kazan ? clamp(.42 / q ** 1.6, .02, .42) : clamp(.75 - .35 * q, .4, .7)); iliski(e.v, -45);
    for (let i = 0; i < VADI.length; i++) if (i !== e.v && i !== G.site && !oyuncu(i) && G.w.c[i].r > 0 && Math.hypot(VADI[i].x - VADI[e.v].x, VADI[i].y - VADI[e.v].y) < 170) iliski(i, -8);   // komşuları da duyar
    if (kazan) {
      const tas = e.u.length * 45, top = Math.min(tas, Math.round((90 + b * 16) * c.l)), V = VADI[e.v]; e.m = { [V.ver]: Math.round(top * .65) }; const ik = V.ver === 'food' ? 'wood' : 'food'; e.m[ik] = Math.round(top * .35);
      c.l = Math.max(0, c.l - .6); c.s *= .65; G.w.zafer++; gain('faith', 15); emit('haber', { s: `${ad} akını kazanıldı${n ? `, ${n} savaşçı öldü` : ''}. Ganimet yolda.`, iyi: 1 });
    } else { c.s *= clamp(1 - q * .25, .75, 1); emit('haber', { s: `${ad} akını püskürtüldü, ${n} savaşçı öldü. Kalanlar dönüyor.`, bad: 1 }); }
  }
  e.d = 1; e.t0 = G.t; e.t1 = G.t + yolSure(e.v);
}
function donus(e) {
  G.w.e.splice(G.w.e.indexOf(e), 1); const o = G.blds.find(b => b.k === 'ocak'), [x, y] = doorOf(o);
  for (const u of e.u) { u.x = clamp(x + rnd(-.4, .4), .1, N - .1); u.y = clamp(y + rnd(-.2, .2), .1, N - .1); if (!pass(ix(u.x | 0, u.y | 0), 0)) { u.x = x; u.y = y; } u.px = u.x; u.py = u.y; G.units.push(u); G.by.set(u.id, u); if (u.job) resume(u); }
  for (const r in e.m) gain(r, e.m[r]); emit('dondu', e);
}
// haritadaki yönü oyunun izometrik alanına çevirip o kıyıda bir giriş bulur
function kiyi(v) {
  const sx = VADI[v].x - VADI[G.site].x, sy = VADI[v].y - VADI[G.site].y, a0 = Math.atan2(sy - sx, sx + sy);
  for (let i = 0; i < 300; i++) { const a = a0 + rnd(-1, 1) * (.2 + i * .006), d = rnd(22, 30), x = Math.round(HX + Math.cos(a) * d), y = Math.round(HY + Math.sin(a) * d); if (inb(x, y) && RC[ix(x, y)] && !G.vis[ix(x, y)]) return [x, y]; }
  return [G.camp[0] + 1, G.camp[1] + 1];
}
function baskin(e) {
  const p = kiyi(e.v); if (!(G.raidT <= 30)) { G.fr = [p]; G.frE = G.t + 45; }
  for (let i = 0; i < e.a; i++) { let x = p[0] + rnd(-1.5, 1.5), y = p[1] + rnd(-1.5, 1.5); if (!inb(x | 0, y | 0) || !pass(ix(x | 0, y | 0), 1)) { x = p[0] + .5; y = p[1] + .5; } const u = addUnit(i % 3 === 2 ? 'rokcu' : 'rmizrak', x, y, 1); if (i % 4 === 1) u.aim = 'yagma'; }
  iliski(e.v, 18); emit('baskin', { v: e.v, n: e.a, fr: [p] });
}
function yardim() {     // akın öncesi müttefikler savaşçı yollar
  const L = G.w.c.map((c, i) => i).filter(i => i !== G.site && tanidik(i) && (oyuncu(i) ? cevDost(oyuncu(i)) : G.w.c[i].al)); if (!L.length) return; const o = G.blds.find(b => b.k === 'ocak'), [x, y] = doorOf(o);
  for (const v of L) { const n = clamp(Math.round((oyuncu(v)?.guc ?? G.w.c[v].s) / 7), 1, 4); for (let i = 0; i < n; i++) { const u = addUnit(i % 2 ? 'okcu' : 'mizrak', x + rnd(-.3, .3), y, 0); u.yar = Math.round(G.t + 130); } emit('haber', { s: `${klanAdi(v)} vadisinden ${n} savaşçı yardıma geldi.`, iyi: 1 }); }
}
function tickDunya() {       // saniyede bir
  const w = G.w;
  for (let i = 0; i < w.c.length; i++) if (i !== G.site) { const c = w.c[i]; c.s += (hedefGuc(i) - c.s) * .0022; c.l = Math.min(1, c.l + .0011); const h = c.al ? 60 : VADI[i].m; if (Math.abs(c.r - h) > .5 && !(c.al && c.r > h)) c.r += Math.sign(h - c.r) * (c.r < h ? .012 : .008); }
  for (const e of [...w.e]) if (G.t >= e.t1) e.d ? donus(e) : varis(e);
  for (const u of [...G.units]) if (u.yar && G.t > u.yar && u.st !== 'attack') { G.units.splice(G.units.indexOf(u), 1); G.by.delete(u.id); emit('gitti', u); }
  if (G.ins.some(u => u.yar && G.t > u.yar)) G.ins = G.ins.filter(u => !(u.yar && G.t > u.yar));
  if (G.lit && !w.e.some(e => e.k === 'dus') && Math.random() < .006) {
    const L = w.c.map((c, i) => i).filter(i => i !== G.site && w.c[i].r <= -40 && tanidik(i) && !oyuncu(i)); if (!L.length) return;
    const v = pick(L), n = clamp(Math.round(w.c[v].s * .45 * dif().size), 1, 24), e = { id: w.n++, k: 'dus', v, t0: G.t, t1: G.t + yolSure(v), d: 0, u: [], m: {}, a: n }; w.e.push(e); emit('dusman', e);
  }
}

// ---- kayıt denetimi ----
function dunyaBozuk(o) {
  const w = o.w, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && num(v, a, b), mal = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(DEGER, k);
  if (!w || !Array.isArray(w.c) || w.c.length !== VADI.length || !Array.isArray(w.e) || w.e.length > 12 || !int(w.n, 1, 1e9) || !int(w.tic, 0, 1e9) || !int(w.zafer, 0, 1e9) || !int(w.onceki, 0, SITES.length - 1)) return true;
  for (const c of w.c) if (!c || !num(c.r, -100, 100) || !num(c.s, 0, 1e5) || !num(c.l, 0, 1) || !int(c.al, 0, 1)) return true;
  for (const e of w.e) {
    if (!e || !['ker', 'ak', 'dus'].includes(e.k) || !int(e.id, 1, w.n) || !int(e.v, 0, VADI.length - 1) || e.v === o.site || !num(e.t0, -1e9, 1e9) || !num(e.t1, 0, o.t + 1000) || !int(e.d, 0, 1) || !Array.isArray(e.u) || e.u.length > 200 || !e.m || typeof e.m !== 'object') return true;
    if (e.o !== undefined && (!e.o || !int(e.o.id, 1, 1e15) || !int(e.o.ad1, 0, 15) || !int(e.o.ad2, 0, 15) || e.k === 'dus')) return true;
    for (const k in e.m) if (!mal(k) || !num(e.m[k], 0, 1e6)) return true;
    if (e.k === 'ker' && (!mal(e.ne) || !(e.ist === '' || mal(e.ist)) || !num(e.a, 0, 1e5))) return true; if (e.k === 'dus' && (e.u.length || e.d || !int(e.a, 1, 60))) return true;
    if (e.k !== 'dus' && !e.u.length) return true; for (const u of e.u) if (!u || u.team !== 0) return true;
  }
  return false;
}
