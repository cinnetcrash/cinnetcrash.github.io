// Çelik Hat — açılış, sabit adımlı oyun döngüsü ve girdi.
import { Sim, pathAt } from './sim.js';
import { View, envForWave } from './render.js';
import { UI } from './ui.js';
import { Sfx } from './audio.js';
import { Music } from './music.js';
import { t, up, lang, setLang, pickLang } from './i18n.js';
import { T, COLS, ROWS, TOWERS, TOWER_ORDER, AIR_OPTS, AIR_KEY, TUNE, DIFFICULTIES, TARGET_MODES, LANE_WAVES, HQ } from './config.js';

const STEP = 1 / 60;
const stage = document.getElementById('stage'), canvas = document.getElementById('view');
const store = {
  get(k, d) { try { const v = localStorage.getItem('celikhat.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('celikhat.' + k, JSON.stringify(v)); } catch (e) { /* depolama kapalı olabilir */ } },
};

const st = { screen: 'title', mode: null, selected: null, speed: 1, paused: false, muted: !!store.get('muted', false), music: !!store.get('music', true), hd: !!store.get('hd', true), diff: store.get('diff', 'normal') };
if (!DIFFICULTIES.some((d) => d.id === st.diff)) st.diff = 'normal';
setLang(pickLang(store.get('lang', null)));
let view, ui, sim, endTimer = 0;
const sfx = new Sfx(); sfx.muted = st.muted;
// Müzik: ses bağlamı ilk dokunuşta açılınca kurulur; kendi kanalından ana çıkışa bağlanır.
// Büyük patlamalarda kanal bir an kısılır, savaş sürerken tam kadro, dalga arasında sade çalar.
let music = null, musicBus = null;
function ensureMusic() {
  if (music || !sfx.ctx) return;
  const c = sfx.ctx;
  musicBus = c.createGain(); musicBus.connect(sfx.master);
  music = new Music(c, musicBus);
  music.setVolume(0.85);
  music.onTrack = (t) => { if (ui && st.music && !st.muted) ui.track(t.title); };
  sfx.onDuck = (k, dur) => {
    const g = musicBus.gain, t = c.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(k, t, 0.03); g.setTargetAtTime(1, t + Math.min(1.1, dur * 0.45), 0.4);
  };
  music.setEnabled(st.music && !st.muted);
  if (st.music && !st.muted) music.start(Math.floor(Math.random() * 4));
}
function syncMusic() { if (music) { const on = st.music && !st.muted; music.setEnabled(on); if (on && !music.playing) music.start(music.current.index); } }
function toggleMusic() { st.music = !st.music; store.set('music', st.music); sfx.play('click'); ensureMusic(); syncMusic(); if (st.music && music) ui.track(music.current.title); }
function nextTrack() { if (!music || !st.music || st.muted) { sfx.play('deny'); return; } music.next(); ui.track(music.current.title); }
let slowT = 0, frameMs = 16;
const keys = new Set();
const ptr = { x: -1, y: -1, inside: false, type: 'mouse' };

function fail(msg) {
  const d = document.createElement('div'); d.className = 'fatal';
  d.textContent = msg; document.body.appendChild(d);
}

// Çentikli telefonlarda güvenli alan: oyun sahnesi çentiğin ve ana ekran çubuğunun içinde kalmaz.
const safeProbe = document.createElement('div');
safeProbe.className = 'safe-probe'; document.body.appendChild(safeProbe);
function safeArea() {
  const c = getComputedStyle(safeProbe), n = (v) => parseFloat(v) || 0;
  return { t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft) };
}
function layout() {
  const sa = safeArea(), W = Math.max(200, window.innerWidth - sa.l - sa.r), H = Math.max(200, window.innerHeight - sa.t - sa.b);
  const r = view.resize(W, H, window.devicePixelRatio || 1);
  stage.style.width = r.cssW + 'px'; stage.style.height = r.cssH + 'px';
  stage.style.left = sa.l + Math.max(0, Math.floor((W - r.cssW) / 2)) + 'px';
  stage.style.top = sa.t + Math.max(0, Math.floor((H - r.cssH) / 2)) + 'px';
  const u = Math.max(r.ui, Math.min(r.cssW / 640, r.cssH / 400), 1.25);
  document.documentElement.style.setProperty('--u', u + 'px');
  refit(true);
}
function refit(apply) {
  const i = ui.insets();
  view.fit(i.top / view.cssScale, i.bottom / view.cssScale, apply);
}

// ---------------------------------------------------------------- ekranlar
function backdrop() {
  TUNE.hp = 1.15; TUNE.atk = 1;
  sim = new Sim(3);
  sim.money = 99999;
  // açılış ekranının arkasındaki örnek hat: her kule, yol boyunca belirlenen noktaya en yakın boş kareye
  const demo = [['mg', 50, 1], ['cannon', 110, 0], ['flame', 170, 1], ['missile', 230, 2], ['mortar', 290, 1], ['laser', 350, 0], ['rail', 410, 1], ['emp', 465, 1], ['salvo', 520, 0], ['cannon', 575, 2], ['mg', 625, 2]];
  const p = {};
  sim.wave = 20;      // örnek hatta bütün silahlar görünsün diye kilitler geçici olarak açılır
  demo.forEach(([type, d, lv], i) => {
    pathAt(sim.path, sim.path.lead + d, p);
    const side = i % 2 ? 1 : -1, cell = sim.freeCellNear(p.x - p.dz * 24 * side, p.z + p.dx * 24 * side);
    const tw = cell && sim.build(type, cell[0], cell[1]);
    if (tw) { for (let k = 0; k < lv; k++) sim.upgrade(tw); tw.popT = 0; tw.angle = Math.atan2(p.z - tw.z, p.x - tw.x); }
  });
  sim.wave = 0;
  sim.events.length = 0;
  view.setSim(sim);
}
function showTitle() {
  st.screen = 'title'; st.mode = null; st.selected = null; st.paused = false;
  clearTimeout(endTimer);
  backdrop();
  view.setEnv(1, true); view.selected = null; view.ghost = null; view.aim = null; view.buildMode = false;
  ui.showTitle(st.diff, store.get('best', {}));
  refit(true);
}
function startGame() {
  sfx.unlock(); sfx.play('click');
  clearTimeout(endTimer);
  const diff = DIFFICULTIES.find((d) => d.id === st.diff);
  TUNE.hp = diff.hp; TUNE.atk = diff.atk;
  seen.clear();
  sim = new Sim((Date.now() % 65521) + 1);
  view.setSim(sim); view.setEnv(0); view.cam.yawT = view.cam.yaw = view.cam.base;
  st.screen = 'game'; st.mode = null; st.selected = null; st.paused = false; st.speed = 1;
  ui.showGame();
  refit(true);
  ui.banner(t('MEVZİLERİ KUR', 'BUILD YOUR DEFENSES'), t('Alttan bir kule seç, yolun kenarına yerleştir', 'Pick a tower below and place it beside the road'));
  tipRepair = false;
}
function endGame() {
  // sonsuz oyun: sonuç, ulaşılan dalgadır. (Eski sürümün 'zafer' kaydı 21 olarak saklanırdı; aynı ölçekte kalır.)
  const s0 = sim, best = store.get('best', {}), score = sim.wave, won = !(best[st.diff] >= score) && score > 1;
  if (!(best[st.diff] >= score)) { best[st.diff] = score; store.set('best', best); }
  setTimeout(() => { if (sim === s0) sfx.play('lose'); }, 1900);
  st.mode = null; st.selected = null;
  const s = sim;
  sfx.play('bigboom');
  // karargâhın çöküşü izlensin diye sonuç ekranı biraz bekler
  endTimer = setTimeout(() => { if (sim === s) ui.showEnd(won, s, DIFFICULTIES.find((d) => d.id === st.diff).name); }, 3200);
}

// ---------------------------------------------------------------- bildirim sırası
// Dalga sonunda birkaç bildirim üst üste gelebilir (püskürtüldü + hediye, yeni silah, yeni hat): sırayla gösterilir.
const notes = [];
let noteTimer = 0, noteSim = null;
function announce(title, sub, now = false, sound = '', then = null) {
  if (now) { notes.length = 0; clearTimeout(noteTimer); noteTimer = 0; }
  notes.push({ title, sub, sound, then });
  if (!noteTimer) nextNote();
}
function nextNote() {
  noteTimer = 0;
  if (noteSim !== sim) { noteSim = sim; if (notes.length > 1) notes.splice(0, notes.length - 1); }
  const n = notes.shift();
  if (!n) return;
  if (n.sound) sfx.play(n.sound);
  ui.banner(n.title, n.sub);
  if (n.then) n.then();
  noteTimer = setTimeout(nextNote, 2600);
}
function giftText(g) {
  switch (g.kind) {
    case 'cash': return '+' + g.amount + t(' ek bütçe', ' bonus funds');
    case 'life': return t('karargâh +' + g.amount + ' can', 'HQ +' + g.amount + ' health');
    case 'air': return t('hava desteği hazır', 'air support ready');
    case 'upgrade': return t('bir mevzi bedelsiz yükseltildi (', 'one tower upgraded for free (') + g.tower.def.short + ')';
    case 'boost': return t('cephane takviyesi, sıradaki dalgada hasar +%25', 'ammo boost: +25% damage next wave');
    case 'armor': return t('zırh takviyesi, sıradaki dalgada mevziler %40 az hasar alır', 'armor boost: towers take 40% less damage next wave');
    default: return g.name;
  }
}

// ---------------------------------------------------------------- eylemler
function setMode(m) {
  st.mode = m;
  if (m) st.selected = null;
}
const unlockAt = (n) => t(`${n}. dalgada açılır`, `Unlocks at wave ${n}`);
function pickTower(type) {
  if (st.screen !== 'game' || sim.over) return;
  if (!sim.towerUnlocked(type)) { sfx.play('deny'); announce(up(TOWERS[type].name) + t(' KİLİTLİ', ' LOCKED'), unlockAt(TOWERS[type].unlock + 1), true); return; }
  sfx.play('click');
  setMode(st.mode && st.mode.build === type ? null : { build: type });
}
function pickAir(i = 0) {
  if (st.screen !== 'game' || sim.over) return;
  if (!sim.airUnlocked(i)) { sfx.play('deny'); announce(up(AIR_OPTS[i].name) + t(' KİLİTLİ', ' LOCKED'), unlockAt(AIR_OPTS[i].unlock + 1), true); return; }
  if (sim.airCds[i] > 0) { sfx.play('deny'); return; }
  sfx.play('click');
  setMode(st.mode && st.mode.aim && st.mode.opt === i ? null : { aim: true, opt: i });
}
function startWave() {
  if (st.screen !== 'game') return;
  if (!sim.startWave()) sfx.play('deny', 0.2);
}
function upgrade() {
  const t = st.selected; if (!t) return;
  if (!sim.upgrade(t)) sfx.play('deny');
}
function sell() {
  const t = st.selected; if (!t) return;
  const v = sim.sellValue(t);
  if (sim.sell(t)) { const p = view.project(t.x, 12, t.z); ui.float(p.x, p.y, '+' + v, 'gold'); st.selected = null; }
}
function repair() {
  const t = st.selected; if (!t) return;
  const c = sim.repairCost(t);
  if (sim.repair(t)) { const p = view.project(t.x, 14, t.z); ui.float(p.x, p.y, '-' + c, 'blue'); } else sfx.play('deny');
}
// hasarlı bütün mevzileri, en ucuzundan başlayarak bütçe yettiğince onarır
function repairAll() {
  if (st.screen !== 'game' || sim.over) return;
  const list = sim.towers.filter((t) => sim.repairCost(t) > 0).sort((a, b) => sim.repairCost(a) - sim.repairCost(b));
  let n = 0, total = 0;
  for (const t of list) { const c = sim.repairCost(t); if (sim.repair(t)) { n++; total += c; } }
  if (n) ui.banner(t(`${n} MEVZİ ONARILDI`, n === 1 ? '1 TOWER REPAIRED' : `${n} TOWERS REPAIRED`), '-' + total + t(' bütçe', ' funds')); else sfx.play('deny');
}
function cycleTarget() {
  const t = st.selected; if (!t) return;
  t.mode = TARGET_MODES[(TARGET_MODES.indexOf(t.mode) + 1) % TARGET_MODES.length];
  sfx.play('click');
}
function togglePause() {
  if (st.screen !== 'game' || sim.over) return;
  st.paused = !st.paused; ui.showPause(st.paused); sfx.play('click');
}
// Görüntü kalitesi: yüksek (ince ızgara, yumuşak kenar) ya da klasik (iri piksel, daha hafif).
function toggleQuality() { st.hd = !st.hd; store.set('hd', st.hd); store.set('drop', 0); view.hq = st.hd; view.resDrop = 0; slowT = 0; frameMs = 16; layout(); }
// Dil: arayüz baştan kurulur; oyun durumu (dalga, mevziler) olduğu gibi kalır.
function changeLang(id) {
  if (id === lang()) return;
  setLang(id); store.set('lang', id); sfx.unlock(); sfx.play('click');
  ui.rebuild();
  if (st.screen === 'title') ui.showTitle(st.diff, store.get('best', {}));
  else { ui.showGame(); ui.showPause(st.paused); }
  layout();
}
function toggleMute() { st.muted = !st.muted; sfx.setMuted(st.muted); store.set('muted', st.muted); syncMusic(); }
function cycleSpeed() { st.speed = st.speed >= 3 ? 1 : st.speed + 1; sfx.play('click'); }

function clickAt(x, y, button) {
  if (st.screen !== 'game' || st.paused || sim.over) return;
  if (button === 2) { if (st.mode) setMode(null); else st.selected = null; return; }
  const p = view.pick(x, y), c = Math.floor(p.x / T), r = Math.floor(p.z / T);
  if (st.mode && st.mode.aim) {
    if (sim.airstrike(p.x, p.z, st.mode.opt || 0)) setMode(null); else sfx.play('deny');
    return;
  }
  const here = sim.towerAt(c, r);
  if (st.mode && st.mode.build) {
    const type = st.mode.build, cost = TOWERS[type].levels[0].cost;
    if (here) { setMode(null); st.selected = here; sfx.play('click'); return; }
    if (!sim.canBuild(c, r)) { sfx.play('deny'); ui.float(x, y, t('Buraya kurulamaz', "Can't build here"), 'red'); return; }
    if (sim.money < cost) { sfx.play('deny'); ui.float(x, y, t('Bütçe yetersiz', 'Not enough funds'), 'red'); return; }
    sim.build(type, c, r);
    if (sim.money < cost) setMode(null);
    return;
  }
  if (here) { st.selected = here; sfx.play('click'); } else st.selected = null;
}

// ---------------------------------------------------------------- olaylar
const FIRST_SEEN = {
  jeep: ['Cipler mevzilere ateş açar — hasarlıyı onar [G]', 'Jeeps fire on your towers — repair the damaged ones [G]'],
  heli: ['Helikopterler geliyor — makineli, füze ya da lazer gerekir', 'Helicopters incoming — you need machine guns, missiles or lasers'],
  tank: ['Tanklar geliyor — toplarına dikkat, tanksavar kur', 'Tanks incoming — watch their guns, build anti-tank'],
  boss: ['AĞIR TANK yaklaşıyor!', 'HEAVY TANK approaching!'],
  truck: ['Kamyonlar piyade taşıyor — alev makinesi iş görür', 'Trucks carry infantry — flamethrowers work well'],
  apc: ['Zırhlı araçlar geliyor', 'Armored carriers incoming'],
  mlrs: ['Roketatarlar uzaktan vurur — önce onları sustur', 'Rocket launchers strike from afar — silence them first'],
};
const NUM = [['', 'iki', 'üç', 'dört'], ['', 'two', 'three', 'four']];
const seen = new Set();
let tipRepair = false;
// Sesin ekrandaki yeri: sağ–sol dengesi ve ekran ortasından uzaklık (ekran dışındaki ses kısılır).
const POS = { pan: 0, dist: 0 };
function posOf(x, y, z) {
  const p = view.project(x, y || 0, z), w = window.innerWidth, h = window.innerHeight, ox = Math.max(0, (w - view.W * view.cssScale) / 2);
  const dx = (p.x + ox - w / 2) / (w / 2), dy = (p.y - h / 2) / (h / 2);
  POS.pan = Math.max(-1, Math.min(1, dx)) * 0.85; POS.dist = Math.max(0, Math.hypot(dx, dy) - 0.55);
  return POS;
}
function onEvent(ev) {
  view.handle(ev);
  const at = ev.x != null && ev.z != null ? posOf(ev.x, ev.y, ev.z) : null;
  switch (ev.t) {
    case 'shot': sfx.play(ev.kind, ev.kind === 'mg' ? 0.05 : ev.kind === 'gatling' ? 0.045 : 0.03, at); break;
    case 'explode': if (ev.hostile) sfx.play('hit', 0.08, at); else sfx.play(ev.big ? 'bigboom' : 'boom', 0.07, at); break;
    case 'eshot': sfx.play(ev.kind === 'mg' ? 'egun' : ev.kind === 'shell' ? 'ecannon' : 'erocket', ev.kind === 'mg' ? 0.07 : 0.05, at); break;
    case 'beam': sfx.keep('laser', at, ev.heat); break;
    case 'flame': sfx.keep('flame', at); break;
    case 'emp': sfx.play('emp', 0.1, at); break;
    case 'repair': sfx.play('repair', 0.05, at); break;
    case 'tdeath': {
      sfx.play('tdeath', 0, at);
      const p = view.project(ev.x, 22, ev.z); ui.float(p.x, p.y, t('MEVZİ YIKILDI', 'TOWER DESTROYED'), 'red big');
      if (!tipRepair) { tipRepair = true; ui.banner(t('MEVZİ KAYBEDİLDİ', 'TOWER LOST'), t('Hasarlı kuleyi seçip onar [G] · hepsi için Shift + G', 'Select a damaged tower and repair it [G] · Shift + G repairs all')); }
      break;
    }
    case 'death': {
      sfx.play(ev.type === 'infantry' ? 'pop' : ev.type === 'boss' ? 'bigboom' : 'boom', 0.05, at);
      const p = view.project(ev.x, ev.y + 14, ev.z); ui.float(p.x, p.y, '+' + ev.bounty, 'gold');
      break;
    }
    case 'leak': { sfx.play('leak', 0.15); const p = view.project(HQ.x, 40, HQ.z); ui.float(p.x, p.y, '-' + ev.amount, 'red big'); break; }
    case 'build': sfx.play('build', 0, at); break;
    case 'upgrade': sfx.play('upgrade', 0, at); break;
    case 'sell': sfx.play('sell', 0, at); break;
    case 'crush': sfx.play('crush', 0.1, at); break;
    case 'strike': sfx.play('jet'); break;
    case 'strafe': sfx.play('gatling', 0.04, at); break;
    case 'supply': sfx.play('gift'); break;
    case 'bonus': ui.banner(t('ERKEN BAŞLATMA', 'EARLY START'), '+' + ev.amount + t(' bütçe', ' funds')); break;
    case 'wave': {
      sfx.play('wave');
      view.setEnv(envForWave(ev.n));
      const ph = (ev.n - 1) % 21;
      let sub = ph === 6 ? t('Akşam çöküyor', 'Dusk is falling') : ph === 13 ? t('Gece bastırdı', 'Night has fallen') : ph === 20 ? t('Şafak söküyor', 'Dawn is breaking') : ev.n > 1 && ph === 0 ? t('Gün ağardı', 'Daylight') : '';
      { const li = LANE_WAVES.indexOf(ev.n - 1); if (li > 0) sub = t(`Düşman artık ${NUM[0][li]} hattan geliyor`, `The enemy now comes along ${NUM[1][li]} lanes`); }
      for (const { type } of sim.wavePreview(ev.n)) if (FIRST_SEEN[type] && !seen.has(type)) { seen.add(type); sub = t(...FIRST_SEEN[type]); }
      announce(t('DALGA ', 'WAVE ') + ev.n, sub, true);
      break;
    }
    case 'cleared': {
      sfx.play('cleared');
      const g = ev.gift;
      if (g) setTimeout(() => sfx.play('gift'), 650);
      announce(t(`DALGA ${ev.n} PÜSKÜRTÜLDÜ`, `WAVE ${ev.n} REPELLED`), '+' + ev.bonus + t(' bütçe', ' funds') + (g ? t(' · Hediye: ', ' · Gift: ') + giftText(g) : ''), true);
      if (g && g.kind === 'upgrade') { const p = view.project(g.x, 24, g.z); ui.float(p.x, p.y, t('HEDİYE: SEVİYE ', 'GIFT: LEVEL ') + g.amount, 'gold big'); }
      break;
    }
    case 'unlock': {
      const names = ev.towers.map((k) => TOWERS[k].name);
      const air = ev.air || [];
      if (names.length || air.length || ev.airFaster) {
        // yeni silah, yeni hava seçeneği, kısalan bekleme ve üst seviye aynı dalgaya denk gelir: tek bildirimde toplanır
        const parts = [...names, ...air.map((n) => n + t(' (hava)', ' (air)'))];
        if (ev.airFaster) parts.push(t('hava desteği iki kat sık', 'air support twice as often'));
        if (ev.level) parts.push(t(`mevziler ${ev.level}. seviyeye çıkabilir`, `towers can reach level ${ev.level}`));
        announce(names.length ? t('YENİ SİLAH AÇILDI', 'NEW WEAPON UNLOCKED') : t('YENİ HAVA DESTEĞİ', 'NEW AIR SUPPORT'), parts.join(' · '), false, 'unlock');
      } else if (ev.level) announce(t('ÜST SEVİYE AÇILDI', 'HIGHER LEVEL UNLOCKED'), t(`Bütün mevziler artık ${ev.level}. seviyeye yükseltilebilir`, `All towers can now be upgraded to level ${ev.level}`), false, 'unlock');
      break;
    }
    case 'lane':
      // dalga püskürtüldü bildirimi okunsun diye biraz sonra
      announce(t(['', 'DOĞU', 'KUZEY', 'GÜNEY'][ev.n - 1] + ' HATTI AÇILDI', ['', 'EAST', 'NORTH', 'SOUTH'][ev.n - 1] + ' LANE OPENED'),
        t(`Düşman artık ${NUM[0][ev.n - 1]} yönden geliyor · +${ev.bonus} takviye bütçe`, `The enemy now comes from ${NUM[1][ev.n - 1]} directions · +${ev.bonus} reinforcement funds`), false, 'siren', () => refit(true));
      break;
    case 'lost': endGame(); break;
  }
}

// ---------------------------------------------------------------- girdi
function bindInput() {
  const pts = new Map();
  let drag = null, pinch = null;
  const rel = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', (e) => {
    sfx.unlock();
    const p = rel(e); pts.set(e.pointerId, p);
    ptr.x = p.x; ptr.y = p.y; ptr.inside = true; ptr.type = e.pointerType;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    if (pts.size === 1) drag = { id: e.pointerId, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, button: e.button };
    else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; drag = null; }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = rel(e);
    ptr.x = p.x; ptr.y = p.y; ptr.inside = true; ptr.type = e.pointerType;
    if (pts.has(e.pointerId)) pts.set(e.pointerId, p);
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      view.zoomBy(d / pinch.d); pinch.d = d;
      return;
    }
    if (!drag || drag.id !== e.pointerId || st.screen !== 'game') return;
    const dx = p.x - drag.x, dy = p.y - drag.y;
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) drag.moved = true;
    if (drag.moved) {
      if (drag.button === 2) { view.cam.yawT -= dx * 0.006; view.cam.yaw = view.cam.yawT; }
      else view.pan(dx / view.cssScale, dy / view.cssScale);
    }
    drag.x = p.x; drag.y = p.y;
  });
  const up = (e) => {
    const p = rel(e);
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (drag && drag.id === e.pointerId) { if (!drag.moved && e.type === 'pointerup') clickAt(p.x, p.y, drag.button); drag = null; }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { ptr.inside = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (st.screen === 'game') view.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (st.screen === 'title') { if (k === 'Enter' || k === ' ') { e.preventDefault(); startGame(); } return; }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    keys.add(k);
    if (e.repeat) return;
    sfx.unlock();
    const tk = TOWER_ORDER.find((t) => TOWERS[t].key === k), ai = e.shiftKey ? ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code) : -1;
    if (ai >= 0 && ai < AIR_OPTS.length) pickAir(ai);      // Shift + 1…5: hava desteği seçenekleri
    else if (tk) pickTower(tk);
    else if (k === AIR_KEY) pickAir();
    else if (k === ' ') startWave();
    else if (k === 'u') upgrade();
    else if (k === 'g') { if (e.shiftKey) repairAll(); else repair(); }
    else if (k === 'x') sell();
    else if (k === 't') cycleTarget();
    else if (k === 'p') togglePause();
    else if (k === 'm') toggleMute();
    else if (k === 'b') toggleMusic();
    else if (k === 'n') nextTrack();
    else if (k === 'k') toggleQuality();
    else if (k === 'f') cycleSpeed();
    else if (k === 'q') view.rotate(Math.PI / 4);
    else if (k === 'e') view.rotate(-Math.PI / 4);
    else if (k === 'r') view.resetCamera();
    else if (k === '+' || k === '=') view.zoomBy(1.2);
    else if (k === '-') view.zoomBy(1 / 1.2);
    else if (k === 'Escape') { if (st.mode) setMode(null); else if (st.selected) st.selected = null; else togglePause(); }
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden && st.screen === 'game' && !st.paused && !sim.over) { st.paused = true; ui.showPause(true); } });
  window.addEventListener('resize', layout);
}

// Sürekli sesler: sahadaki araçlara göre motor, palet ve pervane düzeyi; gün vaktine göre rüzgâr ve gece böcekleri.
const ENGINE_W = { jeep: 0.5, truck: 0.7, apc: 0.8, tank: 1, mlrs: 0.8, boss: 2.2 }, TRACK_W = { apc: 0.5, tank: 1, boss: 2 };
let ambT = 0;
function ambience(dt) {
  sfx.tick(dt);
  ensureMusic();
  if (music) {
    music.setIntensity(st.screen === 'game' && !sim.over && sim.phase === 'wave' ? 1 : st.screen === 'title' ? 0.3 : 0);
    music.tick(); music.renderAhead(0.5);      // yarım saniye ilerisi hazır dursun: kısa takılmalarda müzik kesilmez
  }
  ambT -= dt;
  if (ambT > 0) return;
  ambT = 0.12;
  if (st.screen !== 'game' || st.paused || sim.over) { sfx.ambient(st.screen === 'title' ? { engine: 0, tracks: 0, rotor: 0, night: 0, wind: 1 } : null); return; }
  let eng = 0, trk = 0, rot = 0, px = 0, pw = 0, rx = 0;
  for (const e of sim.enemies) {
    const p = posOf(e.x, e.y, e.z), near = 1 / (1 + p.dist * p.dist * 1.5);
    if (e.air) { rot += near; rx += p.pan * near; continue; }
    const w = (ENGINE_W[e.type] || 0) * near;
    eng += w; trk += (TRACK_W[e.type] || 0) * near; px += p.pan * w; pw += w;
  }
  sfx.ambient({ engine: 1 - Math.exp(-eng / 3.5), tracks: 1 - Math.exp(-trk / 3), rotor: 1 - Math.exp(-rot / 1.3), pan: pw ? px / pw : 0, rotorPan: rot ? rx / rot : 0,
    night: Math.max(0, Math.min(1, view.env - 1)), wind: 1 });
}

// Kareler yavaş kalırsa çizim ızgarası bir kademe kabalaştırılır (geri inceltilmez; kalite düğmesi sıfırlar).
// Yüksek kalitenin ek kademeleri isteğe bağlı olduğundan orada eşik daha sıkıdır. Varılan kademe hatırlanır.
function watchSpeed(dt) {
  if (!view.autoRes || !view.canDrop || document.hidden || dt <= 0) { slowT = 0; return; }
  frameMs += (Math.min(dt, 0.25) * 1000 - frameMs) * 0.05;
  slowT = frameMs > (view.fine ? 23 : 30) ? slowT + Math.min(dt, 0.25) : 0;
  if (slowT > (view.fine ? 2 : 3)) { slowT = 0; frameMs = 16; view.resDrop++; store.set('drop', view.resDrop); layout(); }
}

// ---------------------------------------------------------------- döngü
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  watchSpeed(dt); ambience(dt);
  let simDt = 0;
  if (st.screen === 'game' && !st.paused) {
    acc += dt * st.speed;
    let n = 0;
    while (acc >= STEP && n < 12) {
      sim.step(STEP); acc -= STEP; n++; simDt += STEP;
      if (sim.events.length) { const evs = sim.events; sim.events = []; for (const ev of evs) onEvent(ev); }
    }
    if (n === 12) acc = 0;
    if (st.selected && !sim.towers.includes(st.selected)) st.selected = null;
    // klavyeyle kaydırma
    const sp = 260 * dt;
    let px = 0, py = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) px += sp;
    if (keys.has('d') || keys.has('ArrowRight')) px -= sp;
    if (keys.has('w') || keys.has('ArrowUp')) py += sp;
    if (keys.has('s') || keys.has('ArrowDown')) py -= sp;
    if (px || py) view.pan(px, py);
  } else if (st.screen === 'title') {
    view.cam.yawT += dt * 0.07;
  }

  // imlecin altındaki kare
  view.selected = st.selected; view.buildMode = !!(st.mode && st.mode.build); view.ghost = null; view.aim = null;
  if (st.screen === 'game' && st.mode && ptr.inside && ptr.x >= 0) {
    const p = view.pick(ptr.x, ptr.y);
    if (st.mode.aim) { view.aim = p; view.aimOpt = st.mode.opt || 0; }
    else {
      const c = Math.floor(p.x / T), r = Math.floor(p.z / T), type = st.mode.build;
      if (c >= 0 && r >= 0 && c < COLS && r < ROWS) view.ghost = { type, def: TOWERS[type], c, r, ok: sim.canBuild(c, r) && sim.money >= TOWERS[type].levels[0].cost };
    }
  }
  canvas.style.cursor = st.mode ? 'crosshair' : 'default';

  view.update(dt, st.screen === 'game' ? simDt : dt);
  if (view.hqEvent) { sfx.play(view.hqEvent === 2 ? 'hqfall' : 'boom', 0.05); view.hqEvent = 0; }
  view.render();
  ui.update(sim, st);
}

function boot() {
  try {
    view = new View(canvas);
  } catch (e) {
    console.error(e);
    fail(t('Oyun başlatılamadı: tarayıcı WebGL 2 desteklemiyor ya da grafik sürücüsü kapalı.', 'The game could not start: this browser does not support WebGL 2, or the graphics driver is disabled.'));
    return;
  }
  view.hq = st.hd;
  view.mobile = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  view.resDrop = st.hd ? Math.max(0, Math.min(8, store.get('drop', 0) | 0)) : 0;
  ui = new UI(stage, view.atlas, {
    tower: pickTower, air: pickAir, wave: startWave, speed: cycleSpeed, pause: togglePause, mute: toggleMute, music: toggleMusic, nextTrack, quality: toggleQuality,
    upgrade, repair, sell, target: cycleTarget, start: startGame, menu: showTitle, lang: changeLang,
    diff: (id) => { st.diff = id; store.set('diff', id); sfx.unlock(); sfx.play('click'); ui.showTitle(st.diff, store.get('best', {})); },
  });
  bindInput();
  layout();
  showTitle();
  window.__celik = { get sim() { return sim; }, get music() { return music; }, view, ui, st, sfx, startGame, onEvent, changeLang, get lang() { return lang(); } };
  requestAnimationFrame((t) => { last = t; frame(t); });
}
boot();
