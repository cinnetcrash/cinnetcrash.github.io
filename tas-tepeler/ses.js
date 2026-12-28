'use strict';
// Sesler: gerçek kayıtlardan alınmış vuruşlar ve doğa sesleri. Dosyalar yüklenemezse (ör. file://) üretilmiş seslere döner. Müzik ui.js'tedir.
const SES = { buf: {}, dongu: {}, iste: 0, son: {}, onceki: {}, yanki: null };
// ad: kaç ayrı kayıt var. Aynı kayıt art arda çalınmaz
const SESN = { balta: 5, kazma: 5, cekic: 4, ors: 3, vurus: 4, metal: 4, ot: 4, ok: 3, tasdus: 2, nara: 3, ini: 3, kurek: 2, su: 2, kus: 4 };
const SESD = ['dere', 'ates', 'gece', 'bocek', 'ruzgar', 'tipi', 'yagmur', 'adim', 'koy'];   // kesintisiz dönenler
const sesDosya = (k, i) => k === 'su' ? ['su', 'su2'][i] : k + (i + 1);
const SESLER = [...Object.keys(SESN).flatMap(k => Array.from({ length: SESN[k] }, (_, i) => sesDosya(k, i))), ...SESD, 'saplan', 'birak', 'tas', 'degirmen', 'comlek', 'dus', 'davul', 'devrik', 'sevinc', 'kova', 'kaval', 'koyun', 'keci', 'kisne', 'solu', 'at', 'kurt', 'baykus', 'havla'];
function sesYukle(c) {
  if (SES.iste || !/^http/.test(location.protocol)) return; SES.iste = 1;
  for (const k of SESLER) fetch(`ses/${k}.mp3?v=${VER}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(b => { SES.buf[k] = SESD.includes(k) ? dikissiz(c, b) : b; }).catch(() => { });
}
// çıkış: üst üste binen vuruşlar patlamasın diye sıkıştırıcı, yanında vadinin yankısı
function sesKur(c, out) {
  const s = c.createDynamicsCompressor(); s.threshold.value = -16; s.knee.value = 14; s.ratio.value = 5; s.attack.value = .004; s.release.value = .16; out.connect(s).connect(c.destination);
  const n = c.sampleRate * 1.5 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = c.sampleRate * .028 | 0; i < n; i++) { const t = i / n, a = .5 - .42 * t; y += ((Math.random() * 2 - 1) - y) * a; d[i] = y * Math.pow(1 - t, 3.2); } for (const [g, v] of [[.09, .5], [.17, .34], [.29, .2]]) for (let j = 0; j < 90; j++) d[(g + k * .011) * c.sampleRate + j | 0] += (Math.random() * 2 - 1) * v * (1 - j / 90); }
  const y = c.createConvolver(), g = c.createGain(); y.buffer = b; g.gain.value = .55; y.connect(g).connect(out); SES.yanki = y;
}
// döngünün sonu başına karışır, ek yeri duyulmaz
function dikissiz(c, b) {
  const r = b.sampleRate, x = r * .6 | 0, o = r * .06 | 0, d = b.getChannelData(0), n = d.length - 2 * o - x; if (n < x * 2) return b;
  const y = c.createBuffer(1, n, r), e = y.getChannelData(0); for (let i = 0; i < n; i++) e[i] = d[o + i]; for (let i = 0; i < x; i++) { const t = i / x; e[i] = d[o + i] * Math.sqrt(t) + d[o + n + i] * Math.sqrt(1 - t); } return y;
}
function sesSec(k) { const n = SESN[k]; if (!n) return k; let i = Math.random() * n | 0; if (i === SES.onceki[k]) i = (i + 1) % n; SES.onceki[k] = i; const a = sesDosya(k, i); return SES.buf[a] ? a : sesDosya(k, 0); }
// k: tek ad, çeşitli ad ya da seçenekler. uz: 0 yanı başında, 1 vadinin ucunda. sbt: perde oynamasın. Döner: çalındı mı
function cal(c, out, k, v = 1, hiz = 1, at = 0, pan = 0, uz = 0, sbt = 0) {
  if (Array.isArray(k)) k = k[Math.random() * k.length | 0]; const b = SES.buf[sesSec(k)]; if (!b) return false; if (v < .01) return true;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = hiz * (sbt ? 1 : .94 + Math.random() * .12); g.gain.value = v * (sbt ? 1 : .85 + Math.random() * .3); let u = s.connect(g);
  if (uz > .12) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 13000 * Math.pow(1 - Math.min(1, uz), 1.8); u = u.connect(f); }   // hava uzaktaki tizi yutar
  if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); u = u.connect(p); } u.connect(out);
  if (SES.yanki) { const y = c.createGain(); y.gain.value = .1 + .55 * uz; u.connect(y).connect(SES.yanki); } s.start(c.currentTime + Math.max(0, at)); return true;
}
// sürekli sesler: hedef düzeye yumuşakça gider
function dongu(c, out, k, v) {
  let o = SES.dongu[k]; if (!o) { if (v < .004 || !SES.buf[k]) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = SES.buf[k]; s.loop = true; g.gain.value = 0; s.connect(g).connect(out); s.start(0, Math.random() * s.buffer.duration); o = SES.dongu[k] = { s, g }; }
  o.v = v; o.g.gain.setTargetAtTime(v, c.currentTime, .7); if (v < .004) { if (!o.bit) o.bit = c.currentTime + 4; else if (c.currentTime > o.bit) { o.s.stop(); delete SES.dongu[k]; } } else o.bit = 0;
}
// ekranda nerede: [düzey, sağ-sol, uzaklık]
function yerSes(x, y) { const [a, b] = toScr(x, y), dx = (a - W / 2) / W * 2, dy = (b - H / 2) / H * 2, d = Math.hypot(dx, dy); return [clamp(1.25 - d * .8, 0, 1) * clamp(.45 + cam.z * .45, .5, 1), dx * .7, clamp((d - .35) * .7 + (1 - cam.z) * .5, 0, 1)]; }
const IS_SES = { wood: ['balta', .42], stone: ['kazma', .36], flint: ['kazma', .3], su: ['su', .2], balik: ['su', .18], un: ['degirmen', .16], ekmek: ['birak', .2], sarap: ['comlek', .2], mizrak: ['cekic', .24], ok: ['kazma', .18] };
// çevre: dere, ateş, rüzgâr, yağmur, böcekler, kuşlar, köyün uğultusu ve iş sesleri. Yaklaşık yarım saniyede bir çağrılır
function cevreSes(c, out, sus) {
  if (sus) { for (const k in SES.dongu) dongu(c, out, k, 0); return; }
  const dk = dark(), mv = season().n, kis = mv === 'kış', [hv, hg] = weather(), n0 = performance.now(), D = (k, v) => dongu(c, out, k, v), ara = (k, ms) => n0 - (SES.son[k] || 0) > ms && (SES.son[k] = n0);
  let s = 0; const [cx, cy] = toTile(W / 2, H / 2), R = Math.min(14, W / cam.z / TW / 3);
  for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) { const x = Math.round(cx + i), y = Math.round(cy + j); if (inb(x, y) && G.ter[ix(x, y)] >= 3 && G.exp[ix(x, y)]) s = Math.max(s, 1 - Math.hypot(i, j) / (R * 1.45)); }
  D('dere', s * .42); let f = 0; if (G.lit) for (const b of G.blds) if (b.team === BEN && b.prog >= 1 && (b.k === 'ocak' || b.k === 'ates')) f = Math.max(f, yerSes(b.x + b.s / 2, b.y + b.s / 2)[0] * (b.k === 'ocak' ? 1 : .7)); D('ates', f * .8);
  const yag = hv === 0 ? hg : 0, tip = hv === 3 ? hg : 0, es = .55 + .45 * Math.sin(n0 / 7300) * Math.sin(n0 / 3100 + 1);   // rüzgâr dalga dalga eser
  D('ruzgar', (kis ? .1 : .16) * es * (1.25 - .35 * Math.min(1.4, cam.z)) + yag * .06); D('tipi', kis ? .05 * es + tip * .26 : 0); D('yagmur', yag * .42);
  D('gece', kis || yag > .4 ? 0 : dk * .2); D('bocek', mv === 'yaz' && yag < .1 ? (1 - dk) * .15 : 0);
  // ocağın çevresinde konuşan kalabalık, yürüyen asker
  const [ov, , ou] = yerSes(HX + .5, HY + .5), kisi = G.units.reduce((a, u) => a + (u.team === BEN && u.k === 'insan'), 0); D('koy', kisi < 10 || cam.z < .55 ? 0 : ov * (1 - ou) * Math.min(1, kisi / 45) * (.3 - dk * .16));
  let yur = 0; for (const u of G.units) if (u.mv && U[u.k].mil && !U[u.k].at && u.k !== 'kopek' && (u.team === BEN || G.vis[ix(u.x | 0, u.y | 0)])) yur += yerSes(u.x, u.y)[0]; D('adim', yur < 2 ? 0 : Math.min(.3, .05 + yur * .02));
  const r = Math.random(), p = Math.random() * 1.4 - .7, uz = .3 + Math.random() * .6;
  if (dk < .35 && !kis && yag < .3 && r < .034) cal(c, out, mv === 'sonbahar' ? ['kus1', 'kus2'] : 'kus', .1 + Math.random() * .13, 1, 0, p, uz); else if (dk > .7 && r < .012) cal(c, out, 'baykus', .2, 1, 0, p, uz); else if (dk > .7 && r < .018) cal(c, out, 'kurt', .16, 1, 0, p, .8);
  if (r > .994) { const k = G.units.find(u => u.k === 'kopek' && u.team === BEN); if (k) { const [v, q, z] = yerSes(k.x, k.y); cal(c, out, 'havla', .06 + v * .16, 1, 0, q, Math.max(z, .3)); } }
  // iş sesleri: vuruş, ekrandaki kolun indiği ana denk gelir
  const L = G.units.filter(u => u.act && u.k === 'insan' && u.st !== 'attack' && (u.team === BEN || G.vis[ix(u.x | 0, u.y | 0)])).map(u => [u, ...yerSes(u.x, u.y)]).filter(a => a[1] > .1).sort((a, b) => b[1] - a[1] || a[0].id - b[0].id).slice(0, 6), t = n0 / 1000;
  L.forEach(([u, v, q, z], n) => {
    const m = u.ml || u.cr, [k, g] = u.st === 'build' ? ['cekic', .32] : IS_SES[m] || ['ot', .3], kes = /^(balta|kazma|cekic)$/.test(k), hz = kes ? 1.35 : .8, bk = (((.62 - (t * hz + u.id * .37)) % 1) + 1) % 1 / hz;
    if (bk < .48 && (kes || Math.random() < .55)) cal(c, out, G.age >= 5 && m === 'mizrak' ? 'ors' : k, v * g * (n < 2 ? 1 : .55), 1, bk - .045, q, z);
  });
  const at = G.units.find(u => U[u.k].at && u.mv && yerSes(u.x, u.y)[0] > .3); if (at && ara('at', 1500)) { const [v, q, z] = yerSes(at.x, at.y); cal(c, out, 'at', v * .34, 1, 0, q, z); }
  if (Math.random() < .03) { const A = G.blds.filter(b => (b.k === 'agil' && dk < .5 || b.k === 'ahir') && b.prog >= 1), b = A[Math.random() * A.length | 0]; if (b) { const [v, q, z] = yerSes(b.x + 1, b.y + 1); if (v > .2) cal(c, out, b.k === 'agil' ? ['koyun', 'keci'] : ['kisne', 'solu', 'solu'], v * .22, 1, 0, q, z); } }
}
