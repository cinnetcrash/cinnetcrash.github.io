// Arayüz: DOM tabanlı piksel-stil HUD. Simgeler, oyundaki modellerin aynı dilimlerinden klasik 2B
// sprite-stack yöntemiyle (dilimleri birer piksel yukarı kaydırarak) çizilir.
import { TOWERS, TOWER_ORDER, ENEMIES, LANE_WAVES, LANE_NAMES, TARGET_MODE_NAMES, DIFFICULTIES, AIR_OPTS, AIR_KEY } from './config.js';
import { ENEMY_MODELS } from './models.js';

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
  const range = ['Menzil', ar((x) => x.range)];
  switch (def.kind) {
    case 'flame': return [['Hasar', ar((x) => x.dmg)], range, ['Yanma/sn', ar((x) => x.burn)]];
    case 'beam': return [['Hasar/sn', ar((x) => `${x.dmg}–${x.dmg * 3}`)], range, ['Isınma', ar((x) => x.ramp + ' sn')]];
    case 'emp': return [['Yavaşlatma', ar((x) => '%' + Math.round((1 - x.slow) * 100))], range, ['Etki', ar((x) => x.dur + ' sn')]];
    case 'salvo': return [['Hasar', ar((x) => `${x.burst}×${x.dmg}`)], range, ['Salvo', ar((x) => (1 / x.rate).toFixed(1) + ' sn')]];
    default: return [['Hasar', ar((x) => x.dmg)], range, ['Atış/sn', ar((x) => x.rate)]];
  }
}

const CONTROLS = [
  ['1 – 9 · Z C V', 'Kule seç'], [AIR_KEY + ' · Shift + 1…5', 'Hava desteği'], ['Boşluk', 'Dalgayı başlat'], ['U / G / X / T', 'Yükselt / Onar / Sat / Hedef'], ['Shift + G', 'Hepsini onar'],
  ['Q · E', 'Kamerayı döndür'], ['WASD · sürükle', 'Kaydır'], ['Tekerlek', 'Yakınlaş'], ['F · P · M', 'Hız / Duraklat / Ses'], ['B · N', 'Müzik aç-kapa / Sonraki parça'],
];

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

  set(e, text) { if (this.c.get(e) !== text) { this.c.set(e, text); e.textContent = text; } }
  cls(e, name, on) { let m = this.k.get(e); if (!m) this.k.set(e, m = {}); if (m[name] !== on) { m[name] = on; e.classList.toggle(name, on); } }

  // ------------------------------------------------------------ HUD
  _hud() {
    const hud = this.hud = el('div', 'hud', null, this.root); hud.hidden = true;
    const top = this.top = el('div', 'top', null, hud);
    const stat = (label, cls) => { const s = el('div', 'stat box ' + cls, null, top); el('span', 'lbl', label, s); return el('b', '', '0', s); };
    this.sWave = stat('DALGA', 'wave'); this.sMoney = stat('BÜTÇE', 'money'); this.sLives = stat('KARARGÂH', 'lives');
    const nx = this.next = el('div', 'next box', null, top);
    this.nextLbl = el('span', 'lbl', 'SIRADAKİ', nx); this.nextList = el('div', 'nextlist', null, nx);
    const ctl = this.ctl = el('div', 'ctl', null, top);
    const cb = (text, title, fn) => { const b = el('button', 'btn sq', text, ctl); b.title = title; b.addEventListener('click', fn); return b; };
    this.bSpeed = cb('1×', 'Oyun hızı [F]', () => this.h.speed());
    this.bPause = cb('II', 'Duraklat [P]', () => this.h.pause());
    this.bMute = cb('♪', 'Ses [M]', () => this.h.mute());
    this.bMusic = cb('♫', 'Müzik aç / kapa [B] · sonraki parça [N]', () => this.h.music());
    this.bMusic.addEventListener('contextmenu', (e) => { e.preventDefault(); this.h.nextTrack(); });
    this.bHd = cb('HD', 'Görüntü kalitesi: yüksek / klasik [K]', () => this.h.quality());

    this.bannerEl = el('div', 'banner', null, hud);
    this.bannerT = el('div', 'bt', '', this.bannerEl); this.bannerS = el('div', 'bs', '', this.bannerEl);
    this.hint = el('div', 'hint box', '', hud); this.hint.hidden = true;
    this.trackEl = el('div', 'track', '', hud);

    // alt çubuk
    const bot = this.bottom = el('div', 'bottom', null, hud);
    const bar = el('div', 'bar', null, bot);
    this.tBtn = {}; this.tCost = {};
    for (const t of TOWER_ORDER) {
      const def = TOWERS[t], b = el('button', 'btn tower', null, bar);
      el('span', 'key', def.key.toUpperCase(), b); b.appendChild(this.towerIcon[t]());
      el('span', 'nm', def.short, b); this.tCost[t] = el('span', 'cost', String(def.levels[0].cost), b);
      b.addEventListener('click', () => this.h.tower(t));
      const st = def.levels[0];
      this._tip(b, def.name, def.desc, statRows(def, st, null).map(([k, v]) => `${k} ${v}`).join(' · '), `${def.ground ? 'Yer ✓' : 'Yer ✗'}  ${def.air ? 'Hava ✓' : 'Hava ✗'}  ·  Sağlamlık ${st.hp}` + (def.unlock ? `  ·  ${def.unlock + 1}. dalgada açılır` : ''));
      this.tBtn[t] = b;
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
      this.airSt[i] = el('span', 'cost', 'HAZIR', ab); this.airFill[i] = el('span', 'cd', null, ab);
      ab.addEventListener('click', () => this.h.air(i));
      const stat = o.kind === 'supply' ? `Etki alanı ${o.radius}` : o.kind === 'strafe' ? `Şerit ${o.len} · yer ve hava` : `${o.bombs} bomba · hasar ${o.dmg}`;
      this._tip(ab, o.name, o.desc, `${stat} · ${o.cooldown} sn'de bir`, `Ücretsiz · hasar dalgayla artar · bekleme 20., 40., 60. dalgadan sonra yarıya iner` + (o.unlock ? `  ·  ${o.unlock + 1}. dalgada açılır` : '') + `  ·  kısayol ${i ? 'Shift+' + (i + 1) : AIR_KEY + ' ya da Shift+1'}`);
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
    for (const [k, v] of CONTROLS) { el('b', '', k, g); el('span', '', v, g); }
  }

  _title() {
    const o = this.title = el('div', 'overlay title', null, this.root);
    const card = el('div', 'card', null, o);
    el('div', 'kicker', 'SPRITE-STACK KULE SAVUNMA', card);
    el('h1', '', 'ÇELİK HAT', card);
    el('p', 'lead', 'Zırhlı konvoy kıvrımlı yoldan karargâha geliyor ve mevzilerine ateş açıyor. Karargâh ortada; hattı kur, hasarı onar. Dalgaların sonu yok: dayanabildiğin kadar dayan. Her 20 dalgada yeni bir hat ve yeni bir ağır silah açılır.', card);
    const dr = el('div', 'diffs', null, card);
    this.diffBtns = {};
    for (const d of DIFFICULTIES) {
      const b = this.diffBtns[d.id] = el('button', 'btn diff', d.name, dr);
      b.addEventListener('click', () => this.h.diff(d.id));
    }
    this.bestEl = el('div', 'best', '', card);
    const go = el('button', 'btn go', 'HAREKÂTI BAŞLAT', card);
    go.addEventListener('click', () => this.h.start());
    this._controls(card);
  }
  _pause() {
    const o = this.pauseEl = el('div', 'overlay', null, this.root); o.hidden = true;
    const card = el('div', 'card', null, o);
    el('h2', '', 'DURAKLATILDI', card);
    this._controls(card);
    const r = el('div', 'rowbtns', null, card);
    el('button', 'btn go', 'DEVAM', r).addEventListener('click', () => this.h.pause());
    el('button', 'btn', 'ANA MENÜ', r).addEventListener('click', () => this.h.menu());
  }
  _end() {
    const o = this.endEl = el('div', 'overlay', null, this.root); o.hidden = true;
    const card = el('div', 'card', null, o);
    this.endT = el('h2', '', '', card); this.endS = el('p', 'lead', '', card);
    this.endStats = el('div', 'keys stats', null, card);
    const r = el('div', 'rowbtns', null, card);
    el('button', 'btn go', 'TEKRAR OYNA', r).addEventListener('click', () => this.h.start());
    el('button', 'btn', 'ANA MENÜ', r).addEventListener('click', () => this.h.menu());
  }

  showTitle(diff, best) {
    this.title.hidden = false; this.hud.hidden = true; this.pauseEl.hidden = true; this.endEl.hidden = true;
    for (const d of DIFFICULTIES) this.diffBtns[d.id].classList.toggle('on', d.id === diff);
    const b = best && best[diff];
    this.bestEl.textContent = b ? `En iyi sonuç: ${b}. dalga` : '';
  }
  showGame() { this.title.hidden = true; this.endEl.hidden = true; this.pauseEl.hidden = true; this.hud.hidden = false; this.nextKey = -1; this.panelKey = ''; this.floats.textContent = ''; }
  showPause(on) { this.pauseEl.hidden = !on; }
  showEnd(won, sim, diffName) {
    this.endEl.hidden = false;
    const held = Math.max(0, sim.wave - 1), rec = won;       // won: yeni rekor mu
    this.endT.textContent = 'KARARGÂH DÜŞTÜ';
    this.endT.className = 'lose';
    this.endS.textContent = `${held} dalga püskürtüldü; konvoy ${sim.wave}. dalgada hattı yardı.` + (rec ? ' Yeni rekor!' : '');
    this.endStats.textContent = '';
    const rows = [['Zorluk', diffName], ['Ulaşılan dalga', sim.wave], ['Açık hat', sim.lanes], ['İmha edilen', sim.stats.kills], ['Kurulan mevzi', sim.stats.built], ['Kaybedilen mevzi', sim.stats.lost], ['Kazanılan bütçe', sim.stats.earned], ['Hava saldırısı', sim.stats.strikes], ['Karargâh', `${sim.lives} / 20`]];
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
      { const li = LANE_WAVES.indexOf(nw - 1); if (li > 0) el('span', 'nx', (li + 1) + ' HAT', this.nextList).title = 'Bu dalgadan itibaren düşman ' + LANE_NAMES[li].toLocaleLowerCase('tr') + 'ndan da gelir'; }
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
      this.set(this.tCost[t], locked ? `DALGA ${TOWERS[t].unlock + 1}` : String(TOWERS[t].levels[0].cost));
      this.cls(b, 'poor', !locked && sim.money < TOWERS[t].levels[0].cost);
      this.cls(b, 'on', !!st.mode && st.mode.build === t);
    }
    for (let i = 0; i < AIR_OPTS.length; i++) {
      const b = this.airBtn[i], locked = !sim.airUnlocked(i), cd = locked ? 0 : sim.airCds[i];
      this.cls(b, 'locked', locked); this.cls(b, 'poor', cd > 0); this.cls(b, 'on', !!st.mode && !!st.mode.aim && (st.mode.opt || 0) === i);
      this.set(this.airSt[i], locked ? 'D ' + (AIR_OPTS[i].unlock + 1) : cd > 0 ? Math.ceil(cd) + ' sn' : 'HAZIR');
      const fill = Math.round((cd / (sim.airMax[i] || 1)) * 100);
      if (this.c.get(this.airFill[i]) !== fill) { this.c.set(this.airFill[i], fill); this.airFill[i].style.height = fill + '%'; }
    }

    // dalga düğmesi
    if (sim.phase === 'build') {
      this.cls(this.bWave, 'busy', false);
      this.set(this.waveT, sim.wave === 0 ? 'İLK DALGAYI BAŞLAT' : `DALGA ${sim.wave + 1} BAŞLAT`);
      this.set(this.waveS, sim.waveTimer > 0 ? `${Math.ceil(sim.waveTimer)} sn · erken başlat +${sim.earlyBonus()}` : '[Boşluk]');
    } else if (sim.phase === 'wave') {
      this.cls(this.bWave, 'busy', true);
      this.set(this.waveT, `DALGA ${sim.wave} SÜRÜYOR`);
      this.set(this.waveS, `${sim.enemies.length + sim.spawnQ.length} düşman kaldı`);
    } else { this.cls(this.bWave, 'busy', true); this.set(this.waveT, 'HAT YARILDI'); this.set(this.waveS, ''); }

    // ipucu satırı
    const hint = st.mode ? (st.mode.build ? `${TOWERS[st.mode.build].name}: yeşil bir kareye tıkla · Esc / sağ tık: vazgeç` : `${AIR_OPTS[st.mode.opt || 0].name}: hedef noktayı tıkla · Esc / sağ tık: vazgeç`) : '';
    if (this.c.get(this.hint) !== hint) { this.c.set(this.hint, hint); this.hint.textContent = hint; this.hint.hidden = !hint; }

    // seçili kule
    const t = st.selected;
    if (!t) { if (!this.panel.hidden) { this.panel.hidden = true; this.panelKey = ''; } return; }
    const key = t.id + ':' + t.level;
    if (key !== this.panelKey) {
      this.panelKey = key; this.panel.hidden = false;
      this.pIcon.textContent = '';
      const ml = Math.min(2, t.level);
      this.pIcon.appendChild(stackIcon(this.atlas, [{ name: `${t.type}_base${ml}` }, { name: `${t.type}_turret${ml}`, lift: this.atlas.models[`${t.type}_base${ml}`].mount }]));
      this.pName.textContent = t.def.name;
      this.pLv.textContent = `Seviye ${t.level + 1} ` + '■'.repeat(Math.min(3, t.level + 1)) + '□'.repeat(Math.max(0, 2 - t.level)) + '★'.repeat(Math.max(0, t.level - 2));
    }
    const s = t.def.levels[t.level], n = t.def.levels[t.level + 1] || null;
    const rows = statRows(t.def, s, n);
    rows.push(t.def.kind === 'emp' ? ['Darbe', `${(1 / s.rate).toFixed(1)} sn'de bir`] : ['İmha', String(t.kills)]);
    rows.push(['Sağlamlık', `${Math.ceil(t.hp)} / ${t.maxHp}`]);
    rows.forEach(([k, v], i) => { this.set(this.pRows[i].lbl, k); this.set(this.pRows[i].val, v); });
    this.cls(this.pRows[4].val, 'hurt', t.hp < t.maxHp * 0.5);
    const uc = sim.upgradeCost(t);
    const lk = sim.upgradeLock(t);
    this.set(this.bUp, uc != null ? `YÜKSELT [U]  ${uc}` : lk ? `SEVİYE ${t.level + 2}: ${lk + 1}. DALGADA` : 'AZAMİ SEVİYE');
    this.cls(this.bUp, 'poor', uc == null || sim.money < uc);
    const rc = sim.repairCost(t);
    this.set(this.bRepair, rc ? `ONAR [G]  ${rc}` : 'SAĞLAM');
    this.cls(this.bRepair, 'poor', !rc || sim.money < rc);
    this.set(this.bSell, `SAT [X]  +${sim.sellValue(t)}`);
    this.set(this.bTarget, `HEDEF [T]: ${TARGET_MODE_NAMES[t.mode]}`);
  }
}
