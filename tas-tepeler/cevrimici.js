'use strict';
// Gerçek komşular: herkes kendi vadisinde oynar, kervan ve akınlar sunucu üzerinden gider. Kuralları sunucu/kur.sql koyar.
const AD1 = ['Kızıl', 'Ak', 'Kara', 'Boz', 'Ulu', 'Sessiz', 'Çevik', 'Bilge', 'Gece', 'Şafak', 'Taş', 'Ateş', 'Duman', 'Rüzgâr', 'Yıldız', 'Dağ'];
const AD2 = ['Turna', 'Tilki', 'Akbaba', 'Akrep', 'Yılan', 'Boğa', 'Ceylan', 'Aslan', 'Leylek', 'Örümcek', 'Pars', 'Kurt', 'Keçi', 'Doğan', 'Kirpi', 'Ayı'];
const cevAd = o => `${AD1[o.ad1]} ${AD2[o.ad2]}`, CEVAC = !!(SUNUCU.url && SUNUCU.anahtar);
const CYER = [1, 2, 3, 5];      // yakınlık sırasında gerçek oyunculara ayrılan yerler; en yakın komşu hep bilgisayarın klanı
const cev = { ac: 0, key: '', ad1: 0, ad2: 0, sira: [], al: [], kom: new Map(), durum: '', yol: new Map(), son: -1e9, is: 0, bekle: 0 };
let CA = null;                   // arayüz köprüsü; ui.js doldurur: { say, kaydet, ciz, basladi, dn }
const cint = (v, a, b) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : a);
const cevYaz = () => { try { localStorage.setItem('tt-cev', JSON.stringify({ ac: cev.ac, key: cev.key, ad1: cev.ad1, ad2: cev.ad2, sira: cev.sira, al: cev.al.slice(-200) })); } catch { } };
if (CEVAC) try {
  const o = JSON.parse(localStorage.getItem('tt-cev') || 'null');
  if (o && /^[0-9a-f-]{36}$/.test(o.key)) Object.assign(cev, { ac: o.ac ? 1 : 0, key: o.key, ad1: cint(o.ad1, 0, 15), ad2: cint(o.ad2, 0, 15), sira: Array.isArray(o.sira) ? o.sira.slice(0, 4).map(n => (Number.isInteger(n) ? n : 0)) : [], al: Array.isArray(o.al) ? o.al.filter(Number.isInteger) : [] });
} catch { }
const cevAnahtar = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };

function oyuncu(i) { if (!cev.ac || !cev.kom.size || i === G.site) return null; const k = CYER.indexOf(uzakSira().indexOf(i)); return k < 0 ? null : cev.kom.get(cev.sira[k]) || null; }
const cevDost = o => o.istedim && o.istedi, cevMesgul = e => cev.yol.has(e.id);
const cevYasak = o => (cevDost(o) ? 'Müttefikine saldıramazsın.' : o.kalkan ? 'Bu klan şu an koruma altında. Yeni kurulan ve yakın zamanda yenilen klanlara saldırılamaz.' : o.cag < 1 || o.cag < G.age - 2 ? 'Bu klan senden çok geride, savaşçıların gitmek istemiyor.' : '');

async function cevCagir(f, b) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch(`${SUNUCU.url.replace(/\/+$/, '')}/rest/v1/rpc/${f}`, { method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json', apikey: SUNUCU.anahtar }, body: JSON.stringify({ p_anahtar: cev.key, ...b }) });
    if (!r.ok) throw new Error('sunucu ' + r.status); return await r.json();
  } finally { clearTimeout(t); }
}
const cevOku = o => { if (!o || !Number.isSafeInteger(o.id) || o.id < 1) return null; return { id: o.id, ad1: cint(o.ad1, 0, 15), ad2: cint(o.ad2, 0, 15), yer: cint(o.yer, 0, SITES.length - 1), cag: cint(o.cag, 0, AGES.length - 1), nufus: cint(o.nufus, 0, 300), guc: cint(o.guc, 1, 400), acik: !!o.acik, kalkan: !!o.kalkan, istedim: !!o.istedim, istedi: !!o.istedi }; };
async function cevGir() {
  if (!CEVAC || !cev.ac || !CA?.basladi() || !G.lit || cev.is) return; cev.is = 1; cev.son = performance.now(); const key = cev.key, g0 = G;
  try {
    const r = await cevCagir('tt_gir', { p_klan: { ad1: cev.ad1, ad2: cev.ad2, yer: G.site, cag: G.age, guc: Math.round(guc(bosAsker()) * 10) / 10, nufus: pop() }, p_tut: cev.sira.filter(Boolean), p_aldim: cev.al.slice(-200) });
    if (key !== cev.key || !cev.ac) return; if (r.hata) { cev.durum = 'dolu'; return; }
    const L = (Array.isArray(r.komsu) ? r.komsu : []).map(cevOku).filter(Boolean).slice(0, 4); cev.kom = new Map(L.map(o => [o.id, o])); cev.durum = 'bagli';
    for (let i = 0; i < 4; i++) if (!cev.kom.has(cev.sira[i])) cev.sira[i] = 0;          // gidenin yeri boşalır, kalan yerinde durur
    for (const o of L) if (!cev.sira.includes(o.id)) { const i = cev.sira.indexOf(0); if (i >= 0) cev.sira[i] = o.id; }
    if (g0 === G && CA.basladi() && !G.over) { const P = (Array.isArray(r.posta) ? r.posta : []).filter(p => p && Number.isSafeInteger(p.id)); let n = 0; for (const p of P) if (!cev.al.includes(p.id)) { cev.al.push(p.id); cevHaber(p); n++; } cev.al = cev.al.slice(-200); cevYaz(); if (n) CA.kaydet(); } else cevYaz();
  } catch { if (key === cev.key) cev.durum = 'kopuk'; } finally { cev.is = 0; cevTazele(); }
}
const cevTazele = () => CA?.ciz();
function cevHaber(p) {
  const v = p.veri || {}, ad = cevAd({ ad1: cint(p.ad1, 0, 15), ad2: cint(p.ad2, 0, 15) });
  if (p.tur === 'ker' && Object.prototype.hasOwnProperty.call(DEGER, v.ne)) { const n = cint(v.n, 1, 320); gain(v.ne, n); emit('haber', { s: `${ad} klanından kervan geldi: ${n} ${RN[v.ne].toLocaleLowerCase('tr')}.`, iyi: 1 }); }
  else if (p.tur === 'itt') emit('haber', { s: v.tam ? `${ad} ittifakı kabul etti. Artık müttefiksiniz.` : `${ad} seninle ittifak istiyor. Dünya haritasından cevap ver.`, iyi: 1 });
  else if (p.tur === 'boz') emit('haber', { s: `${ad} ittifakı bozdu.`, bad: 1 });
  else if (p.tur === 'ak') {
    const n = cint(v.n, 1, 20); if (!v.kz) { gain('faith', 10); emit('haber', { s: `${ad} klanından ${n} akıncı geldi, vadin onları püskürttü. +10 inanç.`, iyi: 1 }); return; }
    const M4 = ['food', 'wood', 'stone', 'flint'], top = M4.reduce((a, k) => a + G.res[k], 0), k = Math.min(cint(v.g, 0, 400), top * .15); if (top > 0) for (const m of M4) G.res[m] = Math.max(0, G.res[m] - Math.round(k * G.res[m] / top));
    emit('haber', { s: `${ad} klanı ambarını bastı: ${Math.round(k)} mal gitti. 8 saat koruma altındasın.`, bad: 1 });
  }
}
const CHATA = { yok: 'klan göçmüş', sik: 'yollar kalabalık', dolu: 'ambarları dolu', kalkan: 'klan koruma altında', zayif: 'klan çok küçük', muttefik: 'artık müttefiksiniz' };
// Yolcu varınca sunucuya sorulur; cevap gelene kadar kapıda bekler, gelmezse eli boş döner.
function cevVar(e) {
  if (cev.yol.has(e.id)) { e.t1 = G.t + 1; return; } const g0 = G, ad = cevAd(e.o); e.t1 = G.t + 1;
  const don = () => { e.d = 1; e.t0 = G.t; e.t1 = G.t + yolSure(e.v); }, geri = s => { if (e.k === 'ker') e.m = { [e.ne]: e.a }; emit('haber', { s: `${ad} yolundan dönülüyor: ${s}.`, bad: 1 }); don(); };
  if (!CEVAC || !cev.ac) return geri('yol kapandı'); if (e.k === 'ker' && !e.p) { pusu(e); e.p = 1; }
  cev.yol.set(e.id, 1); const canli = () => g0 === G && G.w.e.includes(e) && !e.d;
  cevCagir(...(e.k === 'ker' ? ['tt_kervan', { p_kime: e.o.id, p_ne: e.ne, p_n: Math.max(1, Math.round(e.a)) }] : ['tt_akin', { p_kime: e.o.id, p_kisi: e.u.length, p_guc: guc(e.u) }])).then(r => {
    if (!canli()) return; if (r.hata) return geri(CHATA[r.hata] || 'yol kapalı');
    if (e.k === 'ker') { if (e.ist) e.m = { [e.ist]: takasO(e) }; G.w.tic++; emit('haber', { s: `Malın ${ad} klanına ulaştı.${e.ist ? ` Kervan ${e.m[e.ist]} ${RN[e.ist].toLocaleLowerCase('tr')} ile dönüyor.` : ''}`, iyi: 1 }); }
    else {
      const q = clamp(+r.q || 0, 0, 20), kz = q >= 1; e.kz = kz ? 1 : 0; const n = eksilt(e, kz ? clamp(.42 / q ** 1.6, .02, .42) : clamp(.75 - .35 * q, .4, .7));
      if (kz) { const g = cint(r.g, 0, 400); e.m = { food: Math.round(g * .5), wood: Math.round(g * .3), stone: Math.round(g * .2) }; G.w.zafer++; gain('faith', 15); emit('haber', { s: `${ad} akını kazanıldı${n ? `, ${n} savaşçı öldü` : ''}. Ganimet yolda.`, iyi: 1 }); }
      else emit('haber', { s: `${ad} akını püskürtüldü, ${n} savaşçı öldü. Kalanlar dönüyor.`, bad: 1 });
    } don(); CA.kaydet();
  }).catch(() => { if (canli()) geri('sunucuya ulaşılamadı'); }).finally(() => { cev.yol.delete(e.id); cev.son = -1e9; });
}
const takasO = e => Math.max(1, Math.round(e.a * DEGER[e.ne] / DEGER[e.ist] * 1.2));
async function cevItt(o, ac) {
  if (!o || cev.bekle) return; cev.bekle = 1;
  try { const r = await cevCagir('tt_ittifak', { p_kime: o.id, p_ac: ac }); if (r.hata) CA.say(r.hata === 'cok' ? 'En çok üç klanla ittifak kurabilirsin' : 'Bu klana ulaşılamadı', 1); else { o.istedim = ac; if (!ac) o.istedi = false; CA.say(r.tam ? `${cevAd(o)} artık müttefikin.` : ac ? 'İstek gönderildi. Karşı taraf da isteyince ittifak kurulur.' : 'İttifak bozuldu.'); } } catch { CA.say('Sunucuya ulaşılamadı', 1); }
  cev.bekle = 0; cevTazele();
}
const cevZar = () => { cev.ad1 = Math.random() * 16 | 0; cev.ad2 = Math.random() * 16 | 0; };
function cevAc() { cev.ac = 1; cev.durum = 'bagliyor'; cev.key = cevAnahtar(); cev.sira = []; cev.al = []; cevZar(); cevYaz(); CA.ciz(); cevGir(); }
function cevYeniAd() { cevZar(); cevYaz(); CA.ciz(); cev.son = performance.now() - 57000; }
async function cevSil() {
  try { await cevCagir('tt_sil', {}); } catch { CA.say('Sunucuya ulaşılamadı, kaydın silinmedi. Biraz sonra yine dene.', 1); return; }
  Object.assign(cev, { ac: 0, key: '', sira: [], al: [], kom: new Map(), durum: '' }); try { localStorage.removeItem('tt-cev'); } catch { } CA.say('Çevrimiçi kaydın silindi. Vadin olduğu gibi duruyor.'); cevTazele();
}
function cevKart(o) {
  return `<h3>${cevAd(o)}</h3><p>Gerçek bir oyuncu${o.acik ? ', şu an oyunda' : ''}. ${SITES[o.yer].n} yerleşimi, ${AGES[o.cag].n}, ${o.nufus} kişi.</p><p>${cevDost(o) ? '<b>Müttefik.</b> Büyük akınlarda sana savaşçı yollar.' : o.istedi ? '<b>Seninle ittifak istiyor.</b>' : o.istedim ? 'İttifak isteğin cevap bekliyor.' : o.kalkan ? 'Koruma altında, saldırılamaz.' : 'Kervan yollarsan malın onun ambarına gider.'}</p>${o.istedim ? `<button class="btn" data-a="oitt:0">${cevDost(o) ? 'İttifakı boz' : 'İsteği geri al'}</button>` : `<button class="btn go" data-a="oitt:1">${o.istedi ? 'İttifakı kabul et' : 'İttifak iste'}</button>`}`;
}
function cevBolum() {
  if (!CEVAC) return ''; if (!cev.ac) return '<h3>Gerçek komşular</h3><p>Haritadaki bazı vadilere başka oyuncular yerleşsin. Üyelik yok; sana rastgele bir klan adı verilir. Öbür oyuncular yalnız klan adını, yerleşimini, çağını, nüfusunu ve gücünü görür. Sen yokken biri akın yapabilir ama köyün yıkılmaz, malının en çok %15’i gider.</p><button class="btn go" data-a="cac">Katıl</button>';
  const n = cev.kom.size, d = { bagli: n ? `Bağlı. ${n} gerçek komşun var${CYER.some((k, j) => cev.kom.has(cev.sira[j]) && !tanidik(uzakSira()[k])) ? ', bazılarının yolu çağ atlayınca açılır' : ''}.` : 'Bağlı. Henüz başka oyuncu yok; biri katılınca haritada belirir.', kopuk: 'Sunucuya ulaşılamıyor. Oyun sürüyor, yine denenecek.', dolu: 'Sunucu şu an yeni klan almıyor.', bagliyor: 'Bağlanıyor…' }[cev.durum] || 'Bağlanıyor…';
  return `<h3>Gerçek komşular</h3><p>Klanın: <b>${cevAd(cev)}</b>. ${d}</p><div class="tabs"><button data-a="cad">Adı değiştir</button><button data-a="csil">${CA.dn.sil ? 'Emin misin? Sil' : 'Ayrıl ve kaydımı sil'}</button></div>`;
}
if (CEVAC) setInterval(() => { if (!document.hidden && performance.now() - cev.son > 60000) cevGir(); }, 2000);
