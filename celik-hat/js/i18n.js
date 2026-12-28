// Dil: Türkçe ve İngilizce. Arayüz metinleri yerinde t('Türkçe', 'English') ile yazılır; birlik, silah ve
// hava desteği adları ise config.js'teki nesnelerde durur ve dil değişince burada yerinde değiştirilir.
// Böylece simülasyon ve çizim kodu dilden habersiz kalır.
import { TOWERS, ENEMIES, AIR_OPTS, GIFTS, DIFFICULTIES, LANE_NAMES, TARGET_MODE_NAMES, HQ_GUNS } from './config.js';

export const LANGS = [['tr', 'TR', 'Türkçe'], ['en', 'EN', 'English']];
let cur = 'tr';
export const lang = () => cur;
export const t = (tr, en) => (cur === 'en' ? en : tr);
export const up = (s) => s.toLocaleUpperCase(cur === 'tr' ? 'tr' : 'en-US');
export const low = (s) => s.toLocaleLowerCase(cur === 'tr' ? 'tr' : 'en-US');

const EN = {
  towers: {
    mg: ['Machine Gun Nest', 'MG NEST', 'Rapid fire. Mows down infantry and light vehicles and hits helicopters. Weak against armor; the sandbags are sturdy.'],
    cannon: ['Anti-Tank Gun', 'ANTI-TANK', 'A heavy shell that pierces armor. Turns slowly; cannot hit air targets.'],
    missile: ['Missile Battery', 'MISSILE', 'Guided missiles, long range. Picks air targets first and deals extra damage to them.'],
    mortar: ['Mortar', 'MORTAR', 'Area damage from very far away. Cannot hit nearby or air targets; can sit outside enemy fire.'],
    flame: ['Flamethrower', 'FLAME', 'Burns everything in front of it at short range; whatever catches fire keeps burning. Weak against armor, cannot hit air.'],
    laser: ['Laser Tower', 'LASER', 'A continuous beam that ignores armor. It heats up while it stays on one target, tripling its damage. Weak against crowds, fragile.'],
    emp: ['EMP Tower', 'EMP', 'Deals no damage. Its pulse slows vehicles and helicopters in range and silences their guns. No effect on infantry.'],
    rail: ['Railgun', 'RAILGUN', 'Magnetic accelerator. Its shot draws a straight line across its range and pierces every target on it, whatever the armor. Reloads very slowly.'],
    salvo: ['Salvo Launcher', 'SALVO', 'Fires a volley of guided rockets, each dealing area damage. Breaks up dense columns and helicopter swarms.'],
    gatling: ['Rotary Cannon', 'ROTARY', 'Six-barrel rotary cannon. Fires dozens of rounds a second; melts infantry, light vehicles and helicopters. Its rounds blunt against heavy armor.'],
    howitzer: ['Howitzer', 'HOWITZER', 'Heavy artillery. Drops shells even on the lane at the far end of the map and levels a wide area. Cannot hit nearby or air targets; reloads very slowly.'],
    drone: ['Drone Ramp', 'DRONE', 'Launches kamikaze drones. Each finds its target anywhere on the map, dives on it and explodes. Expensive, reloads slowly.'],
  },
  enemies: { infantry: 'Infantry', jeep: 'Jeep', truck: 'Truck', apc: 'APC', tank: 'Tank', heli: 'Helicopter', mlrs: 'Rocket Launcher', boss: 'Heavy Tank' },
  air: {
    bomb: ['Air Strike', 'BOMB', 'Three bombs are dropped on the point you choose; heavy damage to ground targets over a wide area.'],
    strafe: ['Strafing Run', 'STRAFE', 'Passing over the point you choose, the aircraft rakes a long strip with cannon fire; hits every target on the ground and in the air.'],
    supply: ['Repair Drop', 'SUPPLY', 'Supplies are dropped on the point you choose; every damaged tower nearby is repaired at once, for free.'],
    carpet: ['Carpet Bombing', 'CARPET', 'A heavy bomber lays nine bombs on both sides of the point you choose; levels a whole stretch of road.'],
    heavy: ['Heavy Bomb', 'HEAVY', 'A single giant bomb. Devastating damage over a very wide area.'],
  },
  gifts: { cash: 'Bonus funds', life: 'HQ repair', air: 'Air support ready', upgrade: 'Free upgrade', boost: 'Ammo boost', armor: 'Armor boost' },
  diffs: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },
  lanes: ['West lane', 'East lane', 'North lane', 'South lane'],
  targets: { first: 'First', strong: 'Strongest', near: 'Nearest' },
  hqGun: 'HQ machine gun',
};

// Türkçe asılları ilk çağrıda saklanır
let TR = null;
function snapshot() {
  TR = { towers: {}, enemies: {}, air: {}, gifts: {}, diffs: {}, lanes: LANE_NAMES.slice(), targets: { ...TARGET_MODE_NAMES }, hqGun: HQ_GUNS.def.name };
  for (const k in TOWERS) TR.towers[k] = [TOWERS[k].name, TOWERS[k].short, TOWERS[k].desc];
  for (const k in ENEMIES) TR.enemies[k] = ENEMIES[k].name;
  for (const o of AIR_OPTS) TR.air[o.id] = [o.name, o.short, o.desc];
  for (const k in GIFTS) TR.gifts[k] = GIFTS[k].name;
  for (const d of DIFFICULTIES) TR.diffs[d.id] = d.name;
}

export function setLang(id) {
  if (!TR) snapshot();
  cur = id === 'en' ? 'en' : 'tr';
  const S = cur === 'en' ? EN : TR;
  for (const k in TOWERS) { const v = S.towers[k]; if (v) { TOWERS[k].name = v[0]; TOWERS[k].short = v[1]; TOWERS[k].desc = v[2]; } }
  for (const k in ENEMIES) if (S.enemies[k]) ENEMIES[k].name = S.enemies[k];
  for (const o of AIR_OPTS) { const v = S.air[o.id]; if (v) { o.name = v[0]; o.short = v[1]; o.desc = v[2]; } }
  for (const k in GIFTS) if (S.gifts[k]) GIFTS[k].name = S.gifts[k];
  for (const d of DIFFICULTIES) if (S.diffs[d.id]) d.name = S.diffs[d.id];
  S.lanes.forEach((n, i) => { LANE_NAMES[i] = n; });
  Object.assign(TARGET_MODE_NAMES, S.targets);
  HQ_GUNS.def.name = S.hqGun;
  if (typeof document !== 'undefined') document.documentElement.lang = cur;
  return cur;
}

// Kayıtlı seçim yoksa tarayıcının dili: Türkçe ise Türkçe, değilse İngilizce.
export function pickLang(stored) {
  if (stored === 'tr' || stored === 'en') return stored;
  const n = (typeof navigator !== 'undefined' && (navigator.language || (navigator.languages && navigator.languages[0]))) || 'tr';
  return /^tr\b/i.test(n) ? 'tr' : 'en';
}
