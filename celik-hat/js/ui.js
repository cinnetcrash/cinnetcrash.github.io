// Arayüz: DOM tabanlı piksel-stil HUD. Simgeler, oyundaki modellerin aynı dilimlerinden, dilimleri birer
// piksel yukarı kaydırarak çizilir. Metinler iki dillidir: t('Türkçe', 'English').
import { TOWERS, TOWER_ORDER, ENEMIES, LANE_WAVES, LANE_NAMES, TARGET_MODE_NAMES, DIFFICULTIES, AIR_OPTS, AIR_KEY } from './config.js';
import { ENEMY_MODELS } from './models.js';
import { t, low, lang, LANGS } from './i18n.js';

const sec = () => t(' sn', ' s');

function el(tag, cls, text, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

// parts: [{ name, lift (kaç katman yukarıda), angle }]
export function stackIcon(atlas, parts, angle = -0.55) {
  const models = atlas.models;
  let rad = 0, top = 0;
  for (const p of parts) { const m = models[p.name]; rad = Math.max(rad, Math.hypot(Math.max(m.px, m.w - m.px), Math.max(m.pz, m.d - m.pz))); top = Math.max(top, (p.lift || 0) + m.h); }
  const w = Math.ceil(rad * 2) + 4, h = Math.ceil(rad * 2 * 0.78 + top) + 4;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const cx = Math.round(w / 2), cy = h - 2 - Math.round(rad * 0.78);
  for (const p of parts) {
    const m = models[p.name], a = p.angle ?? angle;
    for (let k = 0; k < m.h; k++) {
      const cell = m.cells[k]; if (!cell) continue;
      ctx.setTransform(1, 0, 0, 0.78, cx, cy - (p.lift || 0) - k);
      ctx.rotate(a);
      ctx.drawImage(atlas.canvas, cell.x, cell.y, m.w, m.d, -m.px, -m.pz, m.w, m.d);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // yarı saydam kenarları temizle, sonra 1 piksel koyu kontur
  const img = ctx.getImageData(0, 0, w, h), d = img.data, solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { solid[i] = d[i * 4 + 3] > 110 ? 1 : 0; d[i * 4 + 3] = solid[i] ? 255 : 0; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) { d[i * 4] = 16; d[i * 4 + 1] = 14; d[i * 4 + 2] = 28; d[i * 4 + 3] = 255; }
  }
  ctx.putImageData(img, 0, 0);
  c.className = 'ico';
  c.style.width = `calc(var(--u) * ${w / 2})`; c.style.height = `calc(var(--u) * ${h / 2})`;   // modeller iki kat çözünürlükte
  return c;
}

// Kule türüne göre gösterilecek üç özellik satırı; n verilirse "şimdiki → sonraki seviye" biçiminde.
function statRows(def, s, n) {
  const ar = (f) => { const a = f(s), b = n ? f(n) : a; return a === b ? String(a) : `${a} → ${b}`; };
  const range = [t('Menzil', 'Range'), ar((x) => x.range)], dmg = t('Hasar', 'Damage');
  switch (def.kind) {
    case 'flame': return [[dmg, ar((x) => x.dmg)], range, [t('Yanma/sn', 'Burn/s'), ar((x) => x.burn)]];
    case 'beam': return [[t('Hasar/sn', 'Damage/s'), ar((x) => `${x.dmg}–${x.dmg * 3}`)], range, [t('Isınma', 'Warm-up'), ar((x) => x.ramp + sec())]];
    case 'emp': return [[t('Yavaşlatma', 'Slow'), ar((x) => { const p = Math.round((1 - x.slow) * 100); return t('%' + p, p + '%'); })], range, [t('Etki', 'Duration'), ar((x) => x.dur + sec())]];
    case 'salvo': return [[dmg, ar((x) => `${x.burst}×${x.dmg}`)], range, ['Salvo', ar((x) => (1 / x.rate).toFixed(1) + sec())]];
    default: return [[dmg, ar((x) => x.dmg)], range, [t('Atış/sn', 'Shots/s'), ar((x) => x.rate)]];
  }
}

const controls = () => [
  ['1 – 9 · Z C V', t('Kule seç', 'Select tower')], [AIR_KEY + ' · Shift + 1…5', t('Hava desteği', 'Air support')], [t('Boşluk', 'Space'), t('Dalgayı başlat', 'Start wave')],
  ['U / G / X / T', t('Yükselt / Onar / Sat / Hedef', 'Upgrade / Repair / Sell / Target')], ['Shift + G', t('Hepsini onar', 'Repair all')],
  ['Q · E', t('Kamerayı döndür', 'Rotate camera')], [t('WASD · sürükle', 'WASD · drag'), t('Kaydır', 'Pan')], [t('Tekerlek', 'Wheel'), t('Yakınlaş', 'Zoom')],
  ['F · P · M', t('Hız / Duraklat / Ses', 'Speed / Pause / Sound')], ['B · N', t('Müzik aç-kapa / Sonraki parça', 'Music on-off / Next track')],
];
const unlockAt = (n) => t(`${n}. dalgada açılır`, `unlocks at wave ${n}`);

export class UI {
  constructor(root, atlas, h) {
    this.root = root; this.atlas = atlas; this.h = h; this.c = new Map(); this.k = new WeakMap(); this.nextKey = -1; this.panelKey = '';
    this.towerIcon = {}; this.enemyIcon = {};
    for (const t of TOWER_ORDER) this.towerIcon[t] = () => stackIcon(atlas, [{ name: `${t}_base0` }, { name: `${t}_turret0`, lift: atlas.models[`${t}_base0`].mount }]);
    for (const e in ENEMIES) {
      const m = ENEMY_MODELS[e], parts = [{ name: m.body }];
      if (m.turret) parts.push({ name: m.turret, lift: atlas.models[m.body].mount });
      if (m.rotor) parts.push({ name: m.rotor, lift: atlas.models[m.body].mount, angle: 0.5 });
      this.enemyIcon[e] = () => stackIcon(atlas, parts, 2.55);
    }
    this._hud(); this._title(); this._pause(); this._end();
  }
  _labels() { this.L = { wave: t('DALGA ', 'WAVE '), w: t('D ', 'W '), sec: sec(), ready: t('HAZIR', 'READY'), level: t('Seviye', 'Level') }; }
  // dil değişince bütün arayüz baştan kurulur
  rebuild() {
    for (const e of [this.hud, this.title, this.pauseEl, this.endEl]) e.remove();
    this.c = new Map(); this.k = new WeakMap(); this.nextKey = -1; this.panelKey = '';
    this._hud(); this._title(); this._pause(); this._end();
  }
  _langs(parent) {
    const g = el('div', 'langs', null, parent);
    for (const [id, code, name] of LANGS) {
      const b = el('button', 'btn lang' + (id === lang() ? ' on' : ''), code, g);
      b.title = name; b.setAttribute('aria-label', name);
      b.addEventListener('click', () => this.h.lang(id));
    }
  }

  set(e, text) { if (this.c.get(e) !== text) { this.c.set(e, text); e.textContent = text; } }
  cls(e, name, on) { let m = this.k.get(e); if (!m) this.k.set(e, m = {}); if (m[name] !== on) { m[name] = on; e.classList.toggle(name, on); } }

  // ------------------------------------------------------------ HUD
  _hud() {
    this._labels();
    const hud = this.hud = el('div', 'hud', null, this.root); hud.hidden = true;
    const top = this.top = el('div', 'top', null, hud);
    const stat = (label, cls) => { const s = el('div', 'stat box ' + cls, null, top); el('span', 'lbl', label, s); return el('b', '', '0', s); };
    this.sWave = stat(t('DALGA', 'WAVE'), 'wave'); this.sMoney = stat(t('BÜTÇE', 'FUNDS'), 'money'); this.sLives = stat(t('KARARGÂH', 'HQ'), 'lives');
    const nx = this.next = el('div', 'next box', null, top);
    this.nextLbl = el('span', 'lbl', t('SIRADAKİ', 'NEXT'), nx); this.nextList = el('div', 'nextlist', null, nx);
    const ctl = this.ctl = el('div', 'ctl', null, top);
    const cb = (text, title, fn) => { const b = el('button', 'btn sq', text, ctl); b.title = title; b.addEventListener('click', fn); return b; };
    this.bSpeed = cb('1×', t('Oyun hızı [F]', 'Game speed [F]'), () => this.h.speed());
    this.bPause = cb('II', t('Duraklat [P]', 'Pause [P]'), () => this.h.pause());
    this.bMute = cb('♪', t('Ses [M]', 'Sound [M]'), () => this.h.mute());
    this.bMusic = cb('♫', t('Müzik aç / kapa [B] · sonraki parça [N]', 'Music on / off [B] · next track [N]'), () => this.h.music());
    this.bMusic.addEventListener('contextmenu', (e) => { e.preventDefault(); this.h.nextTrack(); });
    this.bHd = cb('HD', t('Görüntü kalitesi: yüksek / klasik [K]', 'Graphics quality: high / classic [K]'), () => this.h.quality());

    this.bannerEl = el('div', 'banner', null, hud);
    this.bannerT = el('div', 'bt', '', this.bannerEl); this.bannerS = el('div', 'bs', '', this.bannerEl);
    this.hint = el('div', 'hint box', '', hud); this.hint.hidden = true;
    this.trackEl = el('div', 'track', '', hud);

    // alt çubuk
    const bot = this.bottom = el('div', 'bottom', null, hud);
    const bar = el('div', 'bar', null, bot);
    this.tBtn = {}; this.tCost = {};
    for (const tk of TOWER_ORDER) {
      const def = TOWERS[tk], b = el('button', 'btn tower', null, bar);
      el('span', 'key', def.key.toUpperCase(), b); b.appendChild(this.towerIcon[tk]());
      el('span', 'nm', def.short, b); this.tCost[tk] = el('span', 'cost', String(def.levels[0].cost), b);
      b.addEventListener('click', () => this.h.tower(tk));
      const st = def.levels[0];
      this._tip(b, def.name, def.desc, statRows(def, st, null).map(([k, v]) => `${k} ${v}`).join(' · '), `${t('Yer', 'Ground')} ${def.ground ? '✓' : '✗'}  ${t('Hava', 'Air')} ${def.air ? '✓' : '✗'}  ·  ${t('Sağlamlık', 'Durability')} ${st.hp}` + (def.unlock ? `  ·  ${unlockAt(def.unlock + 1)}` : ''));
      this.tBtn[tk] = b;
    }
    // seçili kule paneli
    const p = this.panel = el('div', 'panel box', null, bot); p.hidden = true;
    const ph = el('div', 'phead', null, p);
    this.pIcon = el('div', 'picon', null, ph);
    const pt = el('div', 'ptitle', null, ph);
    this.pName = el('div', 'pname', '', pt); this.pLv = el('div', 'plv', '', pt);
    this.pStats = el('div', 'pstats', null, p);
    this.pRows = [0, 1, 2, 3, 4].map(() => { const r = el('div', 'row', null, this.pStats); return { lbl: el('span', '', '', r), val: el('b', '', '', r) }; });
    const pb = el('div', 'pbtns', null, p);
    this.bUp = el('button', 'btn up', '', pb); this.bUp.addEventListener('click', () => this.h.upgrade());
    this.bRepair = el('button', 'btn rep', '', pb); this.bRepair.addEventListener('click', () => this.h.repair());
    this.bSell = el('button', 'btn sell', '', pb); this.bSell.addEventListener('click', () => this.h.sell());
    this.bTarget = el('button', 'btn tgt', '', pb); this.bTarget.addEventListener('click', () => this.h.target());

    // sağ alt: hava desteği seçenekleri ve dalga düğmesi
    const rg = el('div', 'rightgrp', null, bot), airs = el('div', 'airs', null, rg);
    this.airBtn = []; this.airSt = []; this.airFill = [];
    AIR_OPTS.forEach((o, i) => {
      const ab = el('button', 'btn airbtn', null, airs);
      el('span', 'key', i ? 'Sh' + (i + 1) : AIR_KEY, ab); el('span', 'nm', o.short, ab);
      this.airSt[i] = el('span', 'cost', t('HAZIR', 'READY'), ab); this.airFill[i] = el('span', 'cd', null, ab);
      ab.addEventListener('click', () => this.h.air(i));
      const stat = o.kind === 'supply' ? t(`Etki alanı ${o.radius}`, `Radius ${o.radius}`) : o.kind === 'strafe' ? t(`Şerit ${o.len} · yer ve hava`, `Strip ${o.len} · ground and air`) : t(`${o.bombs} bomba · hasar ${o.dmg}`, `${o.bombs} ${o.bombs === 1 ? 'bomb' : 'bombs'} · damage ${o.dmg}`);
      this._tip(ab, o.name, o.desc, `${stat} · ` + t(`${o.cooldown} sn'de bir`, `every ${o.cooldown} s`), t('Ücretsiz · hasar dalgayla artar · bekleme 20., 40., 60. dalgadan sonra yarıya iner', 'Free · damage grows with the wave · cooldown halves after waves 20, 40 and 60') + (o.unlock ? `  ·  ${unlockAt(o.unlock + 1)}` : '') + `  ·  ${t('kısayol', 'shortcut')} ${i ? 'Shift+' + (i + 1) : AIR_KEY + t(' ya da ', ' or ') + 'Shift+1'}`);
      this.airBtn[i] = ab;
    });
    this.bAir = this.airBtn[0];
    const wb = this.bWave = el('button', 'btn wavebtn', null, rg);
    this.waveT = el('span', 'wt', '', wb); this.waveS = el('span', 'ws', '', wb);
    wb.addEventListener('click', () => this.h.wave());

    this.tip = el('div', 'tip box', null, hud); this.tip.hidden = true;
    this.floats = el('div', 'floats', null, hud);
  }

  _tip(btn, name, desc, stats, extra) {
    const show = () => {
      this.tip.textContent = '';
      el('div', 'tn', name, this.tip); el('div', 'td', desc, this.tip); el('div', 'ts', stats, this.tip); el('div', 'te', extra, this.tip);
      this.tip.hidden = false;
      const r = btn.getBoundingClientRect(), s = this.root.getBoundingClientRect(), tw = this.tip.offsetWidth;
      this.tip.style.left = Math.max(4, Math.min(s.width - tw - 4, r.left - s.left + r.width / 2 - tw / 2)) + 'px';
      this.tip.style.bottom = (s.bottom - r.top + 6) + 'px';
    };
    btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); });
    btn.addEventListener('pointerleave', () => { this.tip.hidden = true; });
    btn.addEventListener('focus', show); btn.addEventListener('blur', () => { this.tip.hidden = true; });
  }

  _controls(parent) {
    const g = el('div', 'keys', null, parent);
    for (const [k, v] of controls()) { el('b', '', k, g); el('span', '', v, g); }
  }

  _title() {
    const o = this.title = el('div', 'overlay title', null, this.root);
    const card = el('div', 'card', null, o);
    this._langs(card);
    el('div', 'kicker', t('KULE SAVUNMA', 'TOWER DEFENSE'), card);
    el('h1', '', 'ÇELİK HAT', card);
    el('p', 'lead', t('Zırhlı konvoy kıvrımlı yoldan karargâha geliyor ve mevzilerine ateş açıyor. Karargâh ortada; hattı kur, hasarı onar. Dalgaların sonu yok: dayanabildiğin kadar dayan. Her 20 dalgada yeni bir hat ve yeni bir ağır silah açılır.',
      'An armored convoy is rolling down the winding road toward your headquarters, firing on your positions. The HQ sits in the middle: build the line, repair the damage. The waves never end: hold out as long as you can. Every 20 waves a new lane and a new heavy weapon open up.'), card);
    const dr = el('div', 'diffs', null, card);
    this.diffBtns = {};
    for (const d of DIFFICULTIES) {
      const b = this.diffBtns[d.id] = el('button', 'btn diff', d.name, dr);
      b.addEventListener('click', () => this.h.diff(d.id));
    }
    this.bestEl = el('div', 'best', '', card);
    const go = el('button', 'btn go', t('HAREKÂTI BAŞLAT', 'START OPERATION'), card);
    go.addEventListener('click', () => this.h.start());
    this._controls(card);
  }
  _pause() {
    const o = this.pauseEl = el('div', 'overlay pause', null, this.root); o.hidden = true;
    const card = el('div', 'card', null, o);
    this._langs(card);
    el('h2', '', t('DURAKLATILDI', 'PAUSED'), card);
    this._controls(card);
    const r = el('div', 'rowbtns', null, card);
    el('button', 'btn go', t('DEVAM', 'RESUME'), r).addEventListener('click', () => this.h.pause());
    el('button', 'btn', t('ANA MENÜ', 'MAIN MENU'), r).addEventListener('click', () => this.h.menu());
  }
  _end() {
    const o = this.endEl = el('div', 'overlay end', null, this.root); o.hidden = true;
    const card = el('div', 'card', null, o);
    this.endT = el('h2', '', '', card); this.endS = el('p', 'lead', '', card);
    this.endStats = el('div', 'keys stats', null, card);
    const r = el('div', 'rowbtns', null, card);
    el('button', 'btn go', t('TEKRAR OYNA', 'PLAY AGAIN'), r).addEventListener('click', () => this.h.start());
    el('button', 'btn', t('ANA MENÜ', 'MAIN MENU'), r).addEventListener('click', () => this.h.menu());
  }

  showTitle(diff, best) {
    this.title.hidden = false; this.hud.hidden = true; this.pauseEl.hidden = true; this.endEl.hidden = true;
    for (const d of DIFFICULTIES) this.diffBtns[d.id].classList.toggle('on', d.id === diff);
    const b = best && best[diff];
    this.bestEl.textContent = b ? t(`En iyi sonuç: ${b}. dalga`, `Best: wave ${b}`) : '';
  }
  showGame() { this.title.hidden = true; this.endEl.hidden = true; this.pauseEl.hidden = true; this.hud.hidden = false; this.nextKey = -1; this.panelKey = ''; this.floats.textContent = ''; }
  showPause(on) { this.pauseEl.hidden = !on; }
  showEnd(won, sim, diffName) {
    this.endEl.hidden = false;
    const held = Math.max(0, sim.wave - 1), rec = won;       // won: yeni rekor mu
    this.endT.textContent = t('KARARGÂH DÜŞTÜ', 'HEADQUARTERS FELL');
    this.endT.className = 'lose';
    this.endS.textContent = t(`${held} dalga püskürtüldü; konvoy ${sim.wave}. dalgada hattı yardı.`, `${held} ${held === 1 ? 'wave' : 'waves'} repelled; the convoy broke through on wave ${sim.wave}.`) + (rec ? t(' Yeni rekor!', ' New record!') : '');
    this.endStats.textContent = '';
    const rows = [[t('Zorluk', 'Difficulty'), diffName], [t('Ulaşılan dalga', 'Wave reached'), sim.wave], [t('Açık hat', 'Open lanes'), sim.lanes], [t('İmha edilen', 'Destroyed'), sim.stats.kills], [t('Kurulan mevzi', 'Towers built'), sim.stats.built], [t('Kaybedilen mevzi', 'Towers lost'), sim.stats.lost], [t('Kazanılan bütçe', 'Funds earned'), sim.stats.earned], [t('Hava desteği', 'Air support calls'), sim.stats.strikes], [t('Karargâh', 'HQ'), `${sim.lives} / 20`]];
    for (const [k, v] of rows) { el('span', '', k, this.endStats); el('b', '', String(v), this.endStats); }
  }

  insets() {
    if (this.hud.hidden) return { top: 0, bottom: 0 };
    const bh = this.bottom.offsetHeight;
    this.root.style.setProperty('--bh', bh + 'px');     // alt çubuk dar ekranda iki sıra olabilir: panel ve ipucu onun üstüne oturur
    this._topH();
    return { top: this.top.offsetHeight + 4, bottom: bh + 4 };
  }

  // parça adı düğme sırasının hemen altına oturur (dar ekranda düğmeler ikinci sıraya iner; sıradaki dalga kutusu dolunca da kayabilir)
  _topH() { this.root.style.setProperty('--th', Math.round(this.ctl.getBoundingClientRect().bottom - this.hud.getBoundingClientRect().top) + 'px'); }
  // çalan parçanın adı: üst çubuğun altında birkaç saniye görünür
  track(title) {
    if (this.hud.hidden) return;
    this._topH();
    this.trackEl.textContent = '♫ ' + title;
    this.trackEl.classList.remove('show'); void this.trackEl.offsetWidth; this.trackEl.classList.add('show');
  }
  banner(title, sub = '') {
    this.bannerT.textContent = title; this.bannerS.textContent = sub;
    this.bannerEl.classList.remove('show'); void this.bannerEl.offsetWidth; this.bannerEl.classList.add('show');
  }
  float(x, y, text, cls = '') {
    if (this.floats.childElementCount > 40) this.floats.firstElementChild.remove();
    const f = el('div', 'float ' + cls, text, this.floats);
    f.style.left = Math.round(x) + 'px'; f.style.top = Math.round(y) + 'px';
    f.addEventListener('animationend', () => f.remove());
  }

  // ------------------------------------------------------------ her karede
  update(sim, st) {
    if (this.hud.hidden) return;
    this.set(this.sWave, String(sim.wave));
    this.set(this.sMoney, String(sim.money));
    this.set(this.sLives, String(sim.lives));
    this.cls(this.sLives.parentElement, 'low', sim.lives <= 7);
    this.set(this.bSpeed, st.speed + '×');
    this.set(this.bPause, st.paused ? '▶' : 'II');
    this.cls(this.bMute, 'off', st.muted);
    this.cls(this.bMusic, 'off', !st.music || st.muted);
    this.set(this.bHd, st.hd ? 'HD' : 'SD');

    // sıradaki dalga
    const nw = sim.wave + 1;
    if (nw !== this.nextKey) {
      this.nextKey = nw; this.nextList.textContent = '';
      { const li = LANE_WAVES.indexOf(nw - 1); if (li > 0) el('span', 'nx', (li + 1) + t(' HAT', ' LANES'), this.nextList).title = t(`Bu dalgadan itibaren düşman ${low(LANE_NAMES[li])}ndan da gelir`, `From this wave on the enemy also comes along the ${low(LANE_NAMES[li])}`); }
      for (const { type, n } of sim.wavePreview(nw)) {
        const g = el('span', 'nx', null, this.nextList); g.title = ENEMIES[type].name;
        g.appendChild(this.enemyIcon[type]()); el('b', '', '×' + n, g);
      }
    }
    // kule düğmeleri
    for (const t of TOWER_ORDER) {
      const b = this.tBtn[t];
      const locked = !sim.towerUnlocked(t);
      this.cls(b, 'locked', locked);
      this.set(this.tCost[t], locked ? this.L.wave + (TOWERS[t].unlock + 1) : String(TOWERS[t].levels[0].cost));
      this.cls(b, 'poor', !locked && sim.money < TOWERS[t].levels[0].cost);
      this.cls(b, 'on', !!st.mode && st.mode.build === t);
    }
    for (let i = 0; i < AIR_OPTS.length; i++) {
      const b = this.airBtn[i], locked = !sim.airUnlocked(i), cd = locked ? 0 : sim.airCds[i];
      this.cls(b, 'locked', locked); this.cls(b, 'poor', cd > 0); this.cls(b, 'on', !!st.mode && !!st.mode.aim && (st.mode.opt || 0) === i);
      this.set(this.airSt[i], locked ? this.L.w + (AIR_OPTS[i].unlock + 1) : cd > 0 ? Math.ceil(cd) + this.L.sec : this.L.ready);
      const fill = Math.round((cd / (sim.airMax[i] || 1)) * 100);
      if (this.c.get(this.airFill[i]) !== fill) { this.c.set(this.airFill[i], fill); this.airFill[i].style.height = fill + '%'; }
    }

    // dalga düğmesi
    if (sim.phase === 'build') {
      this.cls(this.bWave, 'busy', false);
      this.set(this.waveT, sim.wave === 0 ? t('İLK DALGAYI BAŞLAT', 'START FIRST WAVE') : t(`DALGA ${sim.wave + 1} BAŞLAT`, `START WAVE ${sim.wave + 1}`));
      this.set(this.waveS, sim.waveTimer > 0 ? Math.ceil(sim.waveTimer) + this.L.sec + t(' · erken başlat +', ' · start early +') + sim.earlyBonus() : t('[Boşluk]', '[Space]'));
    } else if (sim.phase === 'wave') {
      this.cls(this.bWave, 'busy', true);
      this.set(this.waveT, t(`DALGA ${sim.wave} SÜRÜYOR`, `WAVE ${sim.wave} IN PROGRESS`));
      this.set(this.waveS, (sim.enemies.length + sim.spawnQ.length) + t(' düşman kaldı', ' enemies left'));
    } else { this.cls(this.bWave, 'busy', true); this.set(this.waveT, t('HAT YARILDI', 'LINE BROKEN')); this.set(this.waveS, ''); }

    // ipucu satırı
    const hint = st.mode ? (st.mode.build ? TOWERS[st.mode.build].name + t(': yeşil bir kareye tıkla · Esc / sağ tık: vazgeç', ': click a green tile · Esc / right click: cancel') : AIR_OPTS[st.mode.opt || 0].name + t(': hedef noktayı tıkla · Esc / sağ tık: vazgeç', ': click the target point · Esc / right click: cancel')) : '';
    if (this.c.get(this.hint) !== hint) { this.c.set(this.hint, hint); this.hint.textContent = hint; this.hint.hidden = !hint; }

    // seçili kule
    const tw = st.selected;
    if (!tw) { if (!this.panel.hidden) { this.panel.hidden = true; this.panelKey = ''; } return; }
    const key = tw.id + ':' + tw.level;
    if (key !== this.panelKey) {
      this.panelKey = key; this.panel.hidden = false;
      this.pIcon.textContent = '';
      const ml = Math.min(2, tw.level);
      this.pIcon.appendChild(stackIcon(this.atlas, [{ name: `${tw.type}_base${ml}` }, { name: `${tw.type}_turret${ml}`, lift: this.atlas.models[`${tw.type}_base${ml}`].mount }]));
      this.pName.textContent = tw.def.name;
      this.pLv.textContent = `${this.L.level} ${tw.level + 1} ` + '■'.repeat(Math.min(3, tw.level + 1)) + '□'.repeat(Math.max(0, 2 - tw.level)) + '★'.repeat(Math.max(0, tw.level - 2));
    }
    const s = tw.def.levels[tw.level], n = tw.def.levels[tw.level + 1] || null;
    const rows = statRows(tw.def, s, n);
    rows.push(tw.def.kind === 'emp' ? [t('Darbe', 'Pulse'), t(`${(1 / s.rate).toFixed(1)} sn'de bir`, `every ${(1 / s.rate).toFixed(1)} s`)] : [t('İmha', 'Kills'), String(tw.kills)]);
    rows.push([t('Sağlamlık', 'Durability'), `${Math.ceil(tw.hp)} / ${tw.maxHp}`]);
    rows.forEach(([k, v], i) => { this.set(this.pRows[i].lbl, k); this.set(this.pRows[i].val, v); });
    this.cls(this.pRows[4].val, 'hurt', tw.hp < tw.maxHp * 0.5);
    const uc = sim.upgradeCost(tw);
    const lk = sim.upgradeLock(tw);
    this.set(this.bUp, uc != null ? t('YÜKSELT [U]  ', 'UPGRADE [U]  ') + uc : lk ? t(`SEVİYE ${tw.level + 2}: ${lk + 1}. DALGADA`, `LEVEL ${tw.level + 2}: AT WAVE ${lk + 1}`) : t('AZAMİ SEVİYE', 'MAX LEVEL'));
    this.cls(this.bUp, 'poor', uc == null || sim.money < uc);
    const rc = sim.repairCost(tw);
    this.set(this.bRepair, rc ? t('ONAR [G]  ', 'REPAIR [G]  ') + rc : t('SAĞLAM', 'INTACT'));
    this.cls(this.bRepair, 'poor', !rc || sim.money < rc);
    this.set(this.bSell, t('SAT [X]  +', 'SELL [X]  +') + sim.sellValue(tw));
    this.set(this.bTarget, t('HEDEF [T]: ', 'TARGET [T]: ') + TARGET_MODE_NAMES[tw.mode]);
  }
}
