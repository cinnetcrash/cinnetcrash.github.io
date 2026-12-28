'use strict';
// Canlı maç: klan savaşı 2-8 kişiyle, bağlantıyla. Oyunu kuranın bilgisayarı yürütür; Supabase yalnız mesaj taşır.
// Misafirin bilgisayarı kural işletmez: emirlerini kurana yollar, gelen değişiklikleri çizer.
const MAC_AC = !!(SUNUCU.url && SUNUCU.anahtar && typeof WebSocket !== 'undefined');
const mac = { kur: 0, misafir: 0, oda: '', id: '', hat: null, koltuk: [], n: 0, var: 0, son: 0, e: [], h: 1, p: 0, tur: 0, hits: 0, oks: 0 };
const MACUI = {};   // ui.js doldurur: saat, lobi, basla, durum, hata
const macAc = () => !!(mac.kur || mac.misafir), macKod = n => { const h = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(n)); return [...r].map(v => h[v % h.length]).join(''); };

// ---- emirler: ekrandaki her iş buradan geçer ----
const sayi = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : a, birlik = L => (Array.isArray(L) ? L.slice(0, 200) : []).map(i => G.by.get(i)).filter(u => u && !u.b && u.team === BEN), yapim = i => { const b = G.by.get(i); return b && b.b && b.team === BEN ? b : null; };
const KOMUT = {
  yuru: (L, x, y) => { const us = birlik(L); return us.length ? yuru(us, sayi(x, .5, N - .5), sayi(y, .5, N - .5)) : []; },
  vur: (L, i) => { const t = G.by.get(i); if (t && !dost(t.team, BEN)) birlik(L).forEach(u => oAttack(u, t)); },
  onar: (L, i) => { const b = yapim(i); if (b) birlik(L).forEach(u => oBuild(u, b)); },
  topla: (L, g) => {   // g: [birim, tür, yer] listesi yerine tek hedef: {n} | {b} | {s}
    if (!g) return; const us = birlik(L); if (g.b !== undefined) { const b = yapim(g.b); if (isYeri(b)) us.forEach(u => oGather(u, { b: b.id })); return; }
    const c = g.s !== undefined ? g.s : g.n; if (!Number.isInteger(c) || c < 0 || c >= N * N || !G.exp[c]) return;
    if (g.s !== undefined) { if (suKare(c)) us.forEach(u => oGather(u, { s: c })); return; } const d = G.node[c]; if (!d) return;
    us.forEach((u, i) => { let k = c; if (i > 2) { const q = nearNode(c % N, c / N | 0, n => n.t === d.t, 4, c); if (q >= 0 && i % 2) k = q; } oGather(u, { n: k }); });
  },
  don: L => birlik(L).forEach(u => { if (u.ca > 0) { stop(u); u.st = 'ret'; } }),
  dur: L => birlik(L).forEach(stop),
  gir: (L, i) => { const us = birlik(L); return us.length && shelter(us, i ? yapim(i) : null); },
  hizala: (L, i) => DIZ[i] ? hizala(birlik(L), i) : [],
  yer: (k, x, y, L) => !Object.hasOwn(B, k) || !BUILD.includes(k) || B[k].age > G.age || !Number.isInteger(x) || !Number.isInteger(y) ? 'Buraya kurulamaz' : place(k, x, y, birlik(L).filter(u => u.k === 'insan')),
  sira: (i, t, k) => {
    const b = yapim(i); if (!b || b.prog < 1) return ''; const ok = t === 'u' ? Object.hasOwn(U, k) && Object.hasOwn(URET, k) && acik(k) && URET[k] === b.k : t === 't' ? Object.hasOwn(T, k) && T[k].at === b.k && T[k].age <= G.age && (!G.tech[k] || T[k].inf) : t === 'a' ? b.k === 'ocak' : t === 'p' && b.k === 'tapinak';
    return ok ? enqueue(b, t, k) : 'Şimdi yapılamaz';
  },
  iptal: (i, n) => { const b = yapim(i); if (b) dequeue(b, n | 0); },
  tot: k => { if (G.pend && G.pend.includes(k)) chooseTotem(k); },
  rit: k => temple() && Object.hasOwn(RITES, k) ? rite(k) : 'Şimdi yapılamaz',
  isci: i => { const b = yapim(i); return isYeri(b) ? isciCagir(b) : ''; },
  ur: (i, k) => { const b = yapim(i); if (b && b.k === 'silahlik') { if (k === 'mizrak' || k === 'ok') b.ur = k; else delete b.ur; } },
  su: () => suyaYolla(),
  cik: i => { const b = yapim(i); if (b) goOut(b); },
  yik: i => { const b = yapim(i); if (!b || b.k === 'ocak') return; const c = B[b.k].c || {}; for (const r in c) ver(r, Math.round(c[r] * .4)); rmBld(b); emit('fx', { t: 'puff', x: b.x + b.s / 2, y: b.y + b.s / 2, r: 50 }); },
  hedef: (i, x, y, n) => { const b = yapim(i); if (!b) return; b.ra = [sayi(x, 0, N - .01), sayi(y, 0, N - .01)]; b.rr = Number.isInteger(n) && G.node[n] ? NODE[G.node[n].t].r : null; },
  ayar: (k, v) => { if (k === 'auto') G.auto = !!v; if (k === 'sav') G.sav = v ? 1 : 0; },
  saat: (p, h) => MACUI.saat(!!p, [1, 2, 3].includes(h) ? h : 1),
  teslim: () => { if (G.kl && !G.kl[BEN].oldu) ocakYikildi(BEN, null); },
};
const URET = { insan: 'ocak', mizrak: 'avkampi', okcu: 'avkampi', kopek: 'avkampi', savasci: 'avkampi', demir: 'avkampi', atli: 'ahir', atokcu: 'ahir', zirhli: 'ahir', saman: 'tapinak', lejyoner: 'avkampi', arbaletci: 'avkampi', tufekli: 'avkampi', piyade: 'avkampi', asker: 'avkampi', sovalye: 'ahir', balista: 'dokum', top: 'dokum', tank: 'dokum', tank2: 'dokum' };
function emir(ad, ...a) {
  if (!mac.misafir) return KOMUT[ad](...a);
  if (!mac.var) return ''; macYolla({ t: 'e', id: mac.id, k: ad, a }); if (ad === 'tot') G.pend = null; if (ad === 'ayar') KOMUT.ayar(...a); if (ad === 'hizala') G.diz = a[1]; return ad === 'yuru' || ad === 'hizala' ? [] : '';
}

// ---- hat: Supabase Realtime (Phoenix kanalı) ----
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const akis = async (S, d) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
const sikis = async s => typeof CompressionStream === 'undefined' || s.length < 400 ? 'j' + s : 'z' + b64(await akis(CompressionStream, new TextEncoder().encode(s)));
const ac64 = async z => z[0] === 'j' ? z.slice(1) : new TextDecoder().decode(await akis(DecompressionStream, Uint8Array.from(atob(z.slice(1)), c => c.charCodeAt(0))));
// dışarıdan gelen yazılarda işaretleme karakteri kalmaz; keşif haritası zaten yazı olarak gösterilmez
const temizle = s => JSON.parse(s, (k, v) => k === '__proto__' ? undefined : typeof v === 'string' && k !== 'exp' && k !== 'z' && /[<>"&`]/.test(v) ? '' : v);
function hatAc(oda, al, durum) {
  const h = { kapali: 0, ok: 0, w: null, ref: 1, dene: 0, cik: Promise.resolve(), gir: Promise.resolve() }, konu = 'realtime:tt-mac-' + oda;
  const bag = () => {
    if (h.kapali) return; const w = h.w = new WebSocket(SUNUCU.url.replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1/websocket?vsn=1.0.0&apikey=' + encodeURIComponent(SUNUCU.anahtar)); let kalp = 0;
    const yaz = (topic, event, payload) => { if (w.readyState === 1) w.send(JSON.stringify({ topic, event, payload, ref: String(++h.ref), join_ref: '1' })); }; h.yaz = p => yaz(konu, 'broadcast', { type: 'broadcast', event: 'm', payload: p });
    w.onopen = () => { yaz(konu, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }); kalp = setInterval(() => yaz('phoenix', 'heartbeat', {}), 20000); };
    w.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== konu) return;
      if (m.event === 'phx_reply' && !h.ok) { if (m.payload.status === 'ok') { h.ok = 1; h.dene = 0; durum(1); } else w.close(); }
      if (m.event === 'phx_error' || m.event === 'phx_close') w.close();
      if (m.event === 'broadcast' && m.payload && m.payload.event === 'm' && m.payload.payload && typeof m.payload.payload.z === 'string') { const z = m.payload.payload.z; h.gir = h.gir.then(() => ac64(z)).then(s => { if (!h.kapali) al(temizle(s)); }).catch(x => console.warn('maç mesajı', x)); }
    };
    w.onclose = () => { clearInterval(kalp); if (h.w !== w) return; if (h.ok) durum(0); h.ok = 0; if (!h.kapali) setTimeout(bag, Math.min(6000, 700 * ++h.dene)); };
  };
  h.yolla = o => { const s = JSON.stringify(o); h.cik = h.cik.then(() => sikis(s)).then(z => { if (h.ok) h.yaz({ z }); }).catch(() => { }); return h.cik; };
  h.kapat = () => { h.kapali = 1; h.ok = 0; try { h.w.close(); } catch { } }; bag(); return h;
}
const macYolla = o => mac.hat && mac.hat.yolla(o);

// ---- kuran ----
function macOdaAc(klanlar, oda) {
  macKapat(); mac.kur = 1; mac.oda = oda || macKod(10); mac.koltuk = klanlar; mac.oyun = 0; mac.hat = hatAc(mac.oda, kurAl, ok => { MACUI.durum(ok); if (ok) odaYay(); });
}
const odaYay = d => macYolla({ t: 'oda', ver: VER, oyun: mac.oyun, cfg: mac.cfg, kl: mac.koltuk.map(k => ({ t: k.t, ad: k.ad, id: k.id || '', kur: k.kur ? 1 : 0, tk: k.tk })), ...d });
function kurAl(m) {
  if (!m || typeof m.id !== 'string' || !/^[a-z0-9]{16}$/.test(m.id)) return; const now = Date.now(); let k = mac.koltuk.find(k => k.id === m.id);
  if (m.t === 'gel') {
    if (m.ver !== VER) return macYolla({ t: 'yok', kime: m.id, neden: 'surum' });
    if (!k) { if (!mac.oyun) k = mac.koltuk.find(k => !k.kur && !k.id); if (!k) return macYolla({ t: 'yok', kime: m.id, neden: mac.oyun ? 'basladi' : 'dolu' }); k.id = m.id; MACUI.lobi(); }
    k.son = now; odaYay(); if (mac.oyun && !(k.tam > now - 1500)) { k.tam = now; geriGeldi(k); macTam(k); } return;
  }
  if (!k) return; k.son = now;
  if (m.t === 'git') { k.son = 0; if (!mac.oyun) { k.id = ''; MACUI.lobi(); odaYay(); } return; }
  if (!mac.oyun) return; geriGeldi(k);
  if (m.t === 'e' && Object.hasOwn(KOMUT, m.k) && Array.isArray(m.a) && G.kl && !G.bitti) {
    if (now - (k.sn || 0) > 1000) { k.sn = now; k.say = 0; } if (++k.say > 60) return; const o = G.kl[k.t]; if (!o || o.oldu) return;
    try { const r = ile(k.t, () => KOMUT[m.k](...m.a)); if (typeof r === 'string' && r) mac.e.push([k.t, 'hata', r]); } catch (x) { console.warn('emir', m.k, x); }
  }
}
// bağlantısı kopanın klanını bilgisayar sürdürür, dönünce geri alır
function geriGeldi(k) { const o = G.kl && G.kl[k.t]; if (!o || !o.kop) return; o.kop = 0; o.bot = 0; o.G.bt.hed = -1; o.G.bt.kuy = []; for (const u of G.units) if (u.team === k.t) delete u.sf; if (!o.oldu) duyur(t => [t === k.t ? 'Klanın yine senin.' : `${o.ad} geri döndü.`, 0]); }
function macYokla() {
  const now = Date.now(); if (!mac.oyun) { let d = 0; for (const k of mac.koltuk) if (k.id && !k.kur && now - k.son > 12000) { k.id = ''; d = 1; } if (d) { MACUI.lobi(); odaYay(); } return; }
  for (const k of mac.koltuk) { const o = G.kl && G.kl[k.t]; if (!o || !k.id || k.kur || o.kop || now - k.son < 10000) continue; o.kop = 1; o.bot = 1; o.G.bt.nx = G.t + 90; if (!o.oldu) duyur(() => [`${o.ad} bağlantısı koptu. Dönene kadar klanı bilgisayar sürdürüyor.`, 0]); }
}
function macBasla() {   // savaş kurulduktan sonra: oturanlara tam durum gider
  mac.oyun = 1; mac.n = 0; mac.e = []; macSifir(); const now = Date.now(); for (const k of mac.koltuk) { const o = G.kl[k.t]; if (k.kur || !k.id) continue; o.uz = 1; o.kop = 0; o.bot = 0; k.son = now; k.tam = now; } odaYay(); const L = mac.koltuk.filter(k => k.id && !k.kur); if (L.length) macYolla({ t: 'tam', kim: Object.fromEntries(L.map(k => [k.id, k.t])), n: mac.n, z: savasYaz(1) });   // hepsine tek mesaj
}
function macDevam(m) {   // kayıttan dönen kuran aynı odayı açar; herkes dönene kadar klanlar bilgisayarda
  macOdaAc(KLAR.map(k => { const q = m.k.find(q => q[0] === k.t); return { t: k.t, ad: k.ad, tk: TAKIM[k.t], kur: k.t === YER, id: q ? q[1] : '', son: 0 }; }), m.oda); mac.oyun = 1; mac.n = 0; macSifir(); for (const k of KLAR) if (k.uz && !k.oldu) { k.kop = 1; k.bot = 1; }
}
const macTam = k => macYolla({ t: 'tam', kime: k.id, yer: k.t, n: mac.n, z: savasYaz(1) });
// ---- fark: yalnız değişenler ----
let SONU = new Map(), SONB = new Map(), SONK = {}, SONT = null, SONA = null, SONF = '';
const yuv = (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : k === 'cd' ? undefined : v;
function macSifir() { SONU = new Map(); SONB = new Map(); SONK = {}; SONT = new Array(N * N); SONA = new Int32Array(N * N); SONF = ''; for (let i = 0; i < N * N; i++) { const n = G.node[i]; SONT[i] = n ? n.t : 0; SONA[i] = n ? Math.ceil(n.a / 4) : 0; } }
const uYaz = u => [u.id, u.k, u.team, Math.round(u.x * 50) / 50, Math.round(u.y * 50) / 50, Math.ceil(u.hp), u.st, (u.act ? 1 : 0) | (u.mv ? 2 : 0) | (u.kac ? 4 : 0) | (u.bos > 1 ? 8 : 0) | (u.f < 0 ? 16 : 0), u.tg || 0, u.cr || 0, u.ml || 0, Math.ceil(u.ca || 0), u.g ? u.g.b || -1 : 0, u.sw ? Math.round(u.sw * 10) / 10 : 0];
const KSIZ = { exp: 1, vis: 1, ins: 1, bt: 1, w: 1, got: 1, gq: 1, perks: 1 };
function macFark() {
  const f = { t: 'f', n: ++mac.n, s: Math.round(G.t * 100) / 100, p: mac.p, h: mac.h, nt: G.nt ? 1 : 0, kf: KLAR.map(k => [k.t, k.bot ? 1 : 0, k.kop ? 1 : 0, k.oldu ? 1 : 0]) }, u = [], ur = [], b = [], br = [], d = [], g = new Set();
  for (const o of G.units) { const r = uYaz(o), s = r.join(); g.add(o.id); if (SONU.get(o.id) !== s) { SONU.set(o.id, s); u.push(r); } } for (const i of SONU.keys()) if (!g.has(i)) { SONU.delete(i); ur.push(i); }
  g.clear(); for (const o of G.blds) { const s = JSON.stringify(o, yuv); g.add(o.id); if (SONB.get(o.id) !== s) { SONB.set(o.id, s); b.push(JSON.parse(s)); } } for (const i of SONB.keys()) if (!g.has(i)) { SONB.delete(i); br.push(i); }
  for (let i = 0; i < N * N; i++) { const n = G.node[i], t = n ? n.t : 0, a = n ? Math.ceil(n.a / 4) : 0; if (SONT[i] !== t || SONA[i] !== a) { SONT[i] = t; SONA[i] = a; d.push(n ? [i, t, Math.ceil(n.a), n.m, n.e || 0] : [i]); } }
  if (mac.n % 2 === 0 || mac.e.some(e => e[1] === 'pend')) for (const k of KLAR) { const o = {}; for (const q of Object.keys(k.G)) if (!KSIZ[q]) o[q] = k.G[q]; o.ins_ = k.G.ins.map(u => [u.id, u.k, u.inb]); const s = JSON.stringify(o, yuv); if (SONK[k.t] !== s) { SONK[k.t] = s; (f.k = f.k || {})[k.t] = JSON.parse(s); } }
  const q = JSON.stringify(G.finds); if (q !== SONF) { SONF = q; f.f = G.finds; }
  if (u.length) f.u = u; if (ur.length) f.ur = ur; if (b.length) f.b = b; if (br.length) f.br = br; if (d.length) f.d = d; if (mac.e.length) f.e = mac.e; if (G.bitti) f.bt = G.bitti; mac.e = []; mac.hits = mac.oks = 0; return f;
}
// saniyede dört kez çağrılır
function macNabiz() {
  const sn = Date.now(); if (sn - (mac.nb || 0) < 180) return; mac.nb = sn;   // takılmadan sonra biriken vuruşlar atılır
  mac.tur++; if (mac.kur) { if (mac.tur % 4 === 0) macYokla(); if (!mac.oyun || !G.kl || !mac.hat) return; if (mac.koltuk.some(k => k.id && !k.kur && Date.now() - k.son < 10000) && mac.hat.ok) macYolla(macFark()); else mac.e = []; return; }
  if (!mac.misafir) return; if (mac.tur % (mac.var && KLAR.length > 4 ? 14 : 8) === 0 && mac.hat.ok) macYolla(mac.var ? { t: 'n', id: mac.id } : { t: 'gel', id: mac.id, ver: VER }); if (mac.son && Date.now() - mac.son > 6000) { mac.son = 0; MACUI.bekle('kopuk'); }
}
// olaylar: dünyadakiler herkese, klanın kendi işleri yalnız sahibine
const HERKES = { die: 1, night: 1, day: 1 }, SAHIP = { built: 1, born: 1, tech: 1, pend: 1, loot: 1, hung: 1, susuz: 1, mut: 1, find: 1, say: 1, kac: 1, alarm: 1, drop: 1, in: 1 };
function macOlay(t, x) {
  if (!mac.kur || !mac.oyun) return; const s = v => v && typeof v === 'object' && v.id ? { i: v.id, k: v.k, x: +v.x.toFixed(2), y: +v.y.toFixed(2), team: v.team, f: v.f, yk: v.yk, ...(v.b ? { b: 1, s: v.s } : {}), ...(t === 'drop' ? { ca: v.ca, cr: v.cr } : {}) } : v, p = v => JSON.parse(JSON.stringify(v === undefined ? 0 : v, yuv));
  if (t === 'fx') { if (x.t === 'arrow' && ++mac.oks > 24) return; mac.e.push([-1, t, p(x)]); } else if (t === 'hit') { if (++mac.hits < 5) mac.e.push([-1, t, p({ x: x.x, y: x.y })]); }
  else if (t === 'age') mac.e.push([-1, t, [BEN, x]]); else if (HERKES[t]) mac.e.push([-1, t, p(s(x))]); else if (SAHIP[t] && G.kl[BEN].uz && !G.kl[BEN].kop) mac.e.push([BEN, t, p(s(x))]);
}

// ---- misafir ----
const macKimlik = oda => { const a = 'tt-mac-' + oda; try { let i = localStorage.getItem(a); if (!/^[a-z0-9]{16}$/.test(i || '')) { for (const k of Object.keys(localStorage)) if (k.startsWith('tt-mac-')) localStorage.removeItem(k); i = macKod(16); localStorage.setItem(a, i); } return i; } catch { return mac.id || macKod(16); } };
function macKatil(oda) { macKapat(); mac.misafir = 1; mac.oda = oda; mac.id = macKimlik(oda); mac.var = 0; mac.hat = hatAc(oda, misAl, ok => { if (ok) macYolla({ t: 'gel', id: mac.id, ver: VER }); else mac.var = 0; MACUI.durum(ok); }); }
function misAl(m) {
  if (!m || !mac.misafir) return; if (m.t === 'oda') return MACUI.oda(m); if (m.t === 'yok' && m.kime === mac.id) return MACUI.yok(m.neden);
  if (m.t === 'kapandi') { mac.var = 0; mac.son = 0; return MACUI.bekle('kapandi'); }
  if (m.t === 'tam' && (m.kime === mac.id || m.kim && Object.hasOwn(m.kim, mac.id))) { const j = temizle(m.z), y = m.kim ? m.kim[mac.id] : m.yer; if (!TKM.includes(y)) return; j.yer = y; j.units = j.units.filter(u => Object.hasOwn(U, u.k)); j.blds = j.blds.filter(b => Object.hasOwn(B, b.k)); const once = !!(G && G.kl && mac.yuk); savasOku(JSON.stringify(j)); mac.n = m.n; mac.var = 1; mac.yuk = 1; mac.son = Date.now(); return MACUI.basla(once); }
  if (m.t === 'f' && mac.var) { if (m.n <= mac.n) return; mac.son = Date.now(); if (m.n !== mac.n + 1) { mac.var = 0; return macYolla({ t: 'gel', id: mac.id, ver: VER }); } mac.n = m.n; macUygula(m); MACUI.geldi(m); }
}
function macUygula(f) {
  const E = (f.e || []).filter(e => e[0] === -1 || e[0] === YER), oynat = e => { try { let [, t, x] = e; if (x && typeof x === 'object' && x.i) { const o = G.by.get(x.i); x = t === 'drop' || !o ? { ...x, id: x.i } : o; } MACUI.olay(t, x); } catch (h) { console.warn('olay', e, h); } };
  E.filter(e => e[1] === 'die' || e[1] === 'fx' || e[1] === 'hit').forEach(oynat); let yol = 0; const ad = Math.max(2, Math.round(5 * f.h) + 1);
  if (Math.abs(G.t - f.s) > .6) G.t = f.s; else G.t += (f.s - G.t) * .2; G.nt = !!f.nt;
  for (const i of f.ur || []) { const u = G.by.get(i); if (u && !u.b) { G.units.splice(G.units.indexOf(u), 1); G.by.delete(i); } }
  for (const r of f.u || []) {
    const [id, k, team, x, y, hp, st, m, tg, cr, ml, ca, gb, sw] = r; if (!Object.hasOwn(U, k) || !(x >= 0 && x < N && y >= 0 && y < N)) continue; let u = G.by.get(id);
    if (!u) { u = { id, x, y, px: x, py: y, cd: 0, tt: rnd(9) }; G.units.push(u); G.by.set(id, u); }
    if (Math.hypot(u.x - x, u.y - y) > 4) { u.x = u.px = x; u.y = u.py = y; } u.tx = x; u.ty = y; u.kl = ad;
    Object.assign(u, { k, team, hp, st, act: m & 1, mv: m >> 1 & 1, kac: m & 4 ? 1 : 0, bos: m & 8 ? 2 : 0, f: m & 16 ? -1 : 1, tg: tg || null, cr: cr || undefined, ml: ml || undefined, ca, g: gb ? gb > 0 ? { b: gb } : { n: 0 } : null, sw: sw || undefined });
  }
  for (const i of f.br || []) { const b = G.by.get(i); if (!b || !b.b) continue; G.blds.splice(G.blds.indexOf(b), 1); G.by.delete(i); for (let y = 0; y < b.s; y++) for (let x = 0; x < b.s; x++) { const c = ix(b.x + x, b.y + y); G.occ[c] = 0; setBlk(c); } yol = 1; }
  for (const o of f.b || []) {
    if (!Object.hasOwn(B, o.k) || !Number.isInteger(o.x) || !Number.isInteger(o.y) || !inb(o.x, o.y) || !inb(o.x + B[o.k].s - 1, o.y + B[o.k].s - 1)) continue; o.s = B[o.k].s; let b = G.by.get(o.id);
    if (b) { for (const k of Object.keys(b)) if (!(k in o)) delete b[k]; Object.assign(b, o); } else { b = o; b.cd = 0; G.blds.push(b); G.by.set(b.id, b); for (let y = 0; y < b.s; y++) for (let x = 0; x < b.s; x++) { const c = ix(b.x + x, b.y + y); G.occ[c] = b.id; if (B[b.k].walk) G.node[c] = null; setBlk(c); } yol = 1; }
  }
  for (const [i, t, a, m, e] of f.d || []) if (Number.isInteger(i) && i >= 0 && i < N * N) { G.node[i] = t && Object.hasOwn(NODE, t) ? { t, a, m, ...(e ? { e } : {}) } : null; setBlk(i); yol = 1; }
  if (f.f) G.kl[YER].G.__proto__.finds = f.f;
  for (const t in f.k || {}) { const k = G.kl[t]; if (!k) continue; const { ins_, ...o } = f.k[t]; for (const q of Object.keys(o)) if (/^[a-zA-Z]\w*$/.test(q)) k.G[q] = o[q]; if (Array.isArray(ins_)) k.G.ins = ins_.map(([id, k, inb]) => ({ id, k, inb, team: +t, hp: 1 })); ile(+t, applyMods); }
  for (const [t, bot, kop, oldu] of f.kf || []) { const k = G.kl[t]; if (k) { k.bot = bot; k.kop = kop; if (oldu && !k.oldu) { k.oldu = 1; if (+t === YER) { G.exp.fill(1); G.vis.fill(1); MACUI.olay('elendin'); } } } }
  if (yol) mac.yol = 1; E.filter(e => e[1] !== 'die' && e[1] !== 'fx' && e[1] !== 'hit').forEach(oynat); if (f.bt && !G.bitti) { G.bitti = { tk: f.bt.tk, neden: f.bt.neden, t: +f.bt.t || 0 }; MACUI.olay('savasBitti', G.bitti); }
}
function macTick(dt) {   // iki haber arasında yalnız yürüyüş yumuşatılır
  G.t += dt; tickN++; for (const u of G.units) { u.px = u.x; u.py = u.y; if (u.kl > 0) { u.x += (u.tx - u.x) / u.kl; u.y += (u.ty - u.y) / u.kl; u.kl--; } }
  if (tickN % 8 === 0) { if (G.kl[YER].oldu) G.vis.fill(1); else reveal(); } if (tickN % 40 === 0 && mac.yol && !G.kl[YER].oldu) { mac.yol = 0; flood(); }
}
function macKapat(haber) {
  const h = mac.hat; if (h) { if (haber) h.yolla(mac.kur ? { t: 'kapandi' } : { t: 'git', id: mac.id }).then(() => setTimeout(h.kapat, 300)); else h.kapat(); if (haber) h.sessiz = 1; } Object.assign(mac, { kur: 0, misafir: 0, hat: null, koltuk: [], var: 0, yuk: 0, son: 0, e: [], oyun: 0, h: 1, p: 0 });
}
