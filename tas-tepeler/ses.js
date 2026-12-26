'use strict';
// Sesler: kayıttan alınmış vuruşlar ve doğa sesleri. Dosyalar yüklenemezse (ör. file://) üretilmiş seslere döner. Müzik ui.js'tedir.
const SES = { buf: {}, dongu: {}, iste: 0, son: {} };
const SESLER = ['balta1', 'balta2', 'balta3', 'kazma1', 'kazma2', 'kazma3', 'cekic1', 'cekic2', 'cekic3', 'vurus1', 'vurus2', 'vurus3', 'metal1', 'metal2', 'metal3', 'ot1', 'ot2', 'ot3', 'ok1', 'ok2', 'saplan', 'birak', 'tas', 'degirmen', 'comlek', 'dus', 'davul', 'su', 'at', 'dere', 'ates', 'gece', 'kurt', 'baykus', 'kus1', 'kus2', 'koyun'];
function sesYukle(c) {
  if (SES.iste || !/^http/.test(location.protocol)) return; SES.iste = 1;
  for (const k of SESLER) fetch(`ses/${k}.mp3?v=${VER}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(b => { SES.buf[k] = /^(dere|ates|gece)$/.test(k) ? dikissiz(c, b) : b; }).catch(() => { });
}
// döngünün sonu başına karışır, ek yeri duyulmaz
function dikissiz(c, b) {
  const r = b.sampleRate, x = r * .6 | 0, o = r * .06 | 0, d = b.getChannelData(0), n = d.length - 2 * o - x; if (n < x * 2) return b;
  const y = c.createBuffer(1, n, r), e = y.getChannelData(0); for (let i = 0; i < n; i++) e[i] = d[o + i]; for (let i = 0; i < x; i++) { const t = i / x; e[i] = d[o + i] * Math.sqrt(t) + d[o + n + i] * Math.sqrt(1 - t); } return y;
}
// k: tek ad ya da seçenekler. Döner: çalındı mı
function cal(c, out, k, v = 1, hiz = 1, at = 0, pan = 0) {
  if (Array.isArray(k)) k = k[Math.random() * k.length | 0]; const b = SES.buf[k]; if (!b) return false; if (v < .01) return true;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = hiz * (.94 + Math.random() * .12); g.gain.value = v; s.connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); g.connect(p).connect(out); } else g.connect(out); s.start(c.currentTime + at); return true;
}
// sürekli sesler: hedef düzeye yumuşakça gider
function dongu(c, out, k, v) {
  let o = SES.dongu[k]; if (!o) { if (v < .01 || !SES.buf[k]) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = SES.buf[k]; s.loop = true; g.gain.value = 0; s.connect(g).connect(out); s.start(); o = SES.dongu[k] = { s, g }; }
  o.g.gain.setTargetAtTime(v, c.currentTime, .7); if (v < .01) { if (!o.bit) o.bit = c.currentTime + 4; else if (c.currentTime > o.bit) { o.s.stop(); delete SES.dongu[k]; } } else o.bit = 0;
}
// ekranda nerede: [düzey, sağ-sol]
function yerSes(x, y) { const [a, b] = toScr(x, y), dx = (a - W / 2) / W * 2, dy = (b - H / 2) / H * 2, d = Math.hypot(dx, dy); return [clamp(1.25 - d * .8, 0, 1) * clamp(.45 + cam.z * .45, .5, 1), dx * .7]; }
// çevre: dere, ateş, gece böcekleri, kuşlar. Yaklaşık yarım saniyede bir çağrılır
function cevreSes(c, out, sus) {
  if (sus) { for (const k in SES.dongu) dongu(c, out, k, 0); return; }
  const dk = dark(), kis = season().n === 'kış'; let s = 0; const [cx, cy] = toTile(W / 2, H / 2), R = Math.min(14, W / cam.z / TW / 3);
  for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) { const x = Math.round(cx + i), y = Math.round(cy + j); if (inb(x, y) && G.ter[ix(x, y)] >= 3 && G.exp[ix(x, y)]) s = Math.max(s, 1 - Math.hypot(i, j) / (R * 1.45)); }
  dongu(c, out, 'dere', s * .3); let f = 0; if (G.lit) for (const b of G.blds) if (b.team === 0 && b.prog >= 1 && (b.k === 'ocak' || b.k === 'ates')) f = Math.max(f, yerSes(b.x + b.s / 2, b.y + b.s / 2)[0] * (b.k === 'ocak' ? 1 : .7)); dongu(c, out, 'ates', f * .34);
  dongu(c, out, 'gece', kis ? 0 : dk * .22);
  const r = Math.random(), p = Math.random() * 1.4 - .7; if (dk < .3 && !kis && r < .035) cal(c, out, ['kus1', 'kus2'], .1 + Math.random() * .12, 1, 0, p); else if (dk > .7 && r < .012) cal(c, out, 'baykus', .2, 1, 0, p); else if (dk > .7 && r < .018) cal(c, out, 'kurt', .16, 1, 0, p);
  // ekrandaki işlerin sesi
  const L = G.units.filter(u => u.team === 0 && u.act && u.k === 'insan' && u.st !== 'attack'); for (let n = 0; n < 2 && L.length; n++) { const u = L[Math.random() * L.length | 0], [v, q] = yerSes(u.x, u.y); if (v < .1) continue; const m = u.ml || u.cr, k = u.st === 'build' ? ['cekic1', 'cekic2', 'cekic3'] : { wood: ['balta1', 'balta2', 'balta3'], stone: ['kazma1', 'kazma2', 'kazma3'], flint: ['kazma1', 'kazma2', 'tas'], su: 'su', balik: 'su', un: 'degirmen', ekmek: 'birak', sarap: 'comlek', mizrak: ['cekic2', 'tas'], ok: 'tas' }[m] || ['ot1', 'ot2', 'ot3']; cal(c, out, k, v * ({ wood: .3, su: .2, balik: .18, un: .16 }[m] || .22), 1, n * .23, q); }
  const at = G.units.find(u => U[u.k].at && u.mv && yerSes(u.x, u.y)[0] > .3), n = performance.now(); if (at && n - (SES.son.at || 0) > 1200) { SES.son.at = n; const [v, q] = yerSes(at.x, at.y); cal(c, out, 'at', v * .22, 1, 0, q); }
  if (dk < .5 && Math.random() < .03) { const b = G.blds.find(b => b.k === 'agil' && b.prog >= 1); if (b) { const [v, q] = yerSes(b.x + 1, b.y + 1); if (v > .2) cal(c, out, 'koyun', v * .2, 1, 0, q); } }
}
