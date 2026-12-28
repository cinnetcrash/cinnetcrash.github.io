// Çelik Hat — ses. Hiç ses dosyası yok: her şey Web Audio ile, katman katman üretilir.
//  · Tek atımlık sesler: ilk çatırtı (tiz gürültü) + gövde (süzgeçten geçen gürültü) + göğse vuran alt ses (düşen sinüs)
//    + döküntü/mekanik ayrıntılar. Her çalışta perde biraz oynar, aynı ses iki kez aynı duyulmaz.
//  · Açık arazi yankısı: üretilmiş bir darbe yanıtı (erken yansımalar + sönümlenen kuyruk) üzerinden.
//  · Konum: ekrandaki yere göre sağ–sol dengesi; uzaktaki ses kısılır, boğuklaşır ve yankısı artar.
//  · Sürekli sesler: alev makinesi, lazer, araç motorları, palet şıkırtısı, helikopter pervanesi, rüzgâr, gece böcekleri.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = () => Math.random();

export class Sfx {
  // ctx verilirse (ör. OfflineAudioContext) onu kullanır; verilmezse ilk kullanıcı dokunuşunda kendi bağlamını açar.
  constructor(ctx = null) {
    this.ctx = null; this.muted = false; this.last = {}; this.ends = [];
    this.hold = { flame: 0, laser: 0 }; this.amb = null; this.onDuck = null;
    if (ctx) this._init(ctx);
  }
  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      try { this._init(new AC()); } catch { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03); }

  // ---------------------------------------------------------------- kurulum
  _init(c) {
    this.ctx = c;
    const sr = c.sampleRate;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -15; comp.knee.value = 9; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    // son kat: tepeleri yumuşakça kırpan sınırlayıcı (0.75'e kadar dokunmaz, üstünü 1'in altında tutar)
    const lim = c.createWaveShaper(), lc = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); lc[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.23 * Math.tanh((a - 0.75) / 0.23)); }
    lim.curve = lc;
    const pre = c.createGain(); pre.gain.value = 0.5; const post = c.createGain(); post.gain.value = 1;   // eğri -2..2 aralığını kapsar
    this.master.connect(comp); comp.connect(pre); pre.connect(lim); lim.connect(post); post.connect(c.destination);
    this.dry = c.createGain(); this.dry.connect(this.master);
    this.rev = c.createConvolver(); this.rev.buffer = this._impulse(2.4);
    const rg = c.createGain(); rg.gain.value = 0.85; this.rev.connect(rg); rg.connect(this.master);

    // gürültü kaynakları: beyaz ve kahverengi (alçak ağırlıklı)
    const n = Math.floor(sr * 2);
    this.white = c.createBuffer(1, n, sr); this.brown = c.createBuffer(1, n, sr);
    const w = this.white.getChannelData(0), b = this.brown.getChannelData(0);
    let acc = 0;
    for (let i = 0; i < n; i++) { w[i] = R() * 2 - 1; acc = (acc + w[i] * 0.045) / 1.0045; b[i] = acc * 6.5; }
    // palet şıkırtısı: düzensiz aralıklı kısa metal tıkırtılar
    const tn = Math.floor(sr * 1.2);
    this.ticks = c.createBuffer(1, tn, sr);
    const td = this.ticks.getChannelData(0);
    for (let k = 0, at = 0; at < tn - 900; k++, at += Math.floor(sr * (0.06 + R() * 0.07))) {
      const amp = 0.4 + R() * 0.6, len = Math.floor(sr * (0.008 + R() * 0.012));
      for (let i = 0; i < len; i++) td[at + i] += (R() * 2 - 1) * amp * Math.exp(-i / (len * 0.3));
    }
    // yumuşak kırpma eğrileri: patlama gövdesine "çatlak" verir
    this.curves = {};
    this._loops();
  }
  // Açık arazi darbe yanıtı: birkaç erken yansıma (tepeler, binalar) ve giderek boğuklaşan kuyruk.
  _impulse(sec) {
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * sec), buf = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, k = 0.5 * Math.exp(-t * 7);                     // süzgeç zamanla kapanır
        lp += ((R() * 2 - 1) - lp) * (0.06 + k);
        d[i] = lp * Math.exp(-t / 0.42) * (t < 0.012 ? t / 0.012 : 1) * 0.5;
      }
      for (const [at, amp] of [[0.075, 0.55], [0.132, 0.38], [0.21, 0.3], [0.33, 0.2], [0.47, 0.13]]) {
        const s = Math.floor(sr * (at + (ch ? 0.011 : 0) + R() * 0.006)), len = Math.floor(sr * 0.004);
        for (let i = 0; i < len && s + i < n; i++) d[s + i] += (R() * 2 - 1) * amp * (1 - i / len);
      }
    }
    return buf;
  }
  _curve(k) {
    if (!this.curves[k]) { const a = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; a[i] = Math.tanh(x * k) / Math.tanh(k); } this.curves[k] = a; }
    return this.curves[k];
  }

  // ---------------------------------------------------------------- yapı taşları
  // Bir sesin çıkış zinciri: ses düzeyi → (uzaklık süzgeci) → sağ/sol → kuru yol + yankı gönderimi.
  _out(vol, send, pos) {
    const c = this.ctx, o = c.createGain(), d = pos ? pos.dist : 0;
    o.gain.value = vol / (1 + d * d * 1.5);
    let head = o;
    if (d > 0.15) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 15000 / (1 + d * 3.2); head.connect(f); head = f; }
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pos ? clamp(pos.pan, -1, 1) : 0; head.connect(p); head = p; o.pan = p.pan; }
    head.connect(this.dry);
    if (send > 0) { const s = c.createGain(); s.gain.value = send * (1 + d * 0.9); head.connect(s); s.connect(this.rev); }
    return o;
  }
  _shape(dst, k) { const s = this.ctx.createWaveShaper(); s.curve = this._curve(k); s.connect(dst); return s; }
  // zarf: varsayılan vurmalı (hızlı çıkış, üstel sönüm); swell: yavaş kabarıp yavaş söner
  _env(g, t, dur, o) {
    const a = o.a ?? 0.002, peak = o.g ?? 1;
    g.gain.setValueAtTime(0.0001, t);
    if (o.swell) {
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.setValueAtTime(peak, t + Math.max(a, dur - (o.rel ?? a)));
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
    } else {
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      if (o.hold) g.gain.setValueAtTime(peak, t + a + o.hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
  }
  _sweep(p, t, dur, o) {
    p.setValueAtTime(o.f0, t);
    if (o.f2) { p.exponentialRampToValueAtTime(o.f1, t + dur * (o.mid ?? 0.4)); p.exponentialRampToValueAtTime(o.f2, t + dur); }
    else if (o.f1) p.exponentialRampToValueAtTime(o.f1, t + dur * (o.ft ?? 1));
  }
  // gürültü patlaması: süzgeç türü, f0→f1(→f2) frekans kayması, q, g tepe düzeyi
  _n(dst, t, dur, o) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = o.brown ? this.brown : this.white; s.loop = true;
    f.type = o.type || 'lowpass'; f.Q.value = o.q ?? 0.7;
    this._sweep(f.frequency, t, dur, o); this._env(g, t, dur, o);
    s.connect(f); f.connect(g); g.connect(dst);
    s.start(t, R() * 1.7); s.stop(t + dur + 0.03);
  }
  // osilatör: dalga türü, f0→f1(→f2) perde kayması, lp verilirse alçak geçiren süzgeç
  _o(dst, t, dur, o) {
    const c = this.ctx, s = c.createOscillator(), g = c.createGain();
    s.type = o.type || 'sine';
    this._sweep(s.frequency, t, dur, o); this._env(g, t, dur, o);
    if (o.det) s.detune.value = o.det;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); f.connect(g); } else s.connect(g);
    g.connect(dst);
    s.start(t); s.stop(t + dur + 0.03);
  }
  // Patlama: k büyüklük (1 olağan). Çatırtı + kırpılmış gövde + gürleme + alt vuruş + saçılan döküntü.
  _boom(o, t, r, k) {
    this._n(o, t, 0.014, { type: 'highpass', f0: 2400, g: 0.8 });
    const sh = this._shape(o, 3);
    this._n(sh, t, 0.5 * k, { f0: 1900 * r, f1: 90, g: 1.0 });
    this._n(o, t + 0.02, 0.95 * k, { f0: 420, f1: 55, g: 0.6, a: 0.03, brown: true });
    this._o(o, t, 0.55 * k, { f0: 92 * r / Math.sqrt(k), f1: 25, g: 1.1 });
    for (let i = 0, m = Math.round(4 * k + R() * 2); i < m; i++) this._n(o, t + 0.14 + R() * 0.55 * k, 0.03 + R() * 0.05, { type: 'bandpass', f0: 1400 + R() * 3600, q: 3, g: 0.07 + R() * 0.1 });
    // araziden dönen boğuk yankı: ilk vuruştan çeyrek saniye kadar sonra, alçak ve kısık
    this._n(o, t + 0.2 + R() * 0.08, 0.6 * k, { f0: 520 * r, f1: 70, g: 0.2, a: 0.06, brown: true });
    this._o(o, t + 0.22, 0.4 * k, { f0: 58 * r, f1: 26, g: 0.3, a: 0.04 });
  }
  // pirinç benzeri nota: hafif akortsuz iki testere dişi, yumuşak giriş
  _brass(o, t, dur, f, g = 0.22) {
    for (const det of [-7, 8]) this._o(o, t, dur, { type: 'sawtooth', f0: f, det, lp: 1700, g, a: 0.03, rel: Math.min(0.2, dur * 0.5), swell: true });
    this._o(o, t, dur, { type: 'triangle', f0: f / 2, g: g * 0.8, a: 0.03, rel: 0.1, swell: true });
  }

  // ---------------------------------------------------------------- tek atımlık sesler
  // gap: aynı ses bu süreden (sn) sık çalınmaz. pos: { pan: -1..1, dist: 0 (ekran ortası) .. 1+ (ekran dışı) }
  play(name, gap = 0, pos = null) {
    const c = this.ctx, S = SOUNDS[name];
    if (!c || this.muted || !S) return;
    const now = c.currentTime;
    if (gap && now - (this.last[name] ?? -9) < gap) return;
    let w = 0;
    for (const e of this.ends) if (e > now) this.ends[w++] = e;
    this.ends.length = w;
    if (w >= (S.pri ? 40 : 22)) return;                   // çok ses üst üste binerse önemsizler atlanır
    this.last[name] = now; this.ends.push(now + S.dur);
    if (S.duck && this.onDuck) this.onDuck(S.duck, S.dur);         // büyük seste müzik bir an geri çekilir
    const o = this._out(S.vol, S.send, pos), t = now + 0.004;
    S.fn(this, o, t, 0.9 + R() * 0.2);
  }

  // ---------------------------------------------------------------- sürekli sesler
  _loops() {
    const c = this.ctx, L = this.L = {};
    const src = (buf, rate = 1) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, R()); return s; };
    const osc = (type, f) => { const s = c.createOscillator(); s.type = type; s.frequency.value = f; s.start(); return s; };
    const flt = (type, f, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
    const gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
    const chain = (...ns) => { for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]); return ns[ns.length - 1]; };
    const bus = (send) => {
      const g = gain(0), p = c.createStereoPanner ? c.createStereoPanner() : gain(1);
      chain(g, p, this.dry);
      if (send) chain(p, gain(send), this.rev);
      return { g: g.gain, pan: p.pan || null, in: g, level: 0 };
    };
    // alev makinesi: kükreyen geniş bantlı gürültü, düzensiz titreşimle
    L.flame = bus(0.15);
    const fl = gain(0.75);
    chain(src(this.white), flt('bandpass', 1050, 0.45), fl, L.flame.in);
    chain(src(this.brown), flt('lowpass', 420), gain(0.9), fl);
    chain(src(this.white), flt('highpass', 5200), gain(0.05), fl);
    chain(osc('sine', 7.3), gain(0.2), fl.gain); chain(osc('sine', 12.1), gain(0.13), fl.gain); chain(osc('sine', 3.1), gain(0.1), fl.gain);
    // lazer: gergin elektrik vızıltısı + ısındıkça incelen ıslık
    L.laser = bus(0.2);
    const lf = flt('bandpass', 1300, 2.2), lg = gain(1); L.laser.f = lf.frequency;
    chain(osc('sawtooth', 97), gain(0.9), lf, lg, L.laser.in);
    chain(osc('sawtooth', 146.4), gain(0.6), lf);
    chain(osc('square', 194.9), gain(0.4), lf);
    const wh = osc('sine', 2500); L.laser.whine = wh.frequency;
    chain(wh, gain(0.035), L.laser.in);
    chain(osc('sine', 50), gain(0.18), lg.gain);                       // şebeke uğultusu gibi titreme
    chain(osc('sine', 23), gain(120), lf.frequency);
    // araç motorları: alçak gürleme + iki silindir vuruşu
    L.engine = bus(0.1);
    const eg = gain(1);
    chain(src(this.brown), flt('lowpass', 150), gain(1.3), eg, L.engine.in);
    chain(osc('sawtooth', 37), flt('lowpass', 190), gain(0.5), eg);
    chain(osc('sawtooth', 55.6), flt('lowpass', 230), gain(0.32), eg);
    chain(osc('sine', 8.7), gain(0.16), eg.gain);
    // paletler
    L.tracks = bus(0.1);
    chain(src(this.ticks), flt('bandpass', 2300, 1.6), gain(2.2), L.tracks.in);
    chain(src(this.ticks, 0.63), flt('bandpass', 900, 1.2), gain(2.2), L.tracks.in);
    // helikopter: pervane vuruşlarıyla kesilen gürültü + alçak motor uğultusu
    L.rotor = bus(0.25);
    const chop = gain(0.45);
    chain(src(this.white), flt('lowpass', 620), chop, L.rotor.in);
    chain(osc('sawtooth', 12.6), gain(0.5), chop.gain);
    chain(osc('triangle', 50.4), gain(0.35), L.rotor.in);
    chain(src(this.white), flt('bandpass', 2900, 1.5), gain(0.05), L.rotor.in);
    // rüzgâr
    L.wind = bus(0);
    const wf = flt('bandpass', 380, 0.5), wg = gain(0.6);
    chain(src(this.brown), wf, wg, L.wind.in);
    chain(osc('sine', 0.11), gain(0.3), wg.gain); chain(osc('sine', 0.071), gain(150), wf.frequency);
    // gece böcekleri: hızlı titreyen tiz ton, aralıklarla susar
    L.night = bus(0);
    const c1 = gain(0.5), c2 = gain(0.5);
    chain(osc('sine', 4350), c1, c2, L.night.in);
    chain(osc('sine', 4720), gain(0.5), c1);
    chain(osc('square', 31), gain(0.5), c1.gain); chain(osc('sine', 0.83), gain(0.5), c2.gain);
  }
  _set(name, level, pan) {
    const l = this.L[name], t = this.ctx.currentTime;
    if (Math.abs(level - l.level) > 0.002) { l.level = level; l.g.setTargetAtTime(level, t, level > 0 ? 0.12 : 0.22); }
    if (pan != null && l.pan) l.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.25);
  }
  // Alev ve lazer: ateş sürdükçe her olay sesi "canlı tutar"; olay kesilince tick() söndürür.
  keep(name, pos, heat = 0) {
    if (!this.ctx || this.muted) return;
    this.hold[name] = 0.3;
    const att = pos ? 1 / (1 + pos.dist * pos.dist * 1.5) : 1;
    this._set(name, (name === 'flame' ? 0.045 : 0.32) * att, pos ? pos.pan : 0);
    if (name === 'laser') { const t = this.ctx.currentTime; this.L.laser.f.setTargetAtTime(1100 + heat * 1900, t, 0.15); this.L.laser.whine.setTargetAtTime(2300 + heat * 2600, t, 0.15); }
  }
  // Her karede: canlı tutulmayan sürekli sesleri söndürür.
  tick(dt) {
    if (!this.ctx) return;
    for (const k in this.hold) if (this.hold[k] > 0) { this.hold[k] -= dt; if (this.hold[k] <= 0) this._set(k, 0); }
  }
  // Ortam: s = { engine, tracks, rotor (0..1), pan, rotorPan (-1..1), night (0..1), wind (0..1) }; null hepsini susturur.
  ambient(s) {
    if (!this.ctx) return;
    const z = s || { engine: 0, tracks: 0, rotor: 0, night: 0, wind: 0 };
    this._set('engine', z.engine * 0.016, z.pan); this._set('tracks', z.tracks * 0.3, z.pan);
    this._set('rotor', z.rotor * 0.26, z.rotorPan); this._set('wind', (z.wind ?? 0) * 0.04); this._set('night', z.night * 0.02);
    if (!s) { this.hold.flame = this.hold.laser = 0; this._set('flame', 0); this._set('laser', 0); }
  }
}

// Ses tarifleri. vol: düzey, send: yankıya giden pay, dur: yaklaşık süre (sn), pri: 1 ise kalabalıkta bile çalınır.
// fn(s, o, t, r): s ses motoru, o çıkış, t başlangıç anı, r rastgele perde çarpanı (0.9–1.1).
const SOUNDS = {
  // ---- kendi silahlarımız
  mg: { vol: 1.0, send: 0.22, dur: 0.22, fn(s, o, t, r) {
    s._n(o, t, 0.03, { type: 'highpass', f0: 2300 * r, g: 0.6 });
    s._n(o, t, 0.085, { type: 'bandpass', f0: 1150 * r, f1: 360, q: 0.9, g: 0.85 });
    s._o(o, t, 0.065, { type: 'triangle', f0: 215 * r, f1: 68, g: 0.65 });
    s._n(o, t + 0.03, 0.15, { type: 'bandpass', f0: 620, f1: 280, q: 0.5, g: 0.1 });
    if (R() < 0.35) s._o(o, t + 0.07 + R() * 0.05, 0.05, { f0: 3400 + R() * 1500, g: 0.04 });        // yere düşen kovan
  } },
  // döner top: çok sık, kuru ve tiz atış; altında dönen namluların uğultusu
  gatling: { vol: 0.62, send: 0.2, dur: 0.16, fn(s, o, t, r) {
    s._n(o, t, 0.022, { type: 'highpass', f0: 3000 * r, g: 0.55 });
    s._n(o, t, 0.06, { type: 'bandpass', f0: 1500 * r, f1: 520, q: 1.1, g: 0.8 });
    s._o(o, t, 0.05, { type: 'triangle', f0: 250 * r, f1: 92, g: 0.55 });
    s._o(o, t, 0.075, { type: 'sawtooth', f0: 96 * r, f1: 88, g: 0.1 });                               // motor uğultusu
    if (R() < 0.25) s._o(o, t + 0.05 + R() * 0.04, 0.04, { f0: 3800 + R() * 1400, g: 0.03 });          // kovan
  } },
  // obüs: göğse vuran derin patlama, uzun yankılı gürleme, ardından çınlayan kama
  howitzer: { vol: 1.0, send: 0.8, dur: 2.2, pri: 1, fn(s, o, t, r) {
    s._n(o, t, 0.03, { type: 'highpass', f0: 2400, g: 0.8 });
    s._n(s._shape(o, 3), t, 0.7, { f0: 1900 * r, f1: 80, g: 1.1 });
    s._o(o, t, 0.95, { f0: 78 * r, f1: 21, g: 1.3 });
    s._o(o, t, 0.2, { type: 'triangle', f0: 240 * r, f1: 60, g: 0.45 });
    s._n(o, t + 0.06, 1.9, { f0: 380, f1: 70, g: 0.34, a: 0.05, brown: true });                        // uzaklara yayılan gürleme
    s._n(o, t + 0.34, 0.06, { type: 'bandpass', f0: 2100, q: 10, g: 0.14 });                           // kama
    s._n(o, t + 0.5, 0.09, { type: 'bandpass', f0: 1300, q: 6, g: 0.08 });                             // boş kovan yere düşer
  } },
  // İHA rampası: mancınık vuruşu, sonra hızla tizleşen pervane vızıltısı
  drone: { vol: 0.7, send: 0.3, dur: 1.5, pri: 1, fn(s, o, t, r) {
    s._n(o, t, 0.07, { f0: 1400, f1: 240, g: 0.8 });                                                   // ray boşalır
    s._o(o, t, 0.1, { type: 'triangle', f0: 190 * r, f1: 70, g: 0.6 });
    s._o(o, t + 0.04, 1.4, { type: 'sawtooth', f0: 150 * r, f1: 310 * r, g: 0.2, a: 0.08 });           // pervane
    s._o(o, t + 0.04, 1.4, { type: 'square', f0: 153 * r, f1: 318 * r, g: 0.07, a: 0.08 });
    s._n(o, t + 0.04, 1.3, { type: 'bandpass', f0: 700 * r, f1: 1500 * r, q: 2.2, g: 0.16, a: 0.1 });
  } },
  cannon: { vol: 0.95, send: 0.6, dur: 1.2, pri: 1, fn(s, o, t, r) {
    s._n(o, t, 0.02, { type: 'highpass', f0: 3000, g: 0.7 });
    s._n(s._shape(o, 2.5), t, 0.45, { f0: 2500 * r, f1: 130, g: 1.0 });
    s._o(o, t, 0.5, { f0: 108 * r, f1: 29, g: 1.15 });
    s._o(o, t, 0.11, { type: 'triangle', f0: 330 * r, f1: 85, g: 0.4 });
    s._n(o, t + 0.04, 0.9, { f0: 520, f1: 110, g: 0.22, a: 0.03, brown: true });
    s._n(o, t + 0.17, 0.04, { type: 'bandpass', f0: 2700, q: 9, g: 0.12 });                           // kama kapanır
    s._o(o, t + 0.17, 0.12, { f0: 1480 * r, g: 0.03 });
  } },
  rail: { vol: 0.95, send: 0.6, dur: 1.2, pri: 1, fn(s, o, t, r) {
    s._n(o, t, 0.015, { type: 'highpass', f0: 4200, g: 0.9 });                                         // ark çatırtısı
    s._o(o, t, 0.3, { type: 'sawtooth', f0: 3200 * r, f1: 140, lp: 5200, g: 0.4 });                    // hızlanan mermi
    s._o(o, t, 0.55, { f0: 92 * r, f1: 30, g: 1.1 });                                                   // gövde
    s._n(s._shape(o, 2), t, 0.35, { f0: 3000 * r, f1: 240, g: 0.7 });
    s._n(o, t + 0.05, 0.9, { type: 'bandpass', f0: 1800, f1: 500, q: 2.2, g: 0.16, a: 0.04 });          // ses hızını aşan şaklama kuyruğu
    for (let i = 0; i < 5; i++) s._n(o, t + 0.05 + R() * 0.3, 0.008 + R() * 0.01, { type: 'highpass', f0: 4000, g: 0.2 + R() * 0.25 });
  } },
  missile: { vol: 0.7, send: 0.35, dur: 1.3, pri: 1, fn(s, o, t, r) {
    s._n(o, t, 0.1, { f0: 950, f1: 190, g: 0.75 });                                                   // ateşleme
    s._n(o, t, 1.15, { type: 'bandpass', f0: 480 * r, f1: 2500 * r, f2: 1200, mid: 0.35, q: 1.3, g: 0.5, a: 0.07 });
    s._n(o, t, 1.0, { f0: 430, f1: 150, g: 0.6, a: 0.05, brown: true });
    s._n(o, t, 0.5, { type: 'highpass', f0: 5200, g: 0.1, a: 0.05 });
  } },
  mortar: { vol: 1.0, send: 0.4, dur: 0.6, pri: 1, fn(s, o, t, r) {
    s._o(o, t, 0.24, { f0: 152 * r, f1: 42, g: 1.2 });
    s._n(o, t, 0.13, { f0: 1100, f1: 170, g: 1.0 });
    s._n(o, t, 0.24, { type: 'bandpass', f0: 440 * r, q: 14, g: 0.55 });                              // namlu çınlar
    s._n(o, t + 0.02, 0.3, { type: 'bandpass', f0: 900, f1: 400, q: 0.6, g: 0.08 });
  } },
  emp: { vol: 0.8, send: 0.5, dur: 0.9, pri: 1, fn(s, o, t, r) {
    s._o(o, t, 0.42, { type: 'sawtooth', f0: 1900 * r, f1: 65, lp: 3200, g: 0.3 });
    s._o(o, t, 0.3, { type: 'square', f0: 56, lp: 900, g: 0.25, hold: 0.12 });
    s._o(o, t, 0.5, { f0: 78, f1: 30, g: 0.85 });
    for (let i = 0; i < 7; i++) s._n(o, t + R() * 0.42, 0.01 + R() * 0.012, { type: 'highpass', f0: 3800, g: 0.25 + R() * 0.35 });   // kıvılcım çıtırtısı
  } },
  // ---- düşman ateşi: daha boğuk, daha uzaktan
  egun: { vol: 0.9, send: 0.3, dur: 0.2, fn(s, o, t, r) {
    s._n(o, t, 0.025, { type: 'highpass', f0: 1800, g: 0.3 });
    s._n(o, t, 0.08, { type: 'bandpass', f0: 820 * r, f1: 300, q: 0.8, g: 0.75 });
    s._o(o, t, 0.06, { type: 'triangle', f0: 172 * r, f1: 60, g: 0.5 });
  } },
  ecannon: { vol: 0.75, send: 0.65, dur: 1.0, pri: 1, fn(s, o, t, r) {
    s._n(o, t, 0.02, { type: 'highpass', f0: 2400, g: 0.5 });
    s._n(s._shape(o, 2.5), t, 0.4, { f0: 1900 * r, f1: 120, g: 1.0 });
    s._o(o, t, 0.45, { f0: 92 * r, f1: 28, g: 1.1 });
    s._n(o, t + 0.04, 0.7, { f0: 450, f1: 100, g: 0.2, a: 0.03, brown: true });
  } },
  erocket: { vol: 0.5, send: 0.35, dur: 0.8, fn(s, o, t, r) {
    s._n(o, t, 0.09, { f0: 600, f1: 180, g: 0.55 });
    s._n(o, t, 0.7, { type: 'bandpass', f0: 650 * r, f1: 2100 * r, f2: 800, mid: 0.4, q: 1.4, g: 0.5, a: 0.05 });
    s._n(o, t, 0.6, { f0: 380, f1: 150, g: 0.4, a: 0.04, brown: true });
  } },
  // ---- patlamalar ve kayıplar
  boom: { vol: 0.8, send: 0.55, dur: 1.2, pri: 1, fn(s, o, t, r) { s._boom(o, t, r, 1); } },
  bigboom: { vol: 1.0, send: 0.75, dur: 2.2, pri: 1, duck: 0.5, fn(s, o, t, r) {
    s._boom(o, t, r * 0.9, 1.7);
    s._o(o, t + 0.09, 0.7, { f0: 64, f1: 22, g: 0.9 });                                                // ikinci vuruş
    s._n(o, t + 0.25, 1.5, { f0: 300, f1: 50, g: 0.35, a: 0.2, brown: true });
  } },
  // karargâhın son büyük patlaması: derin gümleme, ardından çöken beton ve uzun uğultu
  hqfall: { vol: 1.0, send: 0.85, dur: 3.4, pri: 1, duck: 0.35, fn(s, o, t, r) {
    s._boom(o, t, r * 0.78, 1.9);
    s._boom(o, t + 0.16, r * 0.9, 1.2);
    s._o(o, t, 2.6, { f0: 62, f1: 26, g: 0.5, a: 0.02 });
    s._n(o, t + 0.2, 2.6, { f0: 1100, f1: 70, g: 0.5, a: 0.3 });
    for (let i = 0; i < 14; i++) s._n(o, t + 0.5 + R() * 2.2, 0.04 + R() * 0.07, { type: 'bandpass', f0: 500 + R() * 2400, q: 4, g: 0.1 + R() * 0.14 });
  } },
  // enkazı ezen paletler: kısa metal çatırtısı
  crush: { vol: 0.7, send: 0.3, dur: 0.6, fn(s, o, t, r) {
    s._n(o, t, 0.28, { f0: 1800, f1: 260, g: 0.5, a: 0.01 });
    s._o(o, t, 0.3, { type: 'sawtooth', f0: 240 * r, f1: 60, lp: 900, g: 0.2, a: 0.01 });
    for (let i = 0; i < 5; i++) s._n(o, t + 0.03 + R() * 0.3, 0.02 + R() * 0.04, { type: 'bandpass', f0: 1200 + R() * 3000, q: 5, g: 0.16 + R() * 0.12 });
  } },
  hit: { vol: 0.6, send: 0.45, dur: 0.8, fn(s, o, t, r) {
    s._boom(o, t, r * 1.15, 0.65);
    for (let i = 0; i < 2; i++) s._o(o, t + 0.02 + R() * 0.08, 0.09, { f0: 1900 + R() * 2200, g: 0.1 });   // zırha çarpan şarapnel
  } },
  tdeath: { vol: 1.0, send: 0.7, dur: 2.2, pri: 1, duck: 0.55, fn(s, o, t, r) {
    s._boom(o, t, r * 0.95, 1.45);
    s._n(o, t + 0.1, 1.3, { f0: 950, f1: 110, g: 0.5, a: 0.12 });                                      // çöken yığın
    s._o(o, t + 0.05, 0.75, { type: 'sawtooth', f0: 190, f1: 55, lp: 650, g: 0.2, a: 0.05 });          // bükülen metal
    for (let i = 0; i < 9; i++) s._n(o, t + 0.3 + R() * 1.1, 0.03 + R() * 0.05, { type: 'bandpass', f0: 700 + R() * 2600, q: 4, g: 0.1 + R() * 0.12 });
  } },
  pop: { vol: 1.0, send: 0.15, dur: 0.3, fn(s, o, t, r) {
    s._o(o, t, 0.07, { f0: 195 * r, f1: 60, g: 0.7 });
    s._n(o, t, 0.08, { f0: 1300, f1: 280, g: 0.5 });
    s._n(o, t + 0.11, 0.1, { f0: 420, f1: 150, g: 0.22 });                                             // yere düşüş
  } },
  leak: { vol: 0.7, send: 0.4, dur: 0.9, pri: 1, fn(s, o, t) {
    s._o(o, t, 0.3, { f0: 72, f1: 33, g: 0.9 }); s._n(o, t, 0.2, { f0: 520, f1: 140, g: 0.55 });
    for (let i = 0; i < 2; i++) for (const det of [-9, 9]) s._o(o, t + 0.06 + i * 0.25, 0.22, { type: 'square', f0: i ? 410 : 545, det, lp: 1500, g: 0.2, a: 0.015, rel: 0.05, swell: true });   // alarm kornası
  } },
  // ---- inşa ve arayüz
  build: { vol: 0.9, send: 0.25, dur: 0.5, pri: 1, fn(s, o, t, r) {
    for (const [dt, g] of [[0, 1], [0.13, 0.6]]) { s._o(o, t + dt, 0.14, { f0: 132 * r, f1: 54, g: 0.9 * g }); s._n(o, t + dt, 0.11, { f0: 750, f1: 190, g: 0.6 * g }); }   // yere oturan ağırlık
    s._n(o, t + 0.27, 0.03, { type: 'bandpass', f0: 2900, q: 7, g: 0.45 });                            // mandal
    s._o(o, t + 0.27, 0.07, { type: 'triangle', f0: 1750, g: 0.1 });
  } },
  upgrade: { vol: 0.9, send: 0.2, dur: 0.7, pri: 1, fn(s, o, t, r) {
    s._o(o, t, 0.28, { type: 'sawtooth', f0: 140, f1: 540, lp: 1900, g: 0.2, a: 0.03, rel: 0.03, swell: true });   // matkap vınlaması
    s._n(o, t, 0.28, { type: 'bandpass', f0: 2400, q: 2, g: 0.09, a: 0.03, rel: 0.03, swell: true });
    s._n(o, t + 0.3, 0.05, { type: 'bandpass', f0: 1900, q: 6, g: 0.55 });                             // yerine oturur
    s._o(o, t + 0.3, 0.28, { f0: 880 * r, g: 0.12 }); s._o(o, t + 0.3, 0.34, { f0: 1320 * r, g: 0.08 });
  } },
  repair: { vol: 1.0, send: 0.1, dur: 0.4, fn(s, o, t, r) {
    for (let i = 0; i < 4; i++) s._n(o, t + i * 0.045, 0.02, { type: 'bandpass', f0: 3200 * r, q: 8, g: 0.5 });   // cırcır anahtar
    s._o(o, t + 0.2, 0.18, { f0: 1250 * r, g: 0.12 });
  } },
  sell: { vol: 0.9, send: 0.15, dur: 0.4, pri: 1, fn(s, o, t, r) {
    for (let i = 0; i < 3; i++) { s._o(o, t + i * 0.055, 0.16, { f0: (2300 + i * 650) * r, g: 0.24 }); s._o(o, t + i * 0.055, 0.1, { f0: (2300 + i * 650) * r * 2.76, g: 0.07 }); }
    s._n(o, t, 0.02, { type: 'highpass', f0: 5000, g: 0.2 });
  } },
  click: { vol: 1.0, send: 0.05, dur: 0.06, pri: 1, fn(s, o, t) {
    s._n(o, t, 0.03, { type: 'bandpass', f0: 2600, q: 2, g: 0.9 });
    s._o(o, t, 0.05, { f0: 1100, f1: 650, g: 0.35 });
  } },
  deny: { vol: 0.38, send: 0, dur: 0.3, pri: 1, fn(s, o, t) {
    s._o(o, t, 0.11, { type: 'square', f0: 118, lp: 700, g: 0.5, a: 0.008, rel: 0.03, swell: true });
    s._o(o, t + 0.13, 0.14, { type: 'square', f0: 98, lp: 700, g: 0.5, a: 0.008, rel: 0.04, swell: true });
  } },
  // ---- dalga ve sonuç
  wave: { vol: 0.5, send: 0.6, dur: 2.3, pri: 1, duck: 0.6, fn(s, o, t) {
    // hava saldırı sireni gibi yükselip alçalan iki ton
    for (const det of [-11, 12]) s._o(o, t, 2.2, { type: 'sawtooth', f0: 285, f1: 560, f2: 330, mid: 0.42, det, lp: 1350, g: 0.26, a: 0.3, rel: 0.7, swell: true });
    s._o(o, t, 2.2, { type: 'triangle', f0: 142, f1: 280, f2: 165, mid: 0.42, g: 0.2, a: 0.3, rel: 0.7, swell: true });
    s._o(o, t, 0.35, { f0: 88, f1: 38, g: 0.8 }); s._n(o, t, 0.2, { f0: 600, f1: 150, g: 0.4 });       // uzaktan davul
  } },
  cleared: { vol: 0.6, send: 0.45, dur: 0.9, pri: 1, fn(s, o, t) {
    s._n(o, t, 0.1, { type: 'bandpass', f0: 1900, q: 0.8, g: 0.35 });                                  // trampet
    s._brass(o, t, 0.16, 392); s._brass(o, t + 0.17, 0.5, 523.25);
  } },
  win: { vol: 0.55, send: 0.5, dur: 1.8, pri: 1, fn(s, o, t) {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => s._brass(o, t + i * 0.17, i === 3 ? 0.9 : 0.16, f));
    s._brass(o, t + 0.51, 0.9, 523.25, 0.14);
    s._n(o, t, 0.1, { type: 'bandpass', f0: 1900, q: 0.8, g: 0.35 }); s._n(o, t + 0.51, 0.14, { type: 'bandpass', f0: 1900, q: 0.8, g: 0.4 });
  } },
  lose: { vol: 0.55, send: 0.6, dur: 2.2, pri: 1, fn(s, o, t) {
    [329.63, 261.63, 196].forEach((f, i) => s._brass(o, t + i * 0.42, i === 2 ? 1.1 : 0.4, f, 0.2));
    s._n(o, t + 0.84, 1.3, { f0: 300, f1: 60, g: 0.5, a: 0.1, brown: true });
    s._o(o, t + 0.84, 0.9, { f0: 70, f1: 28, g: 0.8 });
  } },
  // hediye: paraşütle inen sandık yere oturur, ardından iki parlak çan notası
  gift: { vol: 0.6, send: 0.35, dur: 1.0, pri: 1, fn(s, o, t) {
    s._o(o, t, 0.16, { f0: 120, f1: 50, g: 0.7 }); s._n(o, t, 0.1, { f0: 800, f1: 200, g: 0.4 });
    [[0.12, 987.77], [0.27, 1318.5]].forEach(([dt, f], i) => {
      s._o(o, t + dt, 0.6, { f0: f, g: 0.22 }); s._o(o, t + dt, 0.35, { f0: f * 2.01, g: 0.08 }); s._o(o, t + dt, 0.2, { f0: f * 3.02, g: 0.04 });
      s._o(o, t + dt, 0.5, { type: 'triangle', f0: f / 2, g: 0.1 - i * 0.03 });
    });
  } },
  // yeni silah / üst seviye: ağır kilit açılır, pirinçler üç notayla yükselir
  unlock: { vol: 0.6, send: 0.45, dur: 1.4, pri: 1, fn(s, o, t) {
    s._n(o, t, 0.04, { type: 'bandpass', f0: 2300, q: 5, g: 0.6 }); s._o(o, t, 0.2, { f0: 140, f1: 48, g: 0.9 });
    s._n(o, t + 0.09, 0.05, { type: 'bandpass', f0: 1500, q: 6, g: 0.5 }); s._o(o, t + 0.09, 0.16, { f0: 110, f1: 44, g: 0.6 });
    [293.66, 392, 587.33].forEach((f, i) => s._brass(o, t + 0.22 + i * 0.15, i === 2 ? 0.75 : 0.14, f, 0.2));
    s._n(o, t + 0.52, 0.12, { type: 'bandpass', f0: 1900, q: 0.8, g: 0.3 });
  } },
  // ikinci hat açıldı: üç kez çalan iki tonlu alarm kornası, altında davul
  siren: { vol: 0.5, send: 0.6, dur: 2.6, pri: 1, duck: 0.55, fn(s, o, t) {
    for (let i = 0; i < 3; i++) {
      const at = t + i * 0.8;
      for (const det of [-10, 11]) {
        s._o(o, at, 0.34, { type: 'square', f0: 392, det, lp: 1600, g: 0.2, a: 0.02, rel: 0.06, swell: true });
        s._o(o, at + 0.36, 0.34, { type: 'square', f0: 311.13, det, lp: 1600, g: 0.2, a: 0.02, rel: 0.08, swell: true });
      }
      s._o(o, at, 0.3, { f0: 84, f1: 36, g: 0.8 }); s._n(o, at, 0.16, { f0: 560, f1: 150, g: 0.35 });
    }
  } },
  // ---- hava desteği: soldan sağa geçen jet (ses de ekranı boydan boya geçer, perdesi düşer)
  jet: { vol: 0.55, send: 0.5, dur: 3.1, pri: 1, duck: 0.6, fn(s, o, t) {
    s._n(o, t, 3.0, { type: 'bandpass', f0: 520, f1: 2700, f2: 430, mid: 0.38, q: 0.9, g: 0.75, a: 1.0, rel: 1.5, swell: true });
    s._n(o, t, 3.0, { f0: 1000, f1: 1400, f2: 260, mid: 0.38, g: 0.6, a: 1.0, rel: 1.6, swell: true, brown: true });
    s._o(o, t, 3.0, { type: 'sawtooth', f0: 205, f1: 190, f2: 118, mid: 0.38, lp: 900, g: 0.1, a: 1.0, rel: 1.5, swell: true });
    s._n(o, t, 3.0, { type: 'highpass', f0: 4200, g: 0.1, a: 1.1, rel: 1.6, swell: true });
    if (o.pan) { o.pan.setValueAtTime(-0.9, t); o.pan.linearRampToValueAtTime(0.9, t + 2.6); }
  } },
};
export const SOUND_NAMES = Object.keys(SOUNDS);
