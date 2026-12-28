// Çelik Hat — saf oyun simülasyonu. Çizim ve ses yok; her şey sabit adımla ve tohumlu rastgelelikle ilerler.
import {
  T, COLS, ROWS, WORLD_W, WORLD_D, LANES, LANE_WAVES, LANE_BONUS, LANE_DELAY, LEAD, MARCH_SPEED, MARCH_FADE, MARCH_OUT, ROAD_CLEAR, RIVER, HQ, HQ_GUNS, PROPS, TOWERS, ENEMIES,
  START_MONEY, START_LIVES, SELL_REFUND, AUTO_WAVE_DELAY, EARLY_BONUS_PER_SEC, AIRSTRIKE, AIR_OPTS, AIR_DELAY, airCdMul, airDmgMul, REPAIR_RATE, BUILD_REGEN, QUIET_REGEN, QUIET_AFTER,
  WRECK_LIFE, ROAD_HALF, SHOULDER, waveHpMul, waveAtkMul, waveBonus, waveDef, GIFTS, giftCash, ELITE_EVERY, MAX_LEVEL, BASE_LEVELS, TOWER_ORDER,
} from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Denetim noktalarından geçen yumuşak eğriyi (Catmull-Rom) sık bir çizgiye çevirir.
export function buildPath(points = LANES[0]) {
  const P = points.map(([x, z]) => ({ x, z })), n = P.length, SEG = 14;
  const at = (i) => (i < 0 ? { x: 2 * P[0].x - P[1].x, z: 2 * P[0].z - P[1].z } : i >= n ? { x: 2 * P[n - 1].x - P[n - 2].x, z: 2 * P[n - 1].z - P[n - 2].z } : P[i]);
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  // yaklaşma yolu: eğrinin başlangıç yönünü sürdürür, sonra hafifçe kıvrılarak harita dışına uzanır
  // (batı ve doğu hatlarında yatay, kuzey ve güney hatlarında dikey)
  const pts = [], vert = Math.abs(P[1].z - P[0].z) > Math.abs(P[1].x - P[0].x);
  if (vert) {
    const dir = Math.sign(P[1].z - P[0].z) || 1;
    for (let t = LEAD; t > 0; t -= 4) pts.push({ x: P[0].x + Math.sin(t * 0.021) * 9 * (1 - Math.exp(-t / 60)), z: P[0].z - dir * t });
  } else {
    const slope = (P[1].z - P[0].z) / (P[1].x - P[0].x), dir = Math.sign(P[1].x - P[0].x) || 1;
    for (let t = LEAD; t > 0; t -= 4) pts.push({ x: P[0].x - dir * t, z: P[0].z - dir * slope * t * Math.exp(-t / 70) + Math.sin(t * 0.021) * 9 * (1 - Math.exp(-t / 60)) });
  }
  const nLead = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = at(i - 1), b = P[i], c = P[i + 1], d = at(i + 2);
    for (let k = 0; k < SEG; k++) pts.push({ x: cr(a.x, b.x, c.x, d.x, k / SEG), z: cr(a.z, b.z, c.z, d.z, k / SEG) });
  }
  pts.push(P[n - 1]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  // yolun dereyi geçtiği yerler: köprüler
  const bridges = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], s0 = a.x - RIVER.x(a.z), s1 = b.x - RIVER.x(b.z);
    if ((s0 < 0) === (s1 < 0)) continue;
    const u = s0 / (s0 - s1);
    bridges.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, heading: Math.atan2(b.z - a.z, b.x - a.x), d: cum[i - 1] + (cum[i] - cum[i - 1]) * u });
  }
  // lead: haritaya giriş noktasının (ilk denetim noktası) yol üzerindeki mesafesi
  return { pts, cum, len: cum[cum.length - 1], lead: cum[nLead], way: P, bridges, vert };
}

// d mesafesindeki noktayı ve yönü out'a yazar.
export function pathAt(path, d, out) {
  const { pts, cum } = path;
  if (d <= 0) d = 0; else if (d >= path.len) d = path.len;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], seg = cum[hi] - cum[lo] || 1, u = (d - cum[lo]) / seg;
  out.x = a.x + (b.x - a.x) * u; out.z = a.z + (b.z - a.z) * u;
  out.dx = (b.x - a.x) / seg; out.dz = (b.z - a.z) / seg;
  return out;
}

export const CELL_FREE = 0, CELL_PATH = 1, CELL_HQ = 2, CELL_PROP = 3, CELL_TOWER = 4, CELL_WATER = 5;

const _p = { x: 0, z: 0, dx: 1, dz: 0 };
const _q = { x: 0, z: 0, dx: 1, dz: 0 };

function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; }

export class Sim {
  constructor(seed = 1) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.paths = LANES.map((l) => buildPath(l));
    this.path = this.paths[0];
    this.lanes = 1;           // açık hat sayısı
    this.dmgMul = 1; this.armorMul = 1; this.nextDmgMul = 1; this.nextArmorMul = 1;   // hediye takviyeleri
    this.grid = new Uint8Array(COLS * ROWS);
    // dere kıyısı ve yol şeridi: kare merkezi yeterince yakınsa oraya kule kurulamaz
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = (c + 0.5) * T, z = (r + 0.5) * T;
      if (Math.abs(x - RIVER.x(z)) < RIVER.hw + 6) this.grid[r * COLS + c] = CELL_WATER;
    }
    for (const path of this.paths) for (let d = 0; d <= path.len; d += 2) {
      pathAt(path, d, _p);
      const c0 = Math.floor((_p.x - ROAD_CLEAR) / T), c1 = Math.floor((_p.x + ROAD_CLEAR) / T), r0 = Math.floor((_p.z - ROAD_CLEAR) / T), r1 = Math.floor((_p.z + ROAD_CLEAR) / T);
      for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
        if (Math.hypot((c + 0.5) * T - _p.x, (r + 0.5) * T - _p.z) < ROAD_CLEAR) this.grid[r * COLS + c] = CELL_PATH;
      }
    }
    for (let r = HQ.r0; r <= HQ.r1; r++) for (let c = HQ.c0; c <= HQ.c1; c++) this.grid[r * COLS + c] = CELL_HQ;
    for (const [c, r] of PROPS) if (this.grid[r * COLS + c] === CELL_FREE) this.grid[r * COLS + c] = CELL_PROP;

    this.money = START_MONEY;
    this.lives = START_LIVES;
    this.wave = 0;
    this.phase = 'build';     // build | wave | won | lost
    this.waveTimer = -1;      // <0: oyuncu bekleniyor
    this.waveT = 0;
    this.spawnQ = [];
    this.enemies = [];
    this.towers = [];
    // karargâhın çatı silahları: kule gibi ateş eder ama kule listesinde değildir
    this.hqGuns = HQ_GUNS.at.map(([dx, dz, a]) => ({
      id: this.nextId0(), type: 'hq', def: HQ_GUNS.def, level: 0, fixed: true, x: HQ.x + dx, z: HQ.z + dz, angle: a, rest: a,
      cd: 0.3, target: null, recoil: 0, flashT: 0, mode: 'first', kills: 0, barrel: 0, popT: 0, hurt: 0, heat: 0, lock: null, firing: false, dead: false,
    }));
    this.projs = [];
    this.wrecks = [];          // yolu kapatan araç enkazları
    this._lanes = this.paths.map(() => []);
    this.strikes = [];
    this.events = [];
    this.time = 0;
    this.nextId = 1;
    this.airCds = AIR_OPTS.map(() => 0);        // her hava seçeneğinin kalan bekleme süresi
    this.airMax = AIR_OPTS.map((o) => o.cooldown);
    this.stats = { kills: 0, earned: 0, built: 0, leaked: 0, strikes: 0, lost: 0, repaired: 0 };
    this._dead = 0;
  }

  get over() { return this.phase === 'lost'; }
  nextId0() { this._hqId = (this._hqId || 9000) + 1; return this._hqId; }
  emit(e) { this.events.push(e); }

  // ---------- oyuncu eylemleri ----------
  cellOf(x, z) { return { c: Math.floor(x / T), r: Math.floor(z / T) }; }
  cell(c, r) { return (c < 0 || r < 0 || c >= COLS || r >= ROWS) ? -1 : this.grid[r * COLS + c]; }
  canBuild(c, r) { return this.cell(c, r) === CELL_FREE; }
  towerAt(c, r) { for (const t of this.towers) if (t.c === c && t.r === r) return t; return null; }

  // (x, z) noktasına en yakın boş kare
  freeCellNear(x, z) {
    let best = null, bd = Infinity;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (this.grid[r * COLS + c] !== CELL_FREE) continue;
      const d = ((c + 0.5) * T - x) ** 2 + ((r + 0.5) * T - z) ** 2;
      if (d < bd) { bd = d; best = [c, r]; }
    }
    return best;
  }

  // İlerleme: püskürtülen son dalga. Silah kilitleri ve üst seviyeler buna göre açılır.
  get progress() { return this.phase === 'wave' ? this.wave - 1 : this.wave; }
  towerUnlocked(type) { return (TOWERS[type].unlock || 0) <= this.progress; }

  build(type, c, r) {
    const def = TOWERS[type];
    if (!def || this.over || !this.canBuild(c, r) || !this.towerUnlocked(type)) return null;
    const st = def.levels[0], cost = st.cost;
    if (this.money < cost) return null;
    this.money -= cost;
    const t = {
      id: this.nextId++, type, def, level: 0, c, r, x: (c + 0.5) * T, z: (r + 0.5) * T,
      angle: this.rng() * Math.PI * 2, cd: 0.3, target: null, recoil: 0, flashT: 0, mode: 'first',
      invested: cost, kills: 0, barrel: 0, popT: 0.25,
      hp: st.hp, maxHp: st.hp, hurt: 0, quiet: 99, dead: false, heat: 0, lock: null, firing: false,
    };
    this.towers.push(t);
    this.grid[r * COLS + c] = CELL_TOWER;
    this.stats.built++;
    this.emit({ t: 'build', x: t.x, z: t.z, type });
    return t;
  }

  // sıradaki seviye varsa ve açıksa bedeli; yoksa null. upgradeLock: seviye var ama henüz kilitliyse açılacağı dalga.
  upgradeCost(t) { const n = t.def.levels[t.level + 1]; return n && (n.unlock || 0) <= this.progress ? n.cost : null; }
  upgradeLock(t) { const n = t.def.levels[t.level + 1]; return n && (n.unlock || 0) > this.progress ? n.unlock : 0; }
  upgrade(t, free = false) {
    let cost = this.upgradeCost(t);
    if (cost == null || this.over || t.dead) return false;
    if (free) cost = 0;
    if (this.money < cost) return false;
    this.money -= cost; t.invested += cost; t.level++; t.popT = 0.25;
    const add = t.def.levels[t.level].hp - t.maxHp;
    t.maxHp += add; t.hp += add;
    this.emit({ t: 'upgrade', x: t.x, z: t.z, type: t.type, level: t.level });
    return true;
  }

  repairCost(t) {
    const miss = 1 - t.hp / t.maxHp;
    return miss < 0.01 ? 0 : Math.max(1, Math.ceil(t.invested * REPAIR_RATE * miss));
  }
  repair(t) {
    const cost = this.repairCost(t);
    if (!cost || this.over || t.dead || this.money < cost) return false;
    this.money -= cost; t.hp = t.maxHp; this.stats.repaired++;
    this.emit({ t: 'repair', x: t.x, z: t.z });
    return true;
  }

  // hasarlı kule daha ucuza gider
  sellValue(t) { return Math.floor(t.invested * SELL_REFUND * (0.4 + 0.6 * t.hp / t.maxHp)); }
  sell(t) {
    const i = this.towers.indexOf(t);
    if (i < 0 || this.over || t.dead) return false;
    this.towers.splice(i, 1);
    this.grid[t.r * COLS + t.c] = CELL_FREE;
    this.money += this.sellValue(t);
    t.dead = true;
    this.emit({ t: 'sell', x: t.x, z: t.z });
    return true;
  }

  damageTower(t, dmg) {
    if (t.dead || this.over) return;
    t.hp -= dmg * this.armorMul; t.hurt = 0.12; t.quiet = 0;
    if (t.hp > 0) return;
    t.hp = 0; t.dead = true; this._dead++; this.stats.lost++;
    this.emit({ t: 'tdeath', x: t.x, z: t.z, type: t.type, level: t.level });
  }

  canStartWave() { return this.phase === 'build'; }
  earlyBonus() { return this.waveTimer > 0 ? Math.floor(this.waveTimer * EARLY_BONUS_PER_SEC) : 0; }
  startWave() {
    if (!this.canStartWave()) return false;
    const bonus = this.earlyBonus();
    if (bonus > 0) { this.money += bonus; this.stats.earned += bonus; this.emit({ t: 'bonus', amount: bonus }); }
    this.wave++;
    this.phase = 'wave';
    // bir önceki dalganın hediyesi takviye ise bu dalga boyunca geçerlidir
    this.dmgMul = this.nextDmgMul; this.armorMul = this.nextArmorMul; this.nextDmgMul = 1; this.nextArmorMul = 1;
    this.waveT = 0;
    this.waveTimer = -1;
    const q = [];
    for (const [type, n, gap, at, lane = 0] of waveDef(this.wave)) for (let i = 0; i < n; i++) q.push({ type, at: at + i * gap, lane: Math.min(lane, this.lanes - 1) });
    q.sort((a, b) => a.at - b.at);
    this.spawnQ = q;
    this.emit({ t: 'wave', n: this.wave });
    return true;
  }

  wavePreview(w) {
    if (w < 1) return [];
    const m = new Map();
    for (const [type, n] of waveDef(w)) m.set(type, (m.get(type) || 0) + n);
    return [...m].map(([type, n]) => ({ type, n }));
  }

  get airCd() { return this.airCds[0]; }
  airUnlocked(i) { return !!AIR_OPTS[i] && AIR_OPTS[i].unlock <= this.progress; }
  airCooldown(i) { return AIR_OPTS[i].cooldown * airCdMul(this.progress); }
  airstrike(x, z, i = 0) {
    if (this.over || !this.airUnlocked(i) || this.airCds[i] > 0) return false;
    x = Math.max(0, Math.min(WORLD_W, x)); z = Math.max(0, Math.min(WORLD_D, z));
    this.strikes.push({ x, z, t: 0, dropped: 0, opt: i, mul: airDmgMul(Math.max(1, this.wave)) });
    this.airCds[i] = this.airMax[i] = this.airCooldown(i);
    this.stats.strikes++;
    this.emit({ t: 'strike', x, z, opt: i });
    return true;
  }

  // ---------- adım ----------
  step(dt) {
    this.time += dt;
    for (let i = 0; i < this.airCds.length; i++) if (this.airCds[i] > 0) this.airCds[i] = Math.max(0, this.airCds[i] - dt);

    if (this.phase === 'build' && this.waveTimer >= 0) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) { this.waveTimer = 0; this.startWave(); }
    }
    if (this.phase === 'wave') {
      this.waveT += dt;
      // sırası gelen birlik doğar; aracın doğacağı yer henüz boşalmadıysa (aynı anda gelen iki grup) bir an bekler
      for (let i = 0; i < this.spawnQ.length && this.spawnQ[i].at <= this.waveT; i++) {
        const q = this.spawnQ[i], B = ENEMIES[q.type].body;
        if (B && this.enemies.some((e) => e.alive && e.lane === q.lane && e.def.body && e.dist < B.l + e.def.body.l + 2)) continue;
        this.spawnQ.splice(i--, 1); this.spawn(q.type, 0, undefined, q.lane);
      }
    }

    this.stepEnemies(dt);
    if (!this.over) this.stepTowers(dt);
    this.stepEnemyFire(dt);
    this.stepProjectiles(dt);
    this.stepStrikes(dt);

    // yıkılan mevzileri kaldır, karelerini boşalt
    if (this._dead) {
      this._dead = 0;
      this.towers = this.towers.filter((t) => { if (t.dead) this.grid[t.r * COLS + t.c] = CELL_FREE; return !t.dead; });
    }
    // mevziler kendiliğinden onarılır: dalga arasında hızlı, dalga sürerken yalnızca bir süredir vurulmadıysa
    for (const t of this.towers) {
      t.quiet += dt;
      if (t.hp >= t.maxHp) continue;
      const rate = this.phase === 'build' ? BUILD_REGEN : t.quiet > QUIET_AFTER ? QUIET_REGEN : 0;
      if (rate) t.hp = Math.min(t.maxHp, t.hp + t.maxHp * rate * dt);
    }

    // ölüleri ayıkla
    let w = 0;
    for (let i = 0; i < this.enemies.length; i++) { const e = this.enemies[i]; if (e.alive) this.enemies[w++] = e; }
    this.enemies.length = w;

    if (this.phase === 'wave' && this.spawnQ.length === 0 && this.enemies.length === 0) {
      const bonus = waveBonus(this.wave);
      this.money += bonus; this.stats.earned += bonus;
      this.phase = 'build'; this.waveTimer = AUTO_WAVE_DELAY; this.dmgMul = 1; this.armorMul = 1;
      const gift = this.rollGift();
      this.emit({ t: 'cleared', n: this.wave, bonus, gift });
      // bu dalgayla açılan silahlar ve üst seviye
      const towers = TOWER_ORDER.filter((k) => TOWERS[k].unlock === this.wave);
      const lv = this.wave % ELITE_EVERY === 0 ? BASE_LEVELS - 1 + this.wave / ELITE_EVERY : 0;
      const air = AIR_OPTS.filter((o) => o.unlock === this.wave).map((o) => o.name), faster = airCdMul(this.wave) < airCdMul(this.wave - 1);
      if (towers.length || air.length || faster || (lv && lv <= MAX_LEVEL)) this.emit({ t: 'unlock', towers, air, airFaster: faster, level: lv && lv <= MAX_LEVEL ? lv + 1 : 0 });
      if (this.lanes < this.paths.length && this.wave === LANE_WAVES[this.lanes]) {          // yeni hat açılır: takviye bütçe ve hazırlık süresi
        const bonus = LANE_BONUS[this.lanes];
        this.lanes++; this.money += bonus; this.stats.earned += bonus; this.waveTimer = LANE_DELAY;
        this.emit({ t: 'lane', n: this.lanes, bonus });
      }
    }
  }

  spawn(type, dist = 0, hpMul = waveHpMul(Math.max(1, this.wave)), lane = 0) {
    const def = ENEMIES[type];
    const off = (this.rng() - 0.5) * (type === 'infantry' ? 13 : type === 'boss' ? 4 : 6);
    const e = {
      id: this.nextId++, type, def, lane, alive: true, hp: Math.round(def.hp * hpMul), maxHp: Math.round(def.hp * hpMul),
      dist, prog: 0, x: 0, y: 0, z: 0, dx: 1, dz: 0, heading: 0, speed: def.speed * (0.94 + this.rng() * 0.12),
      off, home: off, v: 0, own: 0, lv: 0, passT: 0, yieldS: 0, yieldT: 0, stuck: 0, ghost: 0, flash: 0, air: !!def.air, age: 0,
      sx: 0, sz: 0, ex: 0, ez: 0, bob: this.rng() * 6.28,
      cd: 0.6 + this.rng() * 1.2, aim: 0, tgt: null, slowT: 0, slowK: 1, jamT: 0, burnT: 0, burnDps: 0, burnBy: null,
    };
    if (e.air) {
      const q = this.paths[lane];           // hava birlikleri hattın geldiği kenardan, o kenar boyunca rastgele bir yerden girer
      if (q.vert) { e.sz = q.pts[0].z; e.sx = (6 + this.rng() * (COLS - 12)) * T; }
      else { e.sx = q.pts[0].x; e.sz = (1 + this.rng() * (ROWS - 2)) * T; }
      e.ex = HQ.x; e.ez = HQ.z;
      e.len = Math.hypot(e.ex - e.sx, e.ez - e.sz);
      e.y = def.alt;
    }
    this.place(e);
    e.aim = e.heading;
    this.enemies.push(e);
    return e;
  }

  place(e) {
    if (e.air) {
      const u = e.dist / e.len;
      e.dx = (e.ex - e.sx) / e.len; e.dz = (e.ez - e.sz) / e.len;
      e.x = e.sx + (e.ex - e.sx) * u; e.z = e.sz + (e.ez - e.sz) * u;
      e.prog = u;
      e.heading = Math.atan2(e.dz, e.dx);
    } else {
      const path = this.paths[e.lane];
      pathAt(path, e.dist, _p);
      // köşelerde yumuşak dönüş için biraz ileriye ve geriye bakılır
      pathAt(path, e.dist + 5, _q);
      const ax = _q.x, az = _q.z;
      pathAt(path, e.dist - 5, _q);
      let hx = ax - _q.x, hz = az - _q.z; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      e.dx = hx; e.dz = hz;
      e.x = _p.x - hz * e.off; e.z = _p.z + hx * e.off;
      e.prog = 1 - (path.len - e.dist) / 1600;       // karargâha kalan yola göre: iki hat arasında karşılaştırılabilir
      e.heading = Math.atan2(hz, hx) + (e.lv ? Math.atan2(e.lv, Math.max(10, e.v)) * 0.8 : 0);     // şerit değiştirirken burun o yana döner
    }
  }

  // Yoldaki araç trafiği. Araçlar üst üste binmez: arkadaki, önündekinin hızına iner (kol hâlinde ilerler);
  // daha hızlıysa ve yol yetiyorsa yanından geçer, öndeki de öbür kenara çekilip yol verir. Vurulan aracın
  // enkazı bir süre yolu kapatır: arkadan gelen yavaşlar ve yanından dolanır; paletli ağır araçlar (ve yanından
  // geçecek yer bulamayanlar) üstünden geçip enkazı ezer. Piyade ve hava birlikleri bunun dışındadır.
  baseSpeed(e) {
    // görüş alanının gerisinde intikal hızı; harita kenarına MARCH_OUT birim kala kendi hızına iner
    const k = Math.max(0, Math.min(1, (Math.max(-e.x, e.x - WORLD_W, -e.z, e.z - WORLD_D) - MARCH_OUT) / MARCH_FADE));
    return (e.speed + (Math.max(e.speed, MARCH_SPEED) - e.speed) * k) * (e.slowT > 0 ? e.slowK : 1);
  }
  stepTraffic(dt) {
    const EDGE = ROAD_HALF + SHOULDER;
    let n = 0;
    for (const k of this.wrecks) {
      k.t += dt;
      // vurulan araç savrulup yol kenarına kayar
      const d = k.to - k.off, st = 16 * dt; k.off += Math.abs(d) <= st ? d : Math.sign(d) * st;
      if (k.t < WRECK_LIFE && !k.gone) this.wrecks[n++] = k;
    }
    this.wrecks.length = n;
    const L = this._lanes;
    for (const a of L) a.length = 0;
    for (const e of this.enemies) if (e.alive && e.def.body) L[e.lane].push(e);
    for (let li = 0; li < L.length; li++) {
      const a = L[li];
      if (!a.length) continue;
      a.sort((p, q) => q.dist - p.dist || p.id - q.id);       // en öndeki başta
      for (let i = 0; i < a.length; i++) {
        const e = a[i], B = e.def.body, own = this.baseSpeed(e), maxOff = EDGE - B.w;
        e.own = own;
        let v = own, side = 0;
        if (e.passT > 0) e.passT -= dt;
        if (e.yieldT > 0) e.yieldT -= dt;
        if (e.ghost > 0) e.ghost -= dt;
        else {
          // öndeki araçlar: yan yana sığmayanın arkasında sıraya girilir; belirgin biçimde hızlıysa ve yol yetiyorsa sollanır
          let pull = false, keep = false;
          for (let j = i - 1; j >= 0; j--) {
            const f = a[j], F = f.def.body, dd = f.dist - e.dist, reach = B.l + F.l;
            if (dd > reach + 16) break;
            const need = B.w + F.w + 0.5, can = e.speed > f.speed * 1.25 && maxOff + EDGE - F.w >= need;
            if (Math.abs(e.off - f.off) < need) {
              v = Math.min(v, Math.max(0, f.v + (dd - reach - 3) * 3));
              if (can) pull = true;
            }
            if (can && (pull || e.passT > 0)) { f.yieldS = -1; f.yieldT = 0.5; keep = true; }       // öndeki öbür kenara çekilir
          }
          // yanındaki ve hemen arkasındaki araçlar
          for (let j = i + 1; j < a.length; j++) {
            const g = a[j], G = g.def.body, dd = e.dist - g.dist;
            if (dd > B.l + G.l + 3) break;
            if (e.passT > 0) { e.passT = 0.5; g.yieldS = -1; g.yieldT = 0.5; }           // geçilmekte olan araç hâlâ yanında: şeride dönülmez
            else if (pull && dd < B.l + G.l + 1 && Math.abs(maxOff - g.off) < B.w + G.w) pull = false;    // sollama şeridi dolu: sırada beklenir
          }
          if (pull || (keep && e.passT > 0)) e.passT = 0.5;       // sollama hep aynı yandan yapılır: iki yandan sıkıştırılan araç yol veremez
          // enkazlar
          for (const k of this.wrecks) {
            if (k.lane !== li) continue;
            const dd = k.dist - e.dist, reach = B.l + k.l;
            if (dd < -reach || dd > reach + 36) continue;
            const ks = k.to >= 0 ? -1 : 1, fits = maxOff + Math.abs(k.to) >= B.w + k.w - 1;
            if (B.crush || !fits || (side && side !== ks)) {
              // üstünden: yavaşlar, ortasına varınca ezer (paletliler hep; ötekiler yanından sığmıyorsa)
              if (dd < reach) v = Math.min(v, own * 0.55);
              if (dd <= 2) { k.gone = true; this.emit({ t: 'crush', id: k.id, x: k.x, z: k.z }); }
            } else {
              // yanından: enkazın uzağındaki kenara çekilir, geçerken yavaşlar
              side = ks;
              if (dd < reach + 8) v = Math.min(v, own * 0.65);
              if (Math.abs(e.off - k.off) < B.w + k.w - 1.5) v = Math.min(v, Math.max(own * 0.12, (dd - reach) * 3));
            }
          }
          e.stuck = v < 1 ? e.stuck + dt : 0;
          if (e.stuck > 3) { e.stuck = 0; e.ghost = 1.5; }        // kilitlenme olursa kısa süre engelleri yok sayar
        }
        e.v = v;
        // yanal hedef: enkazdan kaçış > sollama > yol verme > kendi şeridi
        const want = side ? side * maxOff : e.passT > 0 ? maxOff : e.yieldT > 0 ? e.yieldS * maxOff : e.home;
        const step = (side ? 13 : 9) * Math.max(0.4, Math.min(1, v / 10)) * dt, d = want - e.off;      // enkazdan kaçarken direksiyon daha sert
        const mv = Math.abs(d) <= step ? d : Math.sign(d) * step;
        e.off += mv; e.lv = dt > 0 ? mv / dt : 0;
      }
    }
  }

  stepEnemies(dt) {
    this.stepTraffic(dt);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.age += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.slowT > 0) e.slowT -= dt;
      if (e.jamT > 0) e.jamT -= dt;
      if (e.burnT > 0) {
        e.burnT -= dt;
        this.damage(e, e.burnDps * dt, e.burnBy, true, true);
        if (!e.alive) continue;
      }
      e.dist += (e.def.body ? e.v : this.baseSpeed(e)) * dt;
      const end = e.air ? e.len - 16 : this.paths[e.lane].len;
      if (e.dist >= end) {
        e.alive = false;
        if (!this.over) {
          this.lives = Math.max(0, this.lives - e.def.leak);
          this.stats.leaked++;
          this.emit({ t: 'leak', x: e.x, z: e.z, y: e.y, amount: e.def.leak });
          if (this.lives <= 0) { this.phase = 'lost'; this.emit({ t: 'lost' }); }
        }
        continue;
      }
      this.place(e);
    }
  }

  // pierce: zırhı yok sayar; quiet: isabet parlaması yok (sürekli hasar)
  damage(e, dmg, tower, pierce = false, quiet = false) {
    if (!e.alive) return;
    dmg *= this.dmgMul;
    const eff = pierce ? dmg : Math.max(1, dmg - e.def.armor);
    e.hp -= eff; if (!quiet) e.flash = 0.1;
    if (e.hp <= 0) {
      e.alive = false;
      this.money += e.def.bounty; this.stats.earned += e.def.bounty; this.stats.kills++;
      if (tower) tower.kills++;
      let wid = 0, wx = e.x, wz = e.z;
      if (e.def.body) {
        wid = this.nextId++;
        // enkaz, aracın bulunduğu yandaki yol kenarına savrulur; arkadan gelenlere öbür yan kalır
        const sgn = e.off > 0.3 ? 1 : e.off < -0.3 ? -1 : (wid & 1 ? 1 : -1), to = sgn * (ROAD_HALF + SHOULDER - e.def.body.w);
        wx = e.x - e.dz * (to - e.off); wz = e.z + e.dx * (to - e.off);
        this.wrecks.push({ id: wid, lane: e.lane, dist: e.dist, off: e.off, to, l: e.def.body.l, w: e.def.body.w, x: wx, z: wz, t: 0, gone: false });
        if (this.wrecks.length > 48) this.wrecks.shift();
      }
      this.emit({ t: 'death', type: e.type, x: e.x, y: e.y, z: e.z, heading: e.heading, bounty: e.def.bounty, air: e.air, wid, wx, wz });
      if (e.def.cargo) {
        for (let i = 0; i < e.def.cargo; i++) {
          const k = this.spawn('infantry', Math.max(0, e.dist - 3 + i * 3), e.maxHp / e.def.hp, e.lane);
          k.off = (i - 1) * 5;
          this.place(k);
        }
      }
    }
  }

  // patlama: yer hedefleri (ya da hava hedefleri) için alan hasarı
  explode(x, y, z, radius, dmg, tower, air, skip, big) {
    this.emit({ t: 'explode', x, y, z, r: radius, air, big: !!big });
    if (radius <= 0) return;
    for (const e of this.enemies) {
      if (!e.alive || e === skip || e.air !== air) continue;
      const d = Math.hypot(e.x - x, e.z - z) - e.def.r * 0.5;
      if (d < radius) this.damage(e, dmg * (1 - 0.6 * Math.max(0, d) / radius), tower);
    }
  }

  pickTarget(t, st) {
    const def = t.def, r2 = st.range * st.range, min2 = st.minRange ? st.minRange * st.minRange : 0;
    let best = null, bestScore = -Infinity;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.air ? !def.air : !def.ground) continue;
      if (def.inMap && (e.x < -16 || e.x > WORLD_W + 16 || e.z < -16 || e.z > WORLD_D + 16)) continue;
      const d2 = (e.x - t.x) * (e.x - t.x) + (e.z - t.z) * (e.z - t.z);
      if (d2 > r2 || d2 < min2) continue;
      let score = t.mode === 'strong' ? e.hp + e.prog : t.mode === 'near' ? -d2 : e.prog;
      if (def.airMul && e.air) score += 1e6;
      if (score > bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  inRange(t, e, st) {
    if (e.air ? !t.def.air : !t.def.ground) return false;
    return (e.x - t.x) ** 2 + (e.z - t.z) ** 2 <= st.range * st.range;
  }

  stepTowers(dt) {
    const guns = this.hqGuns.length ? this.towers.concat(this.hqGuns) : this.towers;
    for (const t of guns) {
      if (t.dead) continue;
      const def = t.def, st = def.levels[t.level];
      if (t.cd > 0) t.cd -= dt;
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 5);
      if (t.flashT > 0) t.flashT -= dt;
      if (t.popT > 0) t.popT -= dt;
      if (t.hurt > 0) t.hurt -= dt;
      if (def.kind === 'emp') { this.stepEmp(t, st, dt); continue; }

      let e;
      if (def.kind === 'beam' && t.lock && t.lock.alive && this.inRange(t, t.lock, st)) e = t.lock;   // ışın hedefini bırakmaz
      else e = this.pickTarget(t, st);
      t.target = e;
      if (!e) {
        t.firing = false;
        if (t.fixed) { const d = angDiff(t.angle, t.rest), m = dt * 1.2; t.angle += Math.abs(d) <= m ? d : Math.sign(d) * m; }   // çatı silahı kapısına döner
        if (def.kind === 'beam') { t.lock = null; t.heat = Math.max(0, t.heat - dt); }
        continue;
      }
      let ax = e.x, az = e.z;
      if (def.kind === 'mortar') {          // havan, merminin düşeceği yere nişan alır
        const ft = this.mortarTime(t, e);
        pathAt(this.paths[e.lane], e.dist + e.speed * ft, _p);
        ax = _p.x - e.dz * e.off; az = _p.z + e.dx * e.off;
      }
      const want = Math.atan2(az - t.z, ax - t.x);
      const diff = angDiff(t.angle, want), maxTurn = def.turn * dt;
      t.angle += Math.abs(diff) <= maxTurn ? diff : Math.sign(diff) * maxTurn;
      const off = Math.abs(angDiff(t.angle, want));
      const cs = Math.cos(t.angle), sn = Math.sin(t.angle);
      const my = MUZZLE_Y[t.type], ml = MUZZLE_LEN[t.type];
      const mx = t.x + cs * ml, mz = t.z + sn * ml;

      if (def.kind === 'beam') {
        if (off > 0.15) { t.firing = false; continue; }
        if (t.lock !== e) { t.lock = e; t.heat = 0; }
        t.heat = Math.min(1, t.heat + dt / st.ramp);
        t.firing = true;
        this.damage(e, st.dmg * (1 + 2 * t.heat) * dt, t, true, true);
        if (t.cd <= 0) { t.cd = 0.1; this.emit({ t: 'beam', x: e.x, y: e.air ? e.y + 4 : 5, z: e.z, heat: t.heat }); }
        continue;
      }
      if (def.kind === 'flame') {
        t.firing = off <= 0.35;
        if (!t.firing || t.cd > 0) continue;
        t.cd = 1 / st.rate;
        for (const o of this.enemies) {
          if (!o.alive || o.air) continue;
          const dx = o.x - t.x, dz = o.z - t.z, d = Math.hypot(dx, dz);
          if (d > st.range + o.def.r * 0.5) continue;
          if (d > 10 && Math.abs(angDiff(t.angle, Math.atan2(dz, dx))) > st.cone) continue;
          o.burnT = st.burnT; o.burnDps = Math.max(o.burnT > 0 ? o.burnDps : 0, st.burn); o.burnBy = t;
          this.damage(o, st.dmg, t, false, true);
        }
        this.emit({ t: 'flame', x: mx, y: my, z: mz, angle: t.angle, range: st.range });
        continue;
      }

      const ty = e.air ? e.y + 4 : 4;
      if (def.kind === 'salvo') {         // salvo: roketler kısa aralıkla art arda çıkar, sonra batarya dolar
        if (t.bcd > 0) t.bcd -= dt;
        if (!t.burst && (t.cd > 0 || off > 0.2)) continue;
        if (!t.burst) t.burst = st.burst;
        if (t.bcd > 0) continue;
        t.bcd = 0.13; t.burst--; t.recoil = 0.6; t.flashT = 0.06; t.barrel = (t.barrel + 1) % 6;
        if (!t.burst) t.cd = 1 / st.rate;
        const side = (t.barrel % 2 ? 1 : -1) * (2 + (t.barrel >> 1) * 1.6), sx = mx - sn * side, sz = mz + cs * side;
        this.emit({ t: 'shot', kind: 'missile', x: sx, y: my, z: sz, angle: t.angle });
        this.projs.push({ kind: 'missile', x: sx, y: my, z: sz, tx: e.x, ty, tz: e.z, target: e, speed: 78, dmg: st.dmg, splash: st.splash, tower: t, heading: t.angle, air: e.air, airMul: def.airMul, alive: true, age: 0, vy: 30 });
        continue;
      }
      if (t.cd > 0 || off > (def.kind === 'bullet' ? 0.2 : def.kind === 'rail' ? 0.05 : 0.12)) continue;
      t.cd = 1 / st.rate; t.recoil = 1; t.flashT = 0.06; t.barrel ^= 1;
      if (def.kind === 'rail') {          // ray topu: namlu doğrultusunda menzil boyunca her şeyi deler
        const ex = t.x + cs * st.range, ez = t.z + sn * st.range;
        let hits = 0;
        for (const o of this.enemies) {
          if (!o.alive) continue;
          const rx = o.x - t.x, rz = o.z - t.z, along = rx * cs + rz * sn;
          if (along < 0 || along > st.range + o.def.r) continue;
          if (Math.abs(rx * sn - rz * cs) > st.width + o.def.r * 0.6) continue;
          this.damage(o, st.dmg, t, true); hits++;
          this.emit({ t: 'railhit', x: o.x, y: o.air ? o.y + 4 : 5, z: o.z });
        }
        this.emit({ t: 'shot', kind: 'rail', x: mx, y: my, z: mz, tx: ex, ty: e.air ? my + (ty - my) * 0.5 : my * 0.5 + 2, tz: ez, angle: t.angle, hits });
        continue;
      }
      if (def.kind === 'bullet') {
        this.emit({ t: 'shot', kind: def.shot || 'mg', x: mx, y: my, z: mz, tx: e.x, ty, tz: e.z, angle: t.angle });
        this.damage(e, st.dmg, t);
      } else if (def.kind === 'shell') {
        this.emit({ t: 'shot', kind: 'cannon', x: mx, y: my, z: mz, angle: t.angle });
        this.projs.push({ kind: 'shell', x: mx, y: my, z: mz, tx: e.x, ty, tz: e.z, target: e, speed: 330, dmg: st.dmg, splash: st.splash, tower: t, heading: t.angle, alive: true, age: 0 });
      } else if (def.kind === 'missile') {
        this.emit({ t: 'shot', kind: def.shot || 'missile', x: mx, y: my, z: mz, angle: t.angle });
        this.projs.push({ kind: 'missile', drone: def.shot === 'drone', big: def.shot === 'drone', x: mx, y: my, z: mz, tx: e.x, ty, tz: e.z, target: e, speed: 60, dmg: st.dmg, splash: st.splash, tower: t, heading: t.angle, air: e.air, airMul: def.airMul, alive: true, age: 0, vy: def.shot === 'drone' ? 44 : 26 });
      } else if (def.kind === 'mortar') {
        const ft = this.mortarTime(t, e);
        this.emit({ t: 'shot', kind: def.shot || 'mortar', x: mx, y: my, z: mz, angle: t.angle });
        this.projs.push({ kind: 'mortar', big: def.shot === 'howitzer', x: mx, y: my, z: mz, sx: mx, sy: my, sz: mz, tx: ax, ty: 0, tz: az, T: ft, age: 0, dmg: st.dmg, splash: st.splash, tower: t, heading: t.angle, alive: true, arc: 46 + Math.hypot(ax - mx, az - mz) * 0.16 });
      }
    }
  }

  // Dalga sonu hediyesi: uygun olanlardan biri ağırlıklı rastgele seçilir ve hemen uygulanır.
  rollGift() {
    const up = this.towers.filter((t) => !t.dead && this.upgradeCost(t) != null);
    const ok = { cash: true, life: this.lives < START_LIVES, air: this.airCds.some((c) => c > 2), upgrade: up.length > 0, boost: true, armor: this.towers.length > 0 };
    const list = Object.keys(GIFTS).filter((k) => ok[k]);
    let sum = 0; for (const k of list) sum += GIFTS[k].w;
    let x = this.rng() * sum, kind = list[0];
    for (const k of list) { x -= GIFTS[k].w; if (x <= 0) { kind = k; break; } }
    const g = { kind, name: GIFTS[kind].name, amount: 0 };
    if (kind === 'cash') { g.amount = giftCash(this.wave); this.money += g.amount; this.stats.earned += g.amount; }
    else if (kind === 'life') { g.amount = Math.min(GIFTS.life.lives, START_LIVES - this.lives); this.lives += g.amount; }
    else if (kind === 'air') this.airCds.fill(0);
    else if (kind === 'upgrade') { const t = up[Math.floor(this.rng() * up.length)]; g.tower = t; g.x = t.x; g.z = t.z; this.upgrade(t, true); g.amount = t.level + 1; }
    else if (kind === 'boost') this.nextDmgMul = GIFTS.boost.mul;
    else if (kind === 'armor') this.nextArmorMul = GIFTS.armor.mul;
    this.stats.gifts = (this.stats.gifts || 0) + 1;
    return g;
  }

  // EMP: menzildeki araç ve helikopterleri yavaşlatır, silahlarını bir süre susturur
  stepEmp(t, st, dt) {
    t.angle += dt * 2.4;
    if (t.cd > 0) return;
    const r2 = st.range * st.range;
    let any = false;
    for (const e of this.enemies) {
      if (!e.alive || e.def.soft) continue;
      if ((e.x - t.x) ** 2 + (e.z - t.z) ** 2 > r2) continue;
      const k = e.def.boss ? 0.5 : 1;       // ağır tank yarı yarıya etkilenir
      e.slowT = Math.max(e.slowT, st.dur * k); e.jamT = Math.max(e.jamT, st.dur * k);
      e.slowK = 1 - (1 - st.slow) * k;
      any = true;
    }
    if (!any) return;
    t.cd = 1 / st.rate; t.flashT = 0.18;
    this.emit({ t: 'emp', x: t.x, z: t.z, r: st.range });
  }

  // Silahlı düşmanlar menzillerindeki en yakın mevziye ateş eder.
  stepEnemyFire(dt) {
    const mul = waveAtkMul(Math.max(1, this.wave));
    for (const e of this.enemies) {
      const g = e.def.gun;
      if (!e.alive || !g) continue;
      // hedef: namlusu dönenler en yakın mevziyi seçer; hafif silahlar menzildekilerden rastgele birine yapışır (ateş dağılır)
      const r2 = g.range * g.range;
      let tg = e.tgt;
      if (tg && (tg.dead || this.over || (tg.x - e.x) ** 2 + (tg.z - e.z) ** 2 > r2)) tg = null;
      if (!tg && !this.over) {
        let bd = r2, n = 0;
        for (const t of this.towers) {
          if (t.dead) continue;
          const d = (t.x - e.x) ** 2 + (t.z - e.z) ** 2;
          if (d > r2) continue;
          if (g.turret) { if (d <= bd) { bd = d; tg = t; } } else if (this.rng() * ++n < 1) tg = t;
        }
      }
      e.tgt = tg;
      const want = tg ? Math.atan2(tg.z - e.z, tg.x - e.x) : e.heading;
      const diff = angDiff(e.aim, want), mt = 3.2 * dt;
      e.aim += Math.abs(diff) <= mt ? diff : Math.sign(diff) * mt;
      if (e.jamT > 0) continue;
      if (e.cd > 0) e.cd -= dt;
      if (!tg || e.cd > 0) continue;
      if (g.turret && Math.abs(angDiff(e.aim, want)) > 0.3) continue;
      e.cd = (1 / g.rate) * (0.85 + this.rng() * 0.3);
      const a = g.turret ? e.aim : want, my = e.y + g.y;
      const mx = e.x + Math.cos(a) * g.len, mz = e.z + Math.sin(a) * g.len, dmg = g.dmg * mul;
      if (g.kind === 'mg') {
        this.emit({ t: 'eshot', kind: 'mg', x: mx, y: my, z: mz, tx: tg.x, ty: 8, tz: tg.z, angle: a });
        this.damageTower(tg, dmg);
      } else {
        this.emit({ t: 'eshot', kind: g.kind, x: mx, y: my, z: mz, angle: a });
        this.projs.push({ kind: g.kind === 'shell' ? 'eshell' : 'erocket', hostile: true, x: mx, y: my, z: mz, tx: tg.x, ty: 7, tz: tg.z, target: tg, speed: g.kind === 'shell' ? 260 : 150, dmg, splash: g.splash || 0, heading: a, alive: true, age: 0 });
      }
    }
  }

  mortarTime(t, e) { return 0.9 + Math.hypot(e.x - t.x, e.z - t.z) / 190; }

  stepProjectiles(dt) {
    for (const p of this.projs) {
      p.age += dt;
      if (p.kind === 'mortar') {
        const u = Math.min(1, p.age / p.T);
        p.x = p.sx + (p.tx - p.sx) * u; p.z = p.sz + (p.tz - p.sz) * u;
        p.y = p.sy * (1 - u) + p.arc * 4 * u * (1 - u);
        if (u >= 1) { p.alive = false; this.explode(p.tx, 0, p.tz, p.splash, p.dmg, p.tower, false, null, p.big); }
        continue;
      }
      if (p.kind === 'bomb') {
        p.y -= p.vy * dt; p.vy += 160 * dt; p.x += p.vx * dt;
        if (p.y <= 0) { p.alive = false; this.explode(p.x, 0, p.z, p.radius, p.dmg, null, false, null, true); }
        continue;
      }
      if (p.hostile) {                    // düşman mermisi: bir mevziye gider
        const tw = p.target;
        if (tw && !tw.dead) { p.tx = tw.x; p.tz = tw.z; }
        let hx = p.tx - p.x, hy = p.ty - p.y, hz = p.tz - p.z;
        const hd = Math.hypot(hx, hy, hz), hs = p.speed * dt;
        if (hd <= hs + 2 || p.age > 5) {
          p.alive = false;
          if (p.splash > 0) {
            for (const o of this.towers) {
              if (o.dead) continue;
              const dd = Math.hypot(o.x - p.tx, o.z - p.tz);
              if (dd < p.splash + 9) this.damageTower(o, p.dmg * (dd < 6 ? 1 : 0.45));
            }
          } else if (tw && !tw.dead) this.damageTower(tw, p.dmg);
          this.emit({ t: 'explode', x: p.tx, y: p.ty, z: p.tz, r: p.splash ? 11 : 7, air: false, big: false, hostile: true });
          continue;
        }
        p.x += (hx / hd) * hs; p.y += (hy / hd) * hs; p.z += (hz / hd) * hs;
        p.heading = Math.atan2(hz, hx);
        continue;
      }
      const tg = p.target;
      if (tg && tg.alive) { p.tx = tg.x; p.tz = tg.z; p.ty = tg.air ? tg.y + 4 : 4; }
      else if (tg) {
        p.target = null;
        if (p.kind === 'missile') {      // hedefi öldüyse yakındaki başka bir hedefe döner
          let best = null, bd = 60 * 60;
          for (const e of this.enemies) { if (!e.alive || e.air !== p.air) continue; const d = (e.x - p.tx) ** 2 + (e.z - p.tz) ** 2; if (d < bd) { bd = d; best = e; } }
          if (best) p.target = best;
        }
      }
      if (p.kind === 'missile') { p.speed = Math.min(250, p.speed + 260 * dt); }
      let dx = p.tx - p.x, dy = p.ty - p.y, dz = p.tz - p.z;
      const d = Math.hypot(dx, dy, dz), stepLen = p.speed * dt;
      if (d <= stepLen + 2 || p.age > 6) {
        p.alive = false;
        const hit = p.target && p.target.alive ? p.target : null;
        const air = p.kind === 'missile' ? !!p.air : false;
        if (hit) this.damage(hit, p.dmg * (hit.air && p.airMul ? p.airMul : 1), p.tower);
        this.explode(p.tx, p.ty, p.tz, p.splash, p.dmg * 0.6, p.tower, air, hit, p.big);
        continue;
      }
      dx /= d; dy /= d; dz /= d;
      if (p.kind === 'missile' && p.vy > 0) {      // füze önce biraz yükselir
        p.y += p.vy * dt; p.vy -= 70 * dt;
      }
      p.x += dx * stepLen; p.y += dy * stepLen; p.z += dz * stepLen;
      p.heading = Math.atan2(dz, dx);
    }
    let w = 0;
    for (let i = 0; i < this.projs.length; i++) { const p = this.projs[i]; if (p.alive) this.projs[w++] = p; }
    this.projs.length = w;
  }

  stepStrikes(dt) {
    for (const s of this.strikes) {
      s.t += dt;
      const o = AIR_OPTS[s.opt || 0];
      if (o.kind === 'bombs') {
        while (s.dropped < o.bombs && s.t >= AIR_DELAY - 0.55 + s.dropped * (o.bombs > 4 ? 0.1 : 0.14)) {
          const ox = (s.dropped - (o.bombs - 1) / 2) * o.spread;
          this.projs.push({ kind: 'bomb', x: s.x + ox - 38, y: 60, z: s.z, vx: 70, vy: 60, radius: o.radius, dmg: o.dmg * (s.mul || 1), heavy: o.bombs === 1, alive: true, age: 0, heading: 0 });
          s.dropped++;
        }
      } else if (o.kind === 'strafe') {
        // top ateşi şeridi batıdan doğuya yürür; yerdeki ve havadaki hedefi ayırmaz
        while (s.dropped < o.hits && s.t >= AIR_DELAY - 0.35 + s.dropped * 0.05) {
          const hx = s.x + (s.dropped / (o.hits - 1) - 0.5) * o.len, hz = s.z + ((s.dropped * 7) % 5 - 2) * 1.6;
          for (const e of this.enemies) { if (e.alive && Math.hypot(e.x - hx, e.z - hz) - e.def.r * 0.5 < o.radius) this.damage(e, o.dmg * (s.mul || 1), null); }
          this.emit({ t: 'strafe', x: hx, z: hz });
          s.dropped++;
        }
      } else if (o.kind === 'supply' && !s.dropped && s.t >= AIR_DELAY + 0.3) {
        s.dropped = 1; let n = 0;
        for (const t of this.towers) {
          if (t.dead || t.hp >= t.maxHp || Math.hypot(t.x - s.x, t.z - s.z) > o.radius) continue;
          t.hp = t.maxHp; n++; this.stats.repaired++; this.emit({ t: 'repair', x: t.x, z: t.z });
        }
        this.emit({ t: 'supply', x: s.x, z: s.z, r: o.radius, n });
      }
    }
    if (this.strikes.length && this.strikes[0].t > 4) this.strikes.shift();
  }
}

// namlu ucu: kule merkezinden uzaklık ve yerden yükseklik (çizimle aynı değerler)
export const MUZZLE_LEN = { mg: 9, cannon: 13, missile: 7, mortar: 5, flame: 10, laser: 10, emp: 0, hq: 9, rail: 17, salvo: 7, gatling: 13, howitzer: 19, drone: 8 };
export const MUZZLE_Y = { mg: 12, cannon: 13, missile: 16, mortar: 12, flame: 9, laser: 13, emp: 20, hq: HQ_GUNS.y + 5, rail: 14, salvo: 17, gatling: 14, howitzer: 15, drone: 18 };
